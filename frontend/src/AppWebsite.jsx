import { useState } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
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
import PublicReport from './components/PublicReport'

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

function AppWebsite() {
  const [isBookingOpen, setIsBookingOpen] = useState(false);

  return (
    <>
      <PageLoader />
      <Router>
        <Routes>
          {/* Home page */}
          <Route path="/" element={
            <div className="App">
              <Navbar />
              <HomePage setIsBookingOpen={setIsBookingOpen} />
              <Footer />
            </div>
          } />

          {/* Services page */}
          <Route path="/services" element={
            <div className="App">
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

          {/* Public report view — patients scan QR code from their PDF report */}
          <Route path="/report/:token" element={
            <>
              <SEO
                title="Patient Report"
                description="View your BOGU Diagnostics medical report."
                path="/report"
                noIndex
              />
              <PublicReport />
            </>
          } />
        </Routes>
      </Router>
      <BookingModal isOpen={isBookingOpen} onClose={() => setIsBookingOpen(false)} />
    </>
  );
}

export default AppWebsite
