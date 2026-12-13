import { useRef, useState } from 'react';
import { Pencil, Send, Trash2 } from 'lucide-react';
import { api } from '../../lib/api.js';
import { Avatar } from '../../components/ui.jsx';
import { timeAgo } from '../../lib/dates.js';
import { useConfirm } from '../../context/confirmContext.js';

export default function Comments({ task, me, run }) {
  const [body, setBody] = useState('');
  const [editing, setEditing] = useState(null);
  const endRef = useRef(null);
  const confirm = useConfirm();

  async function removeComment(c) {
    if (await confirm({ title: 'Eliminar comentario', message: 'Se va a eliminar este comentario.' })) {
      run(() => api.del(`/comments/${c.id}`));
    }
  }

  async function send(e) {
    e.preventDefault();
    const v = body.trim();
    if (!v) return;
    setBody('');
    await run(() => api.post(`/tasks/${task.id}/comments`, { body: v }));
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }

  async function saveEdit(e) {
    e.preventDefault();
    if (!editing.body.trim()) return;
    await run(() => api.patch(`/comments/${editing.id}`, { body: editing.body }));
    setEditing(null);
  }

  return (
    <section className="comments">
      {task.comments.length === 0 && <p className="muted small">Todavía no hay comentarios.</p>}
      <ul>
        {task.comments.map((c) => {
          const mine = c.user_id === me?.id || me?.is_admin;
          return (
            <li key={c.id} className="comment">
              <Avatar user={{ name: c.user_name ?? '?', color: c.user_color ?? '#8a96a5' }} size={30} />
              <div className="comment-body">
                <div className="comment-head">
                  <strong>{c.user_name ?? 'Usuario eliminado'}</strong>
                  <small className="muted">{timeAgo(c.created_at)}</small>
                  {mine && editing?.id !== c.id && (
                    <span className="comment-actions">
                      <button className="icon-btn sm" onClick={() => setEditing({ id: c.id, body: c.body })} aria-label="Editar comentario"><Pencil size={13} /></button>
                      <button
                        className="icon-btn sm"
                        onClick={() => removeComment(c)}
                        aria-label="Eliminar comentario"
                      >
                        <Trash2 size={13} />
                      </button>
                    </span>
                  )}
                </div>
                {editing?.id === c.id ? (
                  <form className="stack-sm" onSubmit={saveEdit}>
                    <textarea autoFocus rows={2} value={editing.body} onChange={(e) => setEditing({ ...editing, body: e.target.value })} />
                    <div className="row">
                      <button className="btn btn-primary sm">Guardar</button>
                      <button type="button" className="btn btn-ghost sm" onClick={() => setEditing(null)}>Cancelar</button>
                    </div>
                  </form>
                ) : <p>{c.body}</p>}
              </div>
            </li>
          );
        })}
      </ul>
      <form className="comment-form" onSubmit={send} ref={endRef}>
        <Avatar user={me} size={30} />
        <textarea
          rows={1}
          placeholder="Escribí un comentario… (Enter para enviar, Shift+Enter nueva línea)"
          value={body}
          maxLength={4000}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) send(e); }}
        />
        <button className="btn btn-primary" disabled={!body.trim()} aria-label="Enviar comentario"><Send size={15} /></button>
      </form>
    </section>
  );
}
