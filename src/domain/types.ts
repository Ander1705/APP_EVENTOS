export type Priority = 'alta' | 'media' | 'baja';
export type TaskStatus = 'pendiente' | 'hecha' | 'cancelada';
export type LocalDate = string;
export type LocalTime = string;
export type CategoryColorKey =
  'trabajo' | 'estudio' | 'personal' | 'tramites' | 'cian' | 'lima' | 'naranja' | 'gris';
export const CATEGORY_COLOR_KEYS: CategoryColorKey[] = [
  'trabajo',
  'estudio',
  'personal',
  'tramites',
  'cian',
  'lima',
  'naranja',
  'gris',
];

export interface Category {
  id: string;
  name: string;
  colorKey: CategoryColorKey;
  position: number;
  createdAt: number;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  date: LocalDate;
  time: LocalTime | null;
  timezone: string;
  categoryId: string | null;
  priority: Priority;
  status: TaskStatus;
  estimatedMinutes: number | null;
  alarmMode: boolean;
  completedAt: number | null;
  cancelledAt: number | null;
  createdAt: number;
  updatedAt: number;
  snoozedUntil: number | null;
}

export interface Subtask {
  id: string;
  taskId: string;
  title: string;
  done: boolean;
  position: number;
}

export interface NewTaskInput {
  title: string;
  description?: string | null;
  date: LocalDate;
  time?: LocalTime | null;
  categoryId?: string | null;
  priority?: Priority;
  estimatedMinutes?: number | null;
  alarmMode?: boolean;
  reminderOffsets?: number[];
}

export type TaskPatch = Partial<
  Pick<
    Task,
    | 'title'
    | 'description'
    | 'date'
    | 'time'
    | 'categoryId'
    | 'priority'
    | 'estimatedMinutes'
    | 'alarmMode'
  >
>;
