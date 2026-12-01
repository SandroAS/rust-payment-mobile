import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { api } from '@/api';
import { errorMessage } from '@/api/client';
import type { RefundRequest } from '@/api/types';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { TextField } from '@/components/TextField';
import { colors, spacing } from '@/components/theme';
import { newIdempotencyKey } from '@/lib/idempotency';
import { formatCents } from '@/lib/money';
import { queryKeys } from '@/lib/queryClient';

type Mode = 'idle' | 'confirm-approve' | 'reject';

/**
 * Approve / reject controls for a pending refund request.
 *
 * Approval moves money, so the Idempotency-Key is generated once per request
 * shown on screen and reused for every retry of the same approval.
 */
export function RefundRequestActions({ request }: { request: RefundRequest }) {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<Mode>('idle');
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [idempotencyKey] = useState(newIdempotencyKey);

  const invalidate = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.refundRequests }),
      queryClient.invalidateQueries({ queryKey: queryKeys.refunds }),
      queryClient.invalidateQueries({ queryKey: queryKeys.sales }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
    ]);

  const approve = useMutation({
    mutationFn: () => api.refundRequests.approve(request.id, idempotencyKey),
    onSuccess: async () => {
      setMode('idle');
      await invalidate();
    },
  });

  const reject = useMutation({
    mutationFn: (why: string) => api.refundRequests.reject(request.id, why),
    onSuccess: async () => {
      setMode('idle');
      await invalidate();
    },
  });

  if (request.status !== 'pending') return null;

  const error = approve.error ?? reject.error;

  const submitReject = () => {
    const trimmed = reason.trim();
    if (trimmed.length < 3) {
      setReasonError('Tell the customer why (min. 3 characters)');
      return;
    }
    setReasonError(undefined);
    reject.mutate(trimmed);
  };

  return (
    <Card title="Decision">
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {errorMessage(error)}
        </Text>
      ) : null}

      {mode === 'idle' ? (
        <View style={styles.row}>
          <View style={styles.flex}>
            <Button title="Approve" onPress={() => setMode('confirm-approve')} />
          </View>
          <View style={styles.flex}>
            <Button title="Reject" variant="secondary" onPress={() => setMode('reject')} />
          </View>
        </View>
      ) : null}

      {mode === 'confirm-approve' ? (
        <View style={styles.gap}>
          <Text style={styles.text}>
            Refund {formatCents(request.amount_cents)} to the customer? This executes the refund on the
            payment gateway.
          </Text>
          <Button
            title="Confirm refund"
            variant="danger"
            loading={approve.isPending}
            onPress={() => approve.mutate()}
          />
          <Button title="Back" variant="secondary" disabled={approve.isPending} onPress={() => setMode('idle')} />
        </View>
      ) : null}

      {mode === 'reject' ? (
        <View>
          <TextField
            label="Rejection reason"
            value={reason}
            onChangeText={setReason}
            multiline
            error={reasonError}
          />
          <View style={styles.gap}>
            <Button title="Confirm rejection" variant="danger" loading={reject.isPending} onPress={submitReject} />
            <Button title="Back" variant="secondary" disabled={reject.isPending} onPress={() => setMode('idle')} />
          </View>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  gap: { gap: spacing.sm },
  text: { color: colors.text, fontSize: 14, lineHeight: 20 },
  error: { color: colors.danger, marginBottom: spacing.md },
});
