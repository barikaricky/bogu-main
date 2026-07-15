import { useEffect } from 'react';
import './SuccessToast.css';

const COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316', '#ec4899'];

const SuccessToast = ({ message = 'Saved Successfully!', subText = 'Record has been updated.', onDone }) => {
  useEffect(() => {
    const t = setTimeout(onDone, 2800);
    return () => clearTimeout(t);
  }, [onDone]);

  // Generate 40 confetti pieces with deterministic-looking values
  const particles = Array.from({ length: 40 }, (_, i) => ({
    id: i,
    x: `${(i * 2.5) % 100}vw`,
    color: COLORS[i % COLORS.length],
    delay: `${(i * 0.065) % 0.9}s`,
    size: `${7 + (i % 5)}px`,
    rot: `${(i * 37) % 720}deg`,
    shape: i % 5 === 0 ? 'circle' : i % 5 === 1 ? 'triangle' : 'square',
  }));

  return (
    <div className="sct-overlay" role="status" aria-live="polite">
      {/* Confetti rain */}
      {particles.map((p) => (
        <span
          key={p.id}
          className={`sct-confetti sct-confetti--${p.shape}`}
          style={{
            '--x': p.x,
            '--color': p.color,
            '--delay': p.delay,
            '--size': p.size,
            '--rot': p.rot,
          }}
        />
      ))}

      {/* Success card */}
      <div className="sct-card">
        <div className="sct-check">
          <svg viewBox="0 0 52 52" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="26" cy="26" r="24" strokeWidth="2.5" />
            <path d="M14 27L22 35L38 18" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h3 className="sct-title">{message}</h3>
        <p className="sct-sub">{subText}</p>
      </div>
    </div>
  );
};

export default SuccessToast;
