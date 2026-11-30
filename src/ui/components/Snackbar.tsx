import { useEffect, useRef } from 'react';
import { StyleSheet, useColorScheme, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Button } from './Button';
import { FaroText } from './FaroText';
import { useTheme, ThemeProvider } from '../theme/ThemeProvider';
import { motion, radius, shadow, space } from '../theme/tokens';

export function Snackbar({
  message,
  actionLabel,
  onAction,
  onHide,
  visibleKey,
}: {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  onHide: () => void;
  visibleKey: number;
}) {
  const scheme = useColorScheme();
  const insets = useSafeAreaInsets();
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(16);
  const reduced = useReducedMotion();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    opacity.set(withTiming(1, { duration: motion.duration.base }));
    if (!reduced)
      translateY.set(
        withTiming(0, { duration: motion.duration.base, easing: Easing.out(Easing.cubic) }),
      );
    timer.current = setTimeout(() => {
      opacity.set(
        withTiming(0, { duration: motion.duration.fast }, (done) => {
          if (done) scheduleOnRN(onHide);
        }),
      );
    }, motion.duration.snackbar);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [visibleKey, onHide, opacity, translateY, reduced]);
  const style = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: reduced ? 0 : translateY.get() }],
  }));
  return (
    <ThemeProvider mode={scheme === 'dark' ? 'light' : 'dark'}>
      <SnackBody
        message={message}
        actionLabel={actionLabel}
        onAction={onAction}
        style={style}
        bottom={insets.bottom + space.xl + 60 + space.sm}
      />
    </ThemeProvider>
  );
}

function SnackBody({
  message,
  actionLabel,
  onAction,
  style,
  bottom,
}: {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  style: object;
  bottom: number;
}) {
  const { colors } = useTheme();
  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[
        styles.container,
        style,
        { bottom, backgroundColor: colors.surfaceSolid, boxShadow: shadow.fab },
      ]}>
      <View style={styles.text}>
        <FaroText variant="body">{message}</FaroText>
      </View>
      {actionLabel && onAction ? (
        <Button variant="ghost" label={actionLabel} onPress={onAction} />
      ) : null}
    </Animated.View>
  );
}
const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: space.md,
    right: space.md,
    minHeight: 56,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    elevation: 8,
  },
  text: { flex: 1 },
});
