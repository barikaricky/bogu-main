import express from 'express';
import Report from '../models/Report.js';
import Feedback from '../models/Feedback.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

/* ═══════════════════════════════════════
   PUBLIC ROUTES (no auth) — for QR code access
   ═══════════════════════════════════════ */

// GET /api/reports/public/:token — View report by access token (public, no auth)
router.get('/public/:token', async (req, res) => {
  try {
    const report = await Report.findOne({ accessToken: req.params.token })
      .populate('patient', 'firstName lastName patientId gender dateOfBirth phone email')
      .populate('createdBy', 'firstName lastName')
      .populate('approvedBy', 'firstName lastName');

    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found or link has expired' });
    }

    // Only show approved/sent reports publicly
    if (!['approved', 'sent'].includes(report.status)) {
      return res.status(403).json({ success: false, message: 'This report is not yet available for viewing. Please check back later.' });
    }

    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/reports/public/:token/feedback — Submit feedback for a viewed report (public)
router.post('/public/:token/feedback', async (req, res) => {
  try {
    const report = await Report.findOne({ accessToken: req.params.token }).populate('patient', 'firstName lastName');
    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }

    const { patientName, patientEmail, patientPhone, serviceRating, staffRating, facilityRating, overallRating, subject, message } = req.body;

    const feedback = await Feedback.create({
      patient: report.patient?._id,
      report: report._id,
      patientName: patientName || `${report.patient?.firstName || ''} ${report.patient?.lastName || ''}`.trim(),
      patientEmail,
      patientPhone,
      type: 'general',
      department: report.reportType === 'scan' ? 'ultrasound' : 'laboratory',
      serviceRating,
      staffRating,
      facilityRating,
      overallRating,
      subject: subject || `Feedback on ${report.title}`,
      message,
      isPublic: false
    });

    res.status(201).json({ success: true, data: feedback, message: 'Thank you for your feedback!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/* ═══════════════════════════════════════
   PROTECTED ROUTES (auth required)
   ═══════════════════════════════════════ */

// GET /api/reports
router.get('/', protect, async (req, res) => {
  try {
    const { status, type, patient, search, page = 1, limit = 20 } = req.query;
    const query = {};
    
    if (status) query.status = status;
    if (type) query.reportType = type;
    if (patient) query.patient = patient;
    if (search) {
      query.$or = [
        { reportId: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } }
      ];
    }
    
    const total = await Report.countDocuments(query);
    const reports = await Report.find(query)
      .populate('patient', 'firstName lastName patientId')
      .populate('createdBy', 'firstName lastName')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    
    res.json({
      success: true,
      data: reports,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/reports/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const report = await Report.findById(req.params.id)
      .populate('patient')
      .populate('labTest')
      .populate('scanRecord')
      .populate('createdBy', 'firstName lastName')
      .populate('reviewedBy', 'firstName lastName')
      .populate('approvedBy', 'firstName lastName');
    
    if (!report) return res.status(404).json({ success: false, message: 'Report not found' });
    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/reports
router.post('/', protect, async (req, res) => {
  try {
    const report = await Report.create({
      ...req.body,
      createdBy: req.user._id
    });
    
    await report.populate('patient', 'firstName lastName patientId');
    res.status(201).json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/reports/:id
router.put('/:id', protect, async (req, res) => {
  try {
    const updates = { ...req.body };
    
    if (updates.status === 'approved') {
      updates.approvedBy = req.user._id;
      updates.approvedAt = new Date();
    }
    if (updates.status === 'pending_review') {
      updates.reviewedBy = req.user._id;
      updates.reviewedAt = new Date();
    }
    if (updates.status === 'sent') {
      updates.deliveredAt = new Date();
    }
    
    const report = await Report.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true })
      .populate('patient', 'firstName lastName patientId');
    
    if (!report) return res.status(404).json({ success: false, message: 'Report not found' });
    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/reports/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    await Report.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Report deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
