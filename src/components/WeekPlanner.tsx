import { useCallback, useEffect, useRef, useState } from 'react';
import { isSyncEnabled } from '../lib/api';
import type { DayOfWeek } from '../types';
import { DAYS } from '../types';
import { useTasks } from '../hooks/useTasks';
import { useTaskTimer } from '../hooks/useTaskTimer';
import { useLeroLero } from '../hooks/useLeroLero';
import { PlannerSettingsProvider } from '../context/PlannerSettingsContext';
import { AddTaskModal } from './AddTaskModal';
import { DayColumn, type DragTarget } from './DayColumn';
import { IconCalendar, IconChart, IconLogout, IconPlus, IconRepeat, IconSettings } from './Icons';
import { LeroLeroBar } from './LeroLeroBar';
import { OvertimePrompt } from './OvertimePrompt';
import { RecurringTasksModal } from './RecurringTasksModal';
import { SettingsModal } from './SettingsModal';
import {
  playTaskFinishedSound,
  playTaskNotificationSound,
  unlockTaskSounds,
} from '../lib/taskSounds';
import {
  getDateForDayOfWeek,
  getTodayDayOfWeek,
  getTaskDurationMinutes,
  isDayFrozen,
  isTaskCancelled,
  isTaskDoneForDay,
  isTaskEfficient,
} from '../utils';
const ALL_DAYS: DayOfWeek[] = [0, 1, 2, 3, 4, 5, 6];
const MOBILE_QUERY = '(max-width: 760px)';
const WIDE_QUERY = '(min-width: 1100px)';

function getGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 5) return 'Boa madrugada';
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

function formatLongToday(date = new Date()): string {
  const text = date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

interface WeekPlannerProps {
  username: string;
  displayName: string;
  onLogout: () => void | Promise<void>;
  onOpenAnalytics: () => void;
}

export function WeekPlanner({
  username,
  displayName,
  onLogout,
  onOpenAnalytics,
}: WeekPlannerProps) {
  const {
    addTasks,
    updateTask,
    toggleTask,
    cancelTask,
    completeTaskEfficient,
    completeTaskOvertime,
    resetTaskCompletionForToday,
    removeTask,
    duplicateTask,
    removeTaskGroup,
    setRecurringDays,
    setRecurringWeekly,
    moveTask,
    getTasksForDay,
    tasks,
    leroLero,
    setLeroLero,
    taskTimer,
    setTaskTimer,
    todayKey,
    loading,
    syncing,
    syncError,
    preferences,
    setPreferences,
    weekViewMode,
  } = useTasks(username);

  const [overtimePromptTaskId, setOvertimePromptTaskId] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showRecurring, setShowRecurring] = useState(false);
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [dragTarget, setDragTarget] = useState<DragTarget | null>(null);
  const todayDay = getTodayDayOfWeek();
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(todayDay);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [isWide, setIsWide] = useState(() => window.matchMedia(WIDE_QUERY).matches);
  const [expandedPastDays, setExpandedPastDays] = useState<Set<DayOfWeek>>(() => new Set());
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const todayTasks = getTasksForDay(todayDay);
  const onLeroLeroTaskCompletedRef = useRef<(isLastTask?: boolean) => void>(() => {});

  function willFinishLastTask(taskId: string): boolean {
    return todayTasks.every(
      (task) => task.id === taskId || isTaskDoneForDay(task, new Date(), weekViewMode),
    );
  }

  const handleOvertime = useCallback((taskId: string) => {
    unlockTaskSounds();
    playTaskNotificationSound();
    setOvertimePromptTaskId(taskId);
  }, []);

  const {
    activeTaskId,
    remainingMs,
    startTimer,
    resumeTimer,
    pauseTimer,
    clearTimer,
    adjustTimerRemaining,
    getPausedRemaining,
    isTaskPaused,
    isTaskOvertime,
  } = useTaskTimer({
    timerState: taskTimer,
    setTimerState: setTaskTimer,
    onOvertime: handleOvertime,
  });

  const isTaskBlocking = activeTaskId !== null;

  const leroLeroEnabled = preferences.leroLeroEnabled;

  const leroLeroControls = useLeroLero({
    username,
    todayTasks,
    isTaskBlocking,
    weekViewMode,
    todayKey,
    leroLero,
    setLeroLero,
    enabled: leroLeroEnabled,
  });
  onLeroLeroTaskCompletedRef.current = leroLeroControls.onTaskCompleted;

  useEffect(() => {
    function unlock() {
      unlockTaskSounds();
    }

    document.addEventListener('pointerdown', unlock);
    document.addEventListener('keydown', unlock);
    return () => {
      document.removeEventListener('pointerdown', unlock);
      document.removeEventListener('keydown', unlock);
    };
  }, []);

  function finishTaskAfterOvertime(taskId: string) {
    unlockTaskSounds();
    playTaskFinishedSound();
    clearTimer(taskId);
    completeTaskOvertime(taskId);
    setOvertimePromptTaskId(null);
    onLeroLeroTaskCompletedRef.current(willFinishLastTask(taskId));
  }

  function isTaskOnFrozenDay(taskId: string): boolean {
    const task = tasks.find((item) => item.id === taskId);
    return task ? isDayFrozen(task.day, new Date(), weekViewMode) : false;
  }

  function handleMoveTask(taskId: string, toDay: DayOfWeek, beforeId: string | null) {
    if (isTaskOnFrozenDay(taskId) || isDayFrozen(toDay, new Date(), weekViewMode)) return;
    moveTask(taskId, toDay, beforeId);
  }

  function handleStartTask(taskId: string) {
    if (isTaskOnFrozenDay(taskId)) return;
    unlockTaskSounds();
    const pausedMs = getPausedRemaining(taskId);
    leroLeroControls.onTaskRunning();
    if (pausedMs !== null) {
      resumeTimer(taskId);
      return;
    }

    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;
    const durationMinutes = getTaskDurationMinutes(task);
    if (durationMinutes === null || durationMinutes <= 0) return;
    startTimer(taskId, durationMinutes);
  }

  function handlePauseTask() {
    unlockTaskSounds();
    pauseTimer();
    leroLeroControls.onTaskNotRunning();
  }

  function handleFinishEarly(taskId: string) {
    if (isTaskOnFrozenDay(taskId)) return;
    if (isTaskOvertime(taskId)) {
      finishTaskAfterOvertime(taskId);
      return;
    }
    unlockTaskSounds();
    playTaskFinishedSound();
    clearTimer(taskId);
    completeTaskEfficient(taskId);
    onLeroLeroTaskCompletedRef.current(willFinishLastTask(taskId));
  }

  function handleAdjustTimer(taskId: string, remainingMs: number) {
    if (isTaskOnFrozenDay(taskId)) return;
    const task = tasks.find((item) => item.id === taskId);
    if (!task || getTaskDurationMinutes(task) === null) return;

    const wasEfficient = isTaskEfficient(task, new Date(), weekViewMode);
    if (wasEfficient || isTaskDoneForDay(task, new Date(), weekViewMode)) {
      resetTaskCompletionForToday(taskId);
    }

    adjustTimerRemaining(taskId, remainingMs);

    if (activeTaskId === taskId) {
      leroLeroControls.onTaskRunning();
    } else if (activeTaskId === null) {
      leroLeroControls.onTaskNotRunning();
    }
  }

  const daysGridRef = useRef<HTMLDivElement>(null);
  const hasScrolledToToday = useRef(false);

  function selectDay(day: DayOfWeek) {
    setSelectedDay(day);
    if (window.matchMedia(MOBILE_QUERY).matches) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function handleTouchStart(e: React.TouchEvent) {
    const touch = e.touches[0];
    touchStartRef.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const touch = e.changedTouches[0];
    if (!start || !touch || !window.matchMedia(MOBILE_QUERY).matches) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    setSelectedDay((current) => {
      const next = current + (dx < 0 ? 1 : -1);
      return (next < 0 || next > 6 ? current : next) as DayOfWeek;
    });
  }

  useEffect(() => {
    const query = window.matchMedia(WIDE_QUERY);
    const onChange = () => setIsWide(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  function isCollapsed(day: DayOfWeek): boolean {
    return isWide && isDayFrozen(day, new Date(), weekViewMode) && !expandedPastDays.has(day);
  }

  function togglePastDay(day: DayOfWeek) {
    setExpandedPastDays((prev) => {
      const next = new Set(prev);
      if (next.has(day)) next.delete(day);
      else next.add(day);
      return next;
    });
  }

  const weekColumns = ALL_DAYS.map((day) =>
    isCollapsed(day) ? '58px' : 'minmax(0, 1fr)',
  ).join(' ');

  const quickAddDay: DayOfWeek = isDayFrozen(selectedDay, new Date(), weekViewMode)
    ? todayDay
    : selectedDay;

  useEffect(() => {
    if (loading || hasScrolledToToday.current) return;
    if (window.matchMedia(MOBILE_QUERY).matches) return;

    const wrapper = daysGridRef.current;
    const todayColumn = wrapper?.querySelector<HTMLElement>(
      `[data-day="${getTodayDayOfWeek()}"]`,
    );
    if (!wrapper || !todayColumn) return;

    hasScrolledToToday.current = true;
    // Só rola na horizontal, e só se a semana não couber na tela.
    if (wrapper.scrollWidth > wrapper.clientWidth) {
      wrapper.scrollTo({
        left: todayColumn.offsetLeft - wrapper.offsetLeft - 16,
        behavior: 'smooth',
      });
    }
  }, [loading]);

  // Atalho: "N" foca o campo de nova tarefa de hoje (desktop).
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key.toLowerCase() !== 'n' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (document.querySelector('.modal-overlay')) return;
      if (window.matchMedia(MOBILE_QUERY).matches) {
        e.preventDefault();
        setShowQuickAdd(true);
        return;
      }
      const input = daysGridRef.current?.querySelector<HTMLInputElement>(
        `[data-day="${getTodayDayOfWeek()}"] .quick-add-input`,
      );
      if (!input) return;
      e.preventDefault();
      input.focus();
      input.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  function handleToggle(id: string) {
    if (isTaskOnFrozenDay(id)) return;
    const task = tasks.find((item) => item.id === id);
    const wasDone = task ? isTaskDoneForDay(task, new Date(), weekViewMode) : false;

    if (task && !wasDone && isTaskOvertime(id)) {
      finishTaskAfterOvertime(id);
      return;
    }

    const finishingWithTimeLeft =
      !wasDone &&
      task &&
      getTaskDurationMinutes(task) !== null &&
      (activeTaskId === id ||
        (isTaskPaused(id) && (getPausedRemaining(id) ?? 0) > 0));

    if (finishingWithTimeLeft) {
      handleFinishEarly(id);
      return;
    }

    if (activeTaskId === id) clearTimer(id);

    if (task && !wasDone) {
      unlockTaskSounds();
      playTaskFinishedSound();
    }
    toggleTask(id);
    if (task && !wasDone) {
      onLeroLeroTaskCompletedRef.current(willFinishLastTask(id));
    }
  }

  function handleCancel(id: string) {
    if (isTaskOnFrozenDay(id)) return;
    if (activeTaskId === id || isTaskPaused(id)) clearTimer(id);
    const task = tasks.find((item) => item.id === id);
    const wasCancelled = task ? isTaskCancelled(task, new Date(), weekViewMode) : false;
    const wasDone = task ? isTaskDoneForDay(task, new Date(), weekViewMode) : false;
    cancelTask(id);
    if (task && wasCancelled && activeTaskId === null) {
      leroLeroControls.onTaskNotRunning();
    } else if (task && !wasDone) {
      onLeroLeroTaskCompletedRef.current(willFinishLastTask(id));
    }
  }

  function handleRemove(id: string) {
    if (isTaskOnFrozenDay(id)) return;
    if (activeTaskId === id || isTaskPaused(id)) clearTimer(id);
    removeTask(id);
  }

  const overtimeTask = overtimePromptTaskId
    ? tasks.find((task) => task.id === overtimePromptTaskId)
    : null;

  if (loading) {
    return (
      <div className="app-loading">
        <p>Carregando suas tarefas...</p>
      </div>
    );
  }

  return (
    <PlannerSettingsProvider weekViewMode={weekViewMode}>
    <div className="planner">
      <header className="planner-header">
        <div className="planner-top">
          <div className="planner-heading">
            <p className="planner-eyebrow">{formatLongToday()}</p>
            <h1 className="planner-title">
              {`${getGreeting()}, `}
              <span className="planner-title-name">{displayName}</span>
            </h1>
            {isSyncEnabled() && (
              <p className={`sync-status ${syncError ? 'sync-status-error' : ''}`} aria-live="polite">
                <span className="sync-dot" aria-hidden="true" />
                {syncing && 'Sincronizando...'}
                {!syncing && !syncError && 'Sincronizado'}
                {syncError}
              </p>
            )}
          </div>
          <div className="planner-header-actions">
            <button type="button" className="btn-glass" onClick={() => setShowRecurring(true)}>
              <IconRepeat size={18} /> Repetidas
            </button>
            <button type="button" className="btn-glass" onClick={onOpenAnalytics}>
              <IconChart size={18} /> Análise
            </button>
            <button type="button" className="btn-glass" onClick={() => setShowSettings(true)}>
              <IconSettings size={18} /> Ajustes
            </button>
            <button
              type="button"
              className="btn-glass btn-glass-icon"
              onClick={() => void onLogout()}
              aria-label="Sair"
              title="Sair"
            >
              <IconLogout size={18} />
            </button>
          </div>
        </div>
        {leroLeroEnabled && leroLeroControls.isVisible && (
          <LeroLeroBar
            elapsedMs={leroLeroControls.elapsedMs}
            isCounting={leroLeroControls.isCounting}
            isPausedBySchedule={leroLeroControls.isPausedBySchedule}
            isManuallyPaused={leroLeroControls.isManuallyPaused}
            isFinished={leroLeroControls.isFinished}
            canTogglePause={leroLeroControls.canTogglePause}
            pauseReason={leroLeroControls.pauseReason}
            onPause={leroLeroControls.pause}
            onResume={leroLeroControls.resume}
            onReset={leroLeroControls.reset}
          />
        )}
      </header>

      <nav className="week-strip" aria-label="Dias da semana">
        {ALL_DAYS.map((day) => {
          const dayTasks = getTasksForDay(day);
          const doneCount = dayTasks.filter((task) =>
            isTaskDoneForDay(task, new Date(), weekViewMode),
          ).length;
          const dateKey = getDateForDayOfWeek(day, new Date(), weekViewMode);
          const allDone = dayTasks.length > 0 && doneCount === dayTasks.length;
          return (
            <button
              key={day}
              type="button"
              className={`week-chip ${selectedDay === day ? 'selected' : ''} ${day === todayDay ? 'is-today' : ''} ${isDayFrozen(day, new Date(), weekViewMode) ? 'is-past' : ''}`}
              onClick={() => selectDay(day)}
              aria-pressed={selectedDay === day}
              aria-label={`${DAYS[day]}, ${dayTasks.length} tarefas`}
            >
              <span className="week-chip-name">{DAYS[day].slice(0, 3)}</span>
              <span className="week-chip-date">{Number(dateKey.slice(8))}</span>
              <span
                className={`week-chip-dot ${dayTasks.length === 0 ? 'empty' : ''} ${allDone ? 'done' : ''}`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </nav>

      <div
        className="days-grid-wrapper"
        ref={daysGridRef}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="days-grid"
          style={{ '--week-cols': weekColumns } as React.CSSProperties}
        >
          {ALL_DAYS.map((day) => (
            <DayColumn
              key={day}
              day={day}
              selected={selectedDay === day}
              collapsed={isCollapsed(day)}
              onToggleCollapse={
                isDayFrozen(day, new Date(), weekViewMode) ? () => togglePastDay(day) : undefined
              }
              tasks={getTasksForDay(day)}
              allTasks={tasks}
              activeTaskId={activeTaskId}
              remainingMs={remainingMs}
              getPausedRemaining={getPausedRemaining}
              isTaskPaused={isTaskPaused}
              isTaskOvertime={isTaskOvertime}
              draggingTaskId={draggingTaskId}
              dragTarget={dragTarget}
              onAdd={addTasks}
              onUpdate={updateTask}
              onToggle={handleToggle}
              onCancel={handleCancel}
              onRemove={handleRemove}
              onDuplicate={duplicateTask}
              onMoveTask={handleMoveTask}
              onDragStart={setDraggingTaskId}
              onDragEnd={() => {
                setDraggingTaskId(null);
                setDragTarget(null);
              }}
              onDragTargetChange={setDragTarget}
              onStartTask={handleStartTask}
              onPauseTask={handlePauseTask}
              onFinishEarly={handleFinishEarly}
              onAdjustTimer={handleAdjustTimer}
            />
          ))}
        </div>
      </div>

      {overtimeTask && (
        <OvertimePrompt
          taskName={overtimeTask.text}
          onFinished={() => finishTaskAfterOvertime(overtimeTask.id)}
          onNeedMoreTime={() => setOvertimePromptTaskId(null)}
        />
      )}

      {username === 'camila' && (
        <footer className="planner-footer">te amo, meu suflezinho de amora ❤️</footer>
      )}

      <nav className="tab-bar" aria-label="Navegação">
        <button
          type="button"
          className={`tab-bar-item ${selectedDay === todayDay ? 'active' : ''}`}
          onClick={() => selectDay(todayDay)}
        >
          <IconCalendar />
          <span>Hoje</span>
        </button>
        <button type="button" className="tab-bar-item" onClick={() => setShowRecurring(true)}>
          <IconRepeat />
          <span>Repetidas</span>
        </button>
        <button
          type="button"
          className="tab-bar-fab"
          onClick={() => setShowQuickAdd(true)}
          aria-label={`Adicionar tarefa em ${DAYS[quickAddDay]}`}
        >
          <IconPlus size={26} />
        </button>
        <button type="button" className="tab-bar-item" onClick={onOpenAnalytics}>
          <IconChart />
          <span>Análise</span>
        </button>
        <button type="button" className="tab-bar-item" onClick={() => setShowSettings(true)}>
          <IconSettings />
          <span>Ajustes</span>
        </button>
      </nav>

      {showQuickAdd && (
        <AddTaskModal
          initialDay={quickAddDay}
          onClose={() => setShowQuickAdd(false)}
          onAdd={addTasks}
        />
      )}

      {showSettings && (
        <SettingsModal
          onLogout={() => void onLogout()}
          preferences={preferences}
          onChange={setPreferences}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showRecurring && (
        <RecurringTasksModal
          tasks={tasks}
          onSetDays={setRecurringDays}
          onSetWeekly={setRecurringWeekly}
          onRemoveDay={(taskId) => {
            if (activeTaskId === taskId || isTaskPaused(taskId)) clearTimer(taskId);
            removeTask(taskId);
          }}
          onRemoveAll={removeTaskGroup}
          onClose={() => setShowRecurring(false)}
        />
      )}
    </div>
    </PlannerSettingsProvider>
  );
}
