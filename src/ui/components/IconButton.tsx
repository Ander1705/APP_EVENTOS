import { Pressable, StyleSheet } from 'react-native';
import { dimensions, radius, touch } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Icon, type IconName } from './Icon';

export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
}: {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={[
        styles.button,
        { backgroundColor: colors.glassFill, borderColor: colors.glassBorder },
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
});
