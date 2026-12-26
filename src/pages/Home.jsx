import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money } from '../api.js';
import FoodCard from '../components/FoodCard.jsx';

const STEPS = [
  { icon: '🍽️', title: 'Choose Your Food', text: 'Browse 18 categories of freshly cooked dishes and family deals.' },
  { icon: '🛒', title: 'Add To Cart', text: 'Increase or decrease quantity and see your bill update instantly.' },
  { icon: '🧾', title: 'Place Order & Get Bill', text: 'GST and delivery charges are calculated automatically on your receipt.' },
  { icon: '🛵', title: 'Track Delivery', text: 'Watch your order move from kitchen to your doorstep step by step.' }
];

export default function Home() {
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [deals, setDeals] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [f, c, d, s] = await Promise.all([
          api('/foods'),
          api('/categories'),
          api('/deals'),
          api('/settings')
        ]);
        if (!alive) return;
        setFoods(f.foods || []);
        setCategories(c.categories || []);
        setDeals(d.deals || []);
        setSettings(s);
      } catch {
        // The page still shows the hero if the API is temporarily unreachable.
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const popular = foods.slice(0, 8);
  const previewCategories = categories.slice(0, 8);
  const previewDeals = deals.slice(0, 3);

  return (
    <>
      {/* ------------------------------- HERO ------------------------------- */}
      <section className="hero">
        <div className="hero-bg" style={{ backgroundImage: 'url(/images/hero.jpg)' }} />
        <div className="container hero-content">
          <p className="eyebrow" style={{ color: 'var(--gold)' }}>Royal Food Hub · Lahore</p>
          <h1>
            Royal Taste, <em>Delivered Hot</em> To Your Door
          </h1>
          <p>
            Biryani, BBQ, Zinger Burgers, Pizza, Chinese and family deals — cooked fresh in our
            kitchen and tracked by you from the first click to the final bite.
          </p>
          <div className="hero-actions">
            <Link to="/menu" className="btn btn-gold">Order Now</Link>
            <Link to="/deals" className="btn btn-outline" style={{ color: 'var(--gold-2)' }}>
              View Family Deals
            </Link>
          </div>
          <div className="hero-stats">
            <div className="hero-stat">
              <strong>{foods.length || '40+'}</strong>
              <span>Menu Items</span>
            </div>
            <div className="hero-stat">
              <strong>{categories.length || 18}</strong>
              <span>Categories</span>
            </div>
            <div className="hero-stat">
              <strong>30–40</strong>
              <span>Min Delivery</span>
            </div>
            <div className="hero-stat">
              <strong>{settings ? `${Math.round(settings.gstRate * 100)}%` : '16%'}</strong>
              <span>GST On Bill</span>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------- FEATURES ------------------------------- */}
      <section className="section-tight section-cream">
        <div className="container info-strip">
          <div className="info-tile">
            <strong>Fresh Ingredients</strong>
            <span>Cooked to order with fresh meat, vegetables and our house spice blends.</span>
          </div>
          <div className="info-tile">
            <strong>Transparent Billing</strong>
            <span>Subtotal, GST and delivery charges shown on every receipt before you pay.</span>
          </div>
          <div className="info-tile">
            <strong>Live Order Tracking</strong>
            <span>Follow your order status from Pending to Delivered with your order number.</span>
          </div>
          <div className="info-tile">
            <strong>Event Hall Booking</strong>
            <span>Book our hall for birthdays, mehndi nights and family dinners.</span>
          </div>
        </div>
      </section>

      {/* ------------------------------- POPULAR FOOD ------------------------------- */}
      <section className="section section-cream">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">Customer Favourites</p>
            <h2>Popular On The Menu</h2>
            <p>Handpicked dishes our customers keep coming back for. Menu prices are editable sample rates in PKR.</p>
          </div>

          {loading ? (
            <div className="page-loader">Loading the menu...</div>
          ) : (
            <div className="grid grid-food">
              {popular.map((food, i) => (
                <FoodCard key={food.id} food={food} index={i} />
              ))}
            </div>
          )}

          <div className="center" style={{ marginTop: 34 }}>
            <Link to="/menu" className="btn btn-dark">Explore The Full Menu</Link>
          </div>
        </div>
      </section>

      {/* ------------------------------- CATEGORIES ------------------------------- */}
      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">Something For Everyone</p>
            <h2>Our Food Categories</h2>
            <p>From desi biryani and charcoal BBQ to fast food, Chinese, juices and desserts.</p>
          </div>

          <div className="grid grid-cats">
            {previewCategories.map((c, i) => (
              <Link
                to={`/menu?category=${c.slug}`}
                key={c.id}
                className="cat-card"
                style={{ animationDelay: `${i * 45}ms` }}
              >
                <img src={c.image} alt={c.name} loading="lazy" />
                <div className="cat-card-body">
                  <h3>{c.name}</h3>
                  <span>{c.itemCount} item{c.itemCount === 1 ? '' : 's'}</span>
                </div>
              </Link>
            ))}
          </div>

          <div className="center" style={{ marginTop: 34 }}>
            <Link to="/categories" className="btn btn-outline">See All 18 Categories</Link>
          </div>
        </div>
      </section>

      {/* ------------------------------- DEALS ------------------------------- */}
      {previewDeals.length > 0 && (
        <section className="section section-dark">
          <div className="container">
            <div className="section-head">
              <p className="eyebrow">Save More</p>
              <h2>Royal Family Deals</h2>
              <p>Full feasts for the whole family at a better price.</p>
            </div>
            <div className="grid grid-food">
              {previewDeals.map((food, i) => (
                <FoodCard key={food.id} food={food} index={i} />
              ))}
            </div>
            <div className="center" style={{ marginTop: 34 }}>
              <Link to="/deals" className="btn btn-gold">View All Deals</Link>
            </div>
          </div>
        </section>
      )}

      {/* ------------------------------- HOW IT WORKS ------------------------------- */}
      <section className="section section-cream">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">How It Works</p>
            <h2>From Kitchen To Your Doorstep</h2>
          </div>
          <div className="grid grid-3">
            {STEPS.map((s, i) => (
              <div className="card card-pad" key={s.title} style={{ animation: 'fadeUp .5s ease both', animationDelay: `${i * 70}ms` }}>
                <div className="feature-icon">{s.icon}</div>
                <h3 style={{ fontSize: '1.15rem' }}>{i + 1}. {s.title}</h3>
                <p className="muted small mb-0">{s.text}</p>
              </div>
            ))}
          </div>
          {settings && (
            <p className="center muted small" style={{ marginTop: 26 }}>
              Billing: 16% GST on food subtotal ({Math.round(settings.gstRate * 100)}%) and flat {money(settings.deliveryFee)} delivery
              charge on delivery orders. Pickup orders have no delivery charge.
            </p>
          )}
        </div>
      </section>

      {/* ------------------------------- HALL BOOKING CTA ------------------------------- */}
      <section className="section-tight section-alt">
        <div className="container">
          <div className="card card-pad row-between" style={{ padding: '34px 36px' }}>
            <div style={{ maxWidth: 560 }}>
              <p className="eyebrow" style={{ marginBottom: 6 }}>Celebrate With Us</p>
              <h2 style={{ fontSize: '1.7rem', marginBottom: 8 }}>Book Our Hall For Your Next Event</h2>
              <p className="muted mb-0">
                Birthdays, mehndi nights, aqeeqah and family dinners — send us a booking request and
                our team will confirm the details.
              </p>
            </div>
            <Link to="/hall-booking" className="btn btn-gold">Request Hall Booking</Link>
          </div>
        </div>
      </section>
    </>
  );
}
