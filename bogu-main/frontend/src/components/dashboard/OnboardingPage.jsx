import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import './OnboardingPage.css';
import logoWithMotto from '../../../image/logo/logo_with_motto.jpg';
import imgLab from '../../../image/picture_of_the_lab.jpeg';
import imgLady from '../../../image/picture_of_a_lady_scanning.jpeg';
import imgMan from '../../../image/picture_of_la_man_scanning.jpeg';
import imgLab2 from '../../../image/picture_of_the_lab2.jpeg';

const SLIDES = [
  {
    id: 0,
    type: 'welcome',
    title: 'Welcome to BOGU Diagnostics',
    subtitle: 'Advanced Healthcare Intelligence',
    description:
      'Your all-in-one platform for managing patients, lab tests, ultrasound scans, results, billing, and more — built for modern diagnostic centres.',
    image: null,
    overlay: null,
    icons: ['🔬', '🫀', '🩺', '💊', '🧬', '🏥', '📋', '⚕️'],
  },
  {
    id: 1,
    type: 'image',
    title: 'World-Class Lab Testing',
    subtitle: 'Accurate Results, Every Time',
    description:
      'Order, track, and deliver hundreds of lab tests from a single dashboard. Real-time status updates keep patients and staff in sync.',
    image: imgLab,
    overlay: 'rgba(13, 110, 253, 0.72)',
  },
  {
    id: 2,
    type: 'image',
    title: 'Ultrasound & Imaging',
    subtitle: 'Crystal-Clear Diagnostic Scans',
    description:
      'Schedule ultrasound appointments, attach scan images, and generate detailed reports — all in one place, accessible on any device.',
    image: imgLady,
    overlay: 'rgba(8, 145, 178, 0.70)',
  },
  {
    id: 3,
    type: 'image',
    title: 'Expert Sonography Team',
    subtitle: 'Precision at Every Scan',
    description:
      'Collaborate with sonographers and technicians seamlessly. Assign scans, track progress, and communicate findings instantly.',
    image: imgMan,
    overlay: 'rgba(5, 46, 22, 0.68)',
  },
  {
    id: 4,
    type: 'image',
    title: 'Complete Patient Management',
    subtitle: 'Every Detail, Always at Hand',
    description:
      'Manage patient records, billing, invoices, and appointments from one powerful dashboard — designed for speed and clarity.',
    image: imgLab2,
    overlay: 'rgba(34, 197, 94, 0.62)',
  },
  {
    id: 5,
    type: 'cta',
    title: 'Ready to Get Started?',
    subtitle: 'Join the BOGU Diagnostics team',
    description:
      'Sign in with your credentials to access your dashboard, or contact your administrator to set up your account.',
    image: null,
    overlay: null,
  },
];

const TOTAL = SLIDES.length;
const AUTO_ADVANCE_MS = 5000;

export default function OnboardingPage() {
  const navigate = useNavigate();
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(1); // 1 = forward, -1 = back
  const [animating, setAnimating] = useState(false);
  const touchStartX = useRef(null);
  const timerRef = useRef(null);

  const goTo = useCallback(
    (index) => {
      if (animating || index === current) return;
      setDirection(index > current ? 1 : -1);
      setAnimating(true);
      setTimeout(() => {
        setCurrent(index);
        setAnimating(false);
      }, 420);
    },
    [animating, current]
  );

  const next = useCallback(() => {
    if (current < TOTAL - 1) goTo(current + 1);
  }, [current, goTo]);

  const prev = useCallback(() => {
    if (current > 0) goTo(current - 1);
  }, [current, goTo]);

  // Auto-advance (pause on last slide)
  useEffect(() => {
    if (current === TOTAL - 1) return;
    timerRef.current = setTimeout(next, AUTO_ADVANCE_MS);
    return () => clearTimeout(timerRef.current);
  }, [current, next]);

  // Touch / swipe
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const delta = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(delta) > 50) {
      delta > 0 ? next() : prev();
    }
    touchStartX.current = null;
  };

  const finish = () => {
    localStorage.setItem('bogu_onboarding_seen', '1');
    navigate('/dashboard/login');
  };

  const slide = SLIDES[current];
  const progress = ((current + 1) / TOTAL) * 100;

  return (
    <div
      className="ob-root"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top progress bar */}
      <div className="ob-progress-track">
        <div className="ob-progress-fill" style={{ width: `${progress}%` }} />
      </div>

      {/* Skip button (hidden on last slide) */}
      {current < TOTAL - 1 && (
        <button className="ob-skip-btn" onClick={finish}>
          Skip
        </button>
      )}

      {/* Slide strip */}
      <div className={`ob-slide ${animating ? (direction > 0 ? 'ob-exit-left' : 'ob-exit-right') : 'ob-enter'}`}>
        {/* Background */}
        {slide.type === 'image' && slide.image ? (
          <div className="ob-bg-image" style={{ backgroundImage: `url(${slide.image})` }}>
            <div className="ob-bg-overlay" style={{ background: slide.overlay }} />
          </div>
        ) : slide.type === 'cta' ? (
          <div className="ob-bg-cta" />
        ) : (
          <div className="ob-bg-welcome">
            {slide.icons.map((icon, i) => (
              <span
                key={i}
                className="ob-float-icon"
                style={{
                  left: `${8 + (i % 4) * 24}%`,
                  top: `${12 + Math.floor(i / 4) * 30}%`,
                  animationDelay: `${i * 0.4}s`,
                  fontSize: `${1.4 + (i % 3) * 0.3}rem`,
                }}
              >
                {icon}
              </span>
            ))}
          </div>
        )}

        {/* Content card */}
        <div className="ob-content">
          {slide.type === 'welcome' && (
            <img src={logoWithMotto} alt="BOGU Diagnostics" className="ob-logo" />
          )}

          <div className="ob-text-block">
            <p className="ob-subtitle">{slide.subtitle}</p>
            <h1 className="ob-title">{slide.title}</h1>
            <p className="ob-desc">{slide.description}</p>
          </div>

          {slide.type === 'cta' && (
            <div className="ob-cta-buttons">
              <button className="ob-btn-signin" onClick={finish}>
                Sign In
              </button>
              <button
                className="ob-btn-register"
                onClick={() => {
                  localStorage.setItem('bogu_onboarding_seen', '1');
                  navigate('/dashboard/login?view=register');
                }}
              >
                Register
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom nav: dots + arrows */}
      <div className="ob-bottom-nav">
        <button
          className="ob-arrow ob-arrow-prev"
          onClick={prev}
          disabled={current === 0}
          aria-label="Previous slide"
        >
          ‹
        </button>

        <div className="ob-dots">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              className={`ob-dot ${i === current ? 'ob-dot-active' : ''}`}
              onClick={() => goTo(i)}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
        </div>

        {current < TOTAL - 1 ? (
          <button className="ob-arrow ob-arrow-next" onClick={next} aria-label="Next slide">
            ›
          </button>
        ) : (
          <button className="ob-arrow ob-arrow-next ob-arrow-finish" onClick={finish} aria-label="Get started">
            ✓
          </button>
        )}
      </div>
    </div>
  );
}
