import { describe, expect, it } from '@jest/globals';
import { alarmHealth, brandOf } from '../health';
import type { HealthInput } from '../health';

const healthy: HealthInput = {
  notifications: true,
  exactAlarms: true,
  fullScreen: true,
  battery: true,
  alarmVolume: { current: 10, max: 15 },
  brand: 'otro',
  manual: { autostart: false, lockRecents: false, background: false },
};

describe('alarmHealth', () => {
  it('ordena los pendientes de Android y de la marca (Xiaomi)', () => {
    const result = alarmHealth({
      notifications: true,
      exactAlarms: true,
      fullScreen: false,
      battery: false,
      alarmVolume: { current: 3, max: 15 },
      brand: 'xiaomi',
      manual: { autostart: false, lockRecents: false, background: false },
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

  it('considera todo listo en una marca sin pasos propios', () => {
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

  it.each([
    ['samsung', ['segundoPlano']],
    ['huawei', ['segundoPlano', 'recientes']],
    ['oppo', ['autostart', 'segundoPlano', 'recientes']],
    ['vivo', ['autostart', 'segundoPlano', 'recientes']],
  ] as const)('pasos de %s', (brand, steps) => {
    const result = alarmHealth({ ...healthy, brand });
    expect(result.items.filter((item) => item.group === 'marca').map((item) => item.id)).toEqual(
      steps,
    );
    expect(result.pending).toBe(steps.length);
  });

  it('cada paso marcado como hecho deja de contar', () => {
    const result = alarmHealth({
      ...healthy,
      brand: 'oppo',
      manual: { autostart: true, lockRecents: false, background: true },
    });
    expect(result.pending).toBe(1);
    expect(result.items.find((item) => !item.ok)?.id).toBe('recientes');
  });
});

describe('brandOf', () => {
  it.each([
    ['Redmi', 'Xiaomi', 'xiaomi', 'Xiaomi', 'xiaomi'],
    ['POCO', 'Xiaomi', 'xiaomi', 'Xiaomi', 'xiaomi'],
    ['samsung', 'samsung', 'samsung', 'Samsung', 'samsung'],
    ['HONOR', 'HONOR', 'huawei', 'Honor', 'huawei'],
    ['realme', 'realme', 'oppo', 'Realme', 'realme'],
    ['OnePlus', 'OnePlus', 'oppo', 'OnePlus', 'oneplus'],
    ['iQOO', 'vivo', 'vivo', 'Vivo', 'vivo'],
    ['motorola', 'motorola', 'otro', 'Motorola', 'motorola'],
    ['Nokia', 'HMD Global', 'otro', 'tu celular', ''],
  ])('%s (%s) es %s', (brand, manufacturer, family, label, guide) => {
    expect(brandOf(brand, manufacturer)).toEqual({ family, label, guide });
  });
});
