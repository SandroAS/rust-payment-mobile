import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, Text, View } from 'react-native';

import { errorMessage, isApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthProvider';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { colors, spacing } from '@/components/theme';

import { loginSchema, type LoginValues } from './schemas';

export function LoginScreen() {
  const { login, sessionExpired } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await login({ email: values.email.trim(), password: values.password });
    } catch (e) {
      setFormError(isApiError(e) && e.status === 401 ? 'Invalid email or password' : errorMessage(e));
    }
  });

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.brand}>rust-payment</Text>
        <Text style={styles.subtitle}>Merchant back-office</Text>
      </View>

      {sessionExpired ? (
        <Text style={styles.notice} accessibilityRole="alert">
          Your session expired. Please sign in again.
        </Text>
      ) : null}

      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Email"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            error={errors.email?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Password"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            secureTextEntry
            autoComplete="password"
            error={errors.password?.message}
          />
        )}
      />

      {formError ? (
        <Text style={styles.formError} accessibilityRole="alert">
          {formError}
        </Text>
      ) : null}

      <Button title="Sign in" onPress={() => void onSubmit()} loading={isSubmitting} />

      <View style={styles.footer}>
        <Text style={styles.muted}>No account yet? </Text>
        <Link href="/register" style={styles.link}>
          Create one
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { marginTop: spacing.xl * 2, marginBottom: spacing.xl },
  brand: { fontSize: 28, fontWeight: '800', color: colors.primary },
  subtitle: { fontSize: 15, color: colors.textMuted, marginTop: spacing.xs },
  notice: {
    backgroundColor: '#FEF3C7',
    color: colors.warning,
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.md,
  },
  formError: { color: colors.danger, marginBottom: spacing.md },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.lg },
  muted: { color: colors.textMuted },
  link: { color: colors.primary, fontWeight: '600' },
});
