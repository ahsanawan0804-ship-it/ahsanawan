import { Link } from 'react-router-dom';

// Bottom footer with sitemap and contact details.
export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="brand" style={{ marginBottom: 14 }}>
              <span className="brand-mark">R</span>
              <span className="brand-text">
                <strong>Royal Food Hub</strong>
                <span>Fine Dining &amp; Delivery</span>
              </span>
            </div>
            <p>
              Royal Food Hub is a complete restaurant management and online food ordering
              system. Freshly cooked desi, BBQ, fast food and Chinese dishes delivered hot to
              your door, plus a hall for your family events.
            </p>
          </div>

          <div>
            <h4>Explore</h4>
            <Link to="/">Home</Link>
            <Link to="/menu">Full Menu</Link>
            <Link to="/categories">Categories</Link>
            <Link to="/deals">Family Deals</Link>
            <Link to="/hall-booking">Hall Booking</Link>
          </div>

          <div>
            <h4>Customers</h4>
            <Link to="/login">Login</Link>
            <Link to="/register">Create Account</Link>
            <Link to="/cart">Shopping Cart</Link>
            <Link to="/track">Track Your Order</Link>
            <Link to="/account">My Orders</Link>
            <Link to="/contact">Contact Us</Link>
          </div>

          <div>
            <h4>Contact</h4>
            <p>
              Main Boulevard, Garden Town<br />
              Lahore, Pakistan
            </p>
            <p>
              Phone: 0300-1234567<br />
              Email: hello@royalfoodhub.pk
            </p>
            <p>Open daily: 11:00 AM – 12:00 AM</p>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Royal Food Hub — First Semester Computer Science Project.</span>
          <span>Sample menu prices — editable demo data.</span>
        </div>
      </div>
    </footer>
  );
}
