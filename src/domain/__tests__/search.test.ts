import { describe, expect, test } from '@jest/globals';
import { normalizeText, searchTasks, type SearchFilters } from '../search';
import type { Task } from '../types';

function makeTask(id: string, overrides: Partial<Task> & Pick<Task, 'title' | 'date'>): Task {
  return {
    id,
    description: null,
    time: null,
    timezone: 'America/Bogota',
    categoryId: null,
    priority: 'media',
    status: 'pendiente',
    estimatedMinutes: null,
    alarmMode: false,
    completedAt: null,
    cancelledAt: null,
    createdAt: 0,
    updatedAt: 0,
    snoozedUntil: null,
    recurrence: null,
    seriesId: null,
    ...overrides,
  };
}

const emptyFilters: SearchFilters = {
  text: '',
  statuses: [],
  categoryIds: [],
  priorities: [],
};

const today = '2026-12-01';

const sampleTasks: Task[] = [
  makeTask('a', {
    title: 'Pagar recibo de luz',
    date: '2026-12-04',
    time: '15:00',
    status: 'pendiente',
    priority: 'alta',
    categoryId: 'cat_tramites',
  }),
  makeTask('b', {
    title: 'Trámite de pasaporte',
    description: 'llevar recibo',
    date: '2026-11-28',
    time: null,
    status: 'pendiente',
    priority: 'media',
    categoryId: 'cat_tramites',
  }),
  makeTask('c', {
    title: 'Gimnasio',
    date: '2026-11-30',
    time: '07:00',
    status: 'hecha',
    priority: 'baja',
    categoryId: 'cat_personal',
  }),
];

describe('normalizeText', () => {
  test('convierte a minúsculas, quita tildes y recorta espacios', () => {
    expect(normalizeText('  Trámite de PASAPORTE ')).toBe('tramite de pasaporte');
  });
});

describe('searchTasks', () => {
  test('busca por texto en título y descripción sin importar tildes o mayúsculas y ordena por fecha', () => {
    expect(
      searchTasks(sampleTasks, { ...emptyFilters, text: 'RECI' }, today).map((t) => t.id),
    ).toEqual(['b', 'a']);
    expect(
      searchTasks(sampleTasks, { ...emptyFilters, text: 'tramite' }, today).map((t) => t.id),
    ).toEqual(['b']);
  });

  test('filtra por estado diferenciando vencida y pendiente según today', () => {
    expect(
      searchTasks(sampleTasks, { ...emptyFilters, statuses: ['vencida'] }, today).map((t) => t.id),
    ).toEqual(['b']);
    expect(
      searchTasks(sampleTasks, { ...emptyFilters, statuses: ['pendiente'] }, today).map(
        (t) => t.id,
      ),
    ).toEqual(['a']);
    expect(
      searchTasks(sampleTasks, { ...emptyFilters, statuses: ['hecha'] }, today).map((t) => t.id),
    ).toEqual(['c']);
  });

  test('filtra por prioridades y categorías', () => {
    expect(
      searchTasks(sampleTasks, { ...emptyFilters, priorities: ['alta', 'baja'] }, today).map(
        (t) => t.id,
      ),
    ).toEqual(['c', 'a']);
    expect(
      searchTasks(sampleTasks, { ...emptyFilters, categoryIds: ['cat_personal'] }, today).map(
        (t) => t.id,
      ),
    ).toEqual(['c']);
  });

  test('ordena todo el día primero y luego por hora dentro de la misma fecha', () => {
    const sameDay = [
      makeTask('t1', { title: 'Tarde', date: '2026-12-01', time: '14:00' }),
      makeTask('t2', { title: 'Todo el día', date: '2026-12-01', time: null }),
      makeTask('t3', { title: 'Mañana', date: '2026-12-01', time: '08:00' }),
    ];
    expect(searchTasks(sameDay, emptyFilters, today).map((t) => t.id)).toEqual(['t2', 't3', 't1']);
  });
});
