import { useInfiniteQuery, useMutation } from '@tanstack/react-query';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type CaregiverNotification,
} from '@/api/notifications';
import { Button, Notice, ScreenState, StatusPill, Text } from '@/components';
import {
  notificationsKey,
  useRefreshNotifications,
  useUnreadCount,
} from '@/features/notifications/queries';
import { targetFor, useOpenNotification } from '@/features/notifications/open';
import { formatDate, formatTime } from '@/lib/time';
import { colors, radius, size, space } from '@/theme';

function Row({ item, onPress }: { item: CaregiverNotification; onPress: () => void }) {
  const unread = item.read_at === null;
  const opens = targetFor(item.data) !== null;
  const pressable = unread || opens;
  const when = `${formatDate(item.created_at)}, ${formatTime(item.created_at)}`;
  return (
    <Pressable
      accessibilityRole={pressable ? 'button' : undefined}
      accessibilityLabel={`${unread ? 'New. ' : ''}${item.title}. ${item.body}. ${when}`}
      accessibilityHint={
        opens ? 'Opens it' : unread ? 'Marks this notification as read' : undefined
      }
      disabled={!pressable}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: size.minTouchTarget + 24,
        backgroundColor: pressed ? colors.sunken : unread ? colors.surface : colors.paper,
        borderColor: unread ? colors.primary : colors.line,
        borderWidth: 1,
        borderRadius: radius.surface,
        paddingHorizontal: space.lg,
        paddingVertical: space.md,
        gap: space.xs,
      })}
    >
      {unread ? <StatusPill tone="info" label="New" /> : null}
      <Text variant="itemTitle">{item.title}</Text>
      <Text>{item.body}</Text>
      <Text variant="secondary">{when}</Text>
    </Pressable>
  );
}

export default function NotificationsScreen() {
  const refresh = useRefreshNotifications();
  const open = useOpenNotification();
  const unread = useUnreadCount().data ?? 0;
  const query = useInfiniteQuery({
    queryKey: [...notificationsKey, 'list'],
    queryFn: ({ pageParam, signal }) => listNotifications(pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined,
  });
  const readOne = useMutation({ mutationFn: markNotificationRead, onSuccess: refresh });
  const readAll = useMutation({ mutationFn: markAllNotificationsRead, onSuccess: refresh });
  const failure = readAll.error ?? readOne.error;

  // A new arrival can shift page boundaries and repeat a row across pages.
  const items = [
    ...new Map(
      query.data?.pages.flatMap((p) => p.notifications).map((n) => [n.id, n]) ?? [],
    ).values(),
  ];

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <View style={{ padding: space.lg, gap: space.md }}>
        <Text variant="screenTitle">Notifications</Text>
        {unread > 0 ? (
          <Button
            label="Mark all as read"
            variant="secondary"
            loading={readAll.isPending}
            onPress={() => {
              readOne.reset();
              readAll.mutate();
            }}
          />
        ) : null}
        {failure ? (
          <Notice tone="critical" title={`Could not mark as read. ${failure.message}`} />
        ) : null}
      </View>

      {query.isPending ? (
        <ScreenState kind="loading" label="Loading notifications" />
      ) : query.isError && !query.data ? (
        <ScreenState
          kind="error"
          message={query.error.message}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(n) => n.id}
          contentContainerStyle={{ padding: space.lg, paddingTop: 0, gap: space.sm, flexGrow: 1 }}
          renderItem={({ item }) => (
            <Row
              item={item}
              onPress={() => {
                readAll.reset();
                if (item.read_at === null) readOne.mutate(item.id);
                open(item.data);
              }}
            />
          )}
          onEndReached={() => {
            if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
          }}
          onEndReachedThreshold={0.4}
          refreshing={query.isRefetching && !query.isFetchingNextPage}
          onRefresh={refresh}
          ListEmptyComponent={
            <ScreenState
              kind="empty"
              title="No notifications yet"
              hint="Messages about your work will appear here."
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
