import { useState } from 'react';
import './ExploreServices.css';
import BookingModal from './BookingModal';

const ExploreServices = () => {
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [selectedService, setSelectedService] = useState('');

  const handleBooking = (serviceType) => {
    setSelectedService(serviceType);
    setIsBookingOpen(true);
  };

  const handleCallNow = () => {
    window.location.href = 'tel:+2349169970038';
  };

  const services = [
    {
      category: 'Laboratory Services',
      icon: '🧪',
      description: 'Comprehensive diagnostic testing with accurate and timely results',
      services: [
        {
          name: 'Blood Tests',
          details: 'Complete blood count, lipid profile, liver & kidney function tests',
          duration: '24-48 hours'
        },
        {
          name: 'Hormonal Tests',
          details: 'Thyroid function, reproductive hormones, diabetes screening',
          duration: '48-72 hours'
        },
        {
          name: 'Infection Screening',
          details: 'HIV, Hepatitis B & C, Malaria, Typhoid tests',
          duration: '24 hours'
        },
        {
          name: 'Pregnancy Tests',
          details: 'Urine & blood pregnancy tests, prenatal screening',
          duration: 'Same day'
        }
      ]
    },
    {
      category: 'Ultrasound & Imaging',
      icon: '📊',
      description: 'Advanced imaging services for accurate diagnosis and monitoring',
      services: [
        {
          name: 'Obstetric Ultrasound',
          details: 'Pregnancy dating, fetal growth monitoring, anomaly scans',
          duration: '30-45 minutes'
        },
        {
          name: 'Pelvic Ultrasound',
          details: 'Uterine scan, ovarian assessment, endometrial evaluation',
          duration: '20-30 minutes'
        },
        {
          name: 'Abdominal Ultrasound',
          details: 'Liver, kidney, gallbladder, spleen examination',
          duration: '30-40 minutes'
        },
        {
          name: 'Follicular Tracking',
          details: 'Ovulation monitoring for fertility assessment',
          duration: '15-20 minutes'
        }
      ]
    },
    {
      category: 'Pharmaceutical Services',
      icon: '💊',
      description: 'Certified pharmaceutical dispensing and clinical consultation',
      services: [
        {
          name: 'Prescription Dispensing',
          details: 'Antibiotics, analgesics, chronic disease management medications',
          duration: 'Immediate'
        },
        {
          name: 'Over-the-Counter Medications',
          details: 'Vitamins, nutraceuticals, first aid supplies',
          duration: 'Immediate'
        },
        {
          name: 'Pharmaceutical Consultation',
          details: 'Evidence-based medication counseling and therapy management',
          duration: '10-15 minutes'
        }
      ]
    },
    {
      category: 'Specialized Services',
      icon: '🏥',
      description: 'Additional medical services for comprehensive healthcare',
      services: [
        {
          name: 'Health Screening',
          details: 'Comprehensive health check-up packages',
          duration: '2-3 hours'
        },
        {
          name: 'Pre-Employment Medicals',
          details: 'Complete medical examination for employment purposes',
          duration: '1-2 hours'
        },
        {
          name: 'Medical Consultation',
          details: 'Professional medical advice and health counseling',
          duration: '20-30 minutes'
        }
      ]
    }
  ];

  return (
    <>
      <section id="explore-services" className="explore-services">
        <div className="explore-container">
          <div className="explore-header">
            <h1>Explore Our Services</h1>
            <p>Accredited diagnostic investigations and certified pharmaceutical services in Port Harcourt</p>
            <div className="header-actions">
              <button className="btn-call-now" onClick={handleCallNow}>
                <span className="call-icon">📞</span>
                Call Now: +234 916 997 0038
              </button>
              <button className="btn-book-appointment" onClick={() => handleBooking('General')}>
                Schedule a Diagnostic Appointment
              </button>
            </div>
          </div>

          <div className="services-grid">
            {services.map((category, index) => (
              <div key={index} className="service-category-card">
                <div className="category-header">
                  <div className="category-icon">{category.icon}</div>
                  <div>
                    <h2>{category.category}</h2>
                    <p>{category.description}</p>
                  </div>
                </div>

                <div className="services-list">
                  {category.services.map((service, idx) => (
                    <div key={idx} className="service-item">
                      <div className="service-info">
                        <h3>{service.name}</h3>
                        <p>{service.details}</p>
                        <div className="service-meta">
                          <span className="duration">⏱️ {service.duration}</span>
                        </div>
                      </div>
                      <button 
                        className="btn-book-service"
                        onClick={() => handleBooking(service.name)}
                      >
                        Book Investigation
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="why-choose-us">
            <h2>Why Choose BOGU Diagnostics?</h2>
            <div className="benefits-grid">
              <div className="benefit-item">
                <div className="benefit-icon">✓</div>
                <h3>Certified Professionals</h3>
                <p>Experienced medical laboratory scientists and radiographers</p>
              </div>
              <div className="benefit-item">
                <div className="benefit-icon">✓</div>
                <h3>Modern Equipment</h3>
                <p>State-of-the-art diagnostic and imaging technology</p>
              </div>
              <div className="benefit-item">
                <div className="benefit-icon">✓</div>
                <h3>Fast Results</h3>
                <p>Quick turnaround time for all diagnostic tests</p>
              </div>
              <div className="benefit-item">
                <div className="benefit-icon">✓</div>
                <h3>Affordable Pricing</h3>
                <p>Quality healthcare services at competitive rates</p>
              </div>
              <div className="benefit-item">
                <div className="benefit-icon">✓</div>
                <h3>Professional Care</h3>
                <p>Compassionate and personalized patient care</p>
              </div>
              <div className="benefit-item">
                <div className="benefit-icon">✓</div>
                <h3>Convenient Location</h3>
                <p>Easily accessible in the heart of Port Harcourt</p>
              </div>
            </div>
          </div>

          <div className="cta-banner">
            <h2>Begin Your Diagnostic Assessment</h2>
            <p>Schedule your diagnostic appointment or contact our patient services team</p>
            <div className="cta-buttons">
              <button className="btn-primary-cta" onClick={() => handleBooking('General')}>
                Schedule a Diagnostic Appointment
              </button>
              <button className="btn-secondary-cta" onClick={handleCallNow}>
                <span className="phone-icon">📱</span>
                Call +234 916 997 0038
              </button>
            </div>
          </div>
        </div>
      </section>

      <BookingModal
        isOpen={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
        serviceType={selectedService}
      />
    </>
  );
};

export default ExploreServices;
