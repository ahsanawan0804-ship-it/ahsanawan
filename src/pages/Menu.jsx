import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import FoodCard from '../components/FoodCard.jsx';

// Full menu page: search box + category filters + food cards.
export default function Menu() {
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get('category') || '';
  const [searchText, setSearchText] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [categories, setCategories] = useState([]);
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    api('/categories')
      .then((res) => alive && setCategories(res.categories || []))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Load foods whenever the category or applied search text changes.
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (appliedSearch.trim()) params.set('search', appliedSearch.trim());

    api(`/foods${params.toString() ? `?${params.toString()}` : ''}`)
      .then((res) => {
        if (!alive) return;
        setFoods(res.foods || []);
      })
      .catch((err) => {
        if (alive) setError(err.message || 'Could not load the menu.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [category, appliedSearch]);

  function chooseCategory(slug) {
    const next = new URLSearchParams(searchParams);
    if (slug) next.set('category', slug);
    else next.delete('category');
    setSearchParams(next);
  }

  function runSearch(e) {
    e.preventDefault();
    setAppliedSearch(searchText);
  }

  function clearAll() {
    setSearchText('');
    setAppliedSearch('');
    setSearchParams(new URLSearchParams());
  }

  const activeCategory = categories.find((c) => c.slug === category);

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <p className="eyebrow" style={{ color: 'var(--gold)' }}>Freshly Cooked</p>
          <h1>Our Full Menu</h1>
          <p>Search a dish or pick a category. All prices are in Pakistani Rupees (PKR) and are editable sample rates.</p>
        </div>
      </section>

      <section className="section-tight section-cream">
        <div className="container">
          <form className="search-bar" onSubmit={runSearch} role="search" style={{ marginBottom: 18 }}>
            <input
              className="input"
              type="search"
              placeholder="Search for biryani, zinger, pizza, juice..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              aria-label="Search food items"
            />
            <button type="submit" className="btn btn-dark">Search</button>
            {(category || appliedSearch || searchText) && (
              <button type="button" className="btn btn-ghost" onClick={clearAll}>Clear</button>
            )}
          </form>

          <div className="chips" style={{ marginBottom: 26 }}>
            <button
              type="button"
              className={`chip ${category === '' ? 'active' : ''}`}
              onClick={() => chooseCategory('')}
            >
              All Categories
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`chip ${category === c.slug ? 'active' : ''}`}
                onClick={() => chooseCategory(c.slug)}
              >
                {c.name}
              </button>
            ))}
          </div>

          <div className="row-between" style={{ marginBottom: 18 }}>
            <h2 style={{ fontSize: '1.4rem', margin: 0 }}>
              {activeCategory ? activeCategory.name : 'All Food Items'}
            </h2>
            <span className="muted small">
              {loading ? 'Loading...' : `${foods.length} item${foods.length === 1 ? '' : 's'} found`}
              {appliedSearch ? ` for "${appliedSearch}"` : ''}
            </span>
          </div>

          {error && <div className="form-error">{error}</div>}

          {loading ? (
            <div className="page-loader">Loading the menu...</div>
          ) : foods.length === 0 ? (
            <div className="empty-state">
              <h3>No food items found</h3>
              <p>Try a different search word or choose another category.</p>
              <button type="button" className="btn btn-outline" onClick={clearAll}>Show Full Menu</button>
            </div>
          ) : (
            <div className="grid grid-food">
              {foods.map((food, i) => (
                <FoodCard key={food.id} food={food} index={i} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
