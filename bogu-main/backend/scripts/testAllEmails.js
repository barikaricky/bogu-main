/**
 * testAllEmails.js
 * Sends every BOGU email template to barikaricky@gmail.com with realistic mock data.
 * Run: node --env-file=.env scripts/testAllEmails.js
 */

import {
  sendWelcomeEmail,
  sendResetCodeEmail,
  sendPerformanceEmail,
  sendDailyOpsSummary,
  sendMonthlyFinancialReport,
  sendResultReadyEmail,
  sendAppointmentReminderEmail,
  sendPaymentReminderEmail,
  sendMaintenanceDueEmail,
} from '../services/emailService.js';

const TEST_EMAIL = 'barikaricky@gmail.com';
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

// ─── Mock Data ────────────────────────────────────────────────

const adminStaff = {
  firstName: 'Richard',
  lastName:  'Barikar',
  email:     TEST_EMAIL,
  role:      'admin',
  department:'administration',
};

const labTechStaff = {
  firstName: 'Chidi',
  lastName:  'Okonkwo',
  email:     TEST_EMAIL,
  role:      'lab_technician',
  department:'laboratory',
};

const sonographerStaff = {
  firstName: 'Stephanie',
  lastName:  'Nwosu',
  email:     TEST_EMAIL,
  role:      'sonographer',
  department:'ultrasound',
};

const receptionistStaff = {
  firstName: 'Amara',
  lastName:  'Eze',
  email:     TEST_EMAIL,
  role:      'receptionist',
  department:'reception',
};

const mockPatient = {
  firstName: 'Ruth',
  lastName:  'Anthony',
  email:     TEST_EMAIL,
};

const dailyStatsBase = {
  newPatients:      12,
  testsCompleted:   31,
  scansCompleted:   14,
  revenue:          187500,
  labRevenue:       112500,
  scanRevenue:       75000,
  pendingTests:       7,
  pendingScans:       3,
  outstandingAmount: 45000,
};

const monthlyStats = {
  monthLabel:     'March 2026',
  revenue:       4250000,
  labRevenue:    2500000,
  scanRevenue:   1750000,
  expenses:       980000,
  netProfit:     3270000,
  totalPatients:    1240,
  newPatients:       318,
  outstanding:    215000,
  topServices: [
    { name: 'Full Blood Count (FBC)',         count: 187, revenue: 560100 },
    { name: 'Obstetric Scan',                  count: 142, revenue: 710000 },
    { name: 'Hepatitis B Surface Antigen',     count: 128, revenue: 256000 },
    { name: 'Abdomino-Pelvic Scan',            count: 116, revenue: 580000 },
    { name: 'Urinalysis (UA)',                 count: 104, revenue: 208000 },
  ],
};

const performanceStats = {
  completed:    28,
  pending:       3,
  total:        31,
  revenue:   112500,
  periodLabel: '14 Apr – 20 Apr 2026',
};

// ─── Send Tests ───────────────────────────────────────────────

async function run() {
  const results = [];

  const send = async (label, fn) => {
    try {
      await fn();
      console.log(`  ✅  ${label}`);
      results.push({ label, ok: true });
    } catch (err) {
      console.error(`  ❌  ${label}: ${err.message}`);
      results.push({ label, ok: false, err: err.message });
    }
    await delay(1200); // stay well within Resend rate limit
  };

  console.log('\n📧  BOGU Email Test Suite — sending to:', TEST_EMAIL);
  console.log('──────────────────────────────────────────────────────\n');

  // 1. Welcome
  await send('Welcome Email (Admin)', () =>
    sendWelcomeEmail(adminStaff));

  // 2. Password Reset Code
  await send('Password Reset Code', () =>
    sendResetCodeEmail(TEST_EMAIL, 'Richard', '847291'));

  // 3. Performance Report — weekly (lab tech)
  await send('Weekly Performance Report (Lab Tech)', () =>
    sendPerformanceEmail(labTechStaff, performanceStats, 'weekly'));

  // 3b. Performance Report — monthly (sonographer)
  await send('Monthly Performance Report (Sonographer)', () =>
    sendPerformanceEmail(sonographerStaff, { ...performanceStats, periodLabel: 'March 2026' }, 'monthly'));

  // 4a. Daily Ops — Admin (full financial view)
  await send('Daily Ops — Admin', () =>
    sendDailyOpsSummary(adminStaff, {
      ...dailyStatsBase,
      myEarnings: 0, myTestsCompleted: 0, myScansCompleted: 0,
    }));

  // 4b. Daily Ops — Lab Technician (personal earnings + lab view)
  await send('Daily Ops — Lab Technician', () =>
    sendDailyOpsSummary(labTechStaff, {
      ...dailyStatsBase,
      myEarnings:       87500,
      myTestsCompleted:    24,
      myScansCompleted:     0,
    }));

  // 4c. Daily Ops — Sonographer (personal earnings + scan view)
  await send('Daily Ops — Sonographer', () =>
    sendDailyOpsSummary(sonographerStaff, {
      ...dailyStatsBase,
      myEarnings:       62500,
      myTestsCompleted:     0,
      myScansCompleted:    11,
    }));

  // 4d. Daily Ops — Receptionist
  await send('Daily Ops — Receptionist', () =>
    sendDailyOpsSummary(receptionistStaff, {
      ...dailyStatsBase,
      myEarnings: 0, myTestsCompleted: 0, myScansCompleted: 0,
    }));

  // 5. Monthly Financial Report (Admin)
  await send('Monthly Financial Report (Admin)', () =>
    sendMonthlyFinancialReport(adminStaff, monthlyStats));

  // 6. Patient Result Ready — Lab Test
  await send('Patient Result Ready (Lab Test)', () =>
    sendResultReadyEmail(mockPatient, {
      testId:   'LT-2026-04847',
      testName: 'Full Blood Count + Differential',
    }));

  // 6b. Patient Result Ready — Scan
  await send('Patient Result Ready (Scan)', () =>
    sendResultReadyEmail(mockPatient, {
      scanId:   'SC-2026-02194',
      scanName: 'Obstetric Scan',
    }));

  // 7. Appointment Reminder
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 30, 0, 0);
  await send('Appointment Reminder', () =>
    sendAppointmentReminderEmail(mockPatient, {
      scanId:      'SC-2026-02201',
      scanName:    'Pelvic Scan',
      scheduledAt: tomorrow,
    }));

  // 8. Payment Reminder
  await send('Payment Reminder', () =>
    sendPaymentReminderEmail(mockPatient, [
      { testId: 'LT-2026-04791', testName: 'Hepatitis B Surface Antigen', price: 3500, amountPaid: 0 },
      { scanId: 'SC-2026-02188', scanName: 'Abdomino-Pelvic Scan',        price: 6000, amountPaid: 2000 },
    ]));

  // 9. Equipment Maintenance Due
  await send('Equipment Maintenance Due', () =>
    sendMaintenanceDueEmail(adminStaff, [
      { equipmentId: 'EQ-001', name: 'Mindray Ultrasound Machine',  department: 'Ultrasound',  nextMaintenanceDate: new Date(Date.now() + 2 * 86400000) },
      { equipmentId: 'EQ-007', name: 'Haematology Analyser (ERBA)', department: 'Laboratory',  nextMaintenanceDate: new Date(Date.now() + 5 * 86400000) },
      { equipmentId: 'EQ-012', name: 'Centrifuge Unit A',           department: 'Laboratory',  nextMaintenanceDate: new Date(Date.now() + 6 * 86400000) },
    ]));

  // ── Summary ──
  console.log('\n──────────────────────────────────────────────────────');
  const passed = results.filter(r => r.ok).length;
  const failed = results.filter(r => !r.ok).length;
  console.log(`\n📊  Results: ${passed} sent · ${failed} failed\n`);
  if (failed > 0) {
    results.filter(r => !r.ok).forEach(r => console.error(`  ✗ ${r.label}: ${r.err}`));
  }
}

run().catch(console.error);
