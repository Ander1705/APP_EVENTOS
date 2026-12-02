import { useCallback, useState } from 'react';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { StyleSheet, View, Pressable } from 'react-native';
import { useSettingsStore } from '../features/settings/store';
import { useTheme } from '../ui/theme/ThemeProvider';
import Constants from 'expo-constants';
import { rhythm, space } from '../ui/theme/tokens';
import { Screen } from '../ui/components/Screen';
import { FaroText } from '../ui/components/FaroText';
import { IconButton } from '../ui/components/IconButton';
import { GlassPanel } from '../ui/components/GlassPanel';
import { SwitchRow } from '../ui/components/SwitchRow';
import { Chip } from '../ui/components/Chip';
import { Icon } from '../ui/components/Icon';
import { BottomSheet } from '../ui/components/BottomSheet';
import { DateTimeDialog } from '../ui/components/DateTimeDialog';
import { formatOffset } from '../domain/scheduling/describe';
import { formatTime12, localDateToDate, dateToLocalTime } from '../domain/day';
import type { LocalTime } from '../domain/types';
import { Snackbar } from '../ui/components/Snackbar';
import { listTemplates } from '../data/templates';
import { CalendarSettings } from '../features/calendar/CalendarSettings';
import { calendarSupported } from '../services/calendar';
import { showQuickAdd } from '../services/notifications';

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const state = useSettingsStore();
  const p = state.preferences;
  const [adding, setAdding] = useState(false);
  const [time, setTime] = useState<((next: LocalTime) => void) | null>(null);
  const [timeValue, setTimeValue] = useState<LocalTime>('09:00');
  const [routines, setRoutines] = useState<number | null>(null);
  useFocusEffect(
    useCallback(() => {
      listTemplates(db)
        .then((items) => setRoutines(items.length))
        .catch(() => setRoutines(null));
    }, [db]),
  );
  const patch = (value: Partial<typeof p>) => void state.updatePreferences(db, value);
  const editTime = (value: LocalTime, save: (next: LocalTime) => void) => {
    setTimeValue(value);
    setTime(() => save);
  };
  const offsets = [0, 5, 10, 15, 30, 60, 120, 1440, 2880];
  const themeOptions = [
    ['system', 'Sistema'],
    ['light', 'Claro'],
    ['dark', 'Oscuro'],
  ] as const;
  const update = (key: Exclude<keyof typeof p, 'quickAdd'>, value: object) =>
    patch({ [key]: { ...p[key], ...value } });
  return (
    <Screen
      scroll
      modalOpen={adding || !!time}
      overlay={
        <>
          {state.preferencesError ? (
            <Snackbar
              message={state.preferencesError}
              onHide={state.clearPreferencesError}
              visibleKey={state.preferencesError.length}
            />
          ) : null}
          <BottomSheet visible={adding} onClose={() => setAdding(false)} title="Agregar aviso">
            <View style={styles.chips}>
              {offsets
                .filter((n) => !p.defaultOffsets.includes(n))
                .map((n) => (
                  <Chip
                    key={n}
                    label={n === 0 ? 'A la hora' : formatOffset(n).replace(/ antes$/, '')}
                    onPress={() => {
                      patch({ defaultOffsets: [...p.defaultOffsets, n] });
                      setAdding(false);
                    }}
                  />
                ))}
            </View>
          </BottomSheet>
          {time ? (
            <DateTimeDialog
              mode="time"
              value={localDateToDate('2000-01-01', timeValue)}
              onPick={(date) => time(dateToLocalTime(date))}
              onClose={() => setTime(null)}
            />
          ) : null}
        </>
      }>
      <View style={styles.header}>
        <IconButton icon="arrow_back" accessibilityLabel="Volver" onPress={() => router.back()} />
        <FaroText variant="title" accessibilityRole="header">
          Ajustes
        </FaroText>
      </View>
      <FaroText variant="callout" tone="secondary">
        Alarmas
      </FaroText>
      <Pressable accessibilityRole="button" onPress={() => router.push('/asegura')}>
        <GlassPanel style={styles.health}>
          <View style={styles.healthText}>
            <FaroText variant="headline">Asegura tus alarmas</FaroText>
            <FaroText variant="footnote" tone="secondary">
              Que tu celular no las detenga
            </FaroText>
          </View>
          <FaroText
            variant="label"
            style={[
              styles.healthStatus,
              { color: state.health?.pending ? colors.danger : colors.success },
            ]}>
            {state.health?.pending ? `${state.health.pending} pendientes` : 'Todo listo'}
          </FaroText>
          <View style={styles.trailing}>
            <Icon name="chevron_right" color={colors.textSecondary} />
          </View>
        </GlassPanel>
      </Pressable>
      <View style={styles.section}>
        <FaroText variant="callout" tone="secondary">
          Tareas
        </FaroText>
        <Pressable accessibilityRole="button" onPress={() => router.push('/rutinas' as Href)}>
          <GlassPanel style={styles.health}>
            <View style={styles.healthText}>
              <FaroText variant="headline">Rutinas</FaroText>
              <FaroText variant="footnote" tone="secondary">
                {routines
                  ? `${routines} ${routines === 1 ? 'rutina' : 'rutinas'}`
                  : 'Crea varias tareas de una vez'}
              </FaroText>
            </View>
            <View style={styles.trailing}>
              <Icon name="chevron_right" color={colors.textSecondary} />
            </View>
          </GlassPanel>
        </Pressable>
      </View>
      <Section title="Avisos">
        <FaroText variant="footnote" tone="secondary">
          Avisos de cada tarea nueva
        </FaroText>
        <View style={styles.chips}>
          {p.defaultOffsets.map((n) => (
            <Chip
              key={n}
              label={n === 0 ? 'A la hora' : formatOffset(n).replace(/ antes$/, '')}
              trailingIcon="close"
              onPress={() => patch({ defaultOffsets: p.defaultOffsets.filter((v) => v !== n) })}
            />
          ))}
          <Chip label="+ Agregar" onPress={() => setAdding(true)} />
        </View>
        <SwitchRow
          title="Repetir si no marco Hecho"
          description={`Cada ${p.insistent.everyMinutes} min, hasta ${p.insistent.times} veces`}
          value={p.insistent.enabled}
          onValueChange={(enabled) => update('insistent', { enabled })}
          bare
        />
        {p.insistent.enabled ? (
          <View style={styles.chips}>
            {[5, 10, 15].map((n) => (
              <Chip
                key={n}
                label={`Cada ${n} min`}
                selected={p.insistent.everyMinutes === n}
                onPress={() => update('insistent', { everyMinutes: n })}
              />
            ))}
            {[2, 3, 5].map((n) => (
              <Chip
                key={n}
                label={`${n} veces`}
                selected={p.insistent.times === n}
                onPress={() => update('insistent', { times: n })}
              />
            ))}
          </View>
        ) : null}
      </Section>
      <Section title="Horario silencioso">
        <SwitchRow
          title="De noche no suena nada"
          description="Solo el modo alarma"
          value={p.quietHours.enabled}
          onValueChange={(enabled) => update('quietHours', { enabled })}
          bare
        />
        {p.quietHours.enabled ? (
          <>
            <View style={styles.chips}>
              <Chip
                label={`Desde ${formatTime12(p.quietHours.start)}`}
                onPress={() =>
                  editTime(p.quietHours.start, (start) => update('quietHours', { start }))
                }
              />
              <Chip
                label={`Hasta ${formatTime12(p.quietHours.end)}`}
                onPress={() => editTime(p.quietHours.end, (end) => update('quietHours', { end }))}
              />
            </View>
            <FaroText variant="footnote" tone="secondary">
              Los avisos que caigan en ese horario llegan a las {formatTime12(p.quietHours.end)}
            </FaroText>
          </>
        ) : null}
      </Section>
      <Section title="Resúmenes">
        {(['night', 'morning', 'weekly'] as const).map((key, i) => {
          const labels = [
            ['De la noche', 'Lo que tienes mañana'],
            ['De la mañana', 'Lo que tienes hoy'],
            ['De la semana', 'Domingo, lo que viene'],
          ];
          const summary = p.summaries[key];
          return (
            <View
              key={key}
              style={i > 0 ? [styles.divider, { borderTopColor: colors.glassBorder }] : undefined}>
              <SwitchRow
                title={labels[i]![0]!}
                description={labels[i]![1]!}
                value={summary.enabled}
                onValueChange={(enabled) => update('summaries', { [key]: { ...summary, enabled } })}
                bare
                trailing={
                  <Chip
                    label={formatTime12(summary.time)}
                    onPress={() =>
                      editTime(summary.time, (time) =>
                        update('summaries', { [key]: { ...summary, time } }),
                      )
                    }
                  />
                }
              />
            </View>
          );
        })}
      </Section>
      <Section title="Disciplina">
        <View style={styles.goal}>
          <View style={styles.goalText}>
            <FaroText variant="headline">Meta diaria</FaroText>
            <FaroText variant="footnote" tone="secondary">
              Tareas hechas para cumplir el día
            </FaroText>
          </View>
          <View style={styles.trailing}>
            <IconButton
              icon="remove"
              accessibilityLabel="Bajar meta"
              disabled={p.discipline.goal <= 1}
              onPress={() => update('discipline', { goal: Math.max(1, p.discipline.goal - 1) })}
            />
          </View>
          <FaroText variant="mono" style={styles.trailing}>
            {p.discipline.goal}
          </FaroText>
          <View style={styles.trailing}>
            <IconButton
              icon="add"
              accessibilityLabel="Subir meta"
              disabled={p.discipline.goal >= 10}
              onPress={() => update('discipline', { goal: Math.min(10, p.discipline.goal + 1) })}
            />
          </View>
        </View>
        <FaroText variant="footnote" tone="secondary">
          Y al menos el {p.discipline.percent}% de lo que planeaste ese día.
        </FaroText>
      </Section>
      {calendarSupported ? (
        <Section title="Calendario">
          <CalendarSettings />
        </Section>
      ) : null}
      {calendarSupported ? (
        <Section title="Acceso rápido">
          <SwitchRow
            bare
            title="Notificación fija para anotar"
            description="Un botón en tus notificaciones para crear tareas sin buscar Faro."
            value={p.quickAdd}
            onValueChange={(quickAdd) => {
              patch({ quickAdd });
              void showQuickAdd(quickAdd);
            }}
          />
        </Section>
      ) : null}
      <Section title="Apariencia">
        <View style={styles.chips}>
          {themeOptions.map(([mode, label]) => (
            <Chip
              key={mode}
              label={label}
              selected={state.themeMode === mode}
              onPress={() => void state.setThemeMode(db, mode)}
            />
          ))}
        </View>
      </Section>
      <FaroText variant="footnote" tone="tertiary" style={styles.credit}>
        {`Faro ${Constants.expoConfig?.version ?? ''} · Hecho por Anderson Montaña`}
      </FaroText>
    </Screen>
  );
}
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <FaroText variant="callout" tone="secondary">
        {title}
      </FaroText>
      <GlassPanel style={styles.panel}>{children}</GlassPanel>
    </View>
  );
}
const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.lg },
  section: { gap: space.sm, marginTop: space.lg },
  panel: { padding: space.md, gap: space.md },
  divider: { borderTopWidth: 1, paddingTop: space.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  health: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md },
  healthText: { flex: 1, minWidth: 0 },
  healthStatus: { flexShrink: 0 },
  goalText: { flex: 1, minWidth: 0 },
  trailing: { flexShrink: 0 },
  goal: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  credit: { textAlign: 'center', marginTop: rhythm.section },
});
