import { useState, useEffect, useCallback } from 'react';
import {
  FiShield, FiSearch, FiFilter, FiChevronLeft, FiChevronRight,
  FiUser, FiEdit2, FiTrash2, FiPlus, FiLogIn, FiDownload, FiEye
} from 'react-icons/fi';
import { auditLogAPI } from '../../services/api';
import './AuditLogPage.css';

const ACTION_ICONS = {
  create: <FiPlus />,
  update: <FiEdit2 />,
  delete: <FiTrash2 />,
  login: <FiLogIn />,
  logout: <FiLogIn />,
  export: <FiDownload />,
  other: <FiEye />,
};

const ACTION_COLORS = {
  create: 'green', update: 'blue', delete: 'red',
  login: 'purple', logout: 'orange', export: 'teal', other: 'gray',
};

const ENTITIES = ['Patient', 'LabTest', 'ScanRecord', 'Payment', 'Invoice', 'Expense', 'Staff', 'InventoryItem'];
const ACTIONS = ['create', 'update', 'delete', 'login', 'logout', 'export', 'other'];

const AuditLogPage = () => {
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [expanded, setExpanded] = useState(null);

  const loadLogs = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit: 30 };
      if (search) params.search = search;
      if (entityFilter) params.entity = entityFilter;
      if (actionFilter) params.action = actionFilter;
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;
      const { data } = await auditLogAPI.getAll(params);
      setLogs(data.data);
      setPages(data.pages || 1);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page, search, entityFilter, actionFilter, fromDate, toDate]);

  const loadStats = async () => {
    try {
      const { data } = await auditLogAPI.getStats();
      setStats(data.data);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadLogs(); }, [loadLogs]);
  useEffect(() => { loadStats(); }, []);

  const toggleExpand = (id) => setExpanded(expanded === id ? null : id);

  return (
    <div className="audit-page">
      {/* Header */}
      <div className="audit-header">
        <div>
          <h1><FiShield className="title-icon" /> Audit Trail</h1>
          <p className="audit-subtitle">Complete log of all system actions and changes</p>
        </div>
      </div>

      {/* KPI */}
      <div className="audit-kpi-grid">
        <div className="audit-kpi">
          <div className="audit-kpi-icon blue"><FiShield /></div>
          <div>
            <p className="audit-kpi-label">Today's Actions</p>
            <p className="audit-kpi-value">{stats.todayCount || 0}</p>
          </div>
        </div>
        {(stats.byAction || []).slice(0, 3).map((a) => (
          <div key={a._id} className="audit-kpi">
            <div className={`audit-kpi-icon ${ACTION_COLORS[a._id] || 'gray'}`}>{ACTION_ICONS[a._id]}</div>
            <div>
              <p className="audit-kpi-label">{a._id} (7d)</p>
              <p className="audit-kpi-value">{a.count}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="audit-toolbar">
        <div className="audit-search">
          <FiSearch />
          <input
            placeholder="Search descriptions..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select value={entityFilter} onChange={(e) => { setEntityFilter(e.target.value); setPage(1); }}>
          <option value="">All Entities</option>
          {ENTITIES.map(e => <option key={e} value={e}>{e}</option>)}
        </select>
        <select value={actionFilter} onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}>
          <option value="">All Actions</option>
          {ACTIONS.map(a => <option key={a} value={a}>{a.charAt(0).toUpperCase() + a.slice(1)}</option>)}
        </select>
        <input type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setPage(1); }} title="From date" />
        <input type="date" value={toDate} onChange={(e) => { setToDate(e.target.value); setPage(1); }} title="To date" />
      </div>

      {/* Log List */}
      {loading ? (
        <div className="audit-loading">Loading...</div>
      ) : logs.length === 0 ? (
        <div className="audit-empty">
          <FiShield size={40} />
          <p>No audit log entries found</p>
        </div>
      ) : (
        <div className="audit-list">
          {logs.map((log) => (
            <div key={log._id} className={`audit-entry ${ACTION_COLORS[log.action] || 'gray'}`}>
              <div className="audit-entry-main" onClick={() => toggleExpand(log._id)}>
                <div className={`audit-action-icon ${ACTION_COLORS[log.action]}`}>
                  {ACTION_ICONS[log.action]}
                </div>
                <div className="audit-entry-body">
                  <div className="audit-entry-top">
                    <span className={`audit-action-badge ${ACTION_COLORS[log.action]}`}>{log.action}</span>
                    <span className="audit-entity-badge">{log.entity}</span>
                    {log.entityId && <span className="audit-entity-id">{log.entityId}</span>}
                  </div>
                  <p className="audit-description">{log.description || `${log.action} on ${log.entity}`}</p>
                  <div className="audit-meta">
                    <span><FiUser size={12} /> {log.performedBy ? `${log.performedBy.firstName} ${log.performedBy.lastName}` : 'System'}</span>
                    <span>{new Date(log.createdAt).toLocaleString()}</span>
                    {log.ipAddress && <span>IP: {log.ipAddress}</span>}
                  </div>
                </div>
              </div>

              {/* Expanded changes view */}
              {expanded === log._id && log.changes && (log.changes.before || log.changes.after) && (
                <div className="audit-changes">
                  <h4>Changes</h4>
                  <div className="audit-changes-grid">
                    {log.changes.before && (
                      <div className="audit-change-col">
                        <span className="audit-change-label">Before</span>
                        <pre>{JSON.stringify(log.changes.before, null, 2)}</pre>
                      </div>
                    )}
                    {log.changes.after && (
                      <div className="audit-change-col">
                        <span className="audit-change-label">After</span>
                        <pre>{JSON.stringify(log.changes.after, null, 2)}</pre>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div className="audit-pagination">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}><FiChevronLeft /></button>
          <span>Page {page} of {pages}</span>
          <button disabled={page >= pages} onClick={() => setPage(p => p + 1)}><FiChevronRight /></button>
        </div>
      )}
    </div>
  );
};

export default AuditLogPage;
