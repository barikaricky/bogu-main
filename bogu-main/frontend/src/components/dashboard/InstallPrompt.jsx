import { useState, useEffect, useRef } from 'react';
import './InstallPrompt.css';

function getDeviceInfo() {
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
  const android = /Android/.test(ua);
  const isEdge = /Edg\//.test(ua);
  const isChrome = /Chrome\//.test(ua) && !isEdge;
  const isSamsung = /SamsungBrowser/.test(ua);
  const isSafariDesktop = /Safari\//.test(ua) && !isChrome && !isEdge && !isSamsung && !android && !ios;
  // Browsers that support beforeinstallprompt natively
  const supportsNativePrompt = (isChrome || isEdge) && !ios;
  return { ios, android, isEdge, isChrome, isSamsung, isSafariDesktop, supportsNativePrompt };
}

function getInstallInstructions() {
  const { ios, android, isEdge, isChrome, isSamsung, isSafariDesktop } = getDeviceInfo();

  if (ios) return {
    icon: '🍎', title: 'Install on iPhone / iPad',
    steps: [
      'Open this page in Safari (not Chrome)',
      'Tap the Share button ↑ at the bottom',
      'Scroll down and tap "Add to Home Screen"',
      'Tap "Add" — done!',
    ],
  };
  if (isSamsung) return {
    icon: '📱', title: 'Install on Samsung',
    steps: [
      'Tap the menu icon (⋮) at the top right',
      'Tap "Add page to" → "Home screen"',
      'Tap "Add" — done!',
    ],
  };
  if (android && isChrome) return {
    icon: '🤖', title: 'Install on Android',
    steps: [
      'Make sure you are using Chrome browser',
      'Tap the menu (⋮) at the top right of Chrome',
      'Tap "Add to Home screen" or "Install app"',
      'Tap "Install" or "Add" — done!',
    ],
  };
  if (isEdge) return {
    icon: '🖥️', title: 'Install in Edge',
    steps: [
      'Click the install icon (⊕) in the address bar',
      'Click "Install"',
      'Or: Menu (…) → Apps → "Install this site as an app"',
    ],
  };
  if (isChrome) return {
    icon: '💻', title: 'Install in Chrome',
    steps: [
      'Click the install icon (⊕) in the address bar (right side)',
      'Click "Install"',
      'Or: Menu (⋮) → "Install BOGU Staff App..."',
    ],
  };
  if (isSafariDesktop) return {
    icon: '🖥️', title: 'Install in Safari (Mac)',
    steps: [
      'Click "Share" (↑) in the Safari toolbar',
      'Click "Add to Dock"',
    ],
  };
  return {
    icon: '🌐', title: 'Install as App',
    steps: [
      'Open this site in Chrome or Edge for best results',
      'Look for an install icon (⊕) in the address bar',
      'Or check the browser menu for "Install" or "Add to Home Screen"',
    ],
  };
}

const InstallPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showBanner, setShowBanner] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [installed, setInstalled] = useState(false);
  const instructions = useRef(getInstallInstructions());
  const { supportsNativePrompt } = getDeviceInfo();

  useEffect(() => {
    const inStandalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (inStandalone) { setInstalled(true); return; }

    const dismissed = localStorage.getItem('pwa-install-dismissed');
    const recentlyDismissed = dismissed && Date.now() - parseInt(dismissed) < 7 * 24 * 60 * 60 * 1000;
    if (recentlyDismissed) return;

    // Capture Chrome/Edge/Android Chrome native install prompt
    // Show banner IMMEDIATELY when the browser fires the event
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowBanner(true); // show at once — native prompt is ready
    };
    window.addEventListener('beforeinstallprompt', handler);

    // Allow header button to re-show banner
    const showHandler = () => setShowBanner(true);
    window.addEventListener('show-install-prompt', showHandler);

    // For browsers that NEVER fire beforeinstallprompt (iOS, Samsung, Firefox, Safari)
    // show the manual-instructions banner after 3 seconds
    let fallbackTimer = null;
    if (!supportsNativePrompt) {
      fallbackTimer = setTimeout(() => setShowBanner(true), 3000);
    } else {
      // Even on Chrome/Edge, if the prompt hasn't fired within 5s, show the manual banner
      fallbackTimer = setTimeout(() => setShowBanner(true), 5000);
    }

    return () => {
      clearTimeout(fallbackTimer);
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('show-install-prompt', showHandler);
    };
  }, [supportsNativePrompt]);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setShowBanner(false);
        setShowModal(false);
        setInstalled(true);
      }
      setDeferredPrompt(null);
    } else {
      setShowModal(true);
    }
  };

  const handleDismiss = () => {
    setShowBanner(false);
    setShowModal(false);
    localStorage.setItem('pwa-install-dismissed', Date.now().toString());
  };

  if (installed) return null;

  return (
    <>
      {showBanner && (
        <div className="install-banner">
          <div className="install-banner-content">
            <div className="install-banner-icon">📲</div>
            <div className="install-banner-text">
              <strong>Install BOGU Staff App</strong>
              <span>Works offline · No browser bar · Home screen access</span>
            </div>
            <div className="install-banner-actions">
              <button className="install-btn" onClick={handleInstall}>
                {deferredPrompt ? '⬇ Install' : '📖 How to Install'}
              </button>
              <button className="install-dismiss" onClick={handleDismiss} aria-label="Dismiss">✕</button>
            </div>
          </div>
        </div>
      )}

      {showModal && (
        <div className="install-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="install-modal" onClick={e => e.stopPropagation()}>
            <div className="install-modal-header">
              <span>{instructions.current.icon} {instructions.current.title}</span>
              <button onClick={() => setShowModal(false)} aria-label="Close">✕</button>
            </div>
            <div className="install-modal-body">
              <ol className="install-modal-steps">
                {instructions.current.steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
              <div className="install-modal-divider" />
              <p className="install-modal-note">💡 Works on Android, iPhone, iPad, Windows, Mac, and Linux</p>
            </div>
            <div className="install-modal-footer">
              <button className="install-modal-done" onClick={handleDismiss}>Got it</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default InstallPrompt;
