import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

// All 18 food categories as picture cards that link to the filtered menu.
export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    api('/categories')
      .then((res) => alive && setCategories(res.categories || []))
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
          <p className="eyebrow" style={{ color: 'var(--gold)' }}>Menu Categories</p>
          <h1>What Are You Craving?</h1>
          <p>Eighteen categories of desi favourites, fast food, BBQ, Chinese, drinks and desserts.</p>
        </div>
      </section>

      <section className="section-tight section-cream">
        <div className="container">
          {loading ? (
            <div className="page-loader">Loading categories...</div>
          ) : (
            <div className="grid grid-cats">
              {categories.map((c, i) => (
                <Link
                  to={`/menu?category=${c.slug}`}
                  key={c.id}
                  className="cat-card"
                  style={{ animationDelay: `${Math.min(i, 17) * 35}ms` }}
                >
                  <img src={c.image} alt={c.name} loading="lazy" />
                  <div className="cat-card-body">
                    <h3>{c.name}</h3>
                    <span>{c.itemCount} item{c.itemCount === 1 ? '' : 's'}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
