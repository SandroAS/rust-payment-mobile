import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { api } from '@/api';
import { errorMessage } from '@/api/client';
import type { Sale } from '@/api/types';
import { Button } from '@/components/Button';
import { Card, KeyValue } from '@/components/Card';
import { ErrorState, LoadingState } from '@/components/States';
import { Screen } from '@/components/Screen';
import { StatusBadge } from '@/components/StatusBadge';
import { TextField } from '@/components/TextField';
import { colors, spacing } from '@/components/theme';
import { SaleRefundForm } from '@/features/sales/SaleRefundForm';
import { formatDateTime, humanize } from '@/lib/format';
import { formatCents } from '@/lib/money';
import { queryKeys } from '@/lib/queryClient';

export default function SaleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const sale = useQuery({ queryKey: queryKeys.sale(id), queryFn: () => api.sales.get(id) });

  if (sale.isLoading) return <LoadingState />;
  if (sale.error || !sale.data) return <ErrorState error={sale.error} onRetry={() => sale.refetch()} />;

  const s = sale.data;

  return (
    <Screen refreshing={sale.isRefetching} onRefresh={() => sale.refetch()}>
      <Card title={s.product_name}>
        <KeyValue label="Status" value={<StatusBadge status={s.status} />} />
        <KeyValue label="Amount" value={formatCents(s.amount_cents, s.currency)} />
        <KeyValue label="Refunded" value={formatCents(s.refunded_cents, s.currency)} />
        <KeyValue label="Quantity" value={s.quantity} />
        <KeyValue label="Method" value={humanize(s.payment_method)} />
        <KeyValue label="Paid at" value={formatDateTime(s.paid_at)} />
        <KeyValue label="Gateway charge" value={s.gateway_charge_id} />
      </Card>

      <Card title="Customer">
        <KeyValue label="Name" value={s.customer.name} />
        <KeyValue label="Email" value={s.customer.email} />
        <KeyValue label="Document" value={s.customer.document} />
        <KeyValue label="Phone" value={s.customer.phone ?? '—'} />
      </Card>

      {/* Keyed by updated_at so the editor resets when the sale changes server-side. */}
      <NotesEditor key={s.updated_at} sale={s} onSaved={(updated) => queryClient.setQueryData(queryKeys.sale(id), updated)} />

      <SaleRefundForm sale={s} onCreated={(requestId) => router.push(`/refund-requests/${requestId}`)} />

      <Button
        title="View payment intent"
        variant="secondary"
        onPress={() => router.push(`/payment-intents/${s.payment_intent_id}`)}
      />
    </Screen>
  );
}

function NotesEditor({ sale, onSaved }: { sale: Sale; onSaved: (sale: Sale) => void }) {
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState(sale.notes ?? '');
  const save = useMutation({
    mutationFn: (value: string) => api.sales.updateNotes(sale.id, value.trim() ? value.trim() : null),
    onSuccess: async (updated) => {
      onSaved(updated);
      await queryClient.invalidateQueries({ queryKey: queryKeys.sales });
    },
  });

  return (
    <Card title="Notes">
      <TextField label="Internal notes" value={notes} onChangeText={setNotes} multiline />
      {save.error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {errorMessage(save.error)}
        </Text>
      ) : null}
      <Button
        title="Save notes"
        variant="secondary"
        disabled={notes === (sale.notes ?? '')}
        loading={save.isPending}
        onPress={() => save.mutate(notes)}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.danger, marginBottom: spacing.md },
});
