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
import { createCategory, listCategories } from '../../data/categories';
import {
  cancelTask,
  completeTask,
  createTask,
  listOverdue,
  listTasksForDate,
  rescheduleTask,
  duplicateTask,
  restoreTask,
  updateTask,
} from '../../data/tasks';
import type { Db } from '../../data/database';
import { subtaskProgress } from '../../data/subtasks';

type TasksState = {
  today: LocalDate | null;
  nowMinutes: number;
  todayTasks: Task[];
  overdue: Task[];
  progress: Map<string, { done: number; total: number }>;
  tomorrowFirst: Task | null;
  categories: Category[];
  loaded: boolean;
  undo: { taskId: string; message: string; key: number } | null;
  showUndo: (taskId: string, message: string) => void;
  clearUndo: () => void;
  refresh: (db: Db, now?: number) => Promise<void>;
  addTask: (db: Db, input: NewTaskInput) => Promise<void>;
  complete: (db: Db, id: string) => Promise<void>;
  cancel: (db: Db, id: string) => Promise<void>;
  reschedule: (db: Db, id: string, date: LocalDate, time: LocalTime | null) => Promise<void>;
  update: (db: Db, id: string, patch: TaskPatch) => Promise<Task>;
  duplicate: (db: Db, id: string) => Promise<Task>;
  restore: (db: Db, id: string) => Promise<void>;
  addCategory: (db: Db, input: { name: string; colorKey: CategoryColorKey }) => Promise<Category>;
};

export const useTasksStore = create<TasksState>((set, get) => {
  const refresh = async (db: Db, now = Date.now()) => {
    const { date, minutes } = toLocalParts(now, DEFAULT_TIMEZONE);
    const [todayTasks, overdue, tomorrowTasks, categories] = await Promise.all([
      listTasksForDate(db, date),
      listOverdue(db, date),
      listTasksForDate(db, addDays(date, 1)),
      listCategories(db),
    ]);
    const progress = await subtaskProgress(
      db,
      [...todayTasks, ...overdue].map((task) => task.id),
    );
    set({
      today: date,
      nowMinutes: minutes,
      todayTasks,
      overdue,
      progress,
      tomorrowFirst: tomorrowTasks.find((task) => task.status === 'pendiente') ?? null,
      categories,
      loaded: true,
    });
  };
  return {
    today: null,
    nowMinutes: 0,
    todayTasks: [],
    overdue: [],
    progress: new Map(),
    tomorrowFirst: null,
    categories: [],
    loaded: false,
    undo: null,
    showUndo: (taskId, message) => set({ undo: { taskId, message, key: Date.now() } }),
    clearUndo: () => set({ undo: null }),
    refresh,
    addTask: async (db, input) => {
      await createTask(db, input);
      await refresh(db);
    },
    complete: async (db, id) => {
      await completeTask(db, id);
      await refresh(db);
    },
    cancel: async (db, id) => {
      await cancelTask(db, id);
      await refresh(db);
    },
    reschedule: async (db, id, date, time) => {
      await rescheduleTask(db, id, date, time);
      await refresh(db);
    },
    update: async (db, id, patch) => {
      const task = await updateTask(db, id, patch);
      await refresh(db);
      return task;
    },
    duplicate: async (db, id) => {
      const task = await duplicateTask(db, id);
      await refresh(db);
      return task;
    },
    restore: async (db, id) => {
      await restoreTask(db, id);
      await refresh(db);
    },
    addCategory: async (db, input) => {
      const category = await createCategory(db, input);
      await refresh(db);
      return category;
    },
  };
});
