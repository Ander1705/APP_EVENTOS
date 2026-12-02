import { ValidationError } from './validation';

export type AttachmentKind = 'link' | 'foto' | 'direccion';
export type Attachment = {
  id: string;
  taskId: string;
  kind: AttachmentKind;
  value: string;
  createdAt: number;
};

/**
 * Acepta "pagina.com/algo" o "https://pagina.com/algo" y devuelve el link con https.
 * Solo http y https: así un archivo importado no puede abrir esquemas peligrosos (javascript:, intent:).
 */
export function normalizeLink(text: string): string {
  const value = text.trim();
  if (!value) throw new ValidationError('Pega o escribe el link.');
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
  if (/\s/.test(withScheme) || !/^https?:\/\/[^/?#\s]+\.[^/?#\s]{2,}/i.test(withScheme))
    throw new ValidationError(
      'Ese link no es válido. Escríbelo como pagina.com o https://pagina.com.',
    );
  return withScheme;
}

export function cleanAddress(text: string): string {
  const value = text.trim().replace(/\s+/g, ' ');
  if (!value) throw new ValidationError('Escribe la dirección.');
  return value;
}

/** URL universal de Google Maps: en Android abre la app de Maps si está instalada. */
export function mapsUrl(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

/** "https://www.pagina.com/a" → "pagina.com/a" para mostrarlo corto. */
export function linkLabel(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
}
