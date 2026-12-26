import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money, dateTime } from '../../api.js';
import { StatusBadge, Loader, Notice } from '../../components/StatusBadge.jsx';

// Admin overview: totals for orders, pending orders, completed orders and sales,
// plus the latest orders and a simple status summary.
export default function AdminOverview() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    api('/admin/overview')
      .then((res) => alive && setData(res))
      .catch((err) => alive && setError(err.message || 'Could not load dashboard.'));
    return () => {
      alive = false;
    };
  }, []);

  if (error) return <Notice type="error">{error}</Notice>;
  if (!data) return <Loader text="Loading dashboard..." />;

  const cards = [
    { label: 'Total Orders', value: data.totalOrders, note: `${data.activeOrders} in progress` },
    { label: 'Pending Orders', value: data.pendingOrders, note: 'Waiting for confirmation' },
    { label: 'Completed Orders', value: data.completedOrders, note: `${data.cancelledOrders} cancelled` },
    { label: 'Total Sales', value: money(data.totalSales), note: `Today: ${money(data.todaySales)}`, gold: true },
    { label: 'Expected Sales', value: money(data.expectedSales), note: 'All non-cancelled orders' },
    { label: 'Customers', value: data.totalCustomers, note: 'Registered customers' },
    { label: 'Food Items', value: data.totalFoods, note: `${data.totalCategories} categories` },
    { label: 'Pending Bookings', value: data.pendingBookings, note: `${data.activeDeliveries} active deliveries` }
  ];

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Dashboard Overview</h1>
          <p>Live summary of Royal Food Hub orders, deliveries and sales.</p>
        </div>
        <Link to="/admin/orders" className="btn btn-gold btn-sm">Manage Orders</Link>
      </div>

      <div className="grid grid-dash">
        {cards.map((c) => (
          <div key={c.label} className={`stat-card ${c.gold ? 'gold' : ''}`}>
            <div className="stat-label">{c.label}</div>
            <div className="stat-value">{c.value}</div>
            <div className="stat-note">{c.note}</div>
          </div>
        ))}
      </div>

      <div className="two-col" style={{ marginTop: 28 }}>
        <div className="panel">
          <div className="panel-head">
            <h3>Recent Orders</h3>
            <Link to="/admin/orders" className="small" style={{ color: 'var(--gold-dark)', fontWeight: 600 }}>View all →</Link>
          </div>
          {data.recentOrders.length === 0 ? (
            <p className="muted small">No orders yet. New customer orders will appear here.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentOrders.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <strong>{o.orderNumber}</strong>
                        <div className="small muted">{dateTime(o.createdAt)}</div>
                      </td>
                      <td>
                        {o.customerName}
                        <div className="small muted">{o.phone}</div>
                      </td>
                      <td>{money(o.total)}</td>
                      <td><StatusBadge status={o.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="stack" style={{ gap: 20 }}>
          <div className="panel">
            <div className="panel-head"><h3>Orders by Status</h3></div>
            <div className="stack" style={{ gap: 10 }}>
              {data.statusCounts.map((s) => (
                <div key={s.status} className="row-between">
                  <StatusBadge status={s.status} />
                  <strong>{s.count}</strong>
                </div>
              ))}
            </div>
          </div>
          <div className="panel">
            <div className="panel-head"><h3>Quick Links</h3></div>
            <div className="stack" style={{ gap: 8 }}>
              <Link to="/admin/orders" className="btn btn-outline btn-sm">🧾 Update Order Status</Link>
              <Link to="/admin/delivery" className="btn btn-outline btn-sm">🛵 Manage Delivery</Link>
              <Link to="/admin/bookings" className="btn btn-outline btn-sm">🎉 Hall Bookings</Link>
              <Link to="/admin/foods" className="btn btn-outline btn-sm">🍗 Food &amp; Prices</Link>
              <Link to="/admin/reports" className="btn btn-outline btn-sm">📈 Sales Reports</Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
