import { useState } from 'react';
import api from '../api/client';
import { getErrorMessage } from '../utils/format';

export default function CreateTicketModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'general',
    priority: 'medium',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await api.post('/tickets', form);
      onCreated(res.data.data.ticket);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not create ticket'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>New support ticket</h2>
        <p className="sub">Describe the issue clearly so we can get you help faster.</p>
        {error && <div className="alert alert-error">{error}</div>}
        <form className="auth-form" onSubmit={submit}>
          <div className="field">
            <label>Title</label>
            <input className="input" value={form.title} onChange={update('title')} required minLength={5} placeholder="Short summary of the issue" />
          </div>
          <div className="field">
            <label>Description</label>
            <textarea
              className="textarea"
              value={form.description}
              onChange={update('description')}
              required
              minLength={10}
              placeholder="What happened? Steps to reproduce, expected vs actual…"
            />
          </div>
          <div className="field-row">
            <div className="field">
              <label>Category</label>
              <select className="select" value={form.category} onChange={update('category')}>
                <option value="technical">Technical</option>
                <option value="billing">Billing</option>
                <option value="account">Account</option>
                <option value="general">General</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="field">
              <label>Priority</label>
              <select className="select" value={form.priority} onChange={update('priority')}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Creating…' : 'Create ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
