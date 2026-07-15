import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const staffSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6 },
  phone: { type: String, default: '' },
  googleId: { type: String, default: null, index: true },
  role: {
    type: String,
    enum: ['admin', 'lab_technician', 'sonographer', 'receptionist', 'pharmacist'],
    default: 'receptionist'
  },
  department: {
    type: String,
    enum: ['laboratory', 'ultrasound', 'pharmacy', 'reception', 'administration'],
    default: 'reception'
  },
  isActive: { type: Boolean, default: true },
  profileImage: { type: String, default: '' },
  lastLogin: { type: Date },
  resetCode:       { type: String, default: null },
  resetCodeExpiry: { type: Date,   default: null },

  // WebAuthn / Fingerprint credentials
  webauthnCredentials: [{
    credentialId: { type: String, required: true },
    publicKey: { type: String, required: true },
    counter: { type: Number, default: 0 },
    transports: [{ type: String }],
    createdAt: { type: Date, default: Date.now },
  }],
  currentChallenge: { type: String, default: null },
}, { timestamps: true });

// Hash password before saving
staffSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password method
staffSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Remove password from JSON output
staffSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

const Staff = mongoose.model('Staff', staffSchema);
export default Staff;
