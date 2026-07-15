import { useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import './App.css'
import PageLoader from './components/PageLoader'
import Navbar from './components/Navbar'
import HeroCarousel from './components/HeroCarousel'
import TrustStrip from './components/TrustStrip'
import AboutSnapshot from './components/AboutSnapshot'
import ServiceCards from './components/ServiceCards'
import LabServices from './components/LabServices'
import UltrasoundServices from './components/UltrasoundServices'
import Services from './components/Services'
import Footer from './components/Footer'
import ExploreServices from './components/ExploreServices'
import BookingModal from './components/BookingModal'
import SEO from './components/SEO'
import { homePageSchema, servicesPageSchema } from './components/seoSchemas'

// Public report page (QR code access)
import PublicReport from './components/PublicReport'

// Dashboard imports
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

function HomePage({ setIsBookingOpen }) {
  return (
    <main className="main-content">
      <SEO
        title="Laboratory Tests & Ultrasound Services in Port Harcourt"
        description="BOGU Diagnostics Medical Diagnostic Center offers professional laboratory tests, ultrasound scans, obstetric imaging, and pharmaceutical services in Port Harcourt, Rivers State. Book your diagnostic appointment today."
        path="/"
        schema={homePageSchema}
      />
      <HeroCarousel setIsBookingOpen={setIsBookingOpen} />
      <TrustStrip />
      <AboutSnapshot />
      <ServiceCards setIsBookingOpen={setIsBookingOpen} />
      <LabServices setIsBookingOpen={setIsBookingOpen} />
      <UltrasoundServices setIsBookingOpen={setIsBookingOpen} />
      <Services />
    </main>
  );
}

// Protected route wrapper
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
      <div className="dash-loading-spinner" style={{ width: '40px', height: '40px', border: '3px solid #e5e7eb', borderTopColor: '#22c55e', borderRadius: '50%', animation: 'dashSpin 0.7s linear infinite' }}></div>
    </div>;
  }
  
  if (!user) {
    return <Navigate to="/dashboard/login" replace />;
  }
  
  return children;
}

// Role-based route guard — redirects to dashboard home if user lacks permission
function RoleGuard({ roles, children }) {
  const { user } = useAuth();
  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function App() {
  const [isBookingOpen, setIsBookingOpen] = useState(false);

  return (
    <AuthProvider>
      <PageLoader />
      <Router>
        <Routes>
          {/* Public website routes — blocked on dashboard-only deployments */}
          <Route path="/" element={
            import.meta.env.VITE_DASHBOARD_ONLY === 'true'
              ? <Navigate to="/dashboard/login" replace />
              : <div className="App">
                  <Navbar />
                  <HomePage setIsBookingOpen={setIsBookingOpen} />
                  <Footer />
                </div>
          } />
          <Route path="/services" element={
            import.meta.env.VITE_DASHBOARD_ONLY === 'true'
              ? <Navigate to="/dashboard/login" replace />
              : <div className="App">
                  <SEO
                    title="Our Diagnostic Services — Lab Tests, Scans & Imaging"
                    description="Explore BOGU Diagnostics' full range of medical diagnostic services: blood tests, liver & kidney function, ultrasound scans, obstetric imaging, thyroid screening, and more in Port Harcourt."
                    path="/services"
                    schema={servicesPageSchema}
                  />
                  <Navbar />
                  <ExploreServices setIsBookingOpen={setIsBookingOpen} />
                  <Footer />
                </div>
          } />

          {/* Dashboard login — hidden from search engines */}
          <Route path="/dashboard/login" element={
            <>
              <SEO title="Staff Login" description="BOGU Diagnostics staff dashboard login." path="/dashboard/login" noIndex />
              <Login />
            </>
          } />

          {/* Public report view (QR code from PDF) — individual pages, noindex */}
          <Route path="/report/:token" element={
            <>
              <SEO title="Patient Report" description="View your BOGU Diagnostics medical report." path="/report" noIndex />
              <PublicReport />
            </>
          } />

          {/* Protected dashboard routes — completely hidden from SEO */}
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <SEO title="Dashboard" description="BOGU Diagnostics internal dashboard." path="/dashboard" noIndex />
              <DashboardLayout />
            </ProtectedRoute>
          }>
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
            <Route path="director" element={<RoleGuard roles={['admin']}><DirectorPage /></RoleGuard>} />
            <Route path="staff" element={<RoleGuard roles={['admin']}><StaffPage /></RoleGuard>} />
            <Route path="id-cards" element={<IDCardPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Routes>
      </Router>
      <BookingModal isOpen={isBookingOpen} onClose={() => setIsBookingOpen(false)} />
    </AuthProvider>
  )
}

export default App
