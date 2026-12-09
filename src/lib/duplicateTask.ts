import type { Task } from '../types';

export function duplicateTaskInList(
  tasks: Task[],
  id: string,
  createdWeek: string,
  newId: string,
): Task[] {
  const index = tasks.findIndex((task) => task.id === id);
  if (index === -1) return tasks;

  const original = tasks[index];
  if (!original) return tasks;

  const copy: Task = {
    ...original,
    id: newId,
    groupId: undefined,
    createdWeek,
    completedDates: [],
    cancelledDates: [],
    incompleteDates: [],
    efficientDates: [],
    overtimeDates: [],
    sortOrder: original.sortOrder + 1,
  };

  const shifted = tasks.map((task) => {
    if (task.day === original.day && task.sortOrder > original.sortOrder) {
      return { ...task, sortOrder: task.sortOrder + 1 };
    }
    return task;
  });

  return [...shifted.slice(0, index + 1), copy, ...shifted.slice(index + 1)];
}
