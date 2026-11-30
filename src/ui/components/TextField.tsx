import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { dimensions, radius, space, type } from '../theme/tokens';
import { FaroText } from './FaroText';
import { Icon } from './Icon';

export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  helper,
  error,
  multiline,
  maxLength,
  autoFocus,
}: {
  label: string;
  value: string;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  helper?: string;
  error?: string;
  multiline?: boolean;
  maxLength?: number;
  autoFocus?: boolean;
}) {
  const { colors, scheme } = useTheme();
  const [focused, setFocused] = useState(false);
  const inputStyle: TextInputProps['style'] = [
    type.body,
    styles.input,
    {
      color: colors.textPrimary,
      backgroundColor: colors.glassFill,
      borderColor: error ? colors.danger : focused ? colors.focus : colors.glassBorder,
      borderWidth: focused && !error ? dimensions.focusBorder : dimensions.border,
      outlineWidth: 0,
    },
    multiline ? styles.multiline : null,
  ];
  return (
    <View style={{ gap: space.xs }}>
      <FaroText variant="callout" tone="secondary">
        {label}
      </FaroText>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error ?? helper}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textTertiary}
        cursorColor={colors.accentText}
        selectionColor={colors.accentText}
        keyboardAppearance={scheme === 'dark' ? 'dark' : 'light'}
        multiline={multiline}
        maxLength={maxLength}
        autoFocus={autoFocus}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={inputStyle}
      />
      {error ? (
        <View style={styles.feedback}>
          <Icon name="error" size={dimensions.statusIcon} color={colors.danger} />
          <FaroText variant="footnote" tone="danger">
            {error}
          </FaroText>
        </View>
      ) : helper ? (
        <FaroText variant="footnote" tone="tertiary">
          {helper}
        </FaroText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: dimensions.fieldMinHeight,
    paddingHorizontal: dimensions.fieldHorizontal,
    borderRadius: radius.md,
  },
  multiline: {
    minHeight: dimensions.fieldMultilineHeight,
    textAlignVertical: 'top',
    paddingTop: space.sm,
  },
  feedback: { flexDirection: 'row', alignItems: 'center', gap: space.xxs },
});
