const dateFmt = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });
const shortFmt = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' });
const weekdayFmt = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'short' });

export function parseDate(d) {
  if (!d) return null;
  const [y, m, day] = d.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, day);
}

export function toISODate(date) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

export function startOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

export const daysFromToday = (d, today = new Date()) =>
  Math.round((parseDate(d) - startOfDay(today)) / 86400000);

export const formatDate = (d) => (d ? dateFmt.format(parseDate(d)) : '');
export const formatShort = (d) => (d ? shortFmt.format(parseDate(d)) : '');
export const formatWeekday = (d) => (d ? weekdayFmt.format(parseDate(d)) : '');

export function friendlyDate(d, today = new Date()) {
  if (!d) return '';
  const n = daysFromToday(d, today);
  if (n === 0) return 'hoy';
  if (n === 1) return 'mañana';
  if (n === -1) return 'ayer';
  if (n > 1 && n < 7) return `en ${n} días`;
  return formatShort(d);
}

export function dueState(d, done, today = new Date()) {
  if (!d || done) return null;
  const n = daysFromToday(d, today);
  if (n < 0) return 'overdue';
  if (n === 0) return 'today';
  if (n <= 2) return 'soon';
  return null;
}

export const DUE_LABEL = { overdue: 'Vencida', today: 'Vence hoy', soon: 'Vence pronto' };

export function timeAgo(iso, now = Date.now()) {
  const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'recién';
  const m = Math.floor(s / 60);
  if (m < 60) return `hace ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'ayer' : `hace ${d} días`;
}
