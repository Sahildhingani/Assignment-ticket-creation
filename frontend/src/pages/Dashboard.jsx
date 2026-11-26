import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import Badge from '../components/Badge';
import CreateTicketModal from '../components/CreateTicketModal';
import { useAuth } from '../context/AuthContext';
import { relativeTime } from '../utils/format';

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    api
      .get('/tickets/stats/summary')
      .then((res) => setStats(res.data.data))
      .catch(() => setError('Could not load dashboard'));
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>{isAdmin ? 'Queue overview' : `${user?.name?.split(' ')[0]}’s tickets`}</h1>
          <p>
            {isAdmin
              ? 'What needs attention across the desk right now.'
              : 'Your open requests and latest movement.'}
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          + New ticket
        </button>
      </header>

      {error && <div className="alert alert-error">{error}</div>}

      {stats && (
        <>
          <div className="stats-grid">
            <div className="card stat-card">
              <div className="label">Total tickets</div>
              <div className="value">{stats.total}</div>
            </div>
            <div className="card stat-card open">
              <div className="label">Open</div>
              <div className="value">{stats.byStatus.open}</div>
            </div>
            <div className="card stat-card progress">
              <div className="label">In progress</div>
              <div className="value">{stats.byStatus.in_progress}</div>
            </div>
            <div className="card stat-card urgent">
              <div className="label">Urgent</div>
              <div className="value">{stats.byPriority.urgent}</div>
            </div>
          </div>

          <div className="card">
            <div style={{ padding: '1rem 1.15rem', borderBottom: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.1rem' }}>Recent tickets</h3>
              <Link to="/tickets" style={{ color: 'var(--accent-deep)', fontWeight: 600, fontSize: '0.88rem' }}>
                View all
              </Link>
            </div>
            {stats.recent.length === 0 ? (
              <div className="empty">
                <h3>No tickets yet</h3>
                <p>Create your first support request to get started.</p>
              </div>
            ) : (
              <table className="ticket-table">
                <thead>
                  <tr>
                    <th>Ticket</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th>Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recent.map((t) => (
                    <tr key={t._id} onClick={() => navigate(`/tickets/${t._id}`)}>
                      <td>
                        <div className="ticket-title">{t.title}</div>
                        {isAdmin && t.createdBy && (
                          <div className="ticket-meta">{t.createdBy.name}</div>
                        )}
                      </td>
                      <td>
                        <Badge value={t.status} />
                      </td>
                      <td>
                        <Badge value={t.priority} type="priority" />
                      </td>
                      <td className="ticket-meta">{relativeTime(t.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      {!stats && !error && (
        <div className="loading-screen" style={{ minHeight: '40vh' }}>
          <div>
            <div className="spinner" />
            <p>Loading stats…</p>
          </div>
        </div>
      )}

      {showCreate && (
        <CreateTicketModal
          onClose={() => setShowCreate(false)}
          onCreated={(ticket) => {
            load();
            navigate(`/tickets/${ticket._id}`);
          }}
        />
      )}
    </div>
  );
}
