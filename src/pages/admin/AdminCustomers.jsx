import { useEffect, useState } from 'react';
import { api, money, dateTime } from '../../api.js';
import { Loader, Notice, Modal, EmptyState, StatusBadge } from '../../components/StatusBadge.jsx';

// Customer management: list all registered customers with their order counts and
// total spending, and open a customer to see their full order history.
export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null); // { customer, orders }
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    let alive = true;
    api('/admin/customers')
      .then((res) => alive && setCustomers(res.customers || []))
      .catch((err) => alive && setError(err.message || 'Could not load customers.'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  async function openCustomer(c) {
    setSelected({ customer: c, orders: [] });
    setLoadingDetail(true);
    try {
      const res = await api(`/admin/customers/${c.id}`);
      setSelected(res);
    } catch (err) {
      setError(err.message || 'Could not load customer details.');
      setSelected(null);
    } finally {
      setLoadingDetail(false);
    }
  }

  const q = search.trim().toLowerCase();
  const visible = customers.filter(
    (c) =>
      !q ||
      c.fullName.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.includes(q)
  );

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Customer Management</h1>
          <p>Registered customer records, contact details and order history.</p>
        </div>
      </div>

      <Notice type="error">{error}</Notice>

      <div className="card card-pad" style={{ marginBottom: 18 }}>
        <div className="search-bar">
          <input
            className="input"
            placeholder="Search by name, email or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <Loader text="Loading customers..." />
      ) : visible.length === 0 ? (
        <EmptyState title="No customers found" text="Customers who register on the website will appear here." />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone</th>
                <th>Address</th>
                <th>Orders</th>
                <th>Total Spent</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong>{c.fullName}</strong>
                    <div className="small muted">{c.email}</div>
                  </td>
                  <td>{c.phone}</td>
                  <td className="small" style={{ maxWidth: 200 }}>{c.address}</td>
                  <td>{c.orderCount}</td>
                  <td><strong>{money(c.totalSpent)}</strong></td>
                  <td>
                    <button type="button" className="btn btn-dark btn-sm" onClick={() => openCustomer(c)}>View</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <Modal title={selected.customer.fullName} onClose={() => setSelected(null)}>
          <div className="delivery-box" style={{ marginBottom: 14 }}>
            <div className="small"><strong>Email:</strong> {selected.customer.email}</div>
            <div className="small"><strong>Phone:</strong> {selected.customer.phone}</div>
            <div className="small"><strong>Address:</strong> {selected.customer.address}</div>
            <div className="small"><strong>Registered:</strong> {dateTime(selected.customer.createdAt)}</div>
            <div className="small"><strong>Orders:</strong> {selected.customer.orderCount} · <strong>Total spent:</strong> {money(selected.customer.totalSpent)}</div>
          </div>

          <h4 style={{ marginBottom: 8 }}>Order History</h4>
          {loadingDetail ? (
            <Loader text="Loading orders..." />
          ) : selected.orders.length === 0 ? (
            <p className="muted small">This customer has not placed any orders yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Date</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {selected.orders.map((o) => (
                    <tr key={o.id}>
                      <td><strong>{o.orderNumber}</strong></td>
                      <td className="small">{dateTime(o.createdAt)}</td>
                      <td>{money(o.total)}</td>
                      <td><StatusBadge status={o.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
