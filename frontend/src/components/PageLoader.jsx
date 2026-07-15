import { useEffect, useState } from 'react';
import './PageLoader.css';

const PageLoader = () => {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate loading time
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  if (!isLoading) return null;

  return (
    <div className="page-loader">
      <div className="loader-container">
        <div className="medical-cross">
          <div className="cross-vertical"></div>
          <div className="cross-horizontal"></div>
        </div>
        <div className="brand-name">
          <span className="letter letter-1">B</span>
          <span className="letter letter-2">O</span>
          <span className="letter letter-3">G</span>
          <span className="letter letter-4">U</span>
          <span className="Diagnostics-text">DIAGNOSTICS</span>
        </div>
        <div className="tagline">Medical Diagnostic Center</div>
        <div className="loading-bar">
          <div className="loading-progress"></div>
        </div>
        <div className="pulse-rings">
          <div className="pulse-ring"></div>
          <div className="pulse-ring"></div>
          <div className="pulse-ring"></div>
        </div>
      </div>
    </div>
  );
};

export default PageLoader;
