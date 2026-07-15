import express from 'express';
import Equipment from '../models/Equipment.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// GET /api/equipment - List equipment
router.get('/', protect, async (req, res) => {
  try {
    const { type, department, status, maintenanceDue, search, page = 1, limit = 25 } = req.query;
    const filter = {};
    if (type) filter.type = type;
    if (department) filter.department = department;
    if (status) filter.status = status;
    if (maintenanceDue === 'true') {
      const sevenDays = new Date();
      sevenDays.setDate(sevenDays.getDate() + 7);
      filter.nextMaintenanceDate = { $lte: sevenDays };
      filter.status = { $ne: 'decommissioned' };
    }
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { equipmentId: { $regex: search, $options: 'i' } },
        { serialNumber: { $regex: search, $options: 'i' } },
        { manufacturer: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [items, total] = await Promise.all([
      Equipment.find(filter)
        .populate('addedBy', 'firstName lastName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Equipment.countDocuments(filter),
    ]);

    res.json({ success: true, data: items, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/equipment - Create equipment
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const item = await Equipment.create({ ...req.body, addedBy: req.user._id });
    const populated = await Equipment.findById(item._id).populate('addedBy', 'firstName lastName');
    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// PUT /api/equipment/:id - Update equipment
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const item = await Equipment.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
      .populate('addedBy', 'firstName lastName');
    if (!item) return res.status(404).json({ success: false, message: 'Equipment not found' });
    res.json({ success: true, data: item });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// DELETE /api/equipment/:id
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const item = await Equipment.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Equipment not found' });
    res.json({ success: true, message: 'Equipment deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/equipment/:id/maintenance - Add maintenance entry
router.post('/:id/maintenance', protect, authorize('admin'), async (req, res) => {
  try {
    const item = await Equipment.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Equipment not found' });

    const entry = { ...req.body };
    item.maintenanceHistory.push(entry);
    item.lastMaintenanceDate = new Date(entry.date);

    // Auto-calculate next maintenance date
    if (item.maintenanceInterval) {
      const next = new Date(entry.date);
      next.setDate(next.getDate() + item.maintenanceInterval);
      item.nextMaintenanceDate = next;
    }

    // If maintenance is done, set back to operational
    if (item.status === 'maintenance') {
      item.status = 'operational';
    }

    await item.save();
    const populated = await Equipment.findById(item._id).populate('addedBy', 'firstName lastName');
    res.json({ success: true, data: populated });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// GET /api/equipment/:id/maintenance - Get maintenance history
router.get('/:id/maintenance', protect, async (req, res) => {
  try {
    const item = await Equipment.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Equipment not found' });
    res.json({ success: true, data: item.maintenanceHistory.sort((a, b) => new Date(b.date) - new Date(a.date)) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/equipment/stats/overview
router.get('/stats/overview', protect, async (req, res) => {
  try {
    const now = new Date();
    const sevenDays = new Date();
    sevenDays.setDate(now.getDate() + 7);

    const [total, operational, inMaintenance, outOfService, maintenanceDue] = await Promise.all([
      Equipment.countDocuments({ status: { $ne: 'decommissioned' } }),
      Equipment.countDocuments({ status: 'operational' }),
      Equipment.countDocuments({ status: 'maintenance' }),
      Equipment.countDocuments({ status: 'out_of_service' }),
      Equipment.countDocuments({ nextMaintenanceDate: { $lte: sevenDays }, status: { $ne: 'decommissioned' } }),
    ]);

    const byDepartment = await Equipment.aggregate([
      { $match: { status: { $ne: 'decommissioned' } } },
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    res.json({
      success: true,
      data: { total, operational, inMaintenance, outOfService, maintenanceDue, byDepartment },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
