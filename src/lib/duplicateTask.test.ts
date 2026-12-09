import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Task } from '../types';
import { duplicateTaskInList } from './duplicateTask';

function task(partial: Partial<Task> & Pick<Task, 'id' | 'text'>): Task {
  return {
    day: 3,
    weekly: true,
    timeMode: 'duration',
    duration: '00:45',
    createdWeek: '2026-W36',
    completedDates: ['2026-09-08'],
    cancelledDates: ['2026-09-07'],
    incompleteDates: [],
    efficientDates: ['2026-09-06'],
    overtimeDates: ['2026-09-05'],
    groupId: 'group-1',
    sortOrder: 1,
    ...partial,
  };
}

describe('duplicateTaskInList', () => {
  it('inserts an independent copy right below the original', () => {
    const tasks = [
      task({ id: 'a', text: 'Academia', sortOrder: 0 }),
      task({ id: 'b', text: 'Aulas', sortOrder: 1, groupId: 'group-1' }),
      task({ id: 'c', text: 'Depois', sortOrder: 2 }),
    ];
    const next = duplicateTaskInList(tasks, 'b', '2026-W37', 'b-copy');
    const copy = next.find((item) => item.id === 'b-copy');
    const original = next.find((item) => item.id === 'b');
    const after = next.find((item) => item.id === 'c');

    assert.ok(copy);
    assert.equal(copy.day, 3);
    assert.equal(copy.text, 'Aulas');
    assert.equal(copy.weekly, true);
    assert.equal(copy.duration, '00:45');
    assert.equal(copy.groupId, undefined);
    assert.deepEqual(copy.completedDates, []);
    assert.deepEqual(copy.efficientDates, []);
    assert.equal(copy.createdWeek, '2026-W37');
    assert.equal(copy.sortOrder, 2);
    assert.equal(original?.groupId, 'group-1');
    assert.equal(after?.sortOrder, 3);
    assert.equal(
      next.findIndex((item) => item.id === 'b-copy'),
      next.findIndex((item) => item.id === 'b') + 1,
    );
  });
});
