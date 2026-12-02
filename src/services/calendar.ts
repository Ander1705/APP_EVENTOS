import { Platform } from 'react-native';
import {
  ExpoCalendar,
  ExpoCalendarEvent,
  getCalendarPermissions,
  getCalendars,
  requestCalendarPermissions,
} from 'expo-calendar';
import type { EventDraft } from '../domain/calendar';
import type { CalendarGateway } from '../features/calendar/sync';

export const calendarSupported = Platform.OS === 'android';

export type PhoneCalendar = { id: string; title: string; account: string; color: string };

export type CalendarAccess = 'granted' | 'denied' | 'blocked';

const toAccess = (response: { granted: boolean; canAskAgain: boolean }): CalendarAccess =>
  response.granted ? 'granted' : response.canAskAgain ? 'denied' : 'blocked';

export async function calendarAccess(): Promise<CalendarAccess> {
  if (!calendarSupported) return 'blocked';
  return toAccess(await getCalendarPermissions());
}

export async function askCalendarAccess(): Promise<CalendarAccess> {
  if (!calendarSupported) return 'blocked';
  return toAccess(await requestCalendarPermissions());
}

/** Calendarios donde se puede escribir; primero los de Google y los principales. */
export async function writableCalendars(): Promise<PhoneCalendar[]> {
  const calendars = await getCalendars();
  return calendars
    .filter((calendar) => calendar.allowsModifications && calendar.isVisible !== false)
    .sort(
      (a, b) =>
        Number(b.source.type === 'com.google') - Number(a.source.type === 'com.google') ||
        Number(b.isPrimary ?? false) - Number(a.isPrimary ?? false),
    )
    .map((calendar) => ({
      id: calendar.id,
      title: calendar.title,
      account: calendar.source.name,
      color: calendar.color ?? '',
    }));
}

const eventFields = (draft: EventDraft) => ({
  title: draft.title,
  notes: draft.notes,
  allDay: draft.allDay,
  startDate: new Date(draft.startDate),
  endDate: new Date(draft.endDate),
  timeZone: draft.timeZone,
  endTimeZone: draft.timeZone,
});

async function findEvent(eventId: string): Promise<ExpoCalendarEvent | null> {
  try {
    return await ExpoCalendarEvent.get(eventId);
  } catch {
    return null;
  }
}

export const phoneCalendar: CalendarGateway = {
  async create(calendarId, draft) {
    const calendar = await ExpoCalendar.get(calendarId);
    return (await calendar.createEvent(eventFields(draft))).id;
  },
  async update(eventId, draft) {
    const event = await findEvent(eventId);
    if (!event) return false;
    await event.update(eventFields(draft));
    return true;
  },
  async remove(eventId) {
    await (await findEvent(eventId))?.delete();
  },
};
