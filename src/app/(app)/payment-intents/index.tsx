import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { api } from '@/api';
import type { PaymentIntentStatus } from '@/api/types';
import { FilterChips } from '@/components/FilterChips';
import { ListRow } from '@/components/ListRow';
import { PaginatedList } from '@/components/PaginatedList';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { formatDateTime, humanize } from '@/lib/format';
import { formatCents } from '@/lib/money';
import { queryKeys } from '@/lib/queryClient';

const STATUSES: readonly PaymentIntentStatus[] = [
  'requires_confirmation',
  'processing',
  'succeeded',
  'failed',
  'canceled',
];

export default function PaymentIntentsScreen() {
  const [status, setStatus] = useState<PaymentIntentStatus | undefined>();
  const list = usePaginatedQuery(queryKeys.paymentIntents, api.paymentIntents.list, { status });

  return (
    <View style={{ flex: 1 }}>
      <FilterChips options={STATUSES} value={status} onChange={setStatus} />
      <PaginatedList
        {...list}
        hasNextPage={!!list.hasNextPage}
        emptyMessage="No payment intents."
        keyExtractor={(pi) => pi.id}
        renderItem={(pi) => (
          <ListRow
            title={pi.customer.name}
            subtitle={`${humanize(pi.payment_method)} · ${formatDateTime(pi.created_at)}`}
            right={formatCents(pi.amount_cents, pi.currency)}
            status={pi.status}
            onPress={() => router.push(`/payment-intents/${pi.id}`)}
          />
        )}
      />
    </View>
  );
}
