import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, money, dateTime } from '../api.js';
import { StatusBadge, Loader, Notice } from '../components/StatusBadge.jsx';

const STEPS = ['Pending', 'Confirmed', 'Preparing', 'Ready', 'Out for Delivery', 'Delivered'];

// Order tracking page: customer enters the order number and sees live progress.
// The statuses are updated by the admin dashboard (simulated tracking, not GPS).
export default function Track() {
  const [params, setParams] = useSearchParams();
  const initialOrder = params.get('order') || '';
  const [input, setInput] = useState(initialOrder);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (num) => {
    const number = String(num || '').trim();
    if (!number) return;
    setLoading(true);
    setError('');
    try {
      const res = await api(`/orders/track/${encodeURIComponent(number.toUpperCase())}`);
      setData(res);
    } catch (err) {
      setData(null);
      setError(err.message || 'Order not found. Please check the order number.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialOrder) load(initialOrder);
  }, [initialOrder, load]);

  function submit(e) {
    e.preventDefault();
    const number = input.trim();
    if (!number) return;
    setParams({ order: number.toUpperCase() }, { replace: true });
    if (number.toUpperCase() === initialOrder.toUpperCase()) load(number);
  }

  const order = data?.order;
  const delivery = data?.delivery;
  const cancelled = order?.status === 'Cancelled';
  const currentIndex = order ? STEPS.indexOf(order.status) : -1;

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <p className="eyebrow" style={{ color: 'var(--gold)' }}>Order Status</p>
          <h1>Track Your Order</h1>
          <p>Enter your order number (for example RFH-1001) to see the latest status.</p>
        </div>
      </section>

      <section className="section-tight section-cream">
        <div className="container" style={{ maxWidth: 860 }}>
          <form className="card card-pad track-form" onSubmit={submit}>
            <div className="field" style={{ flex: 1 }}>
              <label className="label" htmlFor="track-number">Order Number</label>
              <input
                id="track-number"
                className="input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="e.g. RFH-1001"
              />
            </div>
            <button type="submit" className="btn btn-gold" disabled={loading}>
              {loading ? 'Checking...' : 'Track Order'}
            </button>
          </form>

          {error && <Notice>{error}</Notice>}
          {loading && <Loader label="Checking your order..." />}

          {order && !loading && (
            <div className="stack" style={{ gap: 18 }}>
              <div className="card card-pad">
                <div className="row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <span className="small muted">Order Number</span>
                    <h2 style={{ marginBottom: 0 }}>{order.orderNumber}</h2>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <StatusBadge status={order.status} />
                    <div className="small muted" style={{ marginTop: 6 }}>Placed on {dateTime(order.createdAt)}</div>
                  </div>
                </div>

                <hr className="divider" style={{ margin: '16px 0' }} />

                {cancelled ? (
                  <Notice type="error">This order was cancelled. Please contact the restaurant or place a new order.</Notice>
                ) : (
                  <ol className="timeline">
                    {STEPS.map((step, i) => (
                      <li
                        key={step}
                        className={`timeline-step ${i < currentIndex ? 'done' : ''} ${i === currentIndex ? 'current' : ''}`}
                      >
                        <span className="dot">{i < currentIndex ? '✓' : i + 1}</span>
                        <span className="timeline-label">{step}</span>
                      </li>
                    ))}
                  </ol>
                )}

                {delivery && !cancelled && (
                  <div className="delivery-box" style={{ marginTop: 18 }}>
                    <h4 style={{ marginBottom: 6 }}>Delivery Progress</h4>
                    <div className="summary-row">
                      <span>Delivery Status</span>
                      <strong><StatusBadge status={delivery.status} /></strong>
                    </div>
                    <div className="summary-row">
                      <span>Assigned Rider</span>
                      <strong>{delivery.riderName || 'Not assigned yet'}</strong>
                    </div>
                    {delivery.riderPhone && (
                      <div className="summary-row">
                        <span>Rider Phone</span>
                        <strong>{delivery.riderPhone}</strong>
                      </div>
                    )}
                    <p className="hint" style={{ marginTop: 8 }}>
                      Tracking statuses are updated from the restaurant admin dashboard (simulated tracking, no GPS).
                    </p>
                  </div>
                )}
              </div>

              <div className="card card-pad">
                <h3 style={{ marginBottom: 10 }}>Order Summary</h3>
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th className="right">Price</th>
                        <th className="center">Qty</th>
                        <th className="right">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {order.items.map((it) => (
                        <tr key={it.foodId}>
                          <td>{it.name}</td>
                          <td className="right">{money(it.price)}</td>
                          <td className="center">{it.quantity}</td>
                          <td className="right">{money(it.lineTotal)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="receipt-totals">
                  <div className="summary-row"><span>Subtotal</span><strong>{money(order.subtotal)}</strong></div>
                  <div className="summary-row"><span>GST</span><strong>{money(order.gst)}</strong></div>
                  <div className="summary-row"><span>Delivery</span><strong>{money(order.deliveryFee || 0)}</strong></div>
                  <div className="summary-row summary-total"><span>Grand Total</span><strong>{money(order.total)}</strong></div>
                </div>
                <div className="row" style={{ marginTop: 12 }}>
                  <Link to="/login" state={{ from: '/account' }} className="btn btn-outline btn-sm">
                    Login To View Full Receipt
                  </Link>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => load(order.orderNumber)}>
                    Refresh Status
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
