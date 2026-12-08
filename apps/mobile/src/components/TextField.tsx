import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { colors, radii, spacing, touchTarget, typography } from '@/theme/tokens';
import { AppText } from './AppText';

export interface TextFieldProps extends TextInputProps {
  label: string;
  /** Short explanation of why MedT asks for this field. */
  why?: string;
  error?: string;
  optional?: boolean;
  maxLengthCounter?: number;
}

export function TextField({ label, why, error, optional, maxLengthCounter, value, style, multiline, onFocus, onBlur, ...rest }: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const a11yLabel = `${label}${optional ? ', optional' : ''}`;
  return (
    <View style={styles.wrap}>
      <AppText variant="smallStrong" nativeID={`${label}-label`}>
        {label}
        {optional ? <AppText variant="small" tone="subtle"> (optional)</AppText> : null}
      </AppText>
      {why ? (
        <AppText variant="small" tone="subtle">
          {why}
        </AppText>
      ) : null}
      <TextInput
        value={value}
        accessibilityLabel={a11yLabel}
        accessibilityHint={why}
        aria-invalid={!!error}
        placeholderTextColor={colors.inkSubtle}
        multiline={multiline}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          multiline && styles.multiline,
          focused && styles.focused,
          !!error && styles.invalid,
          style,
        ]}
        {...rest}
      />
      <View style={styles.footer}>
        {error ? (
          <AppText variant="small" tone="danger" accessibilityLiveRegion="polite" style={styles.flex}>
            {error}
          </AppText>
        ) : (
          <View style={styles.flex} />
        )}
        {maxLengthCounter ? (
          <AppText variant="caption" tone="subtle" accessibilityLabel={`${value?.length ?? 0} of ${maxLengthCounter} characters`}>
            {value?.length ?? 0}/{maxLengthCounter}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  input: {
    ...typography.body,
    color: colors.ink,
    minHeight: touchTarget,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  multiline: { minHeight: 120, textAlignVertical: 'top' },
  focused: { borderColor: colors.focus, borderWidth: 2 },
  invalid: { borderColor: colors.danger, borderWidth: 2 },
  footer: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  flex: { flex: 1 },
});
