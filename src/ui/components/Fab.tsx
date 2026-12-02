import { Platform, Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic } from '../haptics';
import { useTheme } from '../theme/ThemeProvider';
import { dimensions, motion, radius, rhythm, shadow, space } from '../theme/tokens';
import { Icon } from './Icon';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
export function Fab({
  onPress,
  accessibilityLabel,
}: {
  onPress: () => void;
  accessibilityLabel: string;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const pressed = useSharedValue(false);
  const animated = useAnimatedStyle(() => ({
    transform: [
      {
        scale: reduced ? 1 : withSpring(pressed.get() ? motion.pressScale : 1, motion.spring.press),
      },
    ],
  }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPressIn={() => pressed.set(true)}
      onPressOut={() => pressed.set(false)}
      onPress={() => {
        haptic('press');
        onPress();
      }}
      style={[
        styles.fab,
        animated,
        {
          right: space.md,
          bottom: insets.bottom + space.sm + dimensions.tabBarHeight + rhythm.fabGap,
          backgroundColor: colors.accent,
          // En Android, boxShadow se recortaba en un cuadrado; ahí basta la sombra nativa (elevation).
          boxShadow: Platform.OS === 'android' ? undefined : shadow.fab,
        },
      ]}>
      <Icon name="add" color={colors.onAccent} />
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    width: dimensions.fab,
    height: dimensions.fab,
    borderRadius: radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
  },
});
