import { useState, useEffect } from 'react';
import { patientAPI, exportAPI } from '../../services/api';
import { FiPlus, FiSearch, FiEdit2, FiTrash2, FiEye, FiX, FiUsers, FiDownload } from 'react-icons/fi';
import SuccessToast from './SuccessToast';

const PatientModal = ({ isOpen, onClose, onSave, patient }) => {
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', phone: '', dateOfBirth: '',
    gender: 'male', address: '', bloodGroup: '', genotype: '',
    allergies: '', medicalConditions: '',
    emergencyContactName: '', emergencyContactPhone: '', emergencyContactRelationship: ''
  });

  useEffect(() => {
    if (patient) {
      setForm({
        firstName: patient.firstName || '',
        lastName: patient.lastName || '',
        email: patient.email || '',
        phone: patient.phone || '',
        dateOfBirth: patient.dateOfBirth ? patient.dateOfBirth.slice(0, 10) : '',
        gender: patient.gender || 'male',
        address: patient.address || '',
        bloodGroup: patient.medicalInfo?.bloodGroup || '',
        genotype: patient.medicalInfo?.genotype || '',
        allergies: patient.medicalInfo?.allergies?.join(', ') || '',
        medicalConditions: patient.medicalInfo?.existingConditions?.join(', ') || '',
        emergencyContactName: patient.emergencyContact?.name || '',
        emergencyContactPhone: patient.emergencyContact?.phone || '',
        emergencyContactRelationship: patient.emergencyContact?.relationship || ''
      });
    } else {
      setForm({
        firstName: '', lastName: '', email: '', phone: '', dateOfBirth: '',
        gender: 'male', address: '', bloodGroup: '', genotype: '',
        allergies: '', medicalConditions: '',
        emergencyContactName: '', emergencyContactPhone: '', emergencyContactRelationship: ''
      });
    }
  }, [patient, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = {
      firstName: form.firstName,
      lastName: form.lastName,
      email: form.email,
      phone: form.phone,
      dateOfBirth: form.dateOfBirth,
      gender: form.gender,
      address: form.address,
      medicalInfo: {
        bloodGroup: form.bloodGroup,
        genotype: form.genotype,
        allergies: form.allergies ? form.allergies.split(',').map(a => a.trim()) : [],
        existingConditions: form.medicalConditions ? form.medicalConditions.split(',').map(c => c.trim()) : []
      },
      emergencyContact: {
        name: form.emergencyContactName,
        phone: form.emergencyContactPhone,
        relationship: form.emergencyContactRelationship
      }
    };
    onSave(data);
  };

  if (!isOpen) return null;

  return (
    <div className="dash-modal-overlay" onClick={onClose}>
      <div className="dash-modal" onClick={(e) => e.stopPropagation()}>
        <div className="dash-modal-header">
          <h3>{patient ? 'Edit Patient' : 'Register New Patient'}</h3>
          <button className="dash-modal-close" onClick={onClose}><FiX /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="dash-modal-body">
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
                <label>Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm({...form, email: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Phone *</label>
                <input type="tel" value={form.phone} onChange={(e) => setForm({...form, phone: e.target.value})} required />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Date of Birth</label>
                <input type="date" value={form.dateOfBirth} onChange={(e) => setForm({...form, dateOfBirth: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Gender</label>
                <select value={form.gender} onChange={(e) => setForm({...form, gender: e.target.value})}>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Address</label>
              <textarea value={form.address} onChange={(e) => setForm({...form, address: e.target.value})} rows={2} />
            </div>

            <h4 style={{ color: '#374151', fontSize: '15px', margin: '20px 0 12px', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px' }}>Medical Information</h4>
            <div className="form-row">
              <div className="form-group">
                <label>Blood Group</label>
                <select value={form.bloodGroup} onChange={(e) => setForm({...form, bloodGroup: e.target.value})}>
                  <option value="">Select</option>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Genotype</label>
                <select value={form.genotype} onChange={(e) => setForm({...form, genotype: e.target.value})}>
                  <option value="">Select</option>
                  {['AA', 'AS', 'AC', 'SS', 'SC', 'CC'].map(g => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Allergies (comma-separated)</label>
              <input type="text" value={form.allergies} onChange={(e) => setForm({...form, allergies: e.target.value})} placeholder="e.g., Penicillin, Latex" />
            </div>
            <div className="form-group">
              <label>Existing Conditions (comma-separated)</label>
              <input type="text" value={form.medicalConditions} onChange={(e) => setForm({...form, medicalConditions: e.target.value})} placeholder="e.g., Diabetes, Hypertension" />
            </div>

            <h4 style={{ color: '#374151', fontSize: '15px', margin: '20px 0 12px', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px' }}>Emergency Contact</h4>
            <div className="form-row">
              <div className="form-group">
                <label>Contact Name</label>
                <input type="text" value={form.emergencyContactName} onChange={(e) => setForm({...form, emergencyContactName: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Contact Phone</label>
                <input type="tel" value={form.emergencyContactPhone} onChange={(e) => setForm({...form, emergencyContactPhone: e.target.value})} />
              </div>
            </div>
            <div className="form-group">
              <label>Relationship</label>
              <input type="text" value={form.emergencyContactRelationship} onChange={(e) => setForm({...form, emergencyContactRelationship: e.target.value})} placeholder="e.g., Spouse, Parent, Sibling" />
            </div>
          </div>
          <div className="dash-modal-footer">
            <button type="button" className="dash-btn dash-btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="dash-btn dash-btn-primary">{patient ? 'Update Patient' : 'Register Patient'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const PatientDetail = ({ patient, onClose }) => {
  if (!patient) return null;

  return (
    <div className="dash-modal-overlay" onClick={onClose}>
      <div className="dash-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '720px' }}>
        <div className="dash-modal-header">
          <h3>Patient Details - {patient.patientId}</h3>
          <button className="dash-modal-close" onClick={onClose}><FiX /></button>
        </div>
        <div className="dash-modal-body">
          <div className="form-row">
            <div><strong>Name:</strong> {patient.firstName} {patient.lastName}</div>
            <div><strong>Gender:</strong> {patient.gender}</div>
          </div>
          <div className="form-row" style={{ marginTop: '12px' }}>
            <div><strong>Phone:</strong> {patient.phone}</div>
            <div><strong>Email:</strong> {patient.email || 'N/A'}</div>
          </div>
          <div style={{ marginTop: '12px' }}><strong>DOB:</strong> {patient.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString() : 'N/A'}</div>
          <div style={{ marginTop: '8px' }}><strong>Address:</strong> {patient.address || 'N/A'}</div>
          
          {patient.medicalInfo && (
            <>
              <h4 style={{ color: '#374151', fontSize: '15px', margin: '20px 0 8px', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px' }}>Medical Info</h4>
              <div className="form-row">
                <div><strong>Blood Group:</strong> {patient.medicalInfo.bloodGroup || 'N/A'}</div>
                <div><strong>Genotype:</strong> {patient.medicalInfo.genotype || 'N/A'}</div>
              </div>
              <div style={{ marginTop: '8px' }}><strong>Allergies:</strong> {patient.medicalInfo.allergies?.join(', ') || 'None'}</div>
              <div style={{ marginTop: '8px' }}><strong>Conditions:</strong> {patient.medicalInfo.existingConditions?.join(', ') || 'None'}</div>
            </>
          )}
          
          {patient.emergencyContact?.name && (
            <>
              <h4 style={{ color: '#374151', fontSize: '15px', margin: '20px 0 8px', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px' }}>Emergency Contact</h4>
              <div><strong>Name:</strong> {patient.emergencyContact.name} ({patient.emergencyContact.relationship})</div>
              <div style={{ marginTop: '8px' }}><strong>Phone:</strong> {patient.emergencyContact.phone}</div>
            </>
          )}
          
          <div style={{ marginTop: '16px', fontSize: '12px', color: '#9ca3af' }}>
            Registered: {new Date(patient.createdAt).toLocaleString()}
          </div>
        </div>
      </div>
    </div>
  );
};

const PatientsPage = () => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editPatient, setEditPatient] = useState(null);
  const [viewPatient, setViewPatient] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [successMsg, setSuccessMsg] = useState('');

  const fetchPatients = async (page = 1) => {
    setLoading(true);
    try {
      const res = await patientAPI.getAll({ search, page, limit: 15 });
      setPatients(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const debounce = setTimeout(() => fetchPatients(), 300);
    return () => clearTimeout(debounce);
  }, [search]);

  const handleSave = async (data) => {
    const isEdit = !!editPatient;
    try {
      if (isEdit) { await patientAPI.update(editPatient._id, data); }
      else { await patientAPI.create(data); }
      setShowModal(false);
      setEditPatient(null);
      fetchPatients();
      setSuccessMsg(isEdit ? 'Patient Updated!' : 'Patient Registered!');
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving patient');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to deactivate this patient?')) return;
    try {
      await patientAPI.delete(id);
      fetchPatients();
    } catch (err) {
      alert('Error deleting patient');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h1 className="dash-page-title">Patients</h1>
          <p className="dash-page-subtitle">{pagination.total} total patients registered</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="dash-btn" onClick={async () => { try { const { data } = await exportAPI.patients(); const url = URL.createObjectURL(data); const a = document.createElement('a'); a.href = url; a.download = 'patients.xlsx'; a.click(); URL.revokeObjectURL(url); } catch(e) { alert('Export failed'); } }} title="Export to Excel">
            <FiDownload /> Export
          </button>
          <button className="dash-btn dash-btn-primary" onClick={() => { setEditPatient(null); setShowModal(true); }}>
            <FiPlus /> New Patient
          </button>
        </div>
      </div>

      <div className="dash-toolbar">
        <div className="dash-search">
          <FiSearch className="search-icon" />
          <input
            type="text"
            placeholder="Search by name, ID, phone, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="dash-card">
        {loading ? (
          <div className="dash-loading"><div className="dash-loading-spinner"></div></div>
        ) : patients.length === 0 ? (
          <div className="dash-empty">
            <FiUsers className="dash-empty-icon" />
            <h3>No Patients Found</h3>
            <p>Start by registering a new patient</p>
          </div>
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Patient ID</th>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Gender</th>
                  <th>Blood Group</th>
                  <th>Registered</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {patients.map((p) => (
                  <tr key={p._id}>
                    <td style={{ fontWeight: 600, color: '#22c55e' }}>{p.patientId}</td>
                    <td style={{ fontWeight: 500 }}>{p.firstName} {p.lastName}</td>
                    <td>{p.phone}</td>
                    <td style={{ textTransform: 'capitalize' }}>{p.gender}</td>
                    <td>{p.medicalInfo?.bloodGroup || '—'}</td>
                    <td>{new Date(p.createdAt).toLocaleDateString()}</td>
                    <td>
                      <div className="dash-actions">
                        <button className="dash-btn dash-btn-secondary dash-btn-sm" onClick={() => setViewPatient(p)}><FiEye /></button>
                        <button className="dash-btn dash-btn-secondary dash-btn-sm" onClick={() => { setEditPatient(p); setShowModal(true); }}><FiEdit2 /></button>
                        <button className="dash-btn dash-btn-danger dash-btn-sm" onClick={() => handleDelete(p._id)}><FiTrash2 /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination.pages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', padding: '16px' }}>
            {Array.from({ length: pagination.pages }, (_, i) => (
              <button
                key={i}
                className={`dash-btn dash-btn-sm ${pagination.page === i + 1 ? 'dash-btn-primary' : 'dash-btn-secondary'}`}
                onClick={() => fetchPatients(i + 1)}
              >
                {i + 1}
              </button>
            ))}
          </div>
        )}
      </div>

      <PatientModal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setEditPatient(null); }}
        onSave={handleSave}
        patient={editPatient}
      />

      {viewPatient && <PatientDetail patient={viewPatient} onClose={() => setViewPatient(null)} />}
      {successMsg && <SuccessToast message={successMsg} subText="Patient record saved successfully." onDone={() => setSuccessMsg('')} />}
    </div>
  );
};

export default PatientsPage;
