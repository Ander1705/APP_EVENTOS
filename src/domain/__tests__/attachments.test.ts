import { describe, expect, test } from '@jest/globals';
import { cleanAddress, linkLabel, mapsUrl, normalizeLink } from '../attachments';
import { ValidationError } from '../validation';

describe('adjuntos', () => {
  test('normalizeLink agrega https y respeta el que ya lo trae', () => {
    expect(normalizeLink('  pagina.com/recibo ')).toBe('https://pagina.com/recibo');
    expect(normalizeLink('http://banco.com.co')).toBe('http://banco.com.co');
    expect(normalizeLink('HTTPS://Docs.Google.com/d/1?x=2')).toBe(
      'HTTPS://Docs.Google.com/d/1?x=2',
    );
  });

  test('normalizeLink rechaza vacíos, incompletos y esquemas que no son web', () => {
    for (const bad of [
      '',
      '   ',
      'hola',
      'pagina .com',
      'javascript:alert(1)',
      'intent://x.com#Intent;end',
      'file:///sdcard/a.jpg',
      'https://localhost',
    ])
      expect(() => normalizeLink(bad)).toThrow(ValidationError);
    expect(() => normalizeLink('')).toThrow('Pega o escribe el link.');
  });

  test('cleanAddress recorta y une espacios; vacía es error', () => {
    expect(cleanAddress('  Calle 26  # 68-35 \n Bogotá ')).toBe('Calle 26 # 68-35 Bogotá');
    expect(() => cleanAddress('  ')).toThrow('Escribe la dirección.');
  });

  test('mapsUrl codifica la dirección', () => {
    expect(mapsUrl('Calle 26 # 68-35, Bogotá')).toBe(
      'https://www.google.com/maps/search/?api=1&query=Calle%2026%20%23%2068-35%2C%20Bogot%C3%A1',
    );
  });

  test('linkLabel quita el esquema, www y la barra final', () => {
    expect(linkLabel('https://www.pagina.com/recibo/')).toBe('pagina.com/recibo');
    expect(linkLabel('http://banco.com.co')).toBe('banco.com.co');
  });
});
