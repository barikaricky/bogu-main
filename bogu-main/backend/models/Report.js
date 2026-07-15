import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema({
  // Reference
  reportId: { type: String, unique: true }, // Auto-generated: RPT-2026-0001
  
  // Source
  reportType: {
    type: String,
    enum: ['lab_test', 'scan', 'general', 'medical_certificate'],
    required: true
  },
  labTest: { type: mongoose.Schema.Types.ObjectId, ref: 'LabTest' },
  scanRecord: { type: mongoose.Schema.Types.ObjectId, ref: 'ScanRecord' },
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  
  // Report Content
  title: { type: String, required: true },
  content: { type: String },
  summary: { type: String },
  
  // Status
  status: {
    type: String,
    enum: ['draft', 'pending_review', 'approved', 'sent', 'archived'],
    default: 'draft'
  },
  
  // Staff
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
  
  // Delivery
  deliveryMethod: {
    type: String,
    enum: ['pickup', 'email', 'whatsapp', 'print'],
    default: 'pickup'
  },
  deliveredAt: { type: Date },
  
  // File
  fileUrl: { type: String },
  
  // Public access token — allows patients to view results via QR code link
  accessToken: { type: String, unique: true, sparse: true },
  
  // Dates
  reviewedAt: { type: Date },
  approvedAt: { type: Date },
}, { timestamps: true });

// Auto-generate reportId and accessToken
reportSchema.pre('save', async function(next) {
  if (!this.reportId) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('Report').countDocuments();
    this.reportId = `RPT-${year}-${String(count + 1).padStart(4, '0')}`;
  }
  if (!this.accessToken) {
    // Generate a secure random token for public access
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let token = '';
    for (let i = 0; i < 32; i++) token += chars.charAt(Math.floor(Math.random() * chars.length));
    this.accessToken = token;
  }
  next();
});

const Report = mongoose.model('Report', reportSchema);
export default Report;
