import { useInfiniteQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, Alert, Pressable, SectionList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { listShifts, type CaregiverShift, type ClockAction } from '@/api/shifts';
import { Button, Notice, ScreenState, StatusPill, Text } from '@/components';
import { useRefreshOnForeground } from '@/features/notifications/queries';
import { displayName } from '@/features/patients/format';
import { clockActionFor, useClock, useNow } from '@/features/schedule/clock';
import { groupByDay, visitTimes } from '@/features/schedule/days';
import { colors, radius, size, space, type Tone } from '@/theme';

function statusOf(shift: CaregiverShift): { tone: Tone; label: string } | null {
  if (shift.clocked_out_at) return { tone: 'neutral', label: 'Clocked out' };
  if (shift.clocked_in_at) return { tone: 'positive', label: 'Clocked in' };
  if (shift.status === 'in_progress') return { tone: 'info', label: 'In progress' };
  return null;
}

type RowProps = {
  shift: CaregiverShift;
  onPress: () => void;
  action: ClockAction | null;
  busy: boolean;
  disabled: boolean;
  onClock: (action: ClockAction) => void;
};

function VisitRow({ shift, onPress, action, busy, disabled, onClock }: RowProps) {
  const name = displayName(shift.patient);
  const times = visitTimes(shift);
  const status = statusOf(shift);
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderColor: status?.tone === 'positive' ? colors.positive : colors.line,
        borderWidth: 1,
        borderRadius: radius.surface,
        overflow: 'hidden',
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[times, name, status?.label, 'Open patient card']
          .filter(Boolean)
          .join('. ')}
        onPress={onPress}
        style={({ pressed }) => ({
          minHeight: size.minTouchTarget + 24,
          backgroundColor: pressed ? colors.sunken : colors.surface,
          paddingHorizontal: space.lg,
          paddingVertical: space.md,
          gap: space.xs,
        })}
      >
        <Text variant="sectionTitle">{times}</Text>
        <Text variant="itemTitle">{name}</Text>
        {status ? <StatusPill {...status} /> : null}
      </Pressable>
      {action ? (
        <View style={{ paddingHorizontal: space.lg, paddingBottom: space.md }}>
          <Button
            label={action === 'clock-in' ? 'Clock in' : 'Clock out'}
            variant={action === 'clock-in' ? 'primary' : 'secondary'}
            loading={busy}
            disabled={disabled}
            onPress={() => onClock(action)}
          />
        </View>
      ) : null}
    </View>
  );
}

export default function TodayScreen() {
  const router = useRouter();
  const query = useInfiniteQuery({
    queryKey: ['shifts'],
    queryFn: ({ pageParam, signal }) => listShifts(pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined,
  });
  const { refetch } = query;
  // The rota can change, and visits end, while the app is in the background.
  useRefreshOnForeground(useCallback(() => void refetch(), [refetch]));

  const now = useNow();
  const sections = groupByDay(query.data?.pages.flatMap((p) => p.shifts) ?? [], now);

  const clocking = useClock();
  const onClock = (shift: CaregiverShift, action: ClockAction) => {
    const go = () => clocking.mutate({ id: shift.id, action });
    if (action === 'clock-in') return go();
    Alert.alert(
      `Clock out of your visit to ${displayName(shift.patient)}?`,
      'Your finish time will be recorded now.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clock out', onPress: go },
      ],
    );
  };

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <View style={{ padding: space.lg }}>
        <Text variant="screenTitle">Your visits</Text>
        {clocking.isError ? (
          <View style={{ marginTop: space.md }}>
            <Notice
              tone="critical"
              title={`Could not clock ${clocking.variables.action === 'clock-in' ? 'in' : 'out'}. ${clocking.error.message}`}
            />
          </View>
        ) : clocking.isSuccess ? (
          <View style={{ marginTop: space.md }}>
            <Notice
              tone={clocking.data.located ? 'positive' : 'caution'}
              title={`Clocked ${clocking.data.action === 'clock-in' ? 'in' : 'out'}${
                clocking.data.located
                  ? '.'
                  : ' without your location. Check that location is on and allowed for this app.'
              }`}
            />
          </View>
        ) : null}
      </View>

      {query.isPending ? (
        <ScreenState kind="loading" label="Loading visits" />
      ) : query.isError && !query.data ? (
        <ScreenState kind="error" message={query.error.message} onRetry={() => void refetch()} />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(s) => String(s.id)}
          contentContainerStyle={{ padding: space.lg, paddingTop: 0, flexGrow: 1 }}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <Text
              variant="label"
              accessibilityRole="header"
              style={{ paddingTop: space.md, paddingBottom: space.sm }}
            >
              {section.title}
            </Text>
          )}
          ItemSeparatorComponent={() => <View style={{ height: space.sm }} />}
          renderSectionFooter={() => <View style={{ height: space.md }} />}
          renderItem={({ item }) => (
            <VisitRow
              shift={item}
              action={clockActionFor(item, now)}
              busy={clocking.isPending && clocking.variables.id === item.id}
              disabled={clocking.isPending}
              onClock={(action) => onClock(item, action)}
              onPress={() => router.push(`/patients/${item.patient.id}`, { withAnchor: true })}
            />
          )}
          onEndReached={() => {
            if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
          }}
          onEndReachedThreshold={0.4}
          refreshing={query.isRefetching && !query.isFetchingNextPage}
          onRefresh={() => void refetch()}
          ListEmptyComponent={
            <ScreenState
              kind="empty"
              title="No upcoming visits"
              hint="Visits appear here once the office books you on them."
            />
          }
          ListFooterComponent={
            query.isFetchingNextPage ? (
              <ActivityIndicator color={colors.primary} style={{ padding: space.lg }} />
            ) : undefined
          }
        />
      )}
    </SafeAreaView>
  );
}
