import { useState, useEffect } from 'react';
import { feedbackAPI } from '../../services/api';
import { FiSearch, FiMessageSquare, FiX, FiStar, FiSend } from 'react-icons/fi';

const RespondModal = ({ isOpen, onClose, onSave, feedback }) => {
  const [response, setResponse] = useState('');

  useEffect(() => {
    setResponse(feedback?.response || '');
  }, [feedback, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(response);
  };

  if (!isOpen) return null;

  return (
    <div className="dash-modal-overlay" onClick={onClose}>
      <div className="dash-modal" onClick={(e) => e.stopPropagation()}>
        <div className="dash-modal-header">
          <h3>Respond to Feedback</h3>
          <button className="dash-modal-close" onClick={onClose}><FiX /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="dash-modal-body">
            <div style={{ background: '#f9fafb', borderRadius: '10px', padding: '16px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <strong style={{ fontSize: '14px' }}>{feedback?.patientName || 'Anonymous'}</strong>
                <div style={{ display: 'flex', gap: '2px' }}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <FiStar key={s} style={{ fontSize: '14px', color: s <= (feedback?.overallRating || 0) ? '#f59e0b' : '#d1d5db', fill: s <= (feedback?.overallRating || 0) ? '#f59e0b' : 'none' }} />
                  ))}
                </div>
              </div>
              <p style={{ fontSize: '15px', fontWeight: 500, margin: '0 0 4px' }}>{feedback?.subject || 'General Feedback'}</p>
              <p style={{ fontSize: '14px', color: '#4b5563', margin: 0 }}>{feedback?.message}</p>
              <div style={{ fontSize: '12px', color: '#9ca3af', marginTop: '8px' }}>
                {feedback?.type} • {feedback?.department} • {new Date(feedback?.createdAt).toLocaleDateString()}
              </div>

              {feedback?.ratings && (
                <div style={{ display: 'flex', gap: '16px', marginTop: '12px', fontSize: '12px', color: '#6b7280' }}>
                  <span>Service: {feedback.ratings.service}/5</span>
                  <span>Staff: {feedback.ratings.staff}/5</span>
                  <span>Facility: {feedback.ratings.facility}/5</span>
                </div>
              )}
            </div>

            <div className="form-group">
              <label>Your Response *</label>
              <textarea
                value={response}
                onChange={(e) => setResponse(e.target.value)}
                required
                rows={4}
                placeholder="Type your response to this feedback..."
              />
            </div>
          </div>
          <div className="dash-modal-footer">
            <button type="button" className="dash-btn dash-btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="dash-btn dash-btn-primary"><FiSend /> Send Response</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const FeedbackPage = () => {
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [respondFeedback, setRespondFeedback] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const fetchFeedback = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (statusFilter) params.status = statusFilter;
      const res = await feedbackAPI.getAll(params);
      setFeedback(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedback();
  }, [statusFilter]);

  const handleRespond = async (response) => {
    try {
      await feedbackAPI.respond(respondFeedback._id, { response });
      setRespondFeedback(null);
      fetchFeedback();
    } catch (err) {
      alert('Error sending response');
    }
  };

  const handleStatusChange = async (fb, newStatus) => {
    try {
      await feedbackAPI.update(fb._id, { status: newStatus });
      fetchFeedback();
    } catch (err) {
      alert('Error updating status');
    }
  };

  const renderStars = (rating) => {
    return (
      <div style={{ display: 'flex', gap: '1px' }}>
        {[1, 2, 3, 4, 5].map((s) => (
          <FiStar key={s} style={{ fontSize: '13px', color: s <= (rating || 0) ? '#f59e0b' : '#d1d5db', fill: s <= (rating || 0) ? '#f59e0b' : 'none' }} />
        ))}
      </div>
    );
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h1 className="dash-page-title">Client Feedback</h1>
          <p className="dash-page-subtitle">{pagination.total} total feedback entries</p>
        </div>
      </div>

      <div className="dash-toolbar">
        <div className="dash-search">
          <FiSearch className="search-icon" />
          <input type="text" placeholder="Search feedback..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="dash-filter">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            <option value="new">New</option>
            <option value="reviewed">Reviewed</option>
            <option value="responded">Responded</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
      </div>

      <div className="dash-card">
        {loading ? (
          <div className="dash-loading"><div className="dash-loading-spinner"></div></div>
        ) : feedback.length === 0 ? (
          <div className="dash-empty">
            <FiMessageSquare className="dash-empty-icon" />
            <h3>No Feedback Found</h3>
            <p>Client feedback will appear here</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {feedback.map((f) => (
              <div key={f._id} style={{ padding: '16px 20px', border: '1px solid #e5e7eb', borderRadius: '12px', background: '#fff' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '15px', color: '#111827' }}>{f.subject || 'General Feedback'}</h4>
                    <p style={{ margin: '2px 0 0', fontSize: '13px', color: '#6b7280' }}>
                      by {f.patientName || 'Anonymous'} • {f.type} • {f.department}
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {renderStars(f.overallRating || f.ratings?.overall)}
                    <span className={`status-badge ${f.status}`}>{f.status}</span>
                  </div>
                </div>
                
                <p style={{ margin: '8px 0', fontSize: '14px', color: '#4b5563', lineHeight: '1.5' }}>{f.message}</p>
                
                {f.ratings && (
                  <div style={{ display: 'flex', gap: '20px', fontSize: '12px', color: '#6b7280', margin: '8px 0' }}>
                    <span>Service: {f.ratings.service}/5</span>
                    <span>Staff: {f.ratings.staff}/5</span>
                    <span>Facility: {f.ratings.facility}/5</span>
                  </div>
                )}

                {f.response && (
                  <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '12px', marginTop: '8px' }}>
                    <p style={{ margin: 0, fontSize: '12px', fontWeight: 600, color: '#166534' }}>Response:</p>
                    <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#166534' }}>{f.response}</p>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
                  <span style={{ fontSize: '12px', color: '#9ca3af' }}>{new Date(f.createdAt).toLocaleString()}</span>
                  <div className="dash-actions">
                    {f.status === 'new' && (
                      <button className="dash-btn dash-btn-secondary dash-btn-sm" onClick={() => handleStatusChange(f, 'reviewed')}>
                        Mark Reviewed
                      </button>
                    )}
                    {(f.status === 'new' || f.status === 'reviewed') && (
                      <button className="dash-btn dash-btn-primary dash-btn-sm" onClick={() => setRespondFeedback(f)}>
                        <FiSend /> Respond
                      </button>
                    )}
                    {f.status === 'responded' && (
                      <button className="dash-btn dash-btn-primary dash-btn-sm" onClick={() => handleStatusChange(f, 'resolved')}>
                        Resolve
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <RespondModal isOpen={!!respondFeedback} onClose={() => setRespondFeedback(null)} onSave={handleRespond} feedback={respondFeedback} />
    </div>
  );
};

export default FeedbackPage;
