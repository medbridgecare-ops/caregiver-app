import { useInfiniteQuery } from '@tanstack/react-query';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { listNotices, type CaregiverNotice } from '@/api/notices';
import { ScreenState, Text } from '@/components';
import { formatDate } from '@/lib/time';
import { colors, radius, space } from '@/theme';

function Row({ notice }: { notice: CaregiverNotice }) {
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderColor: colors.line,
        borderWidth: 1,
        borderRadius: radius.surface,
        padding: space.lg,
        gap: space.xs,
      }}
    >
      <Text variant="itemTitle" accessibilityRole="header">
        {notice.title}
      </Text>
      <Text variant="secondary">{formatDate(notice.created_at)}</Text>
      <Text selectable>{notice.body}</Text>
    </View>
  );
}

export default function NoticesScreen() {
  const query = useInfiniteQuery({
    queryKey: ['notices'],
    queryFn: ({ pageParam, signal }) => listNotices(pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined,
  });

  if (query.isPending) return <ScreenState kind="loading" label="Loading notices" />;
  if (query.isError && !query.data)
    return (
      <ScreenState
        kind="error"
        message={query.error.message}
        onRetry={() => void query.refetch()}
      />
    );

  const notices = [
    ...new Map(query.data.pages.flatMap((p) => p.notices).map((n) => [n.id, n])).values(),
  ];
  return (
    <FlatList
      data={notices}
      keyExtractor={(n) => String(n.id)}
      contentContainerStyle={{ padding: space.lg, gap: space.sm, flexGrow: 1 }}
      renderItem={({ item }) => <Row notice={item} />}
      onEndReached={() => {
        if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
      }}
      onEndReachedThreshold={0.4}
      refreshing={query.isRefetching && !query.isFetchingNextPage}
      onRefresh={() => void query.refetch()}
      ListEmptyComponent={
        <ScreenState kind="empty" title="No notices" hint="Notices from the office appear here." />
      }
      ListFooterComponent={
        query.isFetchingNextPage ? (
          <ActivityIndicator color={colors.primary} style={{ padding: space.lg }} />
        ) : undefined
      }
    />
  );
}
