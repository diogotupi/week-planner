import type { Streak, StreakCheckInResult, StreakStatus } from '../types';

function fallbackDateKey(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function normalizeStreak(raw: unknown): Streak | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<Streak>;
  if (typeof s.id !== 'string' || typeof s.title !== 'string') return null;
  const targetDays = typeof s.targetDays === 'number' ? Math.max(1, Math.floor(s.targetDays)) : 0;
  if (targetDays < 1) return null;
  const status: StreakStatus = s.status === 'completed' ? 'completed' : 'active';
  const lastCheckInResult: StreakCheckInResult | null =
    s.lastCheckInResult === 'success' || s.lastCheckInResult === 'fail'
      ? s.lastCheckInResult
      : null;
  return {
    id: s.id,
    title: s.title.trim() || 'Objetivo',
    targetDays,
    completedDays:
      typeof s.completedDays === 'number' ? Math.max(0, Math.floor(s.completedDays)) : 0,
    status,
    lastCheckInDate: typeof s.lastCheckInDate === 'string' ? s.lastCheckInDate : null,
    lastCheckInResult,
    lastCheckInAt: typeof s.lastCheckInAt === 'number' ? s.lastCheckInAt : undefined,
    successDates: Array.isArray(s.successDates)
      ? s.successDates.filter((date): date is string => typeof date === 'string')
      : undefined,
    createdDateKey: typeof s.createdDateKey === 'string' ? s.createdDateKey : fallbackDateKey(),
    completedDateKey: typeof s.completedDateKey === 'string' ? s.completedDateKey : undefined,
    deleted: s.deleted === true,
    deletedAt: typeof s.deletedAt === 'number' ? s.deletedAt : undefined,
  };
}

export function normalizeStreaks(raw: unknown): Streak[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(normalizeStreak).filter((s): s is Streak => s !== null);
}

export function visibleStreaks(streaks: Streak[]): Streak[] {
  return streaks.filter((streak) => !streak.deleted);
}

export function markStreakDeleted(streaks: Streak[], id: string, deletedAt = Date.now()): Streak[] {
  return streaks.map((streak) =>
    streak.id === id ? { ...streak, deleted: true, deletedAt } : streak,
  );
}

function pickStreak(a: Streak, b: Streak): Streak {
  if (a.deleted || b.deleted) {
    if (a.deleted && b.deleted) {
      return (a.deletedAt ?? 0) >= (b.deletedAt ?? 0) ? a : b;
    }
    return a.deleted ? a : b;
  }
  if (a.status === 'completed' && b.status !== 'completed') return a;
  if (b.status === 'completed' && a.status !== 'completed') return b;
  if (a.status === b.status && a.completedDays !== b.completedDays) {
    return a.completedDays > b.completedDays ? a : b;
  }
  if (a.lastCheckInDate && (!b.lastCheckInDate || a.lastCheckInDate > b.lastCheckInDate)) {
    return a;
  }
  if (b.lastCheckInDate && (!a.lastCheckInDate || b.lastCheckInDate > a.lastCheckInDate)) {
    return b;
  }
  return a;
}

export function mergeStreaks(local: Streak[], remote: Streak[]): Streak[] {
  const byId = new Map<string, Streak>();
  for (const streak of remote) byId.set(streak.id, streak);
  for (const streak of local) {
    const existing = byId.get(streak.id);
    byId.set(streak.id, existing ? pickStreak(streak, existing) : streak);
  }
  return Array.from(byId.values()).sort((a, b) =>
    a.createdDateKey === b.createdDateKey
      ? a.title.localeCompare(b.title, 'pt-BR')
      : a.createdDateKey.localeCompare(b.createdDateKey),
  );
}
