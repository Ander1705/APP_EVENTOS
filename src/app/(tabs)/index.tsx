import { useSQLiteContext } from 'expo-sqlite';
import { router, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import Animated, { FadeOut, LinearTransition } from 'react-native-reanimated';
import {
  addDays,
  assignTurns,
  dayLoad,
  formatDayTitle,
  formatTime12,
  formatShortDate,
  savedMessage,
  dateToLocalDate,
  dateToLocalTime,
  localDateToDate,
  formatTimeParts,
  getNextTask,
  getTaskMoment,
  overdueLabel,
  postpone,
  relativeLabel,
  suggestTimes,
  timeToMinutes,
  TOMORROW_SUGGESTED_TIMES,
} from '../../domain/day';
import type { LocalTime, Task } from '../../domain/types';
import { ValidationError } from '../../domain/validation';
import { listTemplates } from '../../data/templates';
import { useTasksStore } from '../../features/tasks/store';
import { useSettingsStore } from '../../features/settings/store';
import { BottomSheet } from '../../ui/components/BottomSheet';
import { DateTimeDialog } from '../../ui/components/DateTimeDialog';
import { Button } from '../../ui/components/Button';
import { Chip } from '../../ui/components/Chip';
import { Fab } from '../../ui/components/Fab';
import { FaroText } from '../../ui/components/FaroText';
import { IconButton } from '../../ui/components/IconButton';
import { LedDisplay } from '../../ui/components/LedDisplay';
import { Screen } from '../../ui/components/Screen';
import { TaskTicket } from '../../ui/components/TaskTicket';
import { SwipeableRow } from '../../ui/components/SwipeableRow';
import { Snackbar } from '../../ui/components/Snackbar';
import { TextField } from '../../ui/components/TextField';
import { useTheme } from '../../ui/theme/ThemeProvider';
import { motion, space } from '../../ui/theme/tokens';
import { SwitchRow } from '../../ui/components/SwitchRow';
import { summarizeOffsets, formatOffset } from '../../domain/scheduling/describe';
import { GlassPanel } from '../../ui/components/GlassPanel';
import { Icon } from '../../ui/components/Icon';

type Sheet = 'new' | 'postpone' | null;

export default function HomeScreen() {
  const db = useSQLiteContext();
  const [hasRoutines, setHasRoutines] = useState(false);
  useFocusEffect(
    useCallback(() => {
      listTemplates(db)
        .then((items) => setHasRoutines(items.length > 0))
        .catch(() => setHasRoutines(false));
    }, [db]),
  );
  const { colors, priority: priorityColors } = useTheme();
  const {
    today,
    nowMinutes,
    todayTasks,
    completedToday,
    overdue,
    upcoming,
    progress,
    tomorrowFirst,
    categories,
    refresh,
    addTask,
    complete,
    cancel,
    reschedule,
    showUndo,
    undo,
    clearUndo,
    notice,
    showNotice,
    clearNotice,
    restore,
    errorMessage,
    clearError,
  } = useTasksStore();
  const { notificationPermission, askNotificationPermission, preferences, health } =
    useSettingsStore();
  const [sheet, setSheet] = useState<Sheet>(null);
  const [title, setTitle] = useState('');
  const [selectedDay, setSelectedDay] = useState<'today' | 'tomorrow'>('today');
  const [selectedTime, setSelectedTime] = useState<LocalTime | null>(null);
  const [alarmMode, setAlarmMode] = useState(false);
  const [reminderOffsets, setReminderOffsets] = useState<number[]>(preferences.defaultOffsets);
  const [showReminderOptions, setShowReminderOptions] = useState(false);
  const [formError, setFormError] = useState<string>();
  const [showFinished, setShowFinished] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [picker, setPicker] = useState<'new-date' | 'new-time' | 'overdue-date' | null>(null);
  const [overdueId, setOverdueId] = useState<string | null>(null);

  const refreshToday = useCallback(() => {
    void refresh(db);
  }, [db, refresh]);
  useEffect(() => {
    refreshToday();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshToday();
    });
    const timer = setInterval(refreshToday, 60_000);
    return () => {
      subscription.remove();
      clearInterval(timer);
    };
  }, [refreshToday]);

  const openNew = () => {
    setTitle('');
    setSelectedDay('today');
    setSelectedTime(null);
    setAlarmMode(false);
    setReminderOffsets(preferences.defaultOffsets);
    setShowReminderOptions(false);
    setSelectedDate(null);
    setFormError(undefined);
    setSheet('new');
  };
  // Llega desde la notificación fija "+ Nueva tarea" con un valor distinto en cada toque.
  const { nueva } = useLocalSearchParams<{ nueva?: string }>();
  const [handledNueva, setHandledNueva] = useState<string>();
  if (nueva && nueva !== handledNueva) {
    setHandledNueva(nueva);
    openNew();
  }
  const next = getNextTask(todayTasks);
  const load = dayLoad(todayTasks);
  const turns = assignTurns(todayTasks);
  const finished = [
    ...new Map(
      [...todayTasks.filter((task) => task.status !== 'pendiente'), ...completedToday].map(
        (task) => [task.id, task],
      ),
    ).values(),
  ];
  const categoryFor = (task: Task) =>
    categories.find((category) => category.id === task.categoryId);
  const nextCategory = next ? categoryFor(next)?.name : undefined;
  const displayTime = next?.time ? formatTimeParts(next.time) : null;

  const save = async () => {
    try {
      const date =
        selectedDate ?? (today ? (selectedDay === 'today' ? today : addDays(today, 1)) : null);
      if (!date) return;
      const saved = await addTask(db, {
        title,
        date,
        time: selectedTime,
        alarmMode,
        reminderOffsets,
      });
      if (!saved) return;
      if (today) showNotice(savedMessage(date, selectedTime, today));
      setSheet(null);
      setTitle('');
    } catch (error) {
      if (error instanceof ValidationError) setFormError(error.message);
    }
  };

  const postponeNext = async (kind: '10min' | '1h' | 'manana') => {
    if (!next || !today) return;
    const result = postpone(next, kind, today, nowMinutes);
    await reschedule(db, next.id, result.date, result.time);
    setSheet(null);
  };
  const timeOptions =
    (selectedDate !== null &&
      selectedDate !== today &&
      selectedDate !== (today ? addDays(today, 1) : null)) ||
    selectedDay === 'tomorrow'
      ? TOMORROW_SUGGESTED_TIMES
      : suggestTimes(nowMinutes);

  return (
    <Screen
      scroll
      modalOpen={sheet !== null || picker !== null}
      overlay={
        <>
          {errorMessage ? (
            <Snackbar message={errorMessage} onHide={clearError} visibleKey={errorMessage.length} />
          ) : undo ? (
            <Snackbar
              message={undo.message}
              actionLabel="Deshacer"
              onAction={() => {
                void restore(db, undo.taskId).then(clearUndo);
              }}
              onHide={clearUndo}
              visibleKey={undo.key}
            />
          ) : notice ? (
            <Snackbar message={notice.message} onHide={clearNotice} visibleKey={notice.key} />
          ) : null}
          <Fab accessibilityLabel="Nueva tarea" onPress={openNew} />
          <BottomSheet
            visible={sheet !== null}
            onClose={() => setSheet(null)}
            title={sheet === 'new' ? 'Nueva tarea' : 'Posponer'}>
            {sheet === 'new' ? (
              <>
                <TextField
                  label="¿Qué tienes que hacer?"
                  value={title}
                  onChangeText={(value) => {
                    setTitle(value);
                    setFormError(undefined);
                  }}
                  autoFocus
                  maxLength={200}
                  error={formError}
                />
                <View style={styles.chipRow}>
                  {(['today', 'tomorrow'] as const).map((day) => (
                    <Chip
                      key={day}
                      label={day === 'today' ? 'Hoy' : 'Mañana'}
                      selected={selectedDay === day}
                      onPress={() => {
                        setSelectedDate(null);
                        setSelectedDay(day);
                        setSelectedTime(null);
                      }}
                    />
                  ))}
                  {selectedDate &&
                  selectedDate !== today &&
                  selectedDate !== (today ? addDays(today, 1) : null) ? (
                    <Chip
                      label={formatShortDate(selectedDate)}
                      selected
                      onPress={() => setPicker('new-date')}
                    />
                  ) : null}
                  <Chip label="Elegir fecha" onPress={() => setPicker('new-date')} />
                </View>
                <View style={styles.chipRow}>
                  <Chip
                    label="Sin hora"
                    selected={selectedTime === null}
                    onPress={() => setSelectedTime(null)}
                  />
                  {timeOptions.map((time) => (
                    <Chip
                      key={time}
                      label={formatTime12(time)}
                      selected={selectedTime === time}
                      onPress={() => setSelectedTime(time)}
                    />
                  ))}
                  {selectedTime && !timeOptions.includes(selectedTime) ? (
                    <Chip
                      label={formatTime12(selectedTime)}
                      selected
                      onPress={() => setPicker('new-time')}
                    />
                  ) : null}
                  <Chip label="Otra hora" onPress={() => setPicker('new-time')} />
                </View>
                <SwitchRow
                  title="Modo alarma"
                  description="Para lo que no se te puede pasar"
                  value={alarmMode}
                  onValueChange={setAlarmMode}
                />
                <View style={styles.reminderSummary}>
                  <FaroText variant="footnote" tone="secondary">
                    {summarizeOffsets(reminderOffsets)}
                  </FaroText>
                  <Button
                    variant="ghost"
                    label={showReminderOptions ? 'Listo' : 'Cambiar'}
                    onPress={() => setShowReminderOptions(!showReminderOptions)}
                  />
                </View>
                {showReminderOptions ? (
                  <View style={styles.chipRow}>
                    {[0, 10, 30, 60, 1440].map((offset) => (
                      <Chip
                        key={offset}
                        label={
                          offset === 0 ? 'A la hora' : formatOffset(offset).replace(/ antes$/, '')
                        }
                        selected={reminderOffsets.includes(offset)}
                        onPress={() =>
                          setReminderOffsets((current) =>
                            current.includes(offset)
                              ? current.filter((item) => item !== offset)
                              : [...current, offset],
                          )
                        }
                      />
                    ))}
                  </View>
                ) : null}
                <View style={styles.sheetActions}>
                  <Button variant="ghost" label="Cancelar" onPress={() => setSheet(null)} />
                  <Button
                    label="Guardar tarea"
                    disabled={!title.trim()}
                    onPress={() => void save()}
                  />
                </View>
              </>
            ) : null}
            {sheet === 'postpone' ? (
              <View style={styles.postponeActions}>
                <Button
                  variant="secondary"
                  label="10 minutos"
                  onPress={() => void postponeNext('10min')}
                />
                <Button
                  variant="secondary"
                  label="1 hora"
                  onPress={() => void postponeNext('1h')}
                />
                <Button
                  variant="secondary"
                  label="Mañana"
                  onPress={() => void postponeNext('manana')}
                />
              </View>
            ) : null}
          </BottomSheet>
          {picker === 'new-date' && today ? (
            <DateTimeDialog
              mode="date"
              value={localDateToDate(selectedDate ?? today, null)}
              minimumDate={localDateToDate(today, '00:00')}
              onPick={(date) => {
                const picked = dateToLocalDate(date);
                setSelectedDate(picked);
                setSelectedDay(picked === addDays(today, 1) ? 'tomorrow' : 'today');
                setSelectedTime(null);
              }}
              onClose={() => setPicker(null)}
            />
          ) : null}
          {picker === 'new-time' && today ? (
            <DateTimeDialog
              mode="time"
              value={localDateToDate(
                selectedDate ?? (selectedDay === 'today' ? today : addDays(today, 1)),
                selectedTime,
              )}
              onPick={(date) => setSelectedTime(dateToLocalTime(date))}
              onClose={() => setPicker(null)}
            />
          ) : null}
          {picker === 'overdue-date' && today && overdueId ? (
            <DateTimeDialog
              mode="date"
              value={localDateToDate(today, null)}
              minimumDate={localDateToDate(today, '00:00')}
              onPick={(date) => {
                const task = overdue.find((item) => item.id === overdueId);
                if (task) void reschedule(db, task.id, dateToLocalDate(date), task.time);
              }}
              onClose={() => {
                setPicker(null);
                setOverdueId(null);
              }}
            />
          ) : null}
        </>
      }>
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <FaroText variant="largeTitle" accessibilityRole="header">
              Hoy
            </FaroText>
            {today ? (
              <FaroText variant="callout" tone="secondary">
                {formatDayTitle(today)}
              </FaroText>
            ) : null}
          </View>
          <View style={styles.headerActions}>
            <IconButton
              icon="search"
              accessibilityLabel="Buscar tareas"
              onPress={() => router.push('/buscar')}
            />
            <IconButton
              icon="settings"
              accessibilityLabel="Ajustes"
              onPress={() => router.push('/ajustes')}
            />
          </View>
        </View>
        {notificationPermission === 'denied' ||
        notificationPermission === 'blocked' ||
        notificationPermission === 'undetermined' ? (
          <GlassPanel accessibilityRole="summary" style={styles.notificationNotice}>
            <Icon name="notifications_off" color={colors.accentText} />
            <View style={styles.notificationText}>
              <FaroText variant="headline">
                {notificationPermission === 'blocked'
                  ? 'Faro no puede avisarte'
                  : 'Activa los avisos'}
              </FaroText>
              <FaroText variant="footnote" tone="secondary">
                {notificationPermission === 'blocked'
                  ? 'Las notificaciones están apagadas. Actívalas en Ajustes.'
                  : 'Así Faro te avisa antes de cada tarea.'}
              </FaroText>
            </View>
            <Button
              variant="ghost"
              label="Activar"
              onPress={() => void askNotificationPermission()}
            />
          </GlassPanel>
        ) : null}
        {notificationPermission === 'granted' && (health?.pending ?? 0) > 0 ? (
          <GlassPanel accessibilityRole="summary" style={styles.notificationNotice}>
            <Icon name="error" color={colors.danger} />
            <View style={styles.notificationText}>
              <FaroText variant="headline">Tus alarmas pueden fallar</FaroText>
              <FaroText variant="footnote" tone="secondary">
                Revisa {health!.pending} {health!.pending === 1 ? 'ajuste' : 'ajustes'}.
              </FaroText>
            </View>
            <Button variant="ghost" label="Revisar" onPress={() => router.push('/asegura')} />
          </GlassPanel>
        ) : null}
        {load.count > 0 ? (
          <FaroText
            variant="footnote"
            tone="tertiary"
            style={load.overloaded ? { color: priorityColors.media } : undefined}>
            {`${load.count} ${load.count === 1 ? 'tarea' : 'tareas'}${load.minutes > 0 ? ` · ${formatDuration(load.minutes)}` : ''}${load.overloaded ? ' · Día muy lleno' : ''}`}
          </FaroText>
        ) : null}

        {next ? (
          <LedDisplay
            time={displayTime?.time ?? 'HOY'}
            period={displayTime ? (displayTime.period === 'a. m.' ? 'AM' : 'PM') : undefined}
            title={next.title}
            meta={`${nextCategory ? `${nextCategory} · ` : ''}${next.time ? relativeLabel(timeToMinutes(next.time), nowMinutes) : 'Todo el día'}`}
            actions={
              <>
                <Button
                  label="Hecho"
                  icon="check"
                  onPress={() =>
                    void complete(db, next.id).then(() => showUndo(next.id, 'Tarea hecha'))
                  }
                />
                <Button
                  variant="secondary"
                  label="Posponer"
                  icon="schedule"
                  onPress={() => setSheet('postpone')}
                />
              </>
            }
          />
        ) : null}
        {!next && todayTasks.length > 0 ? (
          <LedDisplay
            time="LISTO"
            title="Todo hecho por hoy"
            meta={
              tomorrowFirst
                ? `Mañana: ${tomorrowFirst.title}${tomorrowFirst.time ? ` a las ${formatTime12(tomorrowFirst.time)}` : ''}`
                : 'Mañana está libre'
            }
          />
        ) : null}
        {todayTasks.length === 0 && overdue.length === 0 ? (
          <View style={styles.empty}>
            <LedDisplay time="--:--" off />
            <FaroText variant="title" accessibilityRole="header">
              Hoy está libre.
            </FaroText>
            <FaroText variant="body" tone="secondary" style={styles.emptyDescription}>
              Anota lo que tengas pendiente y Faro te avisa a tiempo.
            </FaroText>
            <Button label="Planear algo" icon="add" onPress={openNew} />
            {hasRoutines ? (
              <Button
                variant="ghost"
                label="Usar una rutina"
                onPress={() => router.push('/rutinas' as Href)}
              />
            ) : null}
          </View>
        ) : null}

        {overdue.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <FaroText variant="headline" accessibilityRole="header">
                Vencidas
              </FaroText>
              <FaroText variant="footnote" tone="tertiary">
                {String(overdue.length)}
              </FaroText>
            </View>
            {overdue.map((task) => {
              const category = categoryFor(task);
              return (
                <View key={task.id} style={styles.taskGroup}>
                  <Animated.View
                    layout={LinearTransition.duration(motion.duration.base)}
                    exiting={FadeOut.duration(motion.duration.fast)}>
                    <SwipeableRow
                      onComplete={async () => {
                        await complete(db, task.id);
                        showUndo(task.id, 'Tarea hecha');
                      }}
                      onCancel={async () => {
                        await cancel(db, task.id);
                        showUndo(task.id, 'Tarea cancelada');
                      }}>
                      <TaskTicket
                        state="vencida"
                        title={task.title}
                        meta={`Reprograma o cancela${progress.has(task.id) ? ` · ${progress.get(task.id)!.done} de ${progress.get(task.id)!.total} ${progress.get(task.id)!.total === 1 ? 'paso' : 'pasos'}` : ''}`}
                        time={today ? overdueLabel(task.date, today) : task.date}
                        categoryName={category?.name}
                        categoryKey={category?.colorKey}
                        priority={task.priority !== 'media' ? task.priority : undefined}
                        alarm={task.alarmMode}
                        onPress={() =>
                          router.push({ pathname: '/tarea/[id]', params: { id: task.id } })
                        }
                        accessibilityActions={[
                          { name: 'complete', label: 'Marcar como hecha' },
                          { name: 'cancel', label: 'Cancelar tarea' },
                        ]}
                        onAccessibilityAction={(event) => {
                          if (event.nativeEvent.actionName === 'complete')
                            void complete(db, task.id).then(() => showUndo(task.id, 'Tarea hecha'));
                          if (event.nativeEvent.actionName === 'cancel')
                            void cancel(db, task.id).then(() =>
                              showUndo(task.id, 'Tarea cancelada'),
                            );
                        }}
                      />
                    </SwipeableRow>
                  </Animated.View>
                  <View style={styles.chipRow}>
                    <Chip
                      label="Hoy"
                      onPress={() => today && void reschedule(db, task.id, today, task.time)}
                    />
                    <Chip
                      label="Mañana"
                      onPress={() =>
                        today && void reschedule(db, task.id, addDays(today, 1), task.time)
                      }
                    />
                    <Chip
                      label="Elegir"
                      onPress={() => {
                        setOverdueId(task.id);
                        setPicker('overdue-date');
                      }}
                    />
                    <Chip label="Cancelar" onPress={() => void cancel(db, task.id)} />
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}

        {todayTasks.some((task) => task.status === 'pendiente') ? (
          <View style={styles.section}>
            <FaroText variant="headline" accessibilityRole="header">
              Tu día
            </FaroText>
            {todayTasks
              .filter((task) => task.status === 'pendiente')
              .map((task) => {
                const category = categoryFor(task);
                const parts = task.time ? formatTimeParts(task.time) : null;
                return (
                  <Animated.View
                    key={task.id}
                    layout={LinearTransition.duration(motion.duration.base)}
                    exiting={FadeOut.duration(motion.duration.fast)}>
                    <SwipeableRow
                      onComplete={async () => {
                        await complete(db, task.id);
                        showUndo(task.id, 'Tarea hecha');
                      }}
                      onCancel={async () => {
                        await cancel(db, task.id);
                        showUndo(task.id, 'Tarea cancelada');
                      }}>
                      <TaskTicket
                        key={task.id}
                        turn={turns.get(task.id)}
                        state={getTaskMoment(task, today!, next?.id ?? null)}
                        title={task.title}
                        meta={`${
                          task.time
                            ? relativeLabel(timeToMinutes(task.time), nowMinutes)
                            : 'Todo el día'
                        }${progress.has(task.id) ? ` · ${progress.get(task.id)!.done} de ${progress.get(task.id)!.total} ${progress.get(task.id)!.total === 1 ? 'paso' : 'pasos'}` : ''}`}
                        time={parts?.time}
                        timeSuffix={parts?.period}
                        categoryName={category?.name}
                        categoryKey={category?.colorKey}
                        priority={task.priority !== 'media' ? task.priority : undefined}
                        alarm={task.alarmMode}
                        onPress={() =>
                          router.push({ pathname: '/tarea/[id]', params: { id: task.id } })
                        }
                        accessibilityActions={[
                          { name: 'complete', label: 'Marcar como hecha' },
                          { name: 'cancel', label: 'Cancelar tarea' },
                        ]}
                        onAccessibilityAction={(event) => {
                          if (event.nativeEvent.actionName === 'complete')
                            void complete(db, task.id).then(() => showUndo(task.id, 'Tarea hecha'));
                          if (event.nativeEvent.actionName === 'cancel')
                            void cancel(db, task.id).then(() =>
                              showUndo(task.id, 'Tarea cancelada'),
                            );
                        }}
                      />
                    </SwipeableRow>
                  </Animated.View>
                );
              })}
          </View>
        ) : null}

        {finished.length > 0 ? (
          <View style={styles.section}>
            <Button
              variant="ghost"
              label={`${showFinished ? 'Ocultar' : 'Hechas hoy'} (${finished.length})`}
              icon={showFinished ? 'expand_less' : 'expand_more'}
              onPress={() => setShowFinished(!showFinished)}
            />
            {showFinished
              ? finished.map((task) => {
                  const category = categoryFor(task);
                  return (
                    <TaskTicket
                      key={task.id}
                      turn={turns.get(task.id)}
                      state={task.status}
                      title={task.title}
                      meta={task.status === 'hecha' ? 'Hecha hoy' : 'Cancelada'}
                      time={
                        task.date !== today
                          ? formatShortDate(task.date)
                          : task.time
                            ? formatTimeParts(task.time).time
                            : 'Todo el día'
                      }
                      categoryName={category?.name}
                      categoryKey={category?.colorKey}
                      priority={task.priority !== 'media' ? task.priority : undefined}
                      alarm={task.alarmMode}
                      onPress={() =>
                        router.push({ pathname: '/tarea/[id]', params: { id: task.id } })
                      }
                    />
                  );
                })
              : null}
          </View>
        ) : null}
        {upcoming.length > 0 ? (
          <View style={styles.section}>
            <FaroText variant="headline" accessibilityRole="header">
              Próximos días
            </FaroText>
            {[...new Set(upcoming.map((task) => task.date))].map((date) => (
              <View key={date} style={styles.taskGroup}>
                <FaroText variant="callout" tone="secondary">
                  {date === addDays(today!, 1) ? 'Mañana' : formatShortDate(date)}
                </FaroText>
                {upcoming
                  .filter((task) => task.date === date)
                  .map((task) => {
                    const category = categoryFor(task);
                    const parts = task.time ? formatTimeParts(task.time) : null;
                    const taskProgress = progress.get(task.id);
                    const progressLabel = taskProgress
                      ? `${taskProgress.done} de ${taskProgress.total} ${taskProgress.total === 1 ? 'paso' : 'pasos'}`
                      : '';
                    return (
                      <TaskTicket
                        key={task.id}
                        state="pendiente"
                        title={task.title}
                        meta={
                          task.time
                            ? progressLabel || ' '
                            : `Todo el día${progressLabel ? ` · ${progressLabel}` : ''}`
                        }
                        time={parts?.time}
                        timeSuffix={parts?.period}
                        categoryName={category?.name}
                        categoryKey={category?.colorKey}
                        priority={task.priority !== 'media' ? task.priority : undefined}
                        alarm={task.alarmMode}
                        onPress={() =>
                          router.push({ pathname: '/tarea/[id]', params: { id: task.id } })
                        }
                      />
                    );
                  })}
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </Screen>
  );
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours} h ${remainder} min` : `${hours} h`;
}

const styles = StyleSheet.create({
  content: { flex: 1, gap: space.md, padding: space.md },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  headerText: { flex: 1, minWidth: 0, gap: space.xxs },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexShrink: 0 },
  notificationNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
  },
  notificationText: { flex: 1, gap: space.xxs },
  section: { gap: space.sm, marginTop: space.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  taskGroup: { gap: space.xs },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  sheetActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.xs },
  reminderSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.xs,
  },
  postponeActions: { gap: space.xs },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md },
  emptyDescription: { textAlign: 'center' },
});
