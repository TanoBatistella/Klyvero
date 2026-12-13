import { describe, expect, test } from 'vitest';
import { parseDateToken, parseQuickAdd, findMember } from '../quickAdd.js';

const TODAY = new Date(2026, 11, 13);
const members = [
  { id: 2, name: 'Camila Fernández', username: 'camila' },
  { id: 3, name: 'Sofía Gómez', username: 'sofia' },
  { id: 5, name: 'Valentina López', username: 'valentina' },
];

describe('parseDateToken', () => {
  test('palabras relativas', () => {
    expect(parseDateToken('hoy', TODAY)).toBe('2026-12-13');
    expect(parseDateToken('mañana', TODAY)).toBe('2026-12-14');
    expect(parseDateToken('manana', TODAY)).toBe('2026-12-14');
    expect(parseDateToken('pasado', TODAY)).toBe('2026-12-15');
    expect(parseDateToken('semana', TODAY)).toBe('2026-12-20');
  });

  test('días de la semana: siempre el próximo', () => {
    expect(parseDateToken('lunes', TODAY)).toBe('2026-12-14');
    expect(parseDateToken('viernes', TODAY)).toBe('2026-12-18');
    expect(parseDateToken('sabado', TODAY)).toBe('2026-12-19');
    expect(parseDateToken('domingo', TODAY)).toBe('2026-12-20');
    expect(parseDateToken('miércoles', TODAY)).toBe('2026-12-16');
  });

  test('día del mes y día-mes (pasa al próximo mes/año si ya pasó)', () => {
    expect(parseDateToken('20', TODAY)).toBe('2026-12-20');
    expect(parseDateToken('5', TODAY)).toBe('2027-01-05');
    expect(parseDateToken('15-1', TODAY)).toBe('2027-01-15');
    expect(parseDateToken('24-12', TODAY)).toBe('2026-12-24');
    expect(parseDateToken('1-3', TODAY)).toBe('2027-03-01');
  });

  test('fechas imposibles o texto cualquiera', () => {
    expect(parseDateToken('31-2', TODAY)).toBeNull();
    expect(parseDateToken('40', TODAY)).toBeNull();
    expect(parseDateToken('1-13', TODAY)).toBeNull();
    expect(parseDateToken('algo', TODAY)).toBeNull();
  });
});

describe('findMember', () => {
  test('por usuario, primer nombre o prefijo, sin tildes', () => {
    expect(findMember('valentina', members).id).toBe(5);
    expect(findMember('Camila', members).id).toBe(2);
    expect(findMember('sofia', members).id).toBe(3);
    expect(findMember('sof', members).id).toBe(3);
    expect(findMember('pedro', members)).toBeNull();
  });
});

describe('parseQuickAdd', () => {
  test('extrae todos los atajos y deja el título limpio', () => {
    const r = parseQuickAdd('Diseñar banner !alta @valentina #diseño #ads /viernes', { members, today: TODAY });
    expect(r.title).toBe('Diseñar banner');
    expect(r.priority).toBe('high');
    expect(r.assignee_ids).toEqual([5]);
    expect(r.tags).toEqual(['diseño', 'ads']);
    expect(r.due_date).toBe('2026-12-18');
    expect(r.chips.map((c) => c.type)).toEqual(['priority', 'assignee', 'tag', 'tag', 'due']);
  });

  test('los atajos pueden ir en cualquier lugar', () => {
    const r = parseQuickAdd('@camila revisar /mañana el copy', { members, today: TODAY });
    expect(r.title).toBe('revisar el copy');
    expect(r.assignee_ids).toEqual([2]);
    expect(r.due_date).toBe('2026-12-14');
  });

  test('lo que no se reconoce queda en el título', () => {
    const r = parseQuickAdd('Escribir a soporte@empresa.com !ya @nadie 50/50', { members, today: TODAY });
    expect(r.title).toBe('Escribir a soporte@empresa.com !ya @nadie 50/50');
    expect(r.priority).toBeNull();
    expect(r.assignee_ids).toEqual([]);
  });

  test('sin duplicados y la última fecha gana', () => {
    const r = parseQuickAdd('Tarea @valentina @Valen #a #a /hoy /mañana', { members, today: TODAY });
    expect(r.assignee_ids).toEqual([5]);
    expect(r.tags).toEqual(['a']);
    expect(r.due_date).toBe('2026-12-14');
    expect(r.chips.filter((c) => c.type === 'due')).toHaveLength(1);
  });

  test('solo atajos → título vacío (no se puede crear)', () => {
    expect(parseQuickAdd('!alta #x', { members, today: TODAY }).title).toBe('');
  });
});
