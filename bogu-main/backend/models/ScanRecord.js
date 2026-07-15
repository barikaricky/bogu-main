import mongoose from 'mongoose';

const scanRecordSchema = new mongoose.Schema({
  // Reference
  scanId: { type: String, unique: true }, // Auto-generated: SC-2026-0001
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  
  // Scan Details
  scanType: {
    type: String,
    enum: [
      'abdominal_pelvic', 'obstetric', 'pelvic', 'abdominal', 'follicular_tracking',
      'breast', 'thyroid', 'prostate', 'kidney', 'liver', 'other'
    ],
    required: true
  },
  scanName: { type: String, required: true },
  indication: { type: String }, // Reason for scan
  
  // Clinical Info (for obstetric)
  gestationalAge: { type: String },
  lmp: { type: Date }, // Last menstrual period
  edd: { type: Date }, // Estimated due date
  
  // Findings
  findings: { type: String },
  measurements: [{
    parameter: { type: String },
    value: { type: String },
    unit: { type: String },
    normalRange: { type: String }
  }],
  impression: { type: String },
  recommendation: { type: String },
  
  // Images
  scanImages: [{ type: String }], // URLs to uploaded scan images
  
  // Status
  status: {
    type: String,
    enum: ['scheduled', 'in_progress', 'completed', 'cancelled'],
    default: 'scheduled'
  },
  priority: {
    type: String,
    enum: ['routine', 'urgent', 'emergency'],
    default: 'routine'
  },
  
  // Financial
  price: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  discountReason: { type: String },
  paymentStatus: {
    type: String,
    enum: ['unpaid', 'partial', 'paid'],
    default: 'unpaid'
  },
  amountPaid: { type: Number, default: 0 },
  
  // Staff
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
  
  // Dates
  scheduledAt: { type: Date },
  performedAt: { type: Date },
  completedAt: { type: Date },
  
  // Report
  reportGenerated: { type: Boolean, default: false },
  reportUrl: { type: String },
}, { timestamps: true });

// Auto-generate scanId
scanRecordSchema.pre('save', async function(next) {
  if (!this.scanId) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('ScanRecord').countDocuments();
    this.scanId = `SC-${year}-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

const ScanRecord = mongoose.model('ScanRecord', scanRecordSchema);
export default ScanRecord;
