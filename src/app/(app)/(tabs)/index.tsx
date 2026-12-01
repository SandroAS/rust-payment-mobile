import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { Card, KeyValue } from '@/components/Card';
import { ErrorState, LoadingState } from '@/components/States';
import { Screen } from '@/components/Screen';
import { StatusBadge } from '@/components/StatusBadge';
import { colors, radius, spacing } from '@/components/theme';
import { useDashboard } from '@/features/dashboard/useDashboard';
import { formatDateTime } from '@/lib/format';
import { formatCents } from '@/lib/money';

function Kpi({ label, value, onPress }: { label: string; value: string; onPress?: () => void }) {
  return (
    <Pressable style={styles.kpi} onPress={onPress} disabled={!onPress} accessibilityRole="button">
      <Text style={styles.kpiValue}>{value}</Text>
      <Text style={styles.kpiLabel}>{label}</Text>
    </Pressable>
  );
}

export default function DashboardScreen() {
  const { user } = useAuth();
  const { data, isLoading, error, refetch, isRefetching } = useDashboard();

  if (isLoading) return <LoadingState />;
  if (error || !data) return <ErrorState error={error} onRetry={() => refetch()} />;
  const { lastRun } = data;

  return (
    <Screen refreshing={isRefetching} onRefresh={() => refetch()}>
      <Text style={styles.greeting}>Hello{user ? `, ${user.name}` : ''}</Text>

      <View style={styles.grid}>
        <Kpi
          label={`Net revenue (last ${data.revenueSampleSize} sales)`}
          value={formatCents(data.netCents)}
          onPress={() => router.push('/sales')}
        />
        <Kpi label="Sales" value={String(data.salesCount)} onPress={() => router.push('/sales')} />
        <Kpi
          label="Pending refund requests"
          value={String(data.pendingRefundRequests)}
          onPress={() => router.push('/refund-requests')}
        />
        <Kpi label="Active products" value={String(data.activeProducts)} onPress={() => router.push('/products')} />
        <Kpi
          label="Payment intents"
          value={String(data.intentsCount)}
          onPress={() => router.push('/payment-intents')}
        />
        <Kpi
          label="Intent conversion"
          value={data.conversionRate === null ? '—' : `${Math.round(data.conversionRate * 100)}%`}
        />
      </View>

      <Card title="Revenue sample">
        <KeyValue label="Gross" value={formatCents(data.grossCents)} />
        <KeyValue label="Refunded" value={formatCents(data.refundedCents)} />
        <KeyValue label="Net" value={formatCents(data.netCents)} />
      </Card>

      <Card title="Last reconciliation">
        {lastRun ? (
          <Pressable onPress={() => router.push(`/reconciliation/${lastRun.id}`)}>
            <KeyValue label="Status" value={<StatusBadge status={lastRun.status} />} />
            <KeyValue label="Started" value={formatDateTime(lastRun.started_at)} />
            <KeyValue label="Checked / mismatched" value={`${lastRun.checked} / ${lastRun.mismatched}`} />
          </Pressable>
        ) : (
          <Text style={styles.muted}>No runs yet.</Text>
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  greeting: { fontSize: 22, fontWeight: '800', color: colors.text, marginBottom: spacing.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginBottom: spacing.lg },
  kpi: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  kpiValue: { fontSize: 22, fontWeight: '800', color: colors.text },
  kpiLabel: { fontSize: 12, color: colors.textMuted, marginTop: spacing.xs },
  muted: { color: colors.textMuted },
});
