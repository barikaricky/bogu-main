import { useState, useEffect, useRef } from 'react';
import { authAPI } from '../../services/api';
import { FiPlus, FiSearch, FiEdit2, FiX, FiSettings, FiUserCheck, FiUserX, FiCamera, FiCreditCard } from 'react-icons/fi';
import { generateIDCard, saveStaffPhoto, getStaffPhoto, hasStaffPhoto } from './IDCardGenerator';

const StaffModal = ({ isOpen, onClose, onSave, staff }) => {
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', phone: '',
    role: 'receptionist', department: 'reception',
    isActive: true
  });
  const [photoPreview, setPhotoPreview] = useState(null);
  const photoInputRef = useRef(null);

  useEffect(() => {
    if (staff) {
      setForm({
        firstName: staff.firstName || '',
        lastName: staff.lastName || '',
        email: staff.email || '',
        phone: staff.phone || '',
        role: staff.role || 'receptionist',
        department: staff.department || 'reception',
        isActive: staff.isActive !== false
      });
      setPhotoPreview(getStaffPhoto(staff._id));
    } else {
      setForm({
        firstName: '', lastName: '', email: '', phone: '',
        role: 'receptionist', department: 'reception', isActive: true
      });
      setPhotoPreview(null);
    }
  }, [staff, isOpen]);

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      setPhotoPreview(dataUrl);
      if (staff?._id) saveStaffPhoto(staff._id, dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
  };

  if (!isOpen) return null;

  return (
    <div className="dash-modal-overlay" onClick={onClose}>
      <div className="dash-modal" onClick={(e) => e.stopPropagation()}>
        <div className="dash-modal-header">
          <h3>{staff ? 'Edit Staff Member' : 'Add Staff Member'}</h3>
          <button className="dash-modal-close" onClick={onClose}><FiX /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="dash-modal-body">

            {/* ── Profile Photo ── */}
            <div className="form-group" style={{ textAlign: 'center', marginBottom: '20px' }}>
              <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '90px', height: '90px', borderRadius: '50%',
                  border: '3px solid #059669', overflow: 'hidden',
                  background: '#f0fdf4', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: '0 2px 8px rgba(5,150,105,0.2)',
                }} onClick={() => photoInputRef.current?.click()}>
                  {photoPreview
                    ? <img src={photoPreview} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <FiCamera size={28} style={{ color: '#059669' }} />
                  }
                </div>
                <button type="button"
                  onClick={() => photoInputRef.current?.click()}
                  style={{ fontSize: '12px', color: '#059669', background: 'none', border: 'none', cursor: 'pointer', fontWeight: '600' }}>
                  {photoPreview ? '🔄 Change Photo' : '📷 Upload Profile Photo'}
                </button>
                {!photoPreview && <span style={{ fontSize: '11px', color: '#9ca3af' }}>Required for ID card generation</span>}
                <input ref={photoInputRef} type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>First Name *</label>
                <input type="text" value={form.firstName} onChange={(e) => setForm({...form, firstName: e.target.value})} required />
              </div>
              <div className="form-group">
                <label>Last Name *</label>
                <input type="text" value={form.lastName} onChange={(e) => setForm({...form, lastName: e.target.value})} required />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Email *</label>
                <input type="email" value={form.email} onChange={(e) => setForm({...form, email: e.target.value})} required />
              </div>
              <div className="form-group">
                <label>Phone *</label>
                <input type="tel" value={form.phone} onChange={(e) => setForm({...form, phone: e.target.value})} required />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Role *</label>
                <select value={form.role} onChange={(e) => setForm({...form, role: e.target.value})}>
                  <option value="receptionist">Receptionist</option>
                  <option value="lab_technician">Lab Technician</option>
                  <option value="sonographer">Sonographer</option>
                  <option value="pharmacist">Pharmacist</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
              <div className="form-group">
                <label>Department *</label>
                <select value={form.department} onChange={(e) => setForm({...form, department: e.target.value})}>
                  <option value="reception">Reception</option>
                  <option value="laboratory">Laboratory</option>
                  <option value="ultrasound">Ultrasound</option>
                  <option value="pharmacy">Pharmacy</option>
                  <option value="administration">Administration</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({...form, isActive: e.target.checked})} style={{ marginRight: '8px' }} />
                Active Account
              </label>
            </div>
          </div>
          <div className="dash-modal-footer">
            <button type="button" className="dash-btn dash-btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="dash-btn dash-btn-primary">{staff ? 'Update' : 'Add Staff'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const StaffPage = () => {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editStaff, setEditStaff] = useState(null);
  const [, forceUpdate] = useState(0); // used to re-check photo status after modal closes

  const fetchStaff = async () => {
    setLoading(true);
    try {
      const res = await authAPI.getStaff();
      setStaff(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStaff(); }, []);

  const handleSave = async (data) => {
    try {
      if (editStaff) {
        await authAPI.updateStaff(editStaff._id, data);
      }
      setShowModal(false);
      setEditStaff(null);
      forceUpdate(n => n + 1); // refresh photo status badges
      fetchStaff();
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving staff');
    }
  };

  const toggleActive = async (member) => {
    try {
      await authAPI.updateStaff(member._id, { isActive: !member.isActive });
      fetchStaff();
    } catch (err) {
      alert('Error updating staff');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h1 className="dash-page-title">Staff Management</h1>
          <p className="dash-page-subtitle">{staff.length} staff members</p>
        </div>
      </div>

      <div className="dash-card">
        {loading ? (
          <div className="dash-loading"><div className="dash-loading-spinner"></div></div>
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Last Login</th>
                  <th>Photo</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {staff.map((m) => (
                  <tr key={m._id}>
                    <td style={{ fontWeight: 500 }}>{m.firstName} {m.lastName}</td>
                    <td style={{ fontSize: '13px' }}>{m.email}</td>
                    <td>{m.phone}</td>
                    <td style={{ textTransform: 'capitalize', fontSize: '13px' }}>{m.role?.replace('_', ' ')}</td>
                    <td style={{ textTransform: 'capitalize', fontSize: '13px' }}>{m.department}</td>
                    <td>
                      <span className={`status-badge ${m.isActive ? 'active' : 'inactive'}`}>
                        {m.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ fontSize: '12px', color: '#6b7280' }}>
                      {m.lastLogin ? new Date(m.lastLogin).toLocaleDateString() : 'Never'}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {hasStaffPhoto(m._id)
                        ? <div style={{ width: '34px', height: '34px', borderRadius: '50%', overflow: 'hidden', border: '2px solid #059669', margin: '0 auto' }}>
                            <img src={getStaffPhoto(m._id)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          </div>
                        : <span style={{ fontSize: '11px', color: '#9ca3af' }}>—</span>
                      }
                    </td>
                    <td>
                      <div className="dash-actions">
                        <button className="dash-btn dash-btn-secondary dash-btn-sm" title="Edit staff" onClick={() => { setEditStaff(m); setShowModal(true); }}><FiEdit2 /></button>
                        <button
                          className="dash-btn dash-btn-sm"
                          style={hasStaffPhoto(m._id) ? { background: '#059669', color: 'white', border: 'none' } : { opacity: 0.4, cursor: 'not-allowed' }}
                          onClick={() => generateIDCard(m)}
                          title={hasStaffPhoto(m._id) ? 'Generate ID Card' : 'Upload photo first to generate ID card'}
                        >
                          <FiCreditCard />
                        </button>
                        <button
                          className={`dash-btn dash-btn-sm ${m.isActive ? 'dash-btn-danger' : 'dash-btn-primary'}`}
                          onClick={() => toggleActive(m)}
                          title={m.isActive ? 'Deactivate' : 'Activate'}
                        >
                          {m.isActive ? <FiUserX /> : <FiUserCheck />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <StaffModal isOpen={showModal} onClose={() => { setShowModal(false); setEditStaff(null); }} onSave={handleSave} staff={editStaff} />
    </div>
  );
};

export default StaffPage;
