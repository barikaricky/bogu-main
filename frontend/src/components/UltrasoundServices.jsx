import { useEffect, useRef, useState } from 'react';
import './UltrasoundServices.css';
import womanScanImage from '../../image/picture_of_a_woman_scanning.jpeg';

const UltrasoundServices = ({ setIsBookingOpen }) => {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.2 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => {
      if (sectionRef.current) {
        observer.unobserve(sectionRef.current);
      }
    };
  }, []);

  const ultrasoundServices = [
    {
      title: 'Obstetric Ultrasound',
      description: 'Comprehensive pregnancy monitoring and fetal development assessment',
      icon: '👶',
      features: ['Pregnancy Dating', 'Fetal Growth', 'Anomaly Scan', 'Viability Scan'],
    },
    {
      title: 'Pelvic Ultrasound',
      description: 'Detailed examination of reproductive organs and pelvic structures',
      icon: '🔍',
      features: ['Uterine Scan', 'Ovarian Assessment', 'Endometrial Thickness', 'Fibroids Detection'],
    },
    {
      title: 'Abdominal Ultrasound',
      description: 'Complete evaluation of abdominal organs and structures',
      icon: '🏥',
      features: ['Liver Scan', 'Kidney Assessment', 'Gallbladder', 'Spleen Examination'],
    },
    {
      title: 'Follicular Tracking',
      description: 'Precise monitoring of ovarian follicle development for fertility',
      icon: '📊',
      features: ['Ovulation Monitoring', 'Follicle Measurement', 'Endometrial Pattern', 'Fertility Assessment'],
    },
  ];

  return (
    <section id="ultrasound" className="ultrasound-services" ref={sectionRef} aria-labelledby="ultrasound-heading">
      <div className="ultrasound-container">
        <div className="section-header">
          <h2 id="ultrasound-heading">Ultrasound & Scan Services</h2>
          <p>Advanced diagnostic ultrasonography for precise clinical assessment</p>
        </div>

        <div className={`ultrasound-image ${isVisible ? 'reveal' : ''}`}>
          <img
            src={womanScanImage}
            alt="Sonographer performing an obstetric ultrasound scan at BOGU Diagnostics, Port Harcourt"
            loading="lazy"
          />
          <div className="scanning-line"></div>
          <div className="image-overlay"></div>
        </div>

        <div className="services-scroll-container">
          <div className={`services-scroll ${isVisible ? 'slide-in' : ''}`}>
            {ultrasoundServices.map((service, index) => (
              <div
                key={index}
                className="ultrasound-card"
                style={{ animationDelay: `${index * 0.15}s` }}
              >
                <div className="card-icon">{service.icon}</div>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <ul className="feature-list">
                  {service.features.map((feature, idx) => (
                    <li key={idx}>
                      <span className="bullet">•</span>
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="cta-section">
          <h3>Referred for Diagnostic Imaging?</h3>
          <p>Schedule your diagnostic imaging with our certified sonographers</p>
          <button className="btn-schedule" onClick={() => setIsBookingOpen(true)}>Book a Diagnostic Scan</button>
        </div>
      </div>
    </section>
  );
};

export default UltrasoundServices;
