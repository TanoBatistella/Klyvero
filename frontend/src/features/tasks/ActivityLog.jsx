import { Avatar } from '../../components/ui.jsx';
import { timeAgo } from '../../lib/dates.js';

export default function ActivityLog({ items }) {
  if (!items.length) return <p className="muted small">Sin movimientos todavía.</p>;
  return (
    <ul className="history">
      {items.map((a) => (
        <li key={a.id}>
          <Avatar user={{ name: a.user_name ?? '?', color: a.user_color ?? '#8a96a5' }} size={24} />
          <p><strong>{a.user_name ?? 'Alguien'}</strong> {a.message}</p>
          <small className="muted nowrap">{timeAgo(a.created_at)}</small>
        </li>
      ))}
    </ul>
  );
}
