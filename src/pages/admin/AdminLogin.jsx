import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { Notice } from '../../components/StatusBadge.jsx';

// Admin login page. Customers cannot login here - the server only accepts admin accounts.
export default function AdminLogin() {
  const { adminLogin, user, showToast } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user && user.role === 'admin') return <Navigate to="/admin" replace />;

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!form.email.trim() || !form.password) return setError('Please enter email and password.');
    setBusy(true);
    try {
      await adminLogin(form.email.trim(), form.password);
      showToast('Welcome back, Admin.');
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message || 'Admin login failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap" style={{ background: 'radial-gradient(1200px 500px at 50% 0%, #241a0a, #0c0a08)' }}>
      <div className="auth-card">
        <div className="brand" style={{ marginBottom: 16 }}>
          <span className="brand-mark">R</span>
          <span className="brand-text">Royal Food Hub</span>
        </div>
        <p className="eyebrow" style={{ color: 'var(--gold)' }}>Admin Dashboard</p>
        <h1 style={{ fontSize: '1.7rem', marginBottom: 6 }}>Staff Sign In</h1>
        <p className="muted small" style={{ marginBottom: 18 }}>
          This area is protected. Only restaurant staff can open the admin dashboard.
        </p>

        <Notice type="error">{error}</Notice>

        <form onSubmit={submit} noValidate>
          <div className="field">
            <label className="label" htmlFor="admin-email">Admin Email</label>
            <input
              id="admin-email"
              className="input"
              type="email"
              autoComplete="username"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="admin@royalfoodhub.pk"
            />
          </div>
          <div className="field">
            <label className="label" htmlFor="admin-pass">Password</label>
            <input
              id="admin-pass"
              className="input"
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
            />
          </div>
          <button type="submit" className="btn btn-gold btn-block" style={{ marginTop: 16 }} disabled={busy}>
            {busy ? 'Signing in...' : 'Sign In to Admin'}
          </button>
        </form>

        <div className="demo-note" style={{ marginTop: 18 }}>
          <strong>Demo account:</strong> admin@royalfoodhub.pk · admin123
        </div>

        <div className="auth-foot">
          <Link to="/">← Back to website</Link>
          <Link to="/login">Customer login</Link>
        </div>
      </div>
    </div>
  );
}
