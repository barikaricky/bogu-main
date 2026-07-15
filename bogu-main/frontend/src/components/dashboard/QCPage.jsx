import { useState, useEffect, useCallback } from 'react';
import { qualityControlAPI, equipmentAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { FiPlus, FiSearch, FiFilter, FiCheckCircle, FiAlertTriangle, FiXCircle, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import './QCPage.css';

const TEST_CATEGORIES = [
  'haematology','chemistry','microbiology','serology','urinalysis','parasitology',
  'blood_bank','hormones','tumour_markers','drug_monitoring','coagulation','immunology',
  'molecular','histopathology','cytology','liver_function','renal_function','lipid_profile',
  'thyroid_function','electrolytes','blood_sugar','other',
];
const CONTROL_LEVELS = ['low', 'normal', 'high'];

const statusIcon = (s) => {
  if (s === 'pass') return <FiCheckCircle style={{ color: '#22c55e' }} />;
  if (s === 'warning') return <FiAlertTriangle style={{ color: '#f59e0b' }} />;
  return <FiXCircle style={{ color: '#ef4444' }} />;
};
const statusLabel = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const fmtCat = (c) => c ? c.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) : '';

export default function QCPage() {
  const { user } = useAuth();
  const canCreate = ['admin', 'lab_technician'].includes(user?.role);

  const [records, setRecords] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterLevel, setFilterLevel] = useState('');

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [editRecord, setEditRecord] = useState(null);
  const [formData, setFormData] = useState({});
  const [saving, setSaving] = useState(false);

  // Equipment list for dropdown
  const [equipmentList, setEquipmentList] = useState([]);

  const fetchRecords = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit: 25 };
      if (search) params.search = search;
      if (filterCategory) params.testCategory = filterCategory;
      if (filterStatus) params.status = filterStatus;
      if (filterLevel) params.controlLevel = filterLevel;
      const { data } = await qualityControlAPI.getAll(params);
      setRecords(data.data);
      setPages(data.pages);
      setTotal(data.total);
    } catch { /* ignore */ } finally { setLoading(false); }
  }, [page, search, filterCategory, filterStatus, filterLevel]);

  const fetchStats = useCallback(async () => {
    try {
      const { data } = await qualityControlAPI.getStats();
      setStats(data.data);
    } catch { /* ignore */ }
  }, []);

  const fetchEquipment = useCallback(async () => {
    try {
      const { data } = await equipmentAPI.getAll({ limit: 200 });
      setEquipmentList(data.data || []);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => { fetchRecords(); }, [fetchRecords]);
  useEffect(() => { fetchStats(); fetchEquipment(); }, [fetchStats, fetchEquipment]);

  const openNew = () => {
    setEditRecord(null);
    setFormData({ testCategory: '', controlLevel: 'normal', parameter: '', expectedMin: '', expectedMax: '', actualValue: '', unit: '', equipment: '', lotNumber: '', expiryDate: '', notes: '' });
    setShowModal(true);
  };

  const openEdit = (rec) => {
    setEditRecord(rec);
    setFormData({
      testCategory: rec.testCategory || '',
      controlLevel: rec.controlLevel || 'normal',
      parameter: rec.parameter || '',
      expectedMin: rec.expectedMin ?? '',
      expectedMax: rec.expectedMax ?? '',
      actualValue: rec.actualValue ?? '',
      unit: rec.unit || '',
      equipment: rec.equipment?._id || '',
      lotNumber: rec.lotNumber || '',
      expiryDate: rec.expiryDate ? rec.expiryDate.slice(0, 10) : '',
      notes: rec.notes || '',
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...formData, expectedMin: Number(formData.expectedMin), expectedMax: Number(formData.expectedMax), actualValue: Number(formData.actualValue) };
      if (!payload.equipment) delete payload.equipment;
      if (editRecord) {
        await qualityControlAPI.update(editRecord._id, payload);
      } else {
        await qualityControlAPI.create(payload);
      }
      setShowModal(false);
      fetchRecords();
      fetchStats();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this QC record?')) return;
    try {
      await qualityControlAPI.delete(id);
      fetchRecords();
      fetchStats();
    } catch { alert('Delete failed'); }
  };

  return (
    <div className="qc-page">
      <div className="qc-header">
        <div>
          <h1>Quality Control</h1>
          <p className="qc-subtitle">{total} QC record{total !== 1 ? 's' : ''}</p>
        </div>
        {canCreate && (
          <button className="dash-btn dash-btn-primary" onClick={openNew}><FiPlus /> New QC Record</button>
        )}
      </div>

      {/* KPI Cards */}
      {stats && (
        <div className="qc-kpi-row">
          <div className="qc-kpi-card">
            <span className="qc-kpi-label">Last 30 Days</span>
            <span className="qc-kpi-value">{stats.last30Days}</span>
          </div>
          <div className="qc-kpi-card qc-kpi-pass">
            <span className="qc-kpi-label">Pass Rate</span>
            <span className="qc-kpi-value">{stats.passRate}%</span>
          </div>
          <div className="qc-kpi-card qc-kpi-fail">
            <span className="qc-kpi-label">Failures</span>
            <span className="qc-kpi-value">{stats.failed}</span>
          </div>
          <div className="qc-kpi-card qc-kpi-warn">
            <span className="qc-kpi-label">Warnings</span>
            <span className="qc-kpi-value">{stats.warnings}</span>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="qc-filters">
        <div className="qc-search-wrap">
          <FiSearch className="qc-search-icon" />
          <input type="text" placeholder="Search QC ID, parameter, lot..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} className="qc-search" />
        </div>
        <div className="qc-filter-group">
          <FiFilter className="qc-filter-icon" />
          <select value={filterCategory} onChange={e => { setFilterCategory(e.target.value); setPage(1); }} className="qc-select">
            <option value="">All Categories</option>
            {TEST_CATEGORIES.map(c => <option key={c} value={c}>{fmtCat(c)}</option>)}
          </select>
          <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }} className="qc-select">
            <option value="">All Statuses</option>
            <option value="pass">Pass</option>
            <option value="warning">Warning</option>
            <option value="fail">Fail</option>
          </select>
          <select value={filterLevel} onChange={e => { setFilterLevel(e.target.value); setPage(1); }} className="qc-select">
            <option value="">All Levels</option>
            {CONTROL_LEVELS.map(l => <option key={l} value={l}>{l.charAt(0).toUpperCase() + l.slice(1)}</option>)}
          </select>
        </div>
      </div>

      {/* Table (desktop) */}
      {loading ? (
        <div className="qc-loading">Loading...</div>
      ) : records.length === 0 ? (
        <div className="qc-empty">No QC records found</div>
      ) : (
        <>
          <div className="qc-table-wrap">
            <table className="qc-table">
              <thead>
                <tr>
                  <th>QC ID</th>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Parameter</th>
                  <th>Level</th>
                  <th>Expected</th>
                  <th>Actual</th>
                  <th>Status</th>
                  <th>By</th>
                  {canCreate && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {records.map(rec => (
                  <tr key={rec._id} className={rec.status === 'fail' ? 'qc-row-fail' : rec.status === 'warning' ? 'qc-row-warn' : ''}>
                    <td className="qc-td-id">{rec.qcId}</td>
                    <td>{fmtDate(rec.controlDate)}</td>
                    <td>{fmtCat(rec.testCategory)}</td>
                    <td>{rec.parameter}</td>
                    <td><span className={`qc-level qc-level-${rec.controlLevel}`}>{rec.controlLevel}</span></td>
                    <td>{rec.expectedMin} – {rec.expectedMax} {rec.unit}</td>
                    <td className="qc-actual">{rec.actualValue} {rec.unit}</td>
                    <td>{statusIcon(rec.status)} {statusLabel(rec.status)}</td>
                    <td>{rec.performedBy?.firstName} {rec.performedBy?.lastName?.[0]}.</td>
                    {canCreate && (
                      <td>
                        <button className="dash-btn dash-btn-sm" onClick={() => openEdit(rec)}>Edit</button>
                        {user?.role === 'admin' && <button className="dash-btn dash-btn-sm dash-btn-danger" onClick={() => handleDelete(rec._id)}>Del</button>}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="qc-cards-mobile">
            {records.map(rec => (
              <div key={rec._id} className={`qc-card ${rec.status === 'fail' ? 'qc-card-fail' : rec.status === 'warning' ? 'qc-card-warn' : ''}`}>
                <div className="qc-card-header">
                  <span className="qc-card-id">{rec.qcId}</span>
                  <span className="qc-card-status">{statusIcon(rec.status)} {statusLabel(rec.status)}</span>
                </div>
                <div className="qc-card-body">
                  <p><strong>Category:</strong> {fmtCat(rec.testCategory)}</p>
                  <p><strong>Parameter:</strong> {rec.parameter}</p>
                  <p><strong>Level:</strong> <span className={`qc-level qc-level-${rec.controlLevel}`}>{rec.controlLevel}</span></p>
                  <p><strong>Expected:</strong> {rec.expectedMin} – {rec.expectedMax} {rec.unit}</p>
                  <p><strong>Actual:</strong> {rec.actualValue} {rec.unit}</p>
                  <p><strong>Date:</strong> {fmtDate(rec.controlDate)}</p>
                  <p><strong>By:</strong> {rec.performedBy?.firstName} {rec.performedBy?.lastName?.[0]}.</p>
                </div>
                {canCreate && (
                  <div className="qc-card-actions">
                    <button className="dash-btn dash-btn-sm" onClick={() => openEdit(rec)}>Edit</button>
                    {user?.role === 'admin' && <button className="dash-btn dash-btn-sm dash-btn-danger" onClick={() => handleDelete(rec._id)}>Del</button>}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Pagination */}
          {pages > 1 && (
            <div className="qc-pagination">
              <button className="dash-btn dash-btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><FiChevronLeft /></button>
              <span>Page {page} of {pages}</span>
              <button className="dash-btn dash-btn-sm" disabled={page >= pages} onClick={() => setPage(p => p + 1)}><FiChevronRight /></button>
            </div>
          )}
        </>
      )}

      {/* Modal */}
      {showModal && (
        <div className="qc-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="qc-modal" onClick={e => e.stopPropagation()}>
            <h2>{editRecord ? 'Edit QC Record' : 'New QC Record'}</h2>
            <form onSubmit={handleSave} className="qc-form">
              <div className="qc-form-grid">
                <label>
                  Category *
                  <select value={formData.testCategory} onChange={e => setFormData(f => ({ ...f, testCategory: e.target.value }))} required>
                    <option value="">Select...</option>
                    {TEST_CATEGORIES.map(c => <option key={c} value={c}>{fmtCat(c)}</option>)}
                  </select>
                </label>
                <label>
                  Control Level *
                  <select value={formData.controlLevel} onChange={e => setFormData(f => ({ ...f, controlLevel: e.target.value }))} required>
                    {CONTROL_LEVELS.map(l => <option key={l} value={l}>{l.charAt(0).toUpperCase() + l.slice(1)}</option>)}
                  </select>
                </label>
                <label>
                  Parameter *
                  <input type="text" value={formData.parameter} onChange={e => setFormData(f => ({ ...f, parameter: e.target.value }))} required placeholder="e.g. Hemoglobin" />
                </label>
                <label>
                  Unit
                  <input type="text" value={formData.unit} onChange={e => setFormData(f => ({ ...f, unit: e.target.value }))} placeholder="e.g. g/dL" />
                </label>
                <label>
                  Expected Min *
                  <input type="number" step="any" value={formData.expectedMin} onChange={e => setFormData(f => ({ ...f, expectedMin: e.target.value }))} required />
                </label>
                <label>
                  Expected Max *
                  <input type="number" step="any" value={formData.expectedMax} onChange={e => setFormData(f => ({ ...f, expectedMax: e.target.value }))} required />
                </label>
                <label>
                  Actual Value *
                  <input type="number" step="any" value={formData.actualValue} onChange={e => setFormData(f => ({ ...f, actualValue: e.target.value }))} required />
                </label>
                <label>
                  Equipment
                  <select value={formData.equipment} onChange={e => setFormData(f => ({ ...f, equipment: e.target.value }))}>
                    <option value="">None</option>
                    {equipmentList.map(eq => <option key={eq._id} value={eq._id}>{eq.name} ({eq.equipmentId})</option>)}
                  </select>
                </label>
                <label>
                  Lot Number
                  <input type="text" value={formData.lotNumber} onChange={e => setFormData(f => ({ ...f, lotNumber: e.target.value }))} />
                </label>
                <label>
                  Expiry Date
                  <input type="date" value={formData.expiryDate} onChange={e => setFormData(f => ({ ...f, expiryDate: e.target.value }))} />
                </label>
              </div>
              <label className="qc-form-full">
                Notes
                <textarea value={formData.notes} onChange={e => setFormData(f => ({ ...f, notes: e.target.value }))} rows={3} />
              </label>
              <div className="qc-form-actions">
                <button type="button" className="dash-btn" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="dash-btn dash-btn-primary" disabled={saving}>{saving ? 'Saving...' : editRecord ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
