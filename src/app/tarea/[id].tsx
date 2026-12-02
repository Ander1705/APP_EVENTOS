import { useSQLiteContext } from 'expo-sqlite';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  addDays,
  assignTurns,
  dateToLocalDate,
  dateToLocalTime,
  DEFAULT_TIMEZONE,
  ESTIMATE_OPTIONS,
  formatDayMonth,
  formatDayTitle,
  formatDuration,
  formatShortDate,
  formatTime12,
  localDateToDate,
  postpone,
  toLocalParts,
} from '../../domain/day';
import type { CategoryColorKey, Subtask, Task, TaskPatch } from '../../domain/types';
import { ValidationError } from '../../domain/validation';
import { useTasksStore } from '../../features/tasks/store';
import { createDebouncer } from '../../features/tasks/debounce';
import { useAttachments } from '../../features/attachments/useAttachments';
import { addSubtask, listSubtasks, removeSubtask, toggleSubtask } from '../../data/subtasks';
import { getTask } from '../../data/tasks';
import { BottomSheet } from '../../ui/components/BottomSheet';
import { Button } from '../../ui/components/Button';
import { Checkbox } from '../../ui/components/Checkbox';
import { Chip } from '../../ui/components/Chip';
import { ColorSwatch } from '../../ui/components/ColorSwatch';
import { DateTimeDialog } from '../../ui/components/DateTimeDialog';
import { FaroText } from '../../ui/components/FaroText';
import { GlassPanel } from '../../ui/components/GlassPanel';
import { IconButton } from '../../ui/components/IconButton';
import { OverflowMenu } from '../../ui/components/OverflowMenu';
import { Screen } from '../../ui/components/Screen';
import { TextField } from '../../ui/components/TextField';
import { Snackbar } from '../../ui/components/Snackbar';
import { SwitchRow } from '../../ui/components/SwitchRow';
import { PlanPanel } from '../../ui/components/PlanPanel';
import { listReminderOffsets } from '../../data/reminders';
import { computeReminders, DEFAULT_REMINDER_SETTINGS } from '../../domain/scheduling/reminders';
import {
  dayPhrase,
  describePlanned,
  formatOffset,
  offsetForExactTime,
} from '../../domain/scheduling/describe';
import { describeRule } from '../../domain/recurrence/describe';
import { nextOccurrenceAfter, type RecurrenceRule } from '../../domain/recurrence/recurrence';
import { clockAlarmFor, localToInstant } from '../../domain/scheduling/time';
import { addClockAlarm, clockSupported } from '../../services/clock';
import { useTheme } from '../../ui/theme/ThemeProvider';
import { canUseFullScreenIntent, openFullScreenIntentSettings } from '../../services/notifications';
import {
  category as categoryTokens,
  dimensions,
  motion,
  radius,
  space,
  touch,
  type as textStyles,
} from '../../ui/theme/tokens';

const WEEKDAYS = [
  { day: 1, short: 'L', label: 'Lunes' },
  { day: 2, short: 'M', label: 'Martes' },
  { day: 3, short: 'M', label: 'Miércoles' },
  { day: 4, short: 'J', label: 'Jueves' },
  { day: 5, short: 'V', label: 'Viernes' },
  { day: 6, short: 'S', label: 'Sábado' },
  { day: 7, short: 'D', label: 'Domingo' },
] as const;

const CUSTOM_UNITS = [
  { unit: 'day', label: 'días' },
  { unit: 'week', label: 'semanas' },
  { unit: 'month', label: 'meses' },
] as const;

function weekdayOf(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year!, month! - 1, day!)).getUTCDay() || 7;
}

type Dialog = 'date' | 'time' | 'reminder-time' | null;
type Sheet = 'category' | 'postpone' | 'reminder' | null;
const colorNames: Record<CategoryColorKey, string> = {
  trabajo: 'Azul',
  estudio: 'Amarillo',
  personal: 'Rosado',
  tramites: 'Verde',
  cian: 'Cian',
  lima: 'Lima',
  naranja: 'Naranja',
  gris: 'Gris',
};

export default function TaskDetailScreen() {
  const { id: rawId, accion: rawAction } = useLocalSearchParams<{ id: string; accion?: string }>();
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  const action = Array.isArray(rawAction) ? rawAction[0] : rawAction;
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const { colors, scheme } = useTheme();
  const store = useTasksStore();
  const refreshStore = useTasksStore((state) => state.refresh);
  const updateTask = useTasksStore((state) => state.update);
  const setReminders = useTasksStore((state) => state.setReminders);
  const setRecurrence = useTasksStore((state) => state.setRecurrence);
  const [task, setTask] = useState<Task | null>(null);
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [reminderOffsets, setReminderOffsets] = useState<number[]>([]);
  const [selectedReminder, setSelectedReminder] = useState<number | null>(null);
  const [exactReminderError, setExactReminderError] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [menu, setMenu] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [title, setTitle] = useState('');
  const [titleError, setTitleError] = useState(false);
  const [adding, setAdding] = useState(false);
  const [step, setStep] = useState('');
  const stepInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const handledReprogramAction = useRef(false);
  const [note, setNote] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [categoryError, setCategoryError] = useState<string>();
  const [colorKey, setColorKey] = useState<CategoryColorKey>('trabajo');
  const [saving, setSaving] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [fullScreenAllowed, setFullScreenAllowed] = useState(true);
  const errorMessage = useTasksStore((state) => state.errorMessage);
  const clearError = useTasksStore((state) => state.clearError);
  const reportError = useTasksStore((state) => state.reportError);
  const attachments = useAttachments(id);
  const load = useCallback(async () => {
    if (!id) return;
    try {
      const next = await getTask(db, id);
      setNow(Date.now());
      setFullScreenAllowed(canUseFullScreenIntent());
      setTask(next);
      if (next) {
        setTitle(next.title);
        setNote(next.description ?? '');
        setSubtasks(await listSubtasks(db, next.id));
        setReminderOffsets(await listReminderOffsets(db, next.id));
      }
      await refreshStore(db);
      setLoaded(true);
    } catch (error) {
      reportError(error);
    }
  }, [db, id, refreshStore, reportError]);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );
  useEffect(() => {
    if (
      loaded &&
      task?.status === 'pendiente' &&
      action === 'reprogramar' &&
      !handledReprogramAction.current
    ) {
      handledReprogramAction.current = true;
      setSheet('postpone');
    }
  }, [action, loaded, task?.status]);
  const savePatch = useCallback(
    async (patch: TaskPatch) => {
      if (!task) return;
      const next = await updateTask(db, task.id, patch);
      if (next) setTask(next);
    },
    [db, task, updateTask],
  );
  const saveRecurrence = useCallback(
    async (nextRule: RecurrenceRule | null) => {
      if (!task) return;
      await setRecurrence(db, task.id, nextRule);
      const next = await getTask(db, task.id);
      if (next) setTask(next);
    },
    [db, setRecurrence, task],
  );
  const titleDebouncer = useMemo(
    () =>
      createDebouncer((value: string) => {
        const normalized = value.trim();
        if (!normalized) {
          setTitleError(true);
          setTitle(task?.title ?? '');
          return;
        }
        setTitleError(false);
        if (task && normalized !== task.title) void savePatch({ title: normalized });
      }, motion.duration.autosave),
    [task, savePatch],
  );
  const noteDebouncer = useMemo(
    () =>
      createDebouncer((value: string) => {
        if (task) void savePatch({ description: value });
      }, motion.duration.autosave),
    [task, savePatch],
  );
  useEffect(
    () => () => {
      titleDebouncer.flush();
      noteDebouncer.flush();
    },
    [titleDebouncer, noteDebouncer],
  );
  const addStep = async () => {
    if (!task || !step.trim()) return;
    try {
      await addSubtask(db, task.id, step);
      setStep('');
      setSubtasks(await listSubtasks(db, task.id));
      await refreshStore(db);
      stepInputRef.current?.focus();
    } catch (error) {
      reportError(error);
    }
  };
  const pickDate = (value: Date) => {
    if (task) void savePatch({ date: dateToLocalDate(value) });
  };
  const pickTime = (value: Date) => {
    if (task) void savePatch({ time: dateToLocalTime(value) });
  };
  const today = store.today;
  const turns = assignTurns(store.todayTasks);
  const todayDate = today ?? task?.date ?? '1970-01-01';
  const tomorrow = addDays(todayDate, 1);
  const isDone = task?.status !== 'pendiente';
  const categories = store.categories;
  const planned =
    task && today
      ? computeReminders(
          {
            id: task.id,
            date: task.date,
            time: task.time,
            timezone: task.timezone,
            status: task.status,
            alarmMode: task.alarmMode,
            reminderOffsets,
          },
          DEFAULT_REMINDER_SETTINGS,
          now,
        ).map((item) => ({
          ...describePlanned(item, today, task.timezone),
          kind: item.kind,
        }))
      : [];
  const reminderFireAt =
    task && selectedReminder !== null
      ? localToInstant(
          task.date,
          task.time ?? DEFAULT_REMINDER_SETTINGS.allDayTime,
          task.timezone,
        ) -
        selectedReminder * 60000
      : null;
  const reminderPreview =
    task && today && reminderFireAt !== null
      ? {
          ...describePlanned(
            {
              taskId: task.id,
              kind: 'aviso',
              fireAt: reminderFireAt,
              offsetMinutes: selectedReminder,
              movedByQuietHours: false,
            },
            today,
            task.timezone,
          ),
          localDate: toLocalParts(reminderFireAt, task.timezone).date,
        }
      : null;
  const changeReminders = async (offsets: number[]) => {
    if (!task) return;
    await setReminders(db, task.id, offsets);
    setReminderOffsets(await listReminderOffsets(db, task.id));
  };
  const makeCategory = async () => {
    try {
      const created = await store.addCategory(db, { name: categoryName, colorKey });
      if (!created) return;
      if (task) await savePatch({ categoryId: created.id });
      setSheet(null);
      setCategoryName('');
      setCategoryError(undefined);
    } catch (error) {
      if (error instanceof ValidationError) setCategoryError(error.message);
    }
  };
  const openDate = () => setDialog('date');
  const openTime = () => setDialog('time');
  const menuItems = task
    ? [
        {
          label: 'Duplicar',
          onPress: () => {
            void store.duplicate(db, task.id).then((copy) => {
              if (copy) router.replace({ pathname: '/tarea/[id]', params: { id: copy.id } });
            });
          },
        },
        ...(task.status === 'pendiente'
          ? [
              {
                label: 'Cancelar tarea',
                destructive: true,
                onPress: () => {
                  void store.cancel(db, task.id).then(() => {
                    store.showUndo(task.id, 'Tarea cancelada');
                    router.back();
                  });
                },
              },
            ]
          : [
              {
                label: 'Restaurar',
                onPress: () => {
                  void store.restore(db, task.id).then(() => {
                    store.showNotice('Tarea restaurada');
                    router.back();
                  });
                },
              },
            ]),
      ]
    : [];
  const modalOpen = menu || dialog !== null || sheet !== null || attachments.modalOpen;
  const footer = task?.status === 'pendiente';
  const footerActions = task ? (
    <View
      style={[
        styles.footer,
        { paddingBottom: insets.bottom + space.md, backgroundColor: colors.bg },
      ]}>
      <Button
        label="Completar"
        icon="check"
        accessibilityLabel="Completar tarea"
        onPress={() =>
          void store.complete(db, task.id).then(() => {
            store.showUndo(task.id, 'Tarea hecha');
            router.back();
          })
        }
        style={styles.flex}
      />
      <Button
        variant="secondary"
        label="Posponer"
        icon="schedule"
        onPress={() => setSheet('postpone')}
        style={styles.flex}
      />
    </View>
  ) : null;
  return (
    <Screen
      scroll
      modalOpen={modalOpen}
      overlay={
        <>
          {errorMessage ? (
            <Snackbar message={errorMessage} onHide={clearError} visibleKey={errorMessage.length} />
          ) : null}
          {footer && sheet === null && !attachments.modalOpen ? footerActions : null}
          {attachments.overlay}
          <OverflowMenu visible={menu} items={menuItems} onClose={() => setMenu(false)} />
          <BottomSheet
            visible={sheet !== null}
            onClose={() => setSheet(null)}
            title={
              sheet === 'category'
                ? 'Nueva categoría'
                : sheet === 'reminder'
                  ? 'Agregar aviso'
                  : 'Posponer'
            }>
            {sheet === 'category' ? (
              <>
                <TextField
                  label="Nombre"
                  value={categoryName}
                  onChangeText={(value) => {
                    setCategoryName(value);
                    setCategoryError(undefined);
                  }}
                  autoFocus
                  maxLength={40}
                  error={categoryError}
                />
                <FaroText variant="callout" tone="secondary">
                  Color
                </FaroText>
                <View style={styles.swatches}>
                  {(Object.keys(colorNames) as CategoryColorKey[]).map((key) => (
                    <ColorSwatch
                      key={key}
                      colorKey={key}
                      selected={colorKey === key}
                      onPress={() => setColorKey(key)}
                    />
                  ))}
                </View>
                <View style={styles.actions}>
                  <Button variant="ghost" label="Cancelar" onPress={() => setSheet(null)} />
                  <Button
                    label="Crear categoría"
                    disabled={!categoryName.trim() || saving}
                    onPress={() => {
                      setSaving(true);
                      void makeCategory().finally(() => setSaving(false));
                    }}
                  />
                </View>
              </>
            ) : sheet === 'reminder' && task ? (
              <>
                <FaroText variant="callout" tone="secondary">
                  La tarea es {dayPhrase(task.date, today ?? task.date)}
                  {task.time
                    ? ` a las ${formatTime12(task.time)}`
                    : `, todo el día (${formatTime12(DEFAULT_REMINDER_SETTINGS.allDayTime)})`}
                </FaroText>
                <View style={styles.chips}>
                  {[5, 10, 15, 30, 60, 120, 1440, 2880]
                    .filter((offset) => !reminderOffsets.includes(offset))
                    .map((offset) => (
                      <Chip
                        key={offset}
                        label={formatOffset(offset).replace(/ antes$/, '')}
                        selected={selectedReminder === offset}
                        onPress={() => {
                          setSelectedReminder(offset);
                          setExactReminderError(false);
                        }}
                      />
                    ))}
                  <Chip
                    label="A una hora exacta"
                    selected={
                      selectedReminder !== null &&
                      ![5, 10, 15, 30, 60, 120, 1440, 2880].includes(selectedReminder)
                    }
                    onPress={() => setDialog('reminder-time')}
                  />
                </View>
                {exactReminderError ? (
                  <FaroText variant="footnote" tone="danger">
                    Ese aviso queda después de la tarea. Elige una hora anterior.
                  </FaroText>
                ) : null}
                {reminderPreview ? (
                  <FaroText variant="footnote" tone="secondary">
                    Te avisa {dayPhrase(reminderPreview.localDate, today ?? task.date)} a las{' '}
                    {reminderPreview.time}
                  </FaroText>
                ) : null}
                <View style={styles.actions}>
                  <Button variant="ghost" label="Cancelar" onPress={() => setSheet(null)} />
                  <Button
                    label="Agregar aviso"
                    disabled={selectedReminder === null}
                    onPress={() => {
                      if (selectedReminder !== null)
                        void changeReminders([...reminderOffsets, selectedReminder]).then(() =>
                          setSheet(null),
                        );
                    }}
                  />
                </View>
              </>
            ) : (
              <View style={styles.postpone}>
                {(['10min', '1h', 'manana'] as const).map((kind, index) => (
                  <Button
                    key={kind}
                    variant="secondary"
                    label={['10 minutos', '1 hora', 'Mañana'][index]!}
                    onPress={() => {
                      if (!task || !today) return;
                      const result = postpone(task, kind, today, store.nowMinutes);
                      void store.reschedule(db, task.id, result.date, result.time).then(load);
                      setSheet(null);
                    }}
                  />
                ))}
              </View>
            )}
          </BottomSheet>
          {dialog && task ? (
            <DateTimeDialog
              mode={dialog === 'reminder-time' ? 'time' : dialog}
              value={localDateToDate(
                task.date,
                dialog === 'time' || dialog === 'reminder-time' ? task.time : null,
              )}
              minimumDate={dialog === 'date' ? localDateToDate(todayDate, '00:00') : undefined}
              onPick={
                dialog === 'date'
                  ? pickDate
                  : (value) => {
                      if (dialog === 'reminder-time') {
                        const pickedTime = dateToLocalTime(value);
                        const offset = offsetForExactTime(
                          {
                            date: task.date,
                            time: task.time ?? DEFAULT_REMINDER_SETTINGS.allDayTime,
                          },
                          { date: task.date, time: pickedTime },
                          task.timezone,
                        );
                        if (offset === null) {
                          setExactReminderError(true);
                          setSelectedReminder(null);
                        } else {
                          setExactReminderError(false);
                          setSelectedReminder(offset);
                        }
                        setDialog(null);
                      } else pickTime(value);
                    }
              }
              onClose={() => setDialog(null)}
            />
          ) : null}
        </>
      }>
      {!loaded ? null : !task ? (
        <View style={styles.missing}>
          <FaroText variant="title">No encontré esa tarea.</FaroText>
          <Button variant="secondary" label="Volver" onPress={() => router.back()} />
        </View>
      ) : (
        <View style={[styles.content, footer ? styles.hasFooter : null]}>
          <View style={styles.topbar}>
            <IconButton
              icon="arrow_back"
              accessibilityLabel="Volver"
              onPress={() => router.back()}
            />
            <IconButton
              icon="more_vert"
              accessibilityLabel="Más acciones"
              onPress={() => setMenu(true)}
            />
          </View>
          <View style={styles.titleBlock}>
            <TextInput
              accessibilityLabel="Título"
              value={title}
              onChangeText={(value) => {
                setTitle(value);
                setTitleError(false);
                titleDebouncer.push(value);
              }}
              onBlur={() => titleDebouncer.flush()}
              multiline
              cursorColor={colors.accentText}
              selectionColor={colors.accentText}
              keyboardAppearance={scheme === 'dark' ? 'dark' : 'light'}
              style={[
                styles.title,
                { color: colors.textPrimary, borderBottomColor: colors.glassBorder },
              ]}
            />
            <FaroText variant="footnote" tone="tertiary">
              {task.date === today
                ? `Turno ${String(turns.get(task.id) ?? 1).padStart(2, '0')} de hoy`
                : formatDayTitle(task.date)}{' '}
              · creada el {formatDayMonth(toLocalParts(task.createdAt, DEFAULT_TIMEZONE).date)}
            </FaroText>
            {titleError ? (
              <FaroText variant="footnote" tone="danger">
                Escribe qué tienes que hacer.
              </FaroText>
            ) : null}
          </View>
          {isDone ? (
            <GlassPanel style={styles.status}>
              <FaroText variant="headline">
                {task.status === 'hecha' ? 'Hecha' : 'Cancelada'}
              </FaroText>
              <Button
                variant="secondary"
                label="Restaurar"
                onPress={() =>
                  void store.restore(db, task.id).then(() => {
                    store.showNotice('Tarea restaurada');
                    router.back();
                  })
                }
              />
            </GlassPanel>
          ) : null}
          <View style={styles.section}>
            <FaroText variant="callout" tone="secondary">
              Cuándo
            </FaroText>
            <View style={styles.chips}>
              <Chip
                label="Hoy"
                selected={task.date === today}
                onPress={() => today && void savePatch({ date: today })}
              />
              <Chip
                label="Mañana"
                selected={task.date === tomorrow}
                onPress={() => void savePatch({ date: tomorrow })}
              />
              {task.date !== today && task.date !== tomorrow ? (
                <Chip label={formatShortDate(task.date)} selected onPress={openDate} />
              ) : null}
              <Chip label="Elegir fecha" onPress={openDate} />
            </View>
            <View style={styles.chips}>
              <Chip
                label="Sin hora"
                selected={task.time === null}
                onPress={() => void savePatch({ time: null })}
              />
              {task.time ? (
                <Chip label={formatTime12(task.time)} selected onPress={openTime} />
              ) : null}
              <Chip label="Elegir hora" onPress={openTime} />
            </View>
          </View>
          {task.status === 'pendiente' ? (
            <View style={styles.section}>
              <FaroText variant="callout" tone="secondary">
                Avisos
              </FaroText>
              <View style={styles.chips}>
                {reminderOffsets.map((offset) => {
                  const label = formatOffset(offset);
                  return (
                    <Chip
                      key={offset}
                      label={label}
                      trailingIcon="close"
                      accessibilityLabel={`Quitar aviso ${label}`}
                      onPress={() =>
                        void changeReminders(reminderOffsets.filter((item) => item !== offset))
                      }
                    />
                  );
                })}
                <Chip
                  label="+ Agregar aviso"
                  onPress={() => {
                    setSelectedReminder(null);
                    setExactReminderError(false);
                    setSheet('reminder');
                  }}
                />
              </View>
              <SwitchRow
                title="Modo alarma"
                description="Suena como despertador, aunque el celular esté bloqueado"
                value={task.alarmMode}
                onValueChange={(alarmMode) => {
                  void savePatch({ alarmMode }).then(() => setTask({ ...task, alarmMode }));
                }}
              />
              {task.alarmMode && !fullScreenAllowed ? (
                <>
                  <FaroText variant="footnote" tone="secondary">
                    Para que la alarma ocupe toda la pantalla, Android necesita un permiso.
                  </FaroText>
                  <Button variant="ghost" label="Permitir" onPress={openFullScreenIntentSettings} />
                </>
              ) : null}
              {clockSupported && task.time
                ? (() => {
                    const clock = clockAlarmFor(task, now);
                    return (
                      <View style={styles.clock}>
                        <Button
                          variant="secondary"
                          icon="alarm"
                          label="Agregar también al Reloj"
                          disabled={!clock}
                          onPress={() => {
                            if (!clock) return;
                            addClockAlarm(clock.hour, clock.minutes, task.title)
                              .then(() =>
                                Alert.alert(
                                  'Alarma creada en el Reloj',
                                  `Suena a las ${formatTime12(task.time!)}. Si cancelas o cambias la tarea, bórrala en la app Reloj: no se borra sola.`,
                                ),
                              )
                              .catch(() =>
                                Alert.alert(
                                  'No pude abrir el Reloj',
                                  'Tu celular no tiene una app de reloj que acepte alarmas de otras apps.',
                                ),
                              );
                          }}
                        />
                        <FaroText variant="footnote" tone="secondary">
                          {clock
                            ? 'Doble seguro: crea la misma alarma en la app Reloj. Esa alarma no se borra sola si cancelas la tarea.'
                            : 'Se puede desde 24 horas antes: el Reloj solo guarda la hora, no la fecha.'}
                        </FaroText>
                      </View>
                    );
                  })()
                : null}
              <PlanPanel items={planned} />
            </View>
          ) : null}
          {task.status === 'pendiente'
            ? (() => {
                const rule = task.recurrence;
                const isDailyOne = rule?.type === 'daily' && (rule.interval ?? 1) === 1;
                const isWeekly = rule?.type === 'weekly';
                const isMonthly = rule?.type === 'monthly';
                const isCustom =
                  rule !== null &&
                  (rule.type === 'custom' || (rule.type === 'daily' && (rule.interval ?? 1) > 1));
                const customEvery =
                  rule?.type === 'custom'
                    ? rule.every
                    : rule?.type === 'daily' && (rule.interval ?? 1) > 1
                      ? rule.interval!
                      : 2;
                const customUnit = rule?.type === 'custom' ? rule.unit : 'day';
                const nextOccurrence = rule
                  ? nextOccurrenceAfter(rule, task.date, task.date)
                  : null;
                return (
                  <View style={styles.section}>
                    <FaroText variant="callout" tone="secondary">
                      Repetir
                    </FaroText>
                    <View style={styles.chips}>
                      <Chip
                        label="No se repite"
                        selected={rule === null}
                        onPress={() => void saveRecurrence(null)}
                      />
                      <Chip
                        label="Cada día"
                        selected={isDailyOne}
                        onPress={() => void saveRecurrence({ type: 'daily' })}
                      />
                      <Chip
                        label="Cada semana"
                        selected={isWeekly}
                        onPress={() => {
                          if (!isWeekly)
                            void saveRecurrence({
                              type: 'weekly',
                              days: [weekdayOf(task.date)],
                            });
                        }}
                      />
                      <Chip
                        label="Cada mes"
                        selected={isMonthly}
                        onPress={() =>
                          void saveRecurrence({
                            type: 'monthly',
                            day: Number(task.date.slice(-2)),
                          })
                        }
                      />
                      <Chip
                        label="Personalizado"
                        selected={isCustom}
                        onPress={() => {
                          if (!isCustom)
                            void saveRecurrence({ type: 'custom', every: 2, unit: 'day' });
                        }}
                      />
                    </View>
                    {rule?.type === 'weekly' ? (
                      <View style={styles.chips}>
                        {WEEKDAYS.map(({ day, short, label }) => {
                          const active = rule.days.includes(day);
                          return (
                            <Pressable
                              key={day}
                              accessibilityRole="button"
                              accessibilityLabel={label}
                              accessibilityState={{ selected: active }}
                              onPress={() => {
                                if (active && rule.days.length <= 1) return;
                                const days = active
                                  ? rule.days.filter((item) => item !== day)
                                  : [...rule.days, day].sort((a, b) => a - b);
                                void saveRecurrence({ type: 'weekly', days });
                              }}
                              style={[
                                styles.dayButton,
                                {
                                  backgroundColor: active ? colors.accent : colors.glassFill,
                                  borderColor: active ? colors.accent : colors.glassBorder,
                                },
                              ]}>
                              <FaroText variant="callout" tone={active ? 'onAccent' : 'primary'}>
                                {short}
                              </FaroText>
                            </Pressable>
                          );
                        })}
                      </View>
                    ) : null}
                    {isCustom ? (
                      <View style={styles.customRow}>
                        <FaroText variant="callout" tone="secondary">
                          Cada
                        </FaroText>
                        <View style={styles.stepper}>
                          <IconButton
                            icon="remove"
                            accessibilityLabel="Menos frecuencia"
                            disabled={customEvery <= 1}
                            onPress={() => {
                              if (customEvery > 1)
                                void saveRecurrence({
                                  type: 'custom',
                                  every: Math.min(30, customEvery - 1),
                                  unit: customUnit,
                                });
                            }}
                          />
                          <FaroText variant="mono" style={styles.customEvery}>
                            {customEvery}
                          </FaroText>
                          <IconButton
                            icon="add"
                            accessibilityLabel="Más frecuencia"
                            disabled={customEvery >= 30}
                            onPress={() => {
                              if (customEvery < 30)
                                void saveRecurrence({
                                  type: 'custom',
                                  every: Math.max(1, customEvery + 1),
                                  unit: customUnit,
                                });
                            }}
                          />
                        </View>
                        {CUSTOM_UNITS.map(({ unit, label }) => (
                          <Chip
                            key={unit}
                            label={label}
                            selected={customUnit === unit}
                            onPress={() =>
                              void saveRecurrence({
                                type: 'custom',
                                every: Math.min(30, Math.max(1, customEvery)),
                                unit,
                              })
                            }
                          />
                        ))}
                      </View>
                    ) : null}
                    {rule ? (
                      <FaroText variant="footnote" tone="secondary">
                        {`${describeRule(rule)}.${nextOccurrence ? ` Al completarla, aparece la siguiente: ${formatShortDate(nextOccurrence).toLowerCase()}.` : ''}`}
                      </FaroText>
                    ) : null}
                  </View>
                );
              })()
            : null}
          <View style={styles.section}>
            <FaroText variant="callout" tone="secondary">
              Categoría
            </FaroText>
            <View style={styles.chips}>
              {categories.map((category) => (
                <Chip
                  key={category.id}
                  label={category.name}
                  dotColor={categoryTokens[scheme][category.colorKey]}
                  selected={category.id === task.categoryId}
                  onPress={() =>
                    void savePatch({
                      categoryId: category.id === task.categoryId ? null : category.id,
                    })
                  }
                />
              ))}
              <Chip
                label="+ Nueva"
                onPress={() => {
                  setCategoryName('');
                  setCategoryError(undefined);
                  setColorKey('trabajo');
                  setSheet('category');
                }}
              />
            </View>
          </View>
          <View style={styles.section}>
            <FaroText variant="callout" tone="secondary">
              Prioridad
            </FaroText>
            <View style={styles.chips}>
              {(['alta', 'media', 'baja'] as const).map((priority) => (
                <Chip
                  key={priority}
                  label={priority[0]!.toUpperCase() + priority.slice(1)}
                  selected={priority === task.priority}
                  onPress={() => void savePatch({ priority })}
                />
              ))}
            </View>
          </View>
          <View style={styles.section}>
            <FaroText variant="callout" tone="secondary">
              Tiempo estimado
            </FaroText>
            <View style={styles.chips}>
              {ESTIMATE_OPTIONS.map((minutes) => (
                <Chip
                  key={String(minutes)}
                  label={minutes === null ? 'Sin estimar' : formatDuration(minutes)}
                  selected={task.estimatedMinutes === minutes}
                  onPress={() => void savePatch({ estimatedMinutes: minutes })}
                />
              ))}
              {task.estimatedMinutes !== null &&
              !(ESTIMATE_OPTIONS as readonly (number | null)[]).includes(task.estimatedMinutes) ? (
                <Chip label={formatDuration(task.estimatedMinutes)} selected onPress={() => {}} />
              ) : null}
            </View>
          </View>
          <View style={styles.section}>
            <FaroText variant="callout" tone="secondary">
              {subtasks.length
                ? `Pasos · ${subtasks.filter((item) => item.done).length} de ${subtasks.length}`
                : 'Pasos'}
            </FaroText>
            {subtasks.map((item) => (
              <View key={item.id} style={styles.stepRow}>
                <Checkbox
                  checked={item.done}
                  label={item.title}
                  onChange={() => {
                    void (async () => {
                      try {
                        await toggleSubtask(db, item.id);
                        setSubtasks(await listSubtasks(db, task.id));
                        await refreshStore(db);
                      } catch (error) {
                        reportError(error);
                      }
                    })();
                  }}
                />
                <FaroText
                  variant="body"
                  style={[
                    styles.stepTitle,
                    item.done
                      ? { textDecorationLine: 'line-through', color: colors.textTertiary }
                      : null,
                  ]}>
                  {item.title}
                </FaroText>
                <IconButton
                  icon="close"
                  accessibilityLabel={`Quitar ${item.title}`}
                  onPress={() => {
                    void (async () => {
                      try {
                        await removeSubtask(db, item.id);
                        setSubtasks(await listSubtasks(db, task.id));
                        await refreshStore(db);
                      } catch (error) {
                        reportError(error);
                      }
                    })();
                  }}
                />
              </View>
            ))}
            {adding ? (
              <TextField
                label="Nuevo paso"
                placeholder="Nuevo paso"
                value={step}
                autoFocus
                inputRef={stepInputRef}
                onChangeText={setStep}
                onSubmitEditing={() => void addStep()}
                submitBehavior="submit"
                returnKeyType="done"
              />
            ) : (
              <Button variant="ghost" label="+ Agregar paso" onPress={() => setAdding(true)} />
            )}
          </View>
          {attachments.section}
          <TextField
            label="Notas"
            value={note}
            multiline
            onChangeText={(value) => {
              setNote(value);
              noteDebouncer.push(value);
            }}
            onBlur={() => noteDebouncer.flush()}
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.lg },
  hasFooter: { paddingBottom: 96 },
  topbar: { flexDirection: 'row', justifyContent: 'space-between' },
  titleBlock: { gap: space.xs },
  title: {
    ...textStyles.title,
    minHeight: touch.minTarget,
    paddingHorizontal: 0,
    borderBottomWidth: dimensions.border,
    textAlignVertical: 'center',
  },
  section: { gap: space.sm },
  clock: { gap: space.xs, alignItems: 'flex-start' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  dayButton: {
    minWidth: touch.minTarget,
    minHeight: touch.minTarget,
    paddingHorizontal: space.xs,
    borderRadius: radius.pill,
    borderWidth: dimensions.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  customRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space.xs,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  customEvery: {
    minWidth: space.xl,
    textAlign: 'center',
  },
  status: { padding: space.md, gap: space.md },
  stepRow: {
    minHeight: touch.minTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  stepTitle: { flex: 1 },
  stepInput: {
    minHeight: touch.minTarget,
    borderBottomWidth: dimensions.border,
    paddingHorizontal: space.sm,
  },
  missing: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.md },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.xs },
  postpone: { gap: space.xs },
  footer: {
    position: 'absolute',
    zIndex: 2,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    paddingHorizontal: space.md,
    paddingTop: space.sm,
    gap: space.xs,
  },
  flex: { flex: 1 },
});
