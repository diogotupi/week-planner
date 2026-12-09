import type { DayOfWeek } from '../types';
import type { NewTaskInput } from '../hooks/useTasks';

export interface QuickTaskParse {
  text: string;
  timeMode: NewTaskInput['timeMode'];
  duration?: string;
  startTime?: string;
  endTime?: string;
}

function toTime(hours: string, minutes?: string): string | null {
  const h = Number(hours);
  const m = minutes ? Number(minutes) : 0;
  if (h > 23 || m > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function cleanText(text: string): string {
  return text
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s·•\-–—:,]+|[\s·•\-–—:,]+$/g, '')
    .trim();
}

// "14h-15h30", "14:00 – 15:30", "9h às 10h"
const SCHEDULE_RE =
  /(?:^|\s)(\d{1,2})(?:[:h](\d{2}))?h?\s*(?:-|–|—|às|as|até|a)\s*(\d{1,2})(?:[:h](\d{2}))?h?(?=\s|$|[·•,])/i;

// "1h", "1h30", "2 h", "45min", "45 min" — só valores plausíveis de duração
const DURATION_RE = /(?:^|\s)(?:(\d)\s?h(?:(\d{2}))?(?:min)?|(\d{1,3})\s?min)(?=\s|$|[·•,])/i;

/**
 * Lê horário ou duração digitados junto do texto da tarefa.
 * Sem nada reconhecido, a tarefa vira "dia todo" com o texto intacto.
 */
export function parseQuickTask(raw: string): QuickTaskParse | null {
  const input = raw.trim();
  if (!input) return null;

  const schedule = SCHEDULE_RE.exec(input);
  // exige "h" ou ":" para não confundir "ler 2 a 3 capítulos" com horário
  if (schedule && /[h:]/i.test(schedule[0])) {
    const start = toTime(schedule[1], schedule[2]);
    const end = toTime(schedule[3], schedule[4]);
    const text = cleanText(input.replace(schedule[0], ' '));
    if (start && end && start < end && text) {
      return { text, timeMode: 'schedule', startTime: start, endTime: end };
    }
  }

  const duration = DURATION_RE.exec(input);
  if (duration) {
    const hours = duration[1] ? Number(duration[1]) : 0;
    const minutes = duration[1] ? Number(duration[2] ?? 0) : Number(duration[3]);
    const total = hours * 60 + minutes;
    const text = cleanText(input.replace(duration[0], ' '));
    if (total > 0 && total <= 600 && minutes < (duration[1] ? 60 : 1000) && text) {
      const h = Math.floor(total / 60);
      const m = total % 60;
      return { text, timeMode: 'duration', duration: `${h}:${String(m).padStart(2, '0')}` };
    }
  }

  return { text: input, timeMode: 'all-day' };
}

export function quickTaskToInput(parsed: QuickTaskParse, day: DayOfWeek): NewTaskInput {
  return {
    text: parsed.text,
    days: [day],
    weekly: false,
    timeMode: parsed.timeMode,
    duration: parsed.duration,
    startTime: parsed.startTime,
    endTime: parsed.endTime,
  };
}

export function describeQuickTask(parsed: QuickTaskParse): string {
  if (parsed.timeMode === 'schedule') return `🕐 ${parsed.startTime} – ${parsed.endTime}`;
  if (parsed.timeMode === 'duration' && parsed.duration) {
    const [h, m] = parsed.duration.split(':').map(Number);
    return `⏱ ${h ? `${h}h` : ''}${m ? `${String(m).padStart(h ? 2 : 1, '0')}${h ? '' : 'min'}` : ''}`;
  }
  return '☀️ Dia todo';
}
