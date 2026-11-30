import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useTheme } from '../theme/ThemeProvider';
import { dimensions, motion, radius, space, touch } from '../theme/tokens';
import { FaroText } from './FaroText';
import { GlassPanel } from './GlassPanel';
import { Icon } from './Icon';
import { PriorityChip } from './PriorityChip';
import { haptic } from '../haptics';

type State = 'pendiente' | 'ahora' | 'hecha' | 'cancelada' | 'vencida';
export function TaskTicket({
  code,
  categoryKey,
  categoryShort,
  title,
  meta,
  time,
  state,
  alarm,
  priority,
  onPress,
}: {
  code: string;
  categoryKey: 'trabajo' | 'estudio' | 'personal' | 'tramites';
  categoryShort: string;
  title: string;
  meta: string;
  time: string;
  state: State;
  alarm?: boolean;
  priority?: 'alta' | 'media' | 'baja';
  onPress?: () => void;
}) {
  const { colors, category: categoryColors, led } = useTheme();
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: reduced ? 1 : withSpring(scale.get(), motion.spring.press) }],
  }));
  const done = state === 'hecha' || state === 'cancelada';
  const labels: Record<State, string> = {
    pendiente: 'Pendiente',
    ahora: 'Sigue ahora',
    hecha: 'Hecha',
    cancelada: 'Cancelada',
    vencida: 'Vencida',
  };
  const tone = state === 'ahora' ? 'now' : state === 'vencida' ? 'danger' : 'default';
  const timeColor =
    state === 'ahora' ? led.on : state === 'vencida' ? colors.danger : colors.textPrimary;
  const content = (
    <GlassPanel
      tone={tone}
      style={[styles.ticket, { opacity: done ? dimensions.ticketDoneOpacity : 1 }]}>
      <View style={styles.category}>
        <FaroText variant="label" numberOfLines={1} style={{ color: categoryColors[categoryKey] }}>
          {categoryShort}
        </FaroText>
        <FaroText variant="mono">{code}</FaroText>
      </View>
      <View style={styles.center}>
        <View style={styles.titleRow}>
          <FaroText variant="headline" numberOfLines={2} style={done ? styles.strike : undefined}>
            {title}
          </FaroText>
        </View>
        <View style={styles.metaRow}>
          {alarm ? (
            <View style={styles.alarm}>
              <View pointerEvents="none" style={[styles.alarmBorder, { borderColor: led.on }]} />
              <FaroText variant="label" style={{ color: led.on }}>
                ALARMA
              </FaroText>
            </View>
          ) : null}
          <FaroText variant="footnote" tone="secondary" numberOfLines={1} style={styles.meta}>
            {meta}
          </FaroText>
        </View>
      </View>
      <View style={styles.right}>
        {done ? (
          <Icon
            name={state === 'hecha' ? 'check' : 'close'}
            size={dimensions.statusIcon}
            color={state === 'hecha' ? colors.success : colors.textTertiary}
          />
        ) : null}
        <View style={styles.time}>
          <FaroText variant="mono" style={{ color: timeColor }}>
            {time}
          </FaroText>
          {priority ? <PriorityChip priority={priority} showLabel={false} /> : null}
        </View>
      </View>
    </GlassPanel>
  );
  if (!onPress) return content;
  return (
    <Animated.View style={animated}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${labels[state]}. ${time}. Categoría ${categoryShort}${priority ? `. Prioridad ${priority}` : ''}${alarm ? '. Con alarma' : ''}`}
        onPressIn={() => {
          scale.set(motion.ticketPressScale);
        }}
        onPressOut={() => {
          scale.set(1);
        }}
        onPress={() => {
          haptic('press');
          onPress();
        }}
        style={{ minHeight: touch.minTarget }}>
        {content}
      </Pressable>
    </Animated.View>
  );
}
const styles = StyleSheet.create({
  ticket: {
    minHeight: dimensions.ticketMinHeight,
    paddingVertical: space.sm,
    paddingHorizontal: dimensions.ticketHorizontal,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  category: { width: dimensions.ticketCategoryWidth },
  center: { flex: 1, minWidth: 0 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.xxs },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: space.xxs },
  meta: { flex: 1 },
  strike: { textDecorationLine: 'line-through' },
  alarm: {
    borderRadius: radius.sm,
    paddingVertical: dimensions.ticketAlarmVertical,
    paddingHorizontal: dimensions.ticketAlarmHorizontal,
    position: 'relative',
  },
  alarmBorder: {
    ...StyleSheet.absoluteFill,
    borderWidth: dimensions.border,
    borderRadius: radius.sm,
    opacity: dimensions.ticketAlarmBorderOpacity,
  },
  right: { flexDirection: 'row', alignItems: 'center', gap: space.xxs },
  time: { alignItems: 'flex-end', gap: space.xxs },
});
