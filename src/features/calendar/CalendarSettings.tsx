import { useCallback, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import {
  askCalendarAccess,
  calendarAccess,
  writableCalendars,
  type PhoneCalendar,
} from '../../services/calendar';
import { Button } from '../../ui/components/Button';
import { FaroText } from '../../ui/components/FaroText';
import { Icon } from '../../ui/components/Icon';
import { SwitchRow } from '../../ui/components/SwitchRow';
import { useTheme } from '../../ui/theme/ThemeProvider';
import { dimensions, radius, space, touch } from '../../ui/theme/tokens';
import { useSettingsStore } from '../settings/store';
import { removeCalendarEvents, requestCalendarSync } from './index';

type Problem = 'denied' | 'blocked' | 'empty' | null;

const problemText: Record<Exclude<Problem, null>, string> = {
  denied:
    'Faro necesita permiso para escribir en tu calendario. Vuelve a activarlo y toca Permitir.',
  blocked: 'El permiso de calendario está bloqueado. Actívalo en los ajustes del sistema.',
  empty: 'No encontré calendarios donde escribir. Agrega tu cuenta de Google en el celular.',
};

/** Contenido de la sección "Calendario" de Ajustes (solo Android). */
export function CalendarSettings() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const calendar = useSettingsStore((state) => state.preferences.calendar);
  const updatePreferences = useSettingsStore((state) => state.updatePreferences);
  const [calendars, setCalendars] = useState<PhoneCalendar[]>([]);
  const [problem, setProblem] = useState<Problem>(null);

  useFocusEffect(
    useCallback(() => {
      if (!calendar.enabled) return;
      void (async () => {
        if ((await calendarAccess()) !== 'granted') return setProblem('blocked');
        setCalendars(await writableCalendars());
      })().catch(() => setProblem('empty'));
    }, [calendar.enabled]),
  );

  const choose = async (calendarId: string) => {
    await updatePreferences(db, { calendar: { enabled: true, calendarId } });
    void requestCalendarSync(db).catch(() => undefined);
  };

  const turnOn = async () => {
    const access = await askCalendarAccess();
    if (access !== 'granted') return setProblem(access);
    const list = await writableCalendars();
    setCalendars(list);
    const first = list[0];
    if (!first) return setProblem('empty');
    setProblem(null);
    const kept = list.some((item) => item.id === calendar.calendarId) ? calendar.calendarId : null;
    await choose(kept ?? first.id);
  };

  const turnOff = () =>
    Alert.alert(
      '¿Dejar de copiar tareas?',
      'Faro borra del calendario los eventos que creó. Tus tareas no cambian.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Apagar',
          style: 'destructive',
          onPress: () =>
            void (async () => {
              // Primero se apaga, para que ninguna sincronización en fila cree eventos nuevos.
              await updatePreferences(db, { calendar: { ...calendar, enabled: false } });
              await removeCalendarEvents(db);
            })(),
        },
      ],
    );

  return (
    <>
      <SwitchRow
        bare
        title="Copiar tareas a mi calendario"
        description="Un evento por cada tarea, en el calendario que elijas."
        value={calendar.enabled}
        onValueChange={(value) => (value ? void turnOn() : turnOff())}
      />
      {problem ? (
        <View style={styles.problem}>
          <FaroText variant="footnote" tone="danger">
            {problemText[problem]}
          </FaroText>
          {problem === 'blocked' ? (
            <Button
              variant="secondary"
              label="Abrir ajustes del sistema"
              onPress={() => void Linking.openSettings()}
            />
          ) : null}
        </View>
      ) : null}
      {calendar.enabled && calendars.length > 0 ? (
        <View accessibilityRole="radiogroup" style={styles.list}>
          {calendars.map((item) => {
            const selected = item.id === calendar.calendarId;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`${item.title}, ${item.account}`}
                onPress={() => void choose(item.id)}
                style={[
                  styles.row,
                  {
                    borderColor: selected ? colors.accent : colors.glassBorder,
                    backgroundColor: selected ? colors.dangerFill : 'transparent',
                  },
                ]}>
                <View
                  style={[styles.dot, { backgroundColor: item.color || colors.textTertiary }]}
                />
                <View style={styles.text}>
                  <FaroText variant="body" numberOfLines={2}>
                    {item.title}
                  </FaroText>
                  {item.account !== item.title ? (
                    <FaroText variant="footnote" tone="secondary" numberOfLines={1}>
                      {item.account}
                    </FaroText>
                  ) : null}
                </View>
                {selected ? (
                  <View style={styles.trailing}>
                    <Icon name="check" color={colors.accentText} />
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
      <FaroText variant="footnote" tone="secondary">
        Si tu cuenta de Google está en el celular, las verás en Google Calendar. Si editas un evento
        allá, la tarea no cambia. Al apagarlo, Faro borra los eventos que creó.
      </FaroText>
    </>
  );
}

const styles = StyleSheet.create({
  problem: { gap: space.xs, alignItems: 'flex-start' },
  list: { gap: space.xs },
  row: {
    minHeight: touch.minTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
    borderRadius: radius.md,
    borderWidth: dimensions.border,
  },
  dot: { width: 10, height: 10, borderRadius: radius.pill },
  text: { flex: 1, minWidth: 0 },
  trailing: { flexShrink: 0 },
});
