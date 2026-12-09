import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { describeQuickTask, parseQuickTask } from './quickTask';

describe('parseQuickTask', () => {
  it('reads a time range as a schedule', () => {
    assert.deepEqual(parseQuickTask('Reunião 14h-15h30'), {
      text: 'Reunião',
      timeMode: 'schedule',
      startTime: '14:00',
      endTime: '15:30',
    });
    assert.equal(parseQuickTask('13:00 – 14:30 · 2 Videos Mafalda')?.text, '2 Videos Mafalda');
    assert.equal(parseQuickTask('Academia 7h às 8h')?.startTime, '07:00');
  });

  it('reads a duration', () => {
    assert.deepEqual(parseQuickTask('Estudar React 1h30'), {
      text: 'Estudar React',
      timeMode: 'duration',
      duration: '1:30',
    });
    assert.equal(parseQuickTask('30min ler IDS')?.duration, '0:30');
    assert.equal(parseQuickTask('1h aula do Esfera')?.duration, '1:00');
  });

  it('keeps a clock time inside the text as an all-day task', () => {
    assert.deepEqual(parseQuickTask('16h30 · Me arrumar pra sair'), {
      text: '16h30 · Me arrumar pra sair',
      timeMode: 'all-day',
    });
    assert.equal(parseQuickTask('3 páginas do IDS')?.timeMode, 'all-day');
    assert.equal(parseQuickTask('Ler 2 a 3 capítulos')?.timeMode, 'all-day');
  });

  it('ignores empty input', () => {
    assert.equal(parseQuickTask('   '), null);
  });

  it('describes the result', () => {
    assert.equal(describeQuickTask(parseQuickTask('x 1h30')!), '⏱ 1h30');
    assert.equal(describeQuickTask(parseQuickTask('x 45min')!), '⏱ 45min');
    assert.equal(describeQuickTask(parseQuickTask('x 2h')!), '⏱ 2h');
  });
});
