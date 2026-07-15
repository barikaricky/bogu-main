import mongoose from 'mongoose';

const labTestSchema = new mongoose.Schema({
  // Reference
  testId: { type: String, unique: true }, // Auto-generated: LT-2026-0001
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  
  // Test Details
  testCategory: {
    type: String,
    enum: [
      'fbc_serology_female',
      'fbc_serology_children',
      'fbc_men',
      'serology_forum',
      'culture_women',
      'other'
    ],
    required: true
  },
  testName: { type: String, required: true },
  testDescription: { type: String },
  
  // Sample
  sampleType: {
    type: [{ type: String, enum: ['blood', 'urine', 'stool', 'semen', 'swab', 'other'] }],
    default: ['blood']
  },
  sampleCollectedAt: { type: Date },
  sampleCollectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
  
  // Results
  results: [{
    parameter: { type: String },
    value: { type: String },
    unit: { type: String },
    referenceRange: { type: String },
    status: { type: String, default: '' }
  }],
  resultNotes: { type: String },
  resultSummary: { type: String },
  
  // Status tracking
  status: {
    type: String,
    enum: ['pending', 'sample_collected', 'processing', 'completed', 'cancelled'],
    default: 'pending'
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
  orderedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
  processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
  
  // Dates
  orderedAt: { type: Date, default: Date.now },
  completedAt: { type: Date },
  
  // Report
  reportGenerated: { type: Boolean, default: false },
  reportUrl: { type: String },
  
  // Attachments
  attachments: [{ type: String }],
}, { timestamps: true });

// Auto-generate testId
labTestSchema.pre('save', async function(next) {
  if (!this.testId) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('LabTest').countDocuments();
    this.testId = `LT-${year}-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

const LabTest = mongoose.model('LabTest', labTestSchema);
export default LabTest;
