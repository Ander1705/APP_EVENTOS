export type HealthInput = {
  notifications: boolean;
  exactAlarms: boolean;
  fullScreen: boolean;
  battery: boolean;
  alarmVolume: { current: number; max: number };
  isXiaomi: boolean;
  manual: { autostart: boolean; lockRecents: boolean };
};
export type HealthId =
  'notificaciones' | 'exactas' | 'pantalla' | 'bateria' | 'volumen' | 'autostart' | 'recientes';
export type HealthItem = { id: HealthId; ok: boolean; group: 'android' | 'xiaomi' };

export function alarmHealth(input: HealthInput): {
  items: HealthItem[];
  pending: number;
  label: string;
} {
  const items: HealthItem[] = [
    { id: 'notificaciones', ok: input.notifications, group: 'android' },
    { id: 'exactas', ok: input.exactAlarms, group: 'android' },
    { id: 'pantalla', ok: input.fullScreen, group: 'android' },
    { id: 'bateria', ok: input.battery, group: 'android' },
    {
      id: 'volumen',
      ok: input.alarmVolume.max > 0 && input.alarmVolume.current / input.alarmVolume.max >= 0.5,
      group: 'android',
    },
  ];
  if (input.isXiaomi)
    items.push(
      { id: 'autostart', ok: input.manual.autostart, group: 'xiaomi' },
      { id: 'recientes', ok: input.manual.lockRecents, group: 'xiaomi' },
    );
  const pending = items.filter((item) => !item.ok).length;
  return {
    items,
    pending,
    label: pending === 0 ? 'TODO LISTO' : pending === 1 ? '1 PENDIENTE' : `${pending} PENDIENTES`,
  };
}
