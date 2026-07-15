import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { FiStar, FiSend, FiCheckCircle, FiAlertCircle, FiChevronDown, FiChevronUp } from 'react-icons/fi';
import logoOnly from '../../image/logo/logo_only.jpg';
import './PublicReport.css';

const API_URL = import.meta.env.VITE_API_URL || '/api';

/* ═══════════════════════════════════════════════════
   PublicReport — Patient-facing results + feedback page
   Accessed via QR code on printed reports
   No authentication required
   ═══════════════════════════════════════════════════ */

const StarRating = ({ label, value, onChange }) => (
  <div className="pr-rating-group">
    <span className="pr-rating-label">{label}</span>
    <div className="pr-stars">
      {[1, 2, 3, 4, 5].map(star => (
        <button key={star} type="button" className={`pr-star ${star <= value ? 'active' : ''}`} onClick={() => onChange(star)}>
          <FiStar />
        </button>
      ))}
    </div>
  </div>
);

const PublicReport = () => {
  const { token } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState({
    patientName: '', patientPhone: '', patientEmail: '',
    serviceRating: 0, staffRating: 0, facilityRating: 0, overallRating: 0,
    message: ''
  });

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const res = await axios.get(`${API_URL}/reports/public/${token}`);
        setReport(res.data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Could not load report. The link may be invalid or expired.');
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, [token]);

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (feedback.overallRating === 0) { alert('Please rate your overall experience'); return; }
    if (!feedback.message.trim()) { alert('Please write a message'); return; }
    setSending(true);
    try {
      await axios.post(`${API_URL}/reports/public/${token}/feedback`, feedback);
      setFeedbackSent(true);
    } catch (err) {
      alert(err.response?.data?.message || 'Could not submit feedback');
    } finally {
      setSending(false);
    }
  };

  /* ── Parse structured content ── */
  const parseContent = () => {
    if (!report?.content) return null;
    try { return JSON.parse(report.content); } catch { return null; }
  };

  const getStatusColor = (status) => {
    if (status === 'critical') return '#dc2626';
    if (status === 'abnormal') return '#f59e0b';
    if (status === 'normal') return '#22c55e';
    return '#9ca3af';
  };

  if (loading) {
    return (
      <div className="pr-page">
        <div className="pr-loading">
          <div className="pr-spinner"></div>
          <p>Loading your results...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="pr-page">
        <div className="pr-error-card">
          <FiAlertCircle size={48} />
          <h2>Report Not Available</h2>
          <p>{error}</p>
          <p className="pr-contact">If you believe this is an error, please contact BOGU Diagnostics.</p>
        </div>
      </div>
    );
  }

  const parsed = parseContent();
  const patient = report.patient;

  return (
    <div className="pr-page">
      {/* Header */}
      <header className="pr-header">
        <div className="pr-header-content">
          <div className="pr-logo">
            <img src={logoOnly} alt="BOGU Diagnostics" className="pr-logo-img" />
            <div>
              <h1>BOGU Diagnostics</h1>
              <span>Your Results Report</span>
            </div>
          </div>
          <div className="pr-report-id">{report.reportId}</div>
        </div>
      </header>

      <div className="pr-container">
        {/* Patient Info */}
        <div className="pr-patient-card">
          <div className="pr-patient-grid">
            <div className="pr-field">
              <label>Patient Name</label>
              <span>{patient?.firstName} {patient?.lastName}</span>
            </div>
            <div className="pr-field">
              <label>Patient ID</label>
              <span>{patient?.patientId}</span>
            </div>
            <div className="pr-field">
              <label>Gender</label>
              <span style={{ textTransform: 'capitalize' }}>{patient?.gender || '—'}</span>
            </div>
            <div className="pr-field">
              <label>Report Date</label>
              <span>{new Date(report.createdAt).toLocaleDateString('en-NG', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
            </div>
          </div>
        </div>

        {/* Report Title */}
        <div className="pr-title-bar">
          <h2>{report.title}</h2>
          <span className={`pr-status ${report.status}`}>{report.status?.replace(/_/g, ' ')}</span>
        </div>

        {/* ═══ Lab Test Structured Results ═══ */}
        {parsed?._type === 'lab_structured' && (
          <div className="pr-section">
            <h3>🔬 {parsed.templateName || 'Test Results'}</h3>
            <div className="pr-table-wrap">
              <table className="pr-table">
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
                    <tr key={i} className={r.status === 'abnormal' ? 'abnormal' : r.status === 'critical' ? 'critical' : ''}>
                      <td className="pr-param">{r.parameter}</td>
                      <td className="pr-value">{r.value || '—'}</td>
                      <td>{r.unit}</td>
                      <td>{r.referenceRange}</td>
                      <td style={{ color: getStatusColor(r.status), fontWeight: 600 }}>{r.status?.toUpperCase() || '—'}</td>
                      <td className="pr-flag">
                        {r.status === 'normal' && '✅'}
                        {r.status === 'abnormal' && '⚠️'}
                        {r.status === 'critical' && '🔴'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ═══ Scan Structured Results ═══ */}
        {parsed?._type === 'scan_structured' && (
          <>
            {parsed.measurements?.length > 0 && (
              <div className="pr-section">
                <h3>📏 {parsed.templateName || 'Scan'} — Measurements</h3>
                <div className="pr-table-wrap">
                  <table className="pr-table">
                    <thead>
                      <tr>
                        <th>Parameter</th>
                        <th>Value</th>
                        <th>Unit</th>
                        <th>Normal Range</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsed.measurements.map((m, i) => (
                        <tr key={i}>
                          <td className="pr-param">{m.parameter}</td>
                          <td className="pr-value">{m.value || '—'}</td>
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
              <div className="pr-section">
                <h3>🔍 Findings</h3>
                <pre className="pr-findings">{parsed.findings}</pre>
              </div>
            )}
          </>
        )}

        {/* Plain content for non-structured reports */}
        {!parsed && report.content && (
          <div className="pr-section">
            <h3>📄 Report Content</h3>
            <div className="pr-content">{report.content}</div>
          </div>
        )}

        {/* Summary */}
        {report.summary && (
          <div className="pr-summary-card">
            <h4>📝 Professional Summary</h4>
            <p>{report.summary}</p>
          </div>
        )}

        {/* Disclaimer */}
        <div className="pr-disclaimer">
          <p><strong>Important:</strong> This report is confidential and for medical purposes only. Results should be interpreted by a qualified medical professional in conjunction with clinical findings.</p>
        </div>

        {/* ═══ Feedback Section ═══ */}
        <div className="pr-feedback-section">
          {feedbackSent ? (
            <div className="pr-feedback-success">
              <FiCheckCircle size={48} />
              <h3>Thank You!</h3>
              <p>Your feedback has been submitted successfully. We appreciate your time.</p>
            </div>
          ) : (
            <>
              <button className="pr-feedback-toggle" onClick={() => setShowFeedback(!showFeedback)}>
                <span>📝 Share Your Experience — Give Us Feedback</span>
                {showFeedback ? <FiChevronUp /> : <FiChevronDown />}
              </button>

              {showFeedback && (
                <form className="pr-feedback-form" onSubmit={handleFeedbackSubmit}>
                  <p className="pr-feedback-intro">
                    We value your feedback! Please take a moment to rate your experience at BOGU Diagnostics.
                  </p>

                  <div className="pr-form-row">
                    <div className="pr-form-group">
                      <label>Your Name</label>
                      <input type="text" value={feedback.patientName} onChange={(e) => setFeedback({...feedback, patientName: e.target.value})} placeholder="Your full name" />
                    </div>
                    <div className="pr-form-group">
                      <label>Phone (optional)</label>
                      <input type="text" value={feedback.patientPhone} onChange={(e) => setFeedback({...feedback, patientPhone: e.target.value})} placeholder="e.g., 08012345678" />
                    </div>
                  </div>

                  <div className="pr-form-group">
                    <label>Email (optional)</label>
                    <input type="email" value={feedback.patientEmail} onChange={(e) => setFeedback({...feedback, patientEmail: e.target.value})} placeholder="your@email.com" />
                  </div>

                  <div className="pr-ratings">
                    <StarRating label="Service Quality" value={feedback.serviceRating} onChange={(val) => setFeedback({...feedback, serviceRating: val})} />
                    <StarRating label="Staff Friendliness" value={feedback.staffRating} onChange={(val) => setFeedback({...feedback, staffRating: val})} />
                    <StarRating label="Facility Cleanliness" value={feedback.facilityRating} onChange={(val) => setFeedback({...feedback, facilityRating: val})} />
                    <StarRating label="Overall Experience *" value={feedback.overallRating} onChange={(val) => setFeedback({...feedback, overallRating: val})} />
                  </div>

                  <div className="pr-form-group">
                    <label>Your Message *</label>
                    <textarea value={feedback.message} onChange={(e) => setFeedback({...feedback, message: e.target.value})} rows={4} placeholder="Tell us about your experience — what was great, what can we improve?" />
                  </div>

                  <button type="submit" className="pr-submit-btn" disabled={sending}>
                    <FiSend /> {sending ? 'Submitting...' : 'Submit Feedback'}
                  </button>
                </form>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <footer className="pr-footer">
          <p><strong>BOGU Diagnostics</strong> — Professional Laboratory & Diagnostic Centre</p>
          <p>📞 Contact Us | 📧 info@bogudiagnostics.com</p>
        </footer>
      </div>
    </div>
  );
};

export default PublicReport;
