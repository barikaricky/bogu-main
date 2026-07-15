import { useEffect, useRef, useState } from 'react';
import './LabServices.css';
import lab2Image from '../../image/picture_of_the_lab2.jpeg';

const LabServices = ({ setIsBookingOpen }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [visibleItems, setVisibleItems] = useState([]);
  const sectionRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          // Sequentially show items
          labTests.forEach((_, index) => {
            setTimeout(() => {
              setVisibleItems((prev) => [...prev, index]);
            }, index * 100);
          });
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

  const labTests = [
    'Oral glucose tolerance',
    '2HPP',
    'HBA1C',
    'PCV',
    'Semen analysis/culture',
    'Hepatitis B & C screening',
    'Hormone profile',
    'PSA',
    'Kidney Function test',
    'Urine, Stool, HVS Culture',
    'Liver function test',
    'Fasting Lipid Profile',
    'D-Dimer',
    'Malaria and typhoid test',
    'Pregnancy test',
    'Blood grouping',
    'Genotype test',
    'Full blood count',
    'Retroviral screening (HIV)',
    'H-pylori',
    'FOBT',
    'DNA',
    'Troponin',
    'Blood Glucose Test',
    'Erythrocyte Sedimentation rate',
    'Thyroid function',
  ];

  return (
    <section className="lab-services" ref={sectionRef} id="lab-services" aria-labelledby="lab-heading">
      <div className="lab-container">
        <div className={`lab-image ${isVisible ? 'zoom-in' : ''}`}>
          <div className="image-wrapper">
            <img
              src={lab2Image}
              alt="BOGU Diagnostics laboratory with modern diagnostic equipment for blood tests and clinical investigations"
              loading="lazy"
            />
            <div className="lab-badge">
              <div className="badge-icon">🔬</div>
              <h3 className="lab-badge-heading">50+ Diagnostic Investigations</h3>
            </div>
          </div>
        </div>

        <div className="lab-content">
          <h2 id="lab-heading">Laboratory Diagnostic Services</h2>
          <p className="lab-description">
            Our state-of-the-art laboratory offers a comprehensive range of diagnostic tests 
            with accurate results and quick turnaround times. All tests are conducted by 
            qualified professionals using modern equipment.
          </p>

          <div className="tests-grid">
            {labTests.map((test, index) => (
              <div
                key={index}
                className={`test-item ${
                  visibleItems.includes(index) ? 'appear' : ''
                }`}
              >
                <span className="test-icon">✓</span>
                <span className="test-name">{test}</span>
              </div>
            ))}
          </div>

          <button className="btn-book-test" onClick={() => setIsBookingOpen(true)}>Request a Laboratory Investigation</button>
        </div>
      </div>
    </section>
  );
};

export default LabServices;
