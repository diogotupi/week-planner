# Duplicate task

Date: 2026-09-08

## Goal

Let the user clone a task on the same day, then drag the copy to another day with the existing handle.

## Behavior

- Add a **Duplicar** action on the task card, between edit and remove, using a compact `⧉` icon and `title`/`aria-label` “Duplicar”.
- Show it only when the day is not frozen.
- Clicking it inserts an independent copy **immediately below** the original on the same day.

The copy:

- gets a new `id`
- has **no** `groupId` (not linked to a recurring group)
- keeps text, `timeMode`, duration, start/end time, `weekly`, and `day`
- starts with empty completion / cancel / efficient / overtime dates
- uses `createdWeek` of the current week
- gets `sortOrder` so it sits right after the original; later tasks on that day shift down by one

The existing drag/move flow is unchanged. Moving the copy to another day already clears `groupId`.

## Out of scope

- Alt-drag to copy
- Duplicate from the edit modal
- Asking which day to put the copy on
- Copying timer state or check-in history

## Implementation

- `duplicateTask(id)` in `useTasks`
- Wire `onDuplicate` through `WeekPlanner` → `DayColumn` → `TaskItem`
- Button style matches the existing compact task actions

## Testing

- Duplicating a standalone task creates a second independent card on the same day
- Duplicating a grouped / weekly task does not share `groupId`
- Copy is unchecked even if the original is done
- Frozen days have no duplicate button
