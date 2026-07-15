import cron from 'node-cron';
import Staff from '../models/Staff.js';
import {
  sendPerformanceEmail,
  sendDailyOpsSummary,
  sendMonthlyFinancialReport,
  sendAppointmentReminderEmail,
  sendPaymentReminderEmail,
  sendMaintenanceDueEmail,
} from './emailService.js';

// Dynamically import models so this file loads even if models aren't registered yet
async function getModels() {
  const { default: LabTest } = await import('../models/LabTest.js');
  const { default: ScanRecord } = await import('../models/ScanRecord.js');
  const { default: Patient } = await import('../models/Patient.js');
  const { default: Expense } = await import('../models/Expense.js');
  return { LabTest, ScanRecord, Patient, Expense };
}

/**
 * Collect stats for a staff member within a date range.
 * Uses processedBy (LabTest) and performedBy (ScanRecord) as the "did the work" fields.
 */
async function collectStaffStats(staffId, startDate, endDate, periodLabel) {
  const { LabTest, ScanRecord } = await getModels();
  const dateFilter = { createdAt: { $gte: startDate, $lte: endDate } };

  const [labTests, scans] = await Promise.all([
    LabTest.find({ processedBy: staffId, ...dateFilter }),
    ScanRecord.find({ performedBy: staffId, ...dateFilter }),
  ]);

  const allItems = [...labTests, ...scans];
  const completed = allItems.filter(i => i.status === 'completed').length;
  const pending   = allItems.filter(i => ['pending', 'processing', 'sample_collected'].includes(i.status)).length;
  const total     = allItems.length;
  const revenue   = allItems
    .filter(i => i.status === 'completed')
    .reduce((sum, i) => sum + (i.amountPaid || 0), 0);

  return { completed, pending, total, revenue, periodLabel };
}

/**
 * Run the report for all active staff and send emails.
 */
async function runReport(period) {
  const now = new Date();
  let startDate, periodLabel;

  if (period === 'weekly') {
    startDate = new Date(now);
    startDate.setDate(now.getDate() - 7);
    const from = startDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
    const to   = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    periodLabel = `${from} – ${to}`;
  } else {
    // Monthly: first day of the previous month to last day
    startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    periodLabel = startDate.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    now.setTime(endMonth.getTime()); // adjust 'now' to end of last month
  }

  let activeStaff;
  try {
    activeStaff = await Staff.find({ isActive: true });
  } catch (err) {
    console.error('[Cron] Failed to fetch active staff:', err.message);
    return;
  }

  for (const staff of activeStaff) {
    try {
      const stats = await collectStaffStats(staff._id, startDate, now, periodLabel);
      // Only email if they had any activity, or always email — up to preference.
      // Here we email all active staff regardless.
      await sendPerformanceEmail(staff, stats, period);
      console.log(`[Cron] ${period} report sent to ${staff.email}`);
    } catch (err) {
      console.error(`[Cron] Failed to send ${period} report to ${staff.email}:`, err.message);
    }
  }
}

/**
 * Start all scheduled cron jobs.
 * Call this once after the DB connection is established.
 */
export function startCronJobs() {
  // Every Monday at 08:00
  cron.schedule('0 8 * * 1', () => {
    console.log('[Cron] Running weekly performance report...');
    runReport('weekly').catch(console.error);
  }, { timezone: 'Africa/Accra' });

  // 1st of every month at 08:00
  cron.schedule('0 8 1 * *', () => {
    console.log('[Cron] Running monthly performance report...');
    runReport('monthly').catch(console.error);
  }, { timezone: 'Africa/Accra' });

  // Daily Ops Summary at 20:00
  cron.schedule('0 20 * * *', () => {
    console.log('[Cron] Running daily ops summary...');
    runDailyOpsSummary().catch(console.error);
  }, { timezone: 'Africa/Accra' });

  // Monthly Financial Report on the 1st at 09:00 (admin only)
  cron.schedule('0 9 1 * *', () => {
    console.log('[Cron] Running monthly financial report...');
    runMonthlyFinancialReport().catch(console.error);
  }, { timezone: 'Africa/Accra' });

  // Appointment Reminders daily at 07:00
  cron.schedule('0 7 * * *', () => {
    console.log('[Cron] Running appointment reminders...');
    runAppointmentReminders().catch(console.error);
  }, { timezone: 'Africa/Accra' });

  // Payment Reminders every Monday at 10:00
  cron.schedule('0 10 * * 1', () => {
    console.log('[Cron] Running payment reminders...');
    runPaymentReminders().catch(console.error);
  }, { timezone: 'Africa/Accra' });

  // Equipment Maintenance Due every Monday at 09:00
  cron.schedule('0 9 * * 1', () => {
    console.log('[Cron] Running equipment maintenance check...');
    runMaintenanceDueCheck().catch(console.error);
  }, { timezone: 'Africa/Accra' });

  console.log('[Cron] All cron jobs scheduled (daily ops 20:00, weekly Mon 08:00, monthly 1st 08:00+09:00, appointment 07:00, payment Mon 10:00, maintenance Mon 09:00 WAT)');
}

// ─── Daily Ops Summary ───────────────────────────────────────
async function runDailyOpsSummary() {
  const { LabTest, ScanRecord, Patient } = await getModels();

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);
  const todayFilter = { createdAt: { $gte: todayStart, $lte: todayEnd } };

  const [newPatients, labTestsToday, scansToday, pendingLabTests, pendingScans] = await Promise.all([
    Patient.countDocuments(todayFilter),
    LabTest.find(todayFilter),
    ScanRecord.find(todayFilter),
    LabTest.find({ status: { $in: ['pending', 'processing', 'sample_collected'] } }),
    ScanRecord.find({ status: { $in: ['scheduled', 'in_progress'] } }),
  ]);

  const testsCompleted  = labTestsToday.filter(t => t.status === 'completed').length;
  const scansCompleted  = scansToday.filter(s => s.status === 'completed').length;
  const labRevenue      = labTestsToday.filter(t => t.status === 'completed').reduce((sum, t) => sum + (t.amountPaid || 0), 0);
  const scanRevenue     = scansToday.filter(s => s.status === 'completed').reduce((sum, s) => sum + (s.amountPaid || 0), 0);
  const revenue         = labRevenue + scanRevenue;
  const outstandingAmount = [...pendingLabTests, ...pendingScans]
    .reduce((sum, i) => sum + ((i.price || 0) - (i.amountPaid || 0)), 0);

  const baseStats = {
    newPatients, testsCompleted, scansCompleted,
    revenue, labRevenue, scanRevenue,
    pendingTests: pendingLabTests.length,
    pendingScans: pendingScans.length,
    outstandingAmount,
  };

  const activeStaff = await Staff.find({ isActive: true });
  for (const staff of activeStaff) {
    try {
      // Per-staff personal earnings for the day
      const [myLabs, myScans] = await Promise.all([
        LabTest.find({ processedBy: staff._id, status: 'completed', createdAt: { $gte: todayStart, $lte: todayEnd } }),
        ScanRecord.find({ performedBy: staff._id, status: 'completed', createdAt: { $gte: todayStart, $lte: todayEnd } }),
      ]);
      const myEarnings       = [...myLabs, ...myScans].reduce((sum, i) => sum + (i.amountPaid || 0), 0);
      const myTestsCompleted = myLabs.length;
      const myScansCompleted = myScans.length;

      await sendDailyOpsSummary(staff, {
        ...baseStats,
        myEarnings,
        myTestsCompleted,
        myScansCompleted,
      });
      console.log(`[Cron] Daily ops summary sent to ${staff.email}`);
    } catch (err) {
      console.error(`[Cron] Failed daily ops to ${staff.email}:`, err.message);
    }
  }
}

// ─── Monthly Financial Report (admin only) ────────────────────
async function runMonthlyFinancialReport() {
  const { LabTest, ScanRecord, Patient, Expense } = await getModels();

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
  const dateFilter = { createdAt: { $gte: monthStart, $lte: monthEnd } };
  const monthLabel = monthStart.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

  const [labTests, scans, expenses, totalPatients, newPatients] = await Promise.all([
    LabTest.find(dateFilter),
    ScanRecord.find(dateFilter),
    Expense.find({ date: { $gte: monthStart, $lte: monthEnd } }),
    Patient.countDocuments(),
    Patient.countDocuments(dateFilter),
  ]);

  const labRevenue = labTests.filter(t => t.status === 'completed').reduce((s, t) => s + (t.amountPaid || 0), 0);
  const scanRevenue = scans.filter(s => s.status === 'completed').reduce((s, sc) => s + (sc.amountPaid || 0), 0);
  const revenue = labRevenue + scanRevenue;
  const expenseTotal = expenses.reduce((s, e) => s + (e.amount || 0), 0);
  const outstanding = [...labTests, ...scans]
    .filter(i => ['unpaid', 'partial'].includes(i.paymentStatus))
    .reduce((s, i) => s + ((i.price || 0) - (i.amountPaid || 0)), 0);

  // Top services
  const serviceCounts = {};
  [...labTests, ...scans].filter(i => i.status === 'completed').forEach(i => {
    const name = i.testName || i.scanName || 'Unknown';
    if (!serviceCounts[name]) serviceCounts[name] = { name, count: 0, revenue: 0 };
    serviceCounts[name].count++;
    serviceCounts[name].revenue += i.amountPaid || 0;
  });
  const topServices = Object.values(serviceCounts).sort((a, b) => b.count - a.count).slice(0, 5);

  const testsCompleted = labTests.filter(t => t.status === 'completed').length;
  const scansCompleted = scans.filter(s => s.status === 'completed').length;

  const stats = {
    monthLabel, revenue, labRevenue, scanRevenue,
    expenses: expenseTotal, netProfit: revenue - expenseTotal,
    totalPatients, newPatients, testsCompleted, scansCompleted,
    outstanding, topServices,
  };

  const admins = await Staff.find({ isActive: true, role: 'admin' });
  for (const admin of admins) {
    try {
      await sendMonthlyFinancialReport(admin, stats);
      console.log(`[Cron] Monthly financial report sent to ${admin.email}`);
    } catch (err) {
      console.error(`[Cron] Failed monthly financial to ${admin.email}:`, err.message);
    }
  }
}

// ─── Appointment Reminders (24h before scheduled scan) ────────
async function runAppointmentReminders() {
  const { ScanRecord, Patient } = await getModels();

  // Find scans scheduled for tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStart = new Date(tomorrow);
  tomorrowStart.setHours(0, 0, 0, 0);
  const tomorrowEnd = new Date(tomorrow);
  tomorrowEnd.setHours(23, 59, 59, 999);

  const scans = await ScanRecord.find({
    scheduledAt: { $gte: tomorrowStart, $lte: tomorrowEnd },
    status: 'scheduled',
  }).populate('patient');

  for (const scan of scans) {
    if (!scan.patient?.email) continue;
    try {
      await sendAppointmentReminderEmail(scan.patient, scan);
      console.log(`[Cron] Appointment reminder sent to ${scan.patient.email} for ${scan.scanId}`);
    } catch (err) {
      console.error(`[Cron] Failed appointment reminder for ${scan.scanId}:`, err.message);
    }
  }
}

// ─── Payment Reminders (unpaid/partial >7 days) ──────────────
async function runPaymentReminders() {
  const { LabTest, ScanRecord, Patient } = await getModels();

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const overdueFilter = {
    paymentStatus: { $in: ['unpaid', 'partial'] },
    createdAt: { $lte: sevenDaysAgo },
    status: { $ne: 'cancelled' },
  };

  const [overdueLabs, overdueScans] = await Promise.all([
    LabTest.find(overdueFilter).populate('patient'),
    ScanRecord.find(overdueFilter).populate('patient'),
  ]);

  // Group by patient
  const byPatient = {};
  [...overdueLabs, ...overdueScans].forEach(service => {
    if (!service.patient?._id) return;
    const pid = service.patient._id.toString();
    if (!byPatient[pid]) byPatient[pid] = { patient: service.patient, services: [] };
    byPatient[pid].services.push(service);
  });

  for (const { patient, services } of Object.values(byPatient)) {
    if (!patient.email) continue;
    try {
      await sendPaymentReminderEmail(patient, services);
      console.log(`[Cron] Payment reminder sent to ${patient.email} (${services.length} services)`);
    } catch (err) {
      console.error(`[Cron] Failed payment reminder for ${patient.email}:`, err.message);
    }
  }
}

// ─── Equipment Maintenance Due Check ─────────────────────────
async function runMaintenanceDueCheck() {
  const { default: Equipment } = await import('../models/Equipment.js');

  const sevenDays = new Date();
  sevenDays.setDate(sevenDays.getDate() + 7);

  const dueEquipment = await Equipment.find({
    nextMaintenanceDate: { $lte: sevenDays },
    status: { $nin: ['decommissioned'] },
  });

  if (dueEquipment.length === 0) {
    console.log('[Cron] No equipment maintenance due in next 7 days');
    return;
  }

  const admins = await Staff.find({ isActive: true, role: 'admin' });
  for (const admin of admins) {
    try {
      await sendMaintenanceDueEmail(admin, dueEquipment);
      console.log(`[Cron] Maintenance due email sent to ${admin.email} (${dueEquipment.length} items)`);
    } catch (err) {
      console.error(`[Cron] Failed maintenance due email to ${admin.email}:`, err.message);
    }
  }
}
