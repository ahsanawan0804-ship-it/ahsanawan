import { useEffect, useMemo, useState } from 'react';
import { api, money } from '../../api.js';
import { Loader, Notice, Modal, EmptyState, StatusBadge } from '../../components/StatusBadge.jsx';
import { useApp } from '../../context/AppContext.jsx';

const EMPTY = { name: '', description: '', categorySlug: '', price: '', image: '', available: true };

// Food management: list, search, add new food, edit food, update price, delete food.
export default function AdminFoods() {
  const { showToast } = useApp();
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [editing, setEditing] = useState(null); // null = closed, {} = new, food = edit
  const [form, setForm] = useState(EMPTY);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [f, c] = await Promise.all([api('/admin/foods'), api('/categories')]);
      setFoods(f.foods || []);
      setCategories(c.categories || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Could not load foods.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return foods.filter(
      (f) =>
        (!filterCat || f.categorySlug === filterCat) &&
        (!q || f.name.toLowerCase().includes(q) || f.description.toLowerCase().includes(q))
    );
  }, [foods, search, filterCat]);

  function openAdd() {
    setForm({ ...EMPTY, categorySlug: categories[0]?.slug || '' });
    setFormError('');
    setEditing({});
  }

  function openEdit(food) {
    setForm({
      name: food.name,
      description: food.description,
      categorySlug: food.categorySlug,
      price: String(food.price),
      image: food.image || '',
      available: Boolean(food.available)
    });
    setFormError('');
    setEditing(food);
  }

  async function save(e) {
    e.preventDefault();
    setFormError('');
    const price = Number(form.price);
    if (!form.name.trim()) return setFormError('Food name is required.');
    if (!form.description.trim()) return setFormError('Description is required.');
    if (!form.categorySlug) return setFormError('Please choose a category.');
    if (!Number.isFinite(price) || price <= 0) return setFormError('Price must be greater than zero.');

    const body = {
      name: form.name.trim(),
      description: form.description.trim(),
      categorySlug: form.categorySlug,
      price,
      image: form.image.trim(),
      available: form.available
    };

    setSaving(true);
    try {
      if (editing && editing.id) {
        await api(`/admin/foods/${editing.id}`, { method: 'PUT', body });
        showToast(`${body.name} updated.`);
      } else {
        await api('/admin/foods', { method: 'POST', body });
        showToast(`${body.name} added to the menu.`);
      }
      setEditing(null);
      await load();
    } catch (err) {
      setFormError(err.message || 'Could not save food item.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleAvailable(food) {
    try {
      await api(`/admin/foods/${food.id}`, { method: 'PUT', body: { available: !food.available } });
      setFoods((list) => list.map((f) => (f.id === food.id ? { ...f, available: !food.available } : f)));
      showToast(`${food.name} marked ${!food.available ? 'available' : 'unavailable'}.`);
    } catch (err) {
      showToast(err.message || 'Could not update availability.', 'error');
    }
  }

  async function remove(food) {
    if (!window.confirm(`Delete "${food.name}" from the menu? This cannot be undone.`)) return;
    try {
      await api(`/admin/foods/${food.id}`, { method: 'DELETE' });
      setFoods((list) => list.filter((f) => f.id !== food.id));
      showToast(`${food.name} deleted.`);
    } catch (err) {
      showToast(err.message || 'Could not delete food item.', 'error');
    }
  }

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Food Items Management</h1>
          <p>Add new food, edit details, update prices and mark items available or unavailable.</p>
        </div>
        <button type="button" className="btn btn-gold btn-sm" onClick={openAdd}>+ Add New Food</button>
      </div>

      <Notice type="error">{error}</Notice>

      <div className="card card-pad" style={{ marginBottom: 18 }}>
        <div className="search-bar">
          <input
            className="input"
            placeholder="Search food by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select className="select" style={{ maxWidth: 240 }} value={filterCat} onChange={(e) => setFilterCat(e.target.value)}>
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <Loader text="Loading food items..." />
      ) : visible.length === 0 ? (
        <EmptyState title="No food items found" text="Try a different search or category filter." />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Food</th>
                <th>Category</th>
                <th>Price (PKR)</th>
                <th>Availability</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((f) => (
                <tr key={f.id}>
                  <td>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <img src={f.image} alt={f.name} style={{ width: 52, height: 52, borderRadius: 10, objectFit: 'cover' }} />
                      <div>
                        <strong>{f.name}</strong>
                        <div className="small muted" style={{ maxWidth: 280 }}>{f.description}</div>
                      </div>
                    </div>
                  </td>
                  <td>{categories.find((c) => c.slug === f.categorySlug)?.name || f.categorySlug}</td>
                  <td>{money(f.price)}</td>
                  <td><StatusBadge status={f.available ? 'Available' : 'Unavailable'} /></td>
                  <td>
                    <div className="table-actions">
                      <button type="button" className="btn btn-dark btn-sm" onClick={() => openEdit(f)}>Edit</button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => toggleAvailable(f)}>
                        {f.available ? 'Disable' : 'Enable'}
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(f)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing !== null && (
        <Modal title={editing && editing.id ? `Edit ${editing.name}` : 'Add New Food'} onClose={() => setEditing(null)}>
          <Notice type="error">{formError}</Notice>
          <form onSubmit={save}>
            <div className="form-grid">
              <div className="field full">
                <label className="label" htmlFor="af-name">Food Name *</label>
                <input id="af-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="field">
                <label className="label" htmlFor="af-cat">Category *</label>
                <select
                  id="af-cat"
                  className="select"
                  value={form.categorySlug}
                  onChange={(e) => setForm({ ...form, categorySlug: e.target.value })}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor="af-price">Price in PKR *</label>
                <input
                  id="af-price"
                  className="input"
                  type="number"
                  min="1"
                  step="1"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="e.g. 850"
                />
              </div>
              <div className="field full">
                <label className="label" htmlFor="af-desc">Description *</label>
                <textarea
                  id="af-desc"
                  className="textarea"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="field full">
                <label className="label" htmlFor="af-img">Image Path (optional)</label>
                <input
                  id="af-img"
                  className="input"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder="Leave empty to use the category photo, e.g. /images/pizza.jpg"
                />
              </div>
              <div className="field full">
                <label className="radio-row" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    type="checkbox"
                    checked={form.available}
                    onChange={(e) => setForm({ ...form, available: e.target.checked })}
                  />
                  <span>Available for ordering</span>
                </label>
              </div>
            </div>
            <div className="row" style={{ marginTop: 16, gap: 10 }}>
              <button type="submit" className="btn btn-gold" disabled={saving}>
                {saving ? 'Saving...' : editing && editing.id ? 'Save Changes' : 'Add Food'}
              </button>
              <button type="button" className="btn btn-light" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
