import { describe, expect, test } from 'vitest';
import { dueState, friendlyDate, timeAgo, daysFromToday, toISODate, parseDate } from '../dates.js';

const TODAY = new Date(2026, 11, 13, 15, 30);

describe('fechas', () => {
  test('parseDate/toISODate son inversos y sin corrimiento de zona horaria', () => {
    expect(toISODate(parseDate('2026-03-01'))).toBe('2026-03-01');
  });

  test('daysFromToday', () => {
    expect(daysFromToday('2026-12-13', TODAY)).toBe(0);
    expect(daysFromToday('2026-12-10', TODAY)).toBe(-3);
    expect(daysFromToday('2027-01-01', TODAY)).toBe(19);
  });

  test('dueState', () => {
    expect(dueState('2026-12-12', false, TODAY)).toBe('overdue');
    expect(dueState('2026-12-13', false, TODAY)).toBe('today');
    expect(dueState('2026-12-15', false, TODAY)).toBe('soon');
    expect(dueState('2026-12-20', false, TODAY)).toBeNull();
    expect(dueState('2026-12-12', true, TODAY)).toBeNull();
    expect(dueState(null, false, TODAY)).toBeNull();
  });

  test('friendlyDate', () => {
    expect(friendlyDate('2026-12-13', TODAY)).toBe('hoy');
    expect(friendlyDate('2026-12-14', TODAY)).toBe('mañana');
    expect(friendlyDate('2026-12-12', TODAY)).toBe('ayer');
    expect(friendlyDate('2026-12-16', TODAY)).toBe('en 3 días');
  });

  test('timeAgo', () => {
    const now = new Date('2026-12-13T12:00:00Z').getTime();
    expect(timeAgo('2026-12-13T11:59:30Z', now)).toBe('recién');
    expect(timeAgo('2026-12-13T11:45:00Z', now)).toBe('hace 15 min');
    expect(timeAgo('2026-12-13T09:00:00Z', now)).toBe('hace 3 h');
    expect(timeAgo('2026-12-12T10:00:00Z', now)).toBe('ayer');
    expect(timeAgo('2026-12-08T10:00:00Z', now)).toBe('hace 5 días');
  });
});
