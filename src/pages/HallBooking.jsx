import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, dateTime } from '../api.js';
import { useApp } from '../context/AppContext.jsx';
import { StatusBadge, Notice, EmptyState } from '../components/StatusBadge.jsx';

const EVENT_TYPES = ['Wedding', 'Mehndi', 'Birthday Party', 'Aqeeqah', 'Family Dinner', 'Corporate Event', 'Other'];

// Hall booking page: customer sends an event booking request.
// The admin approves, rejects or adds a note from the dashboard.
export default function HallBooking() {
  const { user } = useApp();
  const [form, setForm] = useState({
    customerName: '',
    phone: '',
    eventDate: '',
    eventType: EVENT_TYPES[0],
    guests: '50',
    request: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(false);

  useEffect(() => {
    if (user && user.role === 'customer') {
      setForm((f) => ({
        ...f,
        customerName: f.customerName || user.name || '',
        phone: f.phone || user.phone || ''
      }));
    }
  }, [user]);

  useEffect(() => {
    if (!user || user.role !== 'customer') {
      setBookings([]);
      return;
    }
    let alive = true;
    setLoadingBookings(true);
    api('/bookings/my')
      .then((res) => alive && setBookings(res.bookings || []))
      .catch(() => {})
      .finally(() => alive && setLoadingBookings(false));
    return () => {
      alive = false;
    };
  }, [user]);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.customerName.trim()) return setError('Please enter the customer name.');
    if (form.phone.replace(/\D/g, '').length < 10) return setError('Please enter a valid phone number (at least 10 digits).');
    if (!form.eventDate) return setError('Please choose the event date.');
    const guests = Number(form.guests);
    if (!Number.isInteger(guests) || guests < 1 || guests > 500) return setError('Number of guests must be between 1 and 500.');
    if (!form.request.trim()) return setError('Please describe your booking request.');

    setBusy(true);
    try {
      const res = await api('/bookings', {
        method: 'POST',
        body: {
          customerName: form.customerName.trim(),
          phone: form.phone.trim(),
          eventDate: form.eventDate,
          eventType: form.eventType,
          guests,
          request: form.request.trim()
        }
      });
      setSuccess(
        `Booking request ${res.booking.bookingNumber || ''} submitted! Status: Pending. Our team will contact you on ${form.phone.trim()}.`
      );
      setForm((f) => ({ ...f, eventDate: '', request: '' }));
      if (user && user.role === 'customer') {
        setBookings((list) => [res.booking, ...list]);
      }
    } catch (err) {
      setError(err.message || 'Booking request could not be sent. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <p className="eyebrow" style={{ color: 'var(--gold)' }}>Events &amp; Banquet</p>
          <h1>Hall Booking</h1>
          <p>Book the Royal Food Hub hall for weddings, birthdays, family dinners and corporate events.</p>
        </div>
      </section>

      <section className="section-tight section-cream">
        <div className="container">
          <div className="checkout-grid">
            <form className="card card-pad" onSubmit={submit}>
              <h3 style={{ marginBottom: 10 }}>Booking Request Form</h3>
              <Notice type="error">{error}</Notice>
              <Notice type="success">{success}</Notice>

              <div className="form-grid">
                <div className="field">
                  <label className="label" htmlFor="hb-name">Customer Name *</label>
                  <input
                    id="hb-name"
                    className="input"
                    value={form.customerName}
                    onChange={(e) => update('customerName', e.target.value)}
                    placeholder="Your full name"
                  />
                </div>
                <div className="field">
                  <label className="label" htmlFor="hb-phone">Phone Number *</label>
                  <input
                    id="hb-phone"
                    className="input"
                    value={form.phone}
                    onChange={(e) => update('phone', e.target.value)}
                    placeholder="0300-1234567"
                  />
                </div>
                <div className="field">
                  <label className="label" htmlFor="hb-date">Event Date *</label>
                  <input
                    id="hb-date"
                    className="input"
                    type="date"
                    min={today}
                    value={form.eventDate}
                    onChange={(e) => update('eventDate', e.target.value)}
                  />
                </div>
                <div className="field">
                  <label className="label" htmlFor="hb-type">Event Type *</label>
                  <select
                    id="hb-type"
                    className="select"
                    value={form.eventType}
                    onChange={(e) => update('eventType', e.target.value)}
                  >
                    {EVENT_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label className="label" htmlFor="hb-guests">Number of Guests * (max 500)</label>
                  <input
                    id="hb-guests"
                    className="input"
                    type="number"
                    min="1"
                    max="500"
                    value={form.guests}
                    onChange={(e) => update('guests', e.target.value)}
                  />
                </div>
                <div className="field full">
                  <label className="label" htmlFor="hb-request">Booking Request *</label>
                  <textarea
                    id="hb-request"
                    className="textarea"
                    value={form.request}
                    onChange={(e) => update('request', e.target.value)}
                    placeholder="Tell us about your event: timing, menu preferences, stage or decoration needs..."
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-gold" style={{ marginTop: 18 }} disabled={busy}>
                {busy ? 'Sending Request...' : 'Submit Booking Request'}
              </button>
              <p className="hint" style={{ marginTop: 10 }}>
                Bookings are reviewed by our admin team. You will get a confirmation call once approved.
              </p>
            </form>

            <aside className="stack" style={{ gap: 18 }}>
              <div className="card card-pad">
                <h3 style={{ marginBottom: 8 }}>Our Hall</h3>
                <img
                  src="/images/about.jpg"
                  alt="Royal Food Hub banquet hall"
                  style={{ borderRadius: 14, width: '100%', height: 190, objectFit: 'cover', marginBottom: 12 }}
                />
                <p className="muted small" style={{ lineHeight: 1.7 }}>
                  A spacious, air-conditioned hall for up to 500 guests with dedicated parking, stage,
                  sound system and custom desi / continental menus prepared by our kitchen team.
                </p>
                <ul className="stack" style={{ gap: 6, marginTop: 10, listStyle: 'none', padding: 0 }}>
                  <li className="small">✔ Wedding &amp; Mehndi setups</li>
                  <li className="small">✔ Birthday &amp; Aqeeqah gatherings</li>
                  <li className="small">✔ Corporate dinners with buffet menu</li>
                  <li className="small">✔ Free menu tasting for confirmed bookings</li>
                </ul>
              </div>

              {user && user.role === 'customer' && (
                <div className="card card-pad">
                  <h3 style={{ marginBottom: 10 }}>My Booking Requests</h3>
                  {loadingBookings ? (
                    <p className="muted small">Loading...</p>
                  ) : bookings.length === 0 ? (
                    <EmptyState title="No requests yet" text="Your sent booking requests will appear here with their status." />
                  ) : (
                    <div className="stack" style={{ gap: 10 }}>
                      {bookings.map((b) => (
                        <div key={b.id} className="delivery-box">
                          <div className="row-between">
                            <strong>{b.eventType}</strong>
                            <StatusBadge status={b.status} />
                          </div>
                          <div className="small muted" style={{ marginTop: 4 }}>
                            {b.eventDate} · {b.guests} guests · sent {dateTime(b.createdAt)}
                          </div>
                          {b.adminNote && <div className="small" style={{ marginTop: 6 }}>Admin note: {b.adminNote}</div>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {(!user || user.role !== 'customer') && (
                <div className="card card-pad">
                  <h3 style={{ marginBottom: 6 }}>Want to track your booking?</h3>
                  <p className="muted small">
                    <Link to="/login" style={{ color: 'var(--gold-dark)', fontWeight: 600 }}>Login</Link> as a customer before
                    booking and your requests will appear here with live status.
                  </p>
                </div>
              )}
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
