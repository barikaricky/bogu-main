import mongoose from 'mongoose';

const qualityControlSchema = new mongoose.Schema({
  qcId: { type: String, unique: true },
  testCategory: {
    type: String,
    enum: [
      'haematology', 'chemistry', 'microbiology', 'serology', 'urinalysis',
      'parasitology', 'blood_bank', 'hormones', 'tumour_markers', 'drug_monitoring',
      'coagulation', 'immunology', 'molecular', 'histopathology', 'cytology',
      'liver_function', 'renal_function', 'lipid_profile', 'thyroid_function',
      'electrolytes', 'blood_sugar', 'other',
    ],
    required: true,
  },
  controlLevel: { type: String, enum: ['low', 'normal', 'high'], required: true },
  parameter: { type: String, required: true, trim: true }, // e.g. "Hemoglobin", "Glucose"
  expectedMin: { type: Number, required: true },
  expectedMax: { type: Number, required: true },
  actualValue: { type: Number, required: true },
  unit: { type: String, default: '' }, // mg/dL, g/dL, etc.
  status: { type: String, enum: ['pass', 'fail', 'warning'], default: 'pass' },
  equipment: { type: mongoose.Schema.Types.ObjectId, ref: 'Equipment' },
  lotNumber: { type: String, trim: true },
  expiryDate: { type: Date },
  notes: { type: String },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', required: true },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
  controlDate: { type: Date, default: Date.now },
}, { timestamps: true });

// Auto-determine status
qualityControlSchema.pre('save', function (next) {
  if (this.actualValue < this.expectedMin || this.actualValue > this.expectedMax) {
    this.status = 'fail';
  } else {
    // Warning if within 10% of boundary
    const range = this.expectedMax - this.expectedMin;
    const margin = range * 0.1;
    if (this.actualValue < this.expectedMin + margin || this.actualValue > this.expectedMax - margin) {
      this.status = 'warning';
    } else {
      this.status = 'pass';
    }
  }
  next();
});

// Auto-generate qcId
qualityControlSchema.pre('save', async function (next) {
  if (!this.qcId) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('QualityControl').countDocuments();
    this.qcId = `QC-${year}-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

const QualityControl = mongoose.model('QualityControl', qualityControlSchema);
export default QualityControl;
