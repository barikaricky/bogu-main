import { useState, useEffect, useCallback } from 'react';
import { equipmentAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { FiPlus, FiSearch, FiFilter, FiTool, FiChevronLeft, FiChevronRight, FiAlertTriangle } from 'react-icons/fi';
import './EquipmentPage.css';

const EQUIPMENT_TYPES = ['analyzer', 'centrifuge', 'microscope', 'ultrasound', 'incubator', 'refrigerator', 'autoclave', 'other'];
const DEPARTMENTS = ['laboratory', 'ultrasound', 'pharmacy', 'reception', 'administration'];
const STATUSES = ['operational', 'maintenance', 'out_of_service', 'decommissioned'];
const MAINT_TYPES = ['preventive', 'corrective', 'calibration', 'inspection'];

const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const fmtLabel = (s) => s ? s.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) : '';
const fmt = (v) => `₦${(v || 0).toLocaleString()}`;

const statusColor = (s) => {
  if (s === 'operational') return '#22c55e';
  if (s === 'maintenance') return '#f59e0b';
  if (s === 'out_of_service') return '#ef4444';
  return '#888';
};

export default function EquipmentPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterMaintDue, setFilterMaintDue] = useState(false);

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [formData, setFormData] = useState({});
  const [saving, setSaving] = useState(false);

  const [showMaintModal, setShowMaintModal] = useState(false);
  const [maintItem, setMaintItem] = useState(null);
  const [maintForm, setMaintForm] = useState({});
  const [maintHistory, setMaintHistory] = useState([]);
  const [maintSaving, setMaintSaving] = useState(false);

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit: 25 };
      if (search) params.search = search;
      if (filterType) params.type = filterType;
      if (filterDept) params.department = filterDept;
      if (filterStatus) params.status = filterStatus;
      if (filterMaintDue) params.maintenanceDue = 'true';
      const { data } = await equipmentAPI.getAll(params);
      setItems(data.data);
      setPages(data.pages);
      setTotal(data.total);
    } catch { /* ignore */ } finally { setLoading(false); }
  }, [page, search, filterType, filterDept, filterStatus, filterMaintDue]);

  const fetchStats = useCallback(async () => {
    try {
      const { data } = await equipmentAPI.getStats();
      setStats(data.data);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => { fetchItems(); }, [fetchItems]);
  useEffect(() => { fetchStats(); }, [fetchStats]);

  const openNew = () => {
    setEditItem(null);
    setFormData({ name: '', type: '', manufacturer: '', model: '', serialNumber: '', department: '', purchaseDate: '', warrantyExpiry: '', maintenanceInterval: 90, nextMaintenanceDate: '', location: '', notes: '' });
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditItem(item);
    setFormData({
      name: item.name || '',
      type: item.type || '',
      manufacturer: item.manufacturer || '',
      model: item.model || '',
      serialNumber: item.serialNumber || '',
      department: item.department || '',
      purchaseDate: item.purchaseDate ? item.purchaseDate.slice(0, 10) : '',
      warrantyExpiry: item.warrantyExpiry ? item.warrantyExpiry.slice(0, 10) : '',
      maintenanceInterval: item.maintenanceInterval ?? 90,
      nextMaintenanceDate: item.nextMaintenanceDate ? item.nextMaintenanceDate.slice(0, 10) : '',
      status: item.status || 'operational',
      location: item.location || '',
      notes: item.notes || '',
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        await equipmentAPI.update(editItem._id, formData);
      } else {
        await equipmentAPI.create(formData);
      }
      setShowModal(false);
      fetchItems();
      fetchStats();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this equipment?')) return;
    try {
      await equipmentAPI.delete(id);
      fetchItems();
      fetchStats();
    } catch { alert('Delete failed'); }
  };

  const openMaintenance = async (item) => {
    setMaintItem(item);
    setMaintForm({ date: new Date().toISOString().slice(0, 10), type: 'preventive', description: '', performedBy: '', cost: '', notes: '' });
    try {
      const { data } = await equipmentAPI.getMaintenance(item._id);
      setMaintHistory(data.data || []);
    } catch { setMaintHistory([]); }
    setShowMaintModal(true);
  };

  const handleMaintSave = async (e) => {
    e.preventDefault();
    setMaintSaving(true);
    try {
      const payload = { ...maintForm, cost: Number(maintForm.cost) || 0 };
      await equipmentAPI.addMaintenance(maintItem._id, payload);
      setShowMaintModal(false);
      fetchItems();
      fetchStats();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to log maintenance');
    } finally { setMaintSaving(false); }
  };

  const isDue = (item) => item.nextMaintenanceDate && new Date(item.nextMaintenanceDate) <= new Date(Date.now() + 7 * 86400000);

  return (
    <div className="eq-page">
      <div className="eq-header">
        <div>
          <h1>Equipment</h1>
          <p className="eq-subtitle">{total} item{total !== 1 ? 's' : ''}</p>
        </div>
        {isAdmin && (
          <button className="dash-btn dash-btn-primary" onClick={openNew}><FiPlus /> Add Equipment</button>
        )}
      </div>

      {/* KPI Cards */}
      {stats && (
        <div className="eq-kpi-row">
          <div className="eq-kpi-card">
            <span className="eq-kpi-label">Total Active</span>
            <span className="eq-kpi-value">{stats.total}</span>
          </div>
          <div className="eq-kpi-card eq-kpi-ok">
            <span className="eq-kpi-label">Operational</span>
            <span className="eq-kpi-value">{stats.operational}</span>
          </div>
          <div className="eq-kpi-card eq-kpi-maint">
            <span className="eq-kpi-label">In Maintenance</span>
            <span className="eq-kpi-value">{stats.inMaintenance}</span>
          </div>
          <div className="eq-kpi-card eq-kpi-due">
            <span className="eq-kpi-label">Maintenance Due</span>
            <span className="eq-kpi-value">{stats.maintenanceDue}</span>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="eq-filters">
        <div className="eq-search-wrap">
          <FiSearch className="eq-search-icon" />
          <input type="text" placeholder="Search name, ID, serial..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} className="eq-search" />
        </div>
        <div className="eq-filter-group">
          <FiFilter className="eq-filter-icon" />
          <select value={filterType} onChange={e => { setFilterType(e.target.value); setPage(1); }} className="eq-select">
            <option value="">All Types</option>
            {EQUIPMENT_TYPES.map(t => <option key={t} value={t}>{fmtLabel(t)}</option>)}
          </select>
          <select value={filterDept} onChange={e => { setFilterDept(e.target.value); setPage(1); }} className="eq-select">
            <option value="">All Depts</option>
            {DEPARTMENTS.map(d => <option key={d} value={d}>{fmtLabel(d)}</option>)}
          </select>
          <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }} className="eq-select">
            <option value="">All Statuses</option>
            {STATUSES.map(s => <option key={s} value={s}>{fmtLabel(s)}</option>)}
          </select>
          <label className="eq-checkbox-label">
            <input type="checkbox" checked={filterMaintDue} onChange={e => { setFilterMaintDue(e.target.checked); setPage(1); }} />
            Due Soon
          </label>
        </div>
      </div>

      {/* Table (desktop) */}
      {loading ? (
        <div className="eq-loading">Loading...</div>
      ) : items.length === 0 ? (
        <div className="eq-empty">No equipment found</div>
      ) : (
        <>
          <div className="eq-table-wrap">
            <table className="eq-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Dept</th>
                  <th>Serial #</th>
                  <th>Status</th>
                  <th>Next Maint.</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item._id} className={isDue(item) ? 'eq-row-due' : ''}>
                    <td className="eq-td-id">{item.equipmentId}</td>
                    <td className="eq-td-name">{item.name}{isDue(item) && <FiAlertTriangle style={{ color: '#f59e0b', marginLeft: 6 }} />}</td>
                    <td>{fmtLabel(item.type)}</td>
                    <td>{fmtLabel(item.department)}</td>
                    <td className="eq-td-serial">{item.serialNumber || '—'}</td>
                    <td><span className="eq-status-badge" style={{ background: statusColor(item.status) + '20', color: statusColor(item.status) }}>{fmtLabel(item.status)}</span></td>
                    <td>{fmtDate(item.nextMaintenanceDate)}</td>
                    {isAdmin && (
                      <td className="eq-actions">
                        <button className="dash-btn dash-btn-sm" onClick={() => openMaintenance(item)} title="Log Maintenance"><FiTool /></button>
                        <button className="dash-btn dash-btn-sm" onClick={() => openEdit(item)}>Edit</button>
                        <button className="dash-btn dash-btn-sm dash-btn-danger" onClick={() => handleDelete(item._id)}>Del</button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="eq-cards-mobile">
            {items.map(item => (
              <div key={item._id} className={`eq-card ${isDue(item) ? 'eq-card-due' : ''}`}>
                <div className="eq-card-header">
                  <span className="eq-card-id">{item.equipmentId}</span>
                  <span className="eq-status-badge" style={{ background: statusColor(item.status) + '20', color: statusColor(item.status) }}>{fmtLabel(item.status)}</span>
                </div>
                <h3 className="eq-card-name">{item.name}{isDue(item) && <FiAlertTriangle style={{ color: '#f59e0b', marginLeft: 6 }} />}</h3>
                <div className="eq-card-body">
                  <p><strong>Type:</strong> {fmtLabel(item.type)}</p>
                  <p><strong>Dept:</strong> {fmtLabel(item.department)}</p>
                  <p><strong>Serial:</strong> {item.serialNumber || '—'}</p>
                  <p><strong>Next Maint:</strong> {fmtDate(item.nextMaintenanceDate)}</p>
                </div>
                {isAdmin && (
                  <div className="eq-card-actions">
                    <button className="dash-btn dash-btn-sm" onClick={() => openMaintenance(item)}><FiTool /> Maintain</button>
                    <button className="dash-btn dash-btn-sm" onClick={() => openEdit(item)}>Edit</button>
                    <button className="dash-btn dash-btn-sm dash-btn-danger" onClick={() => handleDelete(item._id)}>Del</button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {pages > 1 && (
            <div className="eq-pagination">
              <button className="dash-btn dash-btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><FiChevronLeft /></button>
              <span>Page {page} of {pages}</span>
              <button className="dash-btn dash-btn-sm" disabled={page >= pages} onClick={() => setPage(p => p + 1)}><FiChevronRight /></button>
            </div>
          )}
        </>
      )}

      {/* Equipment Modal */}
      {showModal && (
        <div className="eq-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="eq-modal" onClick={e => e.stopPropagation()}>
            <h2>{editItem ? 'Edit Equipment' : 'Add Equipment'}</h2>
            <form onSubmit={handleSave} className="eq-form">
              <div className="eq-form-grid">
                <label>
                  Name *
                  <input type="text" value={formData.name} onChange={e => setFormData(f => ({ ...f, name: e.target.value }))} required />
                </label>
                <label>
                  Type *
                  <select value={formData.type} onChange={e => setFormData(f => ({ ...f, type: e.target.value }))} required>
                    <option value="">Select...</option>
                    {EQUIPMENT_TYPES.map(t => <option key={t} value={t}>{fmtLabel(t)}</option>)}
                  </select>
                </label>
                <label>
                  Department *
                  <select value={formData.department} onChange={e => setFormData(f => ({ ...f, department: e.target.value }))} required>
                    <option value="">Select...</option>
                    {DEPARTMENTS.map(d => <option key={d} value={d}>{fmtLabel(d)}</option>)}
                  </select>
                </label>
                <label>
                  Manufacturer
                  <input type="text" value={formData.manufacturer} onChange={e => setFormData(f => ({ ...f, manufacturer: e.target.value }))} />
                </label>
                <label>
                  Model
                  <input type="text" value={formData.model} onChange={e => setFormData(f => ({ ...f, model: e.target.value }))} />
                </label>
                <label>
                  Serial Number
                  <input type="text" value={formData.serialNumber} onChange={e => setFormData(f => ({ ...f, serialNumber: e.target.value }))} />
                </label>
                <label>
                  Purchase Date
                  <input type="date" value={formData.purchaseDate} onChange={e => setFormData(f => ({ ...f, purchaseDate: e.target.value }))} />
                </label>
                <label>
                  Warranty Expiry
                  <input type="date" value={formData.warrantyExpiry} onChange={e => setFormData(f => ({ ...f, warrantyExpiry: e.target.value }))} />
                </label>
                <label>
                  Maint. Interval (days)
                  <input type="number" value={formData.maintenanceInterval} onChange={e => setFormData(f => ({ ...f, maintenanceInterval: e.target.value }))} min={1} />
                </label>
                <label>
                  Next Maintenance
                  <input type="date" value={formData.nextMaintenanceDate} onChange={e => setFormData(f => ({ ...f, nextMaintenanceDate: e.target.value }))} />
                </label>
                <label>
                  Location
                  <input type="text" value={formData.location} onChange={e => setFormData(f => ({ ...f, location: e.target.value }))} placeholder="e.g. Lab Room 2" />
                </label>
                {editItem && (
                  <label>
                    Status
                    <select value={formData.status} onChange={e => setFormData(f => ({ ...f, status: e.target.value }))}>
                      {STATUSES.map(s => <option key={s} value={s}>{fmtLabel(s)}</option>)}
                    </select>
                  </label>
                )}
              </div>
              <label className="eq-form-full">
                Notes
                <textarea value={formData.notes} onChange={e => setFormData(f => ({ ...f, notes: e.target.value }))} rows={3} />
              </label>
              <div className="eq-form-actions">
                <button type="button" className="dash-btn" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="dash-btn dash-btn-primary" disabled={saving}>{saving ? 'Saving...' : editItem ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Maintenance Modal */}
      {showMaintModal && (
        <div className="eq-modal-overlay" onClick={() => setShowMaintModal(false)}>
          <div className="eq-modal" onClick={e => e.stopPropagation()}>
            <h2>Log Maintenance — {maintItem?.name}</h2>
            <form onSubmit={handleMaintSave} className="eq-form">
              <div className="eq-form-grid">
                <label>
                  Date *
                  <input type="date" value={maintForm.date} onChange={e => setMaintForm(f => ({ ...f, date: e.target.value }))} required />
                </label>
                <label>
                  Type *
                  <select value={maintForm.type} onChange={e => setMaintForm(f => ({ ...f, type: e.target.value }))} required>
                    {MAINT_TYPES.map(t => <option key={t} value={t}>{fmtLabel(t)}</option>)}
                  </select>
                </label>
                <label>
                  Performed By
                  <input type="text" value={maintForm.performedBy} onChange={e => setMaintForm(f => ({ ...f, performedBy: e.target.value }))} placeholder="Technician name" />
                </label>
                <label>
                  Cost (₦)
                  <input type="number" value={maintForm.cost} onChange={e => setMaintForm(f => ({ ...f, cost: e.target.value }))} min={0} />
                </label>
              </div>
              <label className="eq-form-full">
                Description *
                <textarea value={maintForm.description} onChange={e => setMaintForm(f => ({ ...f, description: e.target.value }))} rows={3} required />
              </label>
              <label className="eq-form-full">
                Notes
                <textarea value={maintForm.notes} onChange={e => setMaintForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
              </label>
              <div className="eq-form-actions">
                <button type="button" className="dash-btn" onClick={() => setShowMaintModal(false)}>Cancel</button>
                <button type="submit" className="dash-btn dash-btn-primary" disabled={maintSaving}>{maintSaving ? 'Saving...' : 'Log Maintenance'}</button>
              </div>
            </form>

            {/* History */}
            {maintHistory.length > 0 && (
              <div className="eq-maint-history">
                <h3>Recent Maintenance History</h3>
                {maintHistory.slice(0, 5).map((h, i) => (
                  <div key={i} className="eq-maint-entry">
                    <div className="eq-maint-entry-header">
                      <span className="eq-maint-type">{fmtLabel(h.type)}</span>
                      <span className="eq-maint-date">{fmtDate(h.date)}</span>
                    </div>
                    <p>{h.description}</p>
                    {h.performedBy && <p className="eq-maint-by">By: {h.performedBy}</p>}
                    {h.cost > 0 && <p className="eq-maint-cost">{fmt(h.cost)}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
