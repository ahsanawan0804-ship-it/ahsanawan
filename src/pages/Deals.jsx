import { useEffect, useState } from 'react';
import { api } from '../api.js';
import FoodCard from '../components/FoodCard.jsx';

// Family Deals page: shows every food item that is part of the Family Deals category.
export default function Deals() {
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    api('/deals')
      .then((res) => alive && setDeals(res.deals || []))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <p className="eyebrow" style={{ color: 'var(--gold)' }}>Save More</p>
          <h1>Family Deals</h1>
          <p>Big platters and complete meals made for sharing — at sample prices you can edit in the admin panel.</p>
        </div>
      </section>

      <section className="section-tight section-cream">
        <div className="container">
          {loading ? (
            <div className="page-loader">Loading deals...</div>
          ) : deals.length === 0 ? (
            <div className="empty-state">
              <h3>No deals available right now</h3>
              <p>Please check the full menu for today&apos;s dishes.</p>
            </div>
          ) : (
            <div className="grid grid-food">
              {deals.map((food, i) => (
                <FoodCard key={food.id} food={food} index={i} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
