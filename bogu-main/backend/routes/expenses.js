import express from 'express';
import Expense from '../models/Expense.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// POST /api/expenses - Create expense
router.post('/', protect, async (req, res) => {
  try {
    const { category, description, amount, vendor, date, recurring, recurringPeriod } = req.body;

    if (!category || !description || !amount) {
      return res.status(400).json({ success: false, message: 'category, description, and amount are required' });
    }

    const expense = await Expense.create({
      category,
      description,
      amount,
      vendor,
      date: date || new Date(),
      recurring: recurring || false,
      recurringPeriod,
      recordedBy: req.user._id,
    });

    const populated = await Expense.findById(expense._id)
      .populate('recordedBy', 'firstName lastName')
      .populate('approvedBy', 'firstName lastName');

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/expenses - List expenses
router.get('/', protect, async (req, res) => {
  try {
    const { category, from, to, page = 1, limit = 25 } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = new Date(from);
      if (to) filter.date.$lte = new Date(to);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [expenses, total] = await Promise.all([
      Expense.find(filter)
        .populate('recordedBy', 'firstName lastName')
        .populate('approvedBy', 'firstName lastName')
        .sort('-date')
        .skip(skip)
        .limit(parseInt(limit)),
      Expense.countDocuments(filter),
    ]);

    res.json({ success: true, data: expenses, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/expenses/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id)
      .populate('recordedBy', 'firstName lastName')
      .populate('approvedBy', 'firstName lastName');

    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    res.json({ success: true, data: expense });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/expenses/:id - Update expense
router.put('/:id', protect, async (req, res) => {
  try {
    const expense = await Expense.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
      .populate('recordedBy', 'firstName lastName')
      .populate('approvedBy', 'firstName lastName');

    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    res.json({ success: true, data: expense });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/expenses/:id/approve - Approve expense
router.put('/:id/approve', protect, authorize('admin'), async (req, res) => {
  try {
    const expense = await Expense.findByIdAndUpdate(
      req.params.id,
      { approvedBy: req.user._id },
      { new: true }
    )
      .populate('recordedBy', 'firstName lastName')
      .populate('approvedBy', 'firstName lastName');

    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    res.json({ success: true, data: expense });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/expenses/:id
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const expense = await Expense.findByIdAndDelete(req.params.id);
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    res.json({ success: true, message: 'Expense deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/expenses/summary/stats - Expense summary
router.get('/summary/stats', protect, async (req, res) => {
  try {
    const now = new Date();
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

    const [monthTotal, lastMonthTotal, byCategory, yearTotal] = await Promise.all([
      Expense.aggregate([{ $match: { date: { $gte: thisMonth } } }, { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
      Expense.aggregate([{ $match: { date: { $gte: lastMonthStart, $lte: lastMonthEnd } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Expense.aggregate([{ $match: { date: { $gte: thisMonth } } }, { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } }, { $sort: { total: -1 } }]),
      Expense.aggregate([{ $match: { date: { $gte: new Date(now.getFullYear(), 0, 1) } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    ]);

    res.json({
      success: true,
      data: {
        month: { total: monthTotal[0]?.total || 0, count: monthTotal[0]?.count || 0 },
        lastMonth: lastMonthTotal[0]?.total || 0,
        year: yearTotal[0]?.total || 0,
        byCategory,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
