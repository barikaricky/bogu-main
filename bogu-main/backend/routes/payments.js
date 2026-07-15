import express from 'express';
import Payment from '../models/Payment.js';
import LabTest from '../models/LabTest.js';
import ScanRecord from '../models/ScanRecord.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// POST /api/payments - Record a payment
router.post('/', protect, async (req, res) => {
  try {
    const { patient, relatedService, serviceModel, amount, paymentMethod, notes } = req.body;

    if (!patient || !amount || !paymentMethod) {
      return res.status(400).json({ success: false, message: 'patient, amount, and paymentMethod are required' });
    }

    const payment = await Payment.create({
      patient,
      relatedService,
      serviceModel,
      amount,
      paymentMethod,
      notes,
      receivedBy: req.user._id,
    });

    // Update the related service's amountPaid and paymentStatus
    if (relatedService && serviceModel) {
      const Model = serviceModel === 'LabTest' ? LabTest : ScanRecord;
      const service = await Model.findById(relatedService);
      if (service) {
        service.amountPaid = (service.amountPaid || 0) + amount;
        if (service.amountPaid >= service.price) {
          service.paymentStatus = 'paid';
        } else if (service.amountPaid > 0) {
          service.paymentStatus = 'partial';
        }
        await service.save();
      }
    }

    const populated = await Payment.findById(payment._id)
      .populate('patient', 'firstName lastName patientId phone')
      .populate('receivedBy', 'firstName lastName');

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/payments - List payments
router.get('/', protect, async (req, res) => {
  try {
    const { patient, method, from, to, page = 1, limit = 25 } = req.query;
    const filter = {};
    if (patient) filter.patient = patient;
    if (method) filter.paymentMethod = method;
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to) filter.createdAt.$lte = new Date(to);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [payments, total] = await Promise.all([
      Payment.find(filter)
        .populate('patient', 'firstName lastName patientId phone')
        .populate('receivedBy', 'firstName lastName')
        .sort('-createdAt')
        .skip(skip)
        .limit(parseInt(limit)),
      Payment.countDocuments(filter),
    ]);

    res.json({ success: true, data: payments, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/payments/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate('patient', 'firstName lastName patientId phone')
      .populate('receivedBy', 'firstName lastName');

    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });
    res.json({ success: true, data: payment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/payments/summary/stats - Payment summary stats
router.get('/summary/stats', protect, async (req, res) => {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [todayTotal, monthTotal, allTotal, byMethod] = await Promise.all([
      Payment.aggregate([{ $match: { createdAt: { $gte: today } } }, { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
      Payment.aggregate([{ $match: { createdAt: { $gte: thisMonth } } }, { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
      Payment.aggregate([{ $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
      Payment.aggregate([{ $group: { _id: '$paymentMethod', total: { $sum: '$amount' }, count: { $sum: 1 } } }, { $sort: { total: -1 } }]),
    ]);

    res.json({
      success: true,
      data: {
        today: { total: todayTotal[0]?.total || 0, count: todayTotal[0]?.count || 0 },
        month: { total: monthTotal[0]?.total || 0, count: monthTotal[0]?.count || 0 },
        all: { total: allTotal[0]?.total || 0, count: allTotal[0]?.count || 0 },
        byMethod,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
