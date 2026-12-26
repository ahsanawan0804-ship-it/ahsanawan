import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { Loader, Notice, Modal, EmptyState } from '../../components/StatusBadge.jsx';
import { useApp } from '../../context/AppContext.jsx';

// Category management: list categories with their item counts, add, rename, delete.
export default function AdminCategories() {
  const { showToast } = useApp();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '' });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await api('/categories');
      setCategories(res.categories || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Could not load categories.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openAdd() {
    setForm({ name: '', description: '' });
    setFormError('');
    setEditing({});
  }

  function openEdit(cat) {
    setForm({ name: cat.name, description: cat.description });
    setFormError('');
    setEditing(cat);
  }

  async function save(e) {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim()) return setFormError('Category name is required.');
    setSaving(true);
    try {
      if (editing && editing.id) {
        await api(`/admin/categories/${editing.id}`, {
          method: 'PUT',
          body: { name: form.name.trim(), description: form.description.trim() }
        });
        showToast('Category updated.');
      } else {
        await api('/admin/categories', {
          method: 'POST',
          body: { name: form.name.trim(), description: form.description.trim() }
        });
        showToast('Category added.');
      }
      setEditing(null);
      await load();
    } catch (err) {
      setFormError(err.message || 'Could not save category.');
    } finally {
      setSaving(false);
    }
  }

  async function remove(cat) {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await api(`/admin/categories/${cat.id}`, { method: 'DELETE' });
      showToast('Category deleted.');
      await load();
    } catch (err) {
      showToast(err.message || 'Could not delete category.', 'error');
    }
  }

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Manage Categories</h1>
          <p>Organise the menu into categories. A category can only be deleted when it has no food items.</p>
        </div>
        <button type="button" className="btn btn-gold btn-sm" onClick={openAdd}>+ Add Category</button>
      </div>

      <Notice type="error">{error}</Notice>

      {loading ? (
        <Loader text="Loading categories..." />
      ) : categories.length === 0 ? (
        <EmptyState title="No categories yet" text="Add your first menu category." />
      ) : (
        <div className="grid grid-cats">
          {categories.map((c) => (
            <div key={c.id} className="card cat-card">
              <img
                src={c.image}
                alt={c.name}
                style={{ width: '100%', height: 110, objectFit: 'cover' }}
                onError={(e) => {
                  e.currentTarget.src = '/images/hero.jpg';
                }}
              />
              <div className="cat-card-body">
                <strong>{c.name}</strong>
                <div className="small muted">{c.itemCount || 0} food item(s)</div>
                <div className="small muted" style={{ marginTop: 4 }}>{c.description}</div>
                <div className="table-actions" style={{ marginTop: 10 }}>
                  <button type="button" className="btn btn-dark btn-sm" onClick={() => openEdit(c)}>Edit</button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(c)}>Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing !== null && (
        <Modal title={editing && editing.id ? `Edit ${editing.name}` : 'Add Category'} onClose={() => setEditing(null)}>
          <Notice type="error">{formError}</Notice>
          <form onSubmit={save}>
            <div className="field">
              <label className="label" htmlFor="ac-name">Category Name *</label>
              <input id="ac-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="field">
              <label className="label" htmlFor="ac-desc">Short Description</label>
              <textarea
                id="ac-desc"
                className="textarea"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="row" style={{ marginTop: 16, gap: 10 }}>
              <button type="submit" className="btn btn-gold" disabled={saving}>
                {saving ? 'Saving...' : editing && editing.id ? 'Save Changes' : 'Add Category'}
              </button>
              <button type="button" className="btn btn-light" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
