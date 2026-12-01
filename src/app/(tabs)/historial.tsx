import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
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
import { space } from '../../ui/theme/tokens';

type Status = 'hecha' | 'cancelada';
export default function HistoryScreen() {
  const db = useSQLiteContext();
  const [status, setStatus] = useState<Status>('hecha');
  const [tasks, setTasks] = useState<Task[]>([]);
  const categories = useTasksStore((state) => state.categories);
  const restore = useTasksStore((state) => state.restore);
  const showNotice = useTasksStore((state) => state.showNotice);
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
  return (
    <Screen scroll>
      <FaroText variant="largeTitle" accessibilityRole="header">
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
                <Button
                  variant="ghost"
                  label="Restaurar"
                  style={styles.restore}
                  onPress={() =>
                    void restore(db, task.id).then(() => {
                      showNotice('Tarea restaurada');
                      refresh();
                    })
                  }
                />
              </View>
            ))}
          </View>
        ))
      )}
    </Screen>
  );
}
const styles = StyleSheet.create({
  selector: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  group: { gap: space.xs },
  // Restaurar va debajo de la ficha: a la derecha apretaba el título con letra grande.
  row: { gap: space.xxs },
  ticket: { minWidth: 0 },
  restore: { alignSelf: 'flex-end' },
});
