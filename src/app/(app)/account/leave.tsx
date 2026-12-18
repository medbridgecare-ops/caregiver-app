import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { ApiError } from '@/api/client';
import { listLeave, requestLeave, type CaregiverLeaveRequest, type LeaveStatus } from '@/api/leave';
import { Button, Field, Notice, ScreenState, StatusPill, Text } from '@/components';
import { checkLeaveDates, leaveRange } from '@/features/leave/dates';
import { colors, radius, space, type Tone } from '@/theme';

const status: Record<LeaveStatus, { tone: Tone; label: string }> = {
  pending: { tone: 'caution', label: 'Waiting for a decision' },
  approved: { tone: 'positive', label: 'Approved' },
  declined: { tone: 'critical', label: 'Declined' },
};

function Row({ item }: { item: CaregiverLeaveRequest }) {
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderColor: colors.line,
        borderWidth: 1,
        borderRadius: radius.surface,
        padding: space.lg,
        gap: space.sm,
      }}
    >
      <Text variant="itemTitle">{leaveRange(item.starts_on, item.ends_on)}</Text>
      <StatusPill {...status[item.status]} />
      {item.reason ? <Text variant="secondary">Your reason: {item.reason}</Text> : null}
      {item.decline_reason ? <Text>Why it was declined: {item.decline_reason}</Text> : null}
    </View>
  );
}

function RequestForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<{ starts_on?: string; ends_on?: string }>({});
  const send = useMutation({ mutationFn: requestLeave, onSuccess: onDone });
  const failure = send.error;
  const server = failure instanceof ApiError ? failure : null;

  const submit = () => {
    const checked = checkLeaveDates(from, to);
    setErrors(checked.errors);
    send.reset();
    const { starts_on, ends_on } = checked;
    if (!starts_on || !ends_on || Object.keys(checked.errors).length) return;
    send.mutate({ starts_on, ends_on, reason: reason.trim() || null });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView
        contentContainerStyle={{ padding: space.lg, gap: space.lg }}
        keyboardShouldPersistTaps="handled"
      >
        <Text variant="sectionTitle" accessibilityRole="header">
          Request leave
        </Text>
        <Field
          label="First day off"
          placeholder="DD/MM/YYYY"
          keyboardType="numbers-and-punctuation"
          value={from}
          onChangeText={setFrom}
          editable={!send.isPending}
          error={errors.starts_on ?? server?.firstError('starts_on')}
        />
        <Field
          label="Last day off"
          placeholder="DD/MM/YYYY"
          hint="For a single day, enter the same date again."
          keyboardType="numbers-and-punctuation"
          value={to}
          onChangeText={setTo}
          editable={!send.isPending}
          error={errors.ends_on ?? server?.firstError('ends_on')}
        />
        <Field
          label="Reason (optional)"
          hint="No need to include health details."
          value={reason}
          onChangeText={setReason}
          maxLength={500}
          multiline
          editable={!send.isPending}
          error={server?.firstError('reason')}
        />
        {failure ? <Notice tone="critical" title={failure.message} /> : null}
        <Button label="Send request" loading={send.isPending} onPress={submit} />
        <Button label="Cancel" variant="secondary" disabled={send.isPending} onPress={onCancel} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export default function LeaveScreen() {
  const client = useQueryClient();
  const [asking, setAsking] = useState(false);
  const query = useInfiniteQuery({
    queryKey: ['leave'],
    queryFn: ({ pageParam, signal }) => listLeave(pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined,
  });

  if (asking)
    return (
      <RequestForm
        onCancel={() => setAsking(false)}
        onDone={() => {
          setAsking(false);
          void client.invalidateQueries({ queryKey: ['leave'] });
        }}
      />
    );
  if (query.isPending) return <ScreenState kind="loading" label="Loading leave" />;
  if (query.isError && !query.data)
    return (
      <ScreenState
        kind="error"
        message={query.error.message}
        onRetry={() => void query.refetch()}
      />
    );

  const items = [
    ...new Map(query.data.pages.flatMap((p) => p.requests).map((r) => [r.id, r])).values(),
  ];
  return (
    <FlatList
      data={items}
      keyExtractor={(r) => String(r.id)}
      contentContainerStyle={{ padding: space.lg, gap: space.sm, flexGrow: 1 }}
      ListHeaderComponent={<Button label="Request leave" onPress={() => setAsking(true)} />}
      renderItem={({ item }) => <Row item={item} />}
      onEndReached={() => {
        if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
      }}
      onEndReachedThreshold={0.4}
      refreshing={query.isRefetching && !query.isFetchingNextPage}
      onRefresh={() => void query.refetch()}
      ListEmptyComponent={
        <ScreenState
          kind="empty"
          title="No leave yet"
          hint="Your requests and their status appear here."
        />
      }
      ListFooterComponent={
        query.isFetchingNextPage ? (
          <ActivityIndicator color={colors.primary} style={{ padding: space.lg }} />
        ) : undefined
      }
    />
  );
}
