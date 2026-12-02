/** @jest-environment node */
import { createCategory, deleteCategory, listCategories } from '../categories';
import { MIGRATIONS, migrate } from '../database';
import { getThemeMode, setSetting, setThemeMode } from '../settings';
import { getPreferences, setPreferences } from '../preferences';
import { DEFAULT_PREFERENCES } from '../../domain/preferences';
import {
  cancelTask,
  completeTask,
  countFinished,
  createTask,
  deleteFinished,
  deleteTask,
  duplicateTask,
  getTask,
  listCompletedBetween,
  listFinished,
  listOverdue,
  listPendingBetween,
  listTasksForDate,
  listTasksBetween,
  restoreTask,
  rescheduleTask,
  snoozeTask,
  updateTask,
} from '../tasks';
import {
  addSubtask,
  listSubtasks,
  removeSubtask,
  subtaskProgress,
  toggleSubtask,
} from '../subtasks';
import { ValidationError } from '../../domain/validation';
import { createSqlJsDb } from './sqljsDb';
import { addAttachment, listAttachments, listPhotoUris, removeAttachment } from '../attachments';
import { listReminderOffsets, setReminderOffsets } from '../reminders';
import { ensureUpcomingInstances, setRecurrence } from '../recurrence';
import {
  addTemplateItem,
  applyTemplate,
  createTemplate,
  deleteTemplate,
  listTemplates,
} from '../templates';
import { describe, expect, test } from '@jest/globals';
import { localToInstant } from '../../domain/scheduling/time';

const B = (date: string, time: string) => localToInstant(date, time, 'America/Bogota');

describe('repositorios SQLite', () => {
  test('duplica una tarea completada y sus subtareas sin estado completado', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    await createTask(
      db,
      {
        title: 'Taller',
        date: '2026-12-04',
        time: '11:59',
        categoryId: 'cat_estudio',
        priority: 'alta',
        estimatedMinutes: 60,
      },
      1,
      () => 't1',
    );
    const s1 = await addSubtask(db, 't1', 'Leer', () => 's1');
    await addSubtask(db, 't1', 'Subir', () => 's2');
    await toggleSubtask(db, s1.id);
    await completeTask(db, 't1', 2);

    const ids = ['t2', 's3', 's4'];
    const duplicate = await duplicateTask(db, 't1', 9000, () => ids.shift()!);
    expect(duplicate).toMatchObject({
      id: 't2',
      title: 'Taller',
      date: '2026-12-04',
      time: '11:59',
      categoryId: 'cat_estudio',
      priority: 'alta',
      estimatedMinutes: 60,
      status: 'pendiente',
      completedAt: null,
      createdAt: 9000,
    });
    const subtasks = await listSubtasks(db, 't2');
    expect(subtasks.map(({ title }) => title)).toEqual(['Leer', 'Subir']);
    expect(subtasks.map(({ done }) => done)).toEqual([false, false]);
    expect(subtasks.map(({ position }) => position)).toEqual([0, 1]);
    await expect(duplicateTask(db, 'no-existe')).rejects.toThrow('No encontré esa tarea.');
  });

  test('revierte la copia si falla al crear una subtarea', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    await createTask(db, { title: 'Tarea', date: '2026-12-04' }, 1, () => 's1');
    await addSubtask(db, 's1', 'Paso', () => 's2');
    let calls = 0;
    const ids = () => {
      calls += 1;
      if (calls === 1) return 't9';
      throw new Error('fallo');
    };

    await expect(duplicateTask(db, 's1', 2, ids)).rejects.toThrow('fallo');
    expect(await getTask(db, 't9')).toBeNull();
    expect(await listReminderOffsets(db, 't9')).toEqual([]);
  });

  test('crea una categoría con color cian', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    await createCategory(db, { name: 'Gimnasio', colorKey: 'cian' }, 1, () => 'c9');
    expect(await listCategories(db)).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: 'c9', colorKey: 'cian' })]),
    );
  });

  test('migración inicial y repetible', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    expect(await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', [])).toEqual({
      user_version: 8,
    });
    expect(await listCategories(db)).toMatchObject([
      { name: 'Trabajo', position: 0 },
      { name: 'Estudio', position: 1 },
      { name: 'Personal', position: 2 },
      { name: 'Trámites', position: 3 },
    ]);
    await migrate(db);
    expect(await listCategories(db)).toHaveLength(4);
    expect(await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', [])).toEqual({
      user_version: 8,
    });
  });

  test('la migración agrega avisos predeterminados solo a tareas pendientes', async () => {
    const db = await createSqlJsDb();
    await db.execAsync(MIGRATIONS[0]!);
    await db.execAsync(MIGRATIONS[1]!);
    await db.execAsync('PRAGMA user_version = 2');
    for (const [id, status] of [
      ['p1', 'pendiente'],
      ['h1', 'hecha'],
    ] as const)
      await db.runAsync(
        'INSERT INTO tasks (id, title, date, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
        [id, id, '2026-12-01', status, 1, 1],
      );
    await migrate(db);
    expect(await listReminderOffsets(db, 'p1')).toEqual([1440, 60, 10]);
    expect(await listReminderOffsets(db, 'h1')).toEqual([]);
  });

  test('guarda y valida la preferencia de tema', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    expect(await getThemeMode(db)).toBe('system');
    await setThemeMode(db, 'dark');
    expect(await getThemeMode(db)).toBe('dark');
    await setSetting(db, 'theme', 'azul');
    expect(await getThemeMode(db)).toBe('system');
  });

  test('guarda preferencias con valores predeterminados y valida cambios', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    expect(await getPreferences(db)).toEqual(DEFAULT_PREFERENCES);
    await setPreferences(db, { discipline: { goal: 4, percent: 80 } });
    expect((await getPreferences(db)).discipline.goal).toBe(4);
    expect((await getPreferences(db)).summaries).toEqual(DEFAULT_PREFERENCES.summaries);
    await expect(setPreferences(db, { discipline: { goal: 0, percent: 80 } })).rejects.toThrow(
      new ValidationError('La meta debe estar entre 1 y 10.'),
    );
    await setSetting(db, 'preferences', '{dañado');
    expect(await getPreferences(db)).toEqual(DEFAULT_PREFERENCES);
  });

  test('crea, reemplaza y duplica avisos', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    let reminderId = 0;
    const nextReminderId = () => `r${++reminderId}`;
    await createTask(db, { title: 'Por defecto', date: '2026-12-04' }, 1, () => 't1');
    expect(await listReminderOffsets(db, 't1')).toEqual([1440, 60, 10]);
    await createTask(
      db,
      { title: 'Personalizada', date: '2026-12-04', reminderOffsets: [30, 20] },
      1,
      () => 't2',
    );
    expect(await listReminderOffsets(db, 't2')).toEqual([30, 20]);
    await setReminderOffsets(db, 't1', [10, 60, 10, 1440], nextReminderId);
    expect(await listReminderOffsets(db, 't1')).toEqual([1440, 60, 10]);
    await setReminderOffsets(db, 't1', [], nextReminderId);
    expect(await listReminderOffsets(db, 't1')).toEqual([]);
    await expect(setReminderOffsets(db, 't1', [-5])).rejects.toThrow(
      new ValidationError('Ese aviso no es válido.'),
    );
    await setReminderOffsets(db, 't2', [30, 20], nextReminderId);
    await duplicateTask(db, 't2', 2, () => 't3');
    expect(await listReminderOffsets(db, 't3')).toEqual([30, 20]);
  });

  test('creación, validación, orden y estados de tareas', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    const t = await createTask(
      db,
      {
        title: '  Pagar recibo de la luz ',
        date: '2026-12-04',
        time: '15:00',
        categoryId: 'cat_tramites',
        priority: 'alta',
        estimatedMinutes: 15,
      },
      1000,
      () => 't1',
    );
    expect(t).toMatchObject({
      id: 't1',
      title: 'Pagar recibo de la luz',
      description: null,
      status: 'pendiente',
      timezone: 'America/Bogota',
      alarmMode: false,
      createdAt: 1000,
      updatedAt: 1000,
      completedAt: null,
      cancelledAt: null,
    });
    const invalid = [
      [{ title: '   ', date: '2026-12-04' }, 'Escribe qué tienes que hacer.'],
      [{ title: 'ok', date: '2026-02-30' }, 'Esa fecha no existe.'],
      [{ title: 'ok', date: '2026-12-04', time: '24:00' }, 'Esa hora no existe.'],
      [
        { title: 'ok', date: '2026-12-04', estimatedMinutes: 0 },
        'El tiempo estimado debe ser mayor que cero.',
      ],
    ] as const;
    for (const [input, message] of invalid)
      await expect(createTask(db, input as never)).rejects.toThrow(new ValidationError(message));
    const orderDb = await createSqlJsDb();
    await migrate(orderDb);
    await createTask(orderDb, { title: 'A', date: '2026-12-04', time: '15:00' }, 1, () => 'A');
    await createTask(orderDb, { title: 'B', date: '2026-12-04' }, 2, () => 'B');
    await createTask(orderDb, { title: 'C', date: '2026-12-04', time: '08:30' }, 3, () => 'C');
    await createTask(orderDb, { title: 'E', date: '2026-12-04', time: '08:30' }, 4, () => 'E');
    await createTask(orderDb, { title: 'D', date: '2026-12-05' }, 1, () => 'D');
    expect((await listTasksForDate(orderDb, '2026-12-04')).map(({ id }) => id)).toEqual([
      'B',
      'C',
      'E',
      'A',
    ]);
    expect(await completeTask(db, 't1', 2000)).toMatchObject({
      status: 'hecha',
      completedAt: 2000,
      cancelledAt: null,
      updatedAt: 2000,
    });
    expect(await restoreTask(db, 't1', 3000)).toMatchObject({
      status: 'pendiente',
      completedAt: null,
      updatedAt: 3000,
    });
    expect(await cancelTask(db, 't1', 4000)).toMatchObject({
      status: 'cancelada',
      cancelledAt: 4000,
      completedAt: null,
    });
  });

  test('vencidas, edición, reprogramación y categorías', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    for (const [id, date, time] of [
      ['P1', '2026-12-02', '10:00'],
      ['P2', '2026-12-03', null],
      ['P3', '2026-12-03', '09:00'],
      ['P4', '2026-12-04', '07:00'],
      ['H1', '2026-12-01', null],
    ] as const)
      await createTask(db, { title: id, date, time }, 1, () => id);
    await completeTask(db, 'H1', 2);
    expect((await listOverdue(db, '2026-12-04')).map(({ id }) => id)).toEqual(['P1', 'P2', 'P3']);
    await createTask(
      db,
      { title: 'Luz', date: '2026-12-04', categoryId: 'cat_trabajo' },
      3,
      () => 't1',
    );
    expect(await updateTask(db, 't1', { title: 'Pagar el agua', time: null }, 5000)).toMatchObject({
      title: 'Pagar el agua',
      time: null,
      updatedAt: 5000,
    });
    await expect(updateTask(db, 'no-existe', { title: 'x' })).rejects.toThrow(
      'No encontré esa tarea.',
    );
    expect(await rescheduleTask(db, 't1', '2026-12-05', '07:00', 6000)).toMatchObject({
      date: '2026-12-05',
      time: '07:00',
    });
    expect(
      await createCategory(db, { name: 'Gimnasio', colorKey: 'personal' }, 1, () => 'c1'),
    ).toMatchObject({ position: 4 });
    await expect(createCategory(db, { name: 'trabajo', colorKey: 'personal' })).rejects.toThrow(
      new ValidationError('Ya tienes una categoría con ese nombre.'),
    );
    await expect(createCategory(db, { name: 'TRÁMITES', colorKey: 'tramites' })).rejects.toThrow(
      new ValidationError('Ya tienes una categoría con ese nombre.'),
    );
    await expect(createCategory(db, { name: 'tramites', colorKey: 'tramites' })).rejects.toThrow(
      new ValidationError('Ya tienes una categoría con ese nombre.'),
    );
    await deleteCategory(db, 'cat_trabajo');
    expect(
      await db.getFirstAsync<{ category_id: string | null }>(
        'SELECT category_id FROM tasks WHERE id = ?',
        ['t1'],
      ),
    ).toEqual({ category_id: null });
  });

  test('lista pendientes en un rango de fechas en orden', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    for (const [id, date, time] of [
      ['A', '2026-12-01', '09:00'],
      ['B', '2026-12-01', null],
      ['C', '2026-12-03', '08:50'],
      ['D', '2026-12-08', '10:00'],
      ['E', '2026-12-02', null],
      ['F', '2026-11-30', null],
    ] as const)
      await createTask(db, { title: id, date, time }, 1, () => id);
    await completeTask(db, 'E', 2);
    expect((await listPendingBetween(db, '2026-12-01', '2026-12-07')).map(({ id }) => id)).toEqual([
      'B',
      'A',
      'C',
    ]);
  });

  test('lista todas las tareas del rango y las terminadas por fecha de cierre', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    for (const [id, date] of [
      ['a', '2026-12-01'],
      ['b', '2026-12-01'],
      ['c', '2026-12-03'],
      ['d', '2026-12-05'],
    ] as const)
      await createTask(db, { title: id, date }, 1, () => id);
    await completeTask(db, 'a', B('2026-12-01', '10:00'));
    await cancelTask(db, 'c', B('2026-12-03', '10:00'));

    const between = await listTasksBetween(db, '2026-12-01', '2026-12-03');
    expect(between.map(({ id }) => id)).toEqual(['a', 'b', 'c']);
    expect((await listFinished(db, 'hecha')).map(({ id }) => id)).toEqual(['a']);
    expect((await listFinished(db, 'cancelada')).map(({ id }) => id)).toEqual(['c']);
  });

  test('lista las tareas completadas dentro del rango por hora de finalización', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    await createTask(db, { title: 'Mañana', date: '2026-12-01' }, 1, () => 't1');
    await completeTask(db, 't1', B('2026-11-30', '23:26'));
    expect(
      (await listCompletedBetween(db, B('2026-11-30', '00:00'), B('2026-12-01', '00:00'))).map(
        ({ id }) => id,
      ),
    ).toEqual(['t1']);
    expect(
      await listCompletedBetween(db, B('2026-11-29', '00:00'), B('2026-11-30', '00:00')),
    ).toEqual([]);
  });

  test('subtareas conservan posición y alternan completado', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    await createTask(db, { title: 'Tarea', date: '2026-12-04' }, 1, () => 't1');
    const a = await addSubtask(db, 't1', 'Uno', () => 's1');
    const b = await addSubtask(db, 't1', 'Dos', () => 's2');
    await addSubtask(db, 't1', 'Tres', () => 's3');
    expect((await listSubtasks(db, 't1')).map(({ position }) => position)).toEqual([0, 1, 2]);
    expect(await toggleSubtask(db, a.id)).toMatchObject({ done: true });
    expect(await toggleSubtask(db, a.id)).toMatchObject({ done: false });
    await removeSubtask(db, b.id);
    expect((await listSubtasks(db, 't1')).map(({ title }) => title)).toEqual(['Uno', 'Tres']);
  });

  test('calcula el progreso de subtareas por tarea', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    await createTask(db, { title: 'Tarea uno', date: '2026-12-04' }, 1, () => 't1');
    await createTask(db, { title: 'Tarea dos', date: '2026-12-04' }, 1, () => 't2');
    const s1 = await addSubtask(db, 't1', 'Uno', () => 's1');
    const s2 = await addSubtask(db, 't1', 'Dos', () => 's2');
    await addSubtask(db, 't1', 'Tres', () => 's3');
    await toggleSubtask(db, s1.id);
    await toggleSubtask(db, s2.id);

    const progress = await subtaskProgress(db, ['t1', 't2']);
    expect(progress).toEqual(new Map([['t1', { done: 2, total: 3 }]]));
    expect(await subtaskProgress(db, [])).toEqual(new Map());
  });
  test('pospone tareas pendientes y limpia la posposición al cambiar su horario', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    await createTask(db, { title: 'Tarea', date: '2026-12-04', time: '15:00' }, 1, () => 't1');
    await snoozeTask(db, 't1', 5000, 2);
    expect((await getTask(db, 't1'))?.snoozedUntil).toBe(5000);
    expect((await updateTask(db, 't1', { title: 'Otro' }))?.snoozedUntil).toBe(5000);
    expect((await updateTask(db, 't1', { time: '16:00' }))?.snoozedUntil).toBeNull();
    await completeTask(db, 't1', 3);
    await snoozeTask(db, 't1', 7000);
    expect((await getTask(db, 't1'))?.snoozedUntil).toBeNull();
  });

  test('elimina una tarea con sus pasos y avisos y borra las terminadas por estado', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    await createTask(db, { title: 'A', date: '2026-12-04' }, 1, () => 'a');
    await addSubtask(db, 'a', 'Paso', () => 's1');
    await cancelTask(db, 'a', 2);
    await createTask(db, { title: 'B', date: '2026-12-04' }, 3, () => 'b');
    await completeTask(db, 'b', 4);
    await createTask(db, { title: 'C', date: '2026-12-04' }, 5, () => 'c');

    await deleteTask(db, 'a');
    expect(await getTask(db, 'a')).toBeNull();
    expect(await listSubtasks(db, 'a')).toEqual([]);
    expect(await listReminderOffsets(db, 'a')).toEqual([]);

    await createTask(db, { title: 'D', date: '2026-12-04' }, 6, () => 'd');
    await cancelTask(db, 'd', 7);
    await createTask(db, { title: 'E', date: '2026-12-04' }, 8, () => 'e');
    await cancelTask(db, 'e', 9);

    expect(await deleteFinished(db, 'cancelada')).toBe(2);
    expect(await getTask(db, 'd')).toBeNull();
    expect(await getTask(db, 'e')).toBeNull();
    expect(await getTask(db, 'b')).not.toBeNull();
    expect(await getTask(db, 'c')).not.toBeNull();
  });

  test('cuenta las tareas terminadas por estado', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    await createTask(db, { title: 'A', date: '2026-12-04' }, 1, () => 'a');
    await cancelTask(db, 'a', 2);
    await createTask(db, { title: 'B', date: '2026-12-04' }, 3, () => 'b');
    await cancelTask(db, 'b', 4);
    await createTask(db, { title: 'C', date: '2026-12-04' }, 5, () => 'c');
    await completeTask(db, 'c', 6);

    expect(await countFinished(db, 'cancelada')).toBe(2);
    expect(await countFinished(db, 'hecha')).toBe(1);
  });

  test('series de repetición: diaria, semanal con vencida, mensual 31 y detener', async () => {
    // Diaria con paso completado y aviso personalizado
    const dailyDb = await createSqlJsDb();
    await migrate(dailyDb);
    let seq = 0;
    const nextId = () => `gen-${++seq}`;
    await createTask(
      dailyDb,
      { title: 'Gimnasio', date: '2026-12-01', time: '07:00', reminderOffsets: [60] },
      10,
      () => 's1',
    );
    const step1 = await addSubtask(dailyDb, 's1', 'Llevar toalla', () => 'sub1');
    await toggleSubtask(dailyDb, step1.id);
    await setRecurrence(dailyDb, 's1', { type: 'daily' }, 11);
    expect(await ensureUpcomingInstances(dailyDb, '2026-12-01', 12, nextId)).toBe(0);
    await completeTask(dailyDb, 's1', 13);
    expect(await ensureUpcomingInstances(dailyDb, '2026-12-01', 14, nextId)).toBe(1);
    const createdDaily = await getTask(dailyDb, 'gen-1');
    expect(createdDaily).toMatchObject({
      date: '2026-12-02',
      time: '07:00',
      title: 'Gimnasio',
      status: 'pendiente',
      seriesId: 's1',
      recurrence: { type: 'daily' },
    });
    expect(await listReminderOffsets(dailyDb, 'gen-1')).toEqual([60]);
    expect(await listSubtasks(dailyDb, 'gen-1')).toMatchObject([
      { title: 'Llevar toalla', done: false },
    ]);
    expect(await ensureUpcomingInstances(dailyDb, '2026-12-01', 15, nextId)).toBe(0);

    // Semanal con vencida pendiente
    const weeklyDb = await createSqlJsDb();
    await migrate(weeklyDb);
    await createTask(weeklyDb, { title: 'Inglés', date: '2026-11-26' }, 20, () => 'w1');
    await setRecurrence(weeklyDb, 'w1', { type: 'weekly', days: [1, 4] }, 21);
    expect(await ensureUpcomingInstances(weeklyDb, '2026-12-01', 22, () => 'w2')).toBe(1);
    expect(await getTask(weeklyDb, 'w2')).toMatchObject({ date: '2026-12-03', seriesId: 'w1' });
    expect(await getTask(weeklyDb, 'w1')).toMatchObject({
      status: 'pendiente',
      date: '2026-11-26',
    });

    // Mensual día 31 en febrero
    const monthlyDb = await createSqlJsDb();
    await migrate(monthlyDb);
    await createTask(monthlyDb, { title: 'Arriendo', date: '2026-01-31' }, 30, () => 'm1');
    await setRecurrence(monthlyDb, 'm1', { type: 'monthly', day: 31 }, 31);
    await completeTask(monthlyDb, 'm1', 32);
    expect(await ensureUpcomingInstances(monthlyDb, '2026-02-01', 33, () => 'm2')).toBe(1);
    expect(await getTask(monthlyDb, 'm2')).toMatchObject({ date: '2026-02-28', seriesId: 'm1' });

    // Detener repetición
    const stopDb = await createSqlJsDb();
    await migrate(stopDb);
    await createTask(stopDb, { title: 'Detener', date: '2026-12-01' }, 40, () => 'd1');
    await setRecurrence(stopDb, 'd1', { type: 'daily' }, 41);
    await setRecurrence(stopDb, 'd1', null, 42);
    await completeTask(stopDb, 'd1', 43);
    expect(await ensureUpcomingInstances(stopDb, '2026-12-01', 44, () => 'd2')).toBe(0);

    // Duplicar no copia recurrence ni seriesId, y JSON dañado devuelve null
    const copy = await duplicateTask(dailyDb, 's1', 50, nextId);
    expect(copy.recurrence).toBeNull();
    expect(copy.seriesId).toBeNull();
    await dailyDb.runAsync('UPDATE tasks SET recurrence = ? WHERE id = ?', ['{dañado', copy.id]);
    expect((await getTask(dailyDb, copy.id))?.recurrence).toBeNull();
  });

  test('crea, usa y borra rutinas', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    let n = 0;
    const ids = () => `r${++n}`;
    const template = await createTemplate(db, 'Rutina de la mañana', 1, ids);
    await addTemplateItem(db, template.id, 'Gimnasio', '06:00', ids);
    await addTemplateItem(db, template.id, 'Desayuno', '07:30', ids);
    await addTemplateItem(db, template.id, 'Revisar correo', null, ids);
    const [listed] = await listTemplates(db);
    expect(listed?.items.map(({ title, position }) => [title, position])).toEqual([
      ['Gimnasio', 0],
      ['Desayuno', 1],
      ['Revisar correo', 2],
    ]);
    expect(await applyTemplate(db, template.id, '2026-12-02', [10], 2, ids)).toBe(3);
    const created = await listTasksForDate(db, '2026-12-02');
    expect(created.map(({ title }) => title)).toEqual(['Revisar correo', 'Gimnasio', 'Desayuno']);
    for (const task of created) expect(await listReminderOffsets(db, task.id)).toEqual([10]);
    await deleteTemplate(db, template.id);
    expect(await listTemplates(db)).toEqual([]);
    expect(await db.getAllAsync('SELECT * FROM template_items', [])).toEqual([]);
    await expect(createTemplate(db, '   ')).rejects.toThrow(
      new ValidationError('Escribe el nombre de la rutina.'),
    );
    const other = await createTemplate(db, 'Cierre de mes', 3, ids);
    await expect(addTemplateItem(db, other.id, '  ', null)).rejects.toThrow(
      new ValidationError('Escribe la tarea.'),
    );
  });

  test('guarda, valida y borra adjuntos con su tarea', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    await createTask(db, { title: 'Pagar recibo', date: '2026-12-04' }, 1, () => 't1');
    let n = 0;
    const ids = () => `a${++n}`;
    await addAttachment(db, 't1', 'link', ' epm.com.co/pagos ', 10, ids);
    await addAttachment(db, 't1', 'direccion', ' Calle 26  # 68-35 ', 11, ids);
    await addAttachment(db, 't1', 'foto', 'file:///docs/adjuntos/x.jpg', 12, ids);
    expect((await listAttachments(db, 't1')).map(({ kind, value }) => [kind, value])).toEqual([
      ['link', 'https://epm.com.co/pagos'],
      ['direccion', 'Calle 26 # 68-35'],
      ['foto', 'file:///docs/adjuntos/x.jpg'],
    ]);
    expect(await listPhotoUris(db)).toEqual(['file:///docs/adjuntos/x.jpg']);
    await expect(addAttachment(db, 't1', 'link', 'javascript:alert(1)')).rejects.toThrow(
      ValidationError,
    );
    expect((await removeAttachment(db, 'a1'))?.value).toBe('https://epm.com.co/pagos');
    expect(await removeAttachment(db, 'a1')).toBeNull();
    await deleteTask(db, 't1');
    expect(await db.getAllAsync('SELECT * FROM attachments', [])).toEqual([]);
  });
});
