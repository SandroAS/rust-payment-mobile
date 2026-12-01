import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { api } from '@/api';
import { Button } from '@/components/Button';
import { Card, KeyValue } from '@/components/Card';
import { ErrorState, LoadingState } from '@/components/States';
import { Screen } from '@/components/Screen';
import { StatusBadge } from '@/components/StatusBadge';
import { spacing } from '@/components/theme';
import { formatDateTime } from '@/lib/format';
import { formatCents } from '@/lib/money';
import { queryKeys } from '@/lib/queryClient';

export default function RefundDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const refund = useQuery({ queryKey: queryKeys.refund(id), queryFn: () => api.refunds.get(id) });

  if (refund.isLoading) return <LoadingState />;
  if (refund.error || !refund.data) return <ErrorState error={refund.error} onRetry={() => refund.refetch()} />;

  const r = refund.data;
  return (
    <Screen refreshing={refund.isRefetching} onRefresh={() => refund.refetch()}>
      <Card title="Refund">
        <KeyValue label="Status" value={<StatusBadge status={r.status} />} />
        <KeyValue label="Amount" value={formatCents(r.amount_cents)} />
        <KeyValue label="Gateway charge" value={r.gateway_charge_id} />
        {r.failure_reason ? <KeyValue label="Failure" value={r.failure_reason} /> : null}
        <KeyValue label="Created" value={formatDateTime(r.created_at)} />
        <KeyValue label="Updated" value={formatDateTime(r.updated_at)} />
      </Card>
      <View style={styles.gap}>
        <Button title="View sale" variant="secondary" onPress={() => router.push(`/sales/${r.sale_id}`)} />
        <Button
          title="View refund request"
          variant="secondary"
          onPress={() => router.push(`/refund-requests/${r.refund_request_id}`)}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ gap: { gap: spacing.sm } });
