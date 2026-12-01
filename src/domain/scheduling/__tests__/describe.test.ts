import { describe, expect, it } from '@jest/globals';
import {
  dayPhrase,
  describePlanned,
  notificationContent,
  formatOffset,
  offsetForExactTime,
  summarizeOffsets,
} from '../describe';
import { localToInstant } from '../time';
import type { PlannedNotification } from '../reminders';

const zone = 'America/Bogota';
const B = (date: string, time: string) => localToInstant(date, time, zone);

describe('textos de avisos', () => {
  it('describe fechas relativas', () => {
    expect(dayPhrase('2026-11-30', '2026-11-30')).toBe('hoy');
    expect(dayPhrase('2026-12-01', '2026-11-30')).toBe('mañana');
    expect(dayPhrase('2026-12-04', '2026-11-30')).toBe('el vie 4 dic');
  });

  it('formatea anticipaciones', () => {
    expect([0, 30, 60, 90, 1440, 2880, 1500].map(formatOffset)).toEqual([
      'A la hora',
      '30 min antes',
      '1 h antes',
      '1 h 30 min antes',
      '1 día antes',
      '2 días antes',
      '1 día 1 h antes',
    ]);
  });

  it('resume anticipaciones en español', () => {
    expect(summarizeOffsets([])).toBe('Sin avisos');
    expect(summarizeOffsets([0])).toBe('Avisos: a la hora');
    expect(summarizeOffsets([1440, 60, 10])).toBe('Avisos: 1 día, 1 h y 10 min antes');
    expect(summarizeOffsets([60, 10])).toBe('Avisos: 1 h y 10 min antes');
    expect(summarizeOffsets([30])).toBe('Avisos: 30 min antes');
    expect(summarizeOffsets([0, 10])).toBe('Avisos: 10 min antes y a la hora');
  });

  it('calcula minutos entre horas locales', () => {
    const due = { date: '2026-12-01', time: '08:50' };
    expect(offsetForExactTime(due, { date: '2026-12-01', time: '08:20' }, zone)).toBe(30);
    expect(offsetForExactTime(due, { date: '2026-11-30', time: '20:00' }, zone)).toBe(770);
    expect(offsetForExactTime(due, due, zone)).toBe(0);
    expect(offsetForExactTime(due, { date: '2026-12-01', time: '09:00' }, zone)).toBeNull();
  });

  it('describe el día, la hora y el tipo planeados', () => {
    const planned = (
      date: string,
      time: string,
      kind: PlannedNotification['kind'],
      movedByQuietHours = false,
    ): PlannedNotification => ({
      taskId: 't1',
      kind,
      fireAt: B(date, time),
      offsetMinutes: null,
      movedByQuietHours,
    });
    expect(describePlanned(planned('2026-12-01', '08:50', 'alarma'), '2026-11-30', zone)).toEqual({
      day: 'Mañana',
      time: '8:50 a. m.',
      label: 'alarma',
    });
    expect(
      describePlanned(planned('2026-12-01', '06:00', 'aviso', true), '2026-11-30', zone),
    ).toEqual({ day: 'Mañana', time: '6:00 a. m.', label: 'movido por horario silencioso' });
    expect(
      describePlanned(planned('2026-11-30', '21:50', 'insistente'), '2026-11-30', zone),
    ).toEqual({ day: 'Hoy', time: '9:50 p. m.', label: 'repetición' });
    expect(describePlanned(planned('2026-12-04', '15:00', 'aviso'), '2026-11-30', zone)).toEqual({
      day: 'Vie 4 dic',
      time: '3:00 p. m.',
      label: null,
    });
  });

  it('describe notificaciones con hora y de todo el día', () => {
    const task = { title: 'Pagar el arriendo', date: '2026-12-04', time: '15:00', timezone: zone };
    const planned = (
      fireAt: number,
      kind: PlannedNotification['kind'] = 'aviso',
    ): PlannedNotification => ({
      taskId: 't1',
      kind,
      fireAt,
      offsetMinutes: null,
      movedByQuietHours: false,
    });
    const body = (fireAt: number, kind?: PlannedNotification['kind']) =>
      notificationContent(task, planned(fireAt, kind), '09:00');
    expect(body(B('2026-12-04', '14:30'))).toEqual({
      title: task.title,
      body: 'Hoy a las 3:00 p. m. · en 30 min',
    });
    expect(body(B('2026-12-03', '15:00')).body).toBe('Mañana a las 3:00 p. m.');
    expect(body(B('2026-12-02', '15:00')).body).toBe('El vie 4 dic a las 3:00 p. m.');
    expect(body(B('2026-12-04', '13:30')).body).toBe('Hoy a las 3:00 p. m. · en 1 h 30 min');
    expect(body(B('2026-12-04', '15:00'), 'insistente').body).toBe('Es ahora · 3:00 p. m.');
    expect(body(B('2026-12-04', '15:10'), 'insistente').body).toBe(
      'Sigue pendiente · era a las 3:00 p. m.',
    );
    expect(body(B('2026-12-04', '14:52'), 'pospuesto').body).toBe(
      'Hoy a las 3:00 p. m. · en 8 min',
    );
    const allDay = { ...task, time: null };
    const allDayBody = (fireAt: number, kind: PlannedNotification['kind']) =>
      notificationContent(allDay, planned(fireAt, kind), '09:00');
    expect(allDayBody(B('2026-12-03', '09:00'), 'aviso').body).toBe('Mañana, todo el día');
    expect(allDayBody(B('2026-12-04', '09:00'), 'insistente').body).toBe('Hoy, todo el día');
    expect(allDayBody(B('2026-12-04', '09:10'), 'insistente').body).toBe('Sigue pendiente');
  });
});
