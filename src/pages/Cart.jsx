import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, money } from '../api.js';
import { useApp } from '../context/AppContext.jsx';

// Shopping cart page: add/remove food, change quantity, see subtotal and clear cart.
export default function Cart() {
  const { cart, cartSubtotal, changeQuantity, removeFromCart, clearCart, showToast, user } = useApp();
  const [settings, setSettings] = useState({ gstRate: 0.16, deliveryFee: 150 });
  const navigate = useNavigate();

  useEffect(() => {
    let alive = true;
    api('/settings')
      .then((s) => alive && setSettings(s))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const gstEstimate = Math.round(cartSubtotal * settings.gstRate * 100) / 100;

  function handleClear() {
    if (cart.length === 0) return;
    clearCart();
    showToast('Cart emptied.');
  }

  function goToCheckout() {
    if (cart.length === 0) return;
    navigate('/checkout');
  }

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <p className="eyebrow" style={{ color: 'var(--gold)' }}>Your Order</p>
          <h1>Shopping Cart</h1>
          <p>Review your items, adjust quantities and continue to checkout.</p>
        </div>
      </section>

      <section className="section-tight section-cream">
        <div className="container">
          {cart.length === 0 ? (
            <div className="card card-pad empty-state">
              <h3>Your cart is empty</h3>
              <p>Add some delicious food from our menu to get started.</p>
              <Link to="/menu" className="btn btn-gold">Browse The Menu</Link>
            </div>
          ) : (
            <div className="checkout-grid">
              <div className="card">
                {cart.map((item) => (
                  <div className="cart-item" key={item.foodId}>
                    <img src={item.image} alt={item.name} />
                    <div>
                      <h4>{item.name}</h4>
                      <span className="unit">{money(item.price)} per item</span>
                      <div style={{ marginTop: 8 }}>
                        <div className="qty-box" aria-label={`Quantity of ${item.name}`}>
                          <button
                            type="button"
                            onClick={() => changeQuantity(item.foodId, -1)}
                            aria-label={`Decrease quantity of ${item.name}`}
                          >
                            −
                          </button>
                          <span data-testid={`qty-${item.foodId}`}>{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => changeQuantity(item.foodId, 1)}
                            aria-label={`Increase quantity of ${item.name}`}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="cart-line-right">
                      <strong data-testid={`line-total-${item.foodId}`}>
                        {money(item.price * item.quantity)}
                      </strong>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          removeFromCart(item.foodId);
                          showToast(`${item.name} removed from cart.`);
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
                <div className="row-between" style={{ padding: '14px 16px', borderTop: '1px solid var(--line)' }}>
                  <Link to="/menu" className="btn btn-ghost btn-sm">← Add More Food</Link>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={handleClear}>
                    Empty Cart
                  </button>
                </div>
              </div>

              <aside className="card summary-card">
                <h3 style={{ marginBottom: 14 }}>Order Summary</h3>
                <div className="summary-row">
                  <span>Food Subtotal</span>
                  <strong data-testid="cart-subtotal">{money(cartSubtotal)}</strong>
                </div>
                <div className="summary-row">
                  <span>GST ({Math.round(settings.gstRate * 100)}%)</span>
                  <strong>{money(gstEstimate)}</strong>
                </div>
                <div className="summary-row">
                  <span>Delivery Charges</span>
                  <strong>
                    {money(settings.deliveryFee)} <span className="small muted">(delivery orders)</span>
                  </strong>
                </div>
                <div className="summary-row summary-total">
                  <span>Estimated Total</span>
                  <strong>{money(cartSubtotal + gstEstimate)}</strong>
                </div>
                <p className="hint" style={{ marginTop: 8 }}>
                  Final total (including or excluding delivery charges) is confirmed on the checkout page.
                </p>
                <button type="button" className="btn btn-gold btn-block" style={{ marginTop: 16 }} onClick={goToCheckout}>
                  Proceed To Checkout →
                </button>
                {!user && (
                  <p className="hint center" style={{ marginTop: 12 }}>
                    You will be asked to <Link to="/login" style={{ color: 'var(--gold-dark)', fontWeight: 600 }}>login</Link> or{' '}
                    <Link to="/register" style={{ color: 'var(--gold-dark)', fontWeight: 600 }}>create an account</Link> before placing the order.
                  </p>
                )}
              </aside>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
