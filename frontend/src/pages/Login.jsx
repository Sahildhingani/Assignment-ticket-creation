import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/format';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(getErrorMessage(err, 'Login failed'));
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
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
            Track every support request from open to done — without losing the thread.
          </p>

          <div className="ticket-stack" aria-hidden="true">
            <div className="stub">
              <div>
                <strong>Password reset loop</strong>
                <small>#2041 · account</small>
              </div>
              <span className="stub-tag">High</span>
            </div>
            <div className="stub">
              <div>
                <strong>Invoice PDF 500</strong>
                <small>#2038 · billing</small>
              </div>
              <span className="stub-tag">Open</span>
            </div>
            <div className="stub">
              <div>
                <strong>Safari chart hang</strong>
                <small>#2033 · technical</small>
              </div>
              <span className="stub-tag">Urgent</span>
            </div>
          </div>
        </div>
        <p className="auth-foot">Internal helpdesk · queue ops</p>
      </section>

      <section className="auth-panel">
        <div className="auth-form-wrap">
          <h1>Sign in</h1>
          <p className="sub">Use your workspace email to continue.</p>

          {error && <div className="alert alert-error">{error}</div>}

          <form className="auth-form" onSubmit={submit}>
            <div className="field">
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                className="input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                placeholder="name@company.com"
              />
            </div>
            <div className="field">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                placeholder="Your password"
              />
            </div>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Signing in…' : 'Continue'}
            </button>
          </form>

          <p className="auth-switch">
            No account yet? <Link to="/register">Create one</Link>
          </p>

          <div className="demo-row">
            <p>Demo access</p>
            <div className="actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => fillDemo('admin@helpdesk.com', 'admin123')}
              >
                Admin
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => fillDemo('sahil@example.com', 'user1234')}
              >
                User
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
