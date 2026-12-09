import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Streak } from '../types';
import { markStreakDeleted, mergeStreaks, visibleStreaks } from './streaks';

function streak(partial: Partial<Streak> & Pick<Streak, 'id' | 'title'>): Streak {
  return {
    targetDays: 100,
    completedDays: 0,
    status: 'active',
    lastCheckInDate: null,
    lastCheckInResult: null,
    createdDateKey: '2026-07-01',
    ...partial,
  };
}

describe('mergeStreaks', () => {
  it('does not resurrect a streak that was deleted locally', () => {
    const live = streak({ id: 'wm', title: '100 dias sem wm', completedDays: 12 });
    const local = markStreakDeleted([live], 'wm', 1_700_000_000_000);
    const merged = mergeStreaks(local, [live]);

    assert.equal(visibleStreaks(merged).length, 0);
    assert.equal(merged.some((item) => item.id === 'wm' && item.deleted), true);
  });

  it('keeps remote streaks when local is empty (fresh device)', () => {
    const remote = [streak({ id: 'wm', title: '100 dias sem wm' })];
    const merged = mergeStreaks([], remote);
    assert.equal(visibleStreaks(merged).length, 1);
    assert.equal(merged[0]?.id, 'wm');
  });

  it('keeps a streak created only on this device', () => {
    const local = [streak({ id: 'new', title: '30 dias sem doce' })];
    const merged = mergeStreaks(local, []);
    assert.equal(visibleStreaks(merged).length, 1);
    assert.equal(merged[0]?.id, 'new');
  });
});
