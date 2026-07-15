import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { authAPI, webauthnAPI } from '../../services/api';
import { startRegistration } from '@simplewebauthn/browser';
import {
  FiUser, FiLock, FiCamera, FiSave, FiShield,
  FiMail, FiPhone, FiEye, FiEyeOff, FiAlertCircle,
  FiCheckCircle, FiClock, FiInfo, FiTrash2
} from 'react-icons/fi';
import './SettingsPage.css';

const SettingsPage = () => {
  const { user, login } = useAuth();
  const fileInputRef = useRef(null);

  /* ── Profile Tab State ── */
  const [profile, setProfile] = useState({
    firstName: '', lastName: '', email: '', phone: ''
  });
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [profileSaving, setProfileSaving] = useState(false);

  /* ── Profile Image ── */
  const [imagePreview, setImagePreview] = useState(null);
  const [uploading, setUploading] = useState(false);

  /* ── Security Tab State ── */
  const [security, setSecurity] = useState({
    currentPassword: '', newPassword: '', confirmPassword: ''
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false, new: false, confirm: false
  });
  const [securityMsg, setSecurityMsg] = useState({ type: '', text: '' });
  const [securitySaving, setSecuritySaving] = useState(false);
  const [loginHistory, setLoginHistory] = useState(null);

  /* ── Fingerprint / WebAuthn State ── */
  const [credentials, setCredentials] = useState([]);
  const [fpMsg, setFpMsg] = useState({ type: '', text: '' });
  const [fpLoading, setFpLoading] = useState(false);

  /* ── Tab State ── */
  const [activeTab, setActiveTab] = useState('profile');

  /* ── Initialize ── */
  useEffect(() => {
    if (user) {
      setProfile({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phone: user.phone || ''
      });
      if (user.profileImage) {
        // Build full URL for profile image
        const apiBase = import.meta.env.VITE_API_URL?.replace('/api', '') || '';
        setImagePreview(user.profileImage.startsWith('http') ? user.profileImage : `${apiBase}/${user.profileImage}`);
      }
    }
    // Fetch login history
    authAPI.getLoginHistory().then(res => {
      setLoginHistory(res.data.data);
    }).catch(() => {});
    // Fetch WebAuthn credentials
    webauthnAPI.getCredentials().then(res => {
      setCredentials(res.data.data || []);
    }).catch(() => {});
  }, [user]);

  /* ── Register Fingerprint ── */
  const handleRegisterFingerprint = async () => {
    setFpMsg({ type: '', text: '' });
    setFpLoading(true);
    try {
      const optionsRes = await webauthnAPI.registerOptions();
      const regResp = await startRegistration({ optionsJSON: optionsRes.data.data });
      await webauthnAPI.registerVerify(regResp);
      setFpMsg({ type: 'success', text: 'Fingerprint registered successfully!' });
      // Refresh credential list
      const creds = await webauthnAPI.getCredentials();
      setCredentials(creds.data.data || []);
    } catch (err) {
      let msg = 'Failed to register fingerprint.';
      if (err.name === 'NotAllowedError') msg = 'Registration was cancelled or biometrics are not available on this device.';
      else if (err.name === 'InvalidStateError') msg = 'This authenticator is already registered.';
      else if (err.name === 'SecurityError') msg = 'Fingerprint only works via http://localhost or HTTPS. Please open the app at http://localhost:5175 instead of a LAN IP.';
      else msg = err.response?.data?.message || err.message || msg;
      setFpMsg({ type: 'error', text: msg });
    } finally {
      setFpLoading(false);
    }
  };

  /* ── Remove Credential ── */
  const handleRemoveCredential = async (credentialId) => {
    if (!window.confirm('Remove this fingerprint? You will no longer be able to log in with it.')) return;
    try {
      await webauthnAPI.deleteCredential(credentialId);
      setCredentials(prev => prev.filter(c => c.credentialId !== credentialId));
      setFpMsg({ type: 'success', text: 'Fingerprint removed.' });
    } catch (err) {
      setFpMsg({ type: 'error', text: err.response?.data?.message || 'Failed to remove fingerprint.' });
    }
  };

  /* ── Profile Image Upload ── */
  const handleImageSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file
    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setProfileMsg({ type: 'error', text: 'Please select a valid image (JPEG, PNG, GIF, or WebP)' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileMsg({ type: 'error', text: 'Image must be smaller than 5MB' });
      return;
    }

    // Preview
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);

    // Upload
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('profileImage', file);
      const res = await authAPI.uploadProfileImage(formData);
      localStorage.setItem('bogu_user', JSON.stringify(res.data.data));
      setProfileMsg({ type: 'success', text: 'Profile picture updated!' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: err.response?.data?.message || 'Failed to upload image' });
    } finally {
      setUploading(false);
    }
  };

  /* ── Profile Update ── */
  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileMsg({ type: '', text: '' });

    if (!profile.firstName.trim() || !profile.lastName.trim()) {
      setProfileMsg({ type: 'error', text: 'First name and last name are required' });
      return;
    }

    setProfileSaving(true);
    try {
      const res = await authAPI.updateProfile(profile);
      localStorage.setItem('bogu_user', JSON.stringify(res.data.data));
      setProfileMsg({ type: 'success', text: 'Profile updated successfully!' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: err.response?.data?.message || 'Failed to update profile' });
    } finally {
      setProfileSaving(false);
    }
  };

  /* ── Security Update ── */
  const handleSecuritySave = async (e) => {
    e.preventDefault();
    setSecurityMsg({ type: '', text: '' });

    if (!security.currentPassword) {
      setSecurityMsg({ type: 'error', text: 'Please enter your current password' });
      return;
    }
    if (security.newPassword.length < 6) {
      setSecurityMsg({ type: 'error', text: 'New password must be at least 6 characters' });
      return;
    }
    if (security.newPassword !== security.confirmPassword) {
      setSecurityMsg({ type: 'error', text: 'New password and confirmation do not match' });
      return;
    }

    setSecuritySaving(true);
    try {
      const res = await authAPI.updateSecurity(security);
      // Update token
      if (res.data.data?.token) {
        localStorage.setItem('bogu_token', res.data.data.token);
      }
      setSecurity({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setSecurityMsg({ type: 'success', text: 'Password changed successfully!' });
    } catch (err) {
      setSecurityMsg({ type: 'error', text: err.response?.data?.message || 'Failed to update password' });
    } finally {
      setSecuritySaving(false);
    }
  };

  /* ── Password strength ── */
  const getPasswordStrength = (pass) => {
    if (!pass) return { level: 0, label: '', color: '' };
    let score = 0;
    if (pass.length >= 6) score++;
    if (pass.length >= 10) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;

    if (score <= 1) return { level: 1, label: 'Weak', color: '#ef4444' };
    if (score <= 2) return { level: 2, label: 'Fair', color: '#f97316' };
    if (score <= 3) return { level: 3, label: 'Good', color: '#eab308' };
    if (score <= 4) return { level: 4, label: 'Strong', color: '#22c55e' };
    return { level: 5, label: 'Very Strong', color: '#16a34a' };
  };

  const pwStrength = getPasswordStrength(security.newPassword);

  return (
    <div className="settings-page slide-up">
      <h1 className="dash-page-title">⚙️ Settings</h1>
      <p className="dash-page-subtitle">Manage your profile and security</p>

      {/* Tabs */}
      <div className="settings-tabs">
        <button
          className={`settings-tab ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          <FiUser /> Profile
        </button>
        <button
          className={`settings-tab ${activeTab === 'security' ? 'active' : ''}`}
          onClick={() => setActiveTab('security')}
        >
          <FiShield /> Security
        </button>
      </div>

      {/* ═══ PROFILE TAB ═══ */}
      {activeTab === 'profile' && (
        <div className="settings-content fade-in">
          {/* Profile Picture Section */}
          <div className="settings-card">
            <div className="settings-card-header">
              <h3><FiCamera /> Profile Picture</h3>
            </div>
            <div className="profile-image-section">
              <div className="profile-image-wrap" onClick={() => fileInputRef.current?.click()}>
                {imagePreview ? (
                  <img src={imagePreview} alt="Profile" className="profile-image" />
                ) : (
                  <div className="profile-image-placeholder">
                    <span>{user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}</span>
                  </div>
                )}
                <div className="profile-image-overlay">
                  <FiCamera />
                  <span>{uploading ? 'Uploading...' : 'Change'}</span>
                </div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                onChange={handleImageSelect}
                style={{ display: 'none' }}
              />
              <div className="profile-image-info">
                <h4>{user?.firstName} {user?.lastName}</h4>
                <p className="role-badge">{user?.role?.replace('_', ' ')}</p>
                <p className="dept-text">{user?.department}</p>
                <span className="image-hint">Click the photo to change. Max 5MB. Supports JPEG, PNG, GIF, WebP.</span>
              </div>
            </div>
          </div>

          {/* Profile Info Section */}
          <div className="settings-card">
            <div className="settings-card-header">
              <h3><FiUser /> Personal Information</h3>
            </div>

            {profileMsg.text && (
              <div className={`settings-msg ${profileMsg.type}`}>
                {profileMsg.type === 'error' ? <FiAlertCircle /> : <FiCheckCircle />}
                {profileMsg.text}
              </div>
            )}

            <form onSubmit={handleProfileSave}>
              <div className="settings-form-grid">
                <div className="form-group">
                  <label><FiUser /> First Name</label>
                  <input type="text" value={profile.firstName} onChange={(e) => setProfile({...profile, firstName: e.target.value})} required />
                </div>
                <div className="form-group">
                  <label><FiUser /> Last Name</label>
                  <input type="text" value={profile.lastName} onChange={(e) => setProfile({...profile, lastName: e.target.value})} required />
                </div>
                <div className="form-group">
                  <label><FiMail /> Email</label>
                  <input type="email" value={profile.email} onChange={(e) => setProfile({...profile, email: e.target.value})} />
                </div>
                <div className="form-group">
                  <label><FiPhone /> Phone</label>
                  <input type="tel" value={profile.phone} onChange={(e) => setProfile({...profile, phone: e.target.value})} />
                </div>
              </div>
              <div className="settings-form-actions">
                <button type="submit" className="dash-btn dash-btn-primary" disabled={profileSaving}>
                  <FiSave /> {profileSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══ SECURITY TAB ═══ */}
      {activeTab === 'security' && (
        <div className="settings-content fade-in">
          {/* Login Activity */}
          <div className="settings-card">
            <div className="settings-card-header">
              <h3><FiClock /> Login Activity</h3>
            </div>
            <div className="security-info-grid">
              <div className="security-info-item">
                <span className="security-info-label">Last Login</span>
                <span className="security-info-value">
                  {loginHistory?.lastLogin ? new Date(loginHistory.lastLogin).toLocaleString() : 'N/A'}
                </span>
              </div>
              <div className="security-info-item">
                <span className="security-info-label">Account Created</span>
                <span className="security-info-value">
                  {loginHistory?.accountCreated ? new Date(loginHistory.accountCreated).toLocaleDateString() : 'N/A'}
                </span>
              </div>
              <div className="security-info-item">
                <span className="security-info-label">Role</span>
                <span className="security-info-value" style={{ textTransform: 'capitalize' }}>
                  {user?.role?.replace('_', ' ')}
                </span>
              </div>
              <div className="security-info-item">
                <span className="security-info-label">Account Status</span>
                <span className="security-info-value">
                  <span className="status-badge active" style={{ fontSize: '12px' }}>Active</span>
                </span>
              </div>
            </div>
          </div>

          {/* Change Password */}
          <div className="settings-card">
            <div className="settings-card-header">
              <h3><FiLock /> Change Password</h3>
            </div>

            {securityMsg.text && (
              <div className={`settings-msg ${securityMsg.type}`}>
                {securityMsg.type === 'error' ? <FiAlertCircle /> : <FiCheckCircle />}
                {securityMsg.text}
              </div>
            )}

            <form onSubmit={handleSecuritySave}>
              <div className="settings-form-stack">
                <div className="form-group">
                  <label><FiLock /> Current Password</label>
                  <div className="password-input-wrap">
                    <input
                      type={showPasswords.current ? 'text' : 'password'}
                      value={security.currentPassword}
                      onChange={(e) => setSecurity({...security, currentPassword: e.target.value})}
                      placeholder="Enter your current password"
                      required
                    />
                    <button type="button" className="password-toggle" onClick={() => setShowPasswords({...showPasswords, current: !showPasswords.current})}>
                      {showPasswords.current ? <FiEyeOff /> : <FiEye />}
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label><FiLock /> New Password</label>
                  <div className="password-input-wrap">
                    <input
                      type={showPasswords.new ? 'text' : 'password'}
                      value={security.newPassword}
                      onChange={(e) => setSecurity({...security, newPassword: e.target.value})}
                      placeholder="Enter new password (min 6 chars)"
                      required
                      minLength={6}
                    />
                    <button type="button" className="password-toggle" onClick={() => setShowPasswords({...showPasswords, new: !showPasswords.new})}>
                      {showPasswords.new ? <FiEyeOff /> : <FiEye />}
                    </button>
                  </div>
                  {security.newPassword && (
                    <div className="password-strength">
                      <div className="strength-bars">
                        {[1,2,3,4,5].map(i => (
                          <div key={i} className={`strength-bar ${i <= pwStrength.level ? 'filled' : ''}`} style={{ backgroundColor: i <= pwStrength.level ? pwStrength.color : undefined }} />
                        ))}
                      </div>
                      <span style={{ color: pwStrength.color, fontSize: '12px', fontWeight: 600 }}>{pwStrength.label}</span>
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label><FiLock /> Confirm New Password</label>
                  <div className="password-input-wrap">
                    <input
                      type={showPasswords.confirm ? 'text' : 'password'}
                      value={security.confirmPassword}
                      onChange={(e) => setSecurity({...security, confirmPassword: e.target.value})}
                      placeholder="Confirm your new password"
                      required
                    />
                    <button type="button" className="password-toggle" onClick={() => setShowPasswords({...showPasswords, confirm: !showPasswords.confirm})}>
                      {showPasswords.confirm ? <FiEyeOff /> : <FiEye />}
                    </button>
                  </div>
                  {security.confirmPassword && security.newPassword !== security.confirmPassword && (
                    <span className="form-hint" style={{ color: '#ef4444' }}>Passwords do not match</span>
                  )}
                  {security.confirmPassword && security.newPassword === security.confirmPassword && security.confirmPassword.length >= 6 && (
                    <span className="form-hint" style={{ color: '#22c55e' }}><FiCheckCircle /> Passwords match</span>
                  )}
                </div>
              </div>

              <div className="security-tips">
                <div className="security-tip-header"><FiInfo /> Password Tips</div>
                <ul>
                  <li>Use at least 6 characters</li>
                  <li>Include uppercase and lowercase letters</li>
                  <li>Add numbers and special characters for extra strength</li>
                  <li>Don't reuse passwords from other services</li>
                </ul>
              </div>

              <div className="settings-form-actions">
                <button type="submit" className="dash-btn dash-btn-primary" disabled={securitySaving}>
                  <FiShield /> {securitySaving ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>

          {/* Fingerprint / Biometric */}
          <div className="settings-card">
            <div className="settings-card-header">
              <h3>🔒 Fingerprint / Biometric Login</h3>
            </div>
            <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '14px', marginBottom: '16px' }}>
              Register your fingerprint or Face ID for quick, passwordless sign-in. Your device must support biometric authentication (fingerprint sensor, Face ID, or Windows Hello).
            </p>

            {fpMsg.text && (
              <div className={`settings-msg ${fpMsg.type}`}>
                {fpMsg.type === 'error' ? <FiAlertCircle /> : <FiCheckCircle />}
                {fpMsg.text}
              </div>
            )}

            {credentials.length > 0 && (
              <div className="fp-credentials-list">
                {credentials.map((cred, idx) => (
                  <div key={cred.credentialId} className="fp-credential-item">
                    <div className="fp-credential-info">
                      <span className="fp-credential-name">🔑 Fingerprint {idx + 1}</span>
                      <span className="fp-credential-date">
                        Registered {cred.createdAt ? new Date(cred.createdAt).toLocaleDateString() : 'N/A'}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="dash-btn dash-btn-danger"
                      style={{ padding: '6px 12px', fontSize: '12px' }}
                      onClick={() => handleRemoveCredential(cred.credentialId)}
                    >
                      <FiTrash2 /> Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="settings-form-actions" style={{ marginTop: credentials.length > 0 ? '12px' : '0' }}>
              <button
                type="button"
                className="dash-btn dash-btn-primary"
                onClick={handleRegisterFingerprint}
                disabled={fpLoading}
                style={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)' }}
              >
                {fpLoading ? 'Registering...' : (<>🔒 {credentials.length > 0 ? 'Add Another Fingerprint' : 'Register Fingerprint'}</>)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsPage;
