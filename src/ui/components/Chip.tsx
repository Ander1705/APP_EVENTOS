import { Pressable, StyleSheet, type GestureResponderEvent } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { dimensions, radius, space, touch } from '../theme/tokens';
import { FaroText } from './FaroText';

export function Chip({
  label,
  selected = false,
  onPress,
  accessibilityLabel,
}: {
  label: string;
  selected?: boolean;
  onPress: (event: GestureResponderEvent) => void;
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected }}
      hitSlop={{ top: space.xxs, bottom: space.xxs }}
      onPress={onPress}
      style={[
        styles.chip,
        {
          borderColor: colors.glassBorder,
          backgroundColor: selected ? colors.textPrimary : 'transparent',
        },
      ]}>
      <FaroText variant="callout" style={{ color: selected ? colors.bg : colors.textPrimary }}>
        {label}
      </FaroText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: touch.minTarget - space.xs,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: space.md,
    borderWidth: dimensions.border,
    borderRadius: radius.pill,
  },
});
