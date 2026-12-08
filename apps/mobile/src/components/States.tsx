import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, radii, spacing } from '@/theme/tokens';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { AppText } from './AppText';
import { Button } from './Button';

/** Skeleton placeholder; pulses only when reduced motion is off. */
export function LoadingState({ label = 'Loading', rows = 3 }: { label?: string; rows?: number }) {
  const reduced = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(0.6));
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.6, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, opacity]);
  return (
    <View style={styles.loading} accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityState={{ busy: true }}>
      {Array.from({ length: rows }).map((_, i) => (
        <Animated.View key={i} style={[styles.skeleton, { opacity }]}>
          <View style={[styles.bar, { width: '60%' }]} />
          <View style={[styles.bar, { width: '90%' }]} />
          <View style={[styles.bar, { width: '40%' }]} />
        </Animated.View>
      ))}
    </View>
  );
}

interface MessageProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon = 'leaf-outline', title, body, actionLabel, onAction }: MessageProps) {
  return (
    <View style={styles.message}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={28} color={colors.primary} importantForAccessibility="no" />
      </View>
      <AppText variant="heading" style={styles.center}>
        {title}
      </AppText>
      {body ? (
        <AppText tone="muted" style={styles.center}>
          {body}
        </AppText>
      ) : null}
      {actionLabel && onAction ? <Button label={actionLabel} variant="secondary" onPress={onAction} /> : null}
    </View>
  );
}

export function ErrorState({ title = 'Something went wrong', body, actionLabel = 'Try again', onAction }: Partial<MessageProps>) {
  return (
    <View style={styles.message} accessibilityLiveRegion="polite">
      <View style={[styles.iconWrap, { backgroundColor: colors.dangerSoft }]}>
        <Ionicons name="cloud-offline-outline" size={28} color={colors.danger} importantForAccessibility="no" />
      </View>
      <AppText variant="heading" style={styles.center}>
        {title}
      </AppText>
      {body ? (
        <AppText tone="muted" style={styles.center}>
          {body}
        </AppText>
      ) : null}
      {onAction ? <Button label={actionLabel} variant="secondary" icon="refresh" onPress={onAction} /> : null}
    </View>
  );
}

/** Inline banner for form-level errors and notices. */
export function Notice({ tone = 'info', title, body }: { tone?: 'info' | 'danger' | 'warning' | 'success'; title: string; body?: string }) {
  const map = {
    info: { bg: colors.infoSoft, fg: colors.info, icon: 'information-circle-outline' as const },
    danger: { bg: colors.dangerSoft, fg: colors.danger, icon: 'alert-circle-outline' as const },
    warning: { bg: colors.warningSoft, fg: colors.warning, icon: 'warning-outline' as const },
    success: { bg: colors.successSoft, fg: colors.success, icon: 'checkmark-circle-outline' as const },
  }[tone];
  return (
    <View
      style={[styles.notice, { backgroundColor: map.bg }]}
      accessibilityRole={tone === 'danger' ? 'alert' : undefined}
      accessibilityLiveRegion={tone === 'danger' ? 'assertive' : 'polite'}
    >
      <Ionicons name={map.icon} size={20} color={map.fg} importantForAccessibility="no" />
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <AppText variant="smallStrong" style={{ color: map.fg }}>
          {title}
        </AppText>
        {body ? (
          <AppText variant="small" tone="muted">
            {body}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { gap: spacing.md },
  skeleton: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  bar: { height: 12, borderRadius: 6, backgroundColor: colors.surfaceSunken },
  message: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxxl, paddingHorizontal: spacing.xl },
  iconWrap: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  notice: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, borderRadius: radii.md, alignItems: 'flex-start' },
});
