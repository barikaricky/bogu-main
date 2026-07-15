import express from 'express';
import ExcelJS from 'exceljs';
import Patient from '../models/Patient.js';
import LabTest from '../models/LabTest.js';
import ScanRecord from '../models/ScanRecord.js';
import Payment from '../models/Payment.js';
import Invoice from '../models/Invoice.js';
import AuditLog from '../models/AuditLog.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Helper: create workbook, write rows, send buffer
const sendExcel = async (res, sheetName, columns, rows) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'BOGU Diagnostics';
  workbook.created = new Date();
  const sheet = workbook.addWorksheet(sheetName);
  sheet.columns = columns;

  // Style header row
  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF22C55E' } };

  rows.forEach((row) => sheet.addRow(row));

  // Auto-fit column widths (approximate)
  sheet.columns.forEach((col) => {
    col.width = Math.max(col.header.length + 4, 15);
  });

  const buffer = await workbook.xlsx.writeBuffer();
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename=${sheetName}-${Date.now()}.xlsx`);
  res.send(buffer);
};

// POST /api/export/patients
router.post('/patients', protect, authorize('admin', 'receptionist'), async (req, res) => {
  try {
    const patients = await Patient.find({}).sort({ createdAt: -1 }).lean();

    // Log audit
    await AuditLog.create({
      action: 'export', entity: 'Patient', performedBy: req.user._id,
      description: `Exported ${patients.length} patients to Excel`,
      ipAddress: req.ip,
    });

    await sendExcel(res, 'Patients', [
      { header: 'Patient ID', key: 'patientId' },
      { header: 'First Name', key: 'firstName' },
      { header: 'Last Name', key: 'lastName' },
      { header: 'Phone', key: 'phone' },
      { header: 'Email', key: 'email' },
      { header: 'Gender', key: 'gender' },
      { header: 'Blood Group', key: 'bloodGroup' },
      { header: 'Genotype', key: 'genotype' },
      { header: 'Status', key: 'status' },
      { header: 'Referred By', key: 'referredBy' },
      { header: 'Registered', key: 'createdAt' },
    ], patients.map((p) => ({
      ...p,
      referredBy: p.referredBy?.doctorName ? `${p.referredBy.doctorName} (${p.referredBy.clinic || ''})` : '',
      createdAt: p.createdAt ? new Date(p.createdAt).toLocaleDateString() : '',
    })));
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/export/lab-tests
router.post('/lab-tests', protect, authorize('admin', 'lab_technician', 'receptionist'), async (req, res) => {
  try {
    const tests = await LabTest.find({})
      .populate('patient', 'firstName lastName patientId')
      .sort({ createdAt: -1 }).lean();

    await AuditLog.create({
      action: 'export', entity: 'LabTest', performedBy: req.user._id,
      description: `Exported ${tests.length} lab tests to Excel`,
      ipAddress: req.ip,
    });

    await sendExcel(res, 'LabTests', [
      { header: 'Test ID', key: 'testId' },
      { header: 'Patient', key: 'patient' },
      { header: 'Category', key: 'testCategory' },
      { header: 'Test Name', key: 'testName' },
      { header: 'Status', key: 'status' },
      { header: 'Priority', key: 'priority' },
      { header: 'Price (₦)', key: 'price' },
      { header: 'Amount Paid (₦)', key: 'amountPaid' },
      { header: 'Payment Status', key: 'paymentStatus' },
      { header: 'Ordered', key: 'orderedAt' },
      { header: 'Completed', key: 'completedAt' },
    ], tests.map((t) => ({
      ...t,
      patient: t.patient ? `${t.patient.firstName} ${t.patient.lastName} (${t.patient.patientId})` : '',
      orderedAt: t.orderedAt ? new Date(t.orderedAt).toLocaleDateString() : '',
      completedAt: t.completedAt ? new Date(t.completedAt).toLocaleDateString() : '',
    })));
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/export/scans
router.post('/scans', protect, authorize('admin', 'sonographer', 'receptionist'), async (req, res) => {
  try {
    const scans = await ScanRecord.find({})
      .populate('patient', 'firstName lastName patientId')
      .sort({ createdAt: -1 }).lean();

    await AuditLog.create({
      action: 'export', entity: 'ScanRecord', performedBy: req.user._id,
      description: `Exported ${scans.length} scans to Excel`,
      ipAddress: req.ip,
    });

    await sendExcel(res, 'Scans', [
      { header: 'Scan ID', key: 'scanId' },
      { header: 'Patient', key: 'patient' },
      { header: 'Scan Type', key: 'scanType' },
      { header: 'Status', key: 'status' },
      { header: 'Price (₦)', key: 'price' },
      { header: 'Amount Paid (₦)', key: 'amountPaid' },
      { header: 'Payment Status', key: 'paymentStatus' },
      { header: 'Scheduled', key: 'scheduledAt' },
      { header: 'Completed', key: 'completedAt' },
    ], scans.map((s) => ({
      ...s,
      patient: s.patient ? `${s.patient.firstName} ${s.patient.lastName} (${s.patient.patientId})` : '',
      scheduledAt: s.scheduledAt ? new Date(s.scheduledAt).toLocaleDateString() : '',
      completedAt: s.completedAt ? new Date(s.completedAt).toLocaleDateString() : '',
    })));
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/export/payments
router.post('/payments', protect, authorize('admin', 'receptionist'), async (req, res) => {
  try {
    const payments = await Payment.find({})
      .populate('patient', 'firstName lastName patientId')
      .populate('receivedBy', 'firstName lastName')
      .sort({ createdAt: -1 }).lean();

    await AuditLog.create({
      action: 'export', entity: 'Payment', performedBy: req.user._id,
      description: `Exported ${payments.length} payments to Excel`,
      ipAddress: req.ip,
    });

    await sendExcel(res, 'Payments', [
      { header: 'Payment ID', key: 'paymentId' },
      { header: 'Patient', key: 'patient' },
      { header: 'Amount (₦)', key: 'amount' },
      { header: 'Method', key: 'paymentMethod' },
      { header: 'Receipt No.', key: 'receiptNumber' },
      { header: 'Received By', key: 'receivedBy' },
      { header: 'Date', key: 'createdAt' },
    ], payments.map((p) => ({
      ...p,
      patient: p.patient ? `${p.patient.firstName} ${p.patient.lastName} (${p.patient.patientId})` : '',
      receivedBy: p.receivedBy ? `${p.receivedBy.firstName} ${p.receivedBy.lastName}` : '',
      createdAt: p.createdAt ? new Date(p.createdAt).toLocaleDateString() : '',
    })));
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/export/invoices
router.post('/invoices', protect, authorize('admin', 'receptionist'), async (req, res) => {
  try {
    const invoices = await Invoice.find({})
      .populate('patient', 'firstName lastName patientId')
      .sort({ createdAt: -1 }).lean();

    await AuditLog.create({
      action: 'export', entity: 'Invoice', performedBy: req.user._id,
      description: `Exported ${invoices.length} invoices to Excel`,
      ipAddress: req.ip,
    });

    await sendExcel(res, 'Invoices', [
      { header: 'Invoice ID', key: 'invoiceId' },
      { header: 'Patient', key: 'patient' },
      { header: 'Subtotal (₦)', key: 'subtotal' },
      { header: 'Discount (₦)', key: 'discount' },
      { header: 'Tax (₦)', key: 'tax' },
      { header: 'Grand Total (₦)', key: 'grandTotal' },
      { header: 'Status', key: 'status' },
      { header: 'Date', key: 'createdAt' },
    ], invoices.map((inv) => ({
      ...inv,
      patient: inv.patient ? `${inv.patient.firstName} ${inv.patient.lastName} (${inv.patient.patientId})` : '',
      createdAt: inv.createdAt ? new Date(inv.createdAt).toLocaleDateString() : '',
    })));
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
