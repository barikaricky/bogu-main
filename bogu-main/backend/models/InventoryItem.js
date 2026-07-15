import mongoose from 'mongoose';

const inventoryItemSchema = new mongoose.Schema({
  itemId: { type: String, unique: true },
  name: { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: ['reagent', 'consumable', 'equipment', 'ppe', 'stationery', 'other'],
    required: true,
  },
  description: { type: String },
  currentStock: { type: Number, default: 0, min: 0 },
  minStockLevel: { type: Number, default: 5, min: 0 },
  unit: { type: String, default: 'pieces' }, // pieces, bottles, packs, litres, etc.
  costPerUnit: { type: Number, default: 0 },
  supplier: { type: String },
  expiryDate: { type: Date },
  location: { type: String }, // shelf / storage area
  status: { type: String, enum: ['active', 'discontinued'], default: 'active' },
  addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
}, { timestamps: true });

// Auto-generate itemId
inventoryItemSchema.pre('save', async function (next) {
  if (!this.itemId) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('InventoryItem').countDocuments();
    this.itemId = `INV-${year}-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

const InventoryItem = mongoose.model('InventoryItem', inventoryItemSchema);
export default InventoryItem;
