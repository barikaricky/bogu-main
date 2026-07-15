import express from 'express';
import QualityControl from '../models/QualityControl.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// GET /api/quality-control - List QC records
router.get('/', protect, async (req, res) => {
  try {
    const { testCategory, status, controlLevel, equipment, from, to, search, page = 1, limit = 25 } = req.query;
    const filter = {};
    if (testCategory) filter.testCategory = testCategory;
    if (status) filter.status = status;
    if (controlLevel) filter.controlLevel = controlLevel;
    if (equipment) filter.equipment = equipment;
    if (from || to) {
      filter.controlDate = {};
      if (from) filter.controlDate.$gte = new Date(from);
      if (to) filter.controlDate.$lte = new Date(to);
    }
    if (search) {
      filter.$or = [
        { qcId: { $regex: search, $options: 'i' } },
        { parameter: { $regex: search, $options: 'i' } },
        { lotNumber: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [records, total] = await Promise.all([
      QualityControl.find(filter)
        .populate('performedBy', 'firstName lastName')
        .populate('reviewedBy', 'firstName lastName')
        .populate('equipment', 'name equipmentId')
        .sort({ controlDate: -1 })
        .skip(skip)
        .limit(Number(limit)),
      QualityControl.countDocuments(filter),
    ]);

    res.json({ success: true, data: records, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/quality-control - Create QC record
router.post('/', protect, authorize('admin', 'lab_technician'), async (req, res) => {
  try {
    const record = await QualityControl.create({ ...req.body, performedBy: req.user._id });
    const populated = await QualityControl.findById(record._id)
      .populate('performedBy', 'firstName lastName')
      .populate('equipment', 'name equipmentId');
    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// PUT /api/quality-control/:id - Update QC record
router.put('/:id', protect, authorize('admin', 'lab_technician'), async (req, res) => {
  try {
    const record = await QualityControl.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
      .populate('performedBy', 'firstName lastName')
      .populate('reviewedBy', 'firstName lastName')
      .populate('equipment', 'name equipmentId');
    if (!record) return res.status(404).json({ success: false, message: 'QC record not found' });
    res.json({ success: true, data: record });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// DELETE /api/quality-control/:id
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const record = await QualityControl.findByIdAndDelete(req.params.id);
    if (!record) return res.status(404).json({ success: false, message: 'QC record not found' });
    res.json({ success: true, message: 'QC record deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/quality-control/stats/overview
router.get('/stats/overview', protect, async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [total, recentRecords, byCategory] = await Promise.all([
      QualityControl.countDocuments(),
      QualityControl.find({ controlDate: { $gte: thirtyDaysAgo } }),
      QualityControl.aggregate([
        { $match: { controlDate: { $gte: thirtyDaysAgo } } },
        { $group: { _id: '$testCategory', total: { $sum: 1 }, passed: { $sum: { $cond: [{ $eq: ['$status', 'pass'] }, 1, 0] } }, failed: { $sum: { $cond: [{ $eq: ['$status', 'fail'] }, 1, 0] } }, warnings: { $sum: { $cond: [{ $eq: ['$status', 'warning'] }, 1, 0] } } } },
        { $sort: { total: -1 } },
      ]),
    ]);

    const passed = recentRecords.filter(r => r.status === 'pass').length;
    const failed = recentRecords.filter(r => r.status === 'fail').length;
    const warnings = recentRecords.filter(r => r.status === 'warning').length;
    const passRate = recentRecords.length > 0 ? ((passed / recentRecords.length) * 100).toFixed(1) : 0;

    res.json({
      success: true,
      data: {
        total,
        last30Days: recentRecords.length,
        passed, failed, warnings,
        passRate: Number(passRate),
        byCategory,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
