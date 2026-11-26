import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import Badge from '../components/Badge';
import CreateTicketModal from '../components/CreateTicketModal';
import { useAuth } from '../context/AuthContext';
import { relativeTime } from '../utils/format';

export default function Tickets() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    priority: '',
    category: '',
    page: 1,
  });
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page: filters.page, limit: 10 };
      if (filters.search) params.search = filters.search;
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      if (filters.category) params.category = filters.category;

      const res = await api.get('/tickets', { params });
      setTickets(res.data.data.tickets);
      setPagination(res.data.data.pagination);
    } catch {
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const t = setTimeout(load, filters.search ? 280 : 0);
    return () => clearTimeout(t);
  }, [load, filters.search]);

  const setFilter = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value, page: key === 'page' ? value : 1 }));
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>{isAdmin ? 'All tickets' : 'My tickets'}</h1>
          <p>Search, filter, and follow up on support requests.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          + New ticket
        </button>
      </header>

      <div className="filters">
        <input
          className="input search-input"
          placeholder="Search title or description…"
          value={filters.search}
          onChange={(e) => setFilter('search', e.target.value)}
        />
        <select className="select select-sm" value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In progress</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
        <select className="select select-sm" value={filters.priority} onChange={(e) => setFilter('priority', e.target.value)}>
          <option value="">All priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
        <select className="select select-sm" value={filters.category} onChange={(e) => setFilter('category', e.target.value)}>
          <option value="">All categories</option>
          <option value="technical">Technical</option>
          <option value="billing">Billing</option>
          <option value="account">Account</option>
          <option value="general">General</option>
          <option value="other">Other</option>
        </select>
      </div>

      <div className="card">
        {loading ? (
          <div className="empty">
            <div className="spinner" />
            <p>Loading tickets…</p>
          </div>
        ) : tickets.length === 0 ? (
          <div className="empty">
            <h3>No tickets match</h3>
            <p>Try clearing filters or create a new ticket.</p>
          </div>
        ) : (
          <>
            <table className="ticket-table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Category</th>
                  {isAdmin && <th>Requester</th>}
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((t) => (
                  <tr key={t._id} onClick={() => navigate(`/tickets/${t._id}`)}>
                    <td>
                      <div className="ticket-title">{t.title}</div>
                    </td>
                    <td>
                      <Badge value={t.status} />
                    </td>
                    <td>
                      <Badge value={t.priority} type="priority" />
                    </td>
                    <td className="ticket-meta" style={{ textTransform: 'capitalize' }}>
                      {t.category}
                    </td>
                    {isAdmin && <td className="ticket-meta">{t.createdBy?.name || '—'}</td>}
                    <td className="ticket-meta">{relativeTime(t.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="pagination">
              <span>
                Page {pagination.page} of {pagination.pages} · {pagination.total} total
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  className="btn btn-ghost btn-sm"
                  disabled={pagination.page <= 1}
                  onClick={() => setFilter('page', pagination.page - 1)}
                >
                  Previous
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  disabled={pagination.page >= pagination.pages}
                  onClick={() => setFilter('page', pagination.page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {showCreate && (
        <CreateTicketModal
          onClose={() => setShowCreate(false)}
          onCreated={(ticket) => navigate(`/tickets/${ticket._id}`)}
        />
      )}
    </div>
  );
}
