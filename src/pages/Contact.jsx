import { useState } from 'react';
import { api } from '../api.js';
import { Notice } from '../components/StatusBadge.jsx';

// Contact page: shows restaurant details and saves a contact message for the admin.
export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [sending, setSending] = useState(false);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function send(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!form.name.trim() || !form.message.trim()) {
      setError('Please enter your name and message.');
      return;
    }
    setSending(true);
    try {
      await api('/messages', { method: 'POST', body: form, token: '' });
      setSuccess('Thank you! Your message has been sent to our team. We will reply soon.');
      setForm({ name: '', email: '', phone: '', message: '' });
    } catch (err) {
      setError(err.message || 'Message could not be sent.');
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <p className="eyebrow" style={{ color: 'var(--gold)' }}>Get In Touch</p>
          <h1>Contact Us</h1>
          <p>Questions about your order, a family deal or hall booking? Send us a message.</p>
        </div>
      </section>

      <section className="section-tight section-cream">
        <div className="container two-col">
          <div className="card card-pad">
            <h3>Send A Message</h3>
            <Notice>{error}</Notice>
            <Notice type="success">{success}</Notice>
            <form onSubmit={send} className="form-grid">
              <div className="field">
                <label className="label" htmlFor="contact-name">Your Name *</label>
                <input
                  id="contact-name"
                  className="input"
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                  placeholder="Ali Hassan"
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="contact-email">Email</label>
                <input
                  id="contact-email"
                  className="input"
                  type="email"
                  value={form.email}
                  onChange={(e) => update('email', e.target.value)}
                  placeholder="ali@example.com"
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="contact-phone">Phone Number</label>
                <input
                  id="contact-phone"
                  className="input"
                  value={form.phone}
                  onChange={(e) => update('phone', e.target.value)}
                  placeholder="0300-1234567"
                />
              </div>
              <div className="field full">
                <label className="label" htmlFor="contact-message">Message *</label>
                <textarea
                  id="contact-message"
                  className="textarea"
                  value={form.message}
                  onChange={(e) => update('message', e.target.value)}
                  placeholder="Write your question or feedback here..."
                />
              </div>
              <div className="field full">
                <button type="submit" className="btn btn-gold" disabled={sending}>
                  {sending ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            </form>
          </div>

          <div className="stack">
            <div className="card card-pad">
              <h3>Restaurant Details</h3>
              <p className="muted mb-0">
                <strong style={{ color: 'var(--text)' }}>Address</strong><br />
                Main Boulevard, Garden Town, Lahore, Pakistan
              </p>
              <hr className="divider" />
              <p className="muted mb-0">
                <strong style={{ color: 'var(--text)' }}>Phone</strong><br />
                0300-1234567
              </p>
              <hr className="divider" />
              <p className="muted mb-0">
                <strong style={{ color: 'var(--text)' }}>Email</strong><br />
                hello@royalfoodhub.pk
              </p>
              <hr className="divider" />
              <p className="muted mb-0">
                <strong style={{ color: 'var(--text)' }}>Opening Hours</strong><br />
                Monday – Sunday, 11:00 AM to 12:00 AM
              </p>
            </div>
            <div className="card card-pad">
              <h3>Booking A Hall</h3>
              <p className="muted">For events, weddings and family dinners please use our hall booking form so we can confirm availability.</p>
              <a href="/hall-booking" className="btn btn-outline btn-sm">Go To Hall Booking</a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
