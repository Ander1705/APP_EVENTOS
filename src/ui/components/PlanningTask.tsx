import { router } from 'expo-router';
import type { Category, Task } from '../../domain/types';
import { formatTime12 } from '../../domain/day';
import { TaskTicket } from './TaskTicket';

export function PlanningTask({
  task,
  categories,
  onPress,
}: {
  task: Task;
  categories: Category[];
  onPress?: () => void;
}) {
  const category = categories.find((item) => item.id === task.categoryId);
  return (
    <TaskTicket
      title={task.title}
      meta={task.time ? formatTime12(task.time) : 'Todo el día'}
      time={undefined}
      state={task.status}
      categoryKey={category?.colorKey}
      categoryName={category?.name}
      priority={task.priority}
      alarm={task.alarmMode}
      onPress={() => {
        onPress?.();
        router.push({ pathname: '/tarea/[id]', params: { id: task.id } });
      }}
    />
  );
}
