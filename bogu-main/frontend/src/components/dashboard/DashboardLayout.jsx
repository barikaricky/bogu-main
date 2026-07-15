import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  FiHome, FiUsers, FiActivity, FiMonitor, FiFileText,
  FiMessageSquare, FiLogOut, FiMenu, FiX, FiUser, FiSettings,
  FiDollarSign, FiBriefcase, FiDownload, FiCreditCard, FiShoppingBag,
  FiPackage, FiShield, FiThermometer, FiCpu
} from 'react-icons/fi';
import logoOnly from '../../../image/logo/logo_only.jpg';
import InstallPrompt from './InstallPrompt';
import NotificationBell from './NotificationBell';
import './DashboardLayout.css';

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/dashboard/login');
  };

  const role = user?.role;

  // Role-based navigation items
  // Receptionist & Pharmacist: register patients, order tests/scans, send reports
  // Lab Technician: process lab tests, view results
  // Sonographer: process scans
  // Admin: everything
  const buildNav = () => {
    const nav = [];

    // Dashboard home — everyone
    nav.push({ to: '/dashboard', icon: FiHome, label: 'Home', end: true });

    // Patients — admin, receptionist, pharmacist (they register & manage patients)
    if (['admin', 'receptionist', 'pharmacist'].includes(role)) {
      nav.push({ to: '/dashboard/patients', icon: FiUsers, label: 'Patients' });
    }

    // Lab Tests — admin + lab techs + receptionist + pharmacist
    if (['admin', 'lab_technician', 'receptionist', 'pharmacist'].includes(role)) {
      nav.push({ to: '/dashboard/lab-tests', icon: FiActivity, label: 'Lab Tests' });
    }

    // Scans — admin + sonographers + receptionist + pharmacist
    if (['admin', 'sonographer', 'receptionist', 'pharmacist'].includes(role)) {
      nav.push({ to: '/dashboard/scans', icon: FiMonitor, label: 'Scans' });
    }

    // Reports — admin + receptionist + pharmacist (they send results to patients)
    if (['admin', 'receptionist', 'pharmacist'].includes(role)) {
      nav.push({ to: '/dashboard/reports', icon: FiFileText, label: 'Reports' });
    }

    // Feedback — admin + receptionist + pharmacist
    if (['admin', 'receptionist', 'pharmacist'].includes(role)) {
      nav.push({ to: '/dashboard/feedback', icon: FiMessageSquare, label: 'Feedback' });
    }

    // Financials — admin only
    if (role === 'admin') {
      nav.push({ to: '/dashboard/financials', icon: FiDollarSign, label: 'Financials' });
      nav.push({ to: '/dashboard/director', icon: FiBriefcase, label: 'Director' });
      nav.push({ to: '/dashboard/expenses', icon: FiShoppingBag, label: 'Expenses' });
      nav.push({ to: '/dashboard/audit-log', icon: FiShield, label: 'Audit Log' });
      nav.push({ to: '/dashboard/equipment', icon: FiCpu, label: 'Equipment' });
      nav.push({ to: '/dashboard/staff', icon: FiSettings, label: 'Staff Mgmt' });
    }

    // Inventory — admin, lab_technician
    if (['admin', 'lab_technician'].includes(role)) {
      nav.push({ to: '/dashboard/inventory', icon: FiPackage, label: 'Inventory' });
      nav.push({ to: '/dashboard/quality-control', icon: FiThermometer, label: 'QC' });
    }

    // Payments & Invoices — admin, receptionist, pharmacist
    if (['admin', 'receptionist', 'pharmacist'].includes(role)) {
      nav.push({ to: '/dashboard/payments', icon: FiCreditCard, label: 'Payments' });
      nav.push({ to: '/dashboard/invoices', icon: FiFileText, label: 'Invoices' });
    }

    // ID Card — everyone
    nav.push({ to: '/dashboard/id-cards', icon: FiCreditCard, label: 'My ID Card' });

    // Settings — everyone
    nav.push({ to: '/dashboard/settings', icon: FiUser, label: 'Settings' });

    return nav;
  };

  const navItems = buildNav();

  return (
    <div className="dash-layout">
      {/* Mobile overlay */}
      {sidebarOpen && <div className="dash-overlay" onClick={() => setSidebarOpen(false)}></div>}

      {/* Sidebar */}
      <aside className={`dash-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="dash-sidebar-header">
          <div className="dash-logo">
            <img src={logoOnly} alt="BOGU Diagnostics" className="dash-logo-img" />
            <div>
              <h2>BOGU</h2>
              <span>Diagnostics</span>
            </div>
          </div>
          <button className="dash-close-btn" onClick={() => setSidebarOpen(false)}>
            <FiX />
          </button>
        </div>

        <nav className="dash-nav stagger-children">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `dash-nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setSidebarOpen(false)}
            >
              <item.icon className="dash-nav-icon" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="dash-sidebar-footer">
          <div className="dash-user-info">
            <div className="dash-user-avatar">
              {user?.profileImage ? (
                <img src={`${import.meta.env.VITE_API_URL?.replace('/api','') || ''}/${user.profileImage}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
              ) : (
                <FiUser />
              )}
            </div>
            <div className="dash-user-details">
              <p className="dash-user-name">{user?.firstName} {user?.lastName}</p>
              <p className="dash-user-role">{user?.role?.replace(/_/g, ' ')}</p>
            </div>
          </div>
          <button className="dash-logout-btn" onClick={handleLogout}>
            <FiLogOut />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="dash-main">
        <header className="dash-header">
          <button className="dash-menu-btn" onClick={() => setSidebarOpen(true)}>
            <FiMenu />
          </button>
          <div className="dash-header-right">
            <button
              className="dash-install-btn"
              onClick={() => window.dispatchEvent(new CustomEvent('show-install-prompt'))}
              title="Install as app"
            >
              <FiDownload size={15} />
              <span>Install App</span>
            </button>
            <NotificationBell />
            <span className="dash-welcome">Welcome, {user?.firstName}</span>
            <div className="dash-header-avatar">
              {user?.profileImage ? (
                <img src={`${import.meta.env.VITE_API_URL?.replace('/api','') || ''}/${user.profileImage}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
              ) : (
                <FiUser />
              )}
            </div>
          </div>
        </header>

        <div className="dash-content">
          <Outlet />
        </div>
      </div>

      {/* Mobile Bottom Navigation — role-based */}
      <nav className="dash-bottom-nav">
        <NavLink to="/dashboard" end className="dash-bnav-item">
          <FiHome size={22} />
          <span>Home</span>
        </NavLink>
        {['admin', 'receptionist', 'pharmacist'].includes(role) && (
          <NavLink to="/dashboard/patients" className="dash-bnav-item">
            <FiUsers size={22} />
            <span>Patients</span>
          </NavLink>
        )}
        {['admin', 'lab_technician', 'receptionist', 'pharmacist'].includes(role) && (
          <NavLink to="/dashboard/lab-tests" className="dash-bnav-item">
            <FiActivity size={22} />
            <span>Lab</span>
          </NavLink>
        )}
        {['admin', 'sonographer', 'receptionist', 'pharmacist'].includes(role) && (
          <NavLink to="/dashboard/scans" className="dash-bnav-item">
            <FiMonitor size={22} />
            <span>Scans</span>
          </NavLink>
        )}
        {['admin', 'receptionist', 'pharmacist'].includes(role) && (
          <NavLink to="/dashboard/reports" className="dash-bnav-item">
            <FiFileText size={22} />
            <span>Reports</span>
          </NavLink>
        )}
        <button className="dash-bnav-item dash-bnav-menu" onClick={() => setSidebarOpen(true)}>
          <FiMenu size={22} />
          <span>More</span>
        </button>
      </nav>

      <InstallPrompt />
    </div>
  );
};

export default DashboardLayout;
