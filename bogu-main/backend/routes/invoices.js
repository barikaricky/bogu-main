import express from 'express';
import Invoice from '../models/Invoice.js';
import Payment from '../models/Payment.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// POST /api/invoices - Create an invoice
router.post('/', protect, async (req, res) => {
  try {
    const { patient, items, discount, discountType, tax, notes, dueDate } = req.body;

    if (!patient || !items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'patient and items are required' });
    }

    const subtotal = items.reduce((sum, i) => sum + (i.total || i.unitPrice * (i.quantity || 1)), 0);
    let discountAmount = 0;
    if (discount) {
      discountAmount = discountType === 'percentage' ? subtotal * (discount / 100) : discount;
    }
    const grandTotal = Math.max(0, subtotal - discountAmount + (tax || 0));

    const invoice = await Invoice.create({
      patient,
      items,
      subtotal,
      discount: discount || 0,
      discountType: discountType || 'fixed',
      tax: tax || 0,
      grandTotal,
      dueDate,
      notes,
      createdBy: req.user._id,
    });

    const populated = await Invoice.findById(invoice._id)
      .populate('patient', 'firstName lastName patientId phone email')
      .populate('createdBy', 'firstName lastName');

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/invoices - List invoices
router.get('/', protect, async (req, res) => {
  try {
    const { patient, status, page = 1, limit = 25 } = req.query;
    const filter = {};
    if (patient) filter.patient = patient;
    if (status) filter.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [invoices, total] = await Promise.all([
      Invoice.find(filter)
        .populate('patient', 'firstName lastName patientId phone')
        .populate('createdBy', 'firstName lastName')
        .sort('-createdAt')
        .skip(skip)
        .limit(parseInt(limit)),
      Invoice.countDocuments(filter),
    ]);

    res.json({ success: true, data: invoices, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/invoices/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate('patient', 'firstName lastName patientId phone email address')
      .populate('payments')
      .populate('createdBy', 'firstName lastName');

    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
    res.json({ success: true, data: invoice });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/invoices/:id - Update invoice
router.put('/:id', protect, async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });

    // Don't allow editing paid invoices
    if (invoice.status === 'paid') {
      return res.status(400).json({ success: false, message: 'Cannot edit a paid invoice' });
    }

    const allowed = ['items', 'discount', 'discountType', 'tax', 'notes', 'dueDate', 'status'];
    allowed.forEach(field => {
      if (req.body[field] !== undefined) invoice[field] = req.body[field];
    });

    // Recalculate totals
    if (req.body.items) {
      invoice.subtotal = invoice.items.reduce((sum, i) => sum + i.total, 0);
      let discountAmount = invoice.discountType === 'percentage'
        ? invoice.subtotal * (invoice.discount / 100)
        : invoice.discount;
      invoice.grandTotal = Math.max(0, invoice.subtotal - discountAmount + invoice.tax);
    }

    await invoice.save();
    const populated = await Invoice.findById(invoice._id)
      .populate('patient', 'firstName lastName patientId phone')
      .populate('createdBy', 'firstName lastName');

    res.json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/invoices/:id/pay - Record payment against invoice
router.put('/:id/pay', protect, async (req, res) => {
  try {
    const { amount, paymentMethod, notes } = req.body;
    if (!amount || !paymentMethod) {
      return res.status(400).json({ success: false, message: 'amount and paymentMethod are required' });
    }

    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });

    // Create payment record
    const payment = await Payment.create({
      patient: invoice.patient,
      amount,
      paymentMethod,
      notes,
      receivedBy: req.user._id,
    });

    invoice.payments.push(payment._id);
    invoice.paidAmount = (invoice.paidAmount || 0) + amount;
    if (invoice.paidAmount >= invoice.grandTotal) {
      invoice.status = 'paid';
    } else if (invoice.paidAmount > 0) {
      invoice.status = 'partial';
    }
    await invoice.save();

    const populated = await Invoice.findById(invoice._id)
      .populate('patient', 'firstName lastName patientId phone')
      .populate('payments')
      .populate('createdBy', 'firstName lastName');

    res.json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/invoices/:id - Cancel invoice
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });

    invoice.status = 'cancelled';
    await invoice.save();
    res.json({ success: true, message: 'Invoice cancelled' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
