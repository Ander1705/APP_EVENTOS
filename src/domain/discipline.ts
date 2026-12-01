import { addDays } from './day';
import type { LocalDate, TaskStatus } from './types';

export type DayCounts = { planned: number; done: number };
export type DayDiscipline = 'cumplido' | 'parcial' | 'vacio';

export function countsByDate(
  tasks: { date: LocalDate; status: TaskStatus }[],
): Record<LocalDate, DayCounts> {
  const counts: Record<LocalDate, DayCounts> = {};
  for (const task of tasks) {
    if (task.status === 'cancelada') continue;
    const day = (counts[task.date] ??= { planned: 0, done: 0 });
    day.planned += 1;
    if (task.status === 'hecha') day.done += 1;
  }
  return counts;
}

export function dayDiscipline(
  counts: DayCounts | undefined,
  goal: number,
  percent: number,
): DayDiscipline {
  if (!counts || counts.planned === 0) return 'vacio';
  if (counts.done >= goal && counts.done * 100 >= percent * counts.planned) return 'cumplido';
  return counts.done >= 1 ? 'parcial' : 'vacio';
}

export function streaks(
  byDate: Record<LocalDate, DayDiscipline>,
  today: LocalDate,
): { current: number; best: number } {
  let current = 0;
  let date = byDate[today] === 'cumplido' ? today : addDays(today, -1);
  while (byDate[date] === 'cumplido') {
    current += 1;
    date = addDays(date, -1);
  }

  const dates = Object.keys(byDate).sort();
  let best = 0;
  let run = 0;
  let previous: LocalDate | undefined;
  for (const day of dates) {
    if (byDate[day] !== 'cumplido') {
      run = 0;
    } else {
      run = previous && addDays(previous, 1) === day ? run + 1 : 1;
      best = Math.max(best, run);
    }
    previous = day;
  }
  return { current, best };
}

export function monthCells(year: number, month: number): (LocalDate | null)[] {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const leading = (first.getUTCDay() + 6) % 7;
  const cells: (LocalDate | null)[] = Array(leading).fill(null);
  for (let day = 1; day <= days; day += 1)
    cells.push(
      `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    );
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}
