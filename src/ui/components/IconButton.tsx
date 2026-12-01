import { Pressable, StyleSheet } from 'react-native';
import { dimensions, opacity, radius, touch } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Icon, type IconName } from './Icon';

export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  disabled = false,
}: {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={disabled ? undefined : onPress}
      style={[
        styles.button,
        { backgroundColor: colors.glassFill, borderColor: colors.glassBorder },
        disabled ? styles.disabled : null,
      ]}>
      <Icon name={icon} size={dimensions.iconDefault} color={colors.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: touch.minTarget,
    height: touch.minTarget,
    borderRadius: radius.pill,
    borderWidth: dimensions.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  disabled: {
    opacity: opacity.disabled,
  },
});
