import mongoose from 'mongoose';

const invoiceItemSchema = new mongoose.Schema({
  description: { type: String, required: true },
  serviceRef: { type: mongoose.Schema.Types.ObjectId, refPath: 'items.serviceModel' },
  serviceModel: { type: String, enum: ['LabTest', 'ScanRecord'] },
  quantity: { type: Number, default: 1 },
  unitPrice: { type: Number, required: true, min: 0 },
  total: { type: Number, required: true, min: 0 },
}, { _id: true });

const invoiceSchema = new mongoose.Schema({
  invoiceId: { type: String, unique: true }, // INV-2026-0001
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },

  items: [invoiceItemSchema],
  subtotal: { type: Number, required: true, min: 0 },
  discount: { type: Number, default: 0, min: 0 },
  discountType: { type: String, enum: ['fixed', 'percentage'], default: 'fixed' },
  tax: { type: Number, default: 0, min: 0 },
  grandTotal: { type: Number, required: true, min: 0 },

  status: {
    type: String,
    enum: ['draft', 'sent', 'paid', 'partial', 'overdue', 'cancelled'],
    default: 'draft',
  },
  dueDate: { type: Date },
  paidAmount: { type: Number, default: 0, min: 0 },
  payments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Payment' }],

  notes: { type: String },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', required: true },
}, { timestamps: true });

// Auto-generate invoiceId
invoiceSchema.pre('save', async function (next) {
  if (!this.invoiceId) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('Invoice').countDocuments();
    this.invoiceId = `INV-${year}-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

const Invoice = mongoose.model('Invoice', invoiceSchema);
export default Invoice;
