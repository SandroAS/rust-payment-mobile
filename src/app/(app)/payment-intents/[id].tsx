import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, StyleSheet, Text } from 'react-native';

import { api } from '@/api';
import { errorMessage } from '@/api/client';
import { Button } from '@/components/Button';
import { Card, KeyValue } from '@/components/Card';
import { ErrorState, LoadingState } from '@/components/States';
import { Screen } from '@/components/Screen';
import { StatusBadge } from '@/components/StatusBadge';
import { colors, spacing } from '@/components/theme';
import { formatDateTime, humanize } from '@/lib/format';
import { formatCents } from '@/lib/money';
import { queryKeys } from '@/lib/queryClient';

const CANCELABLE = new Set(['requires_confirmation', 'processing']);

export default function PaymentIntentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const intent = useQuery({ queryKey: queryKeys.paymentIntent(id), queryFn: () => api.paymentIntents.get(id) });

  const cancel = useMutation({
    mutationFn: () => api.paymentIntents.cancel(id),
    onSuccess: async (updated) => {
      queryClient.setQueryData(queryKeys.paymentIntent(id), updated);
      await queryClient.invalidateQueries({ queryKey: queryKeys.paymentIntents });
    },
  });

  if (intent.isLoading) return <LoadingState />;
  if (intent.error || !intent.data) return <ErrorState error={intent.error} onRetry={() => intent.refetch()} />;

  const pi = intent.data;
  const metadata = Object.entries(pi.metadata ?? {});

  return (
    <Screen refreshing={intent.isRefetching} onRefresh={() => intent.refetch()}>
      <Card title="Payment">
        <KeyValue label="Status" value={<StatusBadge status={pi.status} />} />
        <KeyValue label="Amount" value={formatCents(pi.amount_cents, pi.currency)} />
        <KeyValue label="Quantity" value={pi.quantity} />
        <KeyValue label="Method" value={humanize(pi.payment_method)} />
        {pi.payment_method === 'credit_card' ? <KeyValue label="Installments" value={pi.installments} /> : null}
        <KeyValue label="Created" value={formatDateTime(pi.created_at)} />
        <KeyValue label="Gateway order" value={pi.gateway_order_id ?? '—'} />
        <KeyValue label="Gateway charge" value={pi.gateway_charge_id ?? '—'} />
        {pi.failure_reason ? <KeyValue label="Failure" value={pi.failure_reason} /> : null}
      </Card>

      <Card title="Customer">
        <KeyValue label="Name" value={pi.customer.name} />
        <KeyValue label="Email" value={pi.customer.email} />
        <KeyValue label="Document" value={pi.customer.document} />
        <KeyValue label="Phone" value={pi.customer.phone ?? '—'} />
      </Card>

      {pi.pix ? (
        <Card title="Pix">
          <KeyValue label="Expires" value={formatDateTime(pi.pix.expires_at)} />
          <Text style={styles.mono} selectable numberOfLines={3}>
            {pi.pix.qr_code}
          </Text>
        </Card>
      ) : null}

      {metadata.length ? (
        <Card title="Metadata">
          {metadata.map(([k, v]) => (
            <KeyValue key={k} label={k} value={v} />
          ))}
        </Card>
      ) : null}

      {cancel.error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {errorMessage(cancel.error)}
        </Text>
      ) : null}

      {pi.sale_id ? (
        <Button title="View sale" variant="secondary" onPress={() => router.push(`/sales/${pi.sale_id}`)} />
      ) : null}

      {CANCELABLE.has(pi.status) ? (
        <Button
          title="Cancel payment intent"
          variant="danger"
          loading={cancel.isPending}
          onPress={() =>
            Alert.alert('Cancel payment intent?', 'The customer will not be able to complete this payment.', [
              { text: 'Keep', style: 'cancel' },
              { text: 'Cancel intent', style: 'destructive', onPress: () => cancel.mutate() },
            ])
          }
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  mono: { fontFamily: 'monospace', fontSize: 11, color: colors.textMuted, marginTop: spacing.sm },
  error: { color: colors.danger, marginBottom: spacing.md },
});
