import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import './App.css'
import { AuthProvider, useAuth } from './context/AuthContext'
import Login from './components/dashboard/Login'
import DashboardLayout from './components/dashboard/DashboardLayout'
import DashboardHome from './components/dashboard/DashboardHome'
import PatientsPage from './components/dashboard/PatientsPage'
import LabTestsPage from './components/dashboard/LabTestsPage'
import ScansPage from './components/dashboard/ScansPage'
import ReportsPage from './components/dashboard/ReportsPage'
import FeedbackPage from './components/dashboard/FeedbackPage'
import StaffPage from './components/dashboard/StaffPage'
import FinancialsPage from './components/dashboard/FinancialsPage'
import DirectorPage from './components/dashboard/DirectorPage'
import SettingsPage from './components/dashboard/SettingsPage'
import IDCardPage from './components/dashboard/IDCardPage'
import PaymentsPage from './components/dashboard/PaymentsPage'
import InvoicesPage from './components/dashboard/InvoicesPage'
import ExpensesPage from './components/dashboard/ExpensesPage'
import InventoryPage from './components/dashboard/InventoryPage'
import AuditLogPage from './components/dashboard/AuditLogPage'
import QCPage from './components/dashboard/QCPage'
import EquipmentPage from './components/dashboard/EquipmentPage'
import OnboardingPage from './components/dashboard/OnboardingPage'

// Returns the first page to show — onboarding for first-timers, login otherwise
const getStartPage = () =>
  localStorage.getItem('bogu_onboarding_seen') ? '/dashboard/login' : '/dashboard/onboarding';

// Protected route — redirects to login if not authenticated
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <div
          className="dash-loading-spinner"
          style={{
            width: '40px',
            height: '40px',
            border: '3px solid #e5e7eb',
            borderTopColor: '#22c55e',
            borderRadius: '50%',
            animation: 'dashSpin 0.7s linear infinite',
          }}
        />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={getStartPage()} replace />;
  }

  return children;
}

// Role-based guard — redirects to dashboard home if role is insufficient
function RoleGuard({ roles, children }) {
  const { user } = useAuth();
  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function AppDashboard() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Login page */}
          <Route path="/dashboard/login" element={<Login />} />

          {/* Onboarding — shown to first-time users only */}
          <Route path="/dashboard/onboarding" element={<OnboardingPage />} />

          {/* Protected dashboard — nested routes share DashboardLayout */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardHome />} />
            <Route path="patients" element={<RoleGuard roles={['admin', 'receptionist', 'pharmacist']}><PatientsPage /></RoleGuard>} />
            <Route path="lab-tests" element={<RoleGuard roles={['admin', 'lab_technician', 'receptionist', 'pharmacist']}><LabTestsPage /></RoleGuard>} />
            <Route path="lab-tests/new" element={<RoleGuard roles={['admin', 'receptionist', 'pharmacist']}><LabTestsPage /></RoleGuard>} />
            <Route path="lab-tests/:id/edit" element={<RoleGuard roles={['admin', 'receptionist', 'pharmacist']}><LabTestsPage /></RoleGuard>} />
            <Route path="lab-tests/:id/results" element={<RoleGuard roles={['admin', 'lab_technician']}><LabTestsPage /></RoleGuard>} />
            <Route path="scans" element={<RoleGuard roles={['admin', 'sonographer', 'receptionist', 'pharmacist']}><ScansPage /></RoleGuard>} />
            <Route path="scans/new" element={<RoleGuard roles={['admin', 'receptionist', 'pharmacist']}><ScansPage /></RoleGuard>} />
            <Route path="scans/:id/edit" element={<RoleGuard roles={['admin', 'receptionist', 'pharmacist']}><ScansPage /></RoleGuard>} />
            <Route path="scans/:id/report" element={<RoleGuard roles={['admin', 'sonographer']}><ScansPage /></RoleGuard>} />
            <Route path="reports" element={<RoleGuard roles={['admin', 'receptionist', 'pharmacist']}><ReportsPage /></RoleGuard>} />
            <Route path="reports/new" element={<RoleGuard roles={['admin', 'receptionist', 'pharmacist']}><ReportsPage /></RoleGuard>} />
            <Route path="reports/:id/edit" element={<RoleGuard roles={['admin', 'receptionist', 'pharmacist']}><ReportsPage /></RoleGuard>} />
            <Route path="feedback" element={<RoleGuard roles={['admin', 'receptionist', 'pharmacist']}><FeedbackPage /></RoleGuard>} />
            <Route path="financials" element={<RoleGuard roles={['admin']}><FinancialsPage /></RoleGuard>} />
            <Route path="payments" element={<RoleGuard roles={['admin', 'receptionist', 'pharmacist']}><PaymentsPage /></RoleGuard>} />
            <Route path="invoices" element={<RoleGuard roles={['admin', 'receptionist', 'pharmacist']}><InvoicesPage /></RoleGuard>} />
            <Route path="expenses" element={<RoleGuard roles={['admin']}><ExpensesPage /></RoleGuard>} />
            <Route path="inventory" element={<RoleGuard roles={['admin', 'lab_technician']}><InventoryPage /></RoleGuard>} />
            <Route path="audit-log" element={<RoleGuard roles={['admin']}><AuditLogPage /></RoleGuard>} />
            <Route path="quality-control" element={<RoleGuard roles={['admin', 'lab_technician']}><QCPage /></RoleGuard>} />
            <Route path="equipment" element={<RoleGuard roles={['admin']}><EquipmentPage /></RoleGuard>} />
            <Route path="director" element={<RoleGuard roles={['admin']}><DirectorPage /></RoleGuard>} />
            <Route path="staff" element={<RoleGuard roles={['admin']}><StaffPage /></RoleGuard>} />
            <Route path="id-cards" element={<IDCardPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          {/* Catch-all — redirect to onboarding (first time) or login */}
          <Route path="*" element={<Navigate to={getStartPage()} replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default AppDashboard
