import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

export default function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    api
      .get('/activity/notifications')
      .then((res) => setUnread(res.data.data.unread || 0))
      .catch(() => {});
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <div className={`backdrop ${menuOpen ? 'show' : ''}`} onClick={() => setMenuOpen(false)} />
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-text">
            Helio<em>Desk</em>
          </div>
        </div>

        <nav className="nav-list" onClick={() => setMenuOpen(false)}>
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5z" />
            </svg>
            Dashboard
          </NavLink>
          <NavLink to="/tickets" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 6h14v4a2 2 0 0 0 0 4v4H5v-4a2 2 0 0 0 0-4V6z" />
              <path d="M9 10h.01M9 14h.01" />
            </svg>
            Tickets
          </NavLink>
          <NavLink to="/activity" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 8v4l3 2" />
              <circle cx="12" cy="12" r="9" />
            </svg>
            Activity
            {unread > 0 && <span className="notif-badge">{unread}</span>}
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="name">{user?.name}</div>
          <div className="meta">{user?.email}</div>
          <span className="role-chip">{isAdmin ? 'Admin' : 'User'}</span>
          <button className="btn btn-ghost btn-sm" style={{ width: '100%', marginTop: '0.75rem' }} onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="main">
        <div className="mobile-top">
          <button className="btn btn-ghost btn-sm" onClick={() => setMenuOpen(true)}>
            Menu
          </button>
          <strong style={{ fontFamily: 'var(--display)', letterSpacing: '-0.03em' }}>
            Helio<span style={{ color: 'var(--accent)' }}>Desk</span>
          </strong>
        </div>
        <Outlet />
      </main>
    </div>
  );
}
