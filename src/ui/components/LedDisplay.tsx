import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { ThemeProvider, useTheme } from '../theme/ThemeProvider';
import { dimensions, motion, radius, space } from '../theme/tokens';
import { FaroText } from './FaroText';

export function LedDisplay({
  time,
  title,
  meta,
  actions,
}: {
  time: string;
  title: string;
  meta: string;
  actions?: ReactNode;
}) {
  const { led } = useTheme();
  const reduced = useReducedMotion();
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.set(
      reduced
        ? 1
        : withSequence(
            withTiming(0, { duration: motion.duration.ledStart }),
            withTiming(0.6, { duration: motion.duration.ledStep }),
            withTiming(0.2, { duration: motion.duration.ledStep }),
            withTiming(1, { duration: motion.duration.ledFinish, easing: Easing.out(Easing.exp) }),
          ),
    );
  }, [time, title, reduced, opacity]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <View style={[styles.panel, { backgroundColor: led.panel, borderColor: led.panelBorder }]}>
      <ThemeProvider mode="dark">
        <View accessible accessibilityLabel={`Sigue: ${title}, a las ${time}. ${meta}`}>
          <View style={styles.timeWrap}>
            <FaroText
              variant="ledDisplay"
              style={{ color: led.dim }}
              importantForAccessibility="no">
              88:88
            </FaroText>
            <Animated.View style={[StyleSheet.absoluteFill, animated]}>
              <FaroText
                variant="ledDisplay"
                style={{
                  color: led.on,
                  textShadowColor: led.glow,
                  textShadowRadius: dimensions.ledTextShadow,
                }}>
                {time}
              </FaroText>
            </Animated.View>
          </View>
          <Animated.View style={animated}>
            <FaroText
              variant="ledTitle"
              numberOfLines={2}
              style={{
                color: led.on,
                textTransform: 'uppercase',
                textShadowColor: led.glow,
                textShadowRadius: dimensions.ledTextShadow,
              }}>
              {title.toUpperCase()}
            </FaroText>
          </Animated.View>
          <FaroText variant="footnote" style={{ color: led.textSecondary }}>
            {meta}
          </FaroText>
        </View>
        {actions ? <View style={styles.actions}>{actions}</View> : null}
      </ThemeProvider>
    </View>
  );
}
const styles = StyleSheet.create({
  panel: {
    borderWidth: dimensions.border,
    borderRadius: radius.lg,
    padding: space.md,
    gap: space.xs,
  },
  timeWrap: { position: 'relative', alignSelf: 'flex-start' },
  actions: { flexDirection: 'row', gap: space.xs, marginTop: space.sm, flexWrap: 'wrap' },
});
