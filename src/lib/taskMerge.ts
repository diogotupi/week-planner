import type { Task } from '../types';

export function mergePlannerTasks(local: Task[], remote: Task[]): Task[] {
  const byId = new Map<string, Task>();
  for (const task of remote) byId.set(task.id, task);
  for (const task of local) {
    const synced = byId.get(task.id);
    if (!synced) {
      byId.set(task.id, task);
      continue;
    }

    // Keep the schedule fields together from the authoritative local record when present.
    // Older API/database writes could omit these optional columns and silently turn a block
    // into a duration on reload.
    if (task.timeMode === 'schedule' && task.startTime && task.endTime &&
        (synced.timeMode !== 'schedule' || !synced.startTime || !synced.endTime)) {
      byId.set(task.id, { ...synced, timeMode: 'schedule', startTime: task.startTime, endTime: task.endTime });
    }
  }
  return Array.from(byId.values());
}
