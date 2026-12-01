import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { api } from '@/api';
import type { RefundStatus } from '@/api/types';
import { FilterChips } from '@/components/FilterChips';
import { ListRow } from '@/components/ListRow';
import { PaginatedList } from '@/components/PaginatedList';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { formatDateTime, shortId } from '@/lib/format';
import { formatCents } from '@/lib/money';
import { queryKeys } from '@/lib/queryClient';

const STATUSES: readonly RefundStatus[] = ['pending', 'succeeded', 'failed'];

export default function RefundsScreen() {
  const [status, setStatus] = useState<RefundStatus | undefined>();
  const list = usePaginatedQuery(queryKeys.refunds, api.refunds.list, { status });

  return (
    <View style={{ flex: 1 }}>
      <FilterChips options={STATUSES} value={status} onChange={setStatus} />
      <PaginatedList
        {...list}
        hasNextPage={!!list.hasNextPage}
        emptyMessage="No refunds yet."
        keyExtractor={(r) => r.id}
        renderItem={(r) => (
          <ListRow
            title={`Refund ${shortId(r.id)}`}
            subtitle={`Sale ${shortId(r.sale_id)} · ${formatDateTime(r.created_at)}`}
            right={formatCents(r.amount_cents)}
            status={r.status}
            onPress={() => router.push(`/refunds/${r.id}`)}
          />
        )}
      />
    </View>
  );
}
