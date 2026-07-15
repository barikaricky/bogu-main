import express from 'express';
import LabTest from '../models/LabTest.js';
import Notification from '../models/Notification.js';
import { protect } from '../middleware/auth.js';
import { sendResultReadyEmail } from '../services/emailService.js';
import { uploadLabResults } from '../middleware/upload.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// GET /api/lab-tests - Get all lab tests
router.get('/', protect, async (req, res) => {
  try {
    const { status, patient, category, priority, search, page = 1, limit = 20 } = req.query;
    const query = {};
    
    if (status) query.status = status;
    if (patient) query.patient = patient;
    if (category) query.testCategory = category;
    if (priority) query.priority = priority;
    if (search) {
      query.$or = [
        { testId: { $regex: search, $options: 'i' } },
        { testName: { $regex: search, $options: 'i' } }
      ];
    }
    
    const total = await LabTest.countDocuments(query);
    const tests = await LabTest.find(query)
      .populate('patient', 'firstName lastName patientId phone')
      .populate('orderedBy', 'firstName lastName')
      .populate('processedBy', 'firstName lastName')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    
    res.json({
      success: true,
      data: tests,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/lab-tests/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const test = await LabTest.findById(req.params.id)
      .populate('patient')
      .populate('orderedBy', 'firstName lastName')
      .populate('processedBy', 'firstName lastName')
      .populate('verifiedBy', 'firstName lastName');
    
    if (!test) return res.status(404).json({ success: false, message: 'Lab test not found' });
    res.json({ success: true, data: test });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/lab-tests - Create new lab test order
router.post('/', protect, async (req, res) => {
  try {
    const test = await LabTest.create({
      ...req.body,
      orderedBy: req.user._id
    });
    
    await test.populate('patient', 'firstName lastName patientId phone');

    // Notify lab technicians that a new test has been ordered
    try {
      const patientName = `${test.patient?.firstName || ''} ${test.patient?.lastName || ''}`.trim();
      await Notification.create({
        type: 'new_lab_test',
        title: 'New Lab Test Ordered',
        message: `${req.user.firstName} ${req.user.lastName} ordered ${test.testName} for ${patientName || 'a patient'} [${test.testId}]`,
        relatedId: test._id,
        relatedModel: 'LabTest',
        forRoles: ['lab_technician', 'admin'],
        createdBy: req.user._id
      });
    } catch (_) { /* notification failure should not block the response */ }

    res.status(201).json({ success: true, data: test });
  } catch (error) {
    // Parse Mongoose validation errors into user-friendly messages
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => {
        if (err.kind === 'ObjectId') return 'Please select a valid patient';
        if (err.kind === 'enum') return `"${err.value}" is not a valid option for ${err.path}. Please select from the dropdown.`;
        if (err.kind === 'required') return `${err.path} is required`;
        return err.message;
      });
      return res.status(400).json({ success: false, message: messages.join('. ') });
    }
    res.status(500).json({ success: false, message: 'Could not create lab test. Please check all fields and try again.' });
  }
});

// PUT /api/lab-tests/:id - Update lab test
router.put('/:id', protect, async (req, res) => {
  try {
    const updates = { ...req.body };
    
    // Auto-set timestamps based on status
    if (updates.status === 'sample_collected') {
      updates.sampleCollectedAt = new Date();
      updates.sampleCollectedBy = req.user._id;
    }
    if (updates.status === 'completed') {
      updates.completedAt = new Date();
      updates.processedBy = req.user._id;
    }
    
    const test = await LabTest.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true })
      .populate('patient', 'firstName lastName patientId phone email')
      .populate('orderedBy', 'firstName lastName')
      .populate('processedBy', 'firstName lastName');
    
    if (!test) return res.status(404).json({ success: false, message: 'Lab test not found' });

    // Send result-ready email when completed
    if (updates.status === 'completed' && test.patient) {
      sendResultReadyEmail(test.patient, test).catch(err => console.error('[Email] Result ready failed:', err.message));
    }

    res.json({ success: true, data: test });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/lab-tests/:id/results - Add/Update results (with optional file uploads)
router.put('/:id/results', protect, (req, res) => {
  uploadLabResults(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    try {
      // Parse results from form data (if sent as JSON string)
      let { results, resultNotes, resultSummary } = req.body;
      if (typeof results === 'string') results = JSON.parse(results);

      const updateData = { 
        results, resultNotes, resultSummary,
        status: 'completed',
        processedBy: req.user._id,
        completedAt: new Date()
      };

      // Add uploaded file paths if any
      if (req.files && req.files.length > 0) {
        const attachmentPaths = req.files.map(file => `/api/lab-tests/files/${file.filename}`);
        updateData.attachments = attachmentPaths;
      }

      const test = await LabTest.findByIdAndUpdate(
        req.params.id,
        updateData,
        { new: true }
      ).populate('patient', 'firstName lastName patientId');
      
      if (!test) return res.status(404).json({ success: false, message: 'Lab test not found' });

      // Notify receptionist & pharmacist that results are ready
      try {
        const patientName = `${test.patient?.firstName || ''} ${test.patient?.lastName || ''}`.trim();
        await Notification.create({
          type: 'lab_result_ready',
          title: 'Lab Results Ready',
          message: `Results for ${test.testName} (${patientName || 'patient'}) [${test.testId}] are ready to send`,
          relatedId: test._id,
          relatedModel: 'LabTest',
          forRoles: ['receptionist', 'pharmacist', 'admin'],
          createdBy: req.user._id
        });
      } catch (_) { /* notification failure should not block the response */ }

      res.json({ success: true, data: test });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  });
});

// GET /api/lab-tests/files/:filename - Serve uploaded lab result files
router.get('/files/:filename', protect, (req, res) => {
  try {
    const filePath = path.join(__dirname, '../uploads/lab-results', req.params.filename);
    res.sendFile(filePath);
  } catch (error) {
    res.status(500).json({ success: false, message: 'File not found' });
  }
});

// DELETE /api/lab-tests/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const test = await LabTest.findByIdAndUpdate(
      req.params.id,
      { status: 'cancelled' },
      { new: true }
    );
    if (!test) return res.status(404).json({ success: false, message: 'Lab test not found' });
    res.json({ success: true, message: 'Lab test cancelled' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/lab-tests/stats/overview - Dashboard stats
router.get('/stats/overview', protect, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const [total, pending, processing, completed, todayCount] = await Promise.all([
      LabTest.countDocuments(),
      LabTest.countDocuments({ status: 'pending' }),
      LabTest.countDocuments({ status: 'processing' }),
      LabTest.countDocuments({ status: 'completed' }),
      LabTest.countDocuments({ createdAt: { $gte: today } })
    ]);
    
    res.json({
      success: true,
      data: { total, pending, processing, completed, todayCount }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
