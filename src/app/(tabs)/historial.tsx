import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { listFinished } from '../../data/tasks';
import { DEFAULT_TIMEZONE, toLocalParts } from '../../domain/day';
import { groupByDay } from '../../domain/history';
import type { Task } from '../../domain/types';
import { useTasksStore } from '../../features/tasks/store';
import { Button } from '../../ui/components/Button';
import { Chip } from '../../ui/components/Chip';
import { FaroText } from '../../ui/components/FaroText';
import { PlanningTask } from '../../ui/components/PlanningTask';
import { Screen } from '../../ui/components/Screen';
import { Snackbar } from '../../ui/components/Snackbar';
import { rhythm, space } from '../../ui/theme/tokens';

type Status = 'hecha' | 'cancelada';
export default function HistoryScreen() {
  const db = useSQLiteContext();
  const [status, setStatus] = useState<Status>('hecha');
  const [tasks, setTasks] = useState<Task[]>([]);
  const categories = useTasksStore((state) => state.categories);
  const restore = useTasksStore((state) => state.restore);
  const remove = useTasksStore((state) => state.remove);
  const countFinished = useTasksStore((state) => state.countFinished);
  const removeFinished = useTasksStore((state) => state.removeFinished);
  const showNotice = useTasksStore((state) => state.showNotice);
  const errorMessage = useTasksStore((state) => state.errorMessage);
  const clearError = useTasksStore((state) => state.clearError);
  const notice = useTasksStore((state) => state.notice);
  const clearNotice = useTasksStore((state) => state.clearNotice);
  const refresh = useCallback(() => {
    void listFinished(db, status).then(setTasks);
  }, [db, status]);
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );
  const [openedOn] = useState(() => toLocalParts(Date.now(), DEFAULT_TIMEZONE).date);
  const today = useTasksStore((state) => state.today) ?? openedOn;
  const groups = groupByDay(
    tasks,
    (task) => (status === 'hecha' ? task.completedAt : task.cancelledAt),
    today,
    DEFAULT_TIMEZONE,
  );
  const confirmDeleteTask = (task: Task) => {
    Alert.alert(
      `¿Eliminar "${task.title}"?`,
      'Se borra para siempre, con sus pasos y avisos. No se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () =>
            void remove(db, task.id).then(() => {
              showNotice('Tarea eliminada');
              refresh();
            }),
        },
      ],
    );
  };
  const confirmDeleteAll = async () => {
    const targetStatus = status;
    const count = await countFinished(db, targetStatus);
    if (count === 0) return;
    const kind =
      targetStatus === 'cancelada'
        ? count === 1
          ? 'tarea cancelada'
          : 'tareas canceladas'
        : count === 1
          ? 'tarea hecha'
          : 'tareas hechas';
    Alert.alert(
      `¿Eliminar ${count} ${kind}?`,
      'Se borran para siempre, con sus pasos y avisos. No se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () =>
            void removeFinished(db, targetStatus).then((deleted) => {
              if (deleted > 0) {
                showNotice(`${deleted} ${deleted === 1 ? 'tarea eliminada' : 'tareas eliminadas'}`);
              }
              refresh();
            }),
        },
      ],
    );
  };
  return (
    <Screen
      scroll
      overlay={
        errorMessage ? (
          <Snackbar message={errorMessage} onHide={clearError} visibleKey={errorMessage.length} />
        ) : notice ? (
          <Snackbar message={notice.message} onHide={clearNotice} visibleKey={notice.key} />
        ) : null
      }>
      <FaroText variant="largeTitle" accessibilityRole="header" style={styles.title}>
        Historial
      </FaroText>
      <View style={styles.selector}>
        <Chip label="Hechas" selected={status === 'hecha'} onPress={() => setStatus('hecha')} />
        <Chip
          label="Canceladas"
          selected={status === 'cancelada'}
          onPress={() => setStatus('cancelada')}
        />
      </View>
      {tasks.length > 0 ? (
        <Button
          variant="ghost"
          tone="danger"
          label="Eliminar todas"
          accessibilityLabel="Eliminar todas las tareas de esta lista"
          style={styles.clearAll}
          onPress={() => void confirmDeleteAll()}
        />
      ) : null}
      {!groups.length ? (
        <FaroText variant="body" tone="secondary">
          {status === 'hecha'
            ? 'Aquí vas a ver lo que completes.'
            : 'Aquí vas a ver lo que canceles.'}
        </FaroText>
      ) : (
        groups.map((group) => (
          <View key={group.label} style={styles.group}>
            <FaroText variant="callout" tone="secondary">
              {group.label}
            </FaroText>
            {group.tasks.map((task) => (
              <View key={task.id} style={styles.row}>
                <View style={styles.ticket}>
                  <PlanningTask task={task} categories={categories} />
                </View>
                <View style={styles.actions}>
                  <Button
                    variant="ghost"
                    label="Restaurar"
                    onPress={() =>
                      void restore(db, task.id).then(() => {
                        showNotice('Tarea restaurada');
                        refresh();
                      })
                    }
                  />
                  <Button
                    variant="ghost"
                    tone="danger"
                    label="Eliminar"
                    accessibilityLabel="Eliminar tarea"
                    onPress={() => confirmDeleteTask(task)}
                  />
                </View>
              </View>
            ))}
          </View>
        ))
      )}
    </Screen>
  );
}
const styles = StyleSheet.create({
  title: { paddingTop: rhythm.screenTop, marginBottom: rhythm.headerToContent },
  selector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.xs,
    marginBottom: rhythm.section,
  },
  clearAll: { alignSelf: 'flex-end' },
  group: { gap: rhythm.labelToContent, marginBottom: rhythm.section },
  // Restaurar y Eliminar van debajo de la ficha: a la derecha apretaban el título con letra grande.
  row: { gap: space.xxs },
  ticket: { minWidth: 0 },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: space.xs,
  },
});
