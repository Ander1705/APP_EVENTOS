import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { haptic } from '../haptics';
import { useTheme } from '../theme/ThemeProvider';
import { motion, radius, space } from '../theme/tokens';
import { swipeDecision } from '../swipe';
import { FaroText } from './FaroText';
import { Icon } from './Icon';

export function SwipeableRow({
  children,
  onComplete,
  onCancel,
  enabled = true,
}: {
  children: ReactNode;
  onComplete: () => Promise<void> | void;
  onCancel: () => Promise<void> | void;
  enabled?: boolean;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const width = useSharedValue(0);
  const translateX = useSharedValue(0);
  const startX = useSharedValue(0);
  const crossed = useSharedValue(false);
  const completeRef = useRef(onComplete);
  const cancelRef = useRef(onCancel);
  useEffect(() => {
    completeRef.current = onComplete;
    cancelRef.current = onCancel;
  }, [onComplete, onCancel]);
  const restore = useCallback(
    () => translateX.set(withSpring(0, motion.spring.swipeBack)),
    [translateX],
  );
  const settle = useCallback(
    (decision: 'complete' | 'cancel') => {
      const action = decision === 'complete' ? completeRef.current : cancelRef.current;
      void Promise.resolve(action()).catch(restore);
    },
    [restore],
  );
  const gesture = usePanGesture({
    activeOffsetX: [-motion.swipe.activeOffsetX, motion.swipe.activeOffsetX],
    failOffsetY: [-motion.swipe.failOffsetY, motion.swipe.failOffsetY],
    onActivate: () => {
      'worklet';
      startX.set(translateX.get());
    },
    onUpdate: (event) => {
      'worklet';
      const next = startX.get() + event.translationX;
      translateX.set(next);
      const threshold = motion.swipe.distanceRatio * width.get();
      const nowCrossed = Math.abs(next) >= threshold;
      if (nowCrossed !== crossed.get()) {
        crossed.set(nowCrossed);
        scheduleOnRN(haptic, 'snap');
      }
    },
    onDeactivate: (event) => {
      'worklet';
      crossed.set(false);
      const current = translateX.get();
      const decision = swipeDecision(current, event.velocityX, width.get());
      if (decision !== 'none') {
        scheduleOnRN(haptic, decision === 'complete' ? 'confirm' : 'reject');
        const target = decision === 'complete' ? width.get() + 40 : -(width.get() + 40);
        translateX.set(
          reduced
            ? withTiming(target, { duration: motion.duration.fast }, (done) => {
                if (done) scheduleOnRN(settle, decision);
              })
            : withSpring(
                target,
                { ...motion.spring.swipeBack, velocity: event.velocityX, overshootClamping: true },
                (done) => {
                  if (done) scheduleOnRN(settle, decision);
                },
              ),
        );
      } else
        translateX.set(
          reduced
            ? withTiming(0, { duration: motion.duration.fast })
            : withSpring(0, { ...motion.spring.swipeBack, velocity: event.velocityX }),
        );
    },
  });
  const leftStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.get(),
      [0, motion.swipe.distanceRatio * width.get()],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  }));
  const rightStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      -translateX.get(),
      [0, motion.swipe.distanceRatio * width.get()],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  }));
  const cardStyle = useAnimatedStyle(() => ({ transform: [{ translateX: translateX.get() }] }));
  const iconStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: interpolate(
          Math.abs(translateX.get()),
          [0, motion.swipe.distanceRatio * width.get()],
          [0.85, 1],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));
  const card = (
    <Animated.View
      style={cardStyle}
      onLayout={(event) => width.set(event.nativeEvent.layout.width)}>
      {children}
    </Animated.View>
  );
  if (!enabled) return card;
  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.background,
          styles.left,
          { backgroundColor: colors.swipeComplete },
          leftStyle,
        ]}>
        <Animated.View style={iconStyle}>
          <Icon name="check" color={colors.onAccent} />
        </Animated.View>
        <FaroText variant="callout" tone="onAccent">
          Hecho
        </FaroText>
      </Animated.View>
      <Animated.View
        style={[styles.background, styles.right, { backgroundColor: colors.accent }, rightStyle]}>
        <FaroText variant="callout" tone="onAccent">
          Cancelar
        </FaroText>
        <Animated.View style={iconStyle}>
          <Icon name="close" color={colors.onAccent} />
        </Animated.View>
      </Animated.View>
      <GestureDetector gesture={gesture}>{card}</GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'relative', overflow: 'hidden', borderRadius: radius.lg },
  background: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
  },
  left: { justifyContent: 'flex-start' },
  right: { justifyContent: 'flex-end' },
});
