import { useEffect, useState } from 'react';
import { api, money } from '../../api.js';
import { Loader, Notice, EmptyState } from '../../components/StatusBadge.jsx';

// Reports and sales summary: total sales, daily sales, top items, category sales,
// payment summary and order status counts.
export default function AdminReports() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    api('/admin/reports')
      .then((res) => alive && setReport(res))
      .catch((err) => alive && setError(err.message || 'Could not load reports.'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  if (loading) return <Loader text="Loading sales reports..." />;
  if (error) return <Notice type="error">{error}</Notice>;
  if (!report) return <EmptyState title="No report data" text="Sales reports appear after orders are placed." />;

  const {
    totalOrders = 0,
    cancelledOrders = 0,
    deliveredOrders = 0,
    totalSales = 0,
    deliveredSales = 0,
    averageOrderValue = 0,
    dailySales = [],
    topItems = [],
    categorySales = [],
    paymentSummary = [],
    statusCounts = []
  } = report;

  const maxDaily = Math.max(1, ...dailySales.map((d) => d.sales));

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Reports &amp; Sales Summary</h1>
          <p>Simple business overview calculated from all orders saved in the database.</p>
        </div>
      </div>

      <div className="grid grid-4" style={{ marginBottom: 22 }}>
        <div className="card stat-card">
          <span className="stat-label">Total Orders</span>
          <span className="stat-value">{totalOrders}</span>
        </div>
        <div className="card stat-card">
          <span className="stat-label">Delivered Orders</span>
          <span className="stat-value">{deliveredOrders}</span>
        </div>
        <div className="card stat-card">
          <span className="stat-label">Cancelled Orders</span>
          <span className="stat-value">{cancelledOrders}</span>
        </div>
        <div className="card stat-card">
          <span className="stat-label">Average Order Value</span>
          <span className="stat-value">{money(averageOrderValue)}</span>
        </div>
        <div className="card stat-card">
          <span className="stat-label">Total Sales (Excl. Cancelled)</span>
          <span className="stat-value">{money(totalSales)}</span>
        </div>
        <div className="card stat-card">
          <span className="stat-label">Delivered Sales</span>
          <span className="stat-value">{money(deliveredSales)}</span>
        </div>
      </div>

      <div className="grid grid-2" style={{ gap: 18, alignItems: 'start' }}>
        <div className="card card-pad">
          <h3 style={{ marginBottom: 12 }}>Daily Sales</h3>
          {dailySales.length === 0 ? (
            <p className="muted small">No sales recorded yet.</p>
          ) : (
            <div className="bar-list">
              {dailySales.map((d) => (
                <div key={d.date} className="bar-row">
                  <span className="small" style={{ width: 92 }}>{d.date}</span>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${Math.max(4, (d.sales / maxDaily) * 100)}%` }} />
                  </div>
                  <span className="small" style={{ width: 120, textAlign: 'right' }}>
                    {money(d.sales)} <span className="muted">({d.orders})</span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card card-pad">
          <h3 style={{ marginBottom: 12 }}>Top Selling Items</h3>
          {topItems.length === 0 ? (
            <p className="muted small">No items sold yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Food</th>
                    <th>Qty Sold</th>
                    <th>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {topItems.map((it) => (
                    <tr key={it.name}>
                      <td>{it.name}</td>
                      <td>{it.quantity}</td>
                      <td>{money(it.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card card-pad">
          <h3 style={{ marginBottom: 12 }}>Sales by Category</h3>
          {categorySales.length === 0 ? (
            <p className="muted small">No category sales yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Qty</th>
                    <th>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {categorySales.map((c) => (
                    <tr key={c.category}>
                      <td>{c.category}</td>
                      <td>{c.quantity}</td>
                      <td>{money(c.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card card-pad">
          <h3 style={{ marginBottom: 12 }}>Payment Summary</h3>
          {paymentSummary.length === 0 ? (
            <p className="muted small">No payments recorded yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Payment Status</th>
                    <th>Orders</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {paymentSummary.map((p) => (
                    <tr key={p.paymentStatus}>
                      <td>{p.paymentStatus}</td>
                      <td>{p.count}</td>
                      <td>{money(p.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card card-pad">
          <h3 style={{ marginBottom: 12 }}>Orders by Status</h3>
          {statusCounts.length === 0 ? (
            <p className="muted small">No orders yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Status</th>
                    <th>Orders</th>
                  </tr>
                </thead>
                <tbody>
                  {statusCounts.map((s) => (
                    <tr key={s.status}>
                      <td>{s.status}</td>
                      <td>{s.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
