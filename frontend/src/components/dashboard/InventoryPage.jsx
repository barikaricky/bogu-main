import { useState, useEffect, useCallback } from 'react';
import {
  FiPackage, FiPlus, FiSearch, FiAlertTriangle, FiTrendingDown,
  FiTrendingUp, FiEdit2, FiTrash2, FiArrowRight, FiClock, FiX,
  FiDownload, FiChevronLeft, FiChevronRight
} from 'react-icons/fi';
import { inventoryAPI, exportAPI } from '../../services/api';
import './InventoryPage.css';

const CATEGORIES = ['reagent', 'consumable', 'equipment', 'ppe', 'stationery', 'other'];
const MOVEMENT_TYPES = ['restock', 'usage', 'expired', 'adjustment', 'return'];
const fmt = (v) => `₦${(v || 0).toLocaleString()}`;

const InventoryPage = () => {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const [showModal, setShowModal] = useState(null); // 'add' | 'edit' | 'movement' | null
  const [selected, setSelected] = useState(null);
  const [movements, setMovements] = useState([]);
  const [movementPage, setMovementPage] = useState(1);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  const loadItems = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit: 20 };
      if (search) params.search = search;
      if (catFilter) params.category = catFilter;
      if (lowOnly) params.lowStock = 'true';
      const { data } = await inventoryAPI.getAll(params);
      setItems(data.data);
      setPages(data.pages || 1);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page, search, catFilter, lowOnly]);

  const loadStats = async () => {
    try {
      const { data } = await inventoryAPI.getStats();
      setStats(data.data);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadItems(); }, [loadItems]);
  useEffect(() => { loadStats(); }, []);

  const openAdd = () => {
    setForm({ name: '', category: 'consumable', currentStock: 0, minStockLevel: 5, unit: 'pieces', costPerUnit: 0, supplier: '', expiryDate: '', location: '', description: '' });
    setShowModal('add');
  };

  const openEdit = (item) => {
    setSelected(item);
    setForm({
      name: item.name, category: item.category, currentStock: item.currentStock,
      minStockLevel: item.minStockLevel, unit: item.unit, costPerUnit: item.costPerUnit,
      supplier: item.supplier || '', expiryDate: item.expiryDate ? item.expiryDate.split('T')[0] : '',
      location: item.location || '', description: item.description || '',
    });
    setShowModal('edit');
  };

  const openMovement = async (item) => {
    setSelected(item);
    setForm({ type: 'restock', quantity: '', reason: '' });
    setShowModal('movement');
    try {
      const { data } = await inventoryAPI.getMovements(item._id, { page: 1, limit: 10 });
      setMovements(data.data);
      setMovementPage(1);
    } catch (e) { console.error(e); }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      if (showModal === 'add') {
        await inventoryAPI.create(form);
      } else if (showModal === 'edit') {
        await inventoryAPI.update(selected._id, form);
      }
      setShowModal(null);
      loadItems();
      loadStats();
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleMovement = async () => {
    if (!form.quantity || Number(form.quantity) <= 0) return alert('Enter a valid quantity');
    try {
      setSaving(true);
      await inventoryAPI.addMovement(selected._id, form);
      setShowModal(null);
      loadItems();
      loadStats();
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to record movement');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this inventory item?')) return;
    try {
      await inventoryAPI.delete(id);
      loadItems();
      loadStats();
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to delete');
    }
  };

  const isLowStock = (item) => item.currentStock <= item.minStockLevel;
  const isExpiringSoon = (item) => {
    if (!item.expiryDate) return false;
    const diff = new Date(item.expiryDate) - new Date();
    return diff > 0 && diff < 30 * 24 * 60 * 60 * 1000;
  };

  return (
    <div className="inv-page">
      {/* Header */}
      <div className="inv-header">
        <div>
          <h1><FiPackage className="title-icon" /> Inventory Management</h1>
          <p className="inv-subtitle">Track stock levels, movements, and expiry dates</p>
        </div>
        <div className="inv-header-actions">
          <button className="inv-btn inv-btn-primary" onClick={openAdd}>
            <FiPlus /> Add Item
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="inv-kpi-grid">
        <div className="inv-kpi">
          <div className="inv-kpi-icon blue"><FiPackage /></div>
          <div>
            <p className="inv-kpi-label">Total Items</p>
            <p className="inv-kpi-value">{stats.totalItems || 0}</p>
          </div>
        </div>
        <div className="inv-kpi">
          <div className="inv-kpi-icon red"><FiAlertTriangle /></div>
          <div>
            <p className="inv-kpi-label">Low Stock</p>
            <p className="inv-kpi-value">{stats.lowStock || 0}</p>
          </div>
        </div>
        <div className="inv-kpi">
          <div className="inv-kpi-icon orange"><FiClock /></div>
          <div>
            <p className="inv-kpi-label">Expiring Soon</p>
            <p className="inv-kpi-value">{stats.expiringSoon || 0}</p>
          </div>
        </div>
        <div className="inv-kpi">
          <div className="inv-kpi-icon green"><FiTrendingUp /></div>
          <div>
            <p className="inv-kpi-label">Total Value</p>
            <p className="inv-kpi-value">
              {fmt(stats.byCategory?.reduce((s, c) => s + c.totalValue, 0))}
            </p>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="inv-toolbar">
        <div className="inv-search">
          <FiSearch />
          <input
            placeholder="Search items..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select value={catFilter} onChange={(e) => { setCatFilter(e.target.value); setPage(1); }}>
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
        </select>
        <label className="inv-toggle">
          <input type="checkbox" checked={lowOnly} onChange={(e) => { setLowOnly(e.target.checked); setPage(1); }} />
          <span>Low Stock Only</span>
        </label>
      </div>

      {/* Items List */}
      {loading ? (
        <div className="inv-loading">Loading...</div>
      ) : items.length === 0 ? (
        <div className="inv-empty">
          <FiPackage size={40} />
          <p>No inventory items found</p>
          <button className="inv-btn inv-btn-primary" onClick={openAdd}><FiPlus /> Add First Item</button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="inv-table-wrap">
            <table className="inv-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Category</th>
                  <th>Stock</th>
                  <th>Min Level</th>
                  <th>Unit</th>
                  <th>Cost/Unit</th>
                  <th>Expiry</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item._id} className={isLowStock(item) ? 'inv-row-low' : ''}>
                    <td>
                      <div className="inv-item-name">{item.name}</div>
                      <div className="inv-item-id">{item.itemId}</div>
                    </td>
                    <td><span className={`inv-cat-badge ${item.category}`}>{item.category}</span></td>
                    <td>
                      <span className={`inv-stock ${isLowStock(item) ? 'low' : 'ok'}`}>
                        {item.currentStock}
                      </span>
                    </td>
                    <td>{item.minStockLevel}</td>
                    <td>{item.unit}</td>
                    <td>{fmt(item.costPerUnit)}</td>
                    <td>
                      {item.expiryDate ? (
                        <span className={isExpiringSoon(item) ? 'inv-expiry-warn' : ''}>
                          {new Date(item.expiryDate).toLocaleDateString()}
                        </span>
                      ) : '—'}
                    </td>
                    <td>
                      <div className="inv-actions">
                        <button title="Record Movement" onClick={() => openMovement(item)} className="inv-act-btn blue">
                          <FiArrowRight />
                        </button>
                        <button title="Edit" onClick={() => openEdit(item)} className="inv-act-btn">
                          <FiEdit2 />
                        </button>
                        <button title="Delete" onClick={() => handleDelete(item._id)} className="inv-act-btn red">
                          <FiTrash2 />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="inv-cards-mobile">
            {items.map((item) => (
              <div key={item._id} className={`inv-card ${isLowStock(item) ? 'inv-card-low' : ''}`}>
                <div className="inv-card-header">
                  <div>
                    <div className="inv-item-name">{item.name}</div>
                    <div className="inv-item-id">{item.itemId}</div>
                  </div>
                  <span className={`inv-cat-badge ${item.category}`}>{item.category}</span>
                </div>
                <div className="inv-card-grid">
                  <div><span className="inv-label">Stock</span><span className={`inv-stock ${isLowStock(item) ? 'low' : 'ok'}`}>{item.currentStock}</span></div>
                  <div><span className="inv-label">Min</span>{item.minStockLevel}</div>
                  <div><span className="inv-label">Cost/Unit</span>{fmt(item.costPerUnit)}</div>
                  <div><span className="inv-label">Expiry</span>{item.expiryDate ? new Date(item.expiryDate).toLocaleDateString() : '—'}</div>
                </div>
                <div className="inv-card-actions">
                  <button onClick={() => openMovement(item)} className="inv-btn inv-btn-sm blue"><FiArrowRight /> Movement</button>
                  <button onClick={() => openEdit(item)} className="inv-btn inv-btn-sm"><FiEdit2 /> Edit</button>
                  <button onClick={() => handleDelete(item._id)} className="inv-btn inv-btn-sm red"><FiTrash2 /></button>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {pages > 1 && (
            <div className="inv-pagination">
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}><FiChevronLeft /></button>
              <span>Page {page} of {pages}</span>
              <button disabled={page >= pages} onClick={() => setPage(p => p + 1)}><FiChevronRight /></button>
            </div>
          )}
        </>
      )}

      {/* ── Modal ── */}
      {showModal && (
        <div className="inv-modal-overlay" onClick={() => setShowModal(null)}>
          <div className="inv-modal" onClick={(e) => e.stopPropagation()}>
            <div className="inv-modal-header">
              <h2>
                {showModal === 'add' && 'Add Inventory Item'}
                {showModal === 'edit' && 'Edit Item'}
                {showModal === 'movement' && `Stock Movement — ${selected?.name}`}
              </h2>
              <button className="inv-modal-close" onClick={() => setShowModal(null)}><FiX /></button>
            </div>

            {(showModal === 'add' || showModal === 'edit') && (
              <div className="inv-modal-body">
                <div className="inv-form-grid">
                  <div className="inv-field">
                    <label>Name *</label>
                    <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div className="inv-field">
                    <label>Category *</label>
                    <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                      {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
                    </select>
                  </div>
                  <div className="inv-field">
                    <label>Current Stock</label>
                    <input type="number" min="0" value={form.currentStock} onChange={(e) => setForm({ ...form, currentStock: Number(e.target.value) })} />
                  </div>
                  <div className="inv-field">
                    <label>Min Stock Level</label>
                    <input type="number" min="0" value={form.minStockLevel} onChange={(e) => setForm({ ...form, minStockLevel: Number(e.target.value) })} />
                  </div>
                  <div className="inv-field">
                    <label>Unit</label>
                    <input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="pieces, bottles, packs..." />
                  </div>
                  <div className="inv-field">
                    <label>Cost Per Unit (₦)</label>
                    <input type="number" min="0" value={form.costPerUnit} onChange={(e) => setForm({ ...form, costPerUnit: Number(e.target.value) })} />
                  </div>
                  <div className="inv-field">
                    <label>Supplier</label>
                    <input value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} />
                  </div>
                  <div className="inv-field">
                    <label>Expiry Date</label>
                    <input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
                  </div>
                  <div className="inv-field">
                    <label>Storage Location</label>
                    <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                  </div>
                  <div className="inv-field full">
                    <label>Description</label>
                    <textarea rows="2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                  </div>
                </div>
                <div className="inv-modal-actions">
                  <button className="inv-btn" onClick={() => setShowModal(null)}>Cancel</button>
                  <button className="inv-btn inv-btn-primary" onClick={handleSave} disabled={saving || !form.name}>
                    {saving ? 'Saving...' : showModal === 'add' ? 'Add Item' : 'Update'}
                  </button>
                </div>
              </div>
            )}

            {showModal === 'movement' && (
              <div className="inv-modal-body">
                <p className="inv-movement-stock">
                  Current Stock: <strong>{selected?.currentStock} {selected?.unit}</strong>
                </p>
                <div className="inv-form-grid">
                  <div className="inv-field">
                    <label>Movement Type *</label>
                    <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                      {MOVEMENT_TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                    </select>
                  </div>
                  <div className="inv-field">
                    <label>Quantity *</label>
                    <input type="number" min="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
                  </div>
                  <div className="inv-field full">
                    <label>Reason / Notes</label>
                    <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
                  </div>
                </div>

                {/* Recent movements */}
                {movements.length > 0 && (
                  <div className="inv-movements-list">
                    <h4>Recent Movements</h4>
                    {movements.map((m) => (
                      <div key={m._id} className={`inv-movement-item ${m.type}`}>
                        <span className="inv-mv-type">{m.type}</span>
                        <span className={`inv-mv-qty ${m.quantity > 0 ? 'plus' : 'minus'}`}>
                          {m.quantity > 0 ? '+' : ''}{m.quantity}
                        </span>
                        <span className="inv-mv-by">{m.performedBy?.firstName} {m.performedBy?.lastName}</span>
                        <span className="inv-mv-date">{new Date(m.createdAt).toLocaleDateString()}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="inv-modal-actions">
                  <button className="inv-btn" onClick={() => setShowModal(null)}>Cancel</button>
                  <button className="inv-btn inv-btn-primary" onClick={handleMovement} disabled={saving || !form.quantity}>
                    {saving ? 'Recording...' : 'Record Movement'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryPage;
