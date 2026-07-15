import express from 'express';
import LabTest from '../models/LabTest.js';
import ScanRecord from '../models/ScanRecord.js';
import Patient from '../models/Patient.js';
import Staff from '../models/Staff.js';
import Expense from '../models/Expense.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// GET /api/financials/overview - Complete financial overview
router.get('/overview', protect, async (req, res) => {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisWeekStart = new Date(today);
    thisWeekStart.setDate(today.getDate() - today.getDay());
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

    // Revenue aggregations
    const [
      totalLabRevenue, totalScanRevenue,
      todayLabRevenue, todayScanRevenue,
      weekLabRevenue, weekScanRevenue,
      monthLabRevenue, monthScanRevenue,
      lastMonthLabRevenue, lastMonthScanRevenue,
      unpaidLabTotal, unpaidScanTotal,
      partialLabTotal, partialScanTotal,
      labTestCount, scanCount,
      todayLabCount, todayScanCount
    ] = await Promise.all([
      // Total revenue
      LabTest.aggregate([{ $group: { _id: null, total: { $sum: '$amountPaid' }, price: { $sum: '$price' } } }]),
      ScanRecord.aggregate([{ $group: { _id: null, total: { $sum: '$amountPaid' }, price: { $sum: '$price' } } }]),
      // Today's revenue
      LabTest.aggregate([{ $match: { createdAt: { $gte: today } } }, { $group: { _id: null, total: { $sum: '$amountPaid' }, price: { $sum: '$price' }, count: { $sum: 1 } } }]),
      ScanRecord.aggregate([{ $match: { createdAt: { $gte: today } } }, { $group: { _id: null, total: { $sum: '$amountPaid' }, price: { $sum: '$price' }, count: { $sum: 1 } } }]),
      // This week
      LabTest.aggregate([{ $match: { createdAt: { $gte: thisWeekStart } } }, { $group: { _id: null, total: { $sum: '$amountPaid' }, price: { $sum: '$price' } } }]),
      ScanRecord.aggregate([{ $match: { createdAt: { $gte: thisWeekStart } } }, { $group: { _id: null, total: { $sum: '$amountPaid' }, price: { $sum: '$price' } } }]),
      // This month
      LabTest.aggregate([{ $match: { createdAt: { $gte: thisMonthStart } } }, { $group: { _id: null, total: { $sum: '$amountPaid' }, price: { $sum: '$price' } } }]),
      ScanRecord.aggregate([{ $match: { createdAt: { $gte: thisMonthStart } } }, { $group: { _id: null, total: { $sum: '$amountPaid' }, price: { $sum: '$price' } } }]),
      // Last month
      LabTest.aggregate([{ $match: { createdAt: { $gte: lastMonthStart, $lte: lastMonthEnd } } }, { $group: { _id: null, total: { $sum: '$amountPaid' }, price: { $sum: '$price' } } }]),
      ScanRecord.aggregate([{ $match: { createdAt: { $gte: lastMonthStart, $lte: lastMonthEnd } } }, { $group: { _id: null, total: { $sum: '$amountPaid' }, price: { $sum: '$price' } } }]),
      // Unpaid totals
      LabTest.aggregate([{ $match: { paymentStatus: 'unpaid' } }, { $group: { _id: null, total: { $sum: '$price' }, count: { $sum: 1 } } }]),
      ScanRecord.aggregate([{ $match: { paymentStatus: 'unpaid' } }, { $group: { _id: null, total: { $sum: '$price' }, count: { $sum: 1 } } }]),
      // Partial payments
      LabTest.aggregate([{ $match: { paymentStatus: 'partial' } }, { $group: { _id: null, total: { $sum: { $subtract: ['$price', '$amountPaid'] } }, count: { $sum: 1 } } }]),
      ScanRecord.aggregate([{ $match: { paymentStatus: 'partial' } }, { $group: { _id: null, total: { $sum: { $subtract: ['$price', '$amountPaid'] } }, count: { $sum: 1 } } }]),
      // Service counts
      LabTest.countDocuments(),
      ScanRecord.countDocuments(),
      LabTest.countDocuments({ createdAt: { $gte: today } }),
      ScanRecord.countDocuments({ createdAt: { $gte: today } }),
    ]);

    const totalRevenue = (totalLabRevenue[0]?.total || 0) + (totalScanRevenue[0]?.total || 0);
    const totalBilled = (totalLabRevenue[0]?.price || 0) + (totalScanRevenue[0]?.price || 0);
    const todayRevenue = (todayLabRevenue[0]?.total || 0) + (todayScanRevenue[0]?.total || 0);
    const weekRevenue = (weekLabRevenue[0]?.total || 0) + (weekScanRevenue[0]?.total || 0);
    const monthRevenue = (monthLabRevenue[0]?.total || 0) + (monthScanRevenue[0]?.total || 0);
    const lastMonthRevenue = (lastMonthLabRevenue[0]?.total || 0) + (lastMonthScanRevenue[0]?.total || 0);
    const outstanding = (unpaidLabTotal[0]?.total || 0) + (unpaidScanTotal[0]?.total || 0) +
                         (partialLabTotal[0]?.total || 0) + (partialScanTotal[0]?.total || 0);

    // Growth calculation
    const growth = lastMonthRevenue > 0 ? ((monthRevenue - lastMonthRevenue) / lastMonthRevenue * 100).toFixed(1) : 0;
    const collectionRate = totalBilled > 0 ? ((totalRevenue / totalBilled) * 100).toFixed(1) : 0;

    res.json({
      success: true,
      data: {
        totalRevenue,
        totalBilled,
        todayRevenue,
        weekRevenue,
        monthRevenue,
        lastMonthRevenue,
        outstanding,
        growth: parseFloat(growth),
        collectionRate: parseFloat(collectionRate),
        labRevenue: totalLabRevenue[0]?.total || 0,
        scanRevenue: totalScanRevenue[0]?.total || 0,
        unpaidCount: (unpaidLabTotal[0]?.count || 0) + (unpaidScanTotal[0]?.count || 0),
        partialCount: (partialLabTotal[0]?.count || 0) + (partialScanTotal[0]?.count || 0),
        todayServices: (todayLabCount || 0) + (todayScanCount || 0),
        totalServices: (labTestCount || 0) + (scanCount || 0),
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/financials/revenue-trend - Daily revenue for the last 30 days
router.get('/revenue-trend', protect, async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    const [labTrend, scanTrend] = await Promise.all([
      LabTest.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        { $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$amountPaid' },
          billed: { $sum: '$price' },
          count: { $sum: 1 }
        }},
        { $sort: { _id: 1 } }
      ]),
      ScanRecord.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        { $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$amountPaid' },
          billed: { $sum: '$price' },
          count: { $sum: 1 }
        }},
        { $sort: { _id: 1 } }
      ])
    ]);

    // Merge into daily data
    const dailyMap = {};
    for (let i = 0; i < days; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      const key = d.toISOString().split('T')[0];
      dailyMap[key] = { date: key, labRevenue: 0, scanRevenue: 0, labCount: 0, scanCount: 0 };
    }

    labTrend.forEach(d => {
      if (dailyMap[d._id]) {
        dailyMap[d._id].labRevenue = d.revenue;
        dailyMap[d._id].labCount = d.count;
      }
    });

    scanTrend.forEach(d => {
      if (dailyMap[d._id]) {
        dailyMap[d._id].scanRevenue = d.revenue;
        dailyMap[d._id].scanCount = d.count;
      }
    });

    const trend = Object.values(dailyMap).map(d => ({
      ...d,
      total: d.labRevenue + d.scanRevenue,
      services: d.labCount + d.scanCount
    }));

    res.json({ success: true, data: trend });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/financials/by-service - Revenue breakdown by service type
router.get('/by-service', protect, async (req, res) => {
  try {
    const [labByCategory, scanByType] = await Promise.all([
      LabTest.aggregate([
        { $group: {
          _id: '$testCategory',
          count: { $sum: 1 },
          revenue: { $sum: '$amountPaid' },
          billed: { $sum: '$price' }
        }},
        { $sort: { revenue: -1 } }
      ]),
      ScanRecord.aggregate([
        { $group: {
          _id: '$scanType',
          count: { $sum: 1 },
          revenue: { $sum: '$amountPaid' },
          billed: { $sum: '$price' }
        }},
        { $sort: { revenue: -1 } }
      ])
    ]);

    res.json({ success: true, data: { labByCategory, scanByType } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/financials/transactions - Recent transactions (paid/partial)
router.get('/transactions', protect, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const filter = req.query.filter || 'all'; // all, paid, unpaid, partial

    let labFilter = {};
    let scanFilter = {};
    if (filter !== 'all') {
      labFilter = { paymentStatus: filter };
      scanFilter = { paymentStatus: filter };
    }

    const [labTransactions, scanTransactions] = await Promise.all([
      LabTest.find(labFilter)
        .populate('patient', 'firstName lastName patientId phone')
        .populate('orderedBy', 'firstName lastName')
        .sort('-createdAt')
        .limit(limit)
        .select('testId testName testCategory price amountPaid paymentStatus status createdAt patient orderedBy'),
      ScanRecord.find(scanFilter)
        .populate('patient', 'firstName lastName patientId phone')
        .populate('requestedBy', 'firstName lastName')
        .sort('-createdAt')
        .limit(limit)
        .select('scanId scanName scanType price amountPaid paymentStatus status createdAt patient requestedBy')
    ]);

    // Merge and sort
    const transactions = [
      ...labTransactions.map(t => ({
        _id: t._id,
        serviceId: t.testId,
        serviceName: t.testName,
        serviceType: 'Lab Test',
        category: t.testCategory,
        price: t.price,
        amountPaid: t.amountPaid,
        balance: t.price - t.amountPaid,
        paymentStatus: t.paymentStatus,
        status: t.status,
        patient: t.patient,
        staff: t.orderedBy,
        createdAt: t.createdAt
      })),
      ...scanTransactions.map(t => ({
        _id: t._id,
        serviceId: t.scanId,
        serviceName: t.scanName,
        serviceType: 'Scan',
        category: t.scanType,
        price: t.price,
        amountPaid: t.amountPaid,
        balance: t.price - t.amountPaid,
        paymentStatus: t.paymentStatus,
        status: t.status,
        patient: t.patient,
        staff: t.requestedBy,
        createdAt: t.createdAt
      }))
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({ success: true, data: transactions.slice(0, limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/financials/staff-performance - Staff performance metrics
router.get('/staff-performance', protect, async (req, res) => {
  try {
    const [labByStaff, scanByStaff] = await Promise.all([
      LabTest.aggregate([
        { $match: { orderedBy: { $ne: null } } },
        { $group: {
          _id: '$orderedBy',
          testsOrdered: { $sum: 1 },
          revenue: { $sum: '$amountPaid' },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } }
        }},
        { $lookup: { from: 'staffs', localField: '_id', foreignField: '_id', as: 'staff' } },
        { $unwind: '$staff' },
        { $project: {
          staffName: { $concat: ['$staff.firstName', ' ', '$staff.lastName'] },
          role: '$staff.role',
          testsOrdered: 1, revenue: 1, completed: 1
        }},
        { $sort: { revenue: -1 } }
      ]),
      ScanRecord.aggregate([
        { $match: { performedBy: { $ne: null } } },
        { $group: {
          _id: '$performedBy',
          scansPerformed: { $sum: 1 },
          revenue: { $sum: '$amountPaid' },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } }
        }},
        { $lookup: { from: 'staffs', localField: '_id', foreignField: '_id', as: 'staff' } },
        { $unwind: '$staff' },
        { $project: {
          staffName: { $concat: ['$staff.firstName', ' ', '$staff.lastName'] },
          role: '$staff.role',
          scansPerformed: 1, revenue: 1, completed: 1
        }},
        { $sort: { revenue: -1 } }
      ])
    ]);

    res.json({ success: true, data: { labStaff: labByStaff, scanStaff: scanByStaff } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/financials/director-summary - Full business intelligence for director
router.get('/director-summary', protect, async (req, res) => {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    const thisYearStart = new Date(now.getFullYear(), 0, 1);

    const [
      totalPatients, newPatientsToday, newPatientsMonth,
      totalTests, completedTests, pendingTests, cancelledTests,
      totalScans, completedScans, scheduledScans, cancelledScans,
      todayTests, todayScans,
      monthlyLabRevenue, monthlyScanRevenue,
      yearlyLabRevenue, yearlyScanRevenue,
      activeStaff, totalStaff,
      avgLabRating, avgScanRating,
      testsByCategory, scansByType,
      monthlyTrend
    ] = await Promise.all([
      // Patient metrics
      Patient.countDocuments({ status: 'active' }),
      Patient.countDocuments({ createdAt: { $gte: today } }),
      Patient.countDocuments({ createdAt: { $gte: thisMonthStart } }),
      // Lab test metrics
      LabTest.countDocuments(),
      LabTest.countDocuments({ status: 'completed' }),
      LabTest.countDocuments({ status: { $in: ['pending', 'sample_collected', 'processing'] } }),
      LabTest.countDocuments({ status: 'cancelled' }),
      // Scan metrics
      ScanRecord.countDocuments(),
      ScanRecord.countDocuments({ status: 'completed' }),
      ScanRecord.countDocuments({ status: 'scheduled' }),
      ScanRecord.countDocuments({ status: 'cancelled' }),
      // Today's work
      LabTest.countDocuments({ createdAt: { $gte: today } }),
      ScanRecord.countDocuments({ createdAt: { $gte: today } }),
      // Monthly revenue
      LabTest.aggregate([{ $match: { createdAt: { $gte: thisMonthStart } } }, { $group: { _id: null, paid: { $sum: '$amountPaid' }, billed: { $sum: '$price' } } }]),
      ScanRecord.aggregate([{ $match: { createdAt: { $gte: thisMonthStart } } }, { $group: { _id: null, paid: { $sum: '$amountPaid' }, billed: { $sum: '$price' } } }]),
      // Yearly revenue
      LabTest.aggregate([{ $match: { createdAt: { $gte: thisYearStart } } }, { $group: { _id: null, paid: { $sum: '$amountPaid' }, billed: { $sum: '$price' } } }]),
      ScanRecord.aggregate([{ $match: { createdAt: { $gte: thisYearStart } } }, { $group: { _id: null, paid: { $sum: '$amountPaid' }, billed: { $sum: '$price' } } }]),
      // Staff
      Staff.countDocuments({ isActive: true }),
      Staff.countDocuments(),
      // Average ratings (from feedback would need a different approach, placeholder)
      LabTest.aggregate([{ $match: { status: 'completed' } }, { $group: { _id: null, avg: { $avg: '$price' } } }]),
      ScanRecord.aggregate([{ $match: { status: 'completed' } }, { $group: { _id: null, avg: { $avg: '$price' } } }]),
      // Top test categories
      LabTest.aggregate([{ $group: { _id: '$testCategory', count: { $sum: 1 }, revenue: { $sum: '$amountPaid' } } }, { $sort: { count: -1 } }, { $limit: 10 }]),
      ScanRecord.aggregate([{ $group: { _id: '$scanType', count: { $sum: 1 }, revenue: { $sum: '$amountPaid' } } }, { $sort: { count: -1 } }, { $limit: 10 }]),
      // Monthly trend (last 12 months)
      LabTest.aggregate([
        { $match: { createdAt: { $gte: new Date(now.getFullYear(), now.getMonth() - 11, 1) } } },
        { $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          revenue: { $sum: '$amountPaid' },
          count: { $sum: 1 }
        }},
        { $sort: { _id: 1 } }
      ])
    ]);

    // Last month revenue for growth
    const [lastLabRev, lastScanRev] = await Promise.all([
      LabTest.aggregate([{ $match: { createdAt: { $gte: lastMonthStart, $lte: lastMonthEnd } } }, { $group: { _id: null, paid: { $sum: '$amountPaid' } } }]),
      ScanRecord.aggregate([{ $match: { createdAt: { $gte: lastMonthStart, $lte: lastMonthEnd } } }, { $group: { _id: null, paid: { $sum: '$amountPaid' } } }])
    ]);

    const currentMonthRevenue = (monthlyLabRevenue[0]?.paid || 0) + (monthlyScanRevenue[0]?.paid || 0);
    const previousMonthRevenue = (lastLabRev[0]?.paid || 0) + (lastScanRev[0]?.paid || 0);
    const growth = previousMonthRevenue > 0 ? ((currentMonthRevenue - previousMonthRevenue) / previousMonthRevenue * 100).toFixed(1) : 0;

    const yearlyRevenue = (yearlyLabRevenue[0]?.paid || 0) + (yearlyScanRevenue[0]?.paid || 0);
    const completionRate = totalTests + totalScans > 0 ? (((completedTests + completedScans) / (totalTests + totalScans)) * 100).toFixed(1) : 0;

    res.json({
      success: true,
      data: {
        patients: { total: totalPatients, today: newPatientsToday, thisMonth: newPatientsMonth },
        labTests: { total: totalTests, completed: completedTests, pending: pendingTests, cancelled: cancelledTests, today: todayTests },
        scans: { total: totalScans, completed: completedScans, scheduled: scheduledScans, cancelled: cancelledScans, today: todayScans },
        revenue: {
          monthPaid: currentMonthRevenue,
          monthBilled: (monthlyLabRevenue[0]?.billed || 0) + (monthlyScanRevenue[0]?.billed || 0),
          yearlyPaid: yearlyRevenue,
          yearlyBilled: (yearlyLabRevenue[0]?.billed || 0) + (yearlyScanRevenue[0]?.billed || 0),
          lastMonth: previousMonthRevenue,
          growth: parseFloat(growth),
          labShare: monthlyLabRevenue[0]?.paid || 0,
          scanShare: monthlyScanRevenue[0]?.paid || 0,
        },
        staff: { active: activeStaff, total: totalStaff },
        avgLabPrice: avgLabRating[0]?.avg || 0,
        avgScanPrice: avgScanRating[0]?.avg || 0,
        completionRate: parseFloat(completionRate),
        topTests: testsByCategory,
        topScans: scansByType,
        monthlyTrend,
        businessHealth: parseFloat(growth) >= 0 ? 'growing' : 'declining',
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/financials/staff-leaderboard - Staff ranked by revenue with period filter
router.get('/staff-leaderboard', protect, async (req, res) => {
  try {
    const period = req.query.period || 'month'; // week, month, year, all
    const now = new Date();
    let startDate = null;

    if (period === 'week') {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
      startDate.setHours(0, 0, 0, 0);
    } else if (period === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (period === 'year') {
      startDate = new Date(now.getFullYear(), 0, 1);
    }

    const dateFilter = startDate ? { createdAt: { $gte: startDate } } : {};

    const [labByStaff, scanByStaff] = await Promise.all([
      LabTest.aggregate([
        { $match: { orderedBy: { $ne: null }, ...dateFilter } },
        { $group: {
          _id: '$orderedBy',
          totalRevenue: { $sum: '$amountPaid' },
          totalBilled: { $sum: '$price' },
          services: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } }
        }},
        { $lookup: { from: 'staffs', localField: '_id', foreignField: '_id', as: 'staff' } },
        { $unwind: '$staff' },
        { $project: {
          staffName: { $concat: ['$staff.firstName', ' ', '$staff.lastName'] },
          role: '$staff.role',
          totalRevenue: 1, totalBilled: 1, services: 1, completed: 1,
          serviceType: { $literal: 'lab' }
        }}
      ]),
      ScanRecord.aggregate([
        { $match: { performedBy: { $ne: null }, ...dateFilter } },
        { $group: {
          _id: '$performedBy',
          totalRevenue: { $sum: '$amountPaid' },
          totalBilled: { $sum: '$price' },
          services: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } }
        }},
        { $lookup: { from: 'staffs', localField: '_id', foreignField: '_id', as: 'staff' } },
        { $unwind: '$staff' },
        { $project: {
          staffName: { $concat: ['$staff.firstName', ' ', '$staff.lastName'] },
          role: '$staff.role',
          totalRevenue: 1, totalBilled: 1, services: 1, completed: 1,
          serviceType: { $literal: 'scan' }
        }}
      ])
    ]);

    // Merge by staffId — one staff can do both lab and scan
    const staffMap = {};
    [...labByStaff, ...scanByStaff].forEach(s => {
      const id = s._id.toString();
      if (!staffMap[id]) {
        staffMap[id] = {
          _id: id,
          staffName: s.staffName,
          role: s.role,
          totalRevenue: 0,
          totalBilled: 0,
          labRevenue: 0,
          scanRevenue: 0,
          labServices: 0,
          scanServices: 0,
          services: 0,
          completed: 0,
        };
      }
      staffMap[id].totalRevenue += s.totalRevenue;
      staffMap[id].totalBilled += s.totalBilled;
      staffMap[id].services += s.services;
      staffMap[id].completed += s.completed;
      if (s.serviceType === 'lab') {
        staffMap[id].labRevenue = s.totalRevenue;
        staffMap[id].labServices = s.services;
      } else {
        staffMap[id].scanRevenue = s.totalRevenue;
        staffMap[id].scanServices = s.services;
      }
    });

    const leaderboard = Object.values(staffMap)
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .map((s, i) => ({ ...s, rank: i + 1 }));

    // Period totals
    const [periodLabTotal, periodScanTotal] = await Promise.all([
      LabTest.aggregate([{ $match: dateFilter }, { $group: { _id: null, total: { $sum: '$amountPaid' } } }]),
      ScanRecord.aggregate([{ $match: dateFilter }, { $group: { _id: null, total: { $sum: '$amountPaid' } } }])
    ]);
    const periodTotal = (periodLabTotal[0]?.total || 0) + (periodScanTotal[0]?.total || 0);

    res.json({
      success: true,
      data: { leaderboard, periodTotal, period }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/financials/profit-loss - Profit & Loss by period
router.get('/profit-loss', protect, authorize('admin'), async (req, res) => {
  try {
    const period = req.query.period || 'month'; // month, quarter, year
    const now = new Date();
    let startDate;

    if (period === 'quarter') {
      const qMonth = Math.floor(now.getMonth() / 3) * 3;
      startDate = new Date(now.getFullYear(), qMonth, 1);
    } else if (period === 'year') {
      startDate = new Date(now.getFullYear(), 0, 1);
    } else {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    const dateFilter = { createdAt: { $gte: startDate } };
    const expenseDateFilter = { date: { $gte: startDate } };

    const [labRevenue, scanRevenue, totalExpenses, expensesByCategory] = await Promise.all([
      LabTest.aggregate([{ $match: dateFilter }, { $group: { _id: null, revenue: { $sum: '$amountPaid' }, billed: { $sum: '$price' } } }]),
      ScanRecord.aggregate([{ $match: dateFilter }, { $group: { _id: null, revenue: { $sum: '$amountPaid' }, billed: { $sum: '$price' } } }]),
      Expense.aggregate([{ $match: expenseDateFilter }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Expense.aggregate([{ $match: expenseDateFilter }, { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } }, { $sort: { total: -1 } }]),
    ]);

    const revenue = (labRevenue[0]?.revenue || 0) + (scanRevenue[0]?.revenue || 0);
    const billed = (labRevenue[0]?.billed || 0) + (scanRevenue[0]?.billed || 0);
    const expenses = totalExpenses[0]?.total || 0;
    const netProfit = revenue - expenses;
    const profitMargin = revenue > 0 ? ((netProfit / revenue) * 100).toFixed(1) : 0;

    res.json({
      success: true,
      data: {
        period,
        revenue,
        billed,
        labRevenue: labRevenue[0]?.revenue || 0,
        scanRevenue: scanRevenue[0]?.revenue || 0,
        expenses,
        expensesByCategory,
        netProfit,
        profitMargin: parseFloat(profitMargin),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/financials/tat-analytics - Turnaround Time analytics
router.get('/tat-analytics', protect, async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Lab TAT by category
    const labTAT = await LabTest.aggregate([
      { $match: { status: 'completed', completedAt: { $ne: null }, createdAt: { $gte: startDate } } },
      { $addFields: { tatHours: { $divide: [{ $subtract: ['$completedAt', '$createdAt'] }, 3600000] } } },
      { $group: {
        _id: '$testCategory',
        avgTAT: { $avg: '$tatHours' },
        minTAT: { $min: '$tatHours' },
        maxTAT: { $max: '$tatHours' },
        count: { $sum: 1 },
      }},
      { $sort: { avgTAT: -1 } },
    ]);

    // Scan TAT by type
    const scanTAT = await ScanRecord.aggregate([
      { $match: { status: 'completed', completedAt: { $ne: null }, createdAt: { $gte: startDate } } },
      { $addFields: { tatHours: { $divide: [{ $subtract: ['$completedAt', '$createdAt'] }, 3600000] } } },
      { $group: {
        _id: '$scanType',
        avgTAT: { $avg: '$tatHours' },
        minTAT: { $min: '$tatHours' },
        maxTAT: { $max: '$tatHours' },
        count: { $sum: 1 },
      }},
      { $sort: { avgTAT: -1 } },
    ]);

    // Daily trend
    const labTrend = await LabTest.aggregate([
      { $match: { status: 'completed', completedAt: { $ne: null }, createdAt: { $gte: startDate } } },
      { $addFields: { tatHours: { $divide: [{ $subtract: ['$completedAt', '$createdAt'] }, 3600000] } } },
      { $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } },
        avgTAT: { $avg: '$tatHours' },
        count: { $sum: 1 },
      }},
      { $sort: { _id: 1 } },
    ]);

    // Overall averages
    const overallLab = labTAT.length > 0
      ? labTAT.reduce((sum, c) => sum + c.avgTAT * c.count, 0) / labTAT.reduce((sum, c) => sum + c.count, 0)
      : 0;
    const overallScan = scanTAT.length > 0
      ? scanTAT.reduce((sum, c) => sum + c.avgTAT * c.count, 0) / scanTAT.reduce((sum, c) => sum + c.count, 0)
      : 0;

    res.json({
      success: true,
      data: {
        labTAT,
        scanTAT,
        trend: labTrend,
        overallAvg: { lab: Math.round(overallLab * 10) / 10, scan: Math.round(overallScan * 10) / 10 },
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
