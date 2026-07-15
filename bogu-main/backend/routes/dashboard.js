import express from 'express';
import Patient from '../models/Patient.js';
import LabTest from '../models/LabTest.js';
import ScanRecord from '../models/ScanRecord.js';
import Feedback from '../models/Feedback.js';
import Report from '../models/Report.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// GET /api/dashboard/stats - Overall dashboard statistics
router.get('/stats', protect, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const thisWeekStart = new Date(today);
    thisWeekStart.setDate(today.getDate() - today.getDay());
    const thisYearStart = new Date(today.getFullYear(), 0, 1);
    const lastMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0, 23, 59, 59);
    
    const [
      totalPatients,
      todayPatients,
      monthPatients,
      totalLabTests,
      pendingLabTests,
      completedLabTests,
      todayLabTests,
      totalScans,
      scheduledScans,
      completedScans,
      todayScans,
      totalFeedback,
      newFeedback,
      totalReports,
      pendingReports
    ] = await Promise.all([
      Patient.countDocuments({ status: 'active' }),
      Patient.countDocuments({ createdAt: { $gte: today } }),
      Patient.countDocuments({ createdAt: { $gte: thisMonth } }),
      LabTest.countDocuments(),
      LabTest.countDocuments({ status: { $in: ['pending', 'sample_collected'] } }),
      LabTest.countDocuments({ status: 'completed' }),
      LabTest.countDocuments({ createdAt: { $gte: today } }),
      ScanRecord.countDocuments(),
      ScanRecord.countDocuments({ status: 'scheduled' }),
      ScanRecord.countDocuments({ status: 'completed' }),
      ScanRecord.countDocuments({ createdAt: { $gte: today } }),
      Feedback.countDocuments(),
      Feedback.countDocuments({ status: 'new' }),
      Report.countDocuments(),
      Report.countDocuments({ status: { $in: ['draft', 'pending_review'] } })
    ]);
    
    // Revenue calculation — total, monthly, weekly, yearly, last month
    const [
      labRevenue, scanRevenue,
      monthLabRev, monthScanRev,
      weekLabRev, weekScanRev,
      yearLabRev, yearScanRev,
      lastMonthLabRev, lastMonthScanRev
    ] = await Promise.all([
      LabTest.aggregate([{ $group: { _id: null, total: { $sum: '$amountPaid' } } }]),
      ScanRecord.aggregate([{ $group: { _id: null, total: { $sum: '$amountPaid' } } }]),
      LabTest.aggregate([{ $match: { createdAt: { $gte: thisMonth } } }, { $group: { _id: null, total: { $sum: '$amountPaid' } } }]),
      ScanRecord.aggregate([{ $match: { createdAt: { $gte: thisMonth } } }, { $group: { _id: null, total: { $sum: '$amountPaid' } } }]),
      LabTest.aggregate([{ $match: { createdAt: { $gte: thisWeekStart } } }, { $group: { _id: null, total: { $sum: '$amountPaid' } } }]),
      ScanRecord.aggregate([{ $match: { createdAt: { $gte: thisWeekStart } } }, { $group: { _id: null, total: { $sum: '$amountPaid' } } }]),
      LabTest.aggregate([{ $match: { createdAt: { $gte: thisYearStart } } }, { $group: { _id: null, total: { $sum: '$amountPaid' } } }]),
      ScanRecord.aggregate([{ $match: { createdAt: { $gte: thisYearStart } } }, { $group: { _id: null, total: { $sum: '$amountPaid' } } }]),
      LabTest.aggregate([{ $match: { createdAt: { $gte: lastMonthStart, $lte: lastMonthEnd } } }, { $group: { _id: null, total: { $sum: '$amountPaid' } } }]),
      ScanRecord.aggregate([{ $match: { createdAt: { $gte: lastMonthStart, $lte: lastMonthEnd } } }, { $group: { _id: null, total: { $sum: '$amountPaid' } } }]),
    ]);

    const totalRev = (labRevenue[0]?.total || 0) + (scanRevenue[0]?.total || 0);
    const monthRev = (monthLabRev[0]?.total || 0) + (monthScanRev[0]?.total || 0);
    const weekRev = (weekLabRev[0]?.total || 0) + (weekScanRev[0]?.total || 0);
    const yearRev = (yearLabRev[0]?.total || 0) + (yearScanRev[0]?.total || 0);
    const lastMonthRev = (lastMonthLabRev[0]?.total || 0) + (lastMonthScanRev[0]?.total || 0);
    const growth = lastMonthRev > 0 ? ((monthRev - lastMonthRev) / lastMonthRev * 100).toFixed(1) : 0;

    res.json({
      success: true,
      data: {
        patients: { total: totalPatients, today: todayPatients, thisMonth: monthPatients },
        labTests: { total: totalLabTests, pending: pendingLabTests, completed: completedLabTests, today: todayLabTests },
        scans: { total: totalScans, scheduled: scheduledScans, completed: completedScans, today: todayScans },
        feedback: { total: totalFeedback, new: newFeedback },
        reports: { total: totalReports, pending: pendingReports },
        revenue: {
          lab: labRevenue[0]?.total || 0,
          scan: scanRevenue[0]?.total || 0,
          total: totalRev,
          month: monthRev,
          week: weekRev,
          year: yearRev,
          lastMonth: lastMonthRev,
          growth: parseFloat(growth),
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/dashboard/recent - Recent activity
router.get('/recent', protect, async (req, res) => {
  try {
    const [recentPatients, recentTests, recentScans, recentFeedback] = await Promise.all([
      Patient.find().sort('-createdAt').limit(5).select('firstName lastName patientId createdAt'),
      LabTest.find().sort('-createdAt').limit(5)
        .populate('patient', 'firstName lastName patientId')
        .select('testId testName status createdAt'),
      ScanRecord.find().sort('-createdAt').limit(5)
        .populate('patient', 'firstName lastName patientId')
        .select('scanId scanName status createdAt'),
      Feedback.find().sort('-createdAt').limit(5)
        .select('patientName subject type status createdAt')
    ]);
    
    res.json({
      success: true,
      data: { recentPatients, recentTests, recentScans, recentFeedback }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/dashboard/referral-stats - Referral tracking analytics
router.get('/referral-stats', protect, async (req, res) => {
  try {
    // Top referrers
    const topReferrers = await Patient.aggregate([
      { $match: { 'referredBy.doctorName': { $ne: null, $ne: '' } } },
      { $group: {
        _id: { doctor: '$referredBy.doctorName', clinic: '$referredBy.clinic' },
        patientCount: { $sum: 1 },
        phone: { $first: '$referredBy.phone' },
      }},
      { $sort: { patientCount: -1 } },
      { $limit: 20 },
    ]);

    // Monthly referral trend (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const referralTrend = await Patient.aggregate([
      { $match: { 'referredBy.doctorName': { $ne: null, $ne: '' }, createdAt: { $gte: sixMonthsAgo } } },
      { $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
        count: { $sum: 1 },
      }},
      { $sort: { _id: 1 } },
    ]);

    const totalReferred = await Patient.countDocuments({ 'referredBy.doctorName': { $ne: null, $ne: '' } });
    const totalPatientCount = await Patient.countDocuments({ status: 'active' });

    res.json({
      success: true,
      data: {
        topReferrers,
        referralTrend,
        totalReferred,
        referralRate: totalPatientCount > 0
          ? Math.round((totalReferred / totalPatientCount) * 1000) / 10
          : 0,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
