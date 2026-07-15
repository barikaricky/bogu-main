import { useState, useEffect } from 'react';
import './HeroCarousel.css';

const HeroCarousel = ({ setIsBookingOpen }) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  const slides = [
    {
      id: 1,
      title: 'Accurate Medical Diagnostics You Can Trust',
      subtitle: 'Reliable laboratory testing with modern equipment.',
      image: 'slide1',
      animation: 'zoom',
    },
    {
      id: 2,
      title: 'Advanced Ultrasound & Medical Imaging',
      subtitle: 'Clear, precise, and professional diagnostic scans.',
      image: 'slide2',
      animation: 'slide-left',
    },
    {
      id: 3,
      title: "Women's Health & Fertility Monitoring",
      subtitle: 'Pelvic scans, follicular tracking, and obstetric ultrasound.',
      image: 'slide3',
      animation: 'fade-up',
    },
    {
      id: 4,
      title: 'Comprehensive Laboratory Testing',
      subtitle: 'From routine blood tests to specialized diagnostics.',
      image: 'slide4',
      animation: 'stagger',
    },
    {
      id: 5,
      title: 'Accredited Pharmaceutical Services',
      subtitle: 'Certified pharmaceutical dispensing and clinical counseling.',
      image: 'slide5',
      animation: 'icon-animate',
    },
    {
      id: 6,
      title: 'Patient-Centered Healthcare',
      subtitle: 'Your health and safety are our priority.',
      image: 'slide6',
      animation: 'fade-up',
    },
  ];

  useEffect(() => {
    if (isAutoPlaying) {
      const interval = setInterval(() => {
        setCurrentSlide((prev) => (prev + 1) % slides.length);
      }, 5000);

      return () => clearInterval(interval);
    }
  }, [isAutoPlaying, slides.length]);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
    setIsAutoPlaying(false);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
    setIsAutoPlaying(false);
  };

  const goToSlide = (index) => {
    setCurrentSlide(index);
    setIsAutoPlaying(false);
  };

  return (
    <section className="hero-carousel" aria-label="Featured services" role="region">
      <div className="carousel-container" aria-live="polite">
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            className={`carousel-slide ${
              index === currentSlide ? 'active' : ''
            } ${slide.animation}`}
            aria-hidden={index !== currentSlide}
          >
            <div className={`slide-background slide-${slide.image}`} role="img" aria-label={slide.title}>
              <div className="slide-overlay"></div>
            </div>
            <div className="slide-content">
              <h2 className="slide-title">{slide.title}</h2>
              <p className="slide-subtitle">{slide.subtitle}</p>
              <div className="slide-buttons">
                <button className="btn-primary pulse" onClick={() => setIsBookingOpen(true)}>Schedule a Diagnostic Test</button>
                <button className="btn-secondary" onClick={() => window.location.href = 'tel:+2349169970038'}>Contact Us</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Navigation Arrows */}
      <button className="carousel-arrow prev" onClick={prevSlide} aria-label="Previous slide">
        &#10094;
      </button>
      <button className="carousel-arrow next" onClick={nextSlide} aria-label="Next slide">
        &#10095;
      </button>

      {/* Dots Indicator */}
      <div className="carousel-dots" role="tablist" aria-label="Slide navigation">
        {slides.map((_, index) => (
          <button
            key={index}
            className={`dot ${index === currentSlide ? 'active' : ''}`}
            onClick={() => goToSlide(index)}
            role="tab"
            aria-selected={index === currentSlide}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>
    </section>
  );
};

export default HeroCarousel;
