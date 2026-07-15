import express from 'express';
import ScanRecord from '../models/ScanRecord.js';
import Notification from '../models/Notification.js';
import { protect } from '../middleware/auth.js';
import { sendResultReadyEmail } from '../services/emailService.js';
import { uploadScanImages } from '../middleware/upload.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// GET /api/scans
router.get('/', protect, async (req, res) => {
  try {
    const { status, patient, scanType, search, page = 1, limit = 20 } = req.query;
    const query = {};
    
    if (status) query.status = status;
    if (patient) query.patient = patient;
    if (scanType) query.scanType = scanType;
    if (search) {
      query.$or = [
        { scanId: { $regex: search, $options: 'i' } },
        { scanName: { $regex: search, $options: 'i' } }
      ];
    }
    
    const total = await ScanRecord.countDocuments(query);
    const scans = await ScanRecord.find(query)
      .populate('patient', 'firstName lastName patientId phone')
      .populate('performedBy', 'firstName lastName')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    
    res.json({
      success: true,
      data: scans,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/scans/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const scan = await ScanRecord.findById(req.params.id)
      .populate('patient')
      .populate('performedBy', 'firstName lastName')
      .populate('requestedBy', 'firstName lastName')
      .populate('reportedBy', 'firstName lastName');
    
    if (!scan) return res.status(404).json({ success: false, message: 'Scan record not found' });
    res.json({ success: true, data: scan });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/scans
router.post('/', protect, async (req, res) => {
  try {
    const scan = await ScanRecord.create({
      ...req.body,
      requestedBy: req.user._id
    });
    
    await scan.populate('patient', 'firstName lastName patientId phone');

    // Notify sonographers that a new scan has been booked
    try {
      const patientName = `${scan.patient?.firstName || ''} ${scan.patient?.lastName || ''}`.trim();
      await Notification.create({
        type: 'new_scan',
        title: 'New Scan Booked',
        message: `${req.user.firstName} ${req.user.lastName} booked ${scan.scanName} for ${patientName || 'a patient'} [${scan.scanId}]`,
        relatedId: scan._id,
        relatedModel: 'ScanRecord',
        forRoles: ['sonographer', 'admin'],
        createdBy: req.user._id
      });
    } catch (_) { /* notification failure should not block the response */ }

    res.status(201).json({ success: true, data: scan });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => {
        if (err.kind === 'ObjectId') return 'Please select a valid patient';
        if (err.kind === 'enum') return `"${err.value}" is not a valid option for ${err.path}. Please select from the dropdown.`;
        if (err.kind === 'required') return `${err.path} is required`;
        return err.message;
      });
      return res.status(400).json({ success: false, message: messages.join('. ') });
    }
    res.status(500).json({ success: false, message: 'Could not create scan record. Please check all fields and try again.' });
  }
});

// PUT /api/scans/:id
router.put('/:id', protect, async (req, res) => {
  try {
    const updates = { ...req.body };
    
    if (updates.status === 'in_progress') {
      updates.performedBy = req.user._id;
      updates.performedAt = new Date();
    }
    if (updates.status === 'completed') {
      updates.completedAt = new Date();
      updates.reportedBy = req.user._id;
    }
    
    const scan = await ScanRecord.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true })
      .populate('patient', 'firstName lastName patientId phone email')
      .populate('performedBy', 'firstName lastName');
    
    if (!scan) return res.status(404).json({ success: false, message: 'Scan record not found' });

    // Send result-ready email when completed
    if (updates.status === 'completed' && scan.patient) {
      sendResultReadyEmail(scan.patient, scan).catch(err => console.error('[Email] Result ready failed:', err.message));
    }

    res.json({ success: true, data: scan });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/scans/:id/report - Add scan findings/report (with optional image uploads)
router.put('/:id/report', protect, (req, res) => {
  uploadScanImages(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    try {
      // Parse measurements from form data (if sent as JSON string)
      let { findings, measurements, impression, recommendation } = req.body;
      if (typeof measurements === 'string') measurements = JSON.parse(measurements);

      const updateData = {
        findings, measurements, impression, recommendation,
        status: 'completed',
        reportedBy: req.user._id,
        completedAt: new Date(),
        reportGenerated: true
      };

      // Add uploaded image paths if any
      if (req.files && req.files.length > 0) {
        const imagePaths = req.files.map(file => `/api/scans/files/${file.filename}`);
        updateData.scanImages = imagePaths;
      }

      const scan = await ScanRecord.findByIdAndUpdate(
        req.params.id,
        updateData,
        { new: true }
      ).populate('patient', 'firstName lastName patientId');
      
      if (!scan) return res.status(404).json({ success: false, message: 'Scan not found' });

      // Notify receptionist & pharmacist that scan report is ready
      try {
        const patientName = `${scan.patient?.firstName || ''} ${scan.patient?.lastName || ''}`.trim();
        await Notification.create({
          type: 'scan_result_ready',
          title: 'Scan Report Ready',
          message: `Scan report for ${scan.scanName} (${patientName || 'patient'}) [${scan.scanId}] is ready to send`,
          relatedId: scan._id,
          relatedModel: 'ScanRecord',
          forRoles: ['receptionist', 'pharmacist', 'admin'],
          createdBy: req.user._id
        });
      } catch (_) { /* notification failure should not block the response */ }

      res.json({ success: true, data: scan });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  });
});

// GET /api/scans/files/:filename - Serve uploaded scan images
router.get('/files/:filename', protect, (req, res) => {
  try {
    const filePath = path.join(__dirname, '../uploads/scan-images', req.params.filename);
    res.sendFile(filePath);
  } catch (error) {
    res.status(500).json({ success: false, message: 'File not found' });
  }
});

// DELETE /api/scans/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const scan = await ScanRecord.findByIdAndUpdate(
      req.params.id,
      { status: 'cancelled' },
      { new: true }
    );
    if (!scan) return res.status(404).json({ success: false, message: 'Scan not found' });
    res.json({ success: true, message: 'Scan cancelled' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
