import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { FiMail, FiLock, FiEye, FiEyeOff, FiArrowLeft, FiCheck } from 'react-icons/fi';
import { useGoogleLogin } from '@react-oauth/google';
import { authAPI, webauthnAPI } from '../../services/api';
import { startAuthentication } from '@simplewebauthn/browser';
import logoWithMotto from '../../../image/logo/logo_with_motto.jpg';
import PageLoader from '../PageLoader';
import InstallPrompt from './InstallPrompt';
import './Login.css';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '763545047104-lqusb8kbe1gnota3od50v7omhokraju9.apps.googleusercontent.com';

// Isolated component so useGoogleLogin hook only runs when clientId is configured
const GoogleBtn = ({ label, onError, className, disabled }) => {
  const navigate = useNavigate();
  const [localLoading, setLocalLoading] = useState(false);

  const handleGoogle = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setLocalLoading(true);
      try {
        const res = await authAPI.googleAuth(tokenResponse.access_token);
        const { staff, token } = res.data.data;
        localStorage.setItem('bogu_token', token);
        localStorage.setItem('bogu_user', JSON.stringify(staff));
        navigate('/dashboard');
      } catch (err) {
        onError(err.response?.data?.message || 'Google sign-in failed. Please try again.');
      } finally {
        setLocalLoading(false);
      }
    },
    onError: () => onError('Google sign-in was cancelled or failed.'),
    flow: 'implicit',
  });

  return (
    <button
      type="button"
      className={className}
      onClick={() => handleGoogle()}
      disabled={disabled || localLoading}
    >
      {localLoading ? <span className="login-spinner" style={{ borderTopColor: '#4285F4' }}></span> : (
        <>
          <svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg">
            <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
            <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z" fill="#34A853"/>
            <path d="M3.964 10.707c-.18-.54-.282-1.117-.282-1.707s.102-1.167.282-1.707V4.961H.957C.347 6.175 0 7.55 0 9s.348 2.825.957 4.039l3.007-2.332z" fill="#FBBC05"/>
            <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.961L3.964 7.293C4.672 5.167 6.656 3.58 9 3.58z" fill="#EA4335"/>
          </svg>
          {label}
        </>
      )}
    </button>
  );
};

// view: 'login' | 'register' | 'forgot' | 'reset'
const Login = () => {
  const [view, setView] = useState('login');

  // Login / register fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [registerData, setRegisterData] = useState({
    firstName: '', lastName: '', phone: '', role: 'receptionist', department: 'reception'
  });

  // Forgot password fields
  const [forgotEmail, setForgotEmail] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState(''); // email carried from forgot → reset

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const otpRefs = useRef([]);
  const { login, register, googleLogin, user } = useAuth();
  const navigate = useNavigate();

  // Navigate when user state is committed, or redirect to onboarding for first-timers
  useEffect(() => {
    if (user) {
      navigate('/dashboard', { replace: true });
    } else if (!localStorage.getItem('bogu_onboarding_seen')) {
      navigate('/dashboard/onboarding', { replace: true });
    }
  }, [user, navigate]);

  const switchView = (v) => { setView(v); setError(''); setSuccess(''); };

  // ── Login ────────────────────────────────────────────────
  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      // navigate handled by useEffect watching user state
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Fingerprint / WebAuthn Login ─────────────────────────
  const [fpLoading, setFpLoading] = useState(false);

  const handleFingerprintLogin = async () => {
    if (!email) {
      setError('Please enter your email first, then tap the fingerprint button.');
      return;
    }
    setError('');
    setFpLoading(true);
    try {
      const optionsRes = await webauthnAPI.loginOptions(email);
      if (!optionsRes.data.hasCredentials) {
        setError('No fingerprint registered for this account. Please log in with your password and register in Settings.');
        return;
      }
      const authResp = await startAuthentication({ optionsJSON: optionsRes.data.data });
      const verifyRes = await webauthnAPI.loginVerify({ email, credential: authResp });
      const { staff, token } = verifyRes.data.data;
      localStorage.setItem('bogu_token', token);
      localStorage.setItem('bogu_user', JSON.stringify(staff));
      navigate('/dashboard');
      window.location.reload();
    } catch (err) {
      if (err.name === 'NotAllowedError') {
        setError('Fingerprint authentication was cancelled or not available on this device.');
      } else if (err.name === 'SecurityError') {
        setError('Fingerprint requires HTTPS or localhost.');
      } else {
        setError(err.response?.data?.message || err.message || 'Fingerprint login failed. Try using your password.');
      }
    } finally {
      setFpLoading(false);
    }
  };

  // ── Register ─────────────────────────────────────────────
  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register({ email, password, ...registerData });
      // navigate handled by useEffect watching user state
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  // ── Forgot password: send code ───────────────────────────
  const handleForgot = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authAPI.forgotPassword(forgotEmail);
      setResetEmail(forgotEmail);
      setOtpDigits(['', '', '', '', '', '']);
      setNewPassword('');
      setConfirmPassword('');
      switchView('reset');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send reset code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── OTP box key handling ─────────────────────────────────
  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return; // digits only
    const next = [...otpDigits];
    next[index] = value.slice(-1); // take last char if pasted into a box
    setOtpDigits(next);
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = pasted.split('');
    while (next.length < 6) next.push('');
    setOtpDigits(next);
    const focusIndex = Math.min(pasted.length, 5);
    otpRefs.current[focusIndex]?.focus();
  };

  // ── Reset password: verify code + set new password ───────
  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    const code = otpDigits.join('');
    if (code.length < 6) {
      setError('Please enter the full 6-digit code.');
      return;
    }
    setLoading(true);
    try {
      await authAPI.resetPassword({ email: resetEmail, code, newPassword });
      setSuccess('Password reset successfully! You can now sign in.');
      setTimeout(() => switchView('login'), 2500);
    } catch (err) {
      setError(err.response?.data?.message || 'Reset failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <PageLoader />
      <InstallPrompt />
      <div className="login-bg-pattern">
        <span className="float-tool ft-1">🔬</span>
        <span className="float-tool ft-2">🧪</span>
        <span className="float-tool ft-3">💊</span>
        <span className="float-tool ft-4">🩺</span>
        <span className="float-tool ft-5">🧬</span>
        <span className="float-tool ft-6">💉</span>
        <span className="float-tool ft-7">⚗️</span>
        <span className="float-tool ft-8">🩻</span>
        <span className="float-tool ft-9">🧫</span>
        <span className="float-tool ft-10">📋</span>
        <span className="float-tool ft-11">🫀</span>
        <span className="float-tool ft-12">🔭</span>
      </div>
      <div className="login-container">
        <div className="login-brand">
          <div className="login-logo">
            <img src={logoWithMotto} alt="BOGU Diagnostics" className="login-logo-img" />
          </div>
          <h1>BOGU Diagnostics</h1>
          <p className="login-subtitle">Laboratory Management System</p>
        </div>

        {/* ─── LOGIN VIEW ─────────────────────────────────── */}
        {view === 'login' && (
          <form onSubmit={handleLogin} className="login-form">
            <h2>Staff Login</h2>
            <p className="login-desc">Sign in to access your workspace</p>
            {error && <div className="login-error">{error}</div>}

            <div className="login-field">
              <label>Email Address</label>
              <div className="login-input-wrapper">
                <FiMail className="login-input-icon" />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="Enter your email" />
              </div>
            </div>

            <div className="login-field">
              <label>Password</label>
              <div className="login-input-wrapper">
                <FiLock className="login-input-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Enter your password"
                  minLength={6}
                />
                <button type="button" className="login-eye-btn" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
              <button type="button" className="login-forgot-link" onClick={() => { setForgotEmail(email); switchView('forgot'); }}>
                Forgot password?
              </button>
            </div>

            <button type="submit" className="login-btn" disabled={loading}>
              {loading ? <span className="login-spinner"></span> : 'Sign In'}
            </button>

            <div className="login-divider">
              <span>or</span>
            </div>

            {GOOGLE_CLIENT_ID && (
              <GoogleBtn
                label="Sign in with Google"
                onError={setError}
                className="login-btn-google"
                disabled={loading}
              />
            )}

            <button
              type="button"
              className="login-btn login-btn-fingerprint"
              onClick={handleFingerprintLogin}
              disabled={fpLoading}
            >
              {fpLoading ? <span className="login-spinner"></span> : (<>🔒 Sign in with Fingerprint</>)}
            </button>

            <p className="login-toggle">
              Don&#39;t have an account?{' '}
              <button type="button" onClick={() => switchView('register')}>Register</button>
            </p>
          </form>
        )}

        {/* ─── REGISTER VIEW ──────────────────────────────── */}
        {view === 'register' && (
          <form onSubmit={handleRegister} className="login-form">
            <h2>Create Account</h2>
            <p className="login-desc">Register a new staff account</p>
            {error && <div className="login-error">{error}</div>}

            <div className="login-row">
              <div className="login-field">
                <label>First Name</label>
                <input type="text" value={registerData.firstName} onChange={(e) => setRegisterData({...registerData, firstName: e.target.value})} required placeholder="First name" />
              </div>
              <div className="login-field">
                <label>Last Name</label>
                <input type="text" value={registerData.lastName} onChange={(e) => setRegisterData({...registerData, lastName: e.target.value})} required placeholder="Last name" />
              </div>
            </div>

            <div className="login-field">
              <label>Email Address</label>
              <div className="login-input-wrapper">
                <FiMail className="login-input-icon" />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="Enter your email" />
              </div>
            </div>

            <div className="login-field">
              <label>Password</label>
              <div className="login-input-wrapper">
                <FiLock className="login-input-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Create a password"
                  minLength={6}
                />
                <button type="button" className="login-eye-btn" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
            </div>

            <div className="login-field">
              <label>Phone</label>
              <input type="tel" value={registerData.phone} onChange={(e) => setRegisterData({...registerData, phone: e.target.value})} required placeholder="Phone number" />
            </div>

            <div className="login-row">
              <div className="login-field">
                <label>Role</label>
                <select value={registerData.role} onChange={(e) => setRegisterData({...registerData, role: e.target.value})}>
                  <option value="receptionist">Receptionist</option>
                  <option value="lab_technician">Lab Technician</option>
                  <option value="sonographer">Sonographer</option>
                  <option value="pharmacist">Pharmacist</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
              <div className="login-field">
                <label>Department</label>
                <select value={registerData.department} onChange={(e) => setRegisterData({...registerData, department: e.target.value})}>
                  <option value="reception">Reception</option>
                  <option value="laboratory">Laboratory</option>
                  <option value="ultrasound">Ultrasound</option>
                  <option value="pharmacy">Pharmacy</option>
                  <option value="administration">Administration</option>
                </select>
              </div>
            </div>

            <button type="submit" className="login-btn" disabled={loading}>
              {loading ? <span className="login-spinner"></span> : 'Create Account'}
            </button>

            <div className="login-divider">
              <span>or</span>
            </div>

            {GOOGLE_CLIENT_ID && (
              <GoogleBtn
                label="Sign up with Google"
                onError={setError}
                className="login-btn-google"
                disabled={loading}
              />
            )}

            <p className="login-toggle">
              Already have an account?{' '}
              <button type="button" onClick={() => switchView('login')}>Sign In</button>
            </p>
          </form>
        )}

        {/* ─── FORGOT PASSWORD VIEW ───────────────────────── */}
        {view === 'forgot' && (
          <form onSubmit={handleForgot} className="login-form">
            <button type="button" className="login-back-btn" onClick={() => switchView('login')}>
              <FiArrowLeft /> Back to Sign In
            </button>
            <h2>Forgot Password</h2>
            <p className="login-desc">Enter your email and we'll send you a 6-digit reset code</p>
            {error && <div className="login-error">{error}</div>}

            <div className="login-field">
              <label>Email Address</label>
              <div className="login-input-wrapper">
                <FiMail className="login-input-icon" />
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  required
                  placeholder="Enter your email"
                  autoFocus
                />
              </div>
            </div>

            <button type="submit" className="login-btn" disabled={loading}>
              {loading ? <span className="login-spinner"></span> : 'Send Reset Code'}
            </button>
          </form>
        )}

        {/* ─── RESET PASSWORD VIEW ────────────────────────── */}
        {view === 'reset' && (
          <form onSubmit={handleReset} className="login-form">
            <button type="button" className="login-back-btn" onClick={() => switchView('forgot')}>
              <FiArrowLeft /> Back
            </button>
            <h2>Enter Reset Code</h2>
            <p className="login-desc">
              A 6-digit code was sent to <strong>{resetEmail}</strong>. It expires in 15 minutes.
            </p>
            {error && <div className="login-error">{error}</div>}
            {success && (
              <div className="login-success">
                <FiCheck /> {success}
              </div>
            )}

            {/* 6-box OTP input */}
            <div className="otp-field">
              <label>Verification Code</label>
              <div className="otp-boxes" onPaste={handleOtpPaste}>
                {otpDigits.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => (otpRefs.current[i] = el)}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(i, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(i, e)}
                    className="otp-box"
                    autoFocus={i === 0}
                  />
                ))}
              </div>
            </div>

            <div className="login-field">
              <label>New Password</label>
              <div className="login-input-wrapper">
                <FiLock className="login-input-icon" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  placeholder="New password (min 6 chars)"
                  minLength={6}
                />
                <button type="button" className="login-eye-btn" onClick={() => setShowNewPassword(!showNewPassword)}>
                  {showNewPassword ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
            </div>

            <div className="login-field">
              <label>Confirm New Password</label>
              <div className="login-input-wrapper">
                <FiLock className="login-input-icon" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  placeholder="Confirm new password"
                  minLength={6}
                />
              </div>
            </div>

            <button type="submit" className="login-btn" disabled={loading || !!success}>
              {loading ? <span className="login-spinner"></span> : 'Reset Password'}
            </button>

            <p className="login-toggle">
              Didn&#39;t get a code?{' '}
              <button type="button" onClick={() => switchView('forgot')}>Resend</button>
            </p>
          </form>
        )}

        <p className="login-footer">&copy; {new Date().getFullYear()} BOGU Diagnostics. All rights reserved.</p>
      </div>
    </div>
  );
};

export default Login;
