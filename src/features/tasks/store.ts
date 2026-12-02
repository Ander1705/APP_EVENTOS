import { create } from 'zustand';
import type {
  Category,
  CategoryColorKey,
  LocalDate,
  LocalTime,
  NewTaskInput,
  Task,
  TaskPatch,
} from '../../domain/types';
import { addDays, toLocalParts, DEFAULT_TIMEZONE } from '../../domain/day';
import { localToInstant } from '../../domain/scheduling/time';
import { createCategory, listCategories } from '../../data/categories';
import {
  cancelTask,
  completeTask,
  countFinished,
  createTask,
  deleteFinished,
  deleteTask,
  listOverdue,
  listCompletedBetween,
  listPendingBetween,
  listTasksForDate,
  rescheduleTask,
  duplicateTask,
  restoreTask,
  updateTask,
} from '../../data/tasks';
import type { Db } from '../../data/database';
import { ensureUpcomingInstances, setRecurrence as setTaskRecurrence } from '../../data/recurrence';
import type { RecurrenceRule } from '../../domain/recurrence/recurrence';
import { subtaskProgress } from '../../data/subtasks';
import { ValidationError } from '../../domain/validation';
import { setReminderOffsets } from '../../data/reminders';
import { applyTemplate as createFromTemplate } from '../../data/templates';
import { requestReminderSync } from '../reminders';
import { requestCalendarSync } from '../calendar';
import { requestWidgetUpdate } from '../widget';
import { runExclusive } from '../reminders/scheduler';
import { useSettingsStore } from '../settings/store';

type TasksState = {
  today: LocalDate | null;
  nowMinutes: number;
  todayTasks: Task[];
  completedToday: Task[];
  overdue: Task[];
  upcoming: Task[];
  progress: Map<string, { done: number; total: number }>;
  tomorrowFirst: Task | null;
  categories: Category[];
  loaded: boolean;
  errorMessage: string | null;
  reportError: (error: unknown) => void;
  clearError: () => void;
  undo: { taskId: string; message: string; key: number } | null;
  showUndo: (taskId: string, message: string) => void;
  clearUndo: () => void;
  notice: { message: string; key: number } | null;
  showNotice: (message: string) => void;
  clearNotice: () => void;
  refresh: (db: Db, now?: number) => Promise<void>;
  addTask: (db: Db, input: NewTaskInput) => Promise<boolean>;
  setReminders: (db: Db, taskId: string, offsets: number[]) => Promise<void>;
  setRecurrence: (db: Db, id: string, rule: RecurrenceRule | null) => Promise<void>;
  complete: (db: Db, id: string) => Promise<void>;
  cancel: (db: Db, id: string) => Promise<void>;
  reschedule: (db: Db, id: string, date: LocalDate, time: LocalTime | null) => Promise<void>;
  update: (db: Db, id: string, patch: TaskPatch) => Promise<Task | null>;
  duplicate: (db: Db, id: string) => Promise<Task | null>;
  restore: (db: Db, id: string) => Promise<void>;
  applyTemplate: (db: Db, templateId: string, date: LocalDate) => Promise<void>;
  remove: (db: Db, id: string) => Promise<void>;
  countFinished: (db: Db, status: 'hecha' | 'cancelada') => Promise<number>;
  removeFinished: (db: Db, status: 'hecha' | 'cancelada') => Promise<number>;
  addCategory: (
    db: Db,
    input: { name: string; colorKey: CategoryColorKey },
  ) => Promise<Category | null>;
};

export const useTasksStore = create<TasksState>((set, get) => {
  const reportError = (error: unknown) => {
    if (error instanceof ValidationError) throw error;
    set({ errorMessage: 'No pude guardar el cambio. Intenta de nuevo.' });
  };
  const refresh = async (db: Db, now = Date.now()) => {
    const { date, minutes } = toLocalParts(now, DEFAULT_TIMEZONE);
    try {
      // En fila: dos refrescos a la vez (arranque y Hoy) crearían la misma tarea repetida dos veces.
      await runExclusive(() => ensureUpcomingInstances(db, date, now));
    } catch (error) {
      reportError(error);
    }
    const [todayTasks, overdue, tomorrowTasks, upcoming, categories, completedToday] =
      await Promise.all([
        listTasksForDate(db, date),
        listOverdue(db, date),
        listTasksForDate(db, addDays(date, 1)),
        listPendingBetween(db, addDays(date, 1), addDays(date, 7)),
        listCategories(db),
        listCompletedBetween(
          db,
          localToInstant(date, '00:00', DEFAULT_TIMEZONE),
          localToInstant(addDays(date, 1), '00:00', DEFAULT_TIMEZONE),
        ),
      ]);
    const progress = await subtaskProgress(
      db,
      [...todayTasks, ...overdue, ...upcoming].map((task) => task.id),
    );
    set({
      today: date,
      nowMinutes: minutes,
      todayTasks,
      completedToday,
      overdue,
      upcoming,
      progress,
      tomorrowFirst: tomorrowTasks.find((task) => task.status === 'pendiente') ?? null,
      categories,
      loaded: true,
    });
    void requestReminderSync(db).catch(() =>
      set({ errorMessage: 'No pude programar los avisos. Abre Faro de nuevo para reintentar.' }),
    );
    // Si falla (por ejemplo, quitaste el permiso), se reintenta en el próximo cambio.
    void requestCalendarSync(db).catch(() => undefined);
    void requestWidgetUpdate(db).catch(() => undefined);
  };
  return {
    today: null,
    nowMinutes: 0,
    todayTasks: [],
    completedToday: [],
    overdue: [],
    upcoming: [],
    progress: new Map(),
    tomorrowFirst: null,
    categories: [],
    loaded: false,
    errorMessage: null,
    reportError,
    clearError: () => set({ errorMessage: null }),
    undo: null,
    showUndo: (taskId, message) => set({ undo: { taskId, message, key: Date.now() } }),
    clearUndo: () => set({ undo: null }),
    notice: null,
    showNotice: (message) => set({ notice: { message, key: Date.now() } }),
    clearNotice: () => set({ notice: null }),
    refresh,
    addTask: async (db, input) => {
      try {
        await createTask(db, input);
        if (
          input.reminderOffsets === undefined ||
          input.reminderOffsets.length > 0 ||
          input.alarmMode
        )
          void useSettingsStore
            .getState()
            .askIfUndetermined()
            .catch(() => {});
        await refresh(db);
        return true;
      } catch (error) {
        reportError(error);
        return false;
      }
    },
    setReminders: async (db, taskId, offsets) => {
      try {
        await setReminderOffsets(db, taskId, offsets);
        await refresh(db);
      } catch (error) {
        reportError(error);
      }
    },
    setRecurrence: async (db, id, rule) => {
      try {
        await setTaskRecurrence(db, id, rule);
        await refresh(db);
      } catch (error) {
        reportError(error);
      }
    },
    complete: async (db, id) => {
      try {
        await completeTask(db, id);
        await refresh(db);
      } catch (error) {
        reportError(error);
      }
    },
    cancel: async (db, id) => {
      try {
        await cancelTask(db, id);
        await refresh(db);
      } catch (error) {
        reportError(error);
      }
    },
    reschedule: async (db, id, date, time) => {
      try {
        await rescheduleTask(db, id, date, time);
        await refresh(db);
      } catch (error) {
        reportError(error);
      }
    },
    update: async (db, id, patch) => {
      try {
        const task = await updateTask(db, id, patch);
        await refresh(db);
        return task;
      } catch (error) {
        reportError(error);
        return null;
      }
    },
    duplicate: async (db, id) => {
      try {
        const task = await duplicateTask(db, id);
        await refresh(db);
        return task;
      } catch (error) {
        reportError(error);
        return null;
      }
    },
    applyTemplate: async (db, templateId, date) => {
      try {
        const count = await createFromTemplate(
          db,
          templateId,
          date,
          useSettingsStore.getState().preferences.defaultOffsets,
        );
        await refresh(db);
        set({
          notice: {
            message: count === 1 ? 'Se creó 1 tarea' : `Se crearon ${count} tareas`,
            key: Date.now(),
          },
        });
      } catch (error) {
        reportError(error);
      }
    },
    restore: async (db, id) => {
      try {
        await restoreTask(db, id);
        await refresh(db);
      } catch (error) {
        reportError(error);
      }
    },
    remove: async (db, id) => {
      try {
        await deleteTask(db, id);
        await refresh(db);
      } catch (error) {
        reportError(error);
      }
    },
    countFinished: async (db, status) => {
      try {
        return await countFinished(db, status);
      } catch (error) {
        reportError(error);
        return 0;
      }
    },
    removeFinished: async (db, status) => {
      try {
        const count = await deleteFinished(db, status);
        await refresh(db);
        return count;
      } catch (error) {
        reportError(error);
        return 0;
      }
    },
    addCategory: async (db, input) => {
      try {
        const category = await createCategory(db, input);
        await refresh(db);
        return category;
      } catch (error) {
        reportError(error);
        return null;
      }
    },
  };
});
