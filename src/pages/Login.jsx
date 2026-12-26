import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { Notice } from '../components/StatusBadge.jsx';

// Customer login page.
export default function Login() {
  const { login, user, showToast } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const from = location.state?.from || '/account';

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!form.email.trim() || !form.password) {
      setError('Please enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      const logged = await login(form.email.trim(), form.password);
      showToast(`Welcome back, ${logged.fullName || logged.name}!`);
      navigate(logged.role === 'admin' ? '/admin' : from, { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Please check your email and password.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap section-cream">
      <div className="card auth-card">
        <p className="eyebrow">Welcome Back</p>
        <h1>Customer Login</h1>
        <p className="sub">Login to place orders, view your receipts and track deliveries.</p>

        {user && (
          <Notice type="success">
            You are already logged in as {user.fullName || user.name}. <Link to="/account">Go to My Account</Link>
          </Notice>
        )}
        <Notice>{error}</Notice>

        <form onSubmit={submit} className="stack">
          <div className="field">
            <label className="label" htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              className="input"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="you@example.com"
            />
          </div>
          <div className="field">
            <label className="label" htmlFor="login-password">Password</label>
            <input
              id="login-password"
              className="input"
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              placeholder="Your password"
            />
          </div>
          <button type="submit" className="btn btn-gold btn-block" disabled={busy}>
            {busy ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <p className="auth-foot">
          New to Royal Food Hub? <Link to="/register">Create a free account</Link>
        </p>
        <p className="auth-foot" style={{ marginTop: 6 }}>
          Restaurant staff? <Link to="/admin/login">Admin login</Link>
        </p>
      </div>
    </div>
  );
}
