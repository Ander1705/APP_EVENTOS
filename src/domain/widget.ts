import { addDays, formatTime12 } from './day';
import type { LocalDate, Task } from './types';

export type WidgetTask = {
  id: string;
  title: string;
  date: LocalDate;
  time: string | null;
  alarm: boolean;
};

/**
 * Pendientes de hoy y mañana para el widget "Lo que sigue". En cada día van primero las de
 * hora (en orden) y luego las de todo el día, así la primera de hoy es la misma que muestra Hoy.
 * Se manda también mañana para que el widget cambie de día a medianoche sin abrir Faro.
 */
export function widgetTasks(tasks: Task[], today: LocalDate): WidgetTask[] {
  const forDay = (date: LocalDate) => {
    const day = tasks.filter((task) => task.date === date && task.status === 'pendiente');
    const timed = day
      .filter((task) => task.time !== null)
      .sort((a, b) => a.time!.localeCompare(b.time!));
    return [...timed, ...day.filter((task) => task.time === null)];
  };
  return [...forDay(today), ...forDay(addDays(today, 1))].map((task) => ({
    id: task.id,
    title: task.title,
    date: task.date,
    time: task.time ? formatTime12(task.time) : null,
    alarm: task.alarmMode,
  }));
}
