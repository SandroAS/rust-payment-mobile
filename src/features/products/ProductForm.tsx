import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { colors, spacing } from '@/components/theme';
import { formatCents, parseBRLToCents } from '@/lib/money';

import {
  emptyProductForm,
  formToPayload,
  productFormSchema,
  type ProductFormValues,
} from './productSchema';

export type ProductPayload = ReturnType<typeof formToPayload>;

interface Props {
  defaultValues?: ProductFormValues;
  submitLabel: string;
  onSubmit: (payload: ProductPayload) => Promise<unknown> | void;
}

export function ProductForm({ defaultValues = emptyProductForm, submitLabel, onSubmit }: Props) {
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues,
  });

  const priceCents = parseBRLToCents(useWatch({ control, name: 'price' }) ?? '');

  return (
    <View>
      <Controller
        control={control}
        name="name"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField label="Name" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.name?.message} />
        )}
      />
      <Controller
        control={control}
        name="description"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Description"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            multiline
            error={errors.description?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="price"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Price (BRL)"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            keyboardType="decimal-pad"
            placeholder="199,90"
            error={errors.price?.message}
            hint={priceCents !== null && priceCents > 0 ? `${formatCents(priceCents)} · ${priceCents} cents` : undefined}
          />
        )}
      />
      <Controller
        control={control}
        name="active"
        render={({ field: { onChange, value } }) => (
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Active (visible on checkout)</Text>
            <Switch
              accessibilityLabel="Active"
              value={value}
              onValueChange={onChange}
              trackColor={{ true: colors.primary, false: colors.border }}
            />
          </View>
        )}
      />
      <Button
        title={submitLabel}
        loading={isSubmitting}
        onPress={() =>
          void handleSubmit(async (values) => {
            await onSubmit(formToPayload(values));
          })()
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  switchLabel: { fontSize: 14, color: colors.text },
});
