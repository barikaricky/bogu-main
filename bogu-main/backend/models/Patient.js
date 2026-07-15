import mongoose from 'mongoose';

const patientSchema = new mongoose.Schema({
  // Registration Info
  patientId: { type: String, unique: true }, // Auto-generated: BOGU-2026-0001
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  dateOfBirth: { type: Date },
  gender: { type: String, enum: ['male', 'female', 'other'], required: true },
  phone: { type: String, required: true },
  email: { type: String, trim: true, lowercase: true },
  address: { type: String },
  idNumber: { type: String, trim: true }, // National ID / Passport number - keeps patients unique
  
  // Medical Info
  bloodGroup: { type: String, enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', ''] },
  genotype: { type: String, enum: ['AA', 'AS', 'SS', 'AC', 'SC', ''] },
  allergies: [{ type: String }],
  medicalHistory: { type: String },
  
  // Emergency Contact
  emergencyContact: {
    name: { type: String },
    phone: { type: String },
    relationship: { type: String }
  },
  
  // Referral
  referredBy: {
    doctorName: { type: String },
    clinic: { type: String },
    phone: { type: String },
  },

  // Status
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  registeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
  
  // Notes
  notes: { type: String },
}, { timestamps: true });

// Auto-generate patientId before saving
patientSchema.pre('save', async function(next) {
  if (!this.patientId) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('Patient').countDocuments();
    this.patientId = `BOGU-${year}-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

const Patient = mongoose.model('Patient', patientSchema);
export default Patient;
