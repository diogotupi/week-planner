import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Task } from '../types';
import { mergePlannerTasks } from './taskMerge';

function task(partial: Partial<Task> & Pick<Task, 'id' | 'text'>): Task {
  return {
    day: 0,
    weekly: false,
    timeMode: 'all-day',
    createdWeek: '2026-W37',
    completedDates: [],
    sortOrder: 0,
    ...partial,
  };
}

describe('mergePlannerTasks', () => {
  it('keeps a task that exists only on this device', () => {
    const local = [task({ id: 'new', text: 'Prospecção', createdWeek: '2026-W37', day: 3 })];
    const remote = [task({ id: 'old', text: 'KTL', createdWeek: '2026-W27' })];

    const merged = mergePlannerTasks(local, remote);
    const ids = merged.map((item) => item.id).sort();

    assert.deepEqual(ids, ['new', 'old']);
  });

  it('uses remote when local is empty', () => {
    const remote = [task({ id: 'cloud', text: 'Academia' })];
    const merged = mergePlannerTasks([], remote);
    assert.equal(merged.length, 1);
    assert.equal(merged[0]?.id, 'cloud');
  });

  it('keeps locally selected schedule times when an older remote record omits them', () => {
    const local = [task({
      id: 'manual-block',
      text: 'Bloco manual',
      timeMode: 'schedule',
      startTime: '10:00',
      endTime: '15:00',
    })];
    const remote = [task({ id: 'manual-block', text: 'Bloco manual' })];

    const [merged] = mergePlannerTasks(local, remote);
    assert.equal(merged?.timeMode, 'schedule');
    assert.equal(merged?.startTime, '10:00');
    assert.equal(merged?.endTime, '15:00');
  });
});
