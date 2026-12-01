import { useState } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useTheme } from '../theme/ThemeProvider';
import { dimensions, motion, opacity, radius, space, touch } from '../theme/tokens';
import { FaroText } from './FaroText';
import { Icon } from './Icon';
import type { IconName } from './Icon';
import { haptic } from '../haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
export function Button({
  label,
  onPress,
  variant = 'primary',
  tone = 'default',
  size = 'md',
  icon,
  disabled = false,
  accessibilityHint,
  accessibilityLabel,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  tone?: 'default' | 'danger';
  size?: 'md' | 'lg';
  icon?: IconName;
  disabled?: boolean;
  accessibilityHint?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [isPressed, setIsPressed] = useState(false);
  const pressed = useSharedValue(false);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: reduced ? 1 : withSpring(pressed.get() ? motion.pressScale : 1, motion.spring.press),
      },
    ],
  }));
  const backgroundColor = disabled
    ? variant === 'primary'
      ? colors.accent
      : colors.glassFill
    : variant === 'primary'
      ? isPressed
        ? colors.accentPressed
        : colors.accent
      : variant === 'secondary'
        ? colors.glassFillStrong
        : 'transparent';
  const textTone = disabled
    ? 'tertiary'
    : variant === 'primary'
      ? 'onAccent'
      : tone === 'danger'
        ? 'danger'
        : variant === 'ghost'
          ? 'accent'
          : 'primary';
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPressIn={() => {
        pressed.set(true);
        setIsPressed(true);
      }}
      onPressOut={() => {
        pressed.set(false);
        setIsPressed(false);
      }}
      onPress={() => {
        if (!disabled) {
          if (variant === 'primary') haptic('press');
          onPress?.();
        }
      }}
      style={[
        animatedStyle,
        styles.base,
        {
          minHeight: size === 'lg' ? dimensions.buttonLarge : touch.minTarget,
          paddingHorizontal: space.lg,
          borderRadius: radius.pill,
          backgroundColor,
          opacity: disabled && variant === 'primary' ? opacity.disabled : 1,
          borderWidth: variant === 'secondary' ? 1 : 0,
          borderColor: colors.glassBorder,
        },
        style,
      ]}>
      <View style={styles.inner}>
        {icon ? (
          <Icon
            name={icon}
            size={dimensions.buttonIcon}
            color={
              colors[
                textTone === 'onAccent'
                  ? 'onAccent'
                  : textTone === 'accent'
                    ? 'accentText'
                    : textTone === 'danger'
                      ? 'danger'
                      : textTone === 'tertiary'
                        ? 'textDisabled'
                        : 'textPrimary'
              ]
            }
          />
        ) : null}
        <FaroText variant="callout" tone={textTone}>
          {label}
        </FaroText>
      </View>
    </AnimatedPressable>
  );
}
const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  inner: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
