import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { api } from '@/api';
import { errorMessage } from '@/api/client';
import { Screen } from '@/components/Screen';
import { colors, spacing } from '@/components/theme';
import { ProductForm, type ProductPayload } from '@/features/products/ProductForm';
import { queryKeys } from '@/lib/queryClient';

export default function NewProductScreen() {
  const queryClient = useQueryClient();
  const create = useMutation({
    mutationFn: (payload: ProductPayload) => api.products.create(payload),
    onSuccess: async (product) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.products });
      await queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      router.replace(`/products/${product.id}`);
    },
  });

  return (
    <Screen>
      {create.error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {errorMessage(create.error)}
        </Text>
      ) : null}
      <ProductForm submitLabel="Create product" onSubmit={(payload) => create.mutateAsync(payload).catch(() => {})} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.danger, marginBottom: spacing.md },
});
