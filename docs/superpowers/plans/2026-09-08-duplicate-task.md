# Duplicate Task Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Duplicar button that clones a task onto the same day so the user can drag the copy to another day.

**Architecture:** Pure `duplicateTaskInList` owns clone rules. `useTasks.duplicateTask` applies it. `WeekPlanner` → `DayColumn` → `TaskItem` pass `onDuplicate`. Frozen days hide the button.

**Tech Stack:** React, TypeScript, existing `tsx --test` runner, CSS in `src/index.css`.

## Global Constraints

- Copy is independent: new `id`, no `groupId`.
- Copy keeps text, `timeMode`, duration, start/end, `weekly`, and `day`.
- Copy starts with empty completion / cancel / efficient / overtime dates.
- `createdWeek` is `getWeekKey()` at click time.
- Insert immediately below the original; later same-day `sortOrder` values increment by one.
- Button is `⧉`, label “Duplicar”, between edit and remove, hidden on frozen days.
- Do not change drag/move behavior.

---

### Task 1: Duplicate list helper

**Files:**
- Create: `src/lib/duplicateTask.ts`
- Test: `src/lib/duplicateTask.test.ts`

**Interfaces:**
- Consumes: `Task` from `src/types.ts`
- Produces: `duplicateTaskInList(tasks: Task[], id: string, createdWeek: string, newId: string): Task[]`

- [ ] **Step 1: Write the failing test**

```ts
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
    assert.equal(next.findIndex((item) => item.id === 'b-copy'), next.findIndex((item) => item.id === 'b') + 1);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx tsx --test src/lib/duplicateTask.test.ts`

Expected: FAIL, module not found

- [ ] **Step 3: Write minimal implementation**

Implement `duplicateTaskInList` in `src/lib/duplicateTask.ts`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx tsx --test src/lib/duplicateTask.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

Skip unless the user asks for a commit.

---

### Task 2: Wire UI

**Files:**
- Modify: `src/hooks/useTasks.ts`
- Modify: `src/components/WeekPlanner.tsx`
- Modify: `src/components/DayColumn.tsx`
- Modify: `src/components/TaskItem.tsx`
- Modify: `src/index.css`

**Interfaces:**
- Consumes: `duplicateTaskInList`
- Produces: `duplicateTask(id: string)` from `useTasks`; `onDuplicate: (id: string) => void` on DayColumn and TaskItem

- [ ] **Step 1: Add `duplicateTask` in `useTasks` and return it**
- [ ] **Step 2: Pass `onDuplicate` WeekPlanner → DayColumn → TaskItem**
- [ ] **Step 3: Add `⧉` button between edit and remove; only when `!frozen`**
- [ ] **Step 4: Style `.task-duplicate` like `.task-edit`**
- [ ] **Step 5: Typecheck**

Run: `npx tsc -b --noEmit`

Expected: exit 0
