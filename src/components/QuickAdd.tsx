import { useState } from 'react';
import type { DayOfWeek } from '../types';
import type { NewTaskInput } from '../hooks/useTasks';
import { describeQuickTask, parseQuickTask, quickTaskToInput } from '../lib/quickTask';

interface QuickAddProps {
  day: DayOfWeek;
  onAdd: (task: NewTaskInput) => void;
  onMoreOptions: () => void;
}

export function QuickAdd({ day, onAdd, onMoreOptions }: QuickAddProps) {
  const [value, setValue] = useState('');
  const parsed = parseQuickTask(value);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!parsed) return;
    onAdd(quickTaskToInput(parsed, day));
    setValue('');
  }

  return (
    <form className={`quick-add ${value ? 'has-value' : ''}`} onSubmit={handleSubmit}>
      <div className="quick-add-row">
        <span className="quick-add-plus" aria-hidden="true">+</span>
        <input
          className="quick-add-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setValue('');
              e.currentTarget.blur();
            }
          }}
          placeholder="Nova tarefa"
          aria-label="Nova tarefa — digite e aperte Enter"
          enterKeyHint="done"
        />
        <button
          type="button"
          className="quick-add-more"
          onClick={onMoreOptions}
          title="Mais opções (vários dias, repetir toda semana)"
          aria-label="Mais opções"
        >
          ⋯
        </button>
      </div>
      {parsed ? (
        <p className="quick-add-hint">
          <span>{describeQuickTask(parsed)}</span>
          <kbd>Enter</kbd>
        </p>
      ) : (
        <p className="quick-add-hint quick-add-tip">ex: Estudar 1h30 · Reunião 14h-15h</p>
      )}
    </form>
  );
}
