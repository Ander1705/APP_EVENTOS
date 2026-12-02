import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useFocusEffect } from 'expo-router';
import { formatDayTitle, toLocalParts, DEFAULT_TIMEZONE } from '../../domain/day';
import { countsByDate, dayDiscipline, monthCells, streaks } from '../../domain/discipline';
import type { DayDiscipline } from '../../domain/discipline';
import type { LocalDate, Task } from '../../domain/types';
import { listTasksBetween } from '../../data/tasks';
import { useSettingsStore } from '../../features/settings/store';
import { useTasksStore } from '../../features/tasks/store';
import { BottomSheet } from '../../ui/components/BottomSheet';
import { FaroText } from '../../ui/components/FaroText';
import { IconButton } from '../../ui/components/IconButton';
import { LedDisplay } from '../../ui/components/LedDisplay';
import { PlanningTask } from '../../ui/components/PlanningTask';
import { Screen } from '../../ui/components/Screen';
import { useTheme } from '../../ui/theme/ThemeProvider';
import { dimensions, radius, rhythm, shadow, space } from '../../ui/theme/tokens';

const monthNames = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];
const weekdays = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
function shiftMonth(year: number, month: number, delta: number) {
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}

export default function MonthScreen() {
  const db = useSQLiteContext();
  const { colors, category, led } = useTheme();
  const [openedOn] = useState(() => toLocalParts(Date.now(), DEFAULT_TIMEZONE).date);
  const today = useTasksStore((state) => state.today) ?? openedOn;
  const preferences = useSettingsStore((state) => state.preferences);
  const categories = useTasksStore((state) => state.categories);
  const [visible, setVisible] = useState(() => {
    const [year, month] = today.split('-').map(Number);
    return { year: year!, month: month! };
  });
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selected, setSelected] = useState<LocalDate | null>(null);
  const refresh = useCallback(() => {
    const last = new Date(Date.UTC(visible.year, visible.month, 0)).getUTCDate();
    void listTasksBetween(
      db,
      '0001-01-01',
      `${String(visible.year).padStart(4, '0')}-${String(visible.month).padStart(2, '0')}-${String(last).padStart(2, '0')}`,
    ).then(setTasks);
  }, [db, visible]);
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );
  const counts = useMemo(() => countsByDate(tasks), [tasks]);
  const discipline = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(counts)
          .filter(([date]) => date <= today)
          .map(([date, value]) => [
            date,
            dayDiscipline(value, preferences.discipline.goal, preferences.discipline.percent),
          ]),
      ) as Record<LocalDate, DayDiscipline>,
    [counts, preferences.discipline, today],
  );
  const streak = streaks(discipline, today);
  const cells = monthCells(visible.year, visible.month);
  const selectedTasks = selected
    ? tasks.filter((task) => task.date === selected && task.status !== 'cancelada')
    : [];
  const cellState = (date: LocalDate) =>
    date > today
      ? 'por venir'
      : discipline[date] === 'cumplido'
        ? 'cumplido'
        : discipline[date] === 'parcial'
          ? 'a medias'
          : 'sin cumplir';
  const palette = (state: DayDiscipline) =>
    state === 'cumplido'
      ? { backgroundColor: colors.accent, borderColor: colors.accent, color: colors.onAccent }
      : state === 'parcial'
        ? {
            backgroundColor: colors.dangerFill,
            borderColor: colors.dangerBorder,
            color: colors.accentText,
          }
        : {
            backgroundColor: colors.glassFill,
            borderColor: colors.glassBorder,
            color: colors.textTertiary,
          };
  const monthTitle = `${monthNames[visible.month - 1]}${visible.year === Number(today.slice(0, 4)) ? '' : ` ${visible.year}`}`;
  const sheetCounts = selected ? counts[selected] : undefined;
  const percentage = sheetCounts?.planned
    ? Math.round((sheetCounts.done * 100) / sheetCounts.planned)
    : 0;
  return (
    <Screen
      scroll
      modalOpen={selected !== null}
      overlay={
        <BottomSheet
          visible={selected !== null}
          onClose={() => setSelected(null)}
          title={selected ? formatDayTitle(selected) : ''}>
          {selected ? (
            <>
              <View style={styles.sheetSummary}>
                <FaroText variant="callout">
                  {cellState(selected) === 'por venir'
                    ? 'Por venir'
                    : cellState(selected) === 'cumplido'
                      ? 'Cumplido'
                      : cellState(selected) === 'a medias'
                        ? 'A medias'
                        : 'Sin cumplir'}
                </FaroText>
                <FaroText variant="footnote" tone="secondary">
                  {sheetCounts?.planned
                    ? `${sheetCounts.done} de ${sheetCounts.planned} hechas · ${percentage}%`
                    : 'Sin tareas'}
                </FaroText>
              </View>
              {selectedTasks.length ? (
                selectedTasks.map((task) => (
                  <PlanningTask
                    key={task.id}
                    task={task}
                    categories={categories}
                    onPress={() => setSelected(null)}
                  />
                ))
              ) : (
                <FaroText variant="body" tone="secondary">
                  Nada planeado este día.
                </FaroText>
              )}
            </>
          ) : null}
        </BottomSheet>
      }>
      <View style={styles.header}>
        <FaroText variant="largeTitle" accessibilityRole="header">
          {monthTitle}
        </FaroText>
        <View style={styles.controls}>
          <IconButton
            icon="chevron_left"
            accessibilityLabel="Mes anterior"
            onPress={() => setVisible((value) => shiftMonth(value.year, value.month, -1))}
          />
          <IconButton
            icon="chevron_right"
            accessibilityLabel="Mes siguiente"
            onPress={() => setVisible((value) => shiftMonth(value.year, value.month, 1))}
          />
        </View>
      </View>
      <LedDisplay
        accessibilityLabel={`Racha de ${streak.current} ${streak.current === 1 ? 'día' : 'días'}. Mejor racha: ${streak.best}.`}
        time={String(streak.current).padStart(2, '0')}
        title="DÍAS DE RACHA"
        meta={`Mejor racha: ${streak.best} · Meta: ${preferences.discipline.goal} ${preferences.discipline.goal === 1 ? 'tarea' : 'tareas'} y el ${preferences.discipline.percent}% de lo planeado`}
      />
      <View
        style={[styles.week, styles.weekdayRow]}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden>
        {weekdays.map((day, index) => (
          <FaroText key={`${day}-${index}`} variant="label" tone="tertiary" style={styles.weekday}>
            {day}
          </FaroText>
        ))}
      </View>
      {/* Cada semana es su propia fila de 7: así ninguna celda puede saltar de línea. */}
      {Array.from({ length: cells.length / 7 }, (_, week) => (
        <View key={`semana-${week}`} style={styles.week}>
          {cells.slice(week * 7, week * 7 + 7).map((date, index) => {
            if (!date)
              return (
                <View
                  key={`blank-${week}-${index}`}
                  style={[styles.cell, styles.day, styles.blank]}
                />
              );
            const state = cellState(date);
            const style = palette(state === 'por venir' ? 'vacio' : (discipline[date] ?? 'vacio'));
            const count = counts[date];
            const pending = tasks
              .filter((task) => task.date === date && task.status === 'pendiente')
              .slice(0, 3);
            return (
              <Pressable
                key={date}
                accessibilityRole="button"
                accessibilityLabel={`${formatDayTitle(date)}: ${state}, ${count?.done ?? 0} de ${count?.planned ?? 0} hechas`}
                onPress={() => setSelected(date)}
                style={[
                  styles.cell,
                  styles.day,
                  {
                    backgroundColor: style.backgroundColor,
                    borderColor: date === today ? colors.textPrimary : style.borderColor,
                    borderWidth: date === today ? 2 : 1,
                  },
                  state === 'cumplido' ? { boxShadow: shadow.ledCell, elevation: 6 } : null,
                ]}>
                <FaroText
                  variant="footnote"
                  style={{ color: state === 'por venir' ? colors.textPrimary : style.color }}>
                  {Number(date.slice(-2))}
                </FaroText>
                <View style={styles.dots}>
                  {pending.map((task) => {
                    const categoryItem = categories.find((item) => item.id === task.categoryId);
                    return (
                      <View
                        key={task.id}
                        style={[
                          styles.dot,
                          {
                            backgroundColor: categoryItem
                              ? category[categoryItem.colorKey]
                              : colors.textTertiary,
                          },
                        ]}
                      />
                    );
                  })}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
      <View style={styles.legend}>
        {(
          [
            ['cumplido', 'Cumplido'],
            ['parcial', 'A medias'],
            ['vacio', 'Sin cumplir'],
          ] as const
        ).map(([state, label]) => {
          const color = palette(state);
          return (
            <View key={label} style={styles.legendItem}>
              <View
                style={[
                  styles.legendSquare,
                  { backgroundColor: color.backgroundColor, borderColor: color.borderColor },
                ]}
              />
              <FaroText variant="footnote">{label}</FaroText>
            </View>
          );
        })}
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: led.on }]} />
          <FaroText variant="footnote">Tareas</FaroText>
        </View>
      </View>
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
  week: { flexDirection: 'row', gap: space.xxs, marginBottom: space.xxs },
  weekdayRow: { marginTop: rhythm.section },
  weekday: { flex: 1, textAlign: 'center', paddingVertical: space.xs },
  cell: { flex: 1, minWidth: 0, aspectRatio: 1 },
  day: { borderRadius: radius.sm, padding: space.xxs, justifyContent: 'space-between' },
  blank: { borderWidth: dimensions.border, borderColor: 'transparent' },
  dots: { flexDirection: 'row', gap: space.xxs, alignItems: 'center' },
  dot: {
    width: dimensions.priorityDotSize,
    height: dimensions.priorityDotSize,
    borderRadius: radius.pill,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    alignItems: 'center',
    marginTop: space.md,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: space.xxs },
  legendSquare: { width: 12, height: 12, borderWidth: 1, borderRadius: 3 },
  sheetSummary: { gap: space.xxs },
});
