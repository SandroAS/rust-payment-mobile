import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { api } from '@/api';
import { errorMessage } from '@/api/client';
import { Button } from '@/components/Button';
import { ListRow } from '@/components/ListRow';
import { PaginatedList } from '@/components/PaginatedList';
import { colors, spacing } from '@/components/theme';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { formatDateTime, humanize } from '@/lib/format';
import { queryKeys } from '@/lib/queryClient';

export default function ReconciliationScreen() {
  const queryClient = useQueryClient();
  const list = usePaginatedQuery(queryKeys.reconciliationRuns, api.reconciliation.listRuns, {});

  const runNow = useMutation({
    mutationFn: () => api.reconciliation.runNow(),
    onSuccess: async (run) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.reconciliationRuns });
      await queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      router.push(`/reconciliation/${run.id}`);
    },
  });

  return (
    <View style={styles.flex}>
      <View style={styles.actions}>
        <Button title="Run now" loading={runNow.isPending} onPress={() => runNow.mutate()} />
        {runNow.error ? (
          <Text style={styles.error} accessibilityRole="alert">
            {errorMessage(runNow.error)}
          </Text>
        ) : null}
        <Text style={styles.hint}>Runs automatically every 15 minutes (backend cron).</Text>
      </View>
      <PaginatedList
        {...list}
        hasNextPage={!!list.hasNextPage}
        emptyMessage="No reconciliation runs yet."
        keyExtractor={(r) => r.id}
        renderItem={(r) => (
          <ListRow
            title={`${humanize(r.trigger)} · ${formatDateTime(r.started_at)}`}
            subtitle={`${r.checked} checked · ${r.mismatched} mismatched · ${r.fixed} fixed`}
            status={r.status}
            onPress={() => router.push(`/reconciliation/${r.id}`)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  actions: { padding: spacing.lg, gap: spacing.sm },
  error: { color: colors.danger },
  hint: { color: colors.textMuted, fontSize: 12 },
});
