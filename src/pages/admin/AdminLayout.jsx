import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';

// Shared layout for all admin pages: dark gold sidebar + content area.
const LINKS = [
  { to: '/admin', label: 'Dashboard', icon: '📊', end: true },
  { to: '/admin/orders', label: 'Orders', icon: '🧾' },
  { to: '/admin/foods', label: 'Food Items', icon: '🍗' },
  { to: '/admin/categories', label: 'Categories', icon: '🗂️' },
  { to: '/admin/delivery', label: 'Delivery', icon: '🛵' },
  { to: '/admin/bookings', label: 'Hall Bookings', icon: '🎉' },
  { to: '/admin/customers', label: 'Customers', icon: '👥' },
  { to: '/admin/reports', label: 'Sales Reports', icon: '📈' }
];

export default function AdminLayout() {
  const { user, logout, showToast } = useApp();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    showToast('You have been logged out.');
    navigate('/admin/login');
  }

  return (
    <div className="admin-shell">
      <aside className={`admin-side ${open ? 'open' : ''}`}>
        <div className="brand">
          <span className="brand-mark">R</span>
          <span className="brand-text">Royal Food Hub</span>
        </div>
        <div className="side-label">Admin Panel</div>
        <nav aria-label="Admin navigation">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} onClick={() => setOpen(false)}>
              <span style={{ width: 22, display: 'inline-block' }}>{l.icon}</span> {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <span>Signed in as {user && user.name}</span>
          <Link to="/" style={{ color: 'var(--gold-2)' }}>← View customer website</Link>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout} style={{ marginTop: 6 }}>
            Logout
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <div className="admin-top">
          <button
            type="button"
            className="btn btn-dark btn-sm admin-menu-btn"
            onClick={() => setOpen((o) => !o)}
            aria-label="Open admin menu"
          >
            ☰ Menu
          </button>
          <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
            <p>ROYAL FOOD HUB · Admin Dashboard</p>
          </div>
        </div>
        <Outlet />
      </main>
    </div>
  );
}
