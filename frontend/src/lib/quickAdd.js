import { addDays, startOfDay, toISODate } from './dates.js';
import { normalize } from './text.js';

const PRIORITIES = { alta: 'high', urgente: 'high', media: 'medium', normal: 'medium', baja: 'low' };
const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];

export function parseDateToken(word, today = new Date()) {
  const t = startOfDay(today);
  const w = normalize(word);
  if (w === 'hoy') return toISODate(t);
  if (w === 'manana') return toISODate(addDays(t, 1));
  if (w === 'pasado') return toISODate(addDays(t, 2));
  if (w === 'semana') return toISODate(addDays(t, 7));
  const wd = WEEKDAYS.indexOf(w);
  if (wd >= 0) {
    const diff = ((wd - t.getDay() + 7) % 7) || 7;
    return toISODate(addDays(t, diff));
  }
  const m = w.match(/^(\d{1,2})(?:[-.](\d{1,2}))?$/);
  if (m) {
    const day = Number(m[1]);
    let month = m[2] ? Number(m[2]) - 1 : t.getMonth();
    let year = t.getFullYear();
    if (month > 11 || day < 1 || day > 31) return null;
    let d = new Date(year, month, day);
    if (d.getMonth() !== month) return null;
    if (d < t) {
      if (m[2]) year += 1; else month += 1;
      d = new Date(year, month, day);
      if (d.getDate() !== day) return null;
    }
    return toISODate(d);
  }
  return null;
}

export function findMember(name, members) {
  const n = normalize(name);
  if (!n) return null;
  return members.find((u) => normalize(u.username ?? '') === n)
    ?? members.find((u) => normalize(u.name).split(/\s+/)[0] === n)
    ?? members.find((u) => normalize(u.name).startsWith(n))
    ?? null;
}

export function parseQuickAdd(input, { members = [], today = new Date() } = {}) {
  const result = { title: '', priority: null, due_date: null, assignee_ids: [], tags: [], chips: [] };
  const words = [];
  for (const word of input.trim().split(/\s+/).filter(Boolean)) {
    const sigil = word[0];
    const rest = word.slice(1);
    if (sigil === '!' && PRIORITIES[normalize(rest)]) {
      result.priority = PRIORITIES[normalize(rest)];
      result.chips.push({ type: 'priority', value: result.priority });
      continue;
    }
    if (sigil === '@' && rest) {
      const u = findMember(rest, members);
      if (u) {
        if (!result.assignee_ids.includes(u.id)) {
          result.assignee_ids.push(u.id);
          result.chips.push({ type: 'assignee', value: u });
        }
        continue;
      }
    }
    if (sigil === '#' && rest.length > 0 && rest.length <= 30) {
      if (!result.tags.includes(rest)) {
        result.tags.push(rest);
        result.chips.push({ type: 'tag', value: rest });
      }
      continue;
    }
    if (sigil === '/' && rest) {
      const d = parseDateToken(rest, today);
      if (d) {
        result.due_date = d;
        result.chips = result.chips.filter((c) => c.type !== 'due').concat({ type: 'due', value: d });
        continue;
      }
    }
    words.push(word);
  }
  result.title = words.join(' ');
  return result;
}
