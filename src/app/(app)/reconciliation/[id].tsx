import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { api } from '@/api';
import { Card, KeyValue } from '@/components/Card';
import { ListRow } from '@/components/ListRow';
import { ErrorState, LoadingState } from '@/components/States';
import { Screen } from '@/components/Screen';
import { StatusBadge } from '@/components/StatusBadge';
import { colors } from '@/components/theme';
import { formatDateTime, humanize, shortId } from '@/lib/format';
import { formatCents } from '@/lib/money';
import { queryKeys } from '@/lib/queryClient';

export default function ReconciliationRunScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const run = useQuery({
    queryKey: queryKeys.reconciliationRun(id),
    queryFn: () => api.reconciliation.getRun(id),
    // A manual run returns 202 while still running: poll until it settles.
    refetchInterval: (query) => (query.state.data?.status === 'running' ? 2000 : false),
  });

  if (run.isLoading) return <LoadingState />;
  if (run.error || !run.data) return <ErrorState error={run.error} onRetry={() => run.refetch()} />;

  const r = run.data;
  const items = r.items ?? [];
  return (
    <Screen refreshing={run.isRefetching} onRefresh={() => run.refetch()}>
      <Card title="Run">
        <KeyValue label="Status" value={<StatusBadge status={r.status} />} />
        <KeyValue label="Trigger" value={humanize(r.trigger)} />
        <KeyValue label="Started" value={formatDateTime(r.started_at)} />
        <KeyValue label="Finished" value={formatDateTime(r.finished_at)} />
        <KeyValue label="Checked" value={r.checked} />
        <KeyValue label="Matched" value={r.matched} />
        <KeyValue label="Mismatched" value={r.mismatched} />
        <KeyValue label="Fixed" value={r.fixed} />
      </Card>

      <Card title={`Items (${items.length})`}>
        {items.length === 0 ? <Text style={styles.muted}>No divergences found.</Text> : null}
        {items.map((item) => (
          <ListRow
            key={item.id}
            title={`Sale ${shortId(item.sale_id)}: ${item.local_status} → ${item.gateway_status}`}
            subtitle={`${formatCents(item.local_amount_cents)} local · ${formatCents(item.gateway_amount_cents)} gateway · ${item.details}`}
            status={item.action === 'none' ? undefined : item.action}
            onPress={() => router.push(`/sales/${item.sale_id}`)}
          />
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({ muted: { color: colors.textMuted } });
