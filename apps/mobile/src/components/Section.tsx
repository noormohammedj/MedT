import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radii, shadow, spacing } from '@/theme/tokens';
import { AppText } from './AppText';

export function Section({ title, subtitle, right, children, card }: { title: string; subtitle?: string; right?: ReactNode; children: ReactNode; card?: boolean }) {
  return (
    <View style={[styles.wrap, card && styles.card]}>
      <View style={styles.header}>
        <View style={{ flex: 1, gap: spacing.xxs }}>
          <AppText variant="heading">{title}</AppText>
          {subtitle ? (
            <AppText variant="small" tone="subtle">
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {right}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  card: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: spacing.lg, ...shadow.card },
  header: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
});
