import mongoose from 'mongoose';

const stockMovementSchema = new mongoose.Schema({
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
  type: {
    type: String,
    enum: ['restock', 'usage', 'expired', 'adjustment', 'return'],
    required: true,
  },
  quantity: { type: Number, required: true }, // positive for restock/return, negative for usage/expired
  previousStock: { type: Number },
  newStock: { type: Number },
  reason: { type: String },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', required: true },
}, { timestamps: true });

const StockMovement = mongoose.model('StockMovement', stockMovementSchema);
export default StockMovement;
