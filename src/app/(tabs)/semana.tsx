import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useFocusEffect } from 'expo-router';
import {
  addDays,
  DAY_OVERLOAD_MINUTES,
  dayLoad,
  formatDayTitle,
  formatDuration,
  toLocalParts,
  DEFAULT_TIMEZONE,
} from '../../domain/day';
import { countsByDate, dayDiscipline } from '../../domain/discipline';
import type { DayDiscipline } from '../../domain/discipline';
import type { LocalDate, Task } from '../../domain/types';
import { listTasksBetween } from '../../data/tasks';
import { useSettingsStore } from '../../features/settings/store';
import { useTasksStore } from '../../features/tasks/store';
import { FaroText } from '../../ui/components/FaroText';
import { IconButton } from '../../ui/components/IconButton';
import { PlanningTask } from '../../ui/components/PlanningTask';
import { Screen } from '../../ui/components/Screen';
import { useTheme } from '../../ui/theme/ThemeProvider';
import { radius, rhythm, space } from '../../ui/theme/tokens';

const names = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];
function monday(date: LocalDate) {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return addDays(date, -((day + 6) % 7));
}
export default function WeekScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [openedOn] = useState(() => toLocalParts(Date.now(), DEFAULT_TIMEZONE).date);
  const today = useTasksStore((state) => state.today) ?? openedOn;
  const preferences = useSettingsStore((state) => state.preferences);
  const categories = useTasksStore((state) => state.categories);
  const [start, setStart] = useState(() => monday(today));
  const [selected, setSelected] = useState<LocalDate>(today);
  const [tasks, setTasks] = useState<Task[]>([]);
  const refresh = useCallback(() => {
    void listTasksBetween(db, start, addDays(start, 6)).then(setTasks);
  }, [db, start]);
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );
  const grouped = useMemo(
    () =>
      new Map(
        Array.from({ length: 7 }, (_, i) => {
          const date = addDays(start, i);
          return [date, tasks.filter((task) => task.date === date)];
        }),
      ),
    [start, tasks],
  );
  const counts = useMemo(() => countsByDate(tasks), [tasks]);
  const chosen = grouped.get(selected) ?? [];
  const load = dayLoad(chosen);
  // Todas las del día menos las canceladas: las hechas se muestran tachadas, como en el boceto.
  const planned = chosen.filter((task) => task.status !== 'cancelada');
  const status = (date: LocalDate): DayDiscipline =>
    date > today
      ? 'vacio'
      : dayDiscipline(counts[date], preferences.discipline.goal, preferences.discipline.percent);
  const color = (value: DayDiscipline) =>
    value === 'cumplido' ? colors.accent : value === 'parcial' ? colors.danger : colors.glassBorder;
  return (
    <Screen scroll>
      <View style={styles.header}>
        <FaroText variant="largeTitle" accessibilityRole="header">
          Semana
        </FaroText>
        <View style={styles.controls}>
          <IconButton
            icon="chevron_left"
            accessibilityLabel="Semana anterior"
            onPress={() => {
              const next = addDays(start, -7);
              setStart(next);
              setSelected(next);
            }}
          />
          <IconButton
            icon="chevron_right"
            accessibilityLabel="Semana siguiente"
            onPress={() => {
              const next = addDays(start, 7);
              setStart(next);
              setSelected(next);
            }}
          />
        </View>
      </View>
      <View style={styles.days}>
        {Array.from({ length: 7 }, (_, index) => {
          const date = addDays(start, index);
          const dayTasks = grouped.get(date) ?? [];
          const dayState = status(date);
          const planned = dayTasks.filter((task) => task.status !== 'cancelada');
          const minutes = dayLoad(dayTasks).minutes;
          const label =
            dayState === 'cumplido'
              ? 'cumplido'
              : dayState === 'parcial'
                ? 'a medias'
                : date > today
                  ? 'por venir'
                  : 'sin cumplir';
          return (
            <Pressable
              key={date}
              accessibilityRole="button"
              accessibilityState={{ selected: selected === date }}
              accessibilityLabel={`${formatDayTitle(date)}, ${planned.length} ${planned.length === 1 ? 'tarea' : 'tareas'}, ${label}`}
              onPress={() => setSelected(date)}
              style={[
                styles.day,
                {
                  backgroundColor: selected === date ? colors.textPrimary : colors.glassFill,
                  borderColor: colors.glassBorder,
                },
              ]}>
              <FaroText
                variant="label"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                style={{ color: selected === date ? colors.bg : colors.textSecondary }}>
                {names[index]}
              </FaroText>
              <FaroText
                variant="headline"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                style={{ color: selected === date ? colors.bg : colors.textPrimary }}>
                {Number(date.slice(-2))}
              </FaroText>
              <View
                style={[
                  styles.loadTrack,
                  { backgroundColor: selected === date ? colors.bg : colors.glassBorder },
                ]}>
                <View
                  style={[
                    styles.loadFill,
                    {
                      width: `${Math.min(minutes / DAY_OVERLOAD_MINUTES, 1) * 100}%`,
                      backgroundColor: selected === date ? colors.accent : colors.textPrimary,
                    },
                  ]}
                />
              </View>
              <View style={[styles.mark, { backgroundColor: color(dayState) }]} />
            </Pressable>
          );
        })}
      </View>
      <View style={styles.dayHeading}>
        <View style={styles.copy}>
          <FaroText variant="title">
            {formatDayTitle(selected)} · {planned.length}{' '}
            {planned.length === 1 ? 'tarea' : 'tareas'}
          </FaroText>
          <FaroText variant="callout" tone="secondary">
            {formatDuration(load.minutes)}
          </FaroText>
        </View>
        {load.overloaded ? (
          <FaroText variant="callout" tone="danger">
            Día muy lleno
          </FaroText>
        ) : null}
      </View>
      {planned.length ? (
        planned.map((task) => <PlanningTask key={task.id} task={task} categories={categories} />)
      ) : (
        <FaroText variant="body" tone="secondary">
          Día libre. Toca + en Hoy para planear algo.
        </FaroText>
      )}
    </Screen>
  );
}
const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    paddingTop: rhythm.screenTop,
    marginBottom: rhythm.headerToContent,
  },
  controls: { flexDirection: 'row', gap: space.xs },
  days: { flexDirection: 'row', gap: space.xxs },
  day: {
    flex: 1,
    minWidth: 0,
    minHeight: 92,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: space.xs,
    paddingHorizontal: space.xxs,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  loadTrack: { height: 4, width: '100%', borderRadius: radius.pill, overflow: 'hidden' },
  loadFill: { height: '100%' },
  mark: { width: 10, height: 10, borderRadius: 2 },
  dayHeading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space.sm,
    marginTop: rhythm.section,
    marginBottom: rhythm.labelToContent,
  },
  copy: { flex: 1, minWidth: 0, gap: space.xxs },
});
