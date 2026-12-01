import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, Text } from 'react-native';

import { api } from '@/api';
import { errorMessage } from '@/api/client';
import type { Sale } from '@/api/types';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { TextField } from '@/components/TextField';
import { colors, spacing } from '@/components/theme';
import { formatCents, parseBRLToCents } from '@/lib/money';
import { queryKeys } from '@/lib/queryClient';

import { makeRefundRequestSchema, type RefundRequestFormValues } from './refundRequestSchema';

export function SaleRefundForm({ sale, onCreated }: { sale: Sale; onCreated?: (id: string) => void }) {
  const queryClient = useQueryClient();
  const remaining = sale.amount_cents - sale.refunded_cents;
  const schema = useMemo(() => makeRefundRequestSchema(remaining), [remaining]);
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RefundRequestFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { amount: '', reason: '' },
  });

  const create = useMutation({
    mutationFn: (values: RefundRequestFormValues) =>
      api.refundRequests.create({
        sale_id: sale.id,
        reason: values.reason.trim(),
        ...(values.amount ? { amount_cents: parseBRLToCents(values.amount) ?? undefined } : {}),
      }),
    onSuccess: async (created) => {
      reset();
      await queryClient.invalidateQueries({ queryKey: queryKeys.refundRequests });
      await queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      onCreated?.(created.id);
    },
  });

  if (remaining <= 0) return null;

  return (
    <Card title="Request refund">
      <Text style={styles.hint}>Left to refund: {formatCents(remaining)}</Text>
      <Controller
        control={control}
        name="amount"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Amount (optional)"
            placeholder={`Full: ${formatCents(remaining)}`}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            keyboardType="decimal-pad"
            hint="Leave empty to refund the full remaining amount"
            error={errors.amount?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="reason"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Reason"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            multiline
            error={errors.reason?.message}
          />
        )}
      />
      {create.error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {errorMessage(create.error)}
        </Text>
      ) : null}
      <Button
        title="Create refund request"
        variant="secondary"
        loading={create.isPending}
        onPress={() => void handleSubmit((values) => create.mutate(values))()}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  hint: { color: colors.textMuted, marginBottom: spacing.md },
  error: { color: colors.danger, marginBottom: spacing.md },
});
