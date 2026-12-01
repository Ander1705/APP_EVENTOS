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
  period,
  off = false,
  accessibilityLabel,
}: {
  accessibilityLabel?: string;
  time: string;
  title?: string;
  meta?: string;
  actions?: ReactNode;
  period?: string;
  off?: boolean;
}) {
  const { led } = useTheme();
  const reduced = useReducedMotion();
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.set(
      off || reduced
        ? 1
        : withSequence(
            withTiming(0, { duration: motion.duration.ledStart }),
            withTiming(0.6, { duration: motion.duration.ledStep }),
            withTiming(0.2, { duration: motion.duration.ledStep }),
            withTiming(1, { duration: motion.duration.ledFinish, easing: Easing.out(Easing.exp) }),
          ),
    );
  }, [time, title, reduced, opacity, off]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <View
      style={[
        styles.panel,
        {
          backgroundColor: led.panel,
          borderColor: led.panelBorder,
          alignSelf: off ? 'stretch' : undefined,
        },
      ]}>
      <ThemeProvider mode="dark">
        <View
          accessible
          accessibilityLabel={
            accessibilityLabel ?? (title ? `Sigue: ${title}, a las ${time}. ${meta ?? ''}` : time)
          }>
          <View style={styles.timeRow}>
            <View style={styles.timeWrap}>
              {/\d/.test(time) ? (
                <FaroText
                  variant="ledDisplay"
                  style={[styles.timeGhost, { color: led.dim }]}
                  importantForAccessibility="no">
                  {time.replace(/\d/g, '8')}
                </FaroText>
              ) : null}
              <Animated.View style={animated}>
                <FaroText
                  variant="ledDisplay"
                  numberOfLines={1}
                  style={{
                    color: off ? led.dim : led.on,
                    textShadowColor: led.glow,
                    textShadowRadius: off ? 0 : dimensions.ledTextShadow,
                  }}>
                  {time}
                </FaroText>
              </Animated.View>
            </View>
            {period ? (
              <FaroText variant="ledTitle" style={{ color: off ? led.dim : led.on }}>
                {period}
              </FaroText>
            ) : null}
          </View>
          {title ? (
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
          ) : null}
          {meta ? (
            <FaroText variant="footnote" style={{ color: led.textSecondary }}>
              {meta}
            </FaroText>
          ) : null}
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
  timeRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs },
  timeGhost: { position: 'absolute', top: 0, left: 0 },
  actions: { flexDirection: 'row', gap: space.xs, marginTop: space.sm, flexWrap: 'wrap' },
});
