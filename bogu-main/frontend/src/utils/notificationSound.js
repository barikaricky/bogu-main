/**
 * Medical notification sound using Web Audio API
 * Generates a pleasant medical beep similar to hospital monitoring equipment
 */

let audioContext;
let isSoundEnabled = true;

// Initialize audio context on user interaction (required by browsers)
export const initAudioContext = () => {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioContext;
};

// Enable/disable notification sounds
export const setSoundEnabled = (enabled) => {
  isSoundEnabled = enabled;
  localStorage.setItem('bogu_notification_sound', enabled ? 'enabled' : 'disabled');
};

// Check if sound is enabled
export const isSoundEnabledStatus = () => {
  const stored = localStorage.getItem('bogu_notification_sound');
  if (stored === null) return true; // Default enabled
  return stored === 'enabled';
};

// Initialize from localStorage
isSoundEnabled = isSoundEnabledStatus();

/**
 * Play a pleasant medical notification sound (double beep)
 * Frequency: 800Hz (pleasant, not alarming)
 * Pattern: Two short beeps
 */
export const playNotificationSound = () => {
  if (!isSoundEnabled) return;
  
  try {
    const ctx = initAudioContext();
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    const now = ctx.currentTime;
    
    // First beep (800Hz, 120ms)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    
    osc1.frequency.value = 800; // Pleasant medical tone
    osc1.type = 'sine';
    
    gain1.gain.setValueAtTime(0, now);
    gain1.gain.linearRampToValueAtTime(0.15, now + 0.01); // Gentle attack
    gain1.gain.linearRampToValueAtTime(0, now + 0.12); // Quick decay
    
    osc1.start(now);
    osc1.stop(now + 0.12);
    
    // Second beep (same frequency, 120ms, starts 150ms after first)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    
    osc2.frequency.value = 800;
    osc2.type = 'sine';
    
    const secondBeepStart = now + 0.15;
    gain2.gain.setValueAtTime(0, secondBeepStart);
    gain2.gain.linearRampToValueAtTime(0.15, secondBeepStart + 0.01);
    gain2.gain.linearRampToValueAtTime(0, secondBeepStart + 0.12);
    
    osc2.start(secondBeepStart);
    osc2.stop(secondBeepStart + 0.12);
    
  } catch (error) {
    console.warn('Could not play notification sound:', error);
  }
};

/**
 * Play an urgent notification sound (triple beep, higher pitch)
 * Used for critical lab results or emergency notifications
 */
export const playUrgentSound = () => {
  if (!isSoundEnabled) return;
  
  try {
    const ctx = initAudioContext();
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    const now = ctx.currentTime;
    const frequency = 1000; // Higher pitch for urgency
    const beepDuration = 0.1;
    const gap = 0.12;
    
    for (let i = 0; i < 3; i++) {
      const startTime = now + (i * gap);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.frequency.value = frequency;
      osc.type = 'sine';
      
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.2, startTime + 0.01);
      gain.gain.linearRampToValueAtTime(0, startTime + beepDuration);
      
      osc.start(startTime);
      osc.stop(startTime + beepDuration);
    }
  } catch (error) {
    console.warn('Could not play urgent sound:', error);
  }
};

// Initialize audio context on first user interaction
if (typeof window !== 'undefined') {
  const initOnInteraction = () => {
    initAudioContext();
    document.removeEventListener('click', initOnInteraction);
    document.removeEventListener('touchstart', initOnInteraction);
  };
  
  document.addEventListener('click', initOnInteraction, { once: true });
  document.addEventListener('touchstart', initOnInteraction, { once: true });
}
