import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dashboardAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  FiUsers, FiActivity, FiMonitor, FiFileText,
  FiMessageSquare, FiTrendingUp, FiClock, FiArrowRight
} from 'react-icons/fi';

import labImg    from '../../../image/picture_of_the_lab.jpeg';
import lab2Img   from '../../../image/picture_of_the_lab2.jpeg';
import scan1Img  from '../../../image/picture_of_a_lady_scanning.jpeg';
import scan2Img  from '../../../image/picture_of_a_woman_scanning.jpeg';
import scan3Img  from '../../../image/picture_of_woman_scanning2.jpeg';
import scan4Img  from '../../../image/picturing_of_woman_scanning3.jpeg';
import manImg    from '../../../image/picture_of_la_man_scanning.jpeg';

const DashboardHome = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, recentRes] = await Promise.all([
          dashboardAPI.getStats(),
          dashboardAPI.getRecent()
        ]);
        setStats(statsRes.data.data);
        setRecent(recentRes.data.data);
      } catch (err) {
        console.error('Dashboard fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return <div className="dash-loading"><div className="dash-loading-spinner"></div></div>;
  }

  const role = user?.role;

  return (
    <div className="fade-in">
      <h1 className="dash-page-title">Dashboard</h1>
      <p className="dash-page-subtitle">Welcome back, {user?.firstName}. Here's your overview.</p>

      {/* ── Image Gallery Hero ── */}
      <div style={{ marginBottom: '28px' }}>
        {/* Top row — 2 large cards */}
        <div className="dash-home-hero-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '14px', marginBottom: '14px' }}>
          {[
            { src: labImg,   label: '🔬 Laboratory', sub: 'Full-spectrum diagnostics with precision results', accent: '#22c55e' },
            { src: scan1Img, label: '📡 Ultrasound & Imaging', sub: 'Advanced diagnostic scanning services', accent: '#3b82f6' },
          ].map((card, i) => (
            <div key={i} style={{
              position: 'relative', borderRadius: '16px', overflow: 'hidden',
              height: '180px', background: 'linear-gradient(135deg, #0a1628 0%, #132742 100%)',
              boxShadow: '0 4px 20px rgba(0,0,0,0.15)', transition: 'transform 0.2s',
              cursor: 'default'
            }}
            >
              <img src={card.src} alt={card.label} style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.45 }} />
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(10,22,40,0.85) 0%, transparent 60%)' }} />
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '16px' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: card.accent, borderRadius: '6px', padding: '3px 10px', width: 'fit-content', marginBottom: '8px' }}>
                  <span style={{ color: '#fff', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Active</span>
                </div>
                <h3 style={{ color: '#fff', fontSize: '17px', fontWeight: 700, margin: 0, textShadow: '0 1px 4px rgba(0,0,0,0.4)' }}>{card.label}</h3>
                <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: '12px', margin: '4px 0 0' }}>{card.sub}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom row — scrollable thumbnails on mobile */}
        <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', margin: '0 -2px', padding: '0 2px 4px' }}>
          <div style={{ display: 'flex', gap: '10px', minWidth: 'max-content' }}>
          {[
            { src: lab2Img,  label: 'Lab Equipment' },
            { src: scan2Img, label: 'Patient Care' },
            { src: scan3Img, label: 'Ultrasound' },
            { src: scan4Img, label: 'Scanning Suite' },
            { src: manImg,   label: 'Diagnostics' },
          ].map((img, i) => (
            <div key={i} style={{
              position: 'relative', borderRadius: '12px', overflow: 'hidden',
              height: '100px', width: '160px', flexShrink: 0, background: '#0a1628',
              boxShadow: '0 2px 10px rgba(0,0,0,0.12)',
              cursor: 'default'
            }}
            >
              <img src={img.src} alt={img.label} style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.65 }} />
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(10,22,40,0.8) 0%, transparent 55%)' }} />
              <span style={{ position: 'absolute', bottom: '8px', left: '10px', color: '#fff', fontSize: '11px', fontWeight: 600, textShadow: '0 1px 3px rgba(0,0,0,0.6)' }}>{img.label}</span>
            </div>
          ))}
          </div>
        </div>
      </div>

      {/* Stats Grid — show only relevant stats per role */}
      <div className="stats-grid stagger-children">
        {['admin', 'receptionist', 'pharmacist'].includes(role) && (
          <div className="stat-card">
            <div className="stat-icon blue"><FiUsers /></div>
            <div className="stat-info">
              <h3>{stats?.patients?.total || 0}</h3>
              <p>Total Patients</p>
              <span className="stat-sub">+{stats?.patients?.today || 0} today</span>
            </div>
          </div>
        )}

        {['admin', 'lab_technician', 'receptionist', 'pharmacist'].includes(role) && (
          <div className="stat-card">
            <div className="stat-icon green"><FiActivity /></div>
            <div className="stat-info">
              <h3>{stats?.labTests?.total || 0}</h3>
              <p>Lab Tests</p>
              <span className="stat-sub">{stats?.labTests?.pending || 0} pending</span>
            </div>
          </div>
        )}

        {['admin', 'sonographer', 'receptionist', 'pharmacist'].includes(role) && (
          <div className="stat-card">
            <div className="stat-icon purple"><FiMonitor /></div>
            <div className="stat-info">
              <h3>{stats?.scans?.total || 0}</h3>
              <p>Scans</p>
              <span className="stat-sub">{stats?.scans?.scheduled || 0} scheduled</span>
            </div>
          </div>
        )}

        {['admin', 'receptionist', 'pharmacist'].includes(role) && (
          <div className="stat-card">
            <div className="stat-icon orange"><FiFileText /></div>
            <div className="stat-info">
              <h3>{stats?.reports?.total || 0}</h3>
              <p>Reports</p>
              <span className="stat-sub">{stats?.reports?.pending || 0} pending</span>
            </div>
          </div>
        )}

        {['admin', 'receptionist', 'pharmacist'].includes(role) && (
          <div className="stat-card">
            <div className="stat-icon teal"><FiMessageSquare /></div>
            <div className="stat-info">
              <h3>{stats?.feedback?.total || 0}</h3>
              <p>Feedback</p>
              <span className="stat-sub">{stats?.feedback?.new || 0} new</span>
            </div>
          </div>
        )}

        {role === 'admin' && (
          <div className="stat-card" style={{ gridColumn: 'span 1' }}>
            <div className="stat-icon green"><FiTrendingUp /></div>
            <div className="stat-info">
              <h3>₦{(stats?.revenue?.total || 0).toLocaleString()}</h3>
              <p>Total Revenue</p>
              <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                <span className="stat-sub" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                  <span style={{ color: '#6b7280', fontSize: '11px' }}>📅 This Month</span>
                  <span style={{ color: '#16a34a', fontWeight: 600, fontSize: '12px' }}>₦{(stats?.revenue?.month || 0).toLocaleString()}</span>
                </span>
                <span className="stat-sub" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                  <span style={{ color: '#6b7280', fontSize: '11px' }}>📆 This Year</span>
                  <span style={{ color: '#2563eb', fontWeight: 600, fontSize: '12px' }}>₦{(stats?.revenue?.year || 0).toLocaleString()}</span>
                </span>
                <span className="stat-sub" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                  <span style={{ color: '#6b7280', fontSize: '11px' }}>📈 vs Last Mo.</span>
                  <span style={{ color: stats?.revenue?.growth >= 0 ? '#16a34a' : '#dc2626', fontWeight: 600, fontSize: '12px' }}>
                    {stats?.revenue?.growth > 0 ? '+' : ''}{stats?.revenue?.growth || 0}%
                  </span>
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Recent Activity — role-filtered */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '16px' }}>
        {/* Recent Patients — admin, receptionist, pharmacist */}
        {['admin', 'receptionist', 'pharmacist'].includes(role) && (
        <div className="dash-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#111827' }}>Recent Patients</h3>
            <Link to="/dashboard/patients" style={{ color: '#22c55e', textDecoration: 'none', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              View All <FiArrowRight />
            </Link>
          </div>
          {recent?.recentPatients?.length > 0 ? (
            <div>
              {recent.recentPatients.map((p) => (
                <div key={p._id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #f3f4f6' }}>
                  <div>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: 500, color: '#111827' }}>{p.firstName} {p.lastName}</p>
                    <p style={{ margin: 0, fontSize: '12px', color: '#9ca3af' }}>{p.patientId}</p>
                  </div>
                  <span style={{ fontSize: '12px', color: '#9ca3af' }}>
                    <FiClock style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                    {new Date(p.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: '#9ca3af', fontSize: '14px', textAlign: 'center', padding: '20px 0' }}>No recent patients</p>
          )}
        </div>
        )}

        {/* Recent Lab Tests — admin, lab_technician, receptionist, pharmacist */}
        {['admin', 'lab_technician', 'receptionist', 'pharmacist'].includes(role) && (
        <div className="dash-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#111827' }}>Recent Lab Tests</h3>
            <Link to="/dashboard/lab-tests" style={{ color: '#22c55e', textDecoration: 'none', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              View All <FiArrowRight />
            </Link>
          </div>
          {recent?.recentTests?.length > 0 ? (
            <div>
              {recent.recentTests.map((t) => (
                <div key={t._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #f3f4f6' }}>
                  <div>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: 500, color: '#111827' }}>{t.testName}</p>
                    <p style={{ margin: 0, fontSize: '12px', color: '#9ca3af' }}>{t.patient?.firstName} {t.patient?.lastName}</p>
                  </div>
                  <span className={`status-badge ${t.status}`}>{t.status?.replace('_', ' ')}</span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: '#9ca3af', fontSize: '14px', textAlign: 'center', padding: '20px 0' }}>No recent tests</p>
          )}
        </div>
        )}

        {/* Recent Scans — admin, sonographer, receptionist, pharmacist */}
        {['admin', 'sonographer', 'receptionist', 'pharmacist'].includes(role) && (
        <div className="dash-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#111827' }}>Recent Scans</h3>
            <Link to="/dashboard/scans" style={{ color: '#22c55e', textDecoration: 'none', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              View All <FiArrowRight />
            </Link>
          </div>
          {recent?.recentScans?.length > 0 ? (
            <div>
              {recent.recentScans.map((s) => (
                <div key={s._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #f3f4f6' }}>
                  <div>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: 500, color: '#111827' }}>{s.scanName}</p>
                    <p style={{ margin: 0, fontSize: '12px', color: '#9ca3af' }}>{s.patient?.firstName} {s.patient?.lastName}</p>
                  </div>
                  <span className={`status-badge ${s.status}`}>{s.status?.replace('_', ' ')}</span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: '#9ca3af', fontSize: '14px', textAlign: 'center', padding: '20px 0' }}>No recent scans</p>
          )}
        </div>
        )}

        {/* Recent Feedback — admin, receptionist, pharmacist */}
        {['admin', 'receptionist', 'pharmacist'].includes(role) && (
        <div className="dash-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#111827' }}>Recent Feedback</h3>
            <Link to="/dashboard/feedback" style={{ color: '#22c55e', textDecoration: 'none', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              View All <FiArrowRight />
            </Link>
          </div>
          {recent?.recentFeedback?.length > 0 ? (
            <div>
              {recent.recentFeedback.map((f) => (
                <div key={f._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #f3f4f6' }}>
                  <div>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: 500, color: '#111827' }}>{f.subject || 'General Feedback'}</p>
                    <p style={{ margin: 0, fontSize: '12px', color: '#9ca3af' }}>{f.patientName}</p>
                  </div>
                  <span className={`status-badge ${f.status}`}>{f.status}</span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: '#9ca3af', fontSize: '14px', textAlign: 'center', padding: '20px 0' }}>No recent feedback</p>
          )}
        </div>
        )}
      </div>
    </div>
  );
};

export default DashboardHome;
