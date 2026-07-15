import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema({
  expenseId: { type: String, unique: true }, // EXP-2026-0001

  category: {
    type: String,
    enum: ['reagents', 'equipment', 'maintenance', 'utilities', 'salaries', 'rent', 'supplies', 'transport', 'other'],
    required: true,
  },
  description: { type: String, required: true },
  amount: { type: Number, required: true, min: 0 },
  vendor: { type: String },
  date: { type: Date, default: Date.now },

  receiptUrl: { type: String },
  recurring: { type: Boolean, default: false },
  recurringPeriod: { type: String, enum: ['weekly', 'monthly', 'quarterly', 'yearly'] },

  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', required: true },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
}, { timestamps: true });

// Auto-generate expenseId
expenseSchema.pre('save', async function (next) {
  if (!this.expenseId) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('Expense').countDocuments();
    this.expenseId = `EXP-${year}-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

const Expense = mongoose.model('Expense', expenseSchema);
export default Expense;
