import { useEffect, useRef, useState } from 'react';
import './TrustStrip.css';

const TrustStrip = () => {
  const [isVisible, setIsVisible] = useState(false);
  const stripRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.2 }
    );

    if (stripRef.current) {
      observer.observe(stripRef.current);
    }

    return () => {
      if (stripRef.current) {
        observer.unobserve(stripRef.current);
      }
    };
  }, []);

  const trustItems = [
    {
      icon: '🏅',
      title: 'Accredited Laboratory',
      description: 'Accredited & Licensed',
    },
    {
      icon: '🔬',
      title: 'Modern Equipment',
      description: 'State-of-the-art Technology',
    },
    {
      icon: '👨‍⚕️',
      title: 'Qualified Professionals',
      description: 'Expert Medical Staff',
    },
    {
      icon: '⚡',
      title: 'Rapid Turnaround',
      description: 'Quick Turnaround Time',
    },
  ];

  return (
    <section className="trust-strip" ref={stripRef}>
      <div className="trust-container">
        {trustItems.map((item, index) => (
          <div
            key={index}
            className={`trust-item ${isVisible ? 'slide-in' : ''}`}
            style={{ animationDelay: `${index * 0.15}s` }}
          >
            <div className="trust-icon">{item.icon}</div>
            <h3>{item.title}</h3>
            <p>{item.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default TrustStrip;
