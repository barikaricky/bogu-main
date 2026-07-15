import { useEffect, useRef, useState } from 'react';
import './ServiceCards.css';

const ServiceCards = ({ setIsBookingOpen }) => {
  const [visibleCards, setVisibleCards] = useState([]);
  const cardsRef = useRef([]);

  useEffect(() => {
    const observers = cardsRef.current.map((card, index) => {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setVisibleCards((prev) => [...prev, index]);
          }
        },
        { threshold: 0.2 }
      );

      if (card) {
        observer.observe(card);
      }

      return observer;
    });

    return () => {
      observers.forEach((observer, index) => {
        if (cardsRef.current[index]) {
          observer.unobserve(cardsRef.current[index]);
        }
      });
    };
  }, []);

  const services = [
    {
      id: 1,
      title: 'Laboratory Diagnostics',
      description:
        'Comprehensive blood tests, urinalysis, and specialized laboratory diagnostics with fast, accurate results.',
      image: '/image/picture_of_the_lab.jpeg',
      features: ['Blood Tests', 'Urinalysis', 'HBA1C', 'Liver Function', 'Kidney Function'],
    },
    {
      id: 2,
      title: 'Ultrasound & Scans',
      description:
        'Advanced ultrasound imaging services including obstetric, pelvic, abdominal, and specialized diagnostic scans.',
      image: '/image/picture_of_woman_scanning2.jpeg',
      features: ['Obstetric Scan', 'Pelvic Scan', 'Abdominal Scan', 'Follicular Tracking', 'Medical Imaging'],
    },
    {
      id: 3,
      title: 'Pharmaceutical Services',
      description:
        'Certified pharmaceutical dispensing, medication counseling, and therapy management.',
      image: '/image/picture_of_a_lady_scanning.jpeg',
      features: ['Drug Dispensing', 'Medication Counseling', 'Prescription Services', 'Clinical Supplies', 'Pharmaceutical Consultation'],
    },
  ];

  return (
    <section className="service-cards-section">
      <div className="service-cards-container">
        <div className="section-header">
          <h2>Our Core Services</h2>
          <p>Accredited diagnostic and imaging services for every patient</p>
        </div>

        <div className="cards-grid">
          {services.map((service, index) => (
            <div
              key={service.id}
              ref={(el) => (cardsRef.current[index] = el)}
              className={`service-card ${
                visibleCards.includes(index) ? 'visible' : ''
              }`}
            >
              <div className="card-image-wrapper">
                <img src={service.image} alt={service.title} />
                <div className="card-overlay"></div>
                <div className="card-badge">{`0${service.id}`}</div>
              </div>

              <div className="card-content">
                <h3>{service.title}</h3>
                <p>{service.description}</p>

                <ul className="service-features">
                  {service.features.map((feature, idx) => (
                    <li key={idx}>
                      <span className="feature-icon">✓</span>
                      {feature}
                    </li>
                  ))}
                </ul>

                <button className="btn-explore" onClick={() => setIsBookingOpen(true)}>Schedule a Diagnostic Appointment</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ServiceCards;
