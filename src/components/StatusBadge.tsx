import { StyleSheet, Text, View } from 'react-native';

import { humanize } from '@/lib/format';

import { colors, radius } from './theme';

const TONE: Record<string, string> = {
  // success-ish
  succeeded: colors.success,
  paid: colors.success,
  approved: colors.success,
  completed: colors.success,
  active: colors.success,
  // in-flight
  pending: colors.warning,
  processing: colors.warning,
  requires_confirmation: colors.warning,
  running: colors.info,
  partially_refunded: colors.info,
  // terminal / negative
  failed: colors.danger,
  rejected: colors.danger,
  refunded: colors.neutral,
  canceled: colors.neutral,
  archived: colors.neutral,
  inactive: colors.neutral,
  status_updated: colors.info,
  flagged: colors.warning,
};

export function StatusBadge({ status }: { status: string }) {
  const tone = TONE[status] ?? colors.neutral;
  return (
    <View style={[styles.badge, { borderColor: tone, backgroundColor: `${tone}14` }]}>
      <Text style={[styles.text, { color: tone }]}>{humanize(status)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  text: { fontSize: 11, fontWeight: '700' },
});
