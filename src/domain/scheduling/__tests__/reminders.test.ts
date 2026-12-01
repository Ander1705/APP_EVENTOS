import { describe, expect, it } from '@jest/globals';
import { DEFAULT_REMINDER_SETTINGS, computeReminders, isInQuietHours } from '../reminders';
import { localToInstant } from '../time';
import type { PlannedNotification, ReminderSettings, ReminderTask } from '../reminders';

const B = (date: string, time: string) => localToInstant(date, time, 'America/Bogota');
const now = B('2026-11-30', '10:00');
const task = (
  date: string,
  time: string | null,
  offsets: number[],
  alarmMode = false,
  timezone = 'America/Bogota',
  status: ReminderTask['status'] = 'pendiente',
): ReminderTask => ({
  id: 't1',
  date,
  time,
  timezone,
  status,
  alarmMode,
  reminderOffsets: offsets,
});
const settings = (changes: Partial<ReminderSettings> = {}): ReminderSettings => ({
  ...DEFAULT_REMINDER_SETTINGS,
  ...changes,
});
const view = (items: PlannedNotification[]) =>
  items.map(({ fireAt, kind, movedByQuietHours }) => [fireAt, kind, movedByQuietHours]);

describe('computeReminders', () => {
  it('programa avisos e insistentes en orden', () => {
    expect(
      view(computeReminders(task('2026-12-04', '15:00', [1440, 60, 10]), settings(), now)),
    ).toEqual([
      [B('2026-12-03', '15:00'), 'aviso', false],
      [B('2026-12-04', '14:00'), 'aviso', false],
      [B('2026-12-04', '14:50'), 'aviso', false],
      [B('2026-12-04', '15:00'), 'insistente', false],
      [B('2026-12-04', '15:10'), 'insistente', false],
      [B('2026-12-04', '15:20'), 'insistente', false],
    ]);
  });
  it('incluye alarma y avisos por orden de hora', () => {
    expect(
      view(computeReminders(task('2026-12-01', '08:50', [30, 20], true), settings(), now)),
    ).toEqual([
      [B('2026-12-01', '08:20'), 'aviso', false],
      [B('2026-12-01', '08:30'), 'aviso', false],
      [B('2026-12-01', '08:50'), 'alarma', false],
    ]);
  });
  it('mueve avisos que caen en horario silencioso', () => {
    expect(
      view(
        computeReminders(
          task('2026-12-01', '06:30', [1440, 60, 10]),
          settings({ insistent: { ...DEFAULT_REMINDER_SETTINGS.insistent, enabled: false } }),
          now,
        ),
      ),
    ).toEqual([
      [B('2026-12-01', '06:00'), 'aviso', true],
      [B('2026-12-01', '06:20'), 'aviso', false],
    ]);
  });
  it('descarta un aviso movido después de la alarma', () => {
    expect(
      view(computeReminders(task('2026-12-01', '05:00', [10], true), settings(), now)),
    ).toEqual([[B('2026-12-01', '05:00'), 'alarma', false]]);
  });
  it('deduplica avisos que se mueven al mismo final silencioso', () => {
    expect(
      view(
        computeReminders(
          task('2026-12-01', '05:00', [60, 10]),
          settings({ insistent: { ...DEFAULT_REMINDER_SETTINGS.insistent, enabled: false } }),
          now,
        ),
      ),
    ).toEqual([[B('2026-12-01', '06:00'), 'aviso', true]]);
  });
  it('aplica la ventana de programación', () => {
    expect(computeReminders(task('2026-12-20', '10:00', [1440]), settings(), now)).toEqual([]);
    expect(view(computeReminders(task('2026-12-14', '09:00', [1440]), settings(), now))).toEqual([
      [B('2026-12-13', '09:00'), 'aviso', false],
      [B('2026-12-14', '09:00'), 'insistente', false],
      [B('2026-12-14', '09:10'), 'insistente', false],
      [B('2026-12-14', '09:20'), 'insistente', false],
    ]);
  });
  it.each(['hecha', 'cancelada'] as const)('omite tareas %s', (status) => {
    expect(
      computeReminders(
        task('2026-12-04', '15:00', [60], false, 'America/Bogota', status),
        settings(),
        now,
      ),
    ).toEqual([]);
  });
  it('usa la hora configurada para tareas de todo el día', () => {
    expect(
      view(
        computeReminders(
          task('2026-12-02', null, [1440, 60]),
          settings({ insistent: { ...DEFAULT_REMINDER_SETTINGS.insistent, enabled: false } }),
          now,
        ),
      ),
    ).toEqual([
      [B('2026-12-01', '09:00'), 'aviso', false],
      [B('2026-12-02', '08:00'), 'aviso', false],
    ]);
  });
  it('mueve insistentes y deduplica el final silencioso', () => {
    expect(view(computeReminders(task('2026-11-30', '21:50', [10]), settings(), now))).toEqual([
      [B('2026-11-30', '21:40'), 'aviso', false],
      [B('2026-11-30', '21:50'), 'insistente', false],
      [B('2026-12-01', '06:00'), 'insistente', true],
    ]);
  });
  it('respeta quietHours nulo', () => {
    expect(
      view(
        computeReminders(
          task('2026-12-01', '05:00', [60]),
          settings({
            quietHours: null,
            insistent: { ...DEFAULT_REMINDER_SETTINGS.insistent, enabled: false },
          }),
          now,
        ),
      ),
    ).toEqual([[B('2026-12-01', '04:00'), 'aviso', false]]);
  });
  it('calcula el aviso en una zona con cambio horario', () => {
    const changedNow = Date.UTC(2026, 2, 7, 12, 0);
    expect(
      computeReminders(
        task('2026-03-08', '03:30', [60], false, 'America/New_York'),
        settings({
          quietHours: null,
          insistent: { ...DEFAULT_REMINDER_SETTINGS.insistent, enabled: false },
        }),
        changedNow,
      ).map(({ fireAt, kind }) => [fireAt, kind]),
    ).toEqual([[Date.UTC(2026, 2, 8, 6, 30), 'aviso']]);
  });
  it('inicia insistentes a la hora exacta de la tarea', () => {
    expect(view(computeReminders(task('2026-12-04', '15:00', [0]), settings(), now))).toEqual([
      [B('2026-12-04', '15:00'), 'aviso', false],
      [B('2026-12-04', '15:10'), 'insistente', false],
      [B('2026-12-04', '15:20'), 'insistente', false],
      [B('2026-12-04', '15:30'), 'insistente', false],
    ]);
  });
  it('conserva insistentes aunque la hora de aviso ya pasó', () => {
    const same = task('2026-12-04', '15:00', [30, 10]);
    expect(view(computeReminders(same, settings(), B('2026-12-04', '14:55')))).toEqual([
      [B('2026-12-04', '15:00'), 'insistente', false],
      [B('2026-12-04', '15:10'), 'insistente', false],
      [B('2026-12-04', '15:20'), 'insistente', false],
    ]);
    expect(view(computeReminders(same, settings(), B('2026-12-04', '15:05')))).toEqual([
      [B('2026-12-04', '15:10'), 'insistente', false],
      [B('2026-12-04', '15:20'), 'insistente', false],
    ]);
  });
  it('filtra el aviso después de moverlo por horario silencioso', () => {
    expect(
      view(
        computeReminders(task('2026-12-05', '07:00', [480]), settings(), B('2026-12-04', '23:30')),
      ),
    ).toEqual([
      [B('2026-12-05', '06:00'), 'aviso', true],
      [B('2026-12-05', '07:00'), 'insistente', false],
      [B('2026-12-05', '07:10'), 'insistente', false],
      [B('2026-12-05', '07:20'), 'insistente', false],
    ]);
  });
  it('agrega una posposición y oculta avisos anteriores', () => {
    const same = task('2026-12-04', '15:00', [30, 10]);
    expect(
      view(
        computeReminders(
          { ...same, snoozedUntil: B('2026-12-04', '15:12') },
          settings(),
          B('2026-12-04', '15:02'),
        ),
      ),
    ).toEqual([
      [B('2026-12-04', '15:12'), 'pospuesto', false],
      [B('2026-12-04', '15:20'), 'insistente', false],
    ]);
  });
  it('no mueve la posposición por horario silencioso ni revive una vencida', () => {
    const alarm = task('2026-12-04', '22:30', [60], true);
    expect(
      view(
        computeReminders(
          { ...alarm, snoozedUntil: B('2026-12-04', '22:05') },
          settings(),
          B('2026-12-04', '21:55'),
        ),
      ),
    ).toEqual([
      [B('2026-12-04', '22:05'), 'pospuesto', false],
      [B('2026-12-04', '22:30'), 'alarma', false],
    ]);
    expect(
      view(
        computeReminders(
          { ...task('2026-12-04', '15:00', [30, 10]), snoozedUntil: B('2026-12-04', '15:00') },
          settings(),
          B('2026-12-04', '15:02'),
        ),
      ),
    ).toEqual([
      [B('2026-12-04', '15:10'), 'insistente', false],
      [B('2026-12-04', '15:20'), 'insistente', false],
    ]);
  });
});

describe('isInQuietHours', () => {
  it('evalúa horario nocturno y diurno incluyendo inicio y excluyendo fin', () => {
    const night = { start: '22:00', end: '06:00' };
    const afternoon = { start: '13:00', end: '15:00' };
    expect([
      isInQuietHours(1320, night),
      isInQuietHours(360, night),
      isInQuietHours(359, night),
      isInQuietHours(600, night),
      isInQuietHours(780, afternoon),
      isInQuietHours(900, afternoon),
    ]).toEqual([true, false, true, false, true, false]);
  });
});
