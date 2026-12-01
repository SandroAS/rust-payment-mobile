import { Stack } from 'expo-router';

import { colors } from '@/components/theme';

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.text },
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="products/new" options={{ title: 'New product', presentation: 'modal' }} />
      <Stack.Screen name="products/[id]" options={{ title: 'Product' }} />
      <Stack.Screen name="sales/[id]" options={{ title: 'Sale' }} />
      <Stack.Screen name="payment-intents/index" options={{ title: 'Payment intents' }} />
      <Stack.Screen name="payment-intents/[id]" options={{ title: 'Payment intent' }} />
      <Stack.Screen name="refund-requests/[id]" options={{ title: 'Refund request' }} />
      <Stack.Screen name="refunds/index" options={{ title: 'Refunds' }} />
      <Stack.Screen name="refunds/[id]" options={{ title: 'Refund' }} />
      <Stack.Screen name="reconciliation/index" options={{ title: 'Reconciliation' }} />
      <Stack.Screen name="reconciliation/[id]" options={{ title: 'Reconciliation run' }} />
    </Stack>
  );
}
