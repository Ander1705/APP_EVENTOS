import { randomUUID } from 'expo-crypto';
import {
  cleanAddress,
  normalizeLink,
  type Attachment,
  type AttachmentKind,
} from '../domain/attachments';
import { ValidationError } from '../domain/validation';
import type { Db } from './database';

type AttachmentRow = {
  id: string;
  task_id: string;
  kind: AttachmentKind;
  value: string;
  created_at: number;
};

const mapAttachment = (row: AttachmentRow): Attachment => ({
  id: row.id,
  taskId: row.task_id,
  kind: row.kind,
  value: row.value,
  createdAt: row.created_at,
});

export async function listAttachments(db: Db, taskId: string): Promise<Attachment[]> {
  const rows = await db.getAllAsync<AttachmentRow>(
    'SELECT * FROM attachments WHERE task_id = ? ORDER BY created_at, rowid',
    [taskId],
  );
  return rows.map(mapAttachment);
}

export async function addAttachment(
  db: Db,
  taskId: string,
  kind: AttachmentKind,
  value: string,
  now = Date.now(),
  newId = randomUUID,
): Promise<Attachment> {
  const clean =
    kind === 'link' ? normalizeLink(value) : kind === 'direccion' ? cleanAddress(value) : value;
  if (kind === 'foto' && !clean.trim()) throw new ValidationError('No pude leer la foto.');
  const attachment = { id: newId(), taskId, kind, value: clean, createdAt: now };
  await db.runAsync(
    'INSERT INTO attachments (id, task_id, kind, value, created_at) VALUES (?, ?, ?, ?, ?)',
    [attachment.id, taskId, kind, clean, now],
  );
  return attachment;
}

/** Devuelve lo que borró para que quien llama pueda borrar también el archivo de la foto. */
export async function removeAttachment(db: Db, id: string): Promise<Attachment | null> {
  const row = await db.getFirstAsync<AttachmentRow>('SELECT * FROM attachments WHERE id = ?', [id]);
  if (!row) return null;
  await db.runAsync('DELETE FROM attachments WHERE id = ?', [id]);
  return mapAttachment(row);
}

export async function listPhotoUris(db: Db): Promise<string[]> {
  const rows = await db.getAllAsync<{ value: string }>(
    "SELECT value FROM attachments WHERE kind = 'foto'",
    [],
  );
  return rows.map((row) => row.value);
}
