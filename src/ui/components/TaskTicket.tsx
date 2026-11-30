import {
  Pressable,
  StyleSheet,
  View,
  type AccessibilityActionEvent,
  type AccessibilityActionInfo,
} from 'react-native';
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
import type { CategoryColorKey } from '../../domain/types';

type State = 'pendiente' | 'ahora' | 'hecha' | 'cancelada' | 'vencida';

export function TaskTicket({
  turn,
  categoryKey,
  categoryName,
  title,
  meta,
  time,
  timeSuffix,
  state,
  alarm,
  priority,
  onPress,
  accessibilityActions,
  onAccessibilityAction,
}: {
  turn?: number;
  categoryKey?: CategoryColorKey;
  categoryName?: string;
  title: string;
  meta: string;
  time?: string;
  timeSuffix?: string;
  state: State;
  alarm?: boolean;
  priority?: 'alta' | 'media' | 'baja';
  onPress?: () => void;
  accessibilityActions?: AccessibilityActionInfo[];
  onAccessibilityAction?: (event: AccessibilityActionEvent) => void;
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
    <GlassPanel tone={tone} style={styles.ticket}>
      <View style={styles.category}>
        <FaroText variant="turn" style={{ color: done ? colors.textTertiary : colors.textPrimary }}>
          {turn !== undefined ? String(turn).padStart(2, '0') : '\u2013'}
        </FaroText>
        <View
          importantForAccessibility="no"
          style={[
            styles.categoryDot,
            { backgroundColor: categoryKey ? categoryColors[categoryKey] : colors.textTertiary },
          ]}
        />
      </View>
      <View style={styles.center}>
        <View style={styles.titleRow}>
          <FaroText
            variant="headline"
            numberOfLines={2}
            style={{
              ...(done ? styles.strike : {}),
              color: done ? colors.textTertiary : colors.textPrimary,
            }}>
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
          <FaroText
            variant="footnote"
            tone={done ? 'tertiary' : 'secondary'}
            numberOfLines={1}
            style={styles.meta}>
            {categoryName
              ? meta === 'Todo el día'
                ? `${meta} · ${categoryName}`
                : `${categoryName} · ${meta}`
              : meta}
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
          {time ? (
            <FaroText variant="mono" style={{ color: done ? colors.textTertiary : timeColor }}>
              {time}
            </FaroText>
          ) : null}
          {timeSuffix ? (
            <FaroText variant="label" tone="tertiary">
              {timeSuffix}
            </FaroText>
          ) : null}
          {priority ? (
            <View style={done ? styles.donePriority : undefined}>
              <PriorityChip priority={priority} showLabel={false} />
            </View>
          ) : null}
        </View>
      </View>
    </GlassPanel>
  );

  if (!onPress) return content;
  return (
    <Animated.View style={animated}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[
          turn !== undefined ? `Turno ${turn}` : '',
          title,
          labels[state],
          time ? `${time}${timeSuffix ? ` ${timeSuffix}` : ''}` : '',
          categoryName ? `Categoría ${categoryName}` : '',
          priority ? `Prioridad ${priority}` : '',
          alarm ? 'Con alarma' : '',
        ]
          .filter(Boolean)
          .map((part) => part.replace(/\.$/, ''))
          .join('. ')}
        onPressIn={() => scale.set(motion.ticketPressScale)}
        onPressOut={() => scale.set(1)}
        onPress={onPress}
        accessibilityActions={accessibilityActions}
        onAccessibilityAction={onAccessibilityAction}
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
  category: { width: dimensions.ticketTurnWidth, alignItems: 'center', gap: space.xxs },
  categoryDot: {
    width: dimensions.priorityDotSize,
    height: dimensions.priorityDotSize,
    borderRadius: radius.pill,
  },
  center: { flex: 1, minWidth: 0 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.xxs },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: space.xxs },
  meta: { flex: 1 },
  donePriority: { opacity: dimensions.priorityDoneOpacity },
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
