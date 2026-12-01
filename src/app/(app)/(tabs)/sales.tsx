import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { api } from '@/api';
import type { SaleStatus } from '@/api/types';
import { FilterChips } from '@/components/FilterChips';
import { ListRow } from '@/components/ListRow';
import { PaginatedList } from '@/components/PaginatedList';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { formatDateTime } from '@/lib/format';
import { formatCents } from '@/lib/money';
import { queryKeys } from '@/lib/queryClient';

const STATUSES: readonly SaleStatus[] = ['paid', 'partially_refunded', 'refunded'];

export default function SalesScreen() {
  const [status, setStatus] = useState<SaleStatus | undefined>();
  const list = usePaginatedQuery(queryKeys.sales, api.sales.list, { status });

  return (
    <View style={{ flex: 1 }}>
      <FilterChips options={STATUSES} value={status} onChange={setStatus} />
      <PaginatedList
        {...list}
        hasNextPage={!!list.hasNextPage}
        emptyMessage="No sales yet. Share a checkout link to start selling."
        keyExtractor={(s) => s.id}
        renderItem={(s) => (
          <ListRow
            title={s.product_name}
            subtitle={`${s.customer.name} · ${formatDateTime(s.paid_at)}`}
            right={formatCents(s.amount_cents, s.currency)}
            status={s.status}
            onPress={() => router.push(`/sales/${s.id}`)}
          />
        )}
      />
    </View>
  );
}
