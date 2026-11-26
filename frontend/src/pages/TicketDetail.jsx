import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/client';
import Badge from '../components/Badge';
import { useAuth } from '../context/AuthContext';
import { formatDate, getErrorMessage, labelize } from '../utils/format';

export default function TicketDetail() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentBody, setCommentBody] = useState('');
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [adminForm, setAdminForm] = useState({ status: '', priority: '' });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const res = await api.get(`/tickets/${id}`);
      setTicket(res.data.data.ticket);
      setComments(res.data.data.comments);
      setEditForm({
        title: res.data.data.ticket.title,
        description: res.data.data.ticket.description,
        category: res.data.data.ticket.category,
        priority: res.data.data.ticket.priority,
      });
      setAdminForm({
        status: res.data.data.ticket.status,
        priority: res.data.data.ticket.priority,
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Ticket not found'));
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const isOwner = ticket && String(ticket.createdBy?._id || ticket.createdBy) === String(user?.id);
  const canEdit = isOwner && !['resolved', 'closed'].includes(ticket?.status);

  const saveEdit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.put(`/tickets/${id}`, editForm);
      setMessage('Ticket updated');
      setEditing(false);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const saveAdmin = async () => {
    setBusy(true);
    setError('');
    try {
      await api.put(`/tickets/${id}`, adminForm);
      setMessage('Ticket managed successfully');
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm('Delete this ticket? This cannot be undone.')) return;
    setBusy(true);
    try {
      await api.delete(`/tickets/${id}`);
      navigate('/tickets');
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  };

  const addComment = async (e) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    setBusy(true);
    setError('');
    try {
      const res = await api.post(`/tickets/${id}/comments`, { body: commentBody });
      setComments((c) => [...c, res.data.data.comment]);
      setCommentBody('');
      setMessage('Comment posted');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (error && !ticket) {
    return (
      <div>
        <Link to="/tickets" className="btn btn-ghost btn-sm">
          ← Back
        </Link>
        <div className="alert alert-error" style={{ marginTop: '1rem' }}>
          {error}
        </div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="loading-screen" style={{ minHeight: '40vh' }}>
        <div>
          <div className="spinner" />
          <p>Loading ticket…</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <header className="page-header">
        <div>
          <Link to="/tickets" style={{ color: 'var(--accent-deep)', fontWeight: 600, fontSize: '0.88rem' }}>
            ← All tickets
          </Link>
          <h1 style={{ marginTop: '0.55rem' }}>{ticket.title}</h1>
          <p>
            Opened by {ticket.createdBy?.name} · {formatDate(ticket.createdAt)}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {canEdit && (
            <button className="btn btn-ghost" onClick={() => setEditing((v) => !v)}>
              {editing ? 'Cancel edit' : 'Edit'}
            </button>
          )}
          {(canEdit || isAdmin) && (
            <button className="btn btn-danger" onClick={remove} disabled={busy}>
              Delete
            </button>
          )}
        </div>
      </header>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="detail-grid">
        <div>
          {editing ? (
            <form className="card detail-body auth-form" onSubmit={saveEdit}>
              <div className="field">
                <label>Title</label>
                <input className="input" value={editForm.title} onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))} required />
              </div>
              <div className="field">
                <label>Description</label>
                <textarea className="textarea" value={editForm.description} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} required />
              </div>
              <div className="field-row">
                <div className="field">
                  <label>Category</label>
                  <select className="select" value={editForm.category} onChange={(e) => setEditForm((f) => ({ ...f, category: e.target.value }))}>
                    <option value="technical">Technical</option>
                    <option value="billing">Billing</option>
                    <option value="account">Account</option>
                    <option value="general">General</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="field">
                  <label>Priority</label>
                  <select className="select" value={editForm.priority} onChange={(e) => setEditForm((f) => ({ ...f, priority: e.target.value }))}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>
              <button className="btn btn-primary" disabled={busy}>
                Save changes
              </button>
            </form>
          ) : (
            <div className="card detail-body">
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <Badge value={ticket.status} />
                <Badge value={ticket.priority} type="priority" />
                <span className="badge badge-low" style={{ textTransform: 'capitalize' }}>
                  {ticket.category}
                </span>
              </div>
              <p className="desc">{ticket.description}</p>
            </div>
          )}

          <div className="card comments">
            <h3>Conversation ({comments.length})</h3>
            {comments.length === 0 && <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem' }}>No comments yet.</p>}
            {comments.map((c) => (
              <div className="comment" key={c._id}>
                <div className="comment-head">
                  <div>
                    <strong>{c.author?.name}</strong>
                    {c.author?.role === 'admin' && <span className="comment-role">Admin</span>}
                  </div>
                  <span className="time">{formatDate(c.createdAt)}</span>
                </div>
                <p style={{ whiteSpace: 'pre-wrap' }}>{c.body}</p>
              </div>
            ))}

            {ticket.status !== 'closed' && (
              <form className="comment-form" onSubmit={addComment}>
                <textarea
                  className="textarea"
                  placeholder={isAdmin ? 'Reply to the requester…' : 'Add an update or more detail…'}
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  style={{ minHeight: 90 }}
                />
                <button className="btn btn-primary" style={{ alignSelf: 'flex-start' }} disabled={busy || !commentBody.trim()}>
                  Post comment
                </button>
              </form>
            )}
          </div>
        </div>

        <aside className="card meta-panel">
          <h3 style={{ fontSize: '1.05rem', marginBottom: '0.25rem' }}>Details</h3>
          <div className="meta-row">
            <span>Status</span>
            <strong>{labelize(ticket.status)}</strong>
          </div>
          <div className="meta-row">
            <span>Priority</span>
            <strong>{labelize(ticket.priority)}</strong>
          </div>
          <div className="meta-row">
            <span>Category</span>
            <strong style={{ textTransform: 'capitalize' }}>{ticket.category}</strong>
          </div>
          <div className="meta-row">
            <span>Requester</span>
            <strong>{ticket.createdBy?.name}</strong>
          </div>
          <div className="meta-row">
            <span>Updated</span>
            <strong style={{ fontWeight: 500, fontSize: '0.85rem' }}>{formatDate(ticket.updatedAt)}</strong>
          </div>

          {isAdmin && (
            <div style={{ marginTop: '0.75rem', paddingTop: '0.9rem', borderTop: '1px solid var(--line)' }}>
              <h3 style={{ fontSize: '1.05rem', marginBottom: '0.75rem' }}>Admin controls</h3>
              <div className="field" style={{ marginBottom: '0.7rem' }}>
                <label>Update status</label>
                <select className="select" value={adminForm.status} onChange={(e) => setAdminForm((f) => ({ ...f, status: e.target.value }))}>
                  <option value="open">Open</option>
                  <option value="in_progress">In progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              <div className="field" style={{ marginBottom: '0.85rem' }}>
                <label>Update priority</label>
                <select className="select" value={adminForm.priority} onChange={(e) => setAdminForm((f) => ({ ...f, priority: e.target.value }))}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <button className="btn btn-primary" style={{ width: '100%' }} onClick={saveAdmin} disabled={busy}>
                Apply changes
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
