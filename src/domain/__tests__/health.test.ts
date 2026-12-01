import { describe, expect, it } from '@jest/globals';
import { alarmHealth } from '../health';
import type { HealthInput } from '../health';

const healthy: HealthInput = {
  notifications: true,
  exactAlarms: true,
  fullScreen: true,
  battery: true,
  alarmVolume: { current: 10, max: 15 },
  isXiaomi: false,
  manual: { autostart: false, lockRecents: false },
};

describe('alarmHealth', () => {
  it('ordena los pendientes de Android y Xiaomi', () => {
    const result = alarmHealth({
      notifications: true,
      exactAlarms: true,
      fullScreen: false,
      battery: false,
      alarmVolume: { current: 3, max: 15 },
      isXiaomi: true,
      manual: { autostart: false, lockRecents: false },
    });
    expect(result.pending).toBe(5);
    expect(result.label).toBe('5 PENDIENTES');
    expect(result.items.map((item) => item.id)).toEqual([
      'notificaciones',
      'exactas',
      'pantalla',
      'bateria',
      'volumen',
      'autostart',
      'recientes',
    ]);
    expect(result.items.map((item) => item.ok)).toEqual([
      true,
      true,
      false,
      false,
      false,
      false,
      false,
    ]);
  });

  it('considera todo listo sin comprobaciones Xiaomi', () => {
    const result = alarmHealth(healthy);
    expect(result).toEqual({
      items: [
        { id: 'notificaciones', ok: true, group: 'android' },
        { id: 'exactas', ok: true, group: 'android' },
        { id: 'pantalla', ok: true, group: 'android' },
        { id: 'bateria', ok: true, group: 'android' },
        { id: 'volumen', ok: true, group: 'android' },
      ],
      pending: 0,
      label: 'TODO LISTO',
    });
  });

  it('marca pendiente cuando el volumen está bajo', () => {
    const result = alarmHealth({ ...healthy, alarmVolume: { current: 7, max: 15 } });
    expect(result.pending).toBe(1);
    expect(result.label).toBe('1 PENDIENTE');
  });
});
