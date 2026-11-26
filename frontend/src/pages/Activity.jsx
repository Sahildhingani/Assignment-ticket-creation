import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { formatDate, labelize } from '../utils/format';

export default function Activity() {
  const [activities, setActivities] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/activity', { params: { limit: 40 } }),
      api.get('/activity/notifications'),
    ])
      .then(([act, notif]) => {
        setActivities(act.data.data.activities);
        setNotifications(notif.data.data.notifications);
        if (notif.data.data.unread > 0) {
          api.patch('/activity/notifications/read').catch(() => {});
        }
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="loading-screen" style={{ minHeight: '40vh' }}>
        <div>
          <div className="spinner" />
          <p>Loading activity…</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>Activity & notifications</h1>
          <p>Event trail for ticket creates, updates, status changes, and comments.</p>
        </div>
      </header>

      <div className="detail-grid">
        <div className="card">
          <div style={{ padding: '1rem 1.15rem', borderBottom: '1px solid var(--line)' }}>
            <h3 style={{ fontSize: '1.1rem' }}>Event log</h3>
          </div>
          {activities.length === 0 ? (
            <div className="empty">
              <h3>Quiet so far</h3>
              <p>Actions on tickets will show up here.</p>
            </div>
          ) : (
            <div className="activity-list">
              {activities.map((a) => (
                <div className="activity-item" key={a._id}>
                  <div className="dot" />
                  <div>
                    <div className="msg">{a.message}</div>
                    <div className="when">
                      {labelize(a.type)} · {a.actor?.name || 'System'} · {formatDate(a.createdAt)}
                      {a.ticket?._id && (
                        <>
                          {' · '}
                          <Link to={`/tickets/${a.ticket._id}`} style={{ color: 'var(--accent-deep)', fontWeight: 600 }}>
                            View ticket
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ padding: '1rem 1.15rem', borderBottom: '1px solid var(--line)' }}>
            <h3 style={{ fontSize: '1.1rem' }}>Notifications</h3>
          </div>
          {notifications.length === 0 ? (
            <div className="empty">
              <p>No notifications yet.</p>
            </div>
          ) : (
            <div className="activity-list">
              {notifications.map((n) => (
                <div className="activity-item" key={n._id}>
                  <div className="dot" style={{ background: n.read ? 'var(--line-strong)' : 'var(--warn)' }} />
                  <div>
                    <div className="msg">{n.title}</div>
                    <div className="when">
                      {n.message}
                      <br />
                      {formatDate(n.createdAt)}
                      {n.ticket?._id && (
                        <>
                          {' · '}
                          <Link to={`/tickets/${n.ticket._id}`} style={{ color: 'var(--accent-deep)', fontWeight: 600 }}>
                            Open
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
