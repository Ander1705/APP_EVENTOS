export type SqlValue = string | number | null;

export interface Db {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: SqlValue[]): Promise<{ changes: number }>;
  getAllAsync<T>(sql: string, params: SqlValue[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, params: SqlValue[]): Promise<T | null>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}

export const DATABASE_NAME = 'faro.db';

export const MIGRATIONS: readonly string[] = [
  `CREATE TABLE categories (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL CHECK (length(trim(name)) > 0), color_key TEXT NOT NULL, position INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
CREATE TABLE tasks (id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL CHECK (length(trim(title)) > 0), description TEXT, date TEXT NOT NULL CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'), time TEXT CHECK (time IS NULL OR time GLOB '[0-2][0-9]:[0-5][0-9]'), timezone TEXT NOT NULL DEFAULT 'America/Bogota', category_id TEXT REFERENCES categories(id) ON DELETE SET NULL, priority TEXT NOT NULL DEFAULT 'media' CHECK (priority IN ('alta','media','baja')), status TEXT NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente','hecha','cancelada')), estimated_minutes INTEGER CHECK (estimated_minutes IS NULL OR estimated_minutes > 0), alarm_mode INTEGER NOT NULL DEFAULT 0 CHECK (alarm_mode IN (0,1)), completed_at INTEGER, cancelled_at INTEGER, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE INDEX idx_tasks_date_status ON tasks (date, status);
CREATE TABLE subtasks (id TEXT PRIMARY KEY NOT NULL, task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE, title TEXT NOT NULL CHECK (length(trim(title)) > 0), done INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0,1)), position INTEGER NOT NULL DEFAULT 0);
CREATE INDEX idx_subtasks_task ON subtasks (task_id, position);
INSERT INTO categories (id, name, color_key, position, created_at) VALUES ('cat_trabajo','Trabajo','trabajo',0,0), ('cat_estudio','Estudio','estudio',1,0), ('cat_personal','Personal','personal',2,0), ('cat_tramites','Trámites','tramites',3,0);`,
  `CREATE TABLE settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);`,
  `CREATE TABLE reminders (id TEXT PRIMARY KEY NOT NULL, task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE, offset_minutes INTEGER NOT NULL CHECK (offset_minutes >= 0), UNIQUE (task_id, offset_minutes));
CREATE INDEX idx_reminders_task ON reminders (task_id);
INSERT INTO reminders (id, task_id, offset_minutes) SELECT lower(hex(randomblob(16))), t.id, o.m FROM tasks t, (SELECT 1440 AS m UNION ALL SELECT 60 UNION ALL SELECT 10) o WHERE t.status = 'pendiente';`,
  `-- Sin llave foránea para cancelar registros huérfanos en el sistema de notificaciones.
CREATE TABLE scheduled_alarms (key TEXT PRIMARY KEY NOT NULL, notification_id TEXT NOT NULL, task_id TEXT NOT NULL, kind TEXT NOT NULL, fire_at INTEGER NOT NULL);
ALTER TABLE tasks ADD COLUMN snoozed_until INTEGER;`,
  `ALTER TABLE scheduled_alarms ADD COLUMN content TEXT NOT NULL DEFAULT '';`,
  `ALTER TABLE tasks ADD COLUMN recurrence TEXT;
ALTER TABLE tasks ADD COLUMN series_id TEXT;
CREATE INDEX idx_tasks_series ON tasks (series_id);`,
  `CREATE TABLE templates (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL CHECK (length(trim(name)) > 0), created_at INTEGER NOT NULL);
CREATE TABLE template_items (id TEXT PRIMARY KEY NOT NULL, template_id TEXT NOT NULL REFERENCES templates(id) ON DELETE CASCADE, title TEXT NOT NULL CHECK (length(trim(title)) > 0), time TEXT CHECK (time IS NULL OR time GLOB '[0-2][0-9]:[0-5][0-9]'), position INTEGER NOT NULL DEFAULT 0);
CREATE INDEX idx_template_items ON template_items (template_id, position);`,
  `CREATE TABLE attachments (id TEXT PRIMARY KEY NOT NULL, task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE, kind TEXT NOT NULL CHECK (kind IN ('link','foto','direccion')), value TEXT NOT NULL CHECK (length(trim(value)) > 0), created_at INTEGER NOT NULL);
CREATE INDEX idx_attachments_task ON attachments (task_id, created_at);`,
  `-- Sin llave foránea: si se elimina la tarea, el enlace queda para poder borrar su evento.
CREATE TABLE calendar_links (task_id TEXT PRIMARY KEY NOT NULL, event_id TEXT NOT NULL, calendar_id TEXT NOT NULL, signature TEXT NOT NULL);`,
];

export async function migrate(db: Db): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL');
  await db.execAsync('PRAGMA foreign_keys = ON');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  const version = row?.user_version ?? 0;
  for (let i = version; i < MIGRATIONS.length; i += 1) {
    const nextVersion = i + 1;
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[i]!);
      await db.execAsync(`PRAGMA user_version = ${nextVersion}`);
    });
  }
}
