import { useEffect, useState } from 'react';
import { api, money, dateTime } from '../../api.js';
import { Loader, Notice, Modal, EmptyState, StatusBadge } from '../../components/StatusBadge.jsx';
import { useApp } from '../../context/AppContext.jsx';

// Order management: view all orders, filter by status, search, open an order,
// update the order status and payment status.
export default function AdminOrders() {
  const { showToast } = useApp();
  const [orders, setOrders] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [openOrder, setOpenOrder] = useState(null);
  const [busy, setBusy] = useState(false);
  // Message shown inside the order dialog after a status / payment update.
  const [note, setNote] = useState(null);

  async function load(filter = statusFilter, q = search) {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filter) params.set('status', filter);
      if (q.trim()) params.set('search', q.trim());
      const res = await api(`/admin/orders${params.toString() ? `?${params}` : ''}`);
      setOrders(res.orders || []);
      setStatuses(res.statuses || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Could not load orders.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load('', '');
  }, []);

  function applyFilter(value) {
    setStatusFilter(value);
    load(value, search);
  }

  function submitSearch(e) {
    e.preventDefault();
    load(statusFilter, search);
  }

  async function updateStatus(order, status) {
    setBusy(true);
    try {
      const res = await api(`/admin/orders/${order.id}/status`, { method: 'PATCH', body: { status } });
      setOrders((list) => list.map((o) => (o.id === order.id ? res.order : o)));
      setOpenOrder(res.order);
      setNote({ text: `${order.orderNumber} marked ${status}.`, type: 'success' });
      showToast(`${order.orderNumber} marked ${status}.`);
    } catch (err) {
      const message = err.message || 'Could not update status.';
      setNote({ text: message, type: 'error' });
      showToast(message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function updatePayment(order, paymentStatus) {
    setBusy(true);
    try {
      const res = await api(`/admin/orders/${order.id}/payment`, { method: 'PATCH', body: { paymentStatus } });
      setOrders((list) => list.map((o) => (o.id === order.id ? res.order : o)));
      setOpenOrder(res.order);
      setNote({ text: `${order.orderNumber} payment marked ${paymentStatus}.`, type: 'success' });
      showToast(`${order.orderNumber} payment marked ${paymentStatus}.`);
    } catch (err) {
      const message = err.message || 'Could not update payment.';
      setNote({ text: message, type: 'error' });
      showToast(message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Order Management</h1>
          <p>Confirm, prepare, dispatch and complete customer orders. Customers see every status change.</p>
        </div>
      </div>

      <Notice type="error">{error}</Notice>

      <div className="card card-pad" style={{ marginBottom: 18 }}>
        <div className="search-bar">
          <input
            className="input"
            placeholder="Search by order number, customer name or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select className="select" style={{ maxWidth: 220 }} value={statusFilter} onChange={(e) => applyFilter(e.target.value)}>
            <option value="">All Statuses</option>
            {statuses.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button type="button" className="btn btn-dark" onClick={submitSearch}>Search</button>
        </div>
      </div>

      {loading ? (
        <Loader text="Loading orders..." />
      ) : orders.length === 0 ? (
        <EmptyState title="No orders found" text="New customer orders will appear here as soon as they are placed." />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order No.</th>
                <th>Customer</th>
                <th>Type</th>
                <th>Items</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>
                    <strong>{o.orderNumber}</strong>
                    <div className="small muted">{dateTime(o.createdAt)}</div>
                  </td>
                  <td>
                    {o.customerName}
                    <div className="small muted">{o.phone}</div>
                  </td>
                  <td style={{ textTransform: 'capitalize' }}>{o.orderType}</td>
                  <td>{o.items.reduce((n, i) => n + i.quantity, 0)}</td>
                  <td><strong>{money(o.total)}</strong></td>
                  <td><StatusBadge status={o.paymentStatus} /></td>
                  <td><StatusBadge status={o.status} /></td>
                  <td>
                    <button type="button" className="btn btn-dark btn-sm" onClick={() => { setNote(null); setOpenOrder(o); }}>Manage</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {openOrder && (
        <Modal title={`Order ${openOrder.orderNumber}`} onClose={() => { setNote(null); setOpenOrder(null); }}>
          <div className="stack" style={{ gap: 14 }}>
            {note && (
              <div className={note.type === 'error' ? 'form-error' : 'form-success'} role="status" data-testid="order-action-note">
                {note.text}
              </div>
            )}
            <div className="delivery-box">
              <div className="row-between">
                <strong>{openOrder.customerName}</strong>
                <StatusBadge status={openOrder.status} />
              </div>
              <div className="small muted" style={{ marginTop: 4 }}>
                {openOrder.phone} · {openOrder.orderType === 'pickup' ? 'Pickup' : 'Delivery'} · {dateTime(openOrder.createdAt)}
              </div>
              {openOrder.orderType === 'delivery' && (
                <div className="small" style={{ marginTop: 4 }}>Address: {openOrder.deliveryAddress}</div>
              )}
              {openOrder.notes && <div className="small" style={{ marginTop: 4 }}>Notes: {openOrder.notes}</div>}
              <div className="small muted" style={{ marginTop: 4 }}>
                Invoice {openOrder.invoiceNumber} · Payment: <StatusBadge status={openOrder.paymentStatus} />
              </div>
            </div>

            <div>
              <h4 style={{ marginBottom: 6 }}>Items</h4>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Food</th>
                      <th>Qty</th>
                      <th>Price</th>
                      <th>Line Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {openOrder.items.map((it) => (
                      <tr key={it.foodId}>
                        <td>{it.name}</td>
                        <td>{it.quantity}</td>
                        <td>{money(it.price)}</td>
                        <td>{money(it.lineTotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="summary-row" style={{ marginTop: 8 }}><span>Subtotal</span><span>{money(openOrder.subtotal)}</span></div>
              <div className="summary-row"><span>GST ({Math.round(openOrder.gstRate * 100)}%)</span><span>{money(openOrder.gst)}</span></div>
              <div className="summary-row"><span>Delivery Charges</span><span>{money(openOrder.deliveryFee)}</span></div>
              <div className="summary-total"><span>Grand Total</span><span>{money(openOrder.total)}</span></div>
            </div>

            <div>
              <h4 style={{ marginBottom: 6 }}>Update Order Status</h4>
              <div className="chips">
                {statuses.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`chip ${openOrder.status === s ? 'active' : ''}`}
                    style={{ cursor: 'pointer', border: '1px solid var(--line)' }}
                    disabled={busy}
                    onClick={() => updateStatus(openOrder, s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <p className="hint" style={{ marginTop: 8 }}>
                Setting the status to "Out for Delivery" or "Delivered" also updates the delivery record.
              </p>
            </div>

            <div>
              <h4 style={{ marginBottom: 6 }}>Payment Status</h4>
              <div className="chips">
                {[
                  'Paid (Cash on Delivery)',
                  'Pending (Cash on Delivery)',
                  'Paid (Demo Payment)',
                  'Paid (Bank Transfer)',
                  'Cancelled (Not Charged)'
                ].map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`chip ${openOrder.paymentStatus === p ? 'active' : ''}`}
                    style={{ cursor: 'pointer', border: '1px solid var(--line)' }}
                    disabled={busy}
                    onClick={() => updatePayment(openOrder, p)}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h4 style={{ marginBottom: 6 }}>Status History</h4>
              <div className="stack" style={{ gap: 4 }}>
                {(openOrder.statusHistory || []).map((h, idx) => (
                  <div key={idx} className="small muted">
                    {dateTime(h.at)} — {h.status}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
