import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';

// Top navigation bar for the customer website.
export default function Navbar() {
  const { user, cartCount, logout, showToast } = useApp();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const close = () => setOpen(false);

  async function handleLogout() {
    await logout();
    close();
    showToast('You have been logged out.');
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={close} aria-label="Royal Food Hub home">
          <span className="brand-mark">R</span>
          <span className="brand-text">
            <strong>Royal Food Hub</strong>
            <span>Fine Dining &amp; Delivery</span>
          </span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-label="Toggle navigation menu"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          ☰ Menu
        </button>

        <nav className={`nav-links ${open ? 'open' : ''}`} aria-label="Main navigation">
          <NavLink to="/" end onClick={close}>Home</NavLink>
          <NavLink to="/menu" onClick={close}>Menu</NavLink>
          <NavLink to="/categories" onClick={close}>Categories</NavLink>
          <NavLink to="/deals" onClick={close}>Deals</NavLink>
          <NavLink to="/hall-booking" onClick={close}>Hall Booking</NavLink>
          <NavLink to="/track" onClick={close}>Track Order</NavLink>
          <NavLink to="/about" onClick={close}>About</NavLink>
          <NavLink to="/contact" onClick={close}>Contact</NavLink>
          {user && user.role === 'customer' && (
            <NavLink to="/account" onClick={close}>My Account</NavLink>
          )}
          {!user && (
            <NavLink to="/login" onClick={close}>Login</NavLink>
          )}
          {user && (
            <a
              href="#logout"
              onClick={(e) => {
                e.preventDefault();
                handleLogout();
              }}
            >
              Logout
            </a>
          )}
        </nav>

        <div className="nav-actions">
          <Link to="/cart" className="cart-link" onClick={close} aria-label={`Shopping cart with ${cartCount} items`}>
            <span>🛒 Cart</span>
            <span className="cart-badge">{cartCount}</span>
          </Link>
          {user && user.role === 'admin' && (
            <Link to="/admin" className="btn btn-gold btn-sm" onClick={close}>Admin Panel</Link>
          )}
        </div>
      </div>
    </header>
  );
}
