import { randomUUID } from 'expo-crypto';
import type { Category, CategoryColorKey } from '../domain/types';
import { normalizeName, ValidationError } from '../domain/validation';
import type { Db } from './database';

type CategoryRow = {
  id: string;
  name: string;
  color_key: CategoryColorKey;
  position: number;
  created_at: number;
};
const mapCategory = (row: CategoryRow): Category => ({
  id: row.id,
  name: row.name,
  colorKey: row.color_key,
  position: row.position,
  createdAt: row.created_at,
});
const validateName = (name: string): string => {
  const value = name.trim();
  if (!value) throw new ValidationError('Escribe un nombre para la categoría.');
  return value;
};

export async function listCategories(db: Db): Promise<Category[]> {
  return (
    await db.getAllAsync<CategoryRow>('SELECT * FROM categories ORDER BY position, name', [])
  ).map(mapCategory);
}

async function ensureUnique(db: Db, name: string, exceptId?: string): Promise<void> {
  const rows = await db.getAllAsync<{ id: string; name: string }>(
    'SELECT id, name FROM categories',
    [],
  );
  if (rows.some((row) => row.id !== exceptId && normalizeName(row.name) === normalizeName(name))) {
    throw new ValidationError('Ya tienes una categoría con ese nombre.');
  }
}

export async function createCategory(
  db: Db,
  input: { name: string; colorKey: CategoryColorKey },
  now = Date.now(),
  newId = randomUUID,
): Promise<Category> {
  const name = validateName(input.name);
  await ensureUnique(db, name);
  const position = (
    await db.getFirstAsync<{ value: number | null }>(
      'SELECT max(position) AS value FROM categories',
      [],
    )
  )?.value;
  const category = {
    id: newId(),
    name,
    colorKey: input.colorKey,
    position: (position ?? -1) + 1,
    createdAt: now,
  };
  await db.runAsync(
    'INSERT INTO categories (id, name, color_key, position, created_at) VALUES (?, ?, ?, ?, ?)',
    [category.id, category.name, category.colorKey, category.position, category.createdAt],
  );
  return category;
}

export async function renameCategory(db: Db, id: string, inputName: string): Promise<Category> {
  const name = validateName(inputName);
  const existing = await db.getFirstAsync<CategoryRow>('SELECT * FROM categories WHERE id = ?', [
    id,
  ]);
  if (!existing) throw new Error('No encontré esa categoría.');
  await ensureUnique(db, name, id);
  await db.runAsync('UPDATE categories SET name = ? WHERE id = ?', [name, id]);
  return mapCategory({ ...existing, name });
}

export async function deleteCategory(db: Db, id: string): Promise<void> {
  const result = await db.runAsync('DELETE FROM categories WHERE id = ?', [id]);
  if (!result.changes) throw new Error('No encontré esa categoría.');
}
