import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { api } from '@/api';
import type { RefundRequestStatus } from '@/api/types';
import { FilterChips } from '@/components/FilterChips';
import { ListRow } from '@/components/ListRow';
import { PaginatedList } from '@/components/PaginatedList';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { formatDateTime, humanize } from '@/lib/format';
import { formatCents } from '@/lib/money';
import { queryKeys } from '@/lib/queryClient';

const STATUSES: readonly RefundRequestStatus[] = ['pending', 'approved', 'rejected'];

export default function RefundRequestsScreen() {
  // Pending first: this is the merchant's to-do list.
  const [status, setStatus] = useState<RefundRequestStatus | undefined>('pending');
  const list = usePaginatedQuery(queryKeys.refundRequests, api.refundRequests.list, { status });

  return (
    <View style={{ flex: 1 }}>
      <FilterChips options={STATUSES} value={status} onChange={setStatus} />
      <PaginatedList
        {...list}
        hasNextPage={!!list.hasNextPage}
        emptyMessage="Nothing here."
        keyExtractor={(r) => r.id}
        renderItem={(r) => (
          <ListRow
            title={r.reason}
            subtitle={`${humanize(r.requested_by)} · ${formatDateTime(r.created_at)}`}
            right={formatCents(r.amount_cents)}
            status={r.status}
            onPress={() => router.push(`/refund-requests/${r.id}`)}
          />
        )}
      />
    </View>
  );
}
