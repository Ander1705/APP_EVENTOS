/** @jest-environment node */
import { describe, expect, it } from '@jest/globals';
import { createTask, completeTask, getTask, snoozeTask, updateTask } from '../../../data/tasks';
import { migrate } from '../../../data/database';
import { createSqlJsDb } from '../../../data/__tests__/sqljsDb';
import { localToInstant } from '../../../domain/scheduling/time';
import { handleNotificationAction, resyncAll, runExclusive, syncReminders } from '../scheduler';
import type { Notifier, ScheduleRequest } from '../scheduler';

const B = (date: string, time: string) => localToInstant(date, time, 'America/Bogota');
function fakeNotifier() {
  const scheduled: ScheduleRequest[] = [];
  const cancelled: string[] = [];
  let cancelAllCalls = 0;
  const notifier: Notifier = {
    async schedule(request) {
      scheduled.push(request);
    },
    async cancel(id) {
      cancelled.push(id);
    },
    async cancelAll() {
      cancelAllCalls += 1;
    },
  };
  return {
    notifier,
    scheduled,
    cancelled,
    get cancelAllCalls() {
      return cancelAllCalls;
    },
  };
}
async function setup() {
  const db = await createSqlJsDb();
  await migrate(db);
  await createTask(
    db,
    {
      title: 'Pagar el arriendo',
      date: '2026-12-04',
      time: '15:00',
      reminderOffsets: [60],
    },
    1,
    () => 't1',
  );
  return db;
}

describe('programador de avisos', () => {
  it('sincroniza, conserva idempotencia y cancela completados', async () => {
    const db = await setup();
    const n = fakeNotifier();
    const now = B('2026-12-04', '10:00');
    expect(await syncReminders(db, n.notifier, now)).toEqual({ added: 4, cancelled: 0 });
    expect(n.scheduled).toEqual([
      {
        id: `t1|aviso|${B('2026-12-04', '14:00')}`,
        title: 'Pagar el arriendo',
        body: 'Hoy a las 3:00 p. m. · en 1 h',
        dueLabel: '3:00 p. m.',
        fireAt: B('2026-12-04', '14:00'),
        channelId: 'avisos',
        taskId: 't1',
        kind: 'aviso',
      },
      {
        id: `t1|insistente|${B('2026-12-04', '15:00')}`,
        title: 'Pagar el arriendo',
        body: 'Es ahora · 3:00 p. m.',
        dueLabel: '3:00 p. m.',
        fireAt: B('2026-12-04', '15:00'),
        channelId: 'avisos',
        taskId: 't1',
        kind: 'insistente',
      },
      ...['15:10', '15:20'].map((time) => ({
        id: `t1|insistente|${B('2026-12-04', time)}`,
        title: 'Pagar el arriendo',
        body: 'Sigue pendiente · era a las 3:00 p. m.',
        dueLabel: '3:00 p. m.',
        fireAt: B('2026-12-04', time),
        channelId: 'avisos' as const,
        taskId: 't1',
        kind: 'insistente' as const,
      })),
    ]);
    expect(await syncReminders(db, n.notifier, now)).toEqual({ added: 0, cancelled: 0 });
    await completeTask(db, 't1', now);
    expect(await syncReminders(db, n.notifier, now)).toEqual({ added: 0, cancelled: 4 });
    expect(await db.getAllAsync('SELECT * FROM scheduled_alarms', [])).toEqual([]);
  });

  it('rehace las alarmas y serializa sincronizaciones simultáneas', async () => {
    const db = await setup();
    const n = fakeNotifier();
    const now = B('2026-12-04', '10:00');
    const results = await Promise.all([
      runExclusive(() => syncReminders(db, n.notifier, now)),
      runExclusive(() => syncReminders(db, n.notifier, now)),
    ]);
    expect(results).toEqual([
      { added: 4, cancelled: 0 },
      { added: 0, cancelled: 0 },
    ]);
    expect(n.scheduled).toHaveLength(4);
    expect(await resyncAll(db, n.notifier, now)).toEqual({ added: 4, cancelled: 0 });
    expect(n.cancelAllCalls).toBe(1);
  });

  it('separa los avisos de las alarmas', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    await createTask(
      db,
      {
        title: 'Tomar el bus',
        date: '2026-12-04',
        time: '18:00',
        alarmMode: true,
        reminderOffsets: [10],
      },
      1,
      () => 't2',
    );
    const n = fakeNotifier();
    await syncReminders(db, n.notifier, B('2026-12-04', '10:00'));
    expect(n.scheduled.map(({ fireAt, channelId, body }) => [fireAt, channelId, body])).toEqual([
      [B('2026-12-04', '17:50'), 'avisos', 'Hoy a las 6:00 p. m. · en 10 min'],
      [B('2026-12-04', '18:00'), 'alarmas', 'Es ahora · 6:00 p. m.'],
    ]);
  });

  it('completa o pospone con acciones repetibles', async () => {
    const db = await setup();
    const n = fakeNotifier();
    await syncReminders(db, n.notifier, B('2026-12-04', '10:00'));
    await handleNotificationAction(db, n.notifier, 'posponer', 't1', B('2026-12-04', '15:02'));
    expect((await getTask(db, 't1'))?.snoozedUntil).toBe(B('2026-12-04', '15:12'));
    expect(n.scheduled.at(-1)).toMatchObject({
      id: `t1|pospuesto|${B('2026-12-04', '15:12')}`,
      body: 'Sigue pendiente · era a las 3:00 p. m.',
    });
    await handleNotificationAction(db, n.notifier, 'hecho', 't1', B('2026-12-04', '15:13'));
    await handleNotificationAction(db, n.notifier, 'hecho', 't1', B('2026-12-04', '15:14'));
    await handleNotificationAction(db, n.notifier, 'hecho', 'no-existe', B('2026-12-04', '15:15'));
    expect((await getTask(db, 't1'))?.status).toBe('hecha');
  });

  it('envía los pospuestos de tareas en modo alarma al módulo nativo', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    await createTask(
      db,
      {
        title: 'Tomar el bus',
        date: '2026-12-04',
        time: '18:00',
        alarmMode: true,
        reminderOffsets: [10],
      },
      1,
      () => 't2',
    );
    const n = fakeNotifier();
    await snoozeTask(db, 't2', B('2026-12-04', '18:12'), 1);
    await syncReminders(db, n.notifier, B('2026-12-04', '18:02'));
    expect(n.scheduled).toContainEqual(
      expect.objectContaining({
        id: `t2|pospuesto|${B('2026-12-04', '18:12')}`,
        channelId: 'alarmas',
        body: 'Sigue pendiente · era a las 6:00 p. m.',
        dueLabel: '6:00 p. m.',
      }),
    );
  });

  it('calcula el pospuesto desde la hora de la acción nativa', async () => {
    const db = await setup();
    const n = fakeNotifier();
    await syncReminders(db, n.notifier, B('2026-12-04', '10:00'));
    await handleNotificationAction(
      db,
      n.notifier,
      'posponer',
      't1',
      B('2026-12-04', '15:05'),
      B('2026-12-04', '15:02'),
    );
    expect((await getTask(db, 't1'))?.snoozedUntil).toBe(B('2026-12-04', '15:12'));
    expect(n.scheduled.at(-1)).toMatchObject({
      id: `t1|pospuesto|${B('2026-12-04', '15:12')}`,
      channelId: 'avisos',
    });
  });

  it('programa resúmenes y actualiza su contenido al cambiar el título', async () => {
    const db = await createSqlJsDb();
    await migrate(db);
    await createTask(
      db,
      {
        title: 'Pagar el arriendo',
        date: '2026-12-05',
        time: '15:00',
        reminderOffsets: [],
      },
      1,
      () => 't1',
    );
    const n = fakeNotifier();
    const now = B('2026-12-04', '10:00');
    await syncReminders(db, n.notifier, now);
    const id = `resumen|noche|${B('2026-12-04', '21:00')}`;
    expect(n.scheduled.filter(({ id: scheduledId }) => scheduledId === id)).toHaveLength(1);
    expect(n.scheduled.find(({ id: scheduledId }) => scheduledId === id)).toMatchObject({
      title: 'Mañana tienes 1 tarea',
      body: 'Pagar el arriendo a las 3:00 p. m.',
      fireAt: B('2026-12-04', '21:00'),
      channelId: 'resumenes',
    });
    await updateTask(db, 't1', { title: 'Pagar el arriendo de diciembre' });
    expect(await syncReminders(db, n.notifier, now)).toEqual({ added: 1, cancelled: 1 });
    expect(n.cancelled).toContain(id);
    expect(n.scheduled.at(-1)?.body).toBe('Pagar el arriendo de diciembre a las 3:00 p. m.');
  });

  it('reconcilia el título en los avisos de tarea', async () => {
    const db = await setup();
    const n = fakeNotifier();
    const now = B('2026-12-04', '10:00');
    await syncReminders(db, n.notifier, now);
    await updateTask(db, 't1', { title: 'Arriendo' });
    expect(await syncReminders(db, n.notifier, now)).toEqual({ added: 4, cancelled: 4 });
    expect(n.scheduled.slice(-4).every(({ title }) => title === 'Arriendo')).toBe(true);
  });
});
