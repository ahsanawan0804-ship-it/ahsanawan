import { useEffect, useState } from 'react';
import { api, dateTime } from '../../api.js';
import { Loader, Notice, EmptyState, StatusBadge } from '../../components/StatusBadge.jsx';
import { useApp } from '../../context/AppContext.jsx';

// Hall booking management: view requests, approve, reject or update each booking
// with an admin note.
export default function AdminBookings() {
  const { showToast } = useApp();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notes, setNotes] = useState({});

  async function load() {
    setLoading(true);
    try {
      const res = await api('/admin/bookings');
      setBookings(res.bookings || []);
      const initial = {};
      (res.bookings || []).forEach((b) => {
        initial[b.id] = b.adminNote || '';
      });
      setNotes(initial);
      setError('');
    } catch (err) {
      setError(err.message || 'Could not load hall bookings.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function update(booking, status) {
    try {
      const res = await api(`/admin/bookings/${booking.id}`, {
        method: 'PATCH',
        body: { status, adminNote: (notes[booking.id] || '').trim() }
      });
      setBookings((list) => list.map((b) => (b.id === booking.id ? res.booking : b)));
      showToast(`Booking for ${booking.customerName} marked ${status}.`);
    } catch (err) {
      showToast(err.message || 'Could not update booking.', 'error');
    }
  }

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Hall Booking Requests</h1>
          <p>Approve or reject customer hall booking requests and send a note the customer will see.</p>
        </div>
      </div>

      <Notice type="error">{error}</Notice>

      {loading ? (
        <Loader text="Loading hall bookings..." />
      ) : bookings.length === 0 ? (
        <EmptyState title="No hall booking requests yet" text="Customer requests submitted from the Hall Booking page will appear here." />
      ) : (
        <div className="stack" style={{ gap: 14 }}>
          {bookings.map((b) => (
            <div key={b.id} className="card card-pad">
              <div className="row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <strong>{b.customerName}</strong> · {b.phone}
                  <div className="small muted">Requested {dateTime(b.createdAt)}</div>
                </div>
                <StatusBadge status={b.status} />
              </div>

              <div className="form-grid" style={{ marginTop: 12 }}>
                <div className="field">
                  <span className="label">Event Date</span>
                  <div className="small">{b.eventDate}</div>
                </div>
                <div className="field">
                  <span className="label">Event Type</span>
                  <div className="small">{b.eventType}</div>
                </div>
                <div className="field">
                  <span className="label">Number of Guests</span>
                  <div className="small">{b.guests}</div>
                </div>
                <div className="field">
                  <span className="label">Customer Email</span>
                  <div className="small">{b.email || '—'}</div>
                </div>
                <div className="field full">
                  <span className="label">Booking Request</span>
                  <div className="small">{b.message}</div>
                </div>
              </div>

              <div className="field" style={{ marginTop: 10 }}>
                <label className="label" htmlFor={`note-${b.id}`}>Admin Note (visible to customer)</label>
                <input
                  id={`note-${b.id}`}
                  className="input"
                  value={notes[b.id] || ''}
                  onChange={(e) => setNotes({ ...notes, [b.id]: e.target.value })}
                  placeholder="e.g. Confirmed for 7:00 PM, hall 2 reserved"
                />
              </div>

              <div className="row" style={{ gap: 8, marginTop: 12 }}>
                <button type="button" className="btn btn-gold btn-sm" onClick={() => update(b, 'Approved')}>Approve</button>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => update(b, 'Rejected')}>Reject</button>
                <button type="button" className="btn btn-dark btn-sm" onClick={() => update(b, 'Pending')}>Mark Pending</button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => update(b, b.status)}>Save Note</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
