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
import { RefundRequestActions } from '@/features/refunds/RefundRequestActions';
import { formatDateTime, humanize } from '@/lib/format';
import { formatCents } from '@/lib/money';
import { queryKeys } from '@/lib/queryClient';

export default function RefundRequestDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const request = useQuery({ queryKey: queryKeys.refundRequest(id), queryFn: () => api.refundRequests.get(id) });

  if (request.isLoading) return <LoadingState />;
  if (request.error || !request.data) return <ErrorState error={request.error} onRetry={() => request.refetch()} />;

  const r = request.data;
  return (
    <Screen refreshing={request.isRefetching} onRefresh={() => request.refetch()}>
      <Card title="Refund request">
        <KeyValue label="Status" value={<StatusBadge status={r.status} />} />
        <KeyValue label="Amount" value={formatCents(r.amount_cents)} />
        <KeyValue label="Requested by" value={humanize(r.requested_by)} />
        <KeyValue label="Reason" value={r.reason} />
        {r.rejection_reason ? <KeyValue label="Rejection reason" value={r.rejection_reason} /> : null}
        <KeyValue label="Created" value={formatDateTime(r.created_at)} />
        <KeyValue label="Updated" value={formatDateTime(r.updated_at)} />
      </Card>

      <RefundRequestActions request={r} />

      <View style={styles.gap}>
        <Button title="View sale" variant="secondary" onPress={() => router.push(`/sales/${r.sale_id}`)} />
        {r.refund_id ? (
          <Button title="View refund" variant="secondary" onPress={() => router.push(`/refunds/${r.refund_id}`)} />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ gap: { gap: spacing.sm } });
