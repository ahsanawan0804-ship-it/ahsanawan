import { useEffect, useState } from 'react';
import { api, dateTime } from '../../api.js';
import { Loader, Notice, EmptyState, StatusBadge } from '../../components/StatusBadge.jsx';
import { useApp } from '../../context/AppContext.jsx';

// Delivery management: assign a delivery person (rider) and move each delivery
// through Waiting -> Assigned -> Picked Up -> Out for Delivery -> Delivered.
// Tracking is simulated by the admin updates (no real GPS is connected).
export default function AdminDelivery() {
  const { showToast } = useApp();
  const [deliveries, setDeliveries] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('');

  async function load() {
    setLoading(true);
    try {
      const res = await api('/admin/deliveries');
      setDeliveries(res.deliveries || []);
      setStatuses(res.statuses || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Could not load deliveries.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function updateLocal(delivery) {
    setDeliveries((list) => list.map((d) => (d.id === delivery.id ? { ...d, ...delivery } : d)));
  }

  async function saveRider(d) {
    const riderName = window.prompt('Delivery person name:', d.riderName || '');
    if (riderName === null) return;
    const riderPhone = window.prompt('Delivery person phone:', d.riderPhone || '');
    if (riderPhone === null) return;
    if (!riderName.trim()) {
      showToast('Delivery person name is required to assign a delivery.', 'error');
      return;
    }
    try {
      const nextStatus = d.status === 'Waiting' ? 'Assigned' : d.status;
      const res = await api(`/admin/deliveries/${d.id}`, {
        method: 'PATCH',
        body: { riderName: riderName.trim(), riderPhone: riderPhone.trim(), status: nextStatus }
      });
      updateLocal(res.delivery);
      showToast(`${d.orderNumber} assigned to ${riderName.trim()}.`);
    } catch (err) {
      showToast(err.message || 'Could not assign delivery person.', 'error');
    }
  }

  async function setStatus(d, status) {
    if (status === 'Assigned' && !d.riderName) {
      showToast('Assign a delivery person first.', 'error');
      return;
    }
    try {
      const res = await api(`/admin/deliveries/${d.id}`, { method: 'PATCH', body: { status } });
      updateLocal(res.delivery);
      showToast(`${d.orderNumber} delivery is now "${status}".`);
    } catch (err) {
      showToast(err.message || 'Could not update delivery status.', 'error');
    }
  }

  const visible = filter ? deliveries.filter((d) => d.status === filter) : deliveries;

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Delivery Management</h1>
          <p>Simulated delivery tracking: assign a rider and update the delivery status as the order moves.</p>
        </div>
        <div className="chips">
          <button
            type="button"
            className={`chip ${filter === '' ? 'active' : ''}`}
            style={{ cursor: 'pointer', border: '1px solid var(--line)' }}
            onClick={() => setFilter('')}
          >
            All ({deliveries.length})
          </button>
          {statuses.map((s) => (
            <button
              key={s}
              type="button"
              className={`chip ${filter === s ? 'active' : ''}`}
              style={{ cursor: 'pointer', border: '1px solid var(--line)' }}
              onClick={() => setFilter(s)}
            >
              {s} ({deliveries.filter((d) => d.status === s).length})
            </button>
          ))}
        </div>
      </div>

      <Notice type="error">{error}</Notice>

      {loading ? (
        <Loader text="Loading deliveries..." />
      ) : visible.length === 0 ? (
        <EmptyState title="No deliveries found" text="Delivery orders will appear here once a customer places a delivery order." />
      ) : (
        <div className="stack" style={{ gap: 14 }}>
          {visible.map((d) => (
            <div key={d.id} className="card card-pad">
              <div className="row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <strong>{d.orderNumber}</strong> · {d.customerName}
                  <div className="small muted">
                    {d.phone} · {dateTime(d.createdAt)}
                  </div>
                </div>
                <div className="row" style={{ gap: 8 }}>
                  <StatusBadge status={d.status} />
                  {d.orderStatus && <StatusBadge status={d.orderStatus} />}
                </div>
              </div>

              <div className="form-grid" style={{ marginTop: 12 }}>
                <div className="field">
                  <span className="label">Delivery Address</span>
                  <div className="small">{d.address}</div>
                </div>
                <div className="field">
                  <span className="label">Order Details</span>
                  <div className="small">{d.orderSummary}</div>
                </div>
                <div className="field">
                  <span className="label">Assigned Delivery Person</span>
                  <div className="small">
                    {d.riderName ? `${d.riderName}${d.riderPhone ? ` · ${d.riderPhone}` : ''}` : 'Not assigned yet'}
                  </div>
                </div>
                <div className="field">
                  <span className="label">Delivery Status</span>
                  <div className="table-actions">
                    {statuses.map((s) => (
                      <button
                        key={s}
                        type="button"
                        className={`btn btn-sm ${d.status === s ? 'btn-gold' : 'btn-outline'}`}
                        onClick={() => setStatus(d, s)}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="row" style={{ gap: 8, marginTop: 12 }}>
                <button type="button" className="btn btn-dark btn-sm" onClick={() => saveRider(d)}>
                  {d.riderName ? 'Change Delivery Person' : 'Assign Delivery Person'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
