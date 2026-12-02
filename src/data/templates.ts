import { randomUUID } from 'expo-crypto';
import type { LocalDate, LocalTime } from '../domain/types';
import { isValidLocalTime, ValidationError } from '../domain/validation';
import type { Db } from './database';
import { insertTask } from './tasks';

export type TemplateItem = { id: string; title: string; time: LocalTime | null; position: number };
export type Template = { id: string; name: string; createdAt: number; items: TemplateItem[] };

type TemplateRow = { id: string; name: string; created_at: number };
type ItemRow = {
  id: string;
  template_id: string;
  title: string;
  time: string | null;
  position: number;
};

function cleanName(name: string): string {
  const value = name.trim();
  if (!value) throw new ValidationError('Escribe el nombre de la rutina.');
  return value;
}

export async function listTemplates(db: Db): Promise<Template[]> {
  const templates = await db.getAllAsync<TemplateRow>(
    'SELECT * FROM templates ORDER BY created_at, rowid',
    [],
  );
  const items = await db.getAllAsync<ItemRow>('SELECT * FROM template_items ORDER BY position', []);
  return templates.map((template) => ({
    id: template.id,
    name: template.name,
    createdAt: template.created_at,
    items: items
      .filter((item) => item.template_id === template.id)
      .map(({ id, title, time, position }) => ({ id, title, time, position })),
  }));
}

export async function createTemplate(
  db: Db,
  name: string,
  now = Date.now(),
  newId = randomUUID,
): Promise<Template> {
  const template = { id: newId(), name: cleanName(name), createdAt: now, items: [] };
  await db.runAsync('INSERT INTO templates (id, name, created_at) VALUES (?, ?, ?)', [
    template.id,
    template.name,
    now,
  ]);
  return template;
}

export async function renameTemplate(db: Db, id: string, name: string): Promise<void> {
  await db.runAsync('UPDATE templates SET name = ? WHERE id = ?', [cleanName(name), id]);
}

export async function deleteTemplate(db: Db, id: string): Promise<void> {
  // Sus tareas de plantilla se borran solas (ON DELETE CASCADE); las tareas ya creadas no.
  await db.runAsync('DELETE FROM templates WHERE id = ?', [id]);
}

export async function addTemplateItem(
  db: Db,
  templateId: string,
  title: string,
  time: LocalTime | null,
  newId = randomUUID,
): Promise<TemplateItem> {
  const value = title.trim();
  if (!value) throw new ValidationError('Escribe la tarea.');
  if (time !== null && !isValidLocalTime(time)) throw new ValidationError('Esa hora no es válida.');
  const row = await db.getFirstAsync<{ next: number | null }>(
    'SELECT max(position) + 1 AS next FROM template_items WHERE template_id = ?',
    [templateId],
  );
  const item = { id: newId(), title: value, time, position: row?.next ?? 0 };
  await db.runAsync(
    'INSERT INTO template_items (id, template_id, title, time, position) VALUES (?, ?, ?, ?, ?)',
    [item.id, templateId, item.title, item.time, item.position],
  );
  return item;
}

export async function removeTemplateItem(db: Db, itemId: string): Promise<void> {
  await db.runAsync('DELETE FROM template_items WHERE id = ?', [itemId]);
}

export async function applyTemplate(
  db: Db,
  templateId: string,
  date: LocalDate,
  reminderOffsets: number[],
  now = Date.now(),
  newId = randomUUID,
): Promise<number> {
  const items = await db.getAllAsync<ItemRow>(
    'SELECT * FROM template_items WHERE template_id = ? ORDER BY position',
    [templateId],
  );
  // Todo o nada: si una tarea falla, no queda la rutina a medias.
  await db.withTransactionAsync(async () => {
    for (const item of items)
      await insertTask(
        db,
        { title: item.title, date, time: item.time, reminderOffsets },
        now,
        newId,
      );
  });
  return items.length;
}
