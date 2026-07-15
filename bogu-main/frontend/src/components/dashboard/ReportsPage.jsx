import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { reportAPI } from '../../services/api';
import { FiPlus, FiSearch, FiEdit2, FiTrash2, FiX, FiFileText, FiCheck, FiSend, FiDownload, FiAlertCircle, FiRefreshCw, FiInfo, FiZap } from 'react-icons/fi';
import { generatePDFReport } from './PDFGenerator';
import PatientSearch from './PatientSearch';
import { LAB_TEST_TEMPLATES, SCAN_TEMPLATES, autoDetectStatus, generateResultConclusion } from './TestTemplates';
import './PatientSearch.css';
import './SmartTemplates.css';
import './ClinicalPages.css';

/* ── Enum values matching backend/models/Report.js ── */

/* ══════════════════════════════════════════════════
   AUTO-SUMMARY GENERATOR
   Uses the comprehensive generateResultConclusion
   engine from TestTemplates for lab tests, and
   a structured scan/certificate generator for other
   report types.
   ══════════════════════════════════════════════════ */
function generateAutoSummary({ reportType, resultRows, scanMeasurements, subCategory, findings, title }) {
  if (reportType === 'lab_test') {
    const conclusion = generateResultConclusion(resultRows, subCategory);
    if (conclusion) return conclusion;
    return `Laboratory analysis completed${title ? ` for ${title}` : ''}. Results are pending detailed review by the attending physician.`;
  }

  if (reportType === 'scan') {
    const templateLabel = SCAN_TEMPLATES[subCategory]?.name || 'Sonographic';
    const measFilled = scanMeasurements.filter(m => m.value?.trim()).length;
    let summary = `${templateLabel} examination performed under standard protocol at BOGU Diagnostics Medical Centre. `;
    if (measFilled > 0) {
      summary += `${measFilled} biometric parameter(s) assessed and documented. `;
    }
    if (findings?.trim()) {
      const firstLine = findings.split('\n').find(l => l.trim() && !l.trim().startsWith('['))?.trim();
      if (firstLine && firstLine.length < 180) {
        summary += `Key observation: ${firstLine.replace(/\.?$/, '.')} `;
      }
    }
    summary += 'Complete findings are detailed above. Clinical correlation with history and presenting symptoms is recommended.';
    return summary;
  }

  if (reportType === 'medical_certificate') {
    return 'This is to certify that the above-named patient has been examined at BOGU Diagnostics Medical Centre. The clinical evaluation and investigations have been conducted and findings documented herein. This certificate is issued for official/medical purposes following standard examination protocol.';
  }

  return 'Medical evaluation and assessment completed at BOGU Diagnostics Medical Centre. Clinical findings and relevant investigations are documented above. Results should be interpreted by the treating physician in conjunction with the patient clinical presentation and history.';
}
const REPORT_TYPES = [
  { value: 'lab_test', label: 'Lab Test Report' },
  { value: 'scan', label: 'Scan / Ultrasound Report' },
  { value: 'general', label: 'General Medical Report' },
  { value: 'medical_certificate', label: 'Medical Certificate' },
];

const DELIVERY_METHODS = [
  { value: 'pickup', label: 'Pickup' },
  { value: 'email', label: 'Email' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'print', label: 'Print' },
];

/* ── Lab test category options (for sub-type selection) ── */
const LAB_CATEGORIES = [
  { value: 'full_blood_count', label: 'Full Blood Count (FBC)' },
  { value: 'liver_function', label: 'Liver Function Test (LFT)' },
  { value: 'kidney_function', label: 'Kidney Function Test (KFT)' },
  { value: 'lipid_profile', label: 'Lipid Profile' },
  { value: 'blood_sugar', label: 'Blood Sugar / Glucose' },
  { value: 'thyroid_function', label: 'Thyroid Function (TFT)' },
  { value: 'hormonal', label: 'Hormonal Assay' },
  { value: 'urinalysis', label: 'Urinalysis' },
  { value: 'infection_screening', label: 'Infection Screening' },
  { value: 'blood_group', label: 'Blood Group' },
  { value: 'genotype', label: 'Genotype' },
  { value: 'pregnancy_test', label: 'Pregnancy Test' },
  { value: 'semen_analysis', label: 'Semen Analysis' },
  { value: 'psa', label: 'PSA (Prostate)' },
  { value: 'dna', label: 'DNA Test' },
  { value: 'blood_test', label: 'General Blood Test' },
  { value: 'stool_analysis', label: 'Stool Analysis (Stool R/E)' },
  { value: 'electrolyte_panel', label: 'Electrolytes & Metabolic Panel' },
  { value: 'culture_hvs', label: 'HVS Culture & Sensitivity (Female)' },
  { value: 'culture_male', label: 'Urethral / Semen Culture (Male)' },
  { value: 'culture_urine', label: 'Urine Culture & Sensitivity (MECS)' },
  { value: 'other', label: 'Other / Custom' },
];

const SCAN_TYPE_OPTIONS = [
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

const parseError = (err) => {
  const msg = err?.response?.data?.message || err?.message || '';
  if (msg.includes('validation failed')) {
    const parts = msg.split(': ').slice(1).join(': ');
    return parts.split(', ').map(e => {
      if (e.includes('patient') && e.includes('ObjectId')) return 'Please select a patient from the list';
      if (e.includes('reportType') && e.includes('not a valid enum')) return 'Please choose a valid report type';
      if (e.includes('required')) {
        const field = e.split('`')[1] || '';
        const names = { patient: 'Patient', title: 'Report Title', reportType: 'Report Type' };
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

/* ══════════════════════════════════════════════════════════════
   SMART REPORT MODAL
   - For Lab Test Reports: loads parameter table from LAB_TEST_TEMPLATES
   - For Scan Reports: loads measurements + findings from SCAN_TEMPLATES
   - For General/Certificate: simple content form
   - All types include structured results table
   ══════════════════════════════════════════════════════════════ */
const ReportModal = ({ isOpen, onClose, onSave, report, pageMode = false }) => {
  const [form, setForm] = useState({
    patient: '', title: '', reportType: 'lab_test',
    content: '', summary: '',
    deliveryMethod: 'pickup'
  });
  const [patientValue, setPatientValue] = useState(null);
  const [errors, setErrors] = useState([]);
  const [saving, setSaving] = useState(false);

  // Smart template state
  const [subCategory, setSubCategory] = useState('full_blood_count');
  const [resultRows, setResultRows] = useState([]);
  const [scanMeasurements, setScanMeasurements] = useState([]);

  useEffect(() => {
    if (report) {
      setForm({
        patient: report.patient?._id || report.patient || '',
        title: report.title || '',
        reportType: report.reportType || 'lab_test',
        content: report.content || '',
        summary: report.summary || '',
        deliveryMethod: report.deliveryMethod || 'pickup'
      });
      setPatientValue(report.patient || null);

      // Try to parse existing structured data from content
      try {
        const parsed = JSON.parse(report.content);
        if (parsed._type === 'lab_structured') {
          setSubCategory(parsed.subCategory || 'full_blood_count');
          setResultRows(parsed.rows || []);
        } else if (parsed._type === 'scan_structured') {
          setSubCategory(parsed.subCategory || 'abdominal');
          setScanMeasurements(parsed.measurements || []);
          setForm(prev => ({ ...prev, content: parsed.findings || '' }));
        }
      } catch {
        // Not structured — just use content as-is
      }
    } else {
      setForm({
        patient: '', title: '', reportType: 'lab_test',
        content: '', summary: '',
        deliveryMethod: 'pickup'
      });
      setPatientValue(null);
      setSubCategory('full_blood_count');
      loadLabTemplate('full_blood_count');
      setScanMeasurements([]);
    }
    setErrors([]);
  }, [report, isOpen]);

  /* ── Lab Template Loader ── */
  const loadLabTemplate = (category) => {
    const template = LAB_TEST_TEMPLATES[category];
    if (template && template.parameters.length > 0) {
      setResultRows(template.parameters.map(p => ({
        parameter: p.parameter, value: '', unit: p.unit,
        referenceRange: p.referenceRange, status: '', hint: p.hint
      })));
    } else {
      setResultRows([{ parameter: '', value: '', unit: '', referenceRange: '', status: '', hint: null }]);
    }
  };

  /* ── Scan Template Loader ── */
  const loadScanTemplate = (scanType) => {
    const template = SCAN_TEMPLATES[scanType];
    if (template) {
      setScanMeasurements(template.measurements.map(m => ({
        parameter: m.parameter, value: '', unit: m.unit, normalRange: m.normalRange
      })));
      if (!form.content.trim()) {
        setForm(prev => ({ ...prev, content: template.findingsTemplate || '' }));
      }
    } else {
      setScanMeasurements([{ parameter: '', value: '', unit: 'mm', normalRange: '' }]);
    }
  };

  /* ── Handlers for lab rows ── */
  const addLabRow = () => setResultRows([...resultRows, { parameter: '', value: '', unit: '', referenceRange: '', status: '', hint: null }]);
  const updateLabRow = (idx, field, val) => {
    const u = [...resultRows];
    u[idx] = { ...u[idx], [field]: val };
    if (field === 'value') {
      const detected = autoDetectStatus(val, u[idx].referenceRange);
      if (detected) {
        u[idx].status = detected;
      } else if (val && (u[idx].status === 'normal' || u[idx].status === 'abnormal')) {
        // Clear an auto-set status for purely qualitative/text reference range fields
        const refHasNumbers = /[\d]/.test(u[idx].referenceRange || '');
        if (!refHasNumbers) u[idx].status = '';
      }
    }
    setResultRows(u);
  };
  const removeLabRow = (idx) => setResultRows(resultRows.filter((_, i) => i !== idx));

  /* ── Handlers for scan measurements ── */
  const addScanRow = () => setScanMeasurements([...scanMeasurements, { parameter: '', value: '', unit: 'mm', normalRange: '' }]);
  const updateScanRow = (idx, field, val) => {
    const u = [...scanMeasurements];
    u[idx] = { ...u[idx], [field]: val };
    setScanMeasurements(u);
  };
  const removeScanRow = (idx) => setScanMeasurements(scanMeasurements.filter((_, i) => i !== idx));

  const getStatusColor = (status) => {
    if (status === 'critical') return '#dc2626';
    if (status === 'abnormal') return '#f59e0b';
    if (status === 'normal') return '#22c55e';
    return '#9ca3af';
  };

  /* ── Handle sub-category change ── */
  const handleSubCategoryChange = (val) => {
    setSubCategory(val);
    if (form.reportType === 'lab_test') {
      loadLabTemplate(val);
      // Auto-set title
      const label = LAB_CATEGORIES.find(c => c.value === val)?.label || '';
      if (!form.title.trim() || LAB_CATEGORIES.some(c => c.label === form.title)) {
        setForm(prev => ({ ...prev, title: label + ' Report' }));
      }
    } else if (form.reportType === 'scan') {
      loadScanTemplate(val);
      const label = SCAN_TYPE_OPTIONS.find(c => c.value === val)?.label || '';
      if (!form.title.trim() || SCAN_TYPE_OPTIONS.some(c => c.label + ' Report' === form.title)) {
        setForm(prev => ({ ...prev, title: label + ' Report' }));
      }
    }
  };

  /* ── Handle report type change ── */
  const handleReportTypeChange = (val) => {
    setForm(prev => ({ ...prev, reportType: val }));
    if (val === 'lab_test') {
      setSubCategory('full_blood_count');
      loadLabTemplate('full_blood_count');
    } else if (val === 'scan') {
      setSubCategory('abdominal');
      loadScanTemplate('abdominal');
    }
  };

  const validate = () => {
    const errs = [];
    if (!form.patient) errs.push('Please select a patient');
    if (!form.title.trim()) errs.push('Report Title is required');
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validate();
    if (clientErrors.length > 0) { setErrors(clientErrors); return; }
    setErrors([]);
    setSaving(true);
    try {
      let submitData = { ...form };

      // Pack structured data into content field as JSON
      if (form.reportType === 'lab_test' && resultRows.length > 0) {
        submitData.content = JSON.stringify({
          _type: 'lab_structured',
          subCategory,
          templateName: LAB_TEST_TEMPLATES[subCategory]?.name || '',
          rows: resultRows.filter(r => r.parameter.trim()).map((row) => {
            const cleaned = { ...row };
            delete cleaned.hint;
            return cleaned;
          })
        });
      } else if (form.reportType === 'scan' && scanMeasurements.length > 0) {
        submitData.content = JSON.stringify({
          _type: 'scan_structured',
          subCategory,
          templateName: SCAN_TEMPLATES[subCategory]?.name || '',
          measurements: scanMeasurements.filter(m => m.parameter.trim()),
          findings: form.content
        });
      }

      await onSave(submitData);
    } catch (err) {
      setErrors(parseError(err));
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  const isLabType = form.reportType === 'lab_test';
  const isScanType = form.reportType === 'scan';
  const isGeneral = form.reportType === 'general' || form.reportType === 'medical_certificate';

  const modalContent = (
      <div className="dash-modal clinical-popup" onClick={(e) => e.stopPropagation()} style={{ maxWidth: isGeneral ? '680px' : '960px' }}>
        <div className="dash-modal-header">
          <h3>{report ? '✏️ Edit Report' : '📄 Create Professional Report'}</h3>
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
              />
              <span className="form-hint">Search the patient this report belongs to.</span>
            </div>

            <h4 style={{ color: '#374151', fontSize: '15px', margin: '20px 0 12px', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px' }}>Report Configuration</h4>
            <div className="form-row">
              <div className="form-group">
                <label>Report Title *</label>
                <input type="text" value={form.title} onChange={(e) => setForm({...form, title: e.target.value})}
                  placeholder="e.g., Full Blood Count Report" />
              </div>
              <div className="form-group">
                <label>Report Type *</label>
                <select value={form.reportType} onChange={(e) => handleReportTypeChange(e.target.value)}>
                  {REPORT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
            </div>

            {(isLabType || isScanType) && (
              <div className="form-row">
                <div className="form-group">
                  <label>{isLabType ? '🔬 Test Category' : '📷 Scan Type'} *</label>
                  <select value={subCategory} onChange={(e) => handleSubCategoryChange(e.target.value)}>
                    {(isLabType ? LAB_CATEGORIES : SCAN_TYPE_OPTIONS).map(c => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                  <span className="form-hint">Selecting a category loads the standard parameters automatically.</span>
                </div>
                <div className="form-group">
                  <label>📬 Delivery Method</label>
                  <select value={form.deliveryMethod} onChange={(e) => setForm({...form, deliveryMethod: e.target.value})}>
                    {DELIVERY_METHODS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                  </select>
                </div>
              </div>
            )}

            {/* ═══ LAB TEST STRUCTURED TABLE ═══ */}
            {isLabType && (
              <>
                <h4 style={{ color: '#374151', fontSize: '15px', margin: '20px 0 12px', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px' }}>
                  🔬 {LAB_TEST_TEMPLATES[subCategory]?.name || 'Test'} — Results Table
                </h4>
                {LAB_TEST_TEMPLATES[subCategory]?.parameters?.length > 0 && (
                  <div className="smart-template-banner">
                    <FiInfo size={16} />
                    <span><strong>{LAB_TEST_TEMPLATES[subCategory].parameters.length} parameters</strong> loaded. Edit values, add or remove rows as needed.</span>
                    <button type="button" className="smart-reload-btn" onClick={() => loadLabTemplate(subCategory)}>
                      <FiRefreshCw size={14} /> Reset
                    </button>
                  </div>
                )}
                <div className="smart-table-wrap">
                  <table className="smart-results-table">
                    <thead>
                      <tr>
                        <th style={{ width: '28%' }}>Parameter</th>
                        <th style={{ width: '14%' }}>Result</th>
                        <th style={{ width: '12%' }}>Unit</th>
                        <th style={{ width: '18%' }}>Reference Range</th>
                        <th style={{ width: '14%' }}>Status</th>
                        <th style={{ width: '8%' }}>Flag</th>
                        <th style={{ width: '6%' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {resultRows.map((r, i) => (
                        <tr key={i} className={`smart-result-row ${r.status === 'abnormal' ? 'row-abnormal' : ''} ${r.status === 'critical' ? 'row-critical' : ''}`}>
                          <td><input type="text" value={r.parameter} onChange={(e) => updateLabRow(i, 'parameter', e.target.value)} className="smart-input smart-input-param" placeholder="Parameter" /></td>
                          <td><input type="text" value={r.value} onChange={(e) => updateLabRow(i, 'value', e.target.value)} className={`smart-input smart-input-value ${r.status === 'abnormal' ? 'input-abnormal' : ''} ${r.status === 'critical' ? 'input-critical' : ''}`} placeholder="Value" /></td>
                          <td><input type="text" value={r.unit} onChange={(e) => updateLabRow(i, 'unit', e.target.value)} className="smart-input smart-input-unit" placeholder="Unit" /></td>
                          <td><input type="text" value={r.referenceRange} onChange={(e) => updateLabRow(i, 'referenceRange', e.target.value)} className="smart-input smart-input-ref" placeholder="Ref Range" /></td>
                          <td>
                            <select value={r.status} onChange={(e) => updateLabRow(i, 'status', e.target.value)}
                              className="smart-input smart-input-status"
                              style={{ color: getStatusColor(r.status), fontWeight: r.status ? 600 : 400 }}>
                              <option value="">—</option>
                              <option value="normal">✅ Normal</option>
                              <option value="abnormal">⚠️ Abnormal</option>
                              <option value="critical">🔴 Critical</option>
                            </select>
                          </td>
                          <td style={{ textAlign: 'center', fontSize: '16px' }}>
                            {r.status === 'normal' && '✅'}{r.status === 'abnormal' && '⚠️'}{r.status === 'critical' && '🔴'}
                          </td>
                          <td><button type="button" onClick={() => removeLabRow(i)} className="smart-remove-btn" title="Remove"><FiX size={16} /></button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={addLabRow} style={{ marginTop: '10px' }}>
                  <FiPlus /> Add Parameter
                </button>
              </>
            )}

            {/* ═══ SCAN STRUCTURED TABLE ═══ */}
            {isScanType && (
              <>
                <h4 style={{ color: '#374151', fontSize: '15px', margin: '20px 0 12px', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px' }}>
                  📏 {SCAN_TEMPLATES[subCategory]?.name || 'Scan'} — Measurements
                </h4>
                {SCAN_TEMPLATES[subCategory]?.measurements?.length > 0 && (
                  <div className="smart-template-banner">
                    <FiInfo size={16} />
                    <span><strong>{SCAN_TEMPLATES[subCategory].measurements.length} measurements</strong> loaded. Edit, add, or remove rows.</span>
                    <button type="button" className="smart-reload-btn" onClick={() => loadScanTemplate(subCategory)}>
                      <FiRefreshCw size={14} /> Reset
                    </button>
                  </div>
                )}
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
                      {scanMeasurements.map((m, i) => (
                        <tr key={i} className="smart-result-row">
                          <td><input type="text" value={m.parameter} onChange={(e) => updateScanRow(i, 'parameter', e.target.value)} className="smart-input smart-input-param" placeholder="Parameter" /></td>
                          <td><input type="text" value={m.value} onChange={(e) => updateScanRow(i, 'value', e.target.value)} className="smart-input smart-input-value" placeholder="Value" /></td>
                          <td>
                            <select value={m.unit} onChange={(e) => updateScanRow(i, 'unit', e.target.value)} className="smart-input">
                              <option value="mm">mm</option><option value="cm">cm</option><option value="mL">mL</option>
                              <option value="cc">cc</option><option value="g">g</option><option value="kg">kg</option>
                              <option value="bpm">bpm</option><option value="weeks">weeks</option><option value="">(text)</option>
                            </select>
                          </td>
                          <td><input type="text" value={m.normalRange} onChange={(e) => updateScanRow(i, 'normalRange', e.target.value)} className="smart-input smart-input-ref" placeholder="Normal range" /></td>
                          <td><button type="button" onClick={() => removeScanRow(i)} className="smart-remove-btn"><FiX size={16} /></button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={addScanRow} style={{ marginTop: '10px' }}>
                  <FiPlus /> Add Measurement
                </button>

                <h4 style={{ color: '#374151', fontSize: '15px', margin: '20px 0 12px', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px' }}>🔍 Scan Findings</h4>
                <div className="form-group">
                  <label>Detailed Findings</label>
                  <textarea value={form.content} onChange={(e) => setForm({...form, content: e.target.value})}
                    rows={10} style={{ fontFamily: 'monospace', fontSize: '13px', lineHeight: '1.6' }}
                    placeholder="Describe detailed scanning findings..." />
                  <span className="form-hint">Edit the [bracketed placeholders] with actual findings.</span>
                </div>
              </>
            )}

            {/* ═══ GENERAL / CERTIFICATE ═══ */}
            {isGeneral && (
              <>
                <h4 style={{ color: '#374151', fontSize: '15px', margin: '20px 0 12px', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px' }}>Report Content</h4>
                <div className="form-group" style={{ maxWidth: '50%' }}>
                  <label>📬 Delivery Method</label>
                  <select value={form.deliveryMethod} onChange={(e) => setForm({...form, deliveryMethod: e.target.value})}>
                    {DELIVERY_METHODS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Content</label>
                  <textarea value={form.content} onChange={(e) => setForm({...form, content: e.target.value})}
                    rows={6} placeholder="Detailed report content — findings, results, observations..." />
                </div>
              </>
            )}

            <h4 style={{ color: '#374151', fontSize: '15px', margin: '20px 0 12px', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px' }}>📝 Professional Summary</h4>
            <div className="form-group">
              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Summary / Conclusion</span>
                <button
                  type="button"
                  onClick={() => {
                    const auto = generateAutoSummary({
                      reportType: form.reportType,
                      resultRows,
                      scanMeasurements,
                      subCategory,
                      findings: form.content,
                      title: form.title,
                    });
                    setForm(f => ({ ...f, summary: auto }));
                  }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '5px',
                    padding: '4px 12px', background: '#f0fdf4', color: '#166534',
                    border: '1px solid #bbf7d0', borderRadius: '8px',
                    fontSize: '12px', fontWeight: '600', cursor: 'pointer',
                  }}
                >
                  <FiZap size={13} /> Auto-generate
                </button>
              </label>
              <textarea value={form.summary} onChange={(e) => setForm({...form, summary: e.target.value})}
                rows={3} placeholder="Click ⚡ Auto-generate for a professional summary, or type your own conclusion." />
              <span className="form-hint">This summary will be prominently displayed on the printed report.</span>
            </div>
          </div>
          <div className="dash-modal-footer">
            <button type="button" className="dash-btn dash-btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="dash-btn dash-btn-primary" disabled={saving}>
              {saving ? 'Saving...' : report ? 'Update Report' : '📄 Create Report'}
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
const ReportsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [formReport, setFormReport] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [previewReport, setPreviewReport] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const isCreateRoute = location.pathname.endsWith('/reports/new');
  const isEditRoute = /\/dashboard\/reports\/[^/]+\/edit$/.test(location.pathname);

  const fetchReports = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { search, page, limit: 15 };
      if (statusFilter) params.status = statusFilter;
      const res = await reportAPI.getAll(params);
      setReports(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const debounce = setTimeout(() => fetchReports(), 300);
    return () => clearTimeout(debounce);
  }, [search, statusFilter, fetchReports]);

  useEffect(() => {
    if (!id || !isEditRoute) {
      setFormReport(null);
      return;
    }
    let isMounted = true;
    setFormLoading(true);
    reportAPI.getOne(id)
      .then((res) => {
        if (isMounted) setFormReport(res.data.data);
      })
      .catch(() => {
        alert('Could not load this report.');
        navigate('/dashboard/reports');
      })
      .finally(() => {
        if (isMounted) setFormLoading(false);
      });
    return () => { isMounted = false; };
  }, [id, isEditRoute, navigate]);

  const handleSave = async (data) => {
    if (isEditRoute && id) { await reportAPI.update(id, data); }
    else { await reportAPI.create(data); }
    fetchReports();
    navigate('/dashboard/reports');
  };

  const handleStatusChange = async (report, newStatus) => {
    try { await reportAPI.update(report._id, { status: newStatus }); fetchReports(); }
    catch { alert('Could not update report status.'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this report? This action cannot be undone.')) return;
    try { await reportAPI.delete(id); fetchReports(); }
    catch { alert('Could not delete the report.'); }
  };

  const draftCount = reports.filter((r) => r.status === 'draft').length;
  const reviewCount = reports.filter((r) => r.status === 'pending_review').length;
  const approvedCount = reports.filter((r) => r.status === 'approved' || r.status === 'sent').length;

  if (isCreateRoute || isEditRoute) {
    return (
      <div className="slide-up clinical-page clinical-page--report">
        <div className="clinical-form-topbar">
          <h2>{isEditRoute ? 'Edit Professional Report' : 'Create Professional Report'}</h2>
          <button className="dash-btn dash-btn-secondary" onClick={() => navigate('/dashboard/reports')}>Back to Reports</button>
        </div>
        {formLoading ? (
          <div className="dash-loading"><div className="dash-loading-spinner"></div></div>
        ) : (
          <ReportModal isOpen={isCreateRoute || !!formReport} onClose={() => navigate('/dashboard/reports')} onSave={handleSave} report={isCreateRoute ? null : formReport} pageMode />
        )}
      </div>
    );
  }

  /* ── Inline Preview for structured reports ── */
  const renderPreview = (report) => {
    let parsed;
    try { parsed = JSON.parse(report.content); } catch { return null; }

    if (parsed._type === 'lab_structured') {
      return (
        <div className="dash-modal-overlay" onClick={() => setPreviewReport(null)}>
          <div className="dash-modal smart-results-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '900px' }}>
            <div className="dash-modal-header">
              <h3>📋 {report.title}</h3>
              <button className="dash-modal-close" onClick={() => setPreviewReport(null)}><FiX /></button>
            </div>
            <div className="dash-modal-body">
              <div className="smart-patient-bar" style={{ marginBottom: '16px' }}>
                <div className="smart-patient-name">{report.patient?.firstName} {report.patient?.lastName}</div>
                <div className="smart-patient-id">{report.patient?.patientId}</div>
                <div className="smart-patient-test">{parsed.templateName}</div>
              </div>
              <div className="smart-table-wrap">
                <table className="smart-results-table smart-preview-table">
                  <thead>
                    <tr>
                      <th>Parameter</th>
                      <th>Result</th>
                      <th>Unit</th>
                      <th>Reference Range</th>
                      <th>Status</th>
                      <th>Flag</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsed.rows?.map((r, i) => (
                      <tr key={i} className={r.status === 'abnormal' ? 'row-abnormal' : r.status === 'critical' ? 'row-critical' : ''}>
                        <td style={{ fontWeight: 500 }}>{r.parameter}</td>
                        <td style={{ fontWeight: 600 }}>{r.value || '—'}</td>
                        <td>{r.unit}</td>
                        <td>{r.referenceRange}</td>
                        <td style={{ color: r.status === 'normal' ? '#22c55e' : r.status === 'abnormal' ? '#f59e0b' : r.status === 'critical' ? '#dc2626' : '#9ca3af', fontWeight: 600 }}>
                          {r.status?.toUpperCase() || '—'}
                        </td>
                        <td style={{ textAlign: 'center', fontSize: '16px' }}>
                          {r.status === 'normal' && '✅'}
                          {r.status === 'abnormal' && '⚠️'}
                          {r.status === 'critical' && '🔴'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {report.summary && (
                <div style={{ marginTop: '16px', padding: '14px 16px', background: '#f0fdf4', borderRadius: '8px', border: '1px solid #dcfce7' }}>
                  <strong style={{ color: '#166534' }}>Summary:</strong>
                  <p style={{ margin: '6px 0 0', color: '#166534', lineHeight: '1.5' }}>{report.summary}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    if (parsed._type === 'scan_structured') {
      return (
        <div className="dash-modal-overlay" onClick={() => setPreviewReport(null)}>
          <div className="dash-modal smart-results-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '900px' }}>
            <div className="dash-modal-header">
              <h3>📋 {report.title}</h3>
              <button className="dash-modal-close" onClick={() => setPreviewReport(null)}><FiX /></button>
            </div>
            <div className="dash-modal-body">
              <div className="smart-patient-bar" style={{ marginBottom: '16px' }}>
                <div className="smart-patient-name">{report.patient?.firstName} {report.patient?.lastName}</div>
                <div className="smart-patient-id">{report.patient?.patientId}</div>
                <div className="smart-patient-test">{parsed.templateName}</div>
              </div>
              {parsed.measurements?.length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                  <h4 style={{ fontSize: '14px', color: '#374151', marginBottom: '8px' }}>📏 Measurements</h4>
                  <div className="smart-table-wrap">
                    <table className="smart-results-table smart-preview-table">
                      <thead><tr><th>Parameter</th><th>Value</th><th>Unit</th><th>Normal Range</th></tr></thead>
                      <tbody>
                        {parsed.measurements.map((m, i) => (
                          <tr key={i}>
                            <td style={{ fontWeight: 500 }}>{m.parameter}</td>
                            <td style={{ fontWeight: 600 }}>{m.value || '—'}</td>
                            <td>{m.unit}</td>
                            <td>{m.normalRange}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              {parsed.findings && (
                <div style={{ marginBottom: '16px' }}>
                  <h4 style={{ fontSize: '14px', color: '#374151', marginBottom: '8px' }}>🔍 Findings</h4>
                  <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '13px', lineHeight: '1.6', padding: '14px', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb', margin: 0 }}>{parsed.findings}</pre>
                </div>
              )}
              {report.summary && (
                <div style={{ padding: '14px 16px', background: '#f0fdf4', borderRadius: '8px', border: '1px solid #dcfce7' }}>
                  <strong style={{ color: '#166534' }}>Summary:</strong>
                  <p style={{ margin: '6px 0 0', color: '#166534', lineHeight: '1.5' }}>{report.summary}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="slide-up clinical-page clinical-page--report">
      <div className="clinical-page-head">
        <div className="clinical-title-wrap">
          <p className="clinical-kicker">Reporting Workflow</p>
          <h1 className="dash-page-title">📄 Reports</h1>
          <p className="dash-page-subtitle">{pagination.total} total reports</p>
        </div>
        <button className="dash-btn dash-btn-primary clinical-main-cta" onClick={() => navigate('/dashboard/reports/new')}>
          <FiPlus /> Create Report
        </button>
      </div>

      <div className="clinical-metrics">
        <div className="clinical-metric-card">
          <span>Draft</span>
          <strong>{draftCount}</strong>
        </div>
        <div className="clinical-metric-card">
          <span>Pending Review</span>
          <strong>{reviewCount}</strong>
        </div>
        <div className="clinical-metric-card">
          <span>Approved/Sent</span>
          <strong>{approvedCount}</strong>
        </div>
      </div>

      <div className="dash-toolbar clinical-toolbar">
        <div className="dash-search clinical-search">
          <FiSearch className="search-icon" />
          <input type="text" placeholder="Search reports by title or patient..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="dash-filter clinical-filter">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            <option value="draft">Draft</option>
            <option value="pending_review">Pending Review</option>
            <option value="approved">Approved</option>
            <option value="sent">Sent</option>
          </select>
        </div>
      </div>

      <div className="dash-card clinical-table-card">
        {loading ? (
          <div className="dash-loading"><div className="dash-loading-spinner"></div></div>
        ) : reports.length === 0 ? (
          <div className="dash-empty">
            <FiFileText className="dash-empty-icon" />
            <h3>No Reports Found</h3>
            <p>Create a new report to get started</p>
          </div>
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Report ID</th>
                  <th>Patient</th>
                  <th>Title</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r._id}>
                    <td style={{ fontWeight: 600, color: '#f97316', fontSize: '13px' }}>{r.reportId}</td>
                    <td>{r.patient?.firstName} {r.patient?.lastName}</td>
                    <td style={{ fontWeight: 500 }}>{r.title}</td>
                    <td style={{ fontSize: '13px' }}>{REPORT_TYPES.find(t => t.value === r.reportType)?.label || r.reportType?.replace(/_/g, ' ')}</td>
                    <td><span className={`status-badge ${r.status}`}>{r.status?.replace(/_/g, ' ')}</span></td>
                    <td style={{ fontSize: '13px' }}>{new Date(r.createdAt).toLocaleDateString()}</td>
                    <td>
                      <div className="dash-actions">
                        {/* Preview button for structured reports */}
                        {(() => { try { const p = JSON.parse(r.content); return p._type; } catch { return false; } })() && (
                          <button className="dash-btn dash-btn-secondary dash-btn-sm" onClick={() => setPreviewReport(r)} title="Preview Report">
                            <FiFileText /> View
                          </button>
                        )}
                        {r.status === 'draft' && <button className="dash-btn dash-btn-secondary dash-btn-sm" onClick={() => handleStatusChange(r, 'pending_review')} title="Submit for Review"><FiCheck /> Review</button>}
                        {r.status === 'pending_review' && <button className="dash-btn dash-btn-primary dash-btn-sm" onClick={() => handleStatusChange(r, 'approved')} title="Approve"><FiCheck /> Approve</button>}
                        {r.status === 'approved' && <button className="dash-btn dash-btn-primary dash-btn-sm" onClick={() => handleStatusChange(r, 'sent')} title="Mark as Sent"><FiSend /> Send</button>}
                        <button className="dash-btn dash-btn-secondary dash-btn-sm" onClick={() => navigate(`/dashboard/reports/${r._id}/edit`)}><FiEdit2 /></button>
                        <button className="dash-btn dash-btn-secondary dash-btn-sm" onClick={() => generatePDFReport(r, r.patient)} title="Download PDF"><FiDownload /></button>
                        <button className="dash-btn dash-btn-danger dash-btn-sm" onClick={() => handleDelete(r._id)}><FiTrash2 /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination.pages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', padding: '16px' }}>
            {Array.from({ length: pagination.pages }, (_, i) => (
              <button key={i} className={`dash-btn dash-btn-sm ${pagination.page === i + 1 ? 'dash-btn-primary' : 'dash-btn-secondary'}`} onClick={() => fetchReports(i + 1)}>{i + 1}</button>
            ))}
          </div>
        )}
      </div>

      {previewReport && renderPreview(previewReport)}
    </div>
  );
};

export default ReportsPage;
