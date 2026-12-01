import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { api } from '@/api';
import { Button } from '@/components/Button';
import { FilterChips } from '@/components/FilterChips';
import { ListRow } from '@/components/ListRow';
import { PaginatedList } from '@/components/PaginatedList';
import { spacing } from '@/components/theme';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { formatCents } from '@/lib/money';
import { queryKeys } from '@/lib/queryClient';

const FILTERS = ['active', 'inactive'] as const;
type Filter = (typeof FILTERS)[number];

export default function ProductsScreen() {
  const [filter, setFilter] = useState<Filter | undefined>();
  const list = usePaginatedQuery(queryKeys.products, api.products.list, {
    active: filter === undefined ? undefined : filter === 'active',
  });

  return (
    <View style={styles.flex}>
      <View style={styles.actions}>
        <Button title="New product" onPress={() => router.push('/products/new')} />
      </View>
      <FilterChips options={FILTERS} value={filter} onChange={setFilter} />
      <PaginatedList
        {...list}
        hasNextPage={!!list.hasNextPage}
        emptyMessage="No products yet. Create your first one!"
        keyExtractor={(p) => p.id}
        renderItem={(p) => (
          <ListRow
            testID={`product-${p.id}`}
            title={p.name}
            subtitle={p.description ?? undefined}
            right={formatCents(p.price_cents, p.currency)}
            status={p.active ? 'active' : 'inactive'}
            onPress={() => router.push(`/products/${p.id}`)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  actions: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
});
