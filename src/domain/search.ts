import type { LocalDate, Priority, Task } from './types';

export type SearchStatus = 'pendiente' | 'vencida' | 'hecha' | 'cancelada';

export type SearchFilters = {
  text: string;
  statuses: SearchStatus[];
  categoryIds: string[];
  priorities: Priority[];
};

export function normalizeText(value: string): string {
  // NFD separa tildes y marcas diacríticas para quitarlas sin alterar las letras base.
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function taskSearchStatus(task: Task, today: LocalDate): SearchStatus {
  if (task.status !== 'pendiente') return task.status;
  return task.date < today ? 'vencida' : 'pendiente';
}

export function searchTasks(tasks: Task[], filters: SearchFilters, today: LocalDate): Task[] {
  const query = normalizeText(filters.text);
  return tasks
    .filter((task) => {
      if (
        query !== '' &&
        !normalizeText(task.title).includes(query) &&
        !normalizeText(task.description ?? '').includes(query)
      ) {
        return false;
      }
      if (
        filters.statuses.length > 0 &&
        !filters.statuses.includes(taskSearchStatus(task, today))
      ) {
        return false;
      }
      if (
        filters.categoryIds.length > 0 &&
        (task.categoryId === null || !filters.categoryIds.includes(task.categoryId))
      ) {
        return false;
      }
      if (filters.priorities.length > 0 && !filters.priorities.includes(task.priority)) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      if (a.time === b.time) return 0;
      if (a.time === null) return -1;
      if (b.time === null) return 1;
      return a.time < b.time ? -1 : 1;
    });
}
