import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, money } from '../api.js';
import { useApp } from '../context/AppContext.jsx';
import { Notice } from '../components/StatusBadge.jsx';

// Checkout page: confirms customer details, order type and payment method,
// then places the order and opens the generated receipt.
export default function Checkout() {
  const { cart, cartSubtotal, user, checkingAuth, clearCart, showToast } = useApp();
  const navigate = useNavigate();
  const [settings, setSettings] = useState({ gstRate: 0.16, deliveryFee: 150 });
  const [orderType, setOrderType] = useState('delivery');
  const [paymentMethod, setPaymentMethod] = useState('cash_on_delivery');
  const [form, setForm] = useState({ phone: '', deliveryAddress: '', notes: '' });
  const [error, setError] = useState('');
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    let alive = true;
    api('/settings')
      .then((s) => alive && setSettings(s))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Prefill phone and address from the customer profile.
  useEffect(() => {
    if (user && user.role === 'customer') {
      setForm((f) => ({
        ...f,
        phone: f.phone || user.phone || '',
        deliveryAddress: f.deliveryAddress || user.address || ''
      }));
    }
  }, [user]);

  const gst = Math.round(cartSubtotal * settings.gstRate * 100) / 100;
  const deliveryFee = orderType === 'delivery' ? settings.deliveryFee : 0;
  const total = Math.round((cartSubtotal + gst + deliveryFee) * 100) / 100;

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function placeOrder(e) {
    e.preventDefault();
    setError('');

    if (cart.length === 0) {
      setError('Your cart is empty. Please add food before placing an order.');
      return;
    }
    if (form.phone.trim().length < 10) {
      setError('Please enter a valid phone number (at least 10 digits).');
      return;
    }
    if (orderType === 'delivery' && form.deliveryAddress.trim().length < 10) {
      setError('Please enter your full delivery address.');
      return;
    }

    setPlacing(true);
    try {
      const res = await api('/orders', {
        method: 'POST',
        body: {
          items: cart.map((i) => ({ foodId: i.foodId, quantity: i.quantity })),
          orderType,
          deliveryAddress: form.deliveryAddress,
          phone: form.phone,
          paymentMethod,
          notes: form.notes
        }
      });
      clearCart();
      showToast(`Order ${res.order.orderNumber} placed successfully!`);
      navigate(`/receipt/${res.order.orderNumber}`);
    } catch (err) {
      setError(err.message || 'Order could not be placed. Please try again.');
    } finally {
      setPlacing(false);
    }
  }

  if (checkingAuth) return <div className="page-loader">Checking your account...</div>;

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <p className="eyebrow" style={{ color: 'var(--gold)' }}>Almost Done</p>
          <h1>Checkout</h1>
          <p>Confirm your details, choose delivery or pickup, and place your order.</p>
        </div>
      </section>

      <section className="section-tight section-cream">
        <div className="container">
          {!user && (
            <div className="card card-pad" style={{ maxWidth: 620, margin: '0 auto', textAlign: 'center' }}>
              <h3>Please login to place your order</h3>
              <p className="muted">
                Your cart is saved. Login with your account or create a new one to continue to checkout.
              </p>
              <div className="row" style={{ justifyContent: 'center' }}>
                <Link to="/login" state={{ from: '/checkout' }} className="btn btn-gold">Login</Link>
                <Link to="/register" className="btn btn-outline">Create Account</Link>
              </div>
            </div>
          )}

          {user && user.role !== 'customer' && (
            <div className="card card-pad" style={{ maxWidth: 620, margin: '0 auto', textAlign: 'center' }}>
              <h3>Admin account detected</h3>
              <p className="muted">Only customer accounts can place food orders. Please login with a customer account.</p>
              <Link to="/admin" className="btn btn-dark">Go To Admin Dashboard</Link>
            </div>
          )}

          {user && user.role === 'customer' && (
            <div className="checkout-grid">
              <form className="card card-pad" onSubmit={placeOrder}>
                <h3 style={{ marginBottom: 12 }}>Customer Details</h3>
                <Notice>{error}</Notice>

                <div className="form-grid">
                  <div className="field">
                    <label className="label">Customer Name</label>
                    <input className="input" value={user.fullName} readOnly aria-readonly="true" />
                  </div>
                  <div className="field">
                    <label className="label" htmlFor="co-phone">Phone Number *</label>
                    <input
                      id="co-phone"
                      className="input"
                      value={form.phone}
                      onChange={(e) => update('phone', e.target.value)}
                      placeholder="0300-1234567"
                    />
                  </div>
                </div>

                <div className="field" style={{ marginTop: 18 }}>
                  <span className="label">How would you like to receive your order?</span>
                  <div className="radio-row" style={{ marginTop: 6 }}>
                    <label className={`radio-card ${orderType === 'delivery' ? 'selected' : ''}`}>
                      <input
                        type="radio"
                        name="orderType"
                        value="delivery"
                        checked={orderType === 'delivery'}
                        onChange={() => setOrderType('delivery')}
                      />
                      <span>
                        <strong>Home Delivery</strong>
                        <span>Delivered to your address ({money(settings.deliveryFee)} charge)</span>
                      </span>
                    </label>
                    <label className={`radio-card ${orderType === 'pickup' ? 'selected' : ''}`}>
                      <input
                        type="radio"
                        name="orderType"
                        value="pickup"
                        checked={orderType === 'pickup'}
                        onChange={() => setOrderType('pickup')}
                      />
                      <span>
                        <strong>Takeaway Pickup</strong>
                        <span>Collect from the restaurant (no delivery charge)</span>
                      </span>
                    </label>
                  </div>
                </div>

                {orderType === 'delivery' && (
                  <div className="field" style={{ marginTop: 18 }}>
                    <label className="label" htmlFor="co-address">Delivery Address *</label>
                    <textarea
                      id="co-address"
                      className="textarea"
                      value={form.deliveryAddress}
                      onChange={(e) => update('deliveryAddress', e.target.value)}
                      placeholder="House number, street, area, city"
                    />
                  </div>
                )}

                <div className="field" style={{ marginTop: 18 }}>
                  <span className="label">Payment Method</span>
                  <div className="radio-row" style={{ marginTop: 6 }}>
                    <label className={`radio-card ${paymentMethod === 'cash_on_delivery' ? 'selected' : ''}`}>
                      <input
                        type="radio"
                        name="payment"
                        value="cash_on_delivery"
                        checked={paymentMethod === 'cash_on_delivery'}
                        onChange={() => setPaymentMethod('cash_on_delivery')}
                      />
                      <span>
                        <strong>Cash {orderType === 'delivery' ? 'on Delivery' : 'on Pickup'}</strong>
                        <span>Pay the rider when your order arrives</span>
                      </span>
                    </label>
                    <label className={`radio-card ${paymentMethod === 'demo_card' ? 'selected' : ''}`}>
                      <input
                        type="radio"
                        name="payment"
                        value="demo_card"
                        checked={paymentMethod === 'demo_card'}
                        onChange={() => setPaymentMethod('demo_card')}
                      />
                      <span>
                        <strong>Demo Card Payment</strong>
                        <span>Simulated payment for this project (no real money is charged)</span>
                      </span>
                    </label>
                  </div>
                </div>

                <div className="field" style={{ marginTop: 18 }}>
                  <label className="label" htmlFor="co-notes">Order Notes (optional)</label>
                  <textarea
                    id="co-notes"
                    className="textarea"
                    value={form.notes}
                    onChange={(e) => update('notes', e.target.value)}
                    placeholder="Extra raita, less spicy, call before delivery..."
                    style={{ minHeight: 80 }}
                  />
                </div>

                <button type="submit" className="btn btn-gold btn-block" style={{ marginTop: 22 }} disabled={placing}>
                  {placing ? 'Placing Order...' : `Place Order — ${money(total)}`}
                </button>
                <p className="hint center" style={{ marginTop: 10 }}>
                  Payment status is demo only unless a real payment provider is connected.
                </p>
              </form>

              <aside className="card summary-card">
                <h3 style={{ marginBottom: 14 }}>Bill Preview</h3>
                {cart.length === 0 ? (
                  <div>
                    <p className="muted">Your cart is empty.</p>
                    <Link to="/menu" className="btn btn-outline btn-sm">Add Food</Link>
                  </div>
                ) : (
                  <>
                    <div className="stack" style={{ gap: 8, marginBottom: 12 }}>
                      {cart.map((i) => (
                        <div className="summary-row" key={i.foodId} style={{ padding: '4px 0' }}>
                          <span>{i.quantity} × {i.name}</span>
                          <strong>{money(i.price * i.quantity)}</strong>
                        </div>
                      ))}
                    </div>
                    <hr className="divider" style={{ margin: '10px 0' }} />
                    <div className="summary-row">
                      <span>Food Subtotal</span>
                      <strong>{money(cartSubtotal)}</strong>
                    </div>
                    <div className="summary-row">
                      <span>GST ({Math.round(settings.gstRate * 100)}%)</span>
                      <strong>{money(gst)}</strong>
                    </div>
                    <div className="summary-row">
                      <span>Delivery Charges</span>
                      <strong>{orderType === 'delivery' ? money(deliveryFee) : 'Free (Pickup)'}</strong>
                    </div>
                    <div className="summary-row summary-total">
                      <span>Grand Total</span>
                      <strong data-testid="checkout-total">{money(total)}</strong>
                    </div>
                    <Link to="/cart" className="btn btn-ghost btn-sm btn-block" style={{ marginTop: 12 }}>
                      ← Edit Cart
                    </Link>
                  </>
                )}
              </aside>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
