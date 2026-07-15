import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { scanAPI, exportAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { FiPlus, FiSearch, FiEdit2, FiTrash2, FiX, FiMonitor, FiFileText, FiDownload, FiAlertCircle, FiRefreshCw, FiInfo, FiUpload, FiFile, FiImage, FiPlay } from 'react-icons/fi';
import SuccessToast from './SuccessToast';
import { generateScanPDF } from './PDFGenerator';
import PatientSearch from './PatientSearch';
import { SCAN_TEMPLATES } from './TestTemplates';
import './PatientSearch.css';
import './SmartTemplates.css';
import './ClinicalPages.css';

/* ── Enum values matching backend/models/ScanRecord.js exactly ── */
const SCAN_TYPES = [
  { value: 'abdominal_pelvic', label: 'Abdomino-Pelvic Scan' },
  { value: 'obstetric', label: 'Obstetric Scan' },
  { value: 'pelvic', label: 'Pelvic Scan' },
  { value: 'abdominal', label: 'Abdominal Scan' },
  { value: 'follicular_tracking', label: 'Follicular Tracking' },
  { value: 'breast', label: 'Breast Scan' },
  { value: 'thyroid', label: 'Thyroid Scan' },
  { value: 'prostate', label: 'Prostate Scan' },
  { value: 'kidney', label: 'Kidney / Renal Scan' },
  { value: 'liver', label: 'Liver Scan' },
  { value: 'other', label: 'Other' },
];

const PRIORITIES = [
  { value: 'routine', label: 'Routine' },
  { value: 'urgent', label: 'Urgent' },
  { value: 'emergency', label: 'Emergency' },
];

/* ── Friendly error parser ── */
const parseError = (err) => {
  const msg = err?.response?.data?.message || err?.message || '';
  if (msg.includes('validation failed')) {
    const parts = msg.split(': ').slice(1).join(': ');
    return parts.split(', ').map(e => {
      if (e.includes('patient') && e.includes('ObjectId')) return 'Please select a patient from the list';
      if (e.includes('scanType') && e.includes('not a valid enum')) return 'Please select a valid scan type';
      if (e.includes('priority') && e.includes('not a valid enum')) return 'Please select a valid priority level';
      if (e.includes('required')) {
        const field = e.split('`')[1] || '';
        const names = { patient: 'Patient', scanName: 'Scan Name', scanType: 'Scan Type' };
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
   SCAN BOOKING MODAL
   ══════════════════════════════════════ */
const ScanModal = ({ isOpen, onClose, onSave, scan, pageMode = false }) => {
  const [form, setForm] = useState({
    patient: '', scanName: '', scanType: 'abdominal',
    priority: 'routine', indication: '', scheduledAt: '',
    gestationalAge: '', lmp: '',
    price: '', paymentStatus: 'unpaid', amountPaid: ''
  });
  const [patientValue, setPatientValue] = useState(null);
  const [errors, setErrors] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (scan) {
      setForm({
        patient: scan.patient?._id || scan.patient || '',
        scanName: scan.scanName || '',
        scanType: scan.scanType || 'abdominal',
        priority: scan.priority || 'routine',
        indication: scan.indication || '',
        scheduledAt: scan.scheduledAt ? new Date(scan.scheduledAt).toISOString().slice(0, 16) : '',
        gestationalAge: scan.gestationalAge || '',
        lmp: scan.lmp ? new Date(scan.lmp).toISOString().slice(0, 10) : '',
        price: scan.price || '',
        paymentStatus: scan.paymentStatus || 'unpaid',
        amountPaid: scan.amountPaid || ''
      });
      setPatientValue(scan.patient || null);
    } else {
      setForm({
        patient: '', scanName: '', scanType: 'abdominal',
        priority: 'routine', indication: '', scheduledAt: '',
        gestationalAge: '', lmp: '',
        price: '', paymentStatus: 'unpaid', amountPaid: ''
      });
      setPatientValue(null);
    }
    setErrors([]);
  }, [scan, isOpen]);

  useEffect(() => {
    if (!isOpen || pageMode) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, pageMode]);

  const validate = () => {
    const errs = [];
    if (!form.patient) errs.push('Please select a patient — search by name, ID, or phone');
    if (!form.scanName.trim()) errs.push('Scan Name is required (e.g., "Abdominal Ultrasound")');
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validate();
    if (clientErrors.length > 0) { setErrors(clientErrors); return; }
    setErrors([]);
    setSaving(true);
    try { await onSave(form); } catch (err) { setErrors(parseError(err)); } finally { setSaving(false); }
  };

  const isObstetric = form.scanType === 'obstetric';
  if (!isOpen) return null;

  const modalContent = (
      <div className="dash-modal clinical-popup" onClick={(e) => e.stopPropagation()}>
        <div className="dash-modal-header">
          <h3>{scan ? '✏️ Edit Scan' : '📷 Schedule New Scan'}</h3>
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
              <span className="form-hint">Start typing to search. Create new patient if not found.</span>
            </div>

            <h4 style={{ color: '#374151', fontSize: '15px', margin: '20px 0 12px', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px' }}>Scan Details</h4>
            <div className="form-row">
              <div className="form-group">
                <label>Scan Name *</label>
                <input type="text" value={form.scanName} onChange={(e) => setForm({...form, scanName: e.target.value})} placeholder="e.g., Abdominal Ultrasound" />
              </div>
              <div className="form-group">
                <label>Scan Type *</label>
                <select value={form.scanType} onChange={(e) => setForm({...form, scanType: e.target.value})}>
                  {SCAN_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Priority</label>
                <select value={form.priority} onChange={(e) => setForm({...form, priority: e.target.value})}>
                  {PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Scheduled Date &amp; Time</label>
                <input type="datetime-local" value={form.scheduledAt} onChange={(e) => setForm({...form, scheduledAt: e.target.value})} />
              </div>
            </div>
            <div className="form-group">
              <label>Clinical Indication / Reason</label>
              <textarea value={form.indication} onChange={(e) => setForm({...form, indication: e.target.value})} placeholder="Why is this scan being requested? Symptoms, suspected condition..." rows={3} />
            </div>

            {isObstetric && (
              <>
                <h4 style={{ color: '#374151', fontSize: '15px', margin: '20px 0 12px', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px' }}>Obstetric Information</h4>
                <div className="form-row">
                  <div className="form-group">
                    <label>Gestational Age</label>
                    <input type="text" value={form.gestationalAge} onChange={(e) => setForm({...form, gestationalAge: e.target.value})} placeholder="e.g., 24 weeks 3 days" />
                  </div>
                  <div className="form-group">
                    <label>Last Menstrual Period (LMP)</label>
                    <input type="date" value={form.lmp} onChange={(e) => setForm({...form, lmp: e.target.value})} />
                  </div>
                </div>
              </>
            )}

            <h4 style={{ color: '#374151', fontSize: '15px', margin: '20px 0 12px', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px' }}>Payment Information</h4>
            <div className="form-row">
              <div className="form-group">
                <label>Scan Fee (₦)</label>
                <input type="number" min="0" step="100" value={form.price} onChange={(e) => setForm({...form, price: e.target.value})} placeholder="e.g., 15000" />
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
              {saving ? 'Saving...' : scan ? 'Update Scan' : '📷 Schedule Scan'}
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
   SMART SCAN REPORT MODAL
   Auto-populates measurements from SCAN_TEMPLATES based on scanType.
   Pre-fills findings template.
   Sonographer can add / remove / edit any measurement row.
   ══════════════════════════════════════════════════════════════ */
const ScanReportModal = ({ isOpen, onClose, onSave, scan, pageMode = false }) => {
  const [form, setForm] = useState({
    findings: '', impression: '', recommendation: '',
    measurements: [{ parameter: '', value: '', unit: 'mm', normalRange: '' }]
  });
  const [sectionFindings, setSectionFindings] = useState({});
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [saving, setSaving] = useState(false);

  const loadTemplate = (scanType) => {
    const template = SCAN_TEMPLATES[scanType];
    if (!template) return;
    if (template.sections) {
      const defaults = {};
      template.sections.forEach(s => { defaults[s.key] = s.default || ''; });
      setSectionFindings(defaults);
      setForm(prev => ({
        ...prev,
        measurements: [{ parameter: '', value: '', unit: 'mm', normalRange: '' }]
      }));
    } else {
      setForm(prev => ({
        ...prev,
        findings: prev.findings || template.findingsTemplate || '',
        measurements: template.measurements.length > 0
          ? template.measurements.map(m => ({ parameter: m.parameter, value: '', unit: m.unit, normalRange: m.normalRange }))
          : [{ parameter: '', value: '', unit: 'mm', normalRange: '' }]
      }));
    }
  };

  useEffect(() => {
    if (scan) {
      const hasMeasurements = scan.measurements?.length > 0;
      const hasFindings = scan.findings?.trim();
      setForm({
        findings: scan.findings || '',
        impression: scan.impression || '',
        recommendation: scan.recommendation || '',
        measurements: hasMeasurements
          ? scan.measurements
          : [{ parameter: '', value: '', unit: 'mm', normalRange: '' }]
      });
      const tpl = SCAN_TEMPLATES[scan.scanType];
      if (tpl?.sections) {
        if (hasFindings) {
          try {
            const parsed = JSON.parse(scan.findings);
            if (parsed._sections) {
              setSectionFindings(parsed._sections);
            } else { loadTemplate(scan.scanType); }
          } catch { loadTemplate(scan.scanType); }
        } else {
          setTimeout(() => loadTemplate(scan.scanType), 0);
        }
      } else if (!hasMeasurements && !hasFindings) {
        setTimeout(() => loadTemplate(scan.scanType), 0);
      }
    }
  }, [scan, isOpen]);

  useEffect(() => {
    if (!isOpen || pageMode) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, pageMode]);

  const addMeasurement = () => setForm({...form, measurements: [...form.measurements, { parameter: '', value: '', unit: 'mm', normalRange: '' }]});
  const updateMeasurement = (idx, field, value) => {
    const u = [...form.measurements];
    u[idx] = { ...u[idx], [field]: value };
    setForm({...form, measurements: u});
  };
  const removeMeasurement = (idx) => setForm({...form, measurements: form.measurements.filter((_, i) => i !== idx)});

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
      const cleanMeasurements = form.measurements.filter(m => m.parameter.trim());
      const tpl = SCAN_TEMPLATES[scan.scanType];
      const findingsToSave = tpl?.sections
        ? JSON.stringify({ _sections: sectionFindings })
        : form.findings;

      const formData = new FormData();
      formData.append('findings', findingsToSave);
      formData.append('impression', form.impression);
      formData.append('recommendation', form.recommendation);
      formData.append('measurements', JSON.stringify(cleanMeasurements));
      uploadedFiles.forEach(file => formData.append('scanImages', file));

      await onSave(formData);
    } catch { /* parent handles */ } finally { setSaving(false); }
  };

  if (!isOpen || !scan) return null;

  const template = SCAN_TEMPLATES[scan.scanType];
  const templateName = template?.name || SCAN_TYPES.find(t => t.value === scan.scanType)?.label || 'Scan';

  const modalContent = (
      <div className="dash-modal smart-results-modal clinical-popup" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '960px' }}>
        <div className="dash-modal-header">
          <h3>📋 Scan Report — {scan?.scanName}</h3>
          <button className="dash-modal-close" onClick={onClose}><FiX /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="dash-modal-body">
            {/* Scan Order Details - What receptionist/pharmacist entered */}
            <div className="test-detail-panel">
              <h4>🔬 Scan Order Details</h4>
              <div className="test-detail-grid">
                <div className="test-detail-item">
                  <div className="test-detail-label">Patient Name</div>
                  <div className="test-detail-value">{scan?.patient?.firstName} {scan?.patient?.lastName}</div>
                </div>
                <div className="test-detail-item">
                  <div className="test-detail-label">Patient ID</div>
                  <div className="test-detail-value">{scan?.patient?.patientId}</div>
                </div>
                <div className="test-detail-item">
                  <div className="test-detail-label">Scan Ordered</div>
                  <div className="test-detail-value">{scan?.scanName}</div>
                </div>
                <div className="test-detail-item">
                  <div className="test-detail-label">Scan Type</div>
                  <div className="test-detail-value">{templateName}</div>
                </div>
                <div className="test-detail-item">
                  <div className="test-detail-label">Priority</div>
                  <div className="test-detail-value" style={{ color: scan?.priority === 'urgent' ? '#f59e0b' : scan?.priority === 'emergency' ? '#ef4444' : '#22c55e' }}>
                    {scan?.priority?.toUpperCase() || 'ROUTINE'}
                  </div>
                </div>
                <div className="test-detail-item">
                  <div className="test-detail-label">Scheduled Date</div>
                  <div className="test-detail-value">{scan?.scheduledAt ? new Date(scan.scheduledAt).toLocaleString() : 'Not scheduled'}</div>
                </div>
                {scan?.indication && (
                  <div className="test-detail-item test-detail-full">
                    <div className="test-detail-label">Clinical Indication</div>
                    <div className="test-detail-value">{scan.indication}</div>
                  </div>
                )}
                {scan?.gestationalAge && (
                  <div className="test-detail-item">
                    <div className="test-detail-label">Gestational Age</div>
                    <div className="test-detail-value">{scan.gestationalAge}</div>
                  </div>
                )}
                <div className="test-detail-item">
                  <div className="test-detail-label">Requested By</div>
                  <div className="test-detail-value">{scan?.requestedBy?.firstName} {scan?.requestedBy?.lastName}</div>
                </div>
                <div className="test-detail-item">
                  <div className="test-detail-label">Request Date</div>
                  <div className="test-detail-value">{new Date(scan?.createdAt).toLocaleString()}</div>
                </div>
              </div>
            </div>

            {/* Patient Info */}
            <div className="form-section">
              <div className="form-section-title">👤 Patient</div>
              <div className="smart-patient-bar">
                <div className="smart-patient-name">{scan?.patient?.firstName} {scan?.patient?.lastName}</div>
                <div className="smart-patient-id">{scan?.patient?.patientId}</div>
                <div className="smart-patient-test">{templateName}</div>
              </div>
            </div>

            {/* Template banner */}
            {template && template.measurements.length > 0 && (
              <div className="smart-template-banner">
                <FiInfo size={16} />
                <span><strong>{template.measurements.length} measurements</strong> auto-loaded for <strong>{templateName}</strong>. You can edit, add, or remove any row.</span>
                <button type="button" className="smart-reload-btn" onClick={() => loadTemplate(scan.scanType)} title="Reset template">
                  <FiRefreshCw size={14} /> Reload
                </button>
              </div>
            )}

            {/* Measurements Table — hidden for sectioned scan templates */}
            {!template?.sections && (
            <div className="form-section">
              <div className="form-section-title">📏 Measurements</div>
              <div className="smart-table-wrap">
                <table className="smart-results-table">
                  <thead>
                    <tr>
                      <th style={{ width: '35%' }}>Parameter</th>
                      <th style={{ width: '20%' }}>Value</th>
                      <th style={{ width: '15%' }}>Unit</th>
                      <th style={{ width: '24%' }}>Normal Range</th>
                      <th style={{ width: '6%' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {form.measurements.map((m, i) => (
                      <tr key={i} className="smart-result-row">
                        <td>
                          <input type="text" value={m.parameter} onChange={(e) => updateMeasurement(i, 'parameter', e.target.value)}
                            placeholder="e.g., BPD, Liver span" className="smart-input smart-input-param" />
                        </td>
                        <td>
                          <input type="text" value={m.value} onChange={(e) => updateMeasurement(i, 'value', e.target.value)}
                            placeholder="Value" className="smart-input smart-input-value" />
                        </td>
                        <td>
                          <select value={m.unit} onChange={(e) => updateMeasurement(i, 'unit', e.target.value)} className="smart-input">
                            <option value="mm">mm</option>
                            <option value="cm">cm</option>
                            <option value="mL">mL</option>
                            <option value="cc">cc</option>
                            <option value="g">g</option>
                            <option value="kg">kg</option>
                            <option value="bpm">bpm</option>
                            <option value="weeks">weeks</option>
                            <option value="">(text)</option>
                          </select>
                        </td>
                        <td>
                          <input type="text" value={m.normalRange} onChange={(e) => updateMeasurement(i, 'normalRange', e.target.value)}
                            placeholder="Normal range" className="smart-input smart-input-ref" />
                        </td>
                        <td>
                          <button type="button" onClick={() => removeMeasurement(i)} className="smart-remove-btn" title="Remove"><FiX size={16} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={addMeasurement} style={{ marginTop: '10px' }}>
                <FiPlus /> Add Measurement
              </button>
            </div>
            )}{/* end measurements */}

            {/* File Upload Section - Mobile Friendly */}
            <div className="form-section">
              <div className="form-section-title">� Upload Scan Report PDF (Optional)</div>
              <div className="form-hint" style={{ marginBottom: '12px' }}>
                Upload the scan report as PDF (max 10 files, 10MB each). Uploaded PDFs will be sent to patients by receptionist/pharmacist.
              </div>
              
              <label htmlFor="scan-file-input" className="mobile-file-upload-btn">
                <FiUpload size={20} />
                <span>Upload PDF Report</span>
                <input
                  id="scan-file-input"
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

            {/* Findings — per-organ inputs for sectioned templates, single textarea otherwise */}
            <div className="form-section">
              <div className="form-section-title">🔍 Scan Findings</div>
              {template?.sections ? (
                <>
                  <div className="smart-template-banner" style={{ marginBottom: '12px' }}>
                    <FiInfo size={16} />
                    <span>Enter findings for each section. Pre-filled with normal templates — edit as needed.</span>
                    <button type="button" className="smart-reload-btn" onClick={() => loadTemplate(scan.scanType)} title="Reset to defaults">
                      <FiRefreshCw size={14} /> Reset
                    </button>
                  </div>
                  {template.sections.map(section => (
                    <div className="form-group" key={section.key}>
                      <label style={{ fontWeight: '700', color: '#1e3a5f', letterSpacing: '0.03em', textTransform: 'uppercase', fontSize: '13px' }}>
                        {section.label}
                      </label>
                      <textarea
                        value={sectionFindings[section.key] ?? ''}
                        onChange={e => setSectionFindings(prev => ({ ...prev, [section.key]: e.target.value }))}
                        placeholder={section.placeholder}
                        rows={section.rows || 3}
                        style={{ fontFamily: 'inherit', fontSize: '13px', lineHeight: '1.6', resize: 'vertical' }}
                      />
                    </div>
                  ))}
                </>
              ) : (
                <div className="form-group">
                  <label>Detailed Findings <span className="required">*</span></label>
                  <textarea value={form.findings} onChange={(e) => setForm({...form, findings: e.target.value})} required
                    placeholder="Describe detailed scanning findings — organs, structures, any abnormalities observed..."
                    rows={10} style={{ fontFamily: 'monospace', fontSize: '13px', lineHeight: '1.6' }} />
                  <span className="form-hint">A template has been pre-filled based on scan type. Edit the bracketed [placeholders] with actual findings.</span>
                </div>
              )}
            </div>

            {/* Conclusion */}
            <div className="form-section">
              <div className="form-section-title">📝 Conclusion & Recommendation</div>
              <div className="form-group">
                <label>Impression / Diagnosis <span className="required">*</span></label>
                <textarea value={form.impression} onChange={(e) => setForm({...form, impression: e.target.value})} required
                  placeholder="Summary impression / diagnosis — e.g., 'Normal abdominal ultrasound' or 'Findings suggestive of fatty liver (Grade II)'..."
                  rows={3} />
              </div>
              <div className="form-group">
                <label>Recommendation</label>
                <textarea value={form.recommendation} onChange={(e) => setForm({...form, recommendation: e.target.value})}
                  placeholder="Follow-up actions, repeat scan, clinical correlation, referral..."
                  rows={2} />
              </div>
            </div>
          </div>
          <div className="dash-modal-footer">
            <button type="button" className="dash-btn dash-btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="dash-btn dash-btn-primary" disabled={saving}>
              <FiFileText /> {saving ? 'Saving...' : 'Save Report'}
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
const ScansPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const { user } = useAuth();
  const role = user?.role;
  // Receptionist/pharmacist create scans; sonographers process them
  const canCreate = ['admin', 'receptionist', 'pharmacist'].includes(role);
  const canReport = ['admin', 'sonographer'].includes(role);

  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [formScan, setFormScan] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [successMsg, setSuccessMsg] = useState('');

  const isCreateRoute = location.pathname.endsWith('/scans/new');
  const isEditRoute = /\/dashboard\/scans\/[^/]+\/edit$/.test(location.pathname);
  const isReportRoute = /\/dashboard\/scans\/[^/]+\/report$/.test(location.pathname);

  const fetchScans = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { search, page, limit: 15 };
      if (statusFilter) params.status = statusFilter;
      const res = await scanAPI.getAll(params);
      setScans(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const debounce = setTimeout(() => fetchScans(), 300);
    return () => clearTimeout(debounce);
  }, [search, statusFilter, fetchScans]);

  useEffect(() => {
    if (!id || (!isEditRoute && !isReportRoute)) {
      setFormScan(null);
      return;
    }
    let isMounted = true;
    setFormLoading(true);
    scanAPI.getOne(id)
      .then((res) => {
        if (isMounted) setFormScan(res.data.data);
      })
      .catch(() => {
        alert('Could not load this scan record.');
        navigate('/dashboard/scans');
      })
      .finally(() => {
        if (isMounted) setFormLoading(false);
      });
    return () => { isMounted = false; };
  }, [id, isEditRoute, isReportRoute, navigate]);

  const handleSave = async (data) => {
    const isEdit = isEditRoute && !!id;
    if (isEdit) { await scanAPI.update(id, data); }
    else { await scanAPI.create(data); }
    fetchScans();
    navigate('/dashboard/scans');
    setSuccessMsg(isEdit ? 'Scan Updated!' : 'Scan Created!');
  };

  const handleSaveReport = async (data) => {
    try {
      await scanAPI.addReport(id, data);
      fetchScans();
      navigate('/dashboard/scans');
    } catch {
      alert('Could not save scan report. Please check all fields and try again.');
    }
  };

  const handleStatusChange = async (scan, newStatus) => {
    try { await scanAPI.update(scan._id, { status: newStatus }); fetchScans(); }
    catch { alert('Could not update status.'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to cancel this scan?')) return;
    try { await scanAPI.delete(id); fetchScans(); }
    catch { alert('Could not cancel this scan.'); }
  };

  const scheduledCount = scans.filter((s) => s.status === 'scheduled').length;
  const progressCount = scans.filter((s) => s.status === 'in_progress').length;
  const completedCount = scans.filter((s) => s.status === 'completed').length;

  if (isCreateRoute && !canCreate) {
    return <div className="dash-card" style={{ padding: '40px', textAlign: 'center', color: '#ef4444' }}>
      <h3>Access Denied</h3>
      <p>Your role does not have permission to book scans.</p>
      <button className="dash-btn dash-btn-secondary" onClick={() => navigate('/dashboard/scans')}>Go Back</button>
    </div>;
  }
  if (isReportRoute && !canReport) {
    return <div className="dash-card" style={{ padding: '40px', textAlign: 'center', color: '#ef4444' }}>
      <h3>Access Denied</h3>
      <p>Only sonographers can enter scan reports.</p>
      <button className="dash-btn dash-btn-secondary" onClick={() => navigate('/dashboard/scans')}>Go Back</button>
    </div>;
  }

  if (isCreateRoute || isEditRoute || isReportRoute) {
    return (
      <div className="slide-up clinical-page clinical-page--scan">
        <div className="clinical-form-topbar">
          <h2>{isReportRoute ? 'Create Scan Report' : isEditRoute ? 'Edit Scan Request' : 'Schedule New Scan'}</h2>
          <button className="dash-btn dash-btn-secondary" onClick={() => navigate('/dashboard/scans')}>Back to Scans</button>
        </div>
        {formLoading ? (
          <div className="dash-loading"><div className="dash-loading-spinner"></div></div>
        ) : isReportRoute ? (
          <ScanReportModal isOpen={!!formScan} onClose={() => navigate('/dashboard/scans')} onSave={handleSaveReport} scan={formScan} pageMode />
        ) : (
          <ScanModal isOpen={isCreateRoute || !!formScan} onClose={() => navigate('/dashboard/scans')} onSave={handleSave} scan={isCreateRoute ? null : formScan} pageMode />
        )}
      </div>
    );
  }

  return (
    <div className="slide-up clinical-page clinical-page--scan">
      <div className="clinical-page-head">
        <div className="clinical-title-wrap">
          <p className="clinical-kicker">Imaging Workflow</p>
          <h1 className="dash-page-title">📷 Ultrasound & Scans</h1>
          <p className="dash-page-subtitle">{pagination.total} total scan records</p>
        </div>
        {canCreate && (
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="dash-btn" onClick={async () => { try { const { data } = await exportAPI.scans(); const url = URL.createObjectURL(data); const a = document.createElement('a'); a.href = url; a.download = 'scans.xlsx'; a.click(); URL.revokeObjectURL(url); } catch(e) { alert('Export failed'); } }} title="Export to Excel">
              <FiDownload /> Export
            </button>
            <button className="dash-btn dash-btn-primary clinical-main-cta" onClick={() => navigate('/dashboard/scans/new')}>
              <FiPlus /> New Scan
            </button>
          </div>
        )}
      </div>

      <div className="clinical-metrics">
        <div className="clinical-metric-card">
          <span>Scheduled</span>
          <strong>{scheduledCount}</strong>
        </div>
        <div className="clinical-metric-card">
          <span>In Progress</span>
          <strong>{progressCount}</strong>
        </div>
        <div className="clinical-metric-card">
          <span>Completed</span>
          <strong>{completedCount}</strong>
        </div>
      </div>

      <div className="dash-toolbar clinical-toolbar">
        <div className="dash-search clinical-search">
          <FiSearch className="search-icon" />
          <input type="text" placeholder="Search by scan name, patient, or ID..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="dash-filter clinical-filter">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            <option value="scheduled">Scheduled</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="clinical-card-list">
        {loading ? (
          <div className="dash-loading"><div className="dash-loading-spinner"></div></div>
        ) : scans.length === 0 ? (
          <div className="dash-empty">
            <FiMonitor className="dash-empty-icon" />
            <h3>No Scans Found</h3>
            <p>Schedule a new scan to get started</p>
          </div>
        ) : (
          scans.map((s) => (
            <div key={s._id} className="clinical-record-card">
              <div className="crc-header">
                <span className="crc-id crc-id--scan">{s.scanId}</span>
                <span className={`status-badge ${s.status}`}>{s.status?.replace(/_/g, ' ')}</span>
              </div>
              <div className="crc-patient">
                <span className="crc-patient-name">{s.patient?.firstName} {s.patient?.lastName}</span>
              </div>
              <div className="crc-details">
                <span className="crc-main-name">{s.scanName}</span>
                <span className="crc-chip">{SCAN_TYPES.find(t => t.value === s.scanType)?.label || s.scanType}</span>
              </div>
              <div className="crc-meta">
                <span className={`status-badge ${s.paymentStatus || 'unpaid'}`}>
                  {s.paymentStatus === 'paid' ? '✅ Paid' : s.paymentStatus === 'partial' ? '⏳ Partial' : '❌ Unpaid'}
                </span>
                <span className="crc-date">{new Date(s.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="crc-actions">
                {canReport && s.status === 'scheduled' && (
                  <button className="dash-btn dash-btn-secondary dash-btn-sm" onClick={() => handleStatusChange(s, 'in_progress')} title="Start Scan">
                    <FiPlay size={16} /> Start
                  </button>
                )}
                {canReport && s.status === 'in_progress' && (
                  <button className="dash-btn dash-btn-primary dash-btn-sm" onClick={() => navigate(`/dashboard/scans/${s._id}/report`)} title="Create Report">
                    <FiFileText size={16} /> Report
                  </button>
                )}
                {canCreate && (
                  <button className="dash-btn dash-btn-secondary dash-btn-sm" onClick={() => navigate(`/dashboard/scans/${s._id}/edit`)} title="Edit">
                    <FiEdit2 size={16} /> Edit
                  </button>
                )}
                {s.status === 'completed' && s.scanImages && s.scanImages.length > 0 && (
                  <button className="dash-btn dash-btn-success dash-btn-sm" onClick={() => { const apiBase = import.meta.env.VITE_API_URL?.replace('/api', '') || ''; window.open(`${apiBase}/api/scans/files/${s.scanImages[0].split('/').pop()}`, '_blank'); }} title="View Uploaded Report">
                    <FiDownload size={16} /> View PDF
                  </button>
                )}
                {s.status === 'completed' && (!s.scanImages || s.scanImages.length === 0) && (
                  <button className="dash-btn dash-btn-success dash-btn-sm" onClick={() => generateScanPDF(s, s.patient)} title="Download PDF">
                    <FiDownload size={16} /> PDF
                  </button>
                )}
                {canCreate && (
                  <button className="dash-btn dash-btn-danger dash-btn-sm" onClick={() => handleDelete(s._id)} title="Cancel">
                    <FiTrash2 size={16} /> Cancel
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {successMsg && <SuccessToast message={successMsg} subText="Scan record saved successfully." onDone={() => setSuccessMsg('')} />}
    </div>
  );
};

export default ScansPage;
