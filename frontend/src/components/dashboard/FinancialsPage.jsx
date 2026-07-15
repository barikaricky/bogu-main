import { useState, useEffect, useCallback } from 'react';
import { financialAPI } from '../../services/api';
import {
  FiDollarSign, FiTrendingUp, FiTrendingDown,
  FiAlertCircle, FiCheckCircle, FiBarChart2,
  FiArrowUp, FiArrowDown, FiPieChart, FiList, FiCalendar,
  FiRefreshCw, FiActivity, FiMonitor, FiAward, FiUsers
} from 'react-icons/fi';
import './FinancialsPage.css';

const fmt  = (v)   => `₦${(v || 0).toLocaleString()}`;
const fmtD = (d)   => new Date(d).toLocaleDateString('en-NG', { month: 'short', day: 'numeric', year: 'numeric' });
const fmtC = (str) => str?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || '';
const RANK_LABELS = ['🥇', '🥈', '🥉', '4th', '5th'];

const MiniSparkline = ({ data, color }) => {
  const vals = data.slice(-14).map(d => d.total);
  const max  = Math.max(...vals, 1);
  const w = 100 / vals.length;
  return (
    <svg viewBox="0 0 100 30" className="fin-sparkline" preserveAspectRatio="none">
      <polyline
        fill="none"
        stroke={color || '#22c55e'}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={vals.map((v, i) => `${i * w + w / 2},${30 - (v / max) * 26}`).join(' ')}
      />
    </svg>
  );
};

const FinancialsPage = () => {
  const [overview,         setOverview        ] = useState(null);
  const [trendData,        setTrendData       ] = useState([]);
  const [transactions,     setTransactions    ] = useState([]);
  const [serviceBreakdown, setServiceBreakdown] = useState(null);
  const [leaderboard,      setLeaderboard     ] = useState([]);
  const [lbPeriodTotal,    setLbPeriodTotal   ] = useState(0);
  const [loading,          setLoading         ] = useState(true);
  const [filter,           setFilter          ] = useState('all');
  const [trendDays,        setTrendDays       ] = useState(30);
  const [activeTab,        setActiveTab       ] = useState('overview');
  const [lbPeriod,         setLbPeriod        ] = useState('month');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [overviewRes, trendRes, transRes, serviceRes, lbRes] = await Promise.all([
        financialAPI.getOverview(),
        financialAPI.getRevenueTrend(trendDays),
        financialAPI.getTransactions({ filter }),
        financialAPI.getByService(),
        financialAPI.getStaffLeaderboard(lbPeriod),
      ]);
      setOverview(overviewRes.data.data);
      setTrendData(trendRes.data.data);
      setTransactions(transRes.data.data);
      setServiceBreakdown(serviceRes.data.data);
      setLeaderboard(lbRes.data.data.leaderboard || []);
      setLbPeriodTotal(lbRes.data.data.periodTotal || 0);
    } catch (err) {
      console.error('Financial data error:', err);
    } finally {
      setLoading(false);
    }
  }, [filter, trendDays, lbPeriod]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const fetchLeaderboard = async (period) => {
    try {
      const res = await financialAPI.getStaffLeaderboard(period);
      setLeaderboard(res.data.data.leaderboard || []);
      setLbPeriodTotal(res.data.data.periodTotal || 0);
    } catch { /* silent */ }
  };

  if (loading) {
    return <div className="dash-loading"><div className="dash-loading-spinner"></div></div>;
  }

  const maxTrend = Math.max(...trendData.map(d => d.total), 1);
  const isGrowing = (overview?.growth || 0) >= 0;
  const topLeader = leaderboard[0];

  return (
    <div className="financials-page fade-in">

      {/* ── Page Header ── */}
      <div className="fin-header">
        <div>
          <h1 className="dash-page-title">
            <FiDollarSign className="title-icon" /> Financial Analytics
          </h1>
          <p className="dash-page-subtitle">Revenue tracking, payments &amp; staff performance</p>
        </div>
        <div className="fin-header-actions">
          <button className="dash-btn dash-btn-secondary" onClick={fetchData}>
            <FiRefreshCw /> Refresh
          </button>
        </div>
      </div>

      {/* ── Revenue Period Banner ── */}
      <div className="fin-period-banner slide-up">
        <div className="fpb-item">
          <span className="fpb-label">📅 This Week</span>
          <strong className="fpb-value" style={{ color: '#f97316' }}>{fmt(overview?.weekRevenue)}</strong>
        </div>
        <div className="fpb-divider" />
        <div className="fpb-item">
          <span className="fpb-label">🗓️ This Month</span>
          <strong className="fpb-value" style={{ color: '#a855f7' }}>{fmt(overview?.monthRevenue)}</strong>
          <span className={`fpb-badge ${isGrowing ? 'up' : 'down'}`}>
            {isGrowing ? <FiArrowUp /> : <FiArrowDown />}
            {Math.abs(overview?.growth || 0)}% vs last month
          </span>
        </div>
        <div className="fpb-divider" />
        <div className="fpb-item">
          <span className="fpb-label">📊 All Time</span>
          <strong className="fpb-value" style={{ color: '#22c55e' }}>{fmt(overview?.totalRevenue)}</strong>
        </div>
        <div className="fpb-divider" />
        <div className="fpb-item">
          <span className="fpb-label">⚠️ Outstanding</span>
          <strong className="fpb-value" style={{ color: '#ef4444' }}>{fmt(overview?.outstanding)}</strong>
          <span className="fpb-sub">{(overview?.unpaidCount || 0) + (overview?.partialCount || 0)} unpaid</span>
        </div>
        <div className="fpb-divider" />
        <div className="fpb-item">
          <span className="fpb-label">✅ Collection Rate</span>
          <strong className="fpb-value" style={{ color: '#14b8a6' }}>{overview?.collectionRate || 0}%</strong>
          <div className="mini-progress" style={{ width: '80px' }}>
            <div className="mini-progress-fill" style={{ width: `${overview?.collectionRate || 0}%` }}></div>
          </div>
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <div className="fin-kpi-grid">
        <div className="fin-kpi slide-up" style={{ animationDelay: '0.05s' }}>
          <div className="fin-kpi-top">
            <div className="fin-kpi-icon green"><FiDollarSign /></div>
            <span className="fin-kpi-label">Total Revenue</span>
          </div>
          <h2 className="fin-kpi-value">{fmt(overview?.totalRevenue)}</h2>
          <div className="fin-kpi-bottom"><span>Billed: {fmt(overview?.totalBilled)}</span></div>
          {trendData.length > 1 && <MiniSparkline data={trendData} color="#22c55e" />}
        </div>

        <div className="fin-kpi slide-up" style={{ animationDelay: '0.1s' }}>
          <div className="fin-kpi-top">
            <div className="fin-kpi-icon blue"><FiCalendar /></div>
            <span className="fin-kpi-label">Today</span>
          </div>
          <h2 className="fin-kpi-value">{fmt(overview?.todayRevenue)}</h2>
          <div className="fin-kpi-bottom"><span>{overview?.todayServices || 0} services</span></div>
        </div>

        <div className="fin-kpi slide-up" style={{ animationDelay: '0.15s' }}>
          <div className="fin-kpi-top">
            <div className="fin-kpi-icon orange"><FiBarChart2 /></div>
            <span className="fin-kpi-label">This Week</span>
          </div>
          <h2 className="fin-kpi-value">{fmt(overview?.weekRevenue)}</h2>
          <div className="fin-kpi-bottom"><span>Avg/day: {fmt(Math.round((overview?.weekRevenue || 0) / 7))}</span></div>
        </div>

        <div className="fin-kpi slide-up" style={{ animationDelay: '0.2s' }}>
          <div className="fin-kpi-top">
            <div className="fin-kpi-icon purple"><FiTrendingUp /></div>
            <span className="fin-kpi-label">This Month</span>
          </div>
          <h2 className="fin-kpi-value">{fmt(overview?.monthRevenue)}</h2>
          <div className="fin-kpi-bottom">
            {isGrowing ? <FiArrowUp className="up" /> : <FiArrowDown className="down" />}
            <span className={isGrowing ? 'up' : 'down'}>{Math.abs(overview?.growth || 0)}% vs last month</span>
          </div>
        </div>

        <div className="fin-kpi slide-up" style={{ animationDelay: '0.25s' }}>
          <div className="fin-kpi-top">
            <div className="fin-kpi-icon red"><FiAlertCircle /></div>
            <span className="fin-kpi-label">Outstanding</span>
          </div>
          <h2 className="fin-kpi-value">{fmt(overview?.outstanding)}</h2>
          <div className="fin-kpi-bottom"><span>{(overview?.unpaidCount || 0) + (overview?.partialCount || 0)} unpaid</span></div>
        </div>

        <div className="fin-kpi slide-up" style={{ animationDelay: '0.3s' }}>
          <div className="fin-kpi-top">
            <div className="fin-kpi-icon teal"><FiCheckCircle /></div>
            <span className="fin-kpi-label">Collection Rate</span>
          </div>
          <h2 className="fin-kpi-value">{overview?.collectionRate || 0}%</h2>
          <div className="fin-kpi-bottom">
            <div className="mini-progress"><div className="mini-progress-fill" style={{ width: `${overview?.collectionRate || 0}%` }}></div></div>
          </div>
        </div>
      </div>

      {/* ── Lab vs Scan Split ── */}
      <div className="fin-split-row slide-up">
        <div className="fin-split-card lab">
          <div className="fsc-icon"><FiActivity /></div>
          <div className="fsc-body">
            <span className="fsc-label">Lab Revenue</span>
            <strong className="fsc-val">{fmt(overview?.labRevenue)}</strong>
          </div>
          <div className="fsc-pct">
            {overview?.totalRevenue > 0 ? Math.round((overview.labRevenue / overview.totalRevenue) * 100) : 0}%
          </div>
        </div>
        <div className="fin-split-divider">
          <div className="split-track">
            <div className="split-fill lab" style={{ width: `${overview?.totalRevenue > 0 ? (overview.labRevenue / overview.totalRevenue) * 100 : 50}%` }}></div>
          </div>
        </div>
        <div className="fin-split-card scan">
          <div className="fsc-icon"><FiMonitor /></div>
          <div className="fsc-body">
            <span className="fsc-label">Scan Revenue</span>
            <strong className="fsc-val">{fmt(overview?.scanRevenue)}</strong>
          </div>
          <div className="fsc-pct">
            {overview?.totalRevenue > 0 ? Math.round((overview.scanRevenue / overview.totalRevenue) * 100) : 0}%
          </div>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="fin-tabs">
        <button className={`fin-tab ${activeTab === 'overview'     ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>
          <FiBarChart2 /> Revenue Chart
        </button>
        <button className={`fin-tab ${activeTab === 'leaderboard'  ? 'active' : ''}`} onClick={() => setActiveTab('leaderboard')}>
          <FiAward /> Staff Earners
        </button>
        <button className={`fin-tab ${activeTab === 'breakdown'    ? 'active' : ''}`} onClick={() => setActiveTab('breakdown')}>
          <FiPieChart /> By Service
        </button>
        <button className={`fin-tab ${activeTab === 'transactions' ? 'active' : ''}`} onClick={() => setActiveTab('transactions')}>
          <FiList /> Transactions
        </button>
      </div>

      {/* ─── Revenue Chart Tab ──────────────────── */}
      {activeTab === 'overview' && (
        <div className="fin-card slide-up">
          <div className="fin-card-header">
            <h3><FiBarChart2 /> Revenue Trend</h3>
            <div className="fin-card-actions">
              <select value={trendDays} onChange={(e) => setTrendDays(parseInt(e.target.value))}>
                <option value="7">Last 7 Days</option>
                <option value="14">Last 14 Days</option>
                <option value="30">Last 30 Days</option>
                <option value="60">Last 60 Days</option>
                <option value="90">Last 90 Days</option>
              </select>
            </div>
          </div>
          <div className="fin-chart-legend">
            <span><i className="legend-dot green"></i> Lab Tests</span>
            <span><i className="legend-dot purple"></i> Scans</span>
          </div>
          <div className="fin-chart-wrap">
            <div className="fin-y-axis">
              {[100, 75, 50, 25, 0].map(pct => (
                <span key={pct} className="fin-y-label">
                  {pct > 0 ? fmt(Math.round(maxTrend * pct / 100)) : '₦0'}
                </span>
              ))}
            </div>
            <div className="fin-chart">
              {trendData.map((d, i) => (
                <div key={d.date} className="fin-bar-group"
                  title={`${d.date}\nLab: ${fmt(d.labRevenue)}\nScan: ${fmt(d.scanRevenue)}\nTotal: ${fmt(d.total)}`}
                >
                  <div className="fin-bar-tooltip-box">
                    <strong>{fmt(d.total)}</strong>
                    <span>{d.date}</span>
                  </div>
                  <div className="fin-bar-stack">
                    <div className="fin-bar-segment scan" style={{ height: `${maxTrend > 0 ? (d.scanRevenue / maxTrend) * 100 : 0}%` }}></div>
                    <div className="fin-bar-segment lab"  style={{ height: `${maxTrend > 0 ? (d.labRevenue  / maxTrend) * 100 : 0}%` }}></div>
                  </div>
                  {(i % Math.ceil(trendData.length / 10) === 0 || i === trendData.length - 1) && (
                    <span className="fin-bar-label">{new Date(d.date).getDate()}/{new Date(d.date).getMonth() + 1}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="fin-chart-summary">
            <div className="chart-sum-item">
              <span>Period Revenue</span>
              <strong>{fmt(trendData.reduce((s, d) => s + d.total, 0))}</strong>
            </div>
            <div className="chart-sum-item">
              <span>Avg Daily</span>
              <strong>{fmt(trendData.length ? Math.round(trendData.reduce((s,d)=>s+d.total,0)/trendData.length) : 0)}</strong>
            </div>
            <div className="chart-sum-item">
              <span>Best Day</span>
              <strong>{fmt(Math.max(...trendData.map(d => d.total)))}</strong>
            </div>
            <div className="chart-sum-item">
              <span>Total Services</span>
              <strong>{trendData.reduce((s, d) => s + d.services, 0)}</strong>
            </div>
            <div className="chart-sum-item">
              <span>Lab Share</span>
              <strong style={{ color: '#22c55e' }}>{fmt(trendData.reduce((s,d)=>s+d.labRevenue,0))}</strong>
            </div>
            <div className="chart-sum-item">
              <span>Scan Share</span>
              <strong style={{ color: '#a855f7' }}>{fmt(trendData.reduce((s,d)=>s+d.scanRevenue,0))}</strong>
            </div>
          </div>
        </div>
      )}

      {/* ─── Staff Leaderboard Tab ───────────────── */}
      {activeTab === 'leaderboard' && (
        <div className="fin-card slide-up">
          <div className="fin-card-header">
            <h3><FiAward /> Staff Revenue Leaderboard</h3>
            <div className="fin-card-actions">
              <select value={lbPeriod} onChange={(e) => { setLbPeriod(e.target.value); fetchLeaderboard(e.target.value); }}>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
                <option value="year">This Year</option>
                <option value="all">All Time</option>
              </select>
            </div>
          </div>

          {topLeader && (
            <div className="lb-champion">
              <div className="lb-champion-crown">🏆</div>
              <div className="lb-champion-info">
                <h3>{topLeader.staffName}</h3>
                <span className="lb-role-badge">{fmtC(topLeader.role)}</span>
              </div>
              <div className="lb-champion-stats">
                <div className="lb-cs-item">
                  <span>Revenue Generated</span>
                  <strong style={{ color: '#22c55e', fontSize: '22px' }}>{fmt(topLeader.totalRevenue)}</strong>
                </div>
                <div className="lb-cs-item">
                  <span>Services Done</span>
                  <strong>{topLeader.services}</strong>
                </div>
                <div className="lb-cs-item">
                  <span>Completed</span>
                  <strong style={{ color: '#16a34a' }}>{topLeader.completed}</strong>
                </div>
              </div>
              <div className="lb-champion-pct">
                {lbPeriodTotal > 0 ? Math.round((topLeader.totalRevenue / lbPeriodTotal) * 100) : 0}%
                <small>of period total</small>
              </div>
            </div>
          )}

          <div className="lb-list">
            {leaderboard.map((s, i) => {
              const sharePct = lbPeriodTotal > 0 ? Math.round((s.totalRevenue / lbPeriodTotal) * 100) : 0;
              return (
                <div key={s._id} className={`lb-row ${i === 0 ? 'lb-first' : ''}`}>
                  <div className="lb-rank">
                    <span className="lb-rank-num">{RANK_LABELS[i] || `${i + 1}`}</span>
                  </div>
                  <div className="lb-avatar" style={{ background: `hsl(${i * 47 + 200}, 65%, 55%)` }}>
                    {s.staffName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                  </div>
                  <div className="lb-staff-info">
                    <strong className="lb-name">{s.staffName}</strong>
                    <span className="lb-role">{fmtC(s.role)}</span>
                  </div>
                  <div className="lb-service-breakdown">
                    {s.labRevenue > 0 && (
                      <span className="lb-svc-badge lab"><FiActivity style={{ fontSize: '10px' }} /> Lab {fmt(s.labRevenue)}</span>
                    )}
                    {s.scanRevenue > 0 && (
                      <span className="lb-svc-badge scan"><FiMonitor style={{ fontSize: '10px' }} /> Scan {fmt(s.scanRevenue)}</span>
                    )}
                  </div>
                  <div className="lb-bar-col">
                    <div className="lb-bar">
                      <div className="lb-bar-fill" style={{
                        width: `${sharePct}%`,
                        background: i === 0
                          ? 'linear-gradient(90deg,#f59e0b,#f97316)'
                          : i === 1
                            ? 'linear-gradient(90deg,#9ca3af,#6b7280)'
                            : 'linear-gradient(90deg,#22c55e,#16a34a)'
                      }}></div>
                    </div>
                    <span className="lb-pct-label">{sharePct}%</span>
                  </div>
                  <div className="lb-revenue">
                    <strong>{fmt(s.totalRevenue)}</strong>
                    <small>{s.services} services</small>
                  </div>
                </div>
              );
            })}
            {leaderboard.length === 0 && (
              <div className="fin-empty">
                <FiUsers style={{ fontSize: '32px', color: '#d1d5db' }} />
                <p>No staff data for this period</p>
              </div>
            )}
          </div>

          <div className="fin-chart-summary" style={{ marginTop: '16px' }}>
            <div className="chart-sum-item"><span>Period Total</span><strong>{fmt(lbPeriodTotal)}</strong></div>
            <div className="chart-sum-item"><span>Active Staff</span><strong>{leaderboard.length}</strong></div>
            <div className="chart-sum-item"><span>Top Earner</span><strong>{topLeader?.staffName || '—'}</strong></div>
            <div className="chart-sum-item">
              <span>Top Share</span>
              <strong>{topLeader && lbPeriodTotal > 0 ? `${Math.round((topLeader.totalRevenue/lbPeriodTotal)*100)}%` : '—'}</strong>
            </div>
          </div>
        </div>
      )}

      {/* ─── Service Breakdown Tab ──────────────── */}
      {activeTab === 'breakdown' && (
        <div className="fin-card slide-up">
          <div className="fin-card-header">
            <h3><FiPieChart /> Revenue by Service</h3>
          </div>
          <div className="fin-breakdown-grid">
            <div className="breakdown-section">
              <h4 className="breakdown-title"><FiActivity style={{ color: '#22c55e' }} /> Lab Test Categories</h4>
              {serviceBreakdown?.labByCategory?.map((item) => {
                const maxRev = serviceBreakdown.labByCategory[0]?.revenue || 1;
                const pct    = Math.round((item.revenue / maxRev) * 100);
                return (
                  <div key={item._id} className="breakdown-item">
                    <div className="breakdown-info">
                      <span className="breakdown-name">{fmtC(item._id)}</span>
                      <span className="breakdown-count">{item.count} tests</span>
                    </div>
                    <div className="breakdown-bar-wrap">
                      <div className="breakdown-bar">
                        <div className="breakdown-bar-fill green" style={{ width: `${pct}%` }}>
                          <span className="bbar-pct">{pct}%</span>
                        </div>
                      </div>
                      <span className="breakdown-amount">{fmt(item.revenue)}</span>
                    </div>
                  </div>
                );
              })}
              {!serviceBreakdown?.labByCategory?.length && (
                <p className="fin-empty-small">No lab test data yet</p>
              )}
            </div>
            <div className="breakdown-section">
              <h4 className="breakdown-title"><FiMonitor style={{ color: '#a855f7' }} /> Scan Types</h4>
              {serviceBreakdown?.scanByType?.map((item) => {
                const maxRev = serviceBreakdown.scanByType[0]?.revenue || 1;
                const pct    = Math.round((item.revenue / maxRev) * 100);
                return (
                  <div key={item._id} className="breakdown-item">
                    <div className="breakdown-info">
                      <span className="breakdown-name">{fmtC(item._id)}</span>
                      <span className="breakdown-count">{item.count} scans</span>
                    </div>
                    <div className="breakdown-bar-wrap">
                      <div className="breakdown-bar">
                        <div className="breakdown-bar-fill purple" style={{ width: `${pct}%` }}>
                          <span className="bbar-pct">{pct}%</span>
                        </div>
                      </div>
                      <span className="breakdown-amount">{fmt(item.revenue)}</span>
                    </div>
                  </div>
                );
              })}
              {!serviceBreakdown?.scanByType?.length && (
                <p className="fin-empty-small">No scan data yet</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── Transactions Tab ───────────────────── */}
      {activeTab === 'transactions' && (
        <div className="fin-card slide-up">
          <div className="fin-card-header">
            <h3><FiList /> Recent Transactions</h3>
            <div className="fin-card-actions">
              <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="all">All Payments</option>
                <option value="paid">Paid</option>
                <option value="partial">Partial</option>
                <option value="unpaid">Unpaid</option>
              </select>
            </div>
          </div>
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Patient</th>
                  <th>Type</th>
                  <th>Billed</th>
                  <th>Paid</th>
                  <th>Balance</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t._id + t.serviceType}>
                    <td>
                      <div>
                        <strong style={{ fontSize: '13px' }}>{t.serviceName}</strong>
                        <div style={{ fontSize: '11px', color: '#9ca3af' }}>{t.serviceId}</div>
                      </div>
                    </td>
                    <td>
                      {t.patient ? (
                        <div>
                          <span>{t.patient.firstName} {t.patient.lastName}</span>
                          <div style={{ fontSize: '11px', color: '#9ca3af' }}>{t.patient.patientId}</div>
                        </div>
                      ) : '—'}
                    </td>
                    <td>
                      <span className={`status-badge ${t.serviceType === 'Lab Test' ? 'active' : 'scheduled'}`}>
                        {t.serviceType}
                      </span>
                    </td>
                    <td><strong>{fmt(t.price)}</strong></td>
                    <td className="text-green">{fmt(t.amountPaid)}</td>
                    <td className={t.balance > 0 ? 'text-red' : ''}>
                      {t.balance > 0 ? fmt(t.balance) : '—'}
                    </td>
                    <td>
                      <span className={`status-badge ${t.paymentStatus}`}>{t.paymentStatus}</span>
                    </td>
                    <td style={{ fontSize: '12px', color: '#6b7280' }}>{fmtD(t.createdAt)}</td>
                  </tr>
                ))}
                {transactions.length === 0 && (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', color: '#9ca3af', padding: '40px' }}>
                      No transactions found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default FinancialsPage;
