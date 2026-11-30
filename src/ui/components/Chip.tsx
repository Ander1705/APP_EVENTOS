import { Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { dimensions, radius, space, touch } from '../theme/tokens';
import { FaroText } from './FaroText';
import { Icon } from './Icon';
import type { IconName } from './Icon';

export function Chip({
  label,
  selected = false,
  onPress,
  accessibilityLabel,
  dotColor,
  trailingIcon,
}: {
  label: string;
  selected?: boolean;
  onPress: (event: GestureResponderEvent) => void;
  accessibilityLabel?: string;
  dotColor?: string;
  trailingIcon?: IconName;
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
      {dotColor ? <View style={[styles.dot, { backgroundColor: dotColor }]} /> : null}
      <FaroText variant="callout" style={{ color: selected ? colors.bg : colors.textPrimary }}>
        {label}
      </FaroText>
      {trailingIcon ? (
        <Icon name={trailingIcon} size={dimensions.iconSmall} color={colors.textTertiary} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: touch.minTarget - space.xs,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: space.xs,
    paddingHorizontal: space.md,
    borderWidth: dimensions.border,
    borderRadius: radius.pill,
  },
  dot: { width: 8, height: 8, borderRadius: radius.pill },
});
