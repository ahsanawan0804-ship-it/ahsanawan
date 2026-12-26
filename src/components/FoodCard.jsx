import { money } from '../api.js';
import { useApp } from '../context/AppContext.jsx';

// One food item card with photo, description, price and Add to Cart button.
export default function FoodCard({ food, index = 0 }) {
  const { addToCart, showToast } = useApp();

  function handleAdd() {
    addToCart(food, 1);
    showToast(`${food.name} added to cart.`);
  }

  return (
    <article className="food-card" style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}>
      <div className="food-media">
        <img src={food.image} alt={food.name} loading="lazy" />
        {food.isDeal && <span className="food-tag deal">Family Deal</span>}
        {!food.isDeal && food.categoryName && <span className="food-tag">{food.categoryName}</span>}
        {!food.available && (
          <span
            className="food-tag"
            style={{ left: 'auto', right: 12, background: '#7a1c16', color: '#fff' }}
          >
            Unavailable
          </span>
        )}
      </div>
      <div className="food-body">
        <h3>{food.name}</h3>
        <p className="food-desc">{food.description}</p>
        <div className="food-foot">
          <span className="price">
            {money(food.price)} <small>PKR</small>
          </span>
          <button
            type="button"
            className="btn btn-gold btn-sm"
            onClick={handleAdd}
            disabled={!food.available}
            data-testid={`add-to-cart-${food.id}`}
          >
            {food.available ? 'Add to Cart' : 'Sold Out'}
          </button>
        </div>
      </div>
    </article>
  );
}
