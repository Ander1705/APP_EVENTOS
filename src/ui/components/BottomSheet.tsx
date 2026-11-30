import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { useTheme } from '../theme/ThemeProvider';
import { dimensions, motion, radius, space, touch } from '../theme/tokens';
import { haptic } from '../haptics';
import { FaroText } from './FaroText';
import { GlassBlur } from './GlassBlur';

export function BottomSheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [rendered, setRendered] = useState(visible);
  if (visible && !rendered) setRendered(true);

  const height = useSharedValue(screenHeight);
  const translateY = useSharedValue(screenHeight);
  const scrimOpacity = useSharedValue(0);
  const sheetOpacity = useSharedValue(0);
  const closing = useRef(false);

  const finishClose = useCallback(() => {
    closing.current = false;
    setRendered(false);
    onClose();
  }, [onClose]);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    scrimOpacity.set(
      withTiming(0, { duration: reduced ? motion.duration.fast : motion.duration.base }),
    );
    sheetOpacity.set(
      withTiming(0, { duration: reduced ? motion.duration.fast : motion.duration.base }),
    );
    if (reduced) {
      translateY.set(
        withTiming(0, { duration: motion.duration.fast }, (done) => {
          if (done) scheduleOnRN(finishClose);
        }),
      );
    } else {
      translateY.set(
        withTiming(
          screenHeight,
          { duration: motion.duration.base, easing: Easing.in(Easing.cubic) },
          (done) => {
            if (done) scheduleOnRN(finishClose);
          },
        ),
      );
    }
  }, [reduced, screenHeight, scrimOpacity, sheetOpacity, translateY, finishClose]);

  useEffect(() => {
    if (visible) {
      closing.current = false;
      translateY.set(reduced ? 0 : withSpring(0, motion.spring.sheet));
      sheetOpacity.set(
        withTiming(1, { duration: reduced ? motion.duration.fast : motion.duration.base }),
      );
      scrimOpacity.set(
        withTiming(1, { duration: reduced ? motion.duration.fast : motion.duration.base }),
      );
    } else if (rendered) {
      close();
    }
  }, [visible, rendered, reduced, close, translateY, sheetOpacity, scrimOpacity]);

  useEffect(() => {
    if (!visible) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => subscription.remove();
  }, [visible, close]);

  const gesture = usePanGesture({
    onActivate: () => {
      'worklet';
      scheduleOnRN(haptic, 'dragStart');
    },
    onUpdate: (event) => {
      'worklet';
      translateY.set(event.translationY > 0 ? event.translationY : event.translationY * 0.2);
    },
    onDeactivate: (event) => {
      'worklet';
      if (translateY.get() > height.get() * 0.3 || event.velocityY > 1000) {
        scheduleOnRN(close);
      } else {
        translateY.set(withSpring(0, motion.spring.sheet));
        scheduleOnRN(haptic, 'snap');
      }
    },
  });

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }],
    opacity: sheetOpacity.get(),
  }));
  const scrimStyle = useAnimatedStyle(() => ({ opacity: scrimOpacity.get() }));
  if (!rendered) return null;

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <Animated.View
        style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, scrimStyle]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar hoja"
          onPress={close}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <KeyboardAvoidingView
        behavior="padding"
        pointerEvents="box-none"
        style={[StyleSheet.absoluteFill, styles.sheetContainer]}>
        <Animated.View
          accessibilityViewIsModal
          style={[styles.sheetPosition, sheetStyle]}
          onLayout={(event) => height.set(event.nativeEvent.layout.height)}>
          <GlassBlur
            borderRadius={radius.xl}
            material="thick"
            style={[styles.sheet, { paddingBottom: insets.bottom + space.md }]}>
            <GestureDetector gesture={gesture}>
              <View style={styles.header}>
                <View style={[styles.handle, { backgroundColor: colors.textTertiary }]} />
                <FaroText variant="title" accessibilityRole="header">
                  {title}
                </FaroText>
              </View>
            </GestureDetector>
            {children}
          </GlassBlur>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  sheetContainer: { justifyContent: 'flex-end' },
  sheetPosition: { width: '100%' },
  sheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: space.md,
    gap: space.md,
  },
  header: { minHeight: touch.minTarget, justifyContent: 'center', gap: space.sm },
  handle: {
    width: dimensions.sheetHandleWidth,
    height: dimensions.sheetHandleHeight,
    borderRadius: dimensions.sheetHandleRadius,
    alignSelf: 'center',
  },
});
