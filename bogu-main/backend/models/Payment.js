import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  paymentId: { type: String, unique: true }, // PAY-2026-0001
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },

  // What this payment is for
  relatedService: { type: mongoose.Schema.Types.ObjectId, refPath: 'serviceModel' },
  serviceModel: { type: String, enum: ['LabTest', 'ScanRecord'] },

  // Amount
  amount: { type: Number, required: true, min: 0 },
  paymentMethod: {
    type: String,
    enum: ['cash', 'card', 'bank_transfer', 'mobile_money', 'insurance'],
    required: true,
  },

  // Receipt
  receiptNumber: { type: String },
  notes: { type: String },

  // Staff
  receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', required: true },
}, { timestamps: true });

// Auto-generate paymentId
paymentSchema.pre('save', async function (next) {
  if (!this.paymentId) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('Payment').countDocuments();
    this.paymentId = `PAY-${year}-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

const Payment = mongoose.model('Payment', paymentSchema);
export default Payment;
