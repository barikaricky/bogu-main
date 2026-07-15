import { useState, useEffect } from 'react';
import { financialAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  FiTrendingUp, FiTrendingDown, FiDollarSign, FiUsers, FiActivity,
  FiMonitor, FiBarChart2, FiPieChart, FiCalendar, FiTarget,
  FiAward, FiCheckCircle, FiAlertCircle, FiArrowUp,
  FiArrowDown, FiBriefcase, FiShield, FiHeart, FiStar,
  FiRefreshCw, FiList
} from 'react-icons/fi';
import './DirectorPage.css';

const DirectorPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [trendData, setTrendData] = useState([]);
  const [serviceData, setServiceData] = useState(null);
  const [staffData, setStaffData] = useState(null);
  const [overview, setOverview] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [lbPeriodTotal, setLbPeriodTotal] = useState(0);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [summaryRes, trendRes, serviceRes, staffRes, overviewRes, lbRes] = await Promise.all([
        financialAPI.getDirectorSummary(),
        financialAPI.getRevenueTrend(30),
        financialAPI.getByService(),
        financialAPI.getStaffPerformance(),
        financialAPI.getOverview(),
        financialAPI.getStaffLeaderboard('month'),
      ]);
      setData(summaryRes.data.data);
      setTrendData(trendRes.data.data);
      setServiceData(serviceRes.data.data);
      setStaffData(staffRes.data.data);
      setOverview(overviewRes.data.data);
      setLeaderboard(lbRes.data.data.leaderboard || []);
      setLbPeriodTotal(lbRes.data.data.periodTotal || 0);
    } catch (err) {
      console.error('Director summary error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  if (loading) {
    return <div className="dash-loading"><div className="dash-loading-spinner"></div></div>;
  }

  const maxTrend = Math.max(...trendData.map(d => d.total), 1);
  const formatCurrency = (val) => `₦${(val || 0).toLocaleString()}`;
  const formatCategory = (str) => str?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || '';

  const isGrowing = data?.revenue?.growth >= 0;

  return (
    <div className="director-page fade-in">
      <div className="director-header">
        <div>
          <h1 className="dash-page-title">
            <FiBriefcase className="title-icon" /> Director's Dashboard
          </h1>
          <p className="dash-page-subtitle">
            Complete business intelligence — {new Date().toLocaleDateString('en-NG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div className={`health-indicator ${isGrowing ? 'growing' : 'declining'}`}>
            {isGrowing ? <FiTrendingUp /> : <FiTrendingDown />}
            <span>Business is {isGrowing ? 'Growing' : 'Needs Attention'}</span>
            <strong>{data?.revenue?.growth > 0 ? '+' : ''}{data?.revenue?.growth}%</strong>
          </div>
          <button className="dash-btn dash-btn-secondary" onClick={fetchAll}>
            <FiRefreshCw /> Refresh
          </button>
        </div>
      </div>

      {/* Outstanding Alert */}
      {(overview?.outstanding || 0) > 0 && (
        <div className="director-alert slide-up">
          <FiAlertCircle className="alert-icon" />
          <div className="alert-message">
            <strong>Outstanding Payments:</strong> {formatCurrency(overview?.outstanding)} owed across{' '}
            {(overview?.unpaidCount || 0) + (overview?.partialCount || 0)} invoices.
          </div>
          <span className="alert-rate">Collection Rate: <strong>{overview?.collectionRate}%</strong></span>
        </div>
      )}

      {/* Key Metrics Row */}
      <div className="director-kpi-grid">
        <div className="kpi-card kpi-revenue slide-up" style={{ animationDelay: '0.05s' }}>
          <div className="kpi-icon-wrap green"><FiDollarSign /></div>
          <div className="kpi-content">
            <span className="kpi-label">Today's Revenue</span>
            <h2 className="kpi-value">{formatCurrency(overview?.todayRevenue)}</h2>
            <div className="kpi-comparison">
              <span className="neutral">{overview?.todayServices || 0} services today</span>
            </div>
          </div>
        </div>

        <div className="kpi-card slide-up" style={{ animationDelay: '0.1s' }}>
          <div className="kpi-icon-wrap orange"><FiBarChart2 /></div>
          <div className="kpi-content">
            <span className="kpi-label">This Week</span>
            <h2 className="kpi-value">{formatCurrency(overview?.weekRevenue)}</h2>
            <div className="kpi-comparison">
              <span className="neutral">Avg/day: {formatCurrency(Math.round((overview?.weekRevenue || 0) / 7))}</span>
            </div>
          </div>
        </div>

        <div className="kpi-card kpi-revenue slide-up" style={{ animationDelay: '0.15s' }}>
          <div className="kpi-icon-wrap purple"><FiTrendingUp /></div>
          <div className="kpi-content">
            <span className="kpi-label">Monthly Revenue</span>
            <h2 className="kpi-value">{formatCurrency(data?.revenue?.monthPaid)}</h2>
            <div className="kpi-comparison">
              {isGrowing ? <FiArrowUp className="up" /> : <FiArrowDown className="down" />}
              <span className={isGrowing ? 'up' : 'down'}>
                {Math.abs(data?.revenue?.growth)}% vs last month
              </span>
            </div>
          </div>
        </div>

        <div className="kpi-card kpi-yearly slide-up" style={{ animationDelay: '0.2s' }}>
          <div className="kpi-icon-wrap blue"><FiCalendar /></div>
          <div className="kpi-content">
            <span className="kpi-label">Yearly Revenue</span>
            <h2 className="kpi-value">{formatCurrency(data?.revenue?.yearlyPaid)}</h2>
            <div className="kpi-comparison">
              <span className="neutral">Billed: {formatCurrency(data?.revenue?.yearlyBilled)}</span>
            </div>
          </div>
        </div>

        <div className="kpi-card slide-up" style={{ animationDelay: '0.25s' }}>
          <div className="kpi-icon-wrap purple"><FiUsers /></div>
          <div className="kpi-content">
            <span className="kpi-label">Total Patients</span>
            <h2 className="kpi-value">{data?.patients?.total || 0}</h2>
            <div className="kpi-comparison">
              <FiArrowUp className="up" />
              <span className="up">+{data?.patients?.thisMonth || 0} this month</span>
            </div>
          </div>
        </div>

        <div className="kpi-card slide-up" style={{ animationDelay: '0.3s' }}>
          <div className="kpi-icon-wrap orange"><FiTarget /></div>
          <div className="kpi-content">
            <span className="kpi-label">Completion Rate</span>
            <h2 className="kpi-value">{data?.completionRate || 0}%</h2>
            <div className="kpi-comparison">
              <FiCheckCircle className="up" />
              <span className="neutral">Tests &amp; Scans</span>
            </div>
          </div>
        </div>

        <div className="kpi-card slide-up" style={{ animationDelay: '0.35s' }}>
          <div className="kpi-icon-wrap red"><FiAlertCircle /></div>
          <div className="kpi-content">
            <span className="kpi-label">Outstanding</span>
            <h2 className="kpi-value" style={{ color: '#ef4444' }}>{formatCurrency(overview?.outstanding)}</h2>
            <div className="kpi-comparison">
              <span className="neutral">{(overview?.unpaidCount || 0) + (overview?.partialCount || 0)} unpaid</span>
            </div>
          </div>
        </div>

        <div className="kpi-card slide-up" style={{ animationDelay: '0.4s' }}>
          <div className="kpi-icon-wrap teal"><FiCheckCircle /></div>
          <div className="kpi-content">
            <span className="kpi-label">Collection Rate</span>
            <h2 className="kpi-value">{overview?.collectionRate || 0}%</h2>
            <div className="kpi-comparison">
              <div className="mini-progress"><div className="mini-progress-fill" style={{ width: `${overview?.collectionRate || 0}%` }}></div></div>
            </div>
          </div>
        </div>
      </div>

      {/* Today's Snapshot */}
      <div className="director-section slide-up" style={{ animationDelay: '0.45s' }}>
        <h3 className="section-title"><FiCalendar /> Today's Activity</h3>
        <div className="today-grid">
          <div className="today-item">
            <div className="today-icon blue"><FiUsers /></div>
            <div><h4>{data?.patients?.today || 0}</h4><p>New Patients</p></div>
          </div>
          <div className="today-item">
            <div className="today-icon green"><FiActivity /></div>
            <div><h4>{data?.labTests?.today || 0}</h4><p>Lab Tests</p></div>
          </div>
          <div className="today-item">
            <div className="today-icon purple"><FiMonitor /></div>
            <div><h4>{data?.scans?.today || 0}</h4><p>Scans</p></div>
          </div>
          <div className="today-item">
            <div className="today-icon orange"><FiDollarSign /></div>
            <div><h4>{formatCurrency(overview?.todayRevenue)}</h4><p>Revenue Today</p></div>
          </div>
        </div>
      </div>

      {/* Two-column layout */}
      <div className="director-grid">
        {/* Service Overview */}
        <div className="director-card slide-up" style={{ animationDelay: '0.5s' }}>
          <h3 className="section-title"><FiActivity /> Lab Tests Overview</h3>
          <div className="service-stats">
            <div className="service-stat"><span className="ss-label">Total Tests</span><span className="ss-value">{data?.labTests?.total || 0}</span></div>
            <div className="service-stat"><span className="ss-label">Completed</span><span className="ss-value text-green">{data?.labTests?.completed || 0}</span></div>
            <div className="service-stat"><span className="ss-label">Pending</span><span className="ss-value text-yellow">{data?.labTests?.pending || 0}</span></div>
            <div className="service-stat"><span className="ss-label">Cancelled</span><span className="ss-value text-red">{data?.labTests?.cancelled || 0}</span></div>
          </div>
          <div className="progress-section">
            <div className="progress-label">
              <span>Completion</span>
              <span>{data?.labTests?.total ? ((data.labTests.completed / data.labTests.total) * 100).toFixed(0) : 0}%</span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill green" style={{ width: `${data?.labTests?.total ? (data.labTests.completed / data.labTests.total) * 100 : 0}%` }}></div>
            </div>
          </div>
        </div>

        <div className="director-card slide-up" style={{ animationDelay: '0.55s' }}>
          <h3 className="section-title"><FiMonitor /> Scans Overview</h3>
          <div className="service-stats">
            <div className="service-stat"><span className="ss-label">Total Scans</span><span className="ss-value">{data?.scans?.total || 0}</span></div>
            <div className="service-stat"><span className="ss-label">Completed</span><span className="ss-value text-green">{data?.scans?.completed || 0}</span></div>
            <div className="service-stat"><span className="ss-label">Scheduled</span><span className="ss-value text-blue">{data?.scans?.scheduled || 0}</span></div>
            <div className="service-stat"><span className="ss-label">Cancelled</span><span className="ss-value text-red">{data?.scans?.cancelled || 0}</span></div>
          </div>
          <div className="progress-section">
            <div className="progress-label">
              <span>Completion</span>
              <span>{data?.scans?.total ? ((data.scans.completed / data.scans.total) * 100).toFixed(0) : 0}%</span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill purple" style={{ width: `${data?.scans?.total ? (data.scans.completed / data.scans.total) * 100 : 0}%` }}></div>
            </div>
          </div>
        </div>
      </div>

      {/* Revenue Trend Chart with Y-axis */}
      <div className="director-card slide-up" style={{ animationDelay: '0.6s' }}>
        <h3 className="section-title"><FiBarChart2 /> Revenue Trend (Last 30 Days)</h3>
        <div className="director-chart-wrap">
          <div className="director-y-axis">
            {[100, 75, 50, 25, 0].map(pct => (
              <span key={pct} className="director-y-label">
                {pct > 0 ? formatCurrency(Math.round(maxTrend * pct / 100)) : '₦0'}
              </span>
            ))}
          </div>
          <div className="chart-container">
            <div className="bar-chart">
              {trendData.map((d, i) => (
                <div key={d.date} className="bar-group" title={`${d.date}: ${formatCurrency(d.total)}`}>
                  <div className="bar-wrapper">
                    <div className="bar" style={{ height: `${maxTrend > 0 ? (d.total / maxTrend) * 100 : 0}%` }}>
                      {d.total > 0 && <span className="bar-tooltip">{formatCurrency(d.total)}</span>}
                    </div>
                  </div>
                  {i % 5 === 0 && (
                    <span className="bar-label">{new Date(d.date).getDate()}/{new Date(d.date).getMonth() + 1}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="fin-chart-summary" style={{ borderTop: '1px solid #f3f4f6', marginTop: '0', paddingTop: '16px' }}>
          <div className="chart-sum-item"><span>Period Revenue</span><strong>{formatCurrency(trendData.reduce((s,d)=>s+d.total,0))}</strong></div>
          <div className="chart-sum-item"><span>Avg Daily</span><strong>{formatCurrency(trendData.length ? Math.round(trendData.reduce((s,d)=>s+d.total,0)/trendData.length) : 0)}</strong></div>
          <div className="chart-sum-item"><span>Best Day</span><strong>{formatCurrency(Math.max(...trendData.map(d=>d.total), 0))}</strong></div>
          <div className="chart-sum-item"><span>Total Services</span><strong>{trendData.reduce((s,d)=>s+(d.services||0),0)}</strong></div>
        </div>
      </div>

      {/* Revenue Split + Top Services */}
      <div className="director-grid">
        <div className="director-card slide-up" style={{ animationDelay: '0.65s' }}>
          <h3 className="section-title"><FiPieChart /> Revenue Split (This Month)</h3>
          <div className="revenue-split">
            <div className="split-item">
              <div className="split-color green"></div>
              <div className="split-info"><span>Lab Tests</span><strong>{formatCurrency(data?.revenue?.labShare)}</strong></div>
              <span className="split-pct">{data?.revenue?.monthPaid > 0 ? ((data.revenue.labShare / data.revenue.monthPaid) * 100).toFixed(0) : 0}%</span>
            </div>
            <div className="split-item">
              <div className="split-color purple"></div>
              <div className="split-info"><span>Scans</span><strong>{formatCurrency(data?.revenue?.scanShare)}</strong></div>
              <span className="split-pct">{data?.revenue?.monthPaid > 0 ? ((data.revenue.scanShare / data.revenue.monthPaid) * 100).toFixed(0) : 0}%</span>
            </div>
          </div>
          <div className="split-bar">
            <div className="split-bar-fill green" style={{ width: `${data?.revenue?.monthPaid > 0 ? (data.revenue.labShare / data.revenue.monthPaid) * 100 : 50}%` }}></div>
            <div className="split-bar-fill purple" style={{ flex: 1 }}></div>
          </div>
          <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #f3f4f6' }}>
            <div style={{ fontSize: '11px', color: '#6b7280', fontWeight: 600, marginBottom: '8px' }}>FULL YEAR</div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div><span style={{ fontSize: '12px', color: '#6b7280' }}>Yearly Paid</span> <strong style={{ color: '#22c55e', display: 'block', fontSize: '16px' }}>{formatCurrency(data?.revenue?.yearlyPaid)}</strong></div>
              <div><span style={{ fontSize: '12px', color: '#6b7280' }}>Yearly Billed</span> <strong style={{ display: 'block', fontSize: '16px' }}>{formatCurrency(data?.revenue?.yearlyBilled)}</strong></div>
            </div>
          </div>
        </div>

        <div className="director-card slide-up" style={{ animationDelay: '0.7s' }}>
          <h3 className="section-title"><FiAward /> Top Services</h3>
          <div className="top-services">
            {data?.topTests?.slice(0, 5).map((t, i) => (
              <div key={t._id} className="top-service-item">
                <span className="rank">#{i + 1}</span>
                <div className="top-service-info">
                  <span className="top-service-name">{formatCategory(t._id)}</span>
                  <span className="top-service-count">{t.count} tests — {formatCurrency(t.revenue)}</span>
                </div>
              </div>
            ))}
            {data?.topScans?.slice(0, 3).map((t, i) => (
              <div key={t._id} className="top-service-item scan">
                <span className="rank">#{i + 1}</span>
                <div className="top-service-info">
                  <span className="top-service-name">{formatCategory(t._id)} <small>(Scan)</small></span>
                  <span className="top-service-count">{t.count} scans — {formatCurrency(t.revenue)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Staff Leaderboard (Monthly) */}
      <div className="director-card slide-up" style={{ animationDelay: '0.75s' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px 0' }}>
          <h3 className="section-title" style={{ margin: 0 }}><FiAward /> Top Earners This Month</h3>
          <span style={{ fontSize: '12px', color: '#6b7280' }}>Total: {formatCurrency(lbPeriodTotal)}</span>
        </div>
        {leaderboard[0] && (
          <div style={{ margin: '16px 24px', background: 'linear-gradient(135deg,#fffbeb,#fef3c7)', borderRadius: '12px', padding: '16px', display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap', border: '1px solid #f59e0b30' }}>
            <span style={{ fontSize: '36px' }}>🏆</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: '16px', color: '#111827' }}>{leaderboard[0].staffName}</div>
              <div style={{ fontSize: '12px', color: '#92400e', marginTop: '2px' }}>{formatCategory(leaderboard[0].role)}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#22c55e' }}>{formatCurrency(leaderboard[0].totalRevenue)}</div>
              <div style={{ fontSize: '12px', color: '#6b7280' }}>{leaderboard[0].services} services</div>
            </div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: '#f59e0b' }}>
              {lbPeriodTotal > 0 ? Math.round((leaderboard[0].totalRevenue / lbPeriodTotal) * 100) : 0}%
            </div>
          </div>
        )}
        <div style={{ padding: '0 24px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {leaderboard.map((s, i) => {
            const pct = lbPeriodTotal > 0 ? Math.round((s.totalRevenue / lbPeriodTotal) * 100) : 0;
            return (
              <div key={s._id} style={{ display: 'flex', gap: '12px', alignItems: 'center', padding: '10px 14px', background: i === 0 ? '#fffbeb' : '#f9fafb', borderRadius: '10px', border: `1px solid ${i === 0 ? '#f59e0b30' : '#f3f4f6'}` }}>
                <span style={{ fontSize: '16px', width: '28px', textAlign: 'center' }}>{['🥇','🥈','🥉'][i] || `${i+1}`}</span>
                <div style={{ width: '34px', height: '34px', borderRadius: '50%', background: `hsl(${i*47+200},65%,55%)`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '12px', fontWeight: 700, flexShrink: 0 }}>
                  {s.staffName.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase()}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '13px', color: '#111827' }}>{s.staffName}</div>
                  <div style={{ fontSize: '11px', color: '#6b7280' }}>{formatCategory(s.role)} · {s.services} services</div>
                </div>
                <div style={{ minWidth: '100px' }}>
                  <div style={{ height: '6px', background: '#f3f4f6', borderRadius: '6px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: i===0?'linear-gradient(90deg,#f59e0b,#f97316)':i===1?'#9ca3af':'linear-gradient(90deg,#22c55e,#16a34a)', borderRadius: '6px', transition: 'width 1s ease' }}></div>
                  </div>
                  <div style={{ fontSize: '10px', color: '#9ca3af', marginTop: '2px' }}>{pct}% of total</div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '13px', color: '#111827' }}>{formatCurrency(s.totalRevenue)}</div>
                </div>
              </div>
            );
          })}
          {leaderboard.length === 0 && (
            <p style={{ color: '#9ca3af', textAlign: 'center', padding: '24px' }}>No staff earnings data this month</p>
          )}
        </div>
      </div>

      {/* Staff Performance */}
      <div className="director-card slide-up" style={{ animationDelay: '0.8s' }}>
        <h3 className="section-title"><FiShield /> Staff Performance Details</h3>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Staff Member</th>
                <th>Role</th>
                <th>Type</th>
                <th>Services</th>
                <th>Completed</th>
                <th>Revenue Generated</th>
              </tr>
            </thead>
            <tbody>
              {staffData?.labStaff?.map((s) => (
                <tr key={s._id}>
                  <td><strong>{s.staffName}</strong></td>
                  <td><span className="status-badge active">{formatCategory(s.role)}</span></td>
                  <td><span className="status-badge" style={{ background: '#f0fdf4', color: '#166534' }}>Lab</span></td>
                  <td>{s.testsOrdered} tests</td>
                  <td><span className="text-green">{s.completed}</span></td>
                  <td className="text-green"><strong>{formatCurrency(s.revenue)}</strong></td>
                </tr>
              ))}
              {staffData?.scanStaff?.map((s) => (
                <tr key={s._id}>
                  <td><strong>{s.staffName}</strong></td>
                  <td><span className="status-badge scheduled">{formatCategory(s.role)}</span></td>
                  <td><span className="status-badge" style={{ background: '#faf5ff', color: '#6d28d9' }}>Scan</span></td>
                  <td>{s.scansPerformed} scans</td>
                  <td><span className="text-green">{s.completed}</span></td>
                  <td className="text-green"><strong>{formatCurrency(s.revenue)}</strong></td>
                </tr>
              ))}
              {(!staffData?.labStaff?.length && !staffData?.scanStaff?.length) && (
                <tr><td colSpan="6" style={{ textAlign: 'center', color: '#9ca3af', padding: '24px' }}>No staff performance data yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Workforce summary */}
      <div className="director-card slide-up" style={{ animationDelay: '0.85s' }}>
        <h3 className="section-title"><FiHeart /> Workforce &amp; Pricing Summary</h3>
        <div className="workforce-grid">
          <div className="workforce-item">
            <FiUsers className="wf-icon" />
            <div><h4>{data?.staff?.active || 0}</h4><p>Active Staff</p></div>
          </div>
          <div className="workforce-item">
            <FiUsers className="wf-icon" style={{ color: '#9ca3af' }} />
            <div><h4>{data?.staff?.total || 0}</h4><p>Total Staff</p></div>
          </div>
          <div className="workforce-item">
            <FiStar className="wf-icon gold" />
            <div><h4>{formatCurrency(data?.avgLabPrice)}</h4><p>Avg Lab Test Price</p></div>
          </div>
          <div className="workforce-item">
            <FiStar className="wf-icon purple-text" />
            <div><h4>{formatCurrency(data?.avgScanPrice)}</h4><p>Avg Scan Price</p></div>
          </div>
          <div className="workforce-item">
            <FiTarget className="wf-icon green-text" />
            <div><h4>{data?.completionRate}%</h4><p>Overall Completion</p></div>
          </div>
          <div className="workforce-item">
            <FiCalendar className="wf-icon" style={{ color: '#3b82f6' }} />
            <div><h4>+{data?.patients?.thisMonth || 0}</h4><p>New Patients (Mo.)</p></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DirectorPage;
