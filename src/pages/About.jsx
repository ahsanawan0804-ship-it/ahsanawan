import { Link } from 'react-router-dom';

// About page telling the story of Royal Food Hub.
export default function About() {
  return (
    <>
      <section className="page-banner">
        <div className="container">
          <p className="eyebrow" style={{ color: 'var(--gold)' }}>Our Story</p>
          <h1>About Royal Food Hub</h1>
          <p>A family kitchen in Lahore serving desi classics, BBQ, fast food and Chinese dishes with royal hospitality.</p>
        </div>
      </section>

      <section className="section section-cream">
        <div className="container two-col">
          <div>
            <p className="eyebrow">Since Our First Pot Of Biryani</p>
            <h2 style={{ fontSize: '2rem' }}>Cooked With Passion, Served With Pride</h2>
            <p className="muted">
              Royal Food Hub started as a small family kitchen with one simple idea: good food
              should feel like a celebration. Today we serve a full menu of biryani, karahi-style
              BBQ, burgers, pizza, Chinese dishes, fresh juices and desserts — plus a hall for
              weddings and family events.
            </p>
            <p className="muted">
              Every order is cooked fresh after you place it. Our billing is transparent: you see
              the food subtotal, GST and delivery charges before you confirm, and you get a
              printable receipt with your order number.
            </p>
            <div className="row" style={{ marginTop: 22 }}>
              <Link to="/menu" className="btn btn-gold">Browse The Menu</Link>
              <Link to="/contact" className="btn btn-outline">Visit Us</Link>
            </div>
          </div>
          <img
            src="/images/about.jpg"
            alt="Royal Food Hub kitchen"
            style={{ borderRadius: 'var(--radius)', boxShadow: 'var(--shadow-lg)', width: '100%', aspectRatio: '4 / 3', objectFit: 'cover' }}
          />
        </div>
      </section>

      <section className="section-tight section-alt">
        <div className="container">
          <div className="grid grid-3">
            <div className="card card-pad">
              <div className="feature-icon">🍲</div>
              <h3 style={{ fontSize: '1.15rem' }}>Fresh, Every Order</h3>
              <p className="muted small mb-0">We do not pre-cook and reheat. Your food starts cooking when your order reaches the kitchen.</p>
            </div>
            <div className="card card-pad">
              <div className="feature-icon">🧾</div>
              <h3 style={{ fontSize: '1.15rem' }}>Honest Billing</h3>
              <p className="muted small mb-0">Subtotal, GST and delivery charges are always shown clearly. No hidden charges on the bill.</p>
            </div>
            <div className="card card-pad">
              <div className="feature-icon">🏛️</div>
              <h3 style={{ fontSize: '1.15rem' }}>Events &amp; Hall</h3>
              <p className="muted small mb-0">A clean, air-conditioned hall for birthdays, mehndi nights and family dinners with tailored menus.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-dark">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">Our Promise</p>
            <h2>What Royal Food Hub Stands For</h2>
          </div>
          <div className="grid grid-3">
            <div className="feature-card">
              <div className="feature-icon">⭐</div>
              <h3>Quality First</h3>
              <p>Fresh meat, hand-ground spices and clean cooking oil — checked every morning.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">⏱️</div>
              <h3>Fast Delivery</h3>
              <p>Most orders reach within 30–40 minutes. You can follow each step with your order number.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🤝</div>
              <h3>Royal Hospitality</h3>
              <p>Friendly service, careful packing and a team that treats every guest like family.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
