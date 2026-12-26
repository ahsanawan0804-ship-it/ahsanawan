import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, money, dateTime } from '../api.js';
import { StatusBadge, Loader, Notice } from '../components/StatusBadge.jsx';

// Receipt page: shows the full bill after an order is placed.
// Includes Print Bill and Download Receipt buttons.
export default function Receipt() {
  const { orderNumber } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api(`/orders/${encodeURIComponent(orderNumber)}/receipt`)
      .then((res) => {
        if (alive) {
          setData(res);
          setError('');
        }
      })
      .catch((err) => alive && setError(err.message || 'Receipt could not be loaded.'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [orderNumber]);

  if (loading) return <div className="page-loader"><Loader label="Loading receipt..." /></div>;

  if (error || !data) {
    return (
      <section className="section-cream section-tight">
        <div className="container" style={{ maxWidth: 640 }}>
          <div className="card card-pad">
            <Notice>{error || 'Receipt not found.'}</Notice>
            <p className="muted">
              Receipts are private. Please login with the account that placed the order, or contact the restaurant.
            </p>
            <div className="row">
              <Link to="/login" className="btn btn-gold">Customer Login</Link>
              <Link to="/track" className="btn btn-outline">Track An Order</Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const order = data.order;
  const restaurant = data.restaurant || {};
  const delivery = data.delivery;

  function printBill() {
    window.print();
  }

  function downloadReceipt() {
    const lines = [];
    lines.push('==============================================');
    lines.push(`        ${(restaurant.restaurantName || 'ROYAL FOOD HUB').toUpperCase()}`);
    lines.push('   Restaurant Management & Online Food Ordering');
    lines.push('==============================================');
    lines.push(`Invoice Number : ${order.invoiceNumber || '-'}`);
    lines.push(`Order Number   : ${order.orderNumber}`);
    lines.push(`Order Date     : ${dateTime(order.createdAt)}`);
    lines.push('----------------------------------------------');
    lines.push(`Customer Name  : ${order.customerName}`);
    lines.push(`Phone Number   : ${order.phone || '-'}`);
    lines.push(`Order Type     : ${order.orderType === 'pickup' ? 'Takeaway Pickup' : 'Home Delivery'}`);
    if (order.orderType === 'delivery') lines.push(`Address        : ${order.deliveryAddress || '-'}`);
    lines.push('----------------------------------------------');
    lines.push('ITEM                                QTY   PRICE      TOTAL');
    order.items.forEach((it) => {
      const name = it.name.length > 32 ? it.name.slice(0, 32) : it.name;
      lines.push(
        `${name.padEnd(34)} ${String(it.quantity).padStart(5)} ${money(it.price).padStart(10)} ${money(it.lineTotal).padStart(10)}`
      );
    });
    lines.push('----------------------------------------------');
    lines.push(`Food Subtotal                         ${money(order.subtotal).padStart(12)}`);
    lines.push(`GST (${Math.round((order.gstRate || 0.16) * 100)}%)                              ${money(order.gst).padStart(12)}`);
    lines.push(`Delivery Charges                      ${money(order.deliveryFee || 0).padStart(12)}`);
    lines.push(`GRAND TOTAL                           ${money(order.total).padStart(12)}`);
    lines.push('----------------------------------------------');
    lines.push(`Order Status   : ${order.status}`);
    lines.push(`Payment        : ${String(order.paymentMethod || '').replace(/_/g, ' ')} (${order.paymentStatus})`);
    if (delivery) lines.push(`Rider          : ${delivery.riderName || 'Not assigned yet'}`);
    lines.push('==============================================');
    lines.push('       Thank you for ordering from Royal Food Hub!');
    lines.push('==============================================');

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Royal-Food-Hub-Receipt-${order.orderNumber}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <section className="page-banner no-print">
        <div className="container">
          <p className="eyebrow" style={{ color: 'var(--gold)' }}>Thank You</p>
          <h1>Order Placed Successfully</h1>
          <p>
            Your order <strong style={{ color: 'var(--gold)' }}>{order.orderNumber}</strong> has been received by the restaurant.
          </p>
        </div>
      </section>

      <section className="section-tight section-cream">
        <div className="container" style={{ maxWidth: 820 }}>
          <div className="card card-pad" id="receipt-card">
            <div className="receipt-head">
              <div>
                <h2 style={{ marginBottom: 2 }}>ROYAL FOOD HUB</h2>
                <p className="muted small">Restaurant Management &amp; Online Food Ordering</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="small muted">Invoice Number</div>
                <strong data-testid="receipt-invoice">{order.invoiceNumber}</strong>
              </div>
            </div>

            <hr className="divider" />

            <div className="receipt-meta">
              <div>
                <span className="small muted">Order Number</span>
                <strong data-testid="receipt-order-number">{order.orderNumber}</strong>
              </div>
              <div>
                <span className="small muted">Customer Name</span>
                <strong>{order.customerName}</strong>
              </div>
              <div>
                <span className="small muted">Phone Number</span>
                <strong>{order.phone || '—'}</strong>
              </div>
              <div>
                <span className="small muted">Order Date</span>
                <strong>{dateTime(order.createdAt)}</strong>
              </div>
              <div>
                <span className="small muted">Order Type</span>
                <strong>{order.orderType === 'pickup' ? 'Takeaway Pickup' : 'Home Delivery'}</strong>
              </div>
              <div>
                <span className="small muted">Order Status</span>
                <span><StatusBadge status={order.status} /></span>
              </div>
              {order.orderType === 'delivery' && (
                <div className="full">
                  <span className="small muted">Delivery Address</span>
                  <strong>{order.deliveryAddress}</strong>
                </div>
              )}
            </div>

            <div className="table-wrap" style={{ marginTop: 18 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Food Item</th>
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
              <div className="summary-row">
                <span>Food Price (Subtotal)</span>
                <strong>{money(order.subtotal)}</strong>
              </div>
              <div className="summary-row">
                <span>GST ({Math.round((order.gstRate || 0.16) * 100)}%)</span>
                <strong data-testid="receipt-gst">{money(order.gst)}</strong>
              </div>
              <div className="summary-row">
                <span>Delivery Charges</span>
                <strong data-testid="receipt-delivery">{money(order.deliveryFee || 0)}</strong>
              </div>
              <div className="summary-row summary-total">
                <span>Final Amount</span>
                <strong data-testid="receipt-total">{money(order.total)}</strong>
              </div>
            </div>

            <p className="hint" style={{ marginTop: 14 }}>
              Payment: {String(order.paymentMethod || '').replace(/_/g, ' ')} — status{' '}
              <strong>{order.paymentStatus}</strong>. Demo payment status is used unless a real payment provider is
              connected.
            </p>
          </div>

          <div className="row no-print" style={{ marginTop: 18, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-gold" onClick={printBill}>🖨️ Print Bill</button>
            <button type="button" className="btn btn-dark" onClick={downloadReceipt}>⬇️ Download Receipt</button>
            <Link to={`/track?order=${encodeURIComponent(order.orderNumber)}`} className="btn btn-outline">
              Track This Order
            </Link>
            <Link to="/menu" className="btn btn-ghost">Order More Food</Link>
          </div>
        </div>
      </section>
    </>
  );
}
