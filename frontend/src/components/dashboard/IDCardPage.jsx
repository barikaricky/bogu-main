import { useState, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { FiCreditCard, FiCamera, FiUser, FiDownload, FiAward, FiMail, FiBriefcase } from 'react-icons/fi';
import { generateIDCard, saveStaffPhoto, getStaffPhoto } from './IDCardGenerator';
import './IDCardPage.css';

const IDCardPage = () => {
  const { user } = useAuth();
  const photoInputRef = useRef(null);
  const [photo, setPhoto] = useState(() => getStaffPhoto(user?._id));
  const [uploading, setUploading] = useState(false);

  const fullName = `${user?.firstName || ''} ${user?.lastName || ''}`.trim();
  const role = (user?.role || 'Staff').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  const dept = (user?.department || '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  const staffId = user?._id ? user._id.slice(-8).toUpperCase() : 'N/A';

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      saveStaffPhoto(user._id, dataUrl);
      setPhoto(dataUrl);
      setUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const handlePrint = () => {
    generateIDCard(user);
  };

  return (
    <div className="idp-page fade-in">
      {/* hidden file input */}
      <input
        type="file"
        accept="image/*"
        ref={photoInputRef}
        style={{ display: 'none' }}
        onChange={handlePhotoUpload}
      />

      {/* Page header */}
      <div className="idp-header">
        <div className="idp-header-icon">
          <FiCreditCard size={22} />
        </div>
        <div>
          <h1 className="idp-title">My Staff ID Card</h1>
          <p className="idp-subtitle">Your official BOGU Diagnostics identification</p>
        </div>
      </div>

      <div className="idp-layout">

        {/* ── Card Preview ── */}
        <div className="idp-card-wrap">
          <div className="idp-card">
            {/* Card top band */}
            <div className="idp-card-top">
              <div className="idp-card-logo-row">
                <div className="idp-card-logo-dot"></div>
                <span className="idp-card-org">BOGU Diagnostics</span>
                <div className="idp-card-logo-dot small"></div>
              </div>
              <div className="idp-card-type-label">Staff Identification Card</div>
            </div>

            {/* Card body */}
            <div className="idp-card-body">
              {/* Photo */}
              <div className="idp-card-photo-section">
                <div className="idp-card-photo-ring">
                  {photo
                    ? <img src={photo} alt={fullName} className="idp-card-photo-img" />
                    : <div className="idp-card-photo-ph"><FiUser size={36} /></div>
                  }
                </div>
                <button
                  className="idp-card-photo-badge"
                  onClick={() => photoInputRef.current?.click()}
                  title="Upload photo"
                >
                  <FiCamera size={13} />
                </button>
              </div>

              {/* Info */}
              <div className="idp-card-info">
                <div className="idp-card-name">{fullName || 'Your Name'}</div>
                <div className="idp-card-role">{role}</div>
                {dept && <div className="idp-card-dept">{dept}</div>}

                <div className="idp-card-divider"></div>

                <div className="idp-card-meta">
                  <div className="idp-card-meta-row">
                    <span className="idp-card-meta-label">ID</span>
                    <span className="idp-card-meta-value idp-card-id">{staffId}</span>
                  </div>
                  {user?.email && (
                    <div className="idp-card-meta-row">
                      <span className="idp-card-meta-label">Email</span>
                      <span className="idp-card-meta-value">{user.email}</span>
                    </div>
                  )}
                  <div className="idp-card-meta-row">
                    <span className="idp-card-meta-label">Status</span>
                    <span className={`idp-card-status ${user?.isActive !== false ? 'active' : 'inactive'}`}>
                      {user?.isActive !== false ? '● Active' : '● Inactive'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Card footer */}
            <div className="idp-card-foot">
              <span>bogudiagnostics.com</span>
              <span className="idp-card-foot-dot">•</span>
              <span>Professional Diagnostics</span>
            </div>

            {/* Decorative arc */}
            <div className="idp-card-arc"></div>
          </div>

          {/* No-photo hint */}
          {!photo && (
            <div className="idp-no-photo-hint">
              <FiCamera size={16} />
              <span>Upload your photo to complete the card</span>
            </div>
          )}
        </div>

        {/* ── Actions Panel ── */}
        <div className="idp-actions-panel">

          <div className="idp-action-card">
            <div className="idp-action-icon photo">
              <FiCamera size={22} />
            </div>
            <div className="idp-action-info">
              <h3>{photo ? 'Update Your Photo' : 'Upload Your Photo'}</h3>
              <p>{photo ? 'Replace your current ID photo with a new one.' : 'Add a professional photo to appear on your ID card.'}</p>
            </div>
            <button
              className="idp-btn idp-btn-secondary"
              onClick={() => photoInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? 'Uploading…' : photo ? 'Change Photo' : 'Upload Photo'}
            </button>
          </div>

          <div className={`idp-action-card ${!photo ? 'idp-action-card--disabled' : ''}`}>
            <div className="idp-action-icon print">
              <FiDownload size={22} />
            </div>
            <div className="idp-action-info">
              <h3>Print / Save ID Card</h3>
              <p>{photo ? 'Open a print-ready version of your ID card.' : 'Upload a photo first to generate your card.'}</p>
            </div>
            <button
              className="idp-btn idp-btn-primary"
              onClick={handlePrint}
              disabled={!photo}
            >
              <FiDownload size={15} /> Generate Card
            </button>
          </div>

          {/* Staff details summary */}
          <div className="idp-info-summary">
            <h4 className="idp-info-summary-title">
              <FiAward size={15} /> Your Staff Profile
            </h4>
            <div className="idp-info-rows">
              <div className="idp-info-row">
                <FiUser size={14} />
                <span className="idp-info-label">Full Name</span>
                <span className="idp-info-value">{fullName}</span>
              </div>
              <div className="idp-info-row">
                <FiBriefcase size={14} />
                <span className="idp-info-label">Role</span>
                <span className="idp-info-value">{role}</span>
              </div>
              {dept && (
                <div className="idp-info-row">
                  <FiBriefcase size={14} />
                  <span className="idp-info-label">Department</span>
                  <span className="idp-info-value">{dept}</span>
                </div>
              )}
              {user?.email && (
                <div className="idp-info-row">
                  <FiMail size={14} />
                  <span className="idp-info-label">Email</span>
                  <span className="idp-info-value">{user.email}</span>
                </div>
              )}
              <div className="idp-info-row">
                <FiCreditCard size={14} />
                <span className="idp-info-label">Staff ID</span>
                <span className="idp-info-value idp-info-id">{staffId}</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default IDCardPage;

