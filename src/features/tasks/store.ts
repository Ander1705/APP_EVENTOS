import { create } from 'zustand';
import type { Category, LocalDate, LocalTime, NewTaskInput, Task } from '../../domain/types';
import { addDays, toLocalParts, DEFAULT_TIMEZONE } from '../../domain/day';
import { listCategories } from '../../data/categories';
import {
  cancelTask,
  completeTask,
  createTask,
  listOverdue,
  listTasksForDate,
  rescheduleTask,
} from '../../data/tasks';
import type { Db } from '../../data/database';

type TasksState = {
  today: LocalDate | null;
  nowMinutes: number;
  todayTasks: Task[];
  overdue: Task[];
  tomorrowFirst: Task | null;
  categories: Category[];
  loaded: boolean;
  refresh: (db: Db, now?: number) => Promise<void>;
  addTask: (db: Db, input: NewTaskInput) => Promise<void>;
  complete: (db: Db, id: string) => Promise<void>;
  cancel: (db: Db, id: string) => Promise<void>;
  reschedule: (db: Db, id: string, date: LocalDate, time: LocalTime | null) => Promise<void>;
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
    set({
      today: date,
      nowMinutes: minutes,
      todayTasks,
      overdue,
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
    tomorrowFirst: null,
    categories: [],
    loaded: false,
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
  };
});
