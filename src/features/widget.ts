import { Platform } from 'react-native';
import { TaskAlarms } from '../../modules/task-alarms';
import type { Db } from '../data/database';
import { listPendingBetween } from '../data/tasks';
import { addDays, DEFAULT_TIMEZONE, toLocalParts } from '../domain/day';
import { widgetTasks } from '../domain/widget';

/** Manda al widget de inicio las pendientes de hoy y mañana. */
export async function requestWidgetUpdate(db: Db): Promise<void> {
  if (Platform.OS !== 'android') return;
  const today = toLocalParts(Date.now(), DEFAULT_TIMEZONE).date;
  const tasks = await listPendingBetween(db, today, addDays(today, 1));
  TaskAlarms.updateWidget(JSON.stringify(widgetTasks(tasks, today)));
}
