import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { listTasksBetween } from '../data/tasks';
import { DEFAULT_TIMEZONE, formatShortDate, formatTime12, toLocalParts } from '../domain/day';
import { normalizeText, searchTasks, type SearchStatus } from '../domain/search';
import type { Priority, Task } from '../domain/types';
import { useTasksStore } from '../features/tasks/store';
import { Button } from '../ui/components/Button';
import { Chip } from '../ui/components/Chip';
import { FaroText } from '../ui/components/FaroText';
import { IconButton } from '../ui/components/IconButton';
import { Screen } from '../ui/components/Screen';
import { TaskTicket } from '../ui/components/TaskTicket';
import { TextField } from '../ui/components/TextField';
import { useTheme } from '../ui/theme/ThemeProvider';
import { category as categoryTokens, rhythm, space } from '../ui/theme/tokens';

const STATUS_OPTIONS: { value: SearchStatus; label: string }[] = [
  { value: 'pendiente', label: 'Pendientes' },
  { value: 'vencida', label: 'Vencidas' },
  { value: 'hecha', label: 'Hechas' },
  { value: 'cancelada', label: 'Canceladas' },
];

const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: 'alta', label: 'Alta' },
  { value: 'media', label: 'Media' },
  { value: 'baja', label: 'Baja' },
];

function toggleItem<T>(items: T[], value: T): T[] {
  return items.includes(value) ? items.filter((item) => item !== value) : [...items, value];
}

export default function SearchScreen() {
  const db = useSQLiteContext();
  const { scheme } = useTheme();
  const categories = useTasksStore((state) => state.categories);
  const [openedOn] = useState(() => toLocalParts(Date.now(), DEFAULT_TIMEZONE).date);
  const today = useTasksStore((state) => state.today) ?? openedOn;

  const [tasks, setTasks] = useState<Task[]>([]);
  const [text, setText] = useState('');
  const [statuses, setStatuses] = useState<SearchStatus[]>([]);
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [priorities, setPriorities] = useState<Priority[]>([]);

  useFocusEffect(
    useCallback(() => {
      // shortcut: con miles de tareas pasar a una consulta con LIKE
      void listTasksBetween(db, '0001-01-01', '9999-12-31').then(setTasks);
    }, [db]),
  );

  const trimmedText = text.trim();
  const hasText = normalizeText(text).length > 0;
  const hasFilters = statuses.length > 0 || categoryIds.length > 0 || priorities.length > 0;

  const results = useMemo(
    () =>
      hasText || hasFilters
        ? searchTasks(tasks, { text, statuses, categoryIds, priorities }, today)
        : [],
    [hasText, hasFilters, tasks, text, statuses, categoryIds, priorities, today],
  );

  const categoryMap = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  );

  return (
    <Screen scroll>
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.backButton}>
            <IconButton
              icon="arrow_back"
              accessibilityLabel="Volver"
              onPress={() => router.back()}
            />
          </View>
          <View style={styles.searchField}>
            <TextField
              label="Buscar tareas"
              placeholder="Buscar tareas"
              hideLabel
              value={text}
              onChangeText={setText}
              autoFocus
              returnKeyType="search"
            />
          </View>
        </View>

        <View style={styles.filters}>
          <FaroText variant="footnote" tone="secondary">
            Estado
          </FaroText>
          <View style={styles.chipRow}>
            {STATUS_OPTIONS.map((option) => (
              <Chip
                key={option.value}
                label={option.label}
                selected={statuses.includes(option.value)}
                onPress={() => setStatuses((current) => toggleItem(current, option.value))}
              />
            ))}
          </View>
          {categories.length > 0 ? (
            <FaroText variant="footnote" tone="secondary" style={styles.groupLabel}>
              Categoría
            </FaroText>
          ) : null}
          {categories.length > 0 ? (
            <View style={styles.chipRow}>
              {categories.map((category) => (
                <Chip
                  key={category.id}
                  label={category.name}
                  dotColor={categoryTokens[scheme][category.colorKey]}
                  selected={categoryIds.includes(category.id)}
                  onPress={() => setCategoryIds((current) => toggleItem(current, category.id))}
                />
              ))}
            </View>
          ) : null}
          <FaroText variant="footnote" tone="secondary" style={styles.groupLabel}>
            Prioridad
          </FaroText>
          <View style={styles.chipRow}>
            {PRIORITY_OPTIONS.map((option) => (
              <Chip
                key={option.value}
                label={option.label}
                selected={priorities.includes(option.value)}
                onPress={() => setPriorities((current) => toggleItem(current, option.value))}
              />
            ))}
          </View>
          {hasText || hasFilters ? (
            <View style={styles.clear}>
              <Button
                variant="ghost"
                label="Limpiar"
                accessibilityLabel="Limpiar búsqueda y filtros"
                onPress={() => {
                  setText('');
                  setStatuses([]);
                  setCategoryIds([]);
                  setPriorities([]);
                }}
              />
            </View>
          ) : null}
        </View>

        {!hasText && !hasFilters ? (
          <View style={styles.empty}>
            <FaroText variant="body" tone="secondary" style={styles.emptyText}>
              Escribe para buscar o elige un filtro.
            </FaroText>
          </View>
        ) : results.length === 0 ? (
          <View style={styles.empty}>
            <FaroText variant="body" tone="secondary" style={styles.emptyText}>
              {hasText
                ? `No encontré tareas con "${trimmedText}". Prueba otra palabra o quita filtros.`
                : 'No hay tareas con esos filtros.'}
            </FaroText>
          </View>
        ) : (
          <View style={styles.results}>
            <FaroText variant="footnote" tone="tertiary">
              {`${results.length} ${results.length === 1 ? 'resultado' : 'resultados'}`}
            </FaroText>
            {results.map((task) => {
              const category = task.categoryId ? categoryMap.get(task.categoryId) : undefined;
              const state =
                task.status === 'pendiente' && task.date < today ? 'vencida' : task.status;
              return (
                <TaskTicket
                  key={task.id}
                  state={state}
                  title={task.title}
                  meta={task.time ? formatTime12(task.time) : 'Todo el día'}
                  time={formatShortDate(task.date)}
                  categoryName={category?.name}
                  categoryKey={category?.colorKey}
                  priority={task.priority !== 'media' ? task.priority : undefined}
                  alarm={task.alarmMode}
                  onPress={() => router.push({ pathname: '/tarea/[id]', params: { id: task.id } })}
                />
              );
            })}
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: rhythm.section, paddingTop: rhythm.screenTop },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  backButton: { flexShrink: 0 },
  searchField: { flex: 1, minWidth: 0 },
  filters: { gap: rhythm.labelToContent },
  groupLabel: { marginTop: space.xs },
  clear: { alignSelf: 'flex-end' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  results: { gap: space.sm },
  empty: { paddingVertical: space.xl, alignItems: 'center' },
  emptyText: { textAlign: 'center' },
});
