import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, money, dateTime } from '../api.js';
import { useApp } from '../context/AppContext.jsx';
import { StatusBadge, Loader, Notice, EmptyState } from '../components/StatusBadge.jsx';

// Customer profile page: edit details, see previous orders and hall bookings.
export default function Account() {
  const { user, refreshUser, logout, showToast } = useApp();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ fullName: '', phone: '', address: '', currentPassword: '', newPassword: '' });
  const [saving, setSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  useEffect(() => {
    if (user) {
      setForm((f) => ({
        ...f,
        fullName: user.name || user.fullName || '',
        phone: user.phone || '',
        address: user.address || ''
      }));
    }
  }, [user]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    Promise.all([
      api('/orders/my').catch(() => ({ orders: [] })),
      api('/bookings/my').catch(() => ({ bookings: [] }))
    ])
      .then(([o, b]) => {
        if (!alive) return;
        setOrders(o.orders || []);
        setBookings(b.bookings || []);
        setError('');
      })
      .catch(() => alive && setError('Could not load your history.'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  async function saveProfile(e) {
    e.preventDefault();
    setProfileErr('');
    setProfileMsg('');
    if (!form.fullName.trim() || form.phone.replace(/\D/g, '').length < 10 || !form.address.trim()) {
      setProfileErr('Name, phone (10+ digits) and address are required.');
      return;
    }
    if (form.newPassword && form.newPassword.length < 6) {
      setProfileErr('New password must be at least 6 characters.');
      return;
    }
    setSaving(true);
    try {
      const body = {
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        address: form.address.trim()
      };
      if (form.newPassword) {
        body.currentPassword = form.currentPassword;
        body.newPassword = form.newPassword;
      }
      await api('/auth/profile', { method: 'PUT', body });
      await refreshUser();
      setForm((f) => ({ ...f, currentPassword: '', newPassword: '' }));
      setProfileMsg('Profile updated successfully.');
      showToast('Profile saved.');
    } catch (err) {
      setProfileErr(err.message || 'Profile could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  async function cancelOrder(order) {
    if (!window.confirm(`Cancel order ${order.orderNumber}?`)) return;
    try {
      await api(`/orders/${encodeURIComponent(order.orderNumber)}/cancel`, { method: 'PATCH' });
      setOrders((list) =>
        list.map((o) => (o.orderNumber === order.orderNumber ? { ...o, status: 'Cancelled' } : o))
      );
      showToast(`Order ${order.orderNumber} cancelled.`);
    } catch (err) {
      showToast(err.message || 'Order could not be cancelled.');
    }
  }

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <p className="eyebrow" style={{ color: 'var(--gold)' }}>My Account</p>
          <h1>Welcome, {user?.name || 'Customer'}</h1>
          <p>Manage your profile, review previous orders and follow your bookings.</p>
        </div>
      </section>

      <section className="section-tight section-cream">
        <div className="container">
          <div className="account-grid">
            <form className="card card-pad" onSubmit={saveProfile}>
              <h3 style={{ marginBottom: 12 }}>Customer Profile</h3>
              <Notice type="error">{profileErr}</Notice>
              <Notice type="success">{profileMsg}</Notice>
              <div className="form-grid">
                <div className="field full">
                  <label className="label" htmlFor="acc-name">Full Name</label>
                  <input
                    id="acc-name"
                    className="input"
                    value={form.fullName}
                    onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label className="label" htmlFor="acc-email">Email (login)</label>
                  <input id="acc-email" className="input" value={user?.email || ''} readOnly />
                </div>
                <div className="field">
                  <label className="label" htmlFor="acc-phone">Phone Number</label>
                  <input
                    id="acc-phone"
                    className="input"
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  />
                </div>
                <div className="field full">
                  <label className="label" htmlFor="acc-address">Delivery Address</label>
                  <textarea
                    id="acc-address"
                    className="textarea"
                    style={{ minHeight: 76 }}
                    value={form.address}
                    onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label className="label" htmlFor="acc-current">Current Password (to change password)</label>
                  <input
                    id="acc-current"
                    className="input"
                    type="password"
                    value={form.currentPassword}
                    onChange={(e) => setForm((f) => ({ ...f, currentPassword: e.target.value }))}
                    placeholder="Only if changing password"
                  />
                </div>
                <div className="field">
                  <label className="label" htmlFor="acc-new">New Password</label>
                  <input
                    id="acc-new"
                    className="input"
                    type="password"
                    value={form.newPassword}
                    onChange={(e) => setForm((f) => ({ ...f, newPassword: e.target.value }))}
                    placeholder="Leave blank to keep current"
                  />
                </div>
              </div>
              <div className="row" style={{ marginTop: 18 }}>
                <button type="submit" className="btn btn-gold" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
                <button type="button" className="btn btn-outline" onClick={handleLogout}>Logout</button>
              </div>
            </form>

            <div className="stack" style={{ gap: 18 }}>
              <div className="card card-pad">
                <h3 style={{ marginBottom: 10 }}>Order History</h3>
                {loading ? (
                  <Loader label="Loading orders..." />
                ) : error ? (
                  <Notice>{error}</Notice>
                ) : orders.length === 0 ? (
                  <EmptyState
                    title="No orders yet"
                    text="Your placed orders, receipts and delivery status will appear here."
                    action={<Link to="/menu" className="btn btn-gold btn-sm">Order Food Now</Link>}
                  />
                ) : (
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Order #</th>
                          <th>Date</th>
                          <th>Items</th>
                          <th className="right">Total</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((o) => (
                          <tr key={o.id}>
                            <td><strong>{o.orderNumber}</strong></td>
                            <td>{dateTime(o.createdAt)}</td>
                            <td>{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                            <td className="right">{money(o.total)}</td>
                            <td><StatusBadge status={o.status} /></td>
                            <td>
                              <div className="row" style={{ gap: 6 }}>
                                <Link to={`/receipt/${o.orderNumber}`} className="btn btn-ghost btn-sm">Receipt</Link>
                                <Link to={`/track?order=${encodeURIComponent(o.orderNumber)}`} className="btn btn-ghost btn-sm">Track</Link>
                                {o.status === 'Pending' && (
                                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => cancelOrder(o)}>
                                    Cancel
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="card card-pad">
                <div className="row-between" style={{ marginBottom: 10 }}>
                  <h3>Hall Bookings</h3>
                  <Link to="/hall-booking" className="btn btn-outline btn-sm">New Booking</Link>
                </div>
                {loading ? (
                  <Loader label="Loading bookings..." />
                ) : bookings.length === 0 ? (
                  <EmptyState
                    title="No hall bookings"
                    text="Planning an event? Request our banquet hall for weddings, birthdays and family dinners."
                    action={<Link to="/hall-booking" className="btn btn-gold btn-sm">Book Hall</Link>}
                  />
                ) : (
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Event</th>
                          <th>Date</th>
                          <th>Guests</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bookings.map((b) => (
                          <tr key={b.id}>
                            <td>
                              <strong>{b.eventType}</strong>
                              <div className="small muted">{b.bookingNumber}</div>
                            </td>
                            <td>{b.eventDate}</td>
                            <td>{b.guests}</td>
                            <td>
                              <StatusBadge status={b.status} />
                              {b.adminNote && <div className="small muted">{b.adminNote}</div>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
