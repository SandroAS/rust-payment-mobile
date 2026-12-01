import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Alert, Share, StyleSheet, Text, View } from 'react-native';

import { api } from '@/api';
import { errorMessage } from '@/api/client';
import { Button } from '@/components/Button';
import { Card, KeyValue } from '@/components/Card';
import { ErrorState, LoadingState } from '@/components/States';
import { Screen } from '@/components/Screen';
import { colors, spacing } from '@/components/theme';
import { checkoutLink } from '@/config/env';
import { ProductForm, type ProductPayload } from '@/features/products/ProductForm';
import { productToForm } from '@/features/products/productSchema';
import { formatDateTime } from '@/lib/format';
import { queryKeys } from '@/lib/queryClient';

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const product = useQuery({ queryKey: queryKeys.product(id), queryFn: () => api.products.get(id) });

  const invalidateLists = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.products }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
    ]);

  const update = useMutation({
    mutationFn: (payload: ProductPayload) =>
      api.products.update(id, {
        name: payload.name,
        description: payload.description,
        price_cents: payload.price_cents,
        active: payload.active,
      }),
    onSuccess: async (updated) => {
      queryClient.setQueryData(queryKeys.product(id), updated);
      await invalidateLists();
      Alert.alert('Saved', 'Product updated.');
    },
  });

  const archive = useMutation({
    mutationFn: () => api.products.archive(id),
    onSuccess: async () => {
      queryClient.removeQueries({ queryKey: queryKeys.product(id) });
      await invalidateLists();
      router.back();
    },
  });

  if (product.isLoading) return <LoadingState />;
  if (product.error || !product.data) return <ErrorState error={product.error} onRetry={() => product.refetch()} />;

  const p = product.data;
  const link = checkoutLink(p.id);

  const confirmArchive = () =>
    Alert.alert(
      'Archive product?',
      'It disappears from lists and from the public checkout. Existing sales keep their snapshot.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Archive', style: 'destructive', onPress: () => archive.mutate() },
      ],
    );

  return (
    <Screen>
      <Stack.Screen options={{ title: p.name }} />

      <Card title="Checkout link">
        <Text style={styles.link} selectable>
          {link}
        </Text>
        {!p.active ? <Text style={styles.warning}>Inactive products are not sold on the checkout.</Text> : null}
        <View style={styles.row}>
          <View style={styles.flex}>
            <Button title="Share" onPress={() => Share.share({ message: link, url: link })} />
          </View>
          <View style={styles.flex}>
            <Button title="Copy" variant="secondary" onPress={() => Clipboard.setStringAsync(link)} />
          </View>
        </View>
      </Card>

      <Card title="Edit">
        {update.error ? (
          <Text style={styles.error} accessibilityRole="alert">
            {errorMessage(update.error)}
          </Text>
        ) : null}
        <ProductForm
          key={p.updated_at}
          defaultValues={productToForm(p)}
          submitLabel="Save changes"
          onSubmit={(payload) => update.mutateAsync(payload).catch(() => {})}
        />
      </Card>

      <Card title="Details">
        <KeyValue label="ID" value={p.id} />
        <KeyValue label="Created" value={formatDateTime(p.created_at)} />
        <KeyValue label="Updated" value={formatDateTime(p.updated_at)} />
      </Card>

      {archive.error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {errorMessage(archive.error)}
        </Text>
      ) : null}
      <Button title="Archive product" variant="danger" loading={archive.isPending} onPress={confirmArchive} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  link: { color: colors.info, marginBottom: spacing.md },
  warning: { color: colors.warning, marginBottom: spacing.md, fontSize: 12 },
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  error: { color: colors.danger, marginBottom: spacing.md },
});
