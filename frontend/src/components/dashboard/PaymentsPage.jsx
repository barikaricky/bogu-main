import { useState, useEffect, useCallback } from 'react';
import { paymentAPI, patientAPI, exportAPI } from '../../services/api';
import {
  FiDollarSign, FiSearch, FiPlus, FiCalendar, FiDownload,
  FiCreditCard, FiX, FiRefreshCw, FiChevronLeft, FiChevronRight
} from 'react-icons/fi';
import './BillingPages.css';

const fmt = (v) => `₦${(v || 0).toLocaleString()}`;
const fmtD = (d) => new Date(d).toLocaleDateString('en-NG', { month: 'short', day: 'numeric', year: 'numeric' });
const fmtC = (str) => str?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || '';

const METHOD_COLORS = {
  cash: '#22c55e',
  card: '#3b82f6',
  bank_transfer: '#a855f7',
  mobile_money: '#f97316',
  insurance: '#06b6d4',
};

const PaymentsPage = () => {
  const [payments, setPayments] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [patients, setPatients] = useState([]);
  const [form, setForm] = useState({ patient: '', amount: '', paymentMethod: 'cash', notes: '' });
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [payRes, statsRes] = await Promise.all([
        paymentAPI.getAll({ page, limit: 20, method: methodFilter || undefined }),
        paymentAPI.getStats(),
      ]);
      setPayments(payRes.data.data);
      setTotalPages(Math.ceil((payRes.data.pagination?.total || 0) / 20) || 1);
      setStats(statsRes.data.data);
    } catch (err) {
      console.error('Payments fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [page, methodFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openForm = async () => {
    try {
      const res = await patientAPI.getAll({ limit: 500 });
      setPatients(res.data.data || []);
    } catch { /* silent */ }
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.patient || !form.amount || !form.paymentMethod) return;
    try {
      setSubmitting(true);
      await paymentAPI.create({ ...form, amount: parseFloat(form.amount) });
      setShowForm(false);
      setForm({ patient: '', amount: '', paymentMethod: 'cash', notes: '' });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to record payment');
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = search
    ? payments.filter(p =>
        p.paymentId?.toLowerCase().includes(search.toLowerCase()) ||
        `${p.patient?.firstName} ${p.patient?.lastName}`.toLowerCase().includes(search.toLowerCase())
      )
    : payments;

  if (loading && !stats) {
    return <div className="dash-loading"><div className="dash-loading-spinner"></div></div>;
  }

  return (
    <div className="billing-page fade-in">
      <div className="billing-header">
        <div>
          <h1 className="dash-page-title"><FiCreditCard className="title-icon" style={{ color: '#22c55e' }} /> Payments</h1>
          <p className="dash-page-subtitle">Record &amp; track all incoming payments</p>
        </div>
        <div className="billing-header-actions">
          <button className="dash-btn dash-btn-secondary" onClick={async () => { try { const { data } = await exportAPI.payments(); const url = URL.createObjectURL(data); const a = document.createElement('a'); a.href = url; a.download = 'payments.xlsx'; a.click(); URL.revokeObjectURL(url); } catch(e) { alert('Export failed'); } }} title="Export to Excel"><FiDownload size={14} /></button>
          <button className="dash-btn dash-btn-secondary" onClick={fetchData}><FiRefreshCw size={14} /></button>
          <button className="dash-btn dash-btn-primary" onClick={openForm}><FiPlus size={14} /> Record Payment</button>
        </div>
      </div>

      {/* KPI Cards */}
      {stats && (
        <div className="billing-kpi-grid">
          <div className="billing-kpi">
            <div className="billing-kpi-icon green"><FiDollarSign /></div>
            <div><p className="billing-kpi-label">Today</p><p className="billing-kpi-value">{fmt(stats.today?.total)}</p><span className="billing-kpi-sub">{stats.today?.count} payments</span></div>
          </div>
          <div className="billing-kpi">
            <div className="billing-kpi-icon blue"><FiCalendar /></div>
            <div><p className="billing-kpi-label">This Month</p><p className="billing-kpi-value">{fmt(stats.month?.total)}</p><span className="billing-kpi-sub">{stats.month?.count} payments</span></div>
          </div>
          <div className="billing-kpi">
            <div className="billing-kpi-icon purple"><FiDollarSign /></div>
            <div><p className="billing-kpi-label">All Time</p><p className="billing-kpi-value">{fmt(stats.all?.total)}</p><span className="billing-kpi-sub">{stats.all?.count} total</span></div>
          </div>
        </div>
      )}

      {/* Methods breakdown */}
      {stats?.byMethod?.length > 0 && (
        <div className="billing-methods">
          {stats.byMethod.map(m => (
            <div key={m._id} className="billing-method-chip" style={{ borderColor: METHOD_COLORS[m._id] || '#9ca3af' }}>
              <span className="billing-method-dot" style={{ background: METHOD_COLORS[m._id] || '#9ca3af' }} />
              <span>{fmtC(m._id)}</span>
              <strong>{fmt(m.total)}</strong>
            </div>
          ))}
        </div>
      )}

      {/* Toolbar */}
      <div className="billing-toolbar">
        <div className="billing-search">
          <FiSearch size={14} />
          <input placeholder="Search by ID or patient..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select value={methodFilter} onChange={e => { setMethodFilter(e.target.value); setPage(1); }}>
          <option value="">All Methods</option>
          <option value="cash">Cash</option>
          <option value="card">Card</option>
          <option value="bank_transfer">Bank Transfer</option>
          <option value="mobile_money">Mobile Money</option>
          <option value="insurance">Insurance</option>
        </select>
      </div>

      {/* Payment cards list */}
      <div className="billing-card-list">
        {filtered.length === 0 ? (
          <div className="billing-empty">No payments found</div>
        ) : (
          filtered.map(p => (
            <div key={p._id} className="billing-record-card">
              <div className="billing-card-header">
                <span className="billing-card-id">{p.paymentId}</span>
                <span className="billing-card-badge" style={{ background: METHOD_COLORS[p.paymentMethod] || '#9ca3af' }}>
                  {fmtC(p.paymentMethod)}
                </span>
              </div>
              <div className="billing-card-row">
                <span className="billing-card-patient">{p.patient?.firstName} {p.patient?.lastName}</span>
                <span className="billing-card-amount">{fmt(p.amount)}</span>
              </div>
              <div className="billing-card-meta">
                <span>By: {p.receivedBy?.firstName} {p.receivedBy?.lastName}</span>
                <span>{fmtD(p.createdAt)}</span>
              </div>
              {p.notes && <p className="billing-card-notes">{p.notes}</p>}
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="billing-pagination">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}><FiChevronLeft /></button>
          <span>Page {page} of {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><FiChevronRight /></button>
        </div>
      )}

      {/* Record Payment modal */}
      {showForm && (
        <div className="billing-modal-overlay" onClick={() => setShowForm(false)}>
          <div className="billing-modal" onClick={e => e.stopPropagation()}>
            <div className="billing-modal-header">
              <h3>Record Payment</h3>
              <button onClick={() => setShowForm(false)}><FiX /></button>
            </div>
            <form onSubmit={handleSubmit} className="billing-form">
              <label>Patient *
                <select value={form.patient} onChange={e => setForm({ ...form, patient: e.target.value })} required>
                  <option value="">Select patient</option>
                  {patients.map(p => <option key={p._id} value={p._id}>{p.patientId} – {p.firstName} {p.lastName}</option>)}
                </select>
              </label>
              <label>Amount (₦) *
                <input type="number" min="0" step="0.01" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} required />
              </label>
              <label>Payment Method *
                <select value={form.paymentMethod} onChange={e => setForm({ ...form, paymentMethod: e.target.value })} required>
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="mobile_money">Mobile Money</option>
                  <option value="insurance">Insurance</option>
                </select>
              </label>
              <label>Notes
                <textarea rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </label>
              <button type="submit" className="dash-btn dash-btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : 'Record Payment'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentsPage;
