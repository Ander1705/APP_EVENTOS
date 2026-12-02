import type { Db } from '../../data/database';
import { calendarSupported, phoneCalendar } from '../../services/calendar';
import { removeAllEvents, syncCalendar } from './sync';

let queue: Promise<unknown> = Promise.resolve();

/** En fila: dos sincronizaciones al tiempo podrían crear el mismo evento dos veces. */
function enqueue<T>(work: () => Promise<T>): Promise<T> {
  const next = queue.then(work);
  queue = next.catch(() => undefined);
  return next;
}

export function requestCalendarSync(db: Db): Promise<void> {
  if (!calendarSupported) return Promise.resolve();
  return enqueue(() => syncCalendar(db, phoneCalendar, Date.now())).then(() => undefined);
}

export function removeCalendarEvents(db: Db): Promise<number> {
  if (!calendarSupported) return Promise.resolve(0);
  return enqueue(() => removeAllEvents(db, phoneCalendar));
}
