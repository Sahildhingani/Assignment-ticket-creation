import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/format';

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-stage">
        <div>
          <div className="auth-brand">
            Helio
            <span>Desk</span>
          </div>
          <p className="auth-kicker">
            Open a ticket, get a reply, close the loop. Built for messy support days.
          </p>

          <div className="ticket-stack" aria-hidden="true">
            <div className="stub">
              <div>
                <strong>New requester</strong>
                <small>account ready in seconds</small>
              </div>
              <span className="stub-tag">Join</span>
            </div>
            <div className="stub">
              <div>
                <strong>Status updates</strong>
                <small>open → in progress → resolved</small>
              </div>
              <span className="stub-tag">Flow</span>
            </div>
          </div>
        </div>
        <p className="auth-foot">Internal helpdesk · queue ops</p>
      </section>

      <section className="auth-panel">
        <div className="auth-form-wrap">
          <h1>Create account</h1>
          <p className="sub">You’ll land in your ticket queue right after.</p>

          {error && <div className="alert alert-error">{error}</div>}

          <form className="auth-form" onSubmit={submit}>
            <div className="field">
              <label htmlFor="reg-name">Full name</label>
              <input
                id="reg-name"
                className="input"
                value={form.name}
                onChange={update('name')}
                required
                minLength={2}
                autoComplete="name"
                placeholder="Your name"
              />
            </div>
            <div className="field">
              <label htmlFor="reg-email">Email</label>
              <input
                id="reg-email"
                className="input"
                type="email"
                value={form.email}
                onChange={update('email')}
                required
                autoComplete="email"
                placeholder="name@company.com"
              />
            </div>
            <div className="field">
              <label htmlFor="reg-password">Password</label>
              <input
                id="reg-password"
                className="input"
                type="password"
                value={form.password}
                onChange={update('password')}
                required
                minLength={6}
                autoComplete="new-password"
                placeholder="At least 6 characters"
              />
            </div>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Creating…' : 'Create account'}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
