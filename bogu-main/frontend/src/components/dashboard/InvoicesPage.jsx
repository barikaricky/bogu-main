import { useState, useEffect, useCallback } from 'react';
import { invoiceAPI, patientAPI, exportAPI } from '../../services/api';
import {
  FiFileText, FiSearch, FiPlus, FiX, FiRefreshCw, FiDownload,
  FiChevronLeft, FiChevronRight, FiTrash2, FiDollarSign
} from 'react-icons/fi';
import './BillingPages.css';

const fmt = (v) => `₦${(v || 0).toLocaleString()}`;
const fmtD = (d) => new Date(d).toLocaleDateString('en-NG', { month: 'short', day: 'numeric', year: 'numeric' });

const STATUS_COLORS = {
  draft: '#9ca3af', sent: '#3b82f6', paid: '#22c55e',
  partial: '#f97316', overdue: '#ef4444', cancelled: '#6b7280',
};

const InvoicesPage = () => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showPayForm, setShowPayForm] = useState(null);
  const [patients, setPatients] = useState([]);
  const [items, setItems] = useState([{ description: '', unitPrice: '', quantity: 1 }]);
  const [form, setForm] = useState({ patient: '', discount: 0, discountType: 'fixed', tax: 0, notes: '', dueDate: '' });
  const [payForm, setPayForm] = useState({ amount: '', paymentMethod: 'cash', notes: '' });
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await invoiceAPI.getAll({ page, limit: 20, status: statusFilter || undefined });
      setInvoices(res.data.data);
      setTotalPages(Math.ceil((res.data.pagination?.total || 0) / 20) || 1);
    } catch (err) {
      console.error('Invoices fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openForm = async () => {
    try {
      const res = await patientAPI.getAll({ limit: 500 });
      setPatients(res.data.data || []);
    } catch { /* silent */ }
    setShowForm(true);
  };

  const addItem = () => setItems([...items, { description: '', unitPrice: '', quantity: 1 }]);
  const removeItem = (i) => setItems(items.filter((_, idx) => idx !== i));
  const updateItem = (i, field, value) => {
    const updated = [...items];
    updated[i][field] = value;
    setItems(updated);
  };

  const subtotal = items.reduce((sum, i) => sum + (parseFloat(i.unitPrice) || 0) * (parseInt(i.quantity) || 1), 0);
  const discountAmt = form.discountType === 'percentage' ? subtotal * ((parseFloat(form.discount) || 0) / 100) : (parseFloat(form.discount) || 0);
  const grandTotal = Math.max(0, subtotal - discountAmt + (parseFloat(form.tax) || 0));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.patient || items.length === 0 || !items[0].description) return;
    try {
      setSubmitting(true);
      const payload = {
        patient: form.patient,
        items: items.map(i => ({
          description: i.description,
          unitPrice: parseFloat(i.unitPrice) || 0,
          quantity: parseInt(i.quantity) || 1,
          total: (parseFloat(i.unitPrice) || 0) * (parseInt(i.quantity) || 1),
        })),
        discount: parseFloat(form.discount) || 0,
        discountType: form.discountType,
        tax: parseFloat(form.tax) || 0,
        notes: form.notes,
        dueDate: form.dueDate || undefined,
      };
      await invoiceAPI.create(payload);
      setShowForm(false);
      setForm({ patient: '', discount: 0, discountType: 'fixed', tax: 0, notes: '', dueDate: '' });
      setItems([{ description: '', unitPrice: '', quantity: 1 }]);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create invoice');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePay = async (e) => {
    e.preventDefault();
    if (!payForm.amount || !payForm.paymentMethod) return;
    try {
      setSubmitting(true);
      await invoiceAPI.pay(showPayForm._id, { ...payForm, amount: parseFloat(payForm.amount) });
      setShowPayForm(null);
      setPayForm({ amount: '', paymentMethod: 'cash', notes: '' });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to record payment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this invoice?')) return;
    try {
      await invoiceAPI.delete(id);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed');
    }
  };

  const filtered = search
    ? invoices.filter(inv =>
        inv.invoiceId?.toLowerCase().includes(search.toLowerCase()) ||
        `${inv.patient?.firstName} ${inv.patient?.lastName}`.toLowerCase().includes(search.toLowerCase())
      )
    : invoices;

  if (loading && invoices.length === 0) {
    return <div className="dash-loading"><div className="dash-loading-spinner"></div></div>;
  }

  return (
    <div className="billing-page fade-in">
      <div className="billing-header">
        <div>
          <h1 className="dash-page-title"><FiFileText className="title-icon" style={{ color: '#3b82f6' }} /> Invoices</h1>
          <p className="dash-page-subtitle">Create &amp; manage patient invoices</p>
        </div>
        <div className="billing-header-actions">
          <button className="dash-btn dash-btn-secondary" onClick={async () => { try { const { data } = await exportAPI.invoices(); const url = URL.createObjectURL(data); const a = document.createElement('a'); a.href = url; a.download = 'invoices.xlsx'; a.click(); URL.revokeObjectURL(url); } catch(e) { alert('Export failed'); } }} title="Export to Excel"><FiDownload size={14} /></button>
          <button className="dash-btn dash-btn-secondary" onClick={fetchData}><FiRefreshCw size={14} /></button>
          <button className="dash-btn dash-btn-primary" onClick={openForm}><FiPlus size={14} /> New Invoice</button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="billing-toolbar">
        <div className="billing-search">
          <FiSearch size={14} />
          <input placeholder="Search by ID or patient..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="sent">Sent</option>
          <option value="paid">Paid</option>
          <option value="partial">Partial</option>
          <option value="overdue">Overdue</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* Invoice cards */}
      <div className="billing-card-list">
        {filtered.length === 0 ? (
          <div className="billing-empty">No invoices found</div>
        ) : (
          filtered.map(inv => (
            <div key={inv._id} className="billing-record-card">
              <div className="billing-card-header">
                <span className="billing-card-id">{inv.invoiceId}</span>
                <span className="billing-card-badge" style={{ background: STATUS_COLORS[inv.status] || '#9ca3af' }}>
                  {inv.status?.toUpperCase()}
                </span>
              </div>
              <div className="billing-card-row">
                <span className="billing-card-patient">{inv.patient?.firstName} {inv.patient?.lastName}</span>
                <span className="billing-card-amount">{fmt(inv.grandTotal)}</span>
              </div>
              <div className="billing-card-meta">
                <span>{inv.items?.length || 0} item{inv.items?.length !== 1 ? 's' : ''}</span>
                {inv.dueDate && <span>Due: {fmtD(inv.dueDate)}</span>}
                <span>{fmtD(inv.createdAt)}</span>
              </div>
              {inv.paidAmount > 0 && inv.status !== 'paid' && (
                <div className="billing-card-progress">
                  <div className="billing-progress-bar">
                    <div className="billing-progress-fill" style={{ width: `${Math.min(100, (inv.paidAmount / inv.grandTotal) * 100)}%` }} />
                  </div>
                  <span>{fmt(inv.paidAmount)} / {fmt(inv.grandTotal)}</span>
                </div>
              )}
              <div className="billing-card-actions">
                {inv.status !== 'paid' && inv.status !== 'cancelled' && (
                  <button className="dash-btn dash-btn-sm dash-btn-primary" onClick={() => { setShowPayForm(inv); setPayForm({ amount: String(inv.grandTotal - (inv.paidAmount || 0)), paymentMethod: 'cash', notes: '' }); }}>
                    <FiDollarSign size={12} /> Pay
                  </button>
                )}
                {inv.status !== 'paid' && inv.status !== 'cancelled' && (
                  <button className="dash-btn dash-btn-sm dash-btn-danger" onClick={() => handleCancel(inv._id)}>
                    <FiTrash2 size={12} />
                  </button>
                )}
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

      {/* New Invoice modal */}
      {showForm && (
        <div className="billing-modal-overlay" onClick={() => setShowForm(false)}>
          <div className="billing-modal billing-modal-lg" onClick={e => e.stopPropagation()}>
            <div className="billing-modal-header">
              <h3>New Invoice</h3>
              <button onClick={() => setShowForm(false)}><FiX /></button>
            </div>
            <form onSubmit={handleSubmit} className="billing-form">
              <label>Patient *
                <select value={form.patient} onChange={e => setForm({ ...form, patient: e.target.value })} required>
                  <option value="">Select patient</option>
                  {patients.map(p => <option key={p._id} value={p._id}>{p.patientId} – {p.firstName} {p.lastName}</option>)}
                </select>
              </label>

              <div className="billing-items-header">
                <strong>Line Items</strong>
                <button type="button" className="dash-btn dash-btn-sm dash-btn-secondary" onClick={addItem}><FiPlus size={12} /> Add</button>
              </div>
              {items.map((item, i) => (
                <div key={i} className="billing-item-row">
                  <input placeholder="Description" value={item.description} onChange={e => updateItem(i, 'description', e.target.value)} required />
                  <input type="number" placeholder="Price" min="0" value={item.unitPrice} onChange={e => updateItem(i, 'unitPrice', e.target.value)} required />
                  <input type="number" placeholder="Qty" min="1" value={item.quantity} onChange={e => updateItem(i, 'quantity', e.target.value)} style={{ width: 60 }} />
                  {items.length > 1 && <button type="button" className="billing-item-remove" onClick={() => removeItem(i)}><FiX /></button>}
                </div>
              ))}

              <div className="billing-totals">
                <div className="billing-totals-row"><span>Subtotal</span><strong>{fmt(subtotal)}</strong></div>
                <div className="billing-discount-row">
                  <span>Discount</span>
                  <div className="billing-discount-inputs">
                    <input type="number" min="0" value={form.discount} onChange={e => setForm({ ...form, discount: e.target.value })} style={{ width: 80 }} />
                    <select value={form.discountType} onChange={e => setForm({ ...form, discountType: e.target.value })}>
                      <option value="fixed">₦</option>
                      <option value="percentage">%</option>
                    </select>
                  </div>
                </div>
                <div className="billing-totals-row"><span>Tax</span><input type="number" min="0" value={form.tax} onChange={e => setForm({ ...form, tax: e.target.value })} style={{ width: 100 }} /></div>
                <div className="billing-totals-row billing-grand-total"><span>Grand Total</span><strong>{fmt(grandTotal)}</strong></div>
              </div>

              <label>Due Date
                <input type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} />
              </label>
              <label>Notes
                <textarea rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </label>
              <button type="submit" className="dash-btn dash-btn-primary" disabled={submitting}>
                {submitting ? 'Creating...' : 'Create Invoice'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Pay Invoice modal */}
      {showPayForm && (
        <div className="billing-modal-overlay" onClick={() => setShowPayForm(null)}>
          <div className="billing-modal" onClick={e => e.stopPropagation()}>
            <div className="billing-modal-header">
              <h3>Pay Invoice {showPayForm.invoiceId}</h3>
              <button onClick={() => setShowPayForm(null)}><FiX /></button>
            </div>
            <p style={{ fontSize: 13, color: '#6b7280', margin: '0 0 12px' }}>
              Balance: {fmt(showPayForm.grandTotal - (showPayForm.paidAmount || 0))}
            </p>
            <form onSubmit={handlePay} className="billing-form">
              <label>Amount (₦) *
                <input type="number" min="0" step="0.01" value={payForm.amount} onChange={e => setPayForm({ ...payForm, amount: e.target.value })} required />
              </label>
              <label>Payment Method *
                <select value={payForm.paymentMethod} onChange={e => setPayForm({ ...payForm, paymentMethod: e.target.value })} required>
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="mobile_money">Mobile Money</option>
                  <option value="insurance">Insurance</option>
                </select>
              </label>
              <label>Notes
                <textarea rows={2} value={payForm.notes} onChange={e => setPayForm({ ...payForm, notes: e.target.value })} />
              </label>
              <button type="submit" className="dash-btn dash-btn-primary" disabled={submitting}>
                {submitting ? 'Processing...' : 'Record Payment'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InvoicesPage;
