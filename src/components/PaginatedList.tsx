import type { ReactElement } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { EmptyState, ErrorState, LoadingState } from './States';
import { colors, spacing } from './theme';

interface Props<T> {
  items: T[];
  renderItem: (item: T) => ReactElement;
  keyExtractor: (item: T) => string;
  isLoading: boolean;
  isRefetching: boolean;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  error: unknown;
  refetch: () => unknown;
  fetchNextPage: () => unknown;
  emptyMessage: string;
  header?: ReactElement;
}

/** FlatList with pull-to-refresh, infinite scroll and loading/error/empty states. */
export function PaginatedList<T>(props: Props<T>) {
  const {
    items,
    renderItem,
    keyExtractor,
    isLoading,
    isRefetching,
    isFetchingNextPage,
    hasNextPage,
    error,
    refetch,
    fetchNextPage,
    emptyMessage,
    header,
  } = props;

  if (isLoading) return <LoadingState />;
  if (error && items.length === 0) return <ErrorState error={error} onRetry={() => refetch()} />;

  return (
    <FlatList
      data={items}
      keyExtractor={keyExtractor}
      renderItem={({ item }) => renderItem(item)}
      ListHeaderComponent={header}
      ListEmptyComponent={<EmptyState message={emptyMessage} />}
      contentContainerStyle={items.length === 0 ? styles.emptyContainer : undefined}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching && !isFetchingNextPage}
          onRefresh={() => {
            void refetch();
          }}
          tintColor={colors.primary}
        />
      }
      onEndReachedThreshold={0.4}
      onEndReached={() => {
        if (hasNextPage && !isFetchingNextPage) fetchNextPage();
      }}
      ListFooterComponent={
        isFetchingNextPage ? (
          <View style={styles.footer}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : undefined
      }
      style={styles.list}
    />
  );
}

const styles = StyleSheet.create({
  list: { backgroundColor: colors.background },
  emptyContainer: { flexGrow: 1 },
  footer: { padding: spacing.lg },
});
