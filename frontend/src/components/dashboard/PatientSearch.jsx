import { useState, useEffect, useRef } from 'react';
import { patientAPI } from '../../services/api';
import { FiSearch, FiUserPlus, FiX, FiCheck, FiUser } from 'react-icons/fi';

/**
 * Smart Patient Search Component
 * - Auto-searches database as user types
 * - Shows matching patients
 * - Allows inline creation of new patient if not found
 * - Each patient has a unique ID number
 */
const PatientSearch = ({ value, onSelect, placeholder = 'Search patient by name, ID, or phone...' }) => {
  const [search, setSearch] = useState('');
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [createForm, setCreateForm] = useState({
    firstName: '', lastName: '', phone: '', email: '',
    gender: 'male', dateOfBirth: '', idNumber: '', address: ''
  });
  const [creating, setCreating] = useState(false);
  const wrapperRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClick = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setShowDropdown(false);
        setShowCreateForm(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Set display text if value is passed (edit mode)
  useEffect(() => {
    if (value && typeof value === 'object' && value.firstName) {
      setSearch(`${value.firstName} ${value.lastName} (${value.patientId})`);
      setSelectedPatient(value);
    }
  }, [value]);

  // Auto-search when user types
  useEffect(() => {
    if (search.length >= 2 && !search.includes('(')) {
      setLoading(true);
      const timer = setTimeout(async () => {
        try {
          const res = await patientAPI.getAll({ search, limit: 8 });
          setPatients(res.data.data || []);
          setShowDropdown(true);
        } catch {
          setPatients([]);
        } finally {
          setLoading(false);
        }
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setPatients([]);
      if (search.length < 2) setShowDropdown(false);
    }
  }, [search]);

  const handleSelectPatient = (patient) => {
    setSelectedPatient(patient);
    setSearch(`${patient.firstName} ${patient.lastName} (${patient.patientId})`);
    setShowDropdown(false);
    setShowCreateForm(false);
    onSelect(patient._id, patient);
  };

  const handleClear = () => {
    setSearch('');
    setSelectedPatient(null);
    setPatients([]);
    onSelect('', null);
  };

  const handleCreatePatient = async (e) => {
    e.preventDefault();
    if (!createForm.firstName || !createForm.lastName || !createForm.phone) {
      alert('First name, last name, and phone are required');
      return;
    }
    setCreating(true);
    try {
      const res = await patientAPI.create(createForm);
      const newPatient = res.data.data;
      handleSelectPatient(newPatient);
      setShowCreateForm(false);
      setCreateForm({ firstName: '', lastName: '', phone: '', email: '', gender: 'male', dateOfBirth: '', idNumber: '', address: '' });
    } catch (err) {
      alert(err.response?.data?.message || 'Error creating patient');
    } finally {
      setCreating(false);
    }
  };

  const openCreateForm = () => {
    // Pre-fill with search text
    const parts = search.trim().split(' ');
    setCreateForm(prev => ({
      ...prev,
      firstName: parts[0] || '',
      lastName: parts.slice(1).join(' ') || ''
    }));
    setShowCreateForm(true);
    setShowDropdown(false);
  };

  return (
    <div className="patient-search-wrap" ref={wrapperRef}>
      <div className="patient-search-input-wrap">
        <FiSearch className="patient-search-icon" />
        <input
          type="text"
          placeholder={placeholder}
          value={search}
          onChange={(e) => { setSearch(e.target.value); setSelectedPatient(null); }}
          onFocus={() => { if (patients.length > 0) setShowDropdown(true); }}
          className="patient-search-input"
        />
        {selectedPatient && (
          <button type="button" className="patient-search-clear" onClick={handleClear}><FiX /></button>
        )}
        {selectedPatient && (
          <span className="patient-search-check"><FiCheck /></span>
        )}
      </div>

      {/* Dropdown Results */}
      {showDropdown && !showCreateForm && (
        <div className="patient-search-dropdown">
          {loading && (
            <div className="patient-search-loading">
              <div className="dash-loading-spinner" style={{ width: '20px', height: '20px', borderWidth: '2px' }}></div>
              <span>Searching...</span>
            </div>
          )}
          {!loading && patients.length > 0 && (
            <>
              <div className="patient-search-hint">
                <FiUser /> {patients.length} patient{patients.length > 1 ? 's' : ''} found
              </div>
              {patients.map(p => (
                <div key={p._id} className="patient-search-item" onClick={() => handleSelectPatient(p)}>
                  <div className="patient-search-avatar">
                    {p.firstName?.charAt(0)}{p.lastName?.charAt(0)}
                  </div>
                  <div className="patient-search-details">
                    <strong>{p.firstName} {p.lastName}</strong>
                    <span>{p.patientId} • {p.phone || 'No phone'}</span>
                  </div>
                  {p.gender && (
                    <span className="patient-search-tag">{p.gender}</span>
                  )}
                </div>
              ))}
            </>
          )}
          {!loading && patients.length === 0 && search.length >= 2 && (
            <div className="patient-search-empty">
              <p>No patient found for "<strong>{search}</strong>"</p>
            </div>
          )}
          <button type="button" className="patient-search-create-btn" onClick={openCreateForm}>
            <FiUserPlus /> Create New Patient
          </button>
        </div>
      )}

      {/* Inline Create Form */}
      {showCreateForm && (
        <div className="patient-search-dropdown patient-create-form">
          <div className="patient-create-header">
            <h4><FiUserPlus /> Quick Create Patient</h4>
            <button type="button" onClick={() => setShowCreateForm(false)}><FiX /></button>
          </div>
          <form onSubmit={handleCreatePatient}>
            <div className="patient-create-grid">
              <div className="patient-create-field">
                <label>First Name *</label>
                <input type="text" value={createForm.firstName} onChange={(e) => setCreateForm({...createForm, firstName: e.target.value})} required placeholder="First name" />
              </div>
              <div className="patient-create-field">
                <label>Last Name *</label>
                <input type="text" value={createForm.lastName} onChange={(e) => setCreateForm({...createForm, lastName: e.target.value})} required placeholder="Last name" />
              </div>
              <div className="patient-create-field">
                <label>Phone *</label>
                <input type="tel" value={createForm.phone} onChange={(e) => setCreateForm({...createForm, phone: e.target.value})} required placeholder="Phone number" />
              </div>
              <div className="patient-create-field">
                <label>Gender</label>
                <select value={createForm.gender} onChange={(e) => setCreateForm({...createForm, gender: e.target.value})}>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
              <div className="patient-create-field">
                <label>ID Number</label>
                <input type="text" value={createForm.idNumber} onChange={(e) => setCreateForm({...createForm, idNumber: e.target.value})} placeholder="National ID / Passport" />
              </div>
              <div className="patient-create-field">
                <label>Date of Birth</label>
                <input type="date" value={createForm.dateOfBirth} onChange={(e) => setCreateForm({...createForm, dateOfBirth: e.target.value})} />
              </div>
            </div>
            <div className="patient-create-actions">
              <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={() => setShowCreateForm(false)}>Cancel</button>
              <button type="submit" className="dash-btn dash-btn-primary dash-btn-sm" disabled={creating}>
                {creating ? 'Creating...' : 'Create & Select Patient'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default PatientSearch;
