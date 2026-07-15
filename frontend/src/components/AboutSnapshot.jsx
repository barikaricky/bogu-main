import { useEffect, useRef, useState } from 'react';
import './AboutSnapshot.css';
import labImage from '../../image/picture_of_the_lab.jpeg';

const AboutSnapshot = () => {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.3 }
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

  return (
    <section id="about" className="about-snapshot" ref={sectionRef} aria-labelledby="about-heading">
      <div className="about-container">
        <div className={`about-image ${isVisible ? 'fade-in' : ''}`}>
          <div className="image-wrapper">
            <img
              src={labImage}
              alt="BOGU Diagnostics Medical Diagnostic Center - Modern healthcare facility in Port Harcourt, Rivers State"
              loading="lazy"
            />
            <div className="image-overlay"></div>
          </div>
        </div>

        <article className={`about-content ${isVisible ? 'slide-up' : ''}`}>
          <h2 id="about-heading">About BOGU Medical Diagnostic Center</h2>
          <p className="about-tagline">Accurate diagnosis is the foundation of effective treatment</p>
          
          <p className="about-description">
            At BOGU Medical Diagnostic Center, we are committed to providing accurate, 
            reliable, and comprehensive diagnostic services. Our state-of-the-art facility 
            combines modern technology with experienced medical professionals to deliver 
            exceptional healthcare services.
          </p>

          <p className="about-description">
            From routine laboratory investigations to advanced diagnostic ultrasonography and certified 
            pharmaceutical services, we offer a complete range of clinical diagnostic solutions 
            tailored to your health needs.
          </p>

          <div className="about-highlights">
            <div className="highlight-item">
              <span className="highlight-number">10+</span>
              <span className="highlight-text">Years Experience</span>
            </div>
            <div className="highlight-item">
              <span className="highlight-number">50+</span>
              <span className="highlight-text">Diagnostic Tests</span>
            </div>
            <div className="highlight-item">
              <span className="highlight-number">1000+</span>
              <span className="highlight-text">Patients Served</span>
            </div>
          </div>

          <button className="btn-learn-more" aria-label="Learn more about BOGU Medical Diagnostic Center">About Our Facility</button>
        </article>
      </div>
    </section>
  );
};

export default AboutSnapshot;
