/** Familias de fabricantes con ajustes propios que pueden detener a Faro (según dontkillmyapp.com). */
export type BrandFamily = 'xiaomi' | 'samsung' | 'huawei' | 'oppo' | 'vivo' | 'otro';
export type Brand = { family: BrandFamily; label: string; guide: string };

export type HealthInput = {
  notifications: boolean;
  exactAlarms: boolean;
  fullScreen: boolean;
  battery: boolean;
  alarmVolume: { current: number; max: number };
  brand: BrandFamily;
  manual: { autostart: boolean; lockRecents: boolean; background: boolean };
};
export type HealthId =
  | 'notificaciones'
  | 'exactas'
  | 'pantalla'
  | 'bateria'
  | 'volumen'
  | 'autostart'
  | 'segundoPlano'
  | 'recientes';
export type HealthItem = { id: HealthId; ok: boolean; group: 'android' | 'marca' };

const BRANDS: { names: string[]; family: BrandFamily; label: string; guide: string }[] = [
  { names: ['xiaomi', 'redmi', 'poco'], family: 'xiaomi', label: 'Xiaomi', guide: 'xiaomi' },
  { names: ['samsung'], family: 'samsung', label: 'Samsung', guide: 'samsung' },
  { names: ['huawei'], family: 'huawei', label: 'Huawei', guide: 'huawei' },
  { names: ['honor'], family: 'huawei', label: 'Honor', guide: 'huawei' },
  { names: ['oneplus'], family: 'oppo', label: 'OnePlus', guide: 'oneplus' },
  { names: ['realme'], family: 'oppo', label: 'Realme', guide: 'realme' },
  { names: ['oppo'], family: 'oppo', label: 'Oppo', guide: 'oppo' },
  { names: ['vivo', 'iqoo'], family: 'vivo', label: 'Vivo', guide: 'vivo' },
  { names: ['motorola'], family: 'otro', label: 'Motorola', guide: 'motorola' },
  { names: ['google'], family: 'otro', label: 'Google', guide: 'google' },
];

/** La marca (Build.BRAND) pesa más que el fabricante: un Redmi lo fabrica Xiaomi, un Realme no lo fabrica Oppo. */
export function brandOf(brand: string, manufacturer: string): Brand {
  const names = [brand.toLowerCase(), manufacturer.toLowerCase()];
  for (const name of names) {
    const found = BRANDS.find((item) => item.names.includes(name));
    if (found) return { family: found.family, label: found.label, guide: found.guide };
  }
  return { family: 'otro', label: 'tu celular', guide: '' };
}

/** Pasos manuales de cada marca: Android no deja que una app compruebe esos ajustes. */
const MANUAL_STEPS: Record<BrandFamily, HealthId[]> = {
  xiaomi: ['autostart', 'recientes'],
  samsung: ['segundoPlano'],
  huawei: ['segundoPlano', 'recientes'],
  oppo: ['autostart', 'segundoPlano', 'recientes'],
  vivo: ['autostart', 'segundoPlano', 'recientes'],
  otro: [],
};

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
  const done: Partial<Record<HealthId, boolean>> = {
    autostart: input.manual.autostart,
    segundoPlano: input.manual.background,
    recientes: input.manual.lockRecents,
  };
  for (const id of MANUAL_STEPS[input.brand])
    items.push({ id, ok: done[id] ?? false, group: 'marca' });
  const pending = items.filter((item) => !item.ok).length;
  return {
    items,
    pending,
    label: pending === 0 ? 'TODO LISTO' : pending === 1 ? '1 PENDIENTE' : `${pending} PENDIENTES`,
  };
}
