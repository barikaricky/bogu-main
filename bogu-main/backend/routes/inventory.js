import express from 'express';
import InventoryItem from '../models/InventoryItem.js';
import StockMovement from '../models/StockMovement.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// ──── Inventory Items ────

// GET /api/inventory - List items
router.get('/', protect, async (req, res) => {
  try {
    const { category, status, lowStock, search, page = 1, limit = 25 } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { itemId: { $regex: search, $options: 'i' } },
        { supplier: { $regex: search, $options: 'i' } },
      ];
    }
    if (lowStock === 'true') {
      filter.$expr = { $lte: ['$currentStock', '$minStockLevel'] };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [items, total] = await Promise.all([
      InventoryItem.find(filter)
        .populate('addedBy', 'firstName lastName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      InventoryItem.countDocuments(filter),
    ]);

    res.json({ success: true, data: items, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/inventory - Create item (admin, lab_technician)
router.post('/', protect, authorize('admin', 'lab_technician'), async (req, res) => {
  try {
    const item = await InventoryItem.create({ ...req.body, addedBy: req.user._id });
    const populated = await InventoryItem.findById(item._id).populate('addedBy', 'firstName lastName');
    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/inventory/:id - Update item
router.put('/:id', protect, authorize('admin', 'lab_technician'), async (req, res) => {
  try {
    const item = await InventoryItem.findByIdAndUpdate(req.params.id, req.body, { new: true })
      .populate('addedBy', 'firstName lastName');
    if (!item) return res.status(404).json({ success: false, message: 'Item not found' });
    res.json({ success: true, data: item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/inventory/:id
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const item = await InventoryItem.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Item not found' });
    res.json({ success: true, message: 'Item deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ──── Stock Movements ────

// POST /api/inventory/:id/movement - Record stock movement
router.post('/:id/movement', protect, authorize('admin', 'lab_technician'), async (req, res) => {
  try {
    const item = await InventoryItem.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Item not found' });

    const { type, quantity, reason } = req.body;
    if (!type || quantity == null) {
      return res.status(400).json({ success: false, message: 'type and quantity are required' });
    }

    const previousStock = item.currentStock;
    let delta = Number(quantity);

    // usage/expired reduce stock, restock/return increase stock
    if (['usage', 'expired'].includes(type)) {
      delta = -Math.abs(delta);
    } else {
      delta = Math.abs(delta);
    }

    item.currentStock = Math.max(0, previousStock + delta);
    await item.save();

    const movement = await StockMovement.create({
      item: item._id,
      type,
      quantity: delta,
      previousStock,
      newStock: item.currentStock,
      reason,
      performedBy: req.user._id,
    });

    const populated = await StockMovement.findById(movement._id)
      .populate('item', 'name itemId')
      .populate('performedBy', 'firstName lastName');

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/inventory/:id/movements - Movement history for an item
router.get('/:id/movements', protect, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const [movements, total] = await Promise.all([
      StockMovement.find({ item: req.params.id })
        .populate('performedBy', 'firstName lastName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      StockMovement.countDocuments({ item: req.params.id }),
    ]);
    res.json({ success: true, data: movements, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/inventory/stats/overview - Inventory overview
router.get('/stats/overview', protect, async (req, res) => {
  try {
    const [totalItems, lowStock, expiringSoon, byCategory] = await Promise.all([
      InventoryItem.countDocuments({ status: 'active' }),
      InventoryItem.countDocuments({ status: 'active', $expr: { $lte: ['$currentStock', '$minStockLevel'] } }),
      InventoryItem.countDocuments({
        status: 'active',
        expiryDate: { $lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), $gte: new Date() },
      }),
      InventoryItem.aggregate([
        { $match: { status: 'active' } },
        { $group: { _id: '$category', count: { $sum: 1 }, totalValue: { $sum: { $multiply: ['$currentStock', '$costPerUnit'] } } } },
      ]),
    ]);

    res.json({ success: true, data: { totalItems, lowStock, expiringSoon, byCategory } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
