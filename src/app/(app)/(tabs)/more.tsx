import { router, type Href } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { Button } from '@/components/Button';
import { Card, KeyValue } from '@/components/Card';
import { ListRow } from '@/components/ListRow';
import { Screen } from '@/components/Screen';
import { colors, spacing } from '@/components/theme';
import { API_URL, CHECKOUT_URL } from '@/config/env';

const LINKS: { title: string; subtitle: string; href: Href }[] = [
  { title: 'Payment intents', subtitle: 'Checkout attempts, cancel pending ones', href: '/payment-intents' },
  { title: 'Refunds', subtitle: 'Refunds executed on the gateway', href: '/refunds' },
  { title: 'Reconciliation', subtitle: 'Gateway vs local status checks', href: '/reconciliation' },
];

export default function MoreScreen() {
  const { user, logout } = useAuth();

  return (
    <Screen>
      <Card title="Account">
        <KeyValue label="Name" value={user?.name ?? '—'} />
        <KeyValue label="Email" value={user?.email ?? '—'} />
      </Card>

      <View style={styles.links}>
        {LINKS.map((l) => (
          <ListRow key={l.title} title={l.title} subtitle={l.subtitle} onPress={() => router.push(l.href)} />
        ))}
      </View>

      <Card title="Environment">
        <Text style={styles.mono} selectable>
          API: {API_URL}
        </Text>
        <Text style={styles.mono} selectable>
          Checkout: {CHECKOUT_URL}
        </Text>
      </Card>

      <Button title="Sign out" variant="secondary" onPress={() => void logout()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  links: { borderRadius: 14, overflow: 'hidden', marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border },
  mono: { fontFamily: 'monospace', fontSize: 12, color: colors.textMuted, marginBottom: spacing.xs },
});
