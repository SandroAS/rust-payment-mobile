import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { humanize } from '@/lib/format';

import { colors, radius, spacing } from './theme';

interface Props<T extends string> {
  options: readonly T[];
  value: T | undefined;
  onChange: (value: T | undefined) => void;
}

/** Horizontal status filter; "All" clears the filter. */
export function FilterChips<T extends string>({ options, value, onChange }: Props<T>) {
  const items: (T | undefined)[] = [undefined, ...options];
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
      style={styles.scroll}
    >
      {items.map((opt) => {
        const selected = opt === value;
        return (
          <Pressable
            key={opt ?? '__all'}
            onPress={() => onChange(opt)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={[styles.chip, selected && styles.chipSelected]}
          >
            <Text style={[styles.text, selected && styles.textSelected]}>
              {opt ? humanize(opt) : 'All'}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, backgroundColor: colors.background },
  container: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: { backgroundColor: colors.text, borderColor: colors.text },
  text: { fontSize: 13, color: colors.text },
  textSelected: { color: colors.surface, fontWeight: '600' },
});
