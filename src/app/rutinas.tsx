import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { createTemplate, listTemplates, type Template } from '../data/templates';
import {
  addDays,
  dateToLocalDate,
  DEFAULT_TIMEZONE,
  formatShortDate,
  formatTime12,
  localDateToDate,
  toLocalParts,
} from '../domain/day';
import type { LocalDate } from '../domain/types';
import { useTasksStore } from '../features/tasks/store';
import { BottomSheet } from '../ui/components/BottomSheet';
import { Button } from '../ui/components/Button';
import { Chip } from '../ui/components/Chip';
import { DateTimeDialog } from '../ui/components/DateTimeDialog';
import { FaroText } from '../ui/components/FaroText';
import { GlassPanel } from '../ui/components/GlassPanel';
import { IconButton } from '../ui/components/IconButton';
import { Screen } from '../ui/components/Screen';
import { Snackbar } from '../ui/components/Snackbar';
import { rhythm, space } from '../ui/theme/tokens';

const tasksLabel = (n: number) => `${n} ${n === 1 ? 'tarea' : 'tareas'}`;

function summary(template: Template): string {
  if (template.items.length === 0) return 'Sin tareas todavía';
  const parts = template.items
    .slice(0, 3)
    .map((item) => (item.time ? `${formatTime12(item.time)} ${item.title}` : item.title));
  const rest = template.items.length - 3;
  return [...parts, ...(rest > 0 ? [`${rest} más`] : [])].join(' · ');
}

// Las rutas nuevas aparecen en los tipos generados solo después de que Metro las vea.
const editorHref = (id: string) => ({ pathname: '/rutina/[id]', params: { id } }) as Href;

export default function RoutinesScreen() {
  const db = useSQLiteContext();
  const [openedOn] = useState(() => toLocalParts(Date.now(), DEFAULT_TIMEZONE).date);
  const today = useTasksStore((state) => state.today) ?? openedOn;
  const applyTemplate = useTasksStore((state) => state.applyTemplate);
  const reportError = useTasksStore((state) => state.reportError);
  const errorMessage = useTasksStore((state) => state.errorMessage);
  const clearError = useTasksStore((state) => state.clearError);
  const notice = useTasksStore((state) => state.notice);
  const clearNotice = useTasksStore((state) => state.clearNotice);

  const [templates, setTemplates] = useState<Template[] | null>(null);
  const [using, setUsing] = useState<Template | null>(null);
  const [target, setTarget] = useState<LocalDate>(today);
  const [picking, setPicking] = useState(false);

  useFocusEffect(
    useCallback(() => {
      listTemplates(db).then(setTemplates).catch(reportError);
    }, [db, reportError]),
  );

  const create = async () => {
    try {
      const template = await createTemplate(db, 'Nueva rutina');
      router.push(editorHref(template.id));
    } catch (error) {
      reportError(error);
    }
  };

  const open = (template: Template) => {
    setTarget(today);
    setUsing(template);
  };

  const tomorrow = addDays(today, 1);
  const custom = target !== today && target !== tomorrow;
  const count = using?.items.length ?? 0;

  return (
    <Screen
      scroll
      modalOpen={using !== null}
      overlay={
        <>
          {errorMessage ? (
            <Snackbar message={errorMessage} onHide={clearError} visibleKey={errorMessage.length} />
          ) : notice ? (
            <Snackbar message={notice.message} onHide={clearNotice} visibleKey={notice.key} />
          ) : null}
          <BottomSheet
            visible={using !== null}
            onClose={() => setUsing(null)}
            title={using ? `Usar “${using.name}”` : ''}>
            <FaroText variant="body" tone="secondary">
              {count > 0
                ? `Crea ${tasksLabel(count)} con sus horas y avisos.`
                : 'Esta rutina no tiene tareas. Agrégalas en Editar.'}
            </FaroText>
            <View style={styles.row}>
              <Chip label="Hoy" selected={target === today} onPress={() => setTarget(today)} />
              <Chip
                label="Mañana"
                selected={target === tomorrow}
                onPress={() => setTarget(tomorrow)}
              />
              <Chip
                label={custom ? formatShortDate(target) : 'Elegir fecha'}
                selected={custom}
                onPress={() => setPicking(true)}
              />
            </View>
            <View style={[styles.row, styles.sheetActions]}>
              <Button variant="ghost" label="Cancelar" onPress={() => setUsing(null)} />
              <Button
                label={`Crear ${tasksLabel(count)}`}
                disabled={count === 0}
                onPress={() => {
                  if (!using) return;
                  void applyTemplate(db, using.id, target);
                  setUsing(null);
                }}
              />
            </View>
          </BottomSheet>
          {picking ? (
            <DateTimeDialog
              mode="date"
              value={localDateToDate(target, null)}
              minimumDate={localDateToDate(today, null)}
              onPick={(date) => setTarget(dateToLocalDate(date))}
              onClose={() => setPicking(false)}
            />
          ) : null}
        </>
      }>
      <View style={styles.header}>
        <IconButton icon="arrow_back" accessibilityLabel="Volver" onPress={() => router.back()} />
        <FaroText variant="title" accessibilityRole="header">
          Rutinas
        </FaroText>
      </View>

      {templates === null ? null : templates.length === 0 ? (
        <View style={styles.empty}>
          <FaroText variant="body" tone="secondary" style={styles.emptyText}>
            Crea una rutina para anotar varias tareas de una vez, como tu mañana o el cierre de mes.
          </FaroText>
          <Button label="Crear rutina" icon="add" onPress={() => void create()} />
        </View>
      ) : (
        <View style={styles.list}>
          {templates.map((template) => (
            <GlassPanel key={template.id} style={styles.card}>
              <FaroText variant="headline">{template.name}</FaroText>
              <FaroText variant="footnote" tone="secondary">
                {summary(template)}
              </FaroText>
              <View style={styles.row}>
                <Button
                  variant="secondary"
                  label="Usar rutina"
                  accessibilityLabel={`Usar ${template.name}`}
                  onPress={() => open(template)}
                />
                <Button
                  variant="ghost"
                  label="Editar"
                  accessibilityLabel={`Editar ${template.name}`}
                  onPress={() => router.push(editorHref(template.id))}
                />
              </View>
            </GlassPanel>
          ))}
          <View style={styles.row}>
            <Chip label="+ Nueva rutina" onPress={() => void create()} />
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingTop: rhythm.screenTop,
    marginBottom: rhythm.headerToContent,
  },
  list: { gap: space.sm },
  card: { padding: space.md, gap: space.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, alignItems: 'center' },
  sheetActions: { justifyContent: 'flex-end' },
  empty: { paddingVertical: space.xl, alignItems: 'center', gap: space.md },
  emptyText: { textAlign: 'center' },
});
