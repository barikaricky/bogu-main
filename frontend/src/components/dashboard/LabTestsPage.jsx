import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { labTestAPI, exportAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { FiPlus, FiSearch, FiEdit2, FiTrash2, FiX, FiActivity, FiCheckCircle, FiDownload, FiAlertCircle, FiRefreshCw, FiInfo, FiUpload, FiFile, FiImage, FiDroplet, FiPlay } from 'react-icons/fi';
import SuccessToast from './SuccessToast';
import { generateLabTestPDF } from './PDFGenerator';
import PatientSearch from './PatientSearch';
import { LAB_TEST_TEMPLATES, autoDetectStatus, generateResultConclusion } from './TestTemplates';
import './PatientSearch.css';
import './SmartTemplates.css';
import './ClinicalPages.css';

/* ── Enum values that EXACTLY match backend/models/LabTest.js ── */
const TEST_CATEGORIES = [
  { value: 'fbc_serology_female', label: 'FBC and Serology (Female)' },
  { value: 'fbc_serology_children', label: 'FBC & Serology (Children)' },
  { value: 'fbc_men', label: 'FBC & Serology (Male)' },
  { value: 'serology_forum', label: 'Serology Forum' },
  { value: 'culture_women', label: 'Culture for Women' },
  { value: 'other', label: 'Other / Custom Test' },
];

const SAMPLE_TYPES = [
  { value: 'blood', label: 'Blood' },
  { value: 'urine', label: 'Urine' },
  { value: 'stool', label: 'Stool' },
  { value: 'semen', label: 'Semen' },
  { value: 'swab', label: 'Swab' },
  { value: 'other', label: 'Other' },
];

const PRIORITIES = [
  { value: 'routine', label: 'Routine' },
  { value: 'urgent', label: 'Urgent' },
  { value: 'emergency', label: 'Emergency' },
];

const STATUS_SUGGESTIONS = [
  'Normal',
  'Abnormal',
  'Critical',
  'Reactive',
  'Non-Reactive',
  'Positive',
  'Negative',
  'Seen',
  'Not Seen',
  'Detected',
  'Not Detected',
  'Present',
  'Absent',
  'Raised Titre',
  'Insignificant',
  'Significant',
];

const normalizeStatus = (status = '') => String(status).trim().toLowerCase();

const isSystemStatus = (status = '') => ['', 'normal', 'abnormal', 'critical'].includes(normalizeStatus(status));

const getStatusTone = (status = '') => {
  const normalized = normalizeStatus(status);
  if (!normalized) return '';
  if (normalized === 'critical') return 'critical';
  if (
    normalized === 'abnormal' ||
    normalized === 'reactive' ||
    normalized === 'positive' ||
    normalized === 'detected' ||
    normalized === 'seen' ||
    normalized === 'present' ||
    normalized === 'significant' ||
    normalized.includes('raised titre') ||
    normalized.includes('raised titer')
  ) {
    return 'abnormal';
  }
  if (
    normalized === 'normal' ||
    normalized === 'negative' ||
    normalized === 'non-reactive' ||
    normalized === 'not seen' ||
    normalized === 'not detected' ||
    normalized === 'absent' ||
    normalized === 'insignificant' ||
    normalized === 'within range'
  ) {
    return 'normal';
  }
  return 'custom';
};

/* ── Friendly error parser ── */
const parseError = (err) => {
  const msg = err?.response?.data?.message || err?.message || '';
  if (msg.includes('validation failed')) {
    const parts = msg.split(': ').slice(1).join(': ');
    return parts.split(', ').map(e => {
      if (e.includes('patient') && e.includes('ObjectId')) return 'Please select a patient from the list';
      if (e.includes('testCategory') && e.includes('not a valid enum')) return 'Please choose a valid test category';
      if (e.includes('sampleType') && e.includes('not a valid enum')) return 'Please choose a valid sample type';
      if (e.includes('priority') && e.includes('not a valid enum')) return 'Please choose a valid priority level';
      if (e.includes('required')) {
        const field = e.split('`')[1] || 'A required field';
        const names = { patient: 'Patient', testName: 'Test Name', testCategory: 'Test Category' };
        return `${names[field] || field} is required`;
      }
      return e;
    });
  }
  if (msg.includes('ObjectId')) return ['Please select a valid patient from the search list'];
  return [msg || 'Something went wrong. Please try again.'];
};

const FormError = ({ errors, onClose }) => {
  if (!errors || errors.length === 0) return null;
  return (
    <div className="form-error-toast">
      <div className="form-error-icon"><FiAlertCircle /></div>
      <div className="form-error-body">
        <strong>Please fix the following:</strong>
        <ul>{errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
      </div>
      <button className="form-error-close" onClick={onClose}><FiX /></button>
    </div>
  );
};

/* ══════════════════════════════════════
   TEST ORDER MODAL (unchanged from before)
   ══════════════════════════════════════ */
const TestModal = ({ isOpen, onClose, onSave, test, pageMode = false }) => {
  const [form, setForm] = useState({
    patient: '', testName: '', testCategory: 'fbc_serology_female',
    priority: 'routine', testDescription: '', sampleType: ['blood'],
    price: '', paymentStatus: 'unpaid', amountPaid: ''
  });
  const [patientValue, setPatientValue] = useState(null);
  const [errors, setErrors] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (test) {
      setForm({
        patient: test.patient?._id || test.patient || '',
        testName: test.testName || '',
        testCategory: test.testCategory || 'fbc_serology_female',
        priority: test.priority || 'routine',
        testDescription: test.testDescription || '',
        sampleType: Array.isArray(test.sampleType)
          ? test.sampleType
          : (test.sampleType ? [test.sampleType] : ['blood']),
        price: test.price || '',
        paymentStatus: test.paymentStatus || 'unpaid',
        amountPaid: test.amountPaid || ''
      });
      setPatientValue(test.patient || null);
    } else {
      setForm({
        patient: '', testName: '', testCategory: 'fbc_serology_female',
        priority: 'routine', testDescription: '', sampleType: ['blood'],
        price: '', paymentStatus: 'unpaid', amountPaid: ''
      });
      setPatientValue(null);
    }
    setErrors([]);
  }, [test, isOpen]);

  const validate = () => {
    const errs = [];
    if (!form.patient) errs.push('Please select a patient — search by name, ID, or phone');
    if (!form.testName.trim()) errs.push('Test Name is required (e.g., "Full Blood Count")');
    if (!form.testCategory) errs.push('Please select a Test Category');
    return errs;
  };

  const toggleSampleType = (value) => {
    const current = Array.isArray(form.sampleType) ? form.sampleType : [];
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    setForm({ ...form, sampleType: next.length ? next : ['blood'] });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validate();
    if (clientErrors.length > 0) { setErrors(clientErrors); return; }
    setErrors([]);
    setSaving(true);
    try { await onSave(form); } catch (err) { setErrors(parseError(err)); } finally { setSaving(false); }
  };

  if (!isOpen) return null;

  const modalContent = (
      <div className="dash-modal clinical-popup" onClick={(e) => e.stopPropagation()}>
        <div className="dash-modal-header">
          <h3>{test ? '✏️ Edit Lab Test' : '🧪 Order New Lab Test'}</h3>
          <button className="dash-modal-close" onClick={onClose}><FiX /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="dash-modal-body">
            <FormError errors={errors} onClose={() => setErrors([])} />

            <div className="form-group">
              <label>Patient *</label>
              <PatientSearch
                value={patientValue}
                onSelect={(id, patient) => { setForm({...form, patient: id}); setPatientValue(patient); }}
                placeholder="Search patient by name, ID, or phone..."
              />
              <span className="form-hint">Start typing to search. If patient doesn't exist, create one first.</span>
            </div>

            <h4 style={{ color: '#374151', fontSize: '15px', margin: '20px 0 12px', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px' }}>Test Details</h4>
            <div className="form-row">
              <div className="form-group">
                <label>Test Name *</label>
                <input type="text" value={form.testName} onChange={(e) => setForm({...form, testName: e.target.value})} placeholder="e.g., Full Blood Count, Malaria Parasite" />
              </div>
              <div className="form-group">
                <label>Test Category *</label>
                <select value={form.testCategory} onChange={(e) => setForm({...form, testCategory: e.target.value})}>
                  {TEST_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Sample Type (Select one or more)</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px', marginTop: '6px' }}>
                  {SAMPLE_TYPES.map((s) => (
                    <label key={s.value} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#374151' }}>
                      <input
                        type="checkbox"
                        checked={(form.sampleType || []).includes(s.value)}
                        onChange={() => toggleSampleType(s.value)}
                      />
                      {s.label}
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label>Priority</label>
                <select value={form.priority} onChange={(e) => setForm({...form, priority: e.target.value})}>
                  {PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Clinical Notes / Description</label>
              <textarea value={form.testDescription} onChange={(e) => setForm({...form, testDescription: e.target.value})} placeholder="Relevant clinical notes, reason for test, symptoms..." rows={3} />
            </div>

            <h4 style={{ color: '#374151', fontSize: '15px', margin: '20px 0 12px', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px' }}>Payment Information</h4>
            <div className="form-row">
              <div className="form-group">
                <label>Test Fee (₦)</label>
                <input type="number" min="0" step="100" value={form.price} onChange={(e) => setForm({...form, price: e.target.value})} placeholder="e.g., 5000" />
              </div>
              <div className="form-group">
                <label>Amount Paid (₦)</label>
                <input type="number" min="0" step="100" value={form.amountPaid} onChange={(e) => setForm({...form, amountPaid: e.target.value})} placeholder="0" />
              </div>
            </div>
            <div className="form-group form-half">
              <label>Payment Status</label>
              <select value={form.paymentStatus} onChange={(e) => setForm({...form, paymentStatus: e.target.value})}>
                <option value="unpaid">Unpaid</option>
                <option value="partial">Partial Payment</option>
                <option value="paid">Fully Paid</option>
              </select>
            </div>
          </div>
          <div className="dash-modal-footer">
            <button type="button" className="dash-btn dash-btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="dash-btn dash-btn-primary" disabled={saving}>
              {saving ? 'Saving...' : test ? 'Update Test' : '🧪 Order Test'}
            </button>
          </div>
        </form>
      </div>
  );

  if (pageMode) {
    return <div className="clinical-form-page">{modalContent}</div>;
  }

  return (
    <div className="dash-modal-overlay" onClick={onClose}>
      {modalContent}
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   SMART RESULTS ENTRY MODAL
   Auto-populates parameters from TestTemplates based on testCategory.
   Lab scientist can add / remove / edit any row.
   Status auto-detects from value vs reference range.
   Shows interpretation hints for abnormal values.
   ══════════════════════════════════════════════════════════════ */
const EMPTY_RESULT_ROW = { parameter: '', value: '', unit: '', referenceRange: '', status: '', hint: null };

const ResultsModal = ({ isOpen, onClose, onSave, test, pageMode = false }) => {
  const [results, setResults] = useState([{ ...EMPTY_RESULT_ROW }]);
  const [resultNotes, setResultNotes] = useState('');
  const [resultSummary, setResultSummary] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [expandedHint, setExpandedHint] = useState(null); // index of row showing hint

  const loadTemplate = useCallback((category) => {
    const template = LAB_TEST_TEMPLATES[category];
    if (template && template.parameters.length > 0) {
      setResults(template.parameters.map(p => ({
        parameter: p.parameter,
        value: '',
        unit: p.unit,
        referenceRange: p.referenceRange,
        status: '',
        hint: p.hint || null
      })));
    } else {
      setResults([{ ...EMPTY_RESULT_ROW }]);
    }
  }, []);

  /* Load template or existing results when modal opens */
  useEffect(() => {
    if (!test) return;
    if (test.results?.length > 0) {
      const template = LAB_TEST_TEMPLATES[test.testCategory];
      const existingResults = test.results.map(r => {
        const tpl = template?.parameters?.find(p => p.parameter === r.parameter);
        return { ...r, hint: tpl?.hint || null };
      });
      setResults(existingResults);
      setResultNotes(test.resultNotes || '');
      setResultSummary(test.resultSummary || '');
    } else {
      loadTemplate(test.testCategory);
      setResultNotes('');
      setResultSummary('');
    }
    setExpandedHint(null);
  }, [test, isOpen, loadTemplate]);

  const addRow = () => setResults([...results, { ...EMPTY_RESULT_ROW }]);

  const updateRow = (idx, field, val) => {
    const updated = [...results];
    updated[idx] = { ...updated[idx], [field]: val };

    if (field === 'status') {
      setResults(updated);
      return;
    }

    if (field === 'value') {
      const detected = autoDetectStatus(val, updated[idx].referenceRange);
      if (detected && isSystemStatus(updated[idx].status)) {
        updated[idx].status = detected;
      } else if (isSystemStatus(updated[idx].status)) {
        const refHasNumbers = /[\d]/.test(updated[idx].referenceRange || '');
        if (!val || !refHasNumbers) updated[idx].status = '';
      }
    }

    if (field === 'referenceRange' && isSystemStatus(updated[idx].status) && updated[idx].value) {
      const detected = autoDetectStatus(updated[idx].value, val);
      updated[idx].status = detected || '';
    }

    setResults(updated);
  };

  const removeRow = (idx) => setResults(results.filter((_, i) => i !== idx));

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    setUploadedFiles(prev => [...prev, ...files]);
  };

  const removeFile = (idx) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanResults = results
        .filter(r => r.parameter.trim())
        .map((row) => {
          const cleaned = { ...row };
          delete cleaned.hint;
          return cleaned;
        });

      // Create FormData for file upload support
      const formData = new FormData();
      formData.append('results', JSON.stringify(cleanResults));
      formData.append('resultNotes', resultNotes);
      formData.append('resultSummary', resultSummary);

      // Append files
      uploadedFiles.forEach(file => {
        formData.append('attachments', file);
      });

      await onSave(formData);
    } catch { /* parent handles */ } finally { setSaving(false); }
  };

  const getStatusColor = (status) => {
    const tone = getStatusTone(status);
    if (tone === 'critical') return '#dc2626';
    if (tone === 'abnormal') return '#f59e0b';
    if (tone === 'normal') return '#22c55e';
    if (tone === 'custom') return '#1d4ed8';
    return '#9ca3af';
  };

  const getHintText = (row) => {
    if (!row.hint || !row.status) return null;
    if (row.status === 'abnormal') {
      // Try to determine if high or low
      const num = parseFloat(row.value);
      const dashMatch = row.referenceRange?.match(/([\d.]+)\s*[-–]\s*([\d.]+)/);
      if (!isNaN(num) && dashMatch) {
        const low = parseFloat(dashMatch[1]);
        if (num < low) return row.hint.low;
        return row.hint.high;
      }
      return row.hint.high || row.hint.low || '';
    }
    if (row.status === 'critical') return row.hint.high || row.hint.low || 'Critical value — requires immediate attention';
    if (row.status === 'normal') return row.hint.normal || '';
    return null;
  };

  if (!isOpen || !test) return null;

  const template = LAB_TEST_TEMPLATES[test.testCategory];
  const templateName = template?.name || TEST_CATEGORIES.find(c => c.value === test.testCategory)?.label || 'Lab Test';

  const modalContent = (
      <div className="dash-modal smart-results-modal clinical-popup" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '960px' }}>
        <div className="dash-modal-header">
          <h3>📋 Enter Results — {test?.testName}</h3>
          <button className="dash-modal-close" onClick={onClose}><FiX /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="dash-modal-body">
            {/* Test Order Details - What receptionist/pharmacist entered */}
            <div className="test-detail-panel">
              <h4>📋 Test Order Details</h4>
              <div className="test-detail-grid">
                <div className="test-detail-item">
                  <div className="test-detail-label">Patient Name</div>
                  <div className="test-detail-value">{test?.patient?.firstName} {test?.patient?.lastName}</div>
                </div>
                <div className="test-detail-item">
                  <div className="test-detail-label">Patient ID</div>
                  <div className="test-detail-value">{test?.patient?.patientId}</div>
                </div>
                <div className="test-detail-item">
                  <div className="test-detail-label">Test Ordered</div>
                  <div className="test-detail-value">{test?.testName}</div>
                </div>
                <div className="test-detail-item">
                  <div className="test-detail-label">Category</div>
                  <div className="test-detail-value">{templateName}</div>
                </div>
                <div className="test-detail-item">
                  <div className="test-detail-label">Sample Type</div>
                  <div className="test-detail-value">{test?.sampleType?.join(', ') || 'Blood'}</div>
                </div>
                <div className="test-detail-item">
                  <div className="test-detail-label">Priority</div>
                  <div className="test-detail-value" style={{ color: test?.priority === 'urgent' ? '#f59e0b' : test?.priority === 'emergency' ? '#ef4444' : '#22c55e' }}>
                    {test?.priority?.toUpperCase() || 'ROUTINE'}
                  </div>
                </div>
                {test?.testDescription && (
                  <div className="test-detail-item test-detail-full">
                    <div className="test-detail-label">Clinical Notes / Indication</div>
                    <div className="test-detail-value">{test.testDescription}</div>
                  </div>
                )}
                <div className="test-detail-item">
                  <div className="test-detail-label">Ordered By</div>
                  <div className="test-detail-value">{test?.orderedBy?.firstName} {test?.orderedBy?.lastName}</div>
                </div>
                <div className="test-detail-item">
                  <div className="test-detail-label">Order Date</div>
                  <div className="test-detail-value">{new Date(test?.orderedAt).toLocaleString()}</div>
                </div>
              </div>
            </div>

            {/* Patient Info Bar */}
            <div className="form-section">
              <div className="form-section-title">👤 Patient</div>
              <div className="smart-patient-bar">
                <div className="smart-patient-name">{test?.patient?.firstName} {test?.patient?.lastName}</div>
                <div className="smart-patient-id">{test?.patient?.patientId}</div>
                <div className="smart-patient-test">{templateName}</div>
              </div>
            </div>

            {/* Template info banner */}
            {template && template.parameters.length > 0 && (
              <div className="smart-template-banner">
                <FiInfo size={16} />
                <span><strong>{template.parameters.length} parameters</strong> auto-loaded for <strong>{templateName}</strong>. You can edit, add, or remove any row.</span>
                <button type="button" className="smart-reload-btn" onClick={() => loadTemplate(test.testCategory)} title="Reset to default template">
                  <FiRefreshCw size={14} /> Reload Template
                </button>
              </div>
            )}

            {/* Results Table */}
            <div className="form-section">
              <div className="form-section-title">🔬 Test Results</div>
              <div className="smart-table-wrap">
                <table className="smart-results-table">
                  <thead>
                    <tr>
                      <th style={{ width: '28%' }}>Parameter</th>
                      <th style={{ width: '14%' }}>Result</th>
                      <th style={{ width: '12%' }}>Unit</th>
                      <th style={{ width: '16%' }}>Reference Range</th>
                      <th style={{ width: '14%' }}>Status / Interpretation</th>
                      <th style={{ width: '10%' }}>Hint</th>
                      <th style={{ width: '6%' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((r, i) => {
                      const hintText = getHintText(r);
                      const statusTone = getStatusTone(r.status);
                      return (
                        <>
                          <tr key={i} className={`smart-result-row ${statusTone === 'abnormal' ? 'row-abnormal' : ''} ${statusTone === 'critical' ? 'row-critical' : ''}`}>
                            <td>
                              <input type="text" value={r.parameter} onChange={(e) => updateRow(i, 'parameter', e.target.value)}
                                placeholder="e.g., Haemoglobin" className="smart-input smart-input-param" />
                            </td>
                            <td>
                              <input type="text" value={r.value} onChange={(e) => updateRow(i, 'value', e.target.value)}
                                placeholder="Value" className={`smart-input smart-input-value ${statusTone === 'abnormal' ? 'input-abnormal' : ''} ${statusTone === 'critical' ? 'input-critical' : ''}`} />
                            </td>
                            <td>
                              <input type="text" value={r.unit} onChange={(e) => updateRow(i, 'unit', e.target.value)}
                                placeholder="Unit" className="smart-input smart-input-unit" />
                            </td>
                            <td>
                              <input type="text" value={r.referenceRange} onChange={(e) => updateRow(i, 'referenceRange', e.target.value)}
                                placeholder="Ref. Range" className="smart-input smart-input-ref" />
                            </td>
                            <td>
                              <input
                                type="text"
                                list="lab-status-options"
                                value={r.status || ''}
                                onChange={(e) => updateRow(i, 'status', e.target.value)}
                                className="smart-input smart-input-status"
                                placeholder="Normal, Reactive, Titre..."
                                style={{ color: getStatusColor(r.status), fontWeight: r.status ? 600 : 400 }}
                                title="Choose a suggested status or type a professional interpretation manually"
                              />
                            </td>
                            <td style={{ textAlign: 'center' }}>
                              {r.hint && (
                                <button type="button" className="smart-hint-btn" onClick={() => setExpandedHint(expandedHint === i ? null : i)}
                                  title="View interpretation">
                                  <FiInfo size={16} style={{ color: hintText ? getStatusColor(r.status) : '#9ca3af' }} />
                                </button>
                              )}
                            </td>
                            <td>
                              <button type="button" onClick={() => removeRow(i)} className="smart-remove-btn" title="Remove row"><FiX size={16} /></button>
                            </td>
                          </tr>
                          {expandedHint === i && hintText && (
                            <tr key={`hint-${i}`} className="smart-hint-row">
                              <td colSpan={7}>
                                <div className={`smart-hint-box ${r.status}`}>
                                  <FiInfo size={14} />
                                  <span><strong>{r.parameter}:</strong> {hintText}</span>
                                </div>
                              </td>
                            </tr>
                          )}
                        </>
                      );
                    })}
                  </tbody>
                </table>
                <datalist id="lab-status-options">
                  {STATUS_SUGGESTIONS.map((status) => (
                    <option key={status} value={status} />
                  ))}
                </datalist>
              </div>
              <span className="form-hint" style={{ marginTop: '8px', display: 'inline-block' }}>
                Choose a suggested status or type your own professional wording. Custom entries are preserved on the printed report.
              </span>
              <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={addRow} style={{ marginTop: '10px' }}>
                <FiPlus /> Add Parameter Row
              </button>
            </div>

            {/* File Upload Section - Mobile Friendly */}
            <div className="form-section">
              <div className="form-section-title">📄 Upload Offline Results (Optional)</div>
              <div className="form-hint" style={{ marginBottom: '12px' }}>
                If you processed this test offline, upload the PDF result here (max 5 files, 10MB each). Uploaded PDFs will be sent to patients by receptionist/pharmacist.
              </div>
              
              <label htmlFor="result-file-input" className="mobile-file-upload-btn">
                <FiUpload size={20} />
                <span>Upload PDF Result</span>
                <input
                  id="result-file-input"
                  type="file"
                  accept=".pdf"
                  multiple
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />  
              </label>

              {uploadedFiles.length > 0 && (
                <div className="uploaded-files-list">
                  {uploadedFiles.map((file, idx) => (
                    <div key={idx} className="uploaded-file-item">
                      {file.type.startsWith('image/') ? <FiImage size={18} /> : <FiFile size={18} />}
                      <span className="file-name">{file.name}</span>
                      <span className="file-size">({(file.size / 1024).toFixed(1)} KB)</span>
                      <button type="button" onClick={() => removeFile(idx)} className="remove-file-btn" title="Remove file">
                        <FiX size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Summary & Notes */}
            <div className="form-section">
              <div className="form-section-title">📝 Result Summary / Conclusion</div>

              {/* Auto-generate button */}
              <div className="conclusion-toolbar">
                <button
                  type="button"
                  className="dash-btn dash-btn-secondary dash-btn-sm conclusion-generate-btn"
                  onClick={() => {
                    const generated = generateResultConclusion(results, test.testCategory);
                    if (generated) setResultSummary(generated);
                  }}
                  disabled={!results.some(r => r.value?.trim())}
                  title="Analyse filled results and generate a professional conclusion"
                >
                  <FiActivity size={14} /> Auto-Generate Conclusion
                </button>
                {resultSummary && (
                  <button
                    type="button"
                    className="dash-btn dash-btn-secondary dash-btn-sm"
                    onClick={() => setResultSummary('')}
                    title="Clear the conclusion to start fresh"
                  >
                    <FiX size={14} /> Clear
                  </button>
                )}
                <span className="conclusion-toolbar-hint">
                  Generate a draft from the filled results, then review and adjust as needed.
                </span>
              </div>

              {/* Summary stats bar */}
              {results.some(r => r.value?.trim()) && (
                <div className="conclusion-stats-bar">
                  <span className="conclusion-stat stat-total">
                    <strong>{results.filter(r => r.value?.trim()).length}</strong> Filled
                  </span>
                  <span className="conclusion-stat stat-normal">
                    <strong>{results.filter(r => getStatusTone(r.status) === 'normal').length}</strong> Normal
                  </span>
                  <span className="conclusion-stat stat-abnormal">
                    <strong>{results.filter(r => getStatusTone(r.status) === 'abnormal').length}</strong> Attention
                  </span>
                  <span className="conclusion-stat stat-critical">
                    <strong>{results.filter(r => getStatusTone(r.status) === 'critical').length}</strong> Critical
                  </span>
                </div>
              )}

              <div className="form-group">
                <label>Result Summary / Conclusion <span className="required">*</span></label>
                <textarea
                  value={resultSummary}
                  onChange={(e) => setResultSummary(e.target.value)}
                  placeholder="Click 'Auto-Generate Conclusion' above, or type your professional summary manually. This will appear on the printed report."
                  rows={8}
                  className="conclusion-textarea"
                />
                <span className="form-hint">
                  This conclusion appears on the official printed report. Review and adjust the auto-generated text to reflect your professional clinical judgement.
                </span>
              </div>
              <div className="form-group">
                <label>Additional Notes / Recommendations</label>
                <textarea value={resultNotes} onChange={(e) => setResultNotes(e.target.value)}
                  placeholder="Follow-up recommendations, clinical correlation advice, suggested further investigations..."
                  rows={2} />
              </div>
            </div>
          </div>
          <div className="dash-modal-footer">
            <button type="button" className="dash-btn dash-btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="dash-btn dash-btn-primary" disabled={saving}>
              <FiCheckCircle /> {saving ? 'Saving...' : 'Save Results'}
            </button>
          </div>
        </form>
      </div>
  );

  if (pageMode) {
    return <div className="clinical-form-page">{modalContent}</div>;
  }

  return (
    <div className="dash-modal-overlay" onClick={onClose}>
      {modalContent}
    </div>
  );
};

/* ══════════════════════════════════════
   MAIN PAGE
   ══════════════════════════════════════ */
const LabTestsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const { user } = useAuth();
  const role = user?.role;
  // Lab technicians can process tests but cannot create them
  const canCreate = ['admin', 'receptionist', 'pharmacist'].includes(role);
  // Only lab techs and admin can enter results
  const canEnterResults = ['admin', 'lab_technician'].includes(role);

  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [formTest, setFormTest] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [successMsg, setSuccessMsg] = useState('');

  const isCreateRoute = location.pathname.endsWith('/lab-tests/new');
  const isEditRoute = /\/dashboard\/lab-tests\/[^/]+\/edit$/.test(location.pathname);
  const isResultsRoute = /\/dashboard\/lab-tests\/[^/]+\/results$/.test(location.pathname);

  const fetchTests = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { search, page, limit: 15 };
      if (statusFilter) params.status = statusFilter;
      const res = await labTestAPI.getAll(params);
      setTests(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const debounce = setTimeout(() => fetchTests(), 300);
    return () => clearTimeout(debounce);
  }, [search, statusFilter, fetchTests]);

  useEffect(() => {
    if (!id || (!isEditRoute && !isResultsRoute)) {
      setFormTest(null);
      return;
    }
    let isMounted = true;
    setFormLoading(true);
    labTestAPI.getOne(id)
      .then((res) => {
        if (isMounted) setFormTest(res.data.data);
      })
      .catch(() => {
        alert('Could not load this lab test record.');
        navigate('/dashboard/lab-tests');
      })
      .finally(() => {
        if (isMounted) setFormLoading(false);
      });
    return () => { isMounted = false; };
  }, [id, isEditRoute, isResultsRoute, navigate]);

  const handleSave = async (data) => {
    const isEdit = isEditRoute && !!id;
    if (isEdit) { await labTestAPI.update(id, data); }
    else { await labTestAPI.create(data); }
    fetchTests();
    navigate('/dashboard/lab-tests');
    setSuccessMsg(isEdit ? 'Lab Test Updated!' : 'Lab Test Created!');
  };

  const handleSaveResults = async (data) => {
    try {
      await labTestAPI.addResults(id, data);
      fetchTests();
      navigate('/dashboard/lab-tests');
    } catch {
      alert('Could not save results. Please check all fields and try again.');
    }
  };

  const handleStatusChange = async (test, newStatus) => {
    try {
      await labTestAPI.update(test._id, { status: newStatus });
      fetchTests();
    } catch {
      alert('Could not update status. Please try again.');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to cancel this lab test?')) return;
    try {
      await labTestAPI.delete(id);
      fetchTests();
    } catch {
      alert('Could not cancel this test. Please try again.');
    }
  };

  const priorityStyle = (p) => {
    if (p === 'emergency') return 'cancelled';
    if (p === 'urgent') return 'pending';
    return 'active';
  };

  const pendingCount = tests.filter((t) => t.status === 'pending').length;
  const processingCount = tests.filter((t) => t.status === 'processing' || t.status === 'sample_collected').length;
  const completedCount = tests.filter((t) => t.status === 'completed').length;

  // Block unauthorized route access
  if (isCreateRoute && !canCreate) {
    return <div className="dash-card" style={{ padding: '40px', textAlign: 'center', color: '#ef4444' }}>
      <h3>Access Denied</h3>
      <p>Your role does not have permission to create lab test orders.</p>
      <button className="dash-btn dash-btn-secondary" onClick={() => navigate('/dashboard/lab-tests')}>Go Back</button>
    </div>;
  }
  if (isResultsRoute && !canEnterResults) {
    return <div className="dash-card" style={{ padding: '40px', textAlign: 'center', color: '#ef4444' }}>
      <h3>Access Denied</h3>
      <p>Only lab technicians can enter test results.</p>
      <button className="dash-btn dash-btn-secondary" onClick={() => navigate('/dashboard/lab-tests')}>Go Back</button>
    </div>;
  }

  if (isCreateRoute || isEditRoute || isResultsRoute) {
    return (
      <div className="slide-up clinical-page clinical-page--lab">
        <div className="clinical-form-topbar">
          <h2>{isResultsRoute ? 'Enter Lab Results' : isEditRoute ? 'Edit Lab Test Order' : 'Order New Lab Test'}</h2>
          <button className="dash-btn dash-btn-secondary" onClick={() => navigate('/dashboard/lab-tests')}>Back to Lab Tests</button>
        </div>
        {formLoading ? (
          <div className="dash-loading"><div className="dash-loading-spinner"></div></div>
        ) : isResultsRoute ? (
          <ResultsModal isOpen={!!formTest} onClose={() => navigate('/dashboard/lab-tests')} onSave={handleSaveResults} test={formTest} pageMode />
        ) : (
          <TestModal isOpen={isCreateRoute || !!formTest} onClose={() => navigate('/dashboard/lab-tests')} onSave={handleSave} test={isCreateRoute ? null : formTest} pageMode />
        )}
      </div>
    );
  }

  return (
    <div className="slide-up clinical-page clinical-page--lab">
      <div className="clinical-page-head">
        <div className="clinical-title-wrap">
          <p className="clinical-kicker">Laboratory Workflow</p>
          <h1 className="dash-page-title">🧪 Lab Tests</h1>
          <p className="dash-page-subtitle">{pagination.total} total lab test records</p>
        </div>
        {canCreate && (
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="dash-btn" onClick={async () => { try { const { data } = await exportAPI.labTests(); const url = URL.createObjectURL(data); const a = document.createElement('a'); a.href = url; a.download = 'lab-tests.xlsx'; a.click(); URL.revokeObjectURL(url); } catch { alert('Export failed'); } }} title="Export to Excel">
              <FiDownload /> Export
            </button>
            <button className="dash-btn dash-btn-primary clinical-main-cta" onClick={() => navigate('/dashboard/lab-tests/new')}>
              <FiPlus /> Order Test
            </button>
          </div>
        )}
      </div>

      <div className="clinical-metrics">
        <div className="clinical-metric-card">
          <span>Pending</span>
          <strong>{pendingCount}</strong>
        </div>
        <div className="clinical-metric-card">
          <span>In Workflow</span>
          <strong>{processingCount}</strong>
        </div>
        <div className="clinical-metric-card">
          <span>Completed</span>
          <strong>{completedCount}</strong>
        </div>
      </div>

      <div className="dash-toolbar clinical-toolbar">
        <div className="dash-search clinical-search">
          <FiSearch className="search-icon" />
          <input type="text" placeholder="Search by test name, patient, or ID..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="dash-filter clinical-filter">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="sample_collected">Sample Collected</option>
            <option value="processing">Processing</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="clinical-card-list">
        {loading ? (
          <div className="dash-loading"><div className="dash-loading-spinner"></div></div>
        ) : tests.length === 0 ? (
          <div className="dash-empty">
            <FiActivity className="dash-empty-icon" />
            <h3>No Lab Tests Found</h3>
            <p>Order a new lab test to get started</p>
          </div>
        ) : (
          tests.map((t) => (
            <div key={t._id} className="clinical-record-card">
              <div className="crc-header">
                <span className="crc-id crc-id--lab">{t.testId}</span>
                <span className={`status-badge ${t.status}`}>{t.status?.replace(/_/g, ' ')}</span>
              </div>
              <div className="crc-patient">
                <span className="crc-patient-name">{t.patient?.firstName} {t.patient?.lastName}</span>
                <span className={`status-badge crc-priority ${priorityStyle(t.priority)}`}>{t.priority?.toUpperCase()}</span>
              </div>
              <div className="crc-details">
                <span className="crc-main-name">{t.testName}</span>
                <span className="crc-chip">{TEST_CATEGORIES.find(c => c.value === t.testCategory)?.label || t.testCategory?.replace(/_/g, ' ')}</span>
              </div>
              <div className="crc-meta">
                <span className={`status-badge ${t.paymentStatus || 'unpaid'}`}>
                  {t.paymentStatus === 'paid' ? '✅ Paid' : t.paymentStatus === 'partial' ? '⏳ Partial' : '❌ Unpaid'}
                </span>
                <span className="crc-date">{new Date(t.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="crc-actions">
                {canEnterResults && t.status === 'pending' && (
                  <button className="dash-btn dash-btn-secondary dash-btn-sm" onClick={() => handleStatusChange(t, 'sample_collected')} title="Collect Sample">
                    <FiDroplet size={16} /> Collect
                  </button>
                )}
                {canEnterResults && t.status === 'sample_collected' && (
                  <button className="dash-btn dash-btn-secondary dash-btn-sm" onClick={() => handleStatusChange(t, 'processing')} title="Start Processing">
                    <FiPlay size={16} /> Process
                  </button>
                )}
                {canEnterResults && (t.status === 'processing' || t.status === 'sample_collected') && (
                  <button className="dash-btn dash-btn-primary dash-btn-sm" onClick={() => navigate(`/dashboard/lab-tests/${t._id}/results`)} title="Enter Results">
                    <FiEdit2 size={16} /> Results
                  </button>
                )}
                {canCreate && (
                  <button className="dash-btn dash-btn-secondary dash-btn-sm" onClick={() => navigate(`/dashboard/lab-tests/${t._id}/edit`)} title="Edit">
                    <FiEdit2 size={16} /> Edit
                  </button>
                )}
                {t.status === 'completed' && t.attachments && t.attachments.length > 0 && (
                  <button className="dash-btn dash-btn-success dash-btn-sm" onClick={() => { const apiBase = import.meta.env.VITE_API_URL?.replace('/api', '') || ''; window.open(`${apiBase}/api/lab-tests/files/${t.attachments[0].split('/').pop()}`, '_blank'); }} title="View Uploaded Result">
                    <FiDownload size={16} /> View PDF
                  </button>
                )}
                {t.status === 'completed' && (!t.attachments || t.attachments.length === 0) && (
                  <button className="dash-btn dash-btn-success dash-btn-sm" onClick={() => generateLabTestPDF(t, t.patient)} title="Download PDF Report">
                    <FiDownload size={16} /> PDF
                  </button>
                )}
                {canCreate && (
                  <button className="dash-btn dash-btn-danger dash-btn-sm" onClick={() => handleDelete(t._id)} title="Cancel Test">
                    <FiTrash2 size={16} /> Cancel
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {pagination.pages > 1 && (
        <div className="clinical-pagination">
          {Array.from({ length: pagination.pages }, (_, i) => (
            <button key={i} className={`dash-btn dash-btn-sm ${pagination.page === i + 1 ? 'dash-btn-primary' : 'dash-btn-secondary'}`} onClick={() => fetchTests(i + 1)}>{i + 1}</button>
          ))}
        </div>
      )}

      {successMsg && <SuccessToast message={successMsg} subText="Lab test record saved successfully." onDone={() => setSuccessMsg('')} />}
    </div>
  );
};

export default LabTestsPage;
