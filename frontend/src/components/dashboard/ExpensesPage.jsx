import { useState, useEffect, useCallback } from 'react';
import { expenseAPI } from '../../services/api';
import {
  FiSearch, FiPlus, FiX, FiRefreshCw,
  FiChevronLeft, FiChevronRight, FiTrash2, FiCheck,
  FiShoppingBag, FiEdit2
} from 'react-icons/fi';
import './BillingPages.css';

const fmt = (v) => `₦${(v || 0).toLocaleString()}`;
const fmtD = (d) => new Date(d).toLocaleDateString('en-NG', { month: 'short', day: 'numeric', year: 'numeric' });
const fmtC = (str) => str?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || '';

const CATEGORY_COLORS = {
  reagents: '#ef4444', equipment: '#3b82f6', maintenance: '#f97316',
  utilities: '#a855f7', salaries: '#22c55e', rent: '#06b6d4',
  supplies: '#eab308', transport: '#ec4899', other: '#6b7280',
};

const ExpensesPage = () => {
  const [expenses, setExpenses] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ category: 'supplies', description: '', amount: '', vendor: '', date: '', recurring: false, recurringPeriod: '' });
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [expRes, statsRes] = await Promise.all([
        expenseAPI.getAll({ page, limit: 20, category: catFilter || undefined }),
        expenseAPI.getStats(),
      ]);
      setExpenses(expRes.data.data);
      setTotalPages(Math.ceil((expRes.data.pagination?.total || 0) / 20) || 1);
      setStats(statsRes.data.data);
    } catch (err) {
      console.error('Expenses fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [page, catFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openNew = () => {
    setEditId(null);
    setForm({ category: 'supplies', description: '', amount: '', vendor: '', date: '', recurring: false, recurringPeriod: '' });
    setShowForm(true);
  };

  const openEdit = (exp) => {
    setEditId(exp._id);
    setForm({
      category: exp.category,
      description: exp.description,
      amount: String(exp.amount),
      vendor: exp.vendor || '',
      date: exp.date ? new Date(exp.date).toISOString().split('T')[0] : '',
      recurring: exp.recurring || false,
      recurringPeriod: exp.recurringPeriod || '',
    });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.category || !form.description || !form.amount) return;
    try {
      setSubmitting(true);
      const payload = { ...form, amount: parseFloat(form.amount), date: form.date || undefined };
      if (editId) {
        await expenseAPI.update(editId, payload);
      } else {
        await expenseAPI.create(payload);
      }
      setShowForm(false);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this expense?')) return;
    try {
      await expenseAPI.delete(id);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed');
    }
  };

  const handleApprove = async (id) => {
    try {
      await expenseAPI.approve(id);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed');
    }
  };

  const filtered = search
    ? expenses.filter(exp =>
        exp.expenseId?.toLowerCase().includes(search.toLowerCase()) ||
        exp.description?.toLowerCase().includes(search.toLowerCase()) ||
        exp.vendor?.toLowerCase().includes(search.toLowerCase())
      )
    : expenses;

  if (loading && !stats) {
    return <div className="dash-loading"><div className="dash-loading-spinner"></div></div>;
  }

  return (
    <div className="billing-page fade-in">
      <div className="billing-header">
        <div>
          <h1 className="dash-page-title"><FiShoppingBag className="title-icon" style={{ color: '#f97316' }} /> Expenses</h1>
          <p className="dash-page-subtitle">Track operational costs &amp; expenditures</p>
        </div>
        <div className="billing-header-actions">
          <button className="dash-btn dash-btn-secondary" onClick={fetchData}><FiRefreshCw size={14} /></button>
          <button className="dash-btn dash-btn-primary" onClick={openNew}><FiPlus size={14} /> Add Expense</button>
        </div>
      </div>

      {/* KPI Cards */}
      {stats && (
        <div className="billing-kpi-grid">
          <div className="billing-kpi">
            <div className="billing-kpi-icon orange"><FiShoppingBag /></div>
            <div><p className="billing-kpi-label">This Month</p><p className="billing-kpi-value">{fmt(stats.month?.total)}</p><span className="billing-kpi-sub">{stats.month?.count} entries</span></div>
          </div>
          <div className="billing-kpi">
            <div className="billing-kpi-icon red"><FiShoppingBag /></div>
            <div><p className="billing-kpi-label">Last Month</p><p className="billing-kpi-value">{fmt(stats.lastMonth)}</p></div>
          </div>
          <div className="billing-kpi">
            <div className="billing-kpi-icon purple"><FiShoppingBag /></div>
            <div><p className="billing-kpi-label">Year Total</p><p className="billing-kpi-value">{fmt(stats.year)}</p></div>
          </div>
        </div>
      )}

      {/* Category breakdown */}
      {stats?.byCategory?.length > 0 && (
        <div className="billing-methods">
          {stats.byCategory.map(c => (
            <div key={c._id} className="billing-method-chip" style={{ borderColor: CATEGORY_COLORS[c._id] || '#9ca3af' }}>
              <span className="billing-method-dot" style={{ background: CATEGORY_COLORS[c._id] || '#9ca3af' }} />
              <span>{fmtC(c._id)}</span>
              <strong>{fmt(c.total)}</strong>
            </div>
          ))}
        </div>
      )}

      {/* Toolbar */}
      <div className="billing-toolbar">
        <div className="billing-search">
          <FiSearch size={14} />
          <input placeholder="Search description or vendor..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select value={catFilter} onChange={e => { setCatFilter(e.target.value); setPage(1); }}>
          <option value="">All Categories</option>
          {['reagents', 'equipment', 'maintenance', 'utilities', 'salaries', 'rent', 'supplies', 'transport', 'other'].map(c => (
            <option key={c} value={c}>{fmtC(c)}</option>
          ))}
        </select>
      </div>

      {/* Expense cards */}
      <div className="billing-card-list">
        {filtered.length === 0 ? (
          <div className="billing-empty">No expenses found</div>
        ) : (
          filtered.map(exp => (
            <div key={exp._id} className="billing-record-card">
              <div className="billing-card-header">
                <span className="billing-card-id">{exp.expenseId}</span>
                <span className="billing-card-badge" style={{ background: CATEGORY_COLORS[exp.category] || '#9ca3af' }}>
                  {fmtC(exp.category)}
                </span>
              </div>
              <div className="billing-card-row">
                <span className="billing-card-patient">{exp.description}</span>
                <span className="billing-card-amount">{fmt(exp.amount)}</span>
              </div>
              <div className="billing-card-meta">
                {exp.vendor && <span>Vendor: {exp.vendor}</span>}
                <span>By: {exp.recordedBy?.firstName} {exp.recordedBy?.lastName}</span>
                <span>{fmtD(exp.date)}</span>
              </div>
              {exp.recurring && <span className="billing-recurring-badge">🔁 {fmtC(exp.recurringPeriod)}</span>}
              <div className="billing-card-actions">
                {!exp.approvedBy && (
                  <button className="dash-btn dash-btn-sm dash-btn-primary" onClick={() => handleApprove(exp._id)}>
                    <FiCheck size={12} /> Approve
                  </button>
                )}
                {exp.approvedBy && <span className="billing-approved-tag">✓ Approved</span>}
                <button className="dash-btn dash-btn-sm dash-btn-secondary" onClick={() => openEdit(exp)}>
                  <FiEdit2 size={12} />
                </button>
                <button className="dash-btn dash-btn-sm dash-btn-danger" onClick={() => handleDelete(exp._id)}>
                  <FiTrash2 size={12} />
                </button>
              </div>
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

      {/* Add/Edit Expense modal */}
      {showForm && (
        <div className="billing-modal-overlay" onClick={() => setShowForm(false)}>
          <div className="billing-modal" onClick={e => e.stopPropagation()}>
            <div className="billing-modal-header">
              <h3>{editId ? 'Edit Expense' : 'Add Expense'}</h3>
              <button onClick={() => setShowForm(false)}><FiX /></button>
            </div>
            <form onSubmit={handleSubmit} className="billing-form">
              <label>Category *
                <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} required>
                  {['reagents', 'equipment', 'maintenance', 'utilities', 'salaries', 'rent', 'supplies', 'transport', 'other'].map(c => (
                    <option key={c} value={c}>{fmtC(c)}</option>
                  ))}
                </select>
              </label>
              <label>Description *
                <input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} required />
              </label>
              <label>Amount (₦) *
                <input type="number" min="0" step="0.01" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} required />
              </label>
              <label>Vendor
                <input value={form.vendor} onChange={e => setForm({ ...form, vendor: e.target.value })} />
              </label>
              <label>Date
                <input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
              </label>
              <label className="billing-checkbox-label">
                <input type="checkbox" checked={form.recurring} onChange={e => setForm({ ...form, recurring: e.target.checked })} />
                Recurring expense
              </label>
              {form.recurring && (
                <label>Recurring Period
                  <select value={form.recurringPeriod} onChange={e => setForm({ ...form, recurringPeriod: e.target.value })}>
                    <option value="">Select</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </label>
              )}
              <button type="submit" className="dash-btn dash-btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : editId ? 'Update Expense' : 'Add Expense'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExpensesPage;
