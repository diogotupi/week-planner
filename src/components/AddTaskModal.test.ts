import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildTaskInput } from './AddTaskModal';
import { loadLocalPlannerData, persistPlannerDataLocally } from '../lib/taskSync';
import { DEFAULT_USER_PREFERENCES, type Task } from '../types';
import { emptyLeroLero, emptyTaskTimer, getDateKey, getWeekKey } from '../utils';

describe('manual scheduled block creation', () => {
  it('preserves 10:00–15:00 through form input and local-storage reload', async () => {
    const isolatedStorage = new Map<string, string>();
    const originalStorage = globalThis.localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => isolatedStorage.get(key) ?? null,
        setItem: (key: string, value: string) => isolatedStorage.set(key, value),
        removeItem: (key: string) => isolatedStorage.delete(key),
      },
    });
    try {
    const input = buildTaskInput({
      text: 'Bloco fictício',
      days: [2],
      weekly: false,
      timeOption: 'schedule',
      durationHours: '0',
      durationMinutes: '30',
      startTime: '10:00',
      endTime: '15:00',
    });
    assert.ok(input);

    const task: Task = {
      ...input,
      id: 'test-manual-block',
      day: input.days[0],
      createdWeek: getWeekKey(),
      sortOrder: 0,
      completedDates: [],
      cancelledDates: [],
      incompleteDates: [],
      efficientDates: [],
      overtimeDates: [],
    };
    persistPlannerDataLocally('test-only', {
      tasks: [task],
      leroLero: emptyLeroLero(getDateKey()),
      taskTimer: emptyTaskTimer(getDateKey()),
      preferences: { ...DEFAULT_USER_PREFERENCES },
      streaks: [],
    });

    const planner = loadLocalPlannerData('test-only');
    assert.equal(planner.tasks[0]?.timeMode, 'schedule');
    assert.equal(planner.tasks[0]?.startTime, '10:00');
    assert.equal(planner.tasks[0]?.endTime, '15:00');
    assert.equal(`${planner.tasks[0]?.startTime}–${planner.tasks[0]?.endTime}`, '10:00–15:00');
    } finally {
      Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: originalStorage });
    }
  });
});
