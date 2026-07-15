import express from 'express';
import Feedback from '../models/Feedback.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// GET /api/feedback - Get all feedback
router.get('/', protect, async (req, res) => {
  try {
    const { status, type, department, page = 1, limit = 20 } = req.query;
    const query = {};
    
    if (status) query.status = status;
    if (type) query.type = type;
    if (department) query.department = department;
    
    const total = await Feedback.countDocuments(query);
    const feedback = await Feedback.find(query)
      .populate('patient', 'firstName lastName patientId')
      .populate('respondedBy', 'firstName lastName')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    
    res.json({
      success: true,
      data: feedback,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/feedback - Submit feedback (public - no auth needed)
router.post('/', async (req, res) => {
  try {
    const feedback = await Feedback.create(req.body);
    res.status(201).json({ success: true, data: feedback });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/feedback/:id/respond - Respond to feedback
router.put('/:id/respond', protect, async (req, res) => {
  try {
    const { response } = req.body;
    
    const feedback = await Feedback.findByIdAndUpdate(
      req.params.id,
      {
        response,
        respondedBy: req.user._id,
        respondedAt: new Date(),
        status: 'responded'
      },
      { new: true }
    );
    
    if (!feedback) return res.status(404).json({ success: false, message: 'Feedback not found' });
    res.json({ success: true, data: feedback });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/feedback/:id - Update feedback status
router.put('/:id', protect, async (req, res) => {
  try {
    const feedback = await Feedback.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!feedback) return res.status(404).json({ success: false, message: 'Feedback not found' });
    res.json({ success: true, data: feedback });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/feedback/public - Public feedback for website
router.get('/public', async (req, res) => {
  try {
    const feedback = await Feedback.find({ isPublic: true, status: 'resolved' })
      .select('patientName overallRating subject message respondedAt')
      .sort('-respondedAt')
      .limit(10);
    
    res.json({ success: true, data: feedback });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
