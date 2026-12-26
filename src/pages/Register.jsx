import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { Notice } from '../components/StatusBadge.jsx';

// Customer registration page.
// Fields: Full Name, Phone Number, Email, Password, Address.
export default function Register() {
  const { register, showToast } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    password: '',
    confirm: '',
    address: ''
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function submit(e) {
    e.preventDefault();
    setError('');

    if (!form.fullName.trim()) return setError('Please enter your full name.');
    if (form.phone.replace(/\D/g, '').length < 10) return setError('Please enter a valid phone number (at least 10 digits).');
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return setError('Please enter a valid email address.');
    if (form.password.length < 6) return setError('Password must be at least 6 characters long.');
    if (form.password !== form.confirm) return setError('Passwords do not match.');
    if (!form.address.trim()) return setError('Please enter your delivery address.');

    setBusy(true);
    try {
      const created = await register({
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        password: form.password,
        address: form.address.trim()
      });
      showToast(`Welcome to Royal Food Hub, ${created.fullName}!`);
      navigate('/account', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap section-cream">
      <div className="card auth-card" style={{ maxWidth: 560 }}>
        <p className="eyebrow">Join Us</p>
        <h1>Create Your Account</h1>
        <p className="sub">Register to order food online, save your address and track deliveries.</p>

        <Notice>{error}</Notice>

        <form onSubmit={submit} className="form-grid">
          <div className="field full">
            <label className="label" htmlFor="reg-name">Full Name *</label>
            <input
              id="reg-name"
              className="input"
              value={form.fullName}
              onChange={(e) => update('fullName', e.target.value)}
              placeholder="Your full name"
              autoComplete="name"
            />
          </div>
          <div className="field">
            <label className="label" htmlFor="reg-phone">Phone Number *</label>
            <input
              id="reg-phone"
              className="input"
              value={form.phone}
              onChange={(e) => update('phone', e.target.value)}
              placeholder="0300-1234567"
              autoComplete="tel"
            />
          </div>
          <div className="field">
            <label className="label" htmlFor="reg-email">Email *</label>
            <input
              id="reg-email"
              className="input"
              type="email"
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </div>
          <div className="field">
            <label className="label" htmlFor="reg-password">Password *</label>
            <input
              id="reg-password"
              className="input"
              type="password"
              value={form.password}
              onChange={(e) => update('password', e.target.value)}
              placeholder="At least 6 characters"
              autoComplete="new-password"
            />
          </div>
          <div className="field">
            <label className="label" htmlFor="reg-confirm">Confirm Password *</label>
            <input
              id="reg-confirm"
              className="input"
              type="password"
              value={form.confirm}
              onChange={(e) => update('confirm', e.target.value)}
              placeholder="Repeat your password"
              autoComplete="new-password"
            />
          </div>
          <div className="field full">
            <label className="label" htmlFor="reg-address">Delivery Address *</label>
            <textarea
              id="reg-address"
              className="textarea"
              value={form.address}
              onChange={(e) => update('address', e.target.value)}
              placeholder="House number, street, area, city"
              style={{ minHeight: 80 }}
              autoComplete="street-address"
            />
          </div>
          <div className="field full">
            <button type="submit" className="btn btn-gold btn-block" disabled={busy}>
              {busy ? 'Creating account...' : 'Create Account'}
            </button>
            <p className="hint center" style={{ marginTop: 8 }}>
              Passwords are stored securely as salted hashes — never as plain text.
            </p>
          </div>
        </form>

        <p className="auth-foot">
          Already have an account? <Link to="/login">Login here</Link>
        </p>
      </div>
    </div>
  );
}
