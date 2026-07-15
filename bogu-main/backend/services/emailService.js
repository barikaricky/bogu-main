import { Resend } from 'resend';

// ── Configuration ────────────────────────────────────────────
const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM    = process.env.RESEND_FROM || 'Bogu Diagnostics <bogu@scopex.org>';
const SITE_URL = (process.env.FRONTEND_URL || 'https://boguadmin.netlify.app').replace(/\/$/, '');
const LOGO_URL = `${SITE_URL}/email/logo.jpg`;
const SCAN_URL = `${SITE_URL}/email/scan.jpg`;

// ── Initialize Resend lazily with error handling ──────────────
let resend = null;
let resendInitError = null;

function getResendClient() {
  if (!RESEND_API_KEY) {
    const msg = 'Missing RESEND_API_KEY environment variable. Email service is disabled.';
    if (!resendInitError) {
      console.error(`[EmailService] ${msg}`);
      resendInitError = msg;
    }
    return null;
  }
  if (!resend) {
    try {
      resend = new Resend(RESEND_API_KEY);
    } catch (err) {
      const msg = `Failed to initialize Resend: ${err.message}`;
      console.error(`[EmailService] ${msg}`);
      resendInitError = msg;
      return null;
    }
  }
  return resend;
}

// ── Naira currency formatter (platform-wide) ─────────────────
const fmt = (v) => `₦${(v || 0).toLocaleString()}`;

// ── Core send helper ─────────────────────────────────────────
async function sendEmail({ to, subject, html }) {
  const resendClient = getResendClient();
  if (!resendClient) {
    const msg = `Email delivery skipped: RESEND_API_KEY not configured. To: ${to}, Subject: ${subject}`;
    console.warn(`[EmailService] ${msg}`);
    return { success: false, error: msg };
  }
  try {
    const { error } = await resendClient.emails.send({ from: FROM, to, subject, html });
    if (error) throw new Error(`Resend error: ${error.message}`);
    return { success: true };
  } catch (err) {
    console.error(`[EmailService] Failed to send email to ${to}:`, err.message);
    throw err;
  }
}

// ── Key-value info table ─────────────────────────────────────
function infoTable(rows) {
  const cells = rows.map(([lbl, val]) =>
    `<tr>
      <td style="padding:7px 0;color:#888;font-size:13px;font-family:'Segoe UI',Arial,sans-serif;width:45%;vertical-align:top;">${lbl}</td>
      <td style="padding:7px 0;color:#1a1a2e;font-size:13px;font-weight:600;font-family:'Segoe UI',Arial,sans-serif;">${val}</td>
    </tr>`
  ).join('');
  return `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f8faff;border-radius:8px;border:1px solid #e4e9f2;margin-bottom:24px;"><tr><td style="padding:16px 20px;"><table width="100%" cellpadding="0" cellspacing="0" border="0">${cells}</table></td></tr></table>`;
}

// ── Stats boxes grid ─────────────────────────────────────────
function statsGrid(stats) {
  const cells = stats.map((s, i) => {
    const pl = i === 0 ? '0' : '6px';
    const pr = i === stats.length - 1 ? '0' : '6px';
    const sz  = stats.length > 2 ? '22' : '28';
    return `<td style="padding:0 ${pr} 0 ${pl};"><div style="background:${s.bg || '#f0f4ff'};border-radius:10px;padding:18px;text-align:center;"><p style="color:${s.color || '#1565C0'};font-size:${sz}px;font-weight:700;margin:0;font-family:'Segoe UI',Arial,sans-serif;">${s.value}</p><p style="color:#666;font-size:11px;margin:4px 0 0;font-family:'Segoe UI',Arial,sans-serif;">${s.label}</p></div></td>`;
  }).join('');
  return `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:24px;"><tr>${cells}</tr></table>`;
}

// ── Alert / info box ─────────────────────────────────────────
function alertBox(msg, type = 'warning') {
  const t = {
    warning: { bg: '#fff8e1', bd: '#f59e0b', tx: '#92400e' },
    success: { bg: '#f0fff4', bd: '#16a34a', tx: '#14532d' },
    danger:  { bg: '#fef2f2', bd: '#ef4444', tx: '#7f1d1d' },
    info:    { bg: '#eff6ff', bd: '#3b82f6', tx: '#1e40af' },
  }[type] || { bg: '#fff8e1', bd: '#f59e0b', tx: '#92400e' };
  return `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${t.bg};border-left:4px solid ${t.bd};border-radius:4px;margin-bottom:20px;"><tr><td style="padding:12px 16px;color:${t.tx};font-size:13px;line-height:1.6;font-family:'Segoe UI',Arial,sans-serif;">${msg}</td></tr></table>`;
}

// ── CTA button ───────────────────────────────────────────────
function ctaBtn(text, url) {
  return `<table cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;"><tr><td style="background:#1565C0;border-radius:8px;"><a href="${url}" style="display:inline-block;padding:14px 32px;color:#ffffff;font-weight:600;font-size:15px;text-decoration:none;font-family:'Segoe UI',Arial,sans-serif;">${text} →</a></td></tr></table>`;
}

// ── OTP code box ─────────────────────────────────────────────
function codeBox(code) {
  return `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:24px;"><tr><td align="center"><table cellpadding="0" cellspacing="0" border="0" style="background:#1a1a2e;border-radius:12px;"><tr><td style="padding:28px 40px;"><p style="color:#aab4cc;font-size:11px;text-transform:uppercase;letter-spacing:2px;margin:0 0 12px;font-family:'Segoe UI',Arial,sans-serif;text-align:center;">Verification Code</p><p style="color:#ffffff;font-size:40px;font-weight:700;letter-spacing:14px;margin:0;font-family:'Courier New',monospace;text-align:center;">${code}</p></td></tr></table></td></tr></table>`;
}

// ── Master layout wrapper ────────────────────────────────────
function wrap({ subject, preheader = '', heroUrl = '', accentColor = '#1565C0', headerTitle = '', headerSubtitle = '', content }) {
  const yr = new Date().getFullYear();

  const heroRow = heroUrl
    ? `<tr><td style="padding:0;line-height:0;"><img src="${heroUrl}" alt="BOGU Diagnostics" width="560" style="width:100%;max-width:560px;height:210px;object-fit:cover;display:block;border:0;" /></td></tr>`
    : '';

  const headerRow = (!heroUrl && headerTitle)
    ? `<tr><td style="background:${accentColor};padding:28px 40px;"><h1 style="color:#fff;margin:0;font-size:21px;font-weight:700;font-family:'Segoe UI',Arial,sans-serif;">${headerTitle}</h1>${headerSubtitle ? `<p style="color:rgba(255,255,255,0.82);margin:6px 0 0;font-size:13px;font-family:'Segoe UI',Arial,sans-serif;">${headerSubtitle}</p>` : ''}</td></tr>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<meta http-equiv="Content-Type" content="text/html; charset=UTF-8"/>
<title>${subject}</title>
<style>
body,table,td{margin:0;padding:0;}
img{border:0;-ms-interpolation-mode:bicubic;max-width:100%;}
table{border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt;}
@media only screen and (max-width:620px){.ew{width:100%!important;}.ec{padding:24px 20px!important;}}
</style>
</head>
<body style="margin:0;padding:0;background:#f2f4f8;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${preheader}&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;</div>
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f2f4f8;padding:40px 20px;">
<tr><td align="center">
  <table class="ew" width="560" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.10);">
    <!-- LOGO -->
    <tr>
      <td align="center" style="padding:28px 40px 20px;background:#ffffff;border-bottom:1px solid #f0f0f0;">
        <a href="${SITE_URL}" style="text-decoration:none;display:block;">
          <img src="${LOGO_URL}" alt="BOGU Diagnostics" width="160" style="height:auto;display:block;margin:0 auto;border:0;"/>
        </a>
      </td>
    </tr>
    ${heroRow}
    ${headerRow}
    <!-- CONTENT -->
    <tr><td class="ec" style="padding:36px 40px;">${content}</td></tr>
    <!-- CONTACT STRIP -->
    <tr><td style="background:#f8f9ff;border-top:1px solid #e8ecf4;padding:18px 40px;">
      <p style="color:#888;font-size:12px;margin:0;font-family:'Segoe UI',Arial,sans-serif;">
        Questions? Reach us at <a href="mailto:bogu@scopex.org" style="color:#1565C0;text-decoration:none;">bogu@scopex.org</a>
      </p>
    </td></tr>
    <!-- FOOTER -->
    <tr><td style="background:#1a1a2e;padding:24px 40px;text-align:center;">
      <p style="color:rgba(255,255,255,0.45);font-size:11px;font-family:'Segoe UI',Arial,sans-serif;margin:0;line-height:1.8;">
        © ${yr} BOGU Diagnostics &nbsp;·&nbsp; boguadmin.netlify.app<br/>
        Automated notification — please do not reply directly to this email.
      </p>
    </td></tr>
  </table>
  <p style="color:#aaa;font-size:11px;font-family:'Segoe UI',Arial,sans-serif;margin:16px 0 0;text-align:center;">BOGU Diagnostics, Accra, Ghana</p>
</td></tr>
</table>
</body>
</html>`;
}

// ─────────────────────────────────────────────────────────────
// 1. Welcome Email
// ─────────────────────────────────────────────────────────────
export async function sendWelcomeEmail(staff) {
  const roleLabel = (staff.role || '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  const deptLabel = (staff.department || '').replace(/\b\w/g, c => c.toUpperCase());
  const loginUrl  = `${SITE_URL}/dashboard/login`;

  const content = `
    <h2 style="color:#1a1a2e;margin:0 0 8px;font-size:22px;font-family:'Segoe UI',Arial,sans-serif;">Welcome, ${staff.firstName}! 👋</h2>
    <p style="color:#555;font-size:14px;line-height:1.7;margin:0 0 24px;font-family:'Segoe UI',Arial,sans-serif;">
      Your staff account on <strong>BOGU Diagnostics Laboratory Management System</strong> has been created successfully. Here are your account details:
    </p>
    ${infoTable([
      ['Full Name',      `${staff.firstName} ${staff.lastName}`],
      ['Email Address',  staff.email],
      ['Role',           roleLabel],
      ['Department',     deptLabel],
      ['Registered On',  new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })],
    ])}
    <p style="color:#555;font-size:14px;line-height:1.7;margin:0 0 24px;font-family:'Segoe UI',Arial,sans-serif;">
      Use your email and the password you set during registration to sign in. You can update your password anytime from your profile settings.
    </p>
    ${ctaBtn('Sign In to Dashboard', loginUrl)}
    <p style="color:#999;font-size:12px;margin:0;border-top:1px solid #eee;padding-top:18px;font-family:'Segoe UI',Arial,sans-serif;">
      If you did not create this account, please contact your system administrator immediately.
    </p>`;

  return sendEmail({
    to: staff.email,
    subject: `Welcome to BOGU Diagnostics, ${staff.firstName}!`,
    html: wrap({
      subject:    `Welcome to BOGU Diagnostics, ${staff.firstName}!`,
      preheader:  `Your BOGU Diagnostics staff account is ready. Sign in now.`,
      heroUrl:    SCAN_URL,
      content,
    }),
  });
}

// ─────────────────────────────────────────────────────────────
// 2. Password Reset Code
// ─────────────────────────────────────────────────────────────
export async function sendResetCodeEmail(email, name, code) {
  const content = `
    <p style="color:#333;font-size:16px;margin:0 0 8px;font-family:'Segoe UI',Arial,sans-serif;">Hi ${name},</p>
    <p style="color:#555;font-size:14px;line-height:1.7;margin:0 0 28px;font-family:'Segoe UI',Arial,sans-serif;">
      We received a request to reset your BOGU Diagnostics password. Use the verification code below to complete the process.
    </p>
    ${codeBox(code)}
    ${alertBox('⏱ This code expires in <strong>15 minutes</strong>. Do not share it with anyone.', 'warning')}
    <p style="color:#999;font-size:12px;margin:0;border-top:1px solid #eee;padding-top:18px;font-family:'Segoe UI',Arial,sans-serif;">
      If you did not request a password reset, you can safely ignore this email — your password will not be changed.
    </p>`;

  return sendEmail({
    to: email,
    subject: 'Your Password Reset Code — BOGU Diagnostics',
    html: wrap({
      subject:       'Your Password Reset Code — BOGU Diagnostics',
      preheader:     `Your 6-digit BOGU Diagnostics reset code: ${code}`,
      headerTitle:   '🔐 Password Reset',
      headerSubtitle: 'BOGU Diagnostics Security',
      accentColor:   '#1a1a2e',
      content,
    }),
  });
}

// ─────────────────────────────────────────────────────────────
// 3. Performance Report
// ─────────────────────────────────────────────────────────────
export async function sendPerformanceEmail(staff, stats, period) {
  const periodLabel = period === 'weekly' ? 'Weekly' : 'Monthly';
  const roleLabel   = (staff.role || '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  const completionRate = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

  const pendingAlert = stats.pending > 0
    ? alertBox(`You have <strong>${stats.pending} pending</strong> service${stats.pending !== 1 ? 's' : ''} from this period. Please follow up promptly.`, 'warning')
    : alertBox('🎉 Excellent! All assigned services for this period were completed.', 'success');

  const content = `
    <p style="color:#333;font-size:16px;margin:0 0 4px;font-family:'Segoe UI',Arial,sans-serif;">Hi ${staff.firstName},</p>
    <p style="color:#555;font-size:14px;margin:0 0 28px;font-family:'Segoe UI',Arial,sans-serif;">
      Here's your ${periodLabel.toLowerCase()} performance summary as a <strong>${roleLabel}</strong>.
    </p>
    ${statsGrid([
      { value: stats.completed,                              label: 'Services Done',     color: '#1565C0', bg: '#f0f4ff' },
      { value: fmt(stats.revenue), label: 'Revenue Generated', color: '#16a34a', bg: '#f0fff4' },
      { value: `${completionRate}%`,                        label: 'Completion Rate',   color: '#d97706', bg: '#fffbeb' },
    ])}
    ${pendingAlert}
    <p style="color:#999;font-size:12px;margin:0;border-top:1px solid #eee;padding-top:18px;font-family:'Segoe UI',Arial,sans-serif;">
      Automated report from BOGU Diagnostics LMS. Log in to view full details.
    </p>`;

  return sendEmail({
    to: staff.email,
    subject: `Your ${periodLabel} Performance Report — BOGU Diagnostics`,
    html: wrap({
      subject:       `Your ${periodLabel} Performance Report — BOGU Diagnostics`,
      preheader:     `${periodLabel} performance: ${stats.completed} services, ${completionRate}% completion rate.`,
      headerTitle:   `📊 ${periodLabel} Performance Report`,
      headerSubtitle: stats.periodLabel || '',
      accentColor:   '#1565C0',
      content,
    }),
  });
}

// ─────────────────────────────────────────────────────────────
// 4. Daily Operations Summary  (role-based, segregated by dept)
// ─────────────────────────────────────────────────────────────
export async function sendDailyOpsSummary(staff, stats) {
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
  const role  = staff.role || 'admin';

  const roleConfig = {
    admin:          { color: '#1565C0', bg: '#f0f4ff', icon: '🏥', label: 'Administration' },
    lab_technician: { color: '#0d9488', bg: '#f0fdfa', icon: '🔬', label: 'Laboratory' },
    sonographer:    { color: '#7c3aed', bg: '#faf5ff', icon: '🩺', label: 'Ultrasound' },
    receptionist:   { color: '#d97706', bg: '#fffbeb', icon: '📋', label: 'Reception' },
    pharmacist:     { color: '#16a34a', bg: '#f0fff4', icon: '💊', label: 'Pharmacy' },
  };
  const rc = roleConfig[role] || roleConfig.admin;

  const isAdmin       = role === 'admin';
  const isLabTech     = role === 'lab_technician';
  const isSonographer = role === 'sonographer';

  // ── Personal earnings highlight card (lab/scan staff only) ──
  const earningsCard = (isLabTech || isSonographer) ? `
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:28px;border-radius:14px;overflow:hidden;">
      <tr>
        <td style="background:${rc.color};padding:24px 28px;">
          <p style="color:rgba(255,255,255,0.70);font-size:10px;text-transform:uppercase;letter-spacing:2.5px;margin:0 0 8px;font-family:'Segoe UI',Arial,sans-serif;">Your Personal Earnings Today</p>
          <p style="color:#ffffff;font-size:32px;font-weight:700;margin:0 0 6px;font-family:'Segoe UI',Arial,sans-serif;">${fmt(stats.myEarnings || 0)}</p>
          <p style="color:rgba(255,255,255,0.65);font-size:12px;margin:0;font-family:'Segoe UI',Arial,sans-serif;">
            ${isLabTech
              ? `${stats.myTestsCompleted || 0} test${(stats.myTestsCompleted || 0) !== 1 ? 's' : ''} processed by you today`
              : `${stats.myScansCompleted || 0} scan${(stats.myScansCompleted || 0) !== 1 ? 's' : ''} performed by you today`}
          </p>
        </td>
      </tr>
    </table>` : '';

  // ── Division badge ───────────────────────────────────────────
  const divisionBadge = `
    <table cellpadding="0" cellspacing="0" border="0" style="margin-bottom:20px;">
      <tr><td style="background:${rc.bg};border:1px solid ${rc.color}40;border-radius:20px;padding:5px 16px;">
        <span style="color:${rc.color};font-size:12px;font-weight:600;font-family:'Segoe UI',Arial,sans-serif;">${rc.icon}&nbsp; ${rc.label} Division</span>
      </td></tr>
    </table>`;

  // ── Role-based stats + details ───────────────────────────────
  let statsBlock, detailsBlock, preheaderText;

  if (isLabTech) {
    statsBlock = statsGrid([
      { value: stats.myTestsCompleted ?? 0,  label: 'My Tests Today',     color: rc.color,   bg: rc.bg      },
      { value: stats.testsCompleted,          label: 'Centre Tests Done',  color: '#16a34a',  bg: '#f0fff4'  },
      { value: stats.newPatients,             label: 'New Patients',       color: '#1565C0',  bg: '#f0f4ff'  },
    ]);
    detailsBlock = infoTable([
      ['My Tests Completed',        stats.myTestsCompleted ?? 0],
      ['My Earnings Today',         `<strong style="color:${rc.color};">${fmt(stats.myEarnings)}</strong>`],
      ['Centre Lab Revenue Today',  fmt(stats.labRevenue)],
      ['Pending Lab Tests',         stats.pendingTests],
      ['New Patients Registered',   stats.newPatients],
    ]);
    preheaderText = `Lab: ${stats.myTestsCompleted ?? 0} tests by you today · ${fmt(stats.myEarnings)} earned.`;

  } else if (isSonographer) {
    statsBlock = statsGrid([
      { value: stats.myScansCompleted ?? 0,  label: 'My Scans Today',     color: rc.color,  bg: rc.bg     },
      { value: stats.scansCompleted,          label: 'Centre Scans Done',  color: '#16a34a', bg: '#f0fff4' },
      { value: stats.newPatients,             label: 'New Patients',       color: '#1565C0', bg: '#f0f4ff' },
    ]);
    detailsBlock = infoTable([
      ['My Scans Completed',         stats.myScansCompleted ?? 0],
      ['My Earnings Today',          `<strong style="color:${rc.color};">${fmt(stats.myEarnings)}</strong>`],
      ['Centre Scan Revenue Today',  fmt(stats.scanRevenue)],
      ['Pending Scans',              stats.pendingScans],
      ['New Patients Registered',    stats.newPatients],
    ]);
    preheaderText = `Scans: ${stats.myScansCompleted ?? 0} completed by you · ${fmt(stats.myEarnings)} earned.`;

  } else {
    // Admin, receptionist, pharmacist — full operational view
    statsBlock =
      statsGrid([
        { value: stats.newPatients,    label: 'New Patients',    color: '#1565C0', bg: '#f0f4ff' },
        { value: stats.testsCompleted, label: 'Tests Completed', color: '#0d9488', bg: '#f0fdfa' },
        { value: stats.scansCompleted, label: 'Scans Completed', color: '#7c3aed', bg: '#faf5ff' },
      ]) +
      statsGrid([
        { value: fmt(stats.revenue),     label: 'Total Revenue Today', color: '#16a34a', bg: '#f0fff4' },
        { value: fmt(stats.labRevenue),  label: 'Lab Revenue',         color: '#0d9488', bg: '#f0fdfa' },
        { value: fmt(stats.scanRevenue), label: 'Scan Revenue',        color: '#7c3aed', bg: '#faf5ff' },
      ]);
    detailsBlock = infoTable([
      ['New Patients Registered',   stats.newPatients],
      ['Tests Completed',           stats.testsCompleted],
      ['Scans Completed',           stats.scansCompleted],
      ['Total Revenue Today',       `<strong style="color:#16a34a;">${fmt(stats.revenue)}</strong>`],
      ['Lab Revenue',               fmt(stats.labRevenue)],
      ['Scan Revenue',              fmt(stats.scanRevenue)],
      ['Pending Lab Tests',         stats.pendingTests],
      ['Pending Scans',             stats.pendingScans],
      ['Outstanding Payments',      `<span style="color:#ef4444;font-weight:600;">${fmt(stats.outstandingAmount)}</span>`],
    ]);
    preheaderText = `Today: ${stats.newPatients} new patients · ${stats.testsCompleted} tests · ${stats.scansCompleted} scans · ${fmt(stats.revenue)} revenue.`;
  }

  const outstandingAlert = isAdmin && (stats.outstandingAmount || 0) > 0
    ? alertBox(`Outstanding receivables: <strong>${fmt(stats.outstandingAmount)}</strong>. Consider following up with patients.`, stats.outstandingAmount > 100000 ? 'danger' : 'warning')
    : '';

  const divider = `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 24px;"><tr><td style="height:1px;background:#f0f0f0;"></td></tr></table>`;

  const content = `
    ${divisionBadge}
    <h2 style="color:#1a1a2e;margin:0 0 6px;font-size:20px;font-weight:700;font-family:'Segoe UI',Arial,sans-serif;">Good evening, ${staff.firstName}! 👋</h2>
    <p style="color:#64748b;font-size:14px;line-height:1.6;margin:0 0 28px;font-family:'Segoe UI',Arial,sans-serif;">
      Here's your end-of-day operations report for <strong style="color:#1a1a2e;">${today}</strong>.
    </p>
    ${earningsCard}
    ${statsBlock}
    ${divider}
    <h3 style="color:#1a1a2e;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;margin:0 0 12px;font-family:'Segoe UI',Arial,sans-serif;">Detailed Breakdown</h3>
    ${detailsBlock}
    ${outstandingAlert}
    <p style="color:#aaa;font-size:11px;margin:0;border-top:1px solid #eee;padding-top:16px;font-family:'Segoe UI',Arial,sans-serif;">
      Automated daily report · BOGU Diagnostics LMS · ${today}
    </p>`;

  return sendEmail({
    to: staff.email,
    subject: `Daily Ops Report — ${today} — BOGU Diagnostics`,
    html: wrap({
      subject:    `Daily Ops Report — ${today}`,
      preheader:  preheaderText,
      heroUrl:    SCAN_URL,
      accentColor: rc.color,
      content,
    }),
  });
}

// ─────────────────────────────────────────────────────────────
// 5. Monthly Financial Report
// ─────────────────────────────────────────────────────────────
export async function sendMonthlyFinancialReport(staff, stats) {
  const monthLabel = stats.monthLabel || new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const profitPos  = (stats.netProfit || 0) >= 0;
  const margin     = stats.revenue > 0 ? Math.round(((stats.netProfit || 0) / stats.revenue) * 100) : 0;
  const labShare   = stats.revenue > 0 ? Math.round(((stats.labRevenue || 0)  / stats.revenue) * 100) : 0;
  const scanShare  = stats.revenue > 0 ? Math.round(((stats.scanRevenue || 0) / stats.revenue) * 100) : 0;

  const topServicesBlock = stats.topServices?.length > 0 ? `
    <h3 style="color:#1a1a2e;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;margin:0 0 10px;font-family:'Segoe UI',Arial,sans-serif;">🏆 Top 5 Revenue-Generating Services</h3>
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#faf5ff;border-radius:8px;border:1px solid #e9d5ff;margin-bottom:24px;">
      <tr>
        <td style="padding:10px 14px;color:#888;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;font-family:'Segoe UI',Arial,sans-serif;border-bottom:1px solid #e9d5ff;">#</td>
        <td style="padding:10px 14px;color:#888;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;font-family:'Segoe UI',Arial,sans-serif;border-bottom:1px solid #e9d5ff;">Service</td>
        <td style="padding:10px 14px;text-align:center;color:#888;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;font-family:'Segoe UI',Arial,sans-serif;border-bottom:1px solid #e9d5ff;">Count</td>
        <td style="padding:10px 14px;text-align:right;color:#888;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;font-family:'Segoe UI',Arial,sans-serif;border-bottom:1px solid #e9d5ff;">Revenue</td>
      </tr>
      ${stats.topServices.map((s, i) => `
        <tr>
          <td style="padding:8px 14px;color:#7c3aed;font-size:13px;font-weight:700;font-family:'Segoe UI',Arial,sans-serif;border-bottom:1px solid #f3e8ff;">${i + 1}</td>
          <td style="padding:8px 14px;color:#1a1a2e;font-size:13px;font-family:'Segoe UI',Arial,sans-serif;border-bottom:1px solid #f3e8ff;">${s.name}</td>
          <td style="padding:8px 14px;text-align:center;color:#555;font-size:13px;font-family:'Segoe UI',Arial,sans-serif;border-bottom:1px solid #f3e8ff;">${s.count}</td>
          <td style="padding:8px 14px;text-align:right;color:#7c3aed;font-size:13px;font-weight:600;font-family:'Segoe UI',Arial,sans-serif;border-bottom:1px solid #f3e8ff;">${fmt(s.revenue)}</td>
        </tr>`).join('')}
    </table>` : '';

  const divider = `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 24px;"><tr><td style="height:1px;background:#f0f0f0;"></td></tr></table>`;

  const content = `
    <h2 style="color:#1a1a2e;margin:0 0 6px;font-size:20px;font-weight:700;font-family:'Segoe UI',Arial,sans-serif;">Monthly Financial Report 📊</h2>
    <p style="color:#64748b;font-size:14px;line-height:1.6;margin:0 0 28px;font-family:'Segoe UI',Arial,sans-serif;">
      Hi ${staff.firstName}, here's the complete financial overview for <strong style="color:#1a1a2e;">${monthLabel}</strong>.
    </p>

    <h3 style="color:#1a1a2e;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;margin:0 0 12px;font-family:'Segoe UI',Arial,sans-serif;">💰 P&L Summary</h3>
    ${statsGrid([
      { value: fmt(stats.revenue   || 0), label: 'Total Revenue',  color: '#16a34a', bg: '#f0fff4' },
      { value: fmt(stats.expenses  || 0), label: 'Total Expenses', color: '#ef4444', bg: '#fef2f2' },
      { value: fmt(stats.netProfit || 0), label: 'Net Profit',     color: profitPos ? '#16a34a' : '#ef4444', bg: profitPos ? '#f0fff4' : '#fef2f2' },
    ])}

    ${divider}
    <h3 style="color:#1a1a2e;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;margin:0 0 12px;font-family:'Segoe UI',Arial,sans-serif;">📈 Revenue Breakdown</h3>
    ${statsGrid([
      { value: fmt(stats.labRevenue  || 0), label: `Lab Revenue (${labShare}%)`,  color: '#0d9488', bg: '#f0fdfa' },
      { value: fmt(stats.scanRevenue || 0), label: `Scan Revenue (${scanShare}%)`, color: '#7c3aed', bg: '#faf5ff' },
      { value: `${margin}%`,                label: 'Profit Margin',               color: profitPos ? '#16a34a' : '#ef4444', bg: profitPos ? '#f0fff4' : '#fef2f2' },
    ])}

    ${divider}
    <h3 style="color:#1a1a2e;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;margin:0 0 12px;font-family:'Segoe UI',Arial,sans-serif;">🏥 Patient Activity</h3>
    ${infoTable([
      ['Total Patients (Cumulative)',  stats.totalPatients  ?? 'N/A'],
      ['New Patients This Month',      stats.newPatients    ?? 'N/A'],
      ['Tests Completed',              stats.testsCompleted ?? 'N/A'],
      ['Scans Completed',              stats.scansCompleted ?? 'N/A'],
    ])}

    ${divider}
    <h3 style="color:#1a1a2e;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;margin:0 0 12px;font-family:'Segoe UI',Arial,sans-serif;">💳 Receivables</h3>
    ${infoTable([
      ['Total Revenue Collected',      `<strong style="color:#16a34a;">${fmt(stats.revenue || 0)}</strong>`],
      ['Outstanding Receivables',      `<span style="color:#d97706;font-weight:600;">${fmt(stats.outstanding || 0)}</span>`],
    ])}
    ${(stats.outstanding || 0) > 0 ? alertBox(`Outstanding receivables of <strong>${fmt(stats.outstanding)}</strong> require follow-up. Consider sending payment reminders to patients with overdue balances.`, (stats.outstanding || 0) > 500000 ? 'danger' : 'warning') : alertBox('🎉 No outstanding receivables this month — all payments collected!', 'success')}

    ${divider}
    ${topServicesBlock}

    <p style="color:#aaa;font-size:11px;margin:0;border-top:1px solid #eee;padding-top:16px;font-family:'Segoe UI',Arial,sans-serif;">
      Automated monthly financial report · BOGU Diagnostics LMS · ${monthLabel}
    </p>`;

  return sendEmail({
    to: staff.email,
    subject: `Monthly Financial Report — ${monthLabel} — BOGU Diagnostics`,
    html: wrap({
      subject:    `Monthly Financial Report — ${monthLabel}`,
      preheader:  `${monthLabel}: Revenue ${fmt(stats.revenue || 0)} · Net Profit ${fmt(stats.netProfit || 0)} · Margin ${margin}%.`,
      heroUrl:    SCAN_URL,
      accentColor: '#5b21b6',
      content,
    }),
  });
}

// ─────────────────────────────────────────────────────────────
// 6. Patient Result Ready
// ─────────────────────────────────────────────────────────────
export async function sendResultReadyEmail(patient, service) {
  if (!patient.email) return;

  const patientName = patient.firstName || 'Patient';
  const serviceId   = service.testId   || service.scanId   || '';
  const serviceName = service.testName || service.scanName || '';
  const serviceType = service.testId ? 'Lab Test' : 'Ultrasound Scan';

  const content = `
    <p style="color:#333;font-size:16px;margin:0 0 8px;font-family:'Segoe UI',Arial,sans-serif;">Dear ${patientName},</p>
    <p style="color:#555;font-size:14px;line-height:1.7;margin:0 0 24px;font-family:'Segoe UI',Arial,sans-serif;">
      We are pleased to inform you that your <strong>${serviceType}</strong> results are now available and ready for collection.
    </p>
    ${infoTable([
      ['Service ID',   serviceId],
      ['Test / Scan',  serviceName],
      ['Type',         serviceType],
      ['Status',       '<span style="color:#16a34a;font-weight:700;">✅ Completed</span>'],
      ['Ready Since',  new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })],
    ])}
    ${alertBox('Please visit our centre to collect your report, or contact us to arrange delivery.', 'success')}
    <p style="color:#555;font-size:14px;margin:0 0 24px;font-family:'Segoe UI',Arial,sans-serif;">
      📞 Have questions about your results? Call us or reply to this email.
    </p>
    <p style="color:#999;font-size:12px;margin:0;border-top:1px solid #eee;padding-top:18px;font-family:'Segoe UI',Arial,sans-serif;">
      This is an automated notification. Please do not use this email for medical advice.
    </p>`;

  return sendEmail({
    to: patient.email,
    subject: `Your ${serviceType} Results Are Ready — BOGU Diagnostics`,
    html: wrap({
      subject:   `Your ${serviceType} Results Are Ready`,
      preheader: `Great news! Your ${serviceName} results are ready for collection at BOGU Diagnostics.`,
      heroUrl:   SCAN_URL,
      content,
    }),
  });
}

// ─────────────────────────────────────────────────────────────
// 7. Appointment Reminder
// ─────────────────────────────────────────────────────────────
export async function sendAppointmentReminderEmail(patient, scan) {
  if (!patient.email) return;

  const patientName = patient.firstName || 'Patient';
  const scanDate    = scan.scheduledAt
    ? new Date(scan.scheduledAt).toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })
    : 'N/A';
  const scanTime = scan.scheduledAt
    ? new Date(scan.scheduledAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    : '';

  const rows = [
    ['Scan Type',  scan.scanName || scan.scanType || ''],
    ['Date',       `📅 ${scanDate}`],
    ...(scanTime ? [['Time', `🕐 ${scanTime}`]] : []),
    ['Reference',  scan.scanId || ''],
  ];

  const content = `
    <p style="color:#333;font-size:16px;margin:0 0 8px;font-family:'Segoe UI',Arial,sans-serif;">Dear ${patientName},</p>
    <p style="color:#555;font-size:14px;line-height:1.7;margin:0 0 24px;font-family:'Segoe UI',Arial,sans-serif;">
      This is a friendly reminder that you have an upcoming ultrasound scan appointment at BOGU Diagnostics.
    </p>
    ${infoTable(rows)}
    ${alertBox('Please arrive <strong>15 minutes</strong> before your appointment. Bring previous scan reports if available.', 'warning')}
    <p style="color:#555;font-size:14px;line-height:1.7;margin:0 0 24px;font-family:'Segoe UI',Arial,sans-serif;">
      If you need to reschedule or cancel, please contact us as soon as possible.
    </p>
    <p style="color:#999;font-size:12px;margin:0;border-top:1px solid #eee;padding-top:18px;font-family:'Segoe UI',Arial,sans-serif;">
      Automated reminder from BOGU Diagnostics.
    </p>`;

  return sendEmail({
    to: patient.email,
    subject: `Appointment Reminder — ${scanDate} — BOGU Diagnostics`,
    html: wrap({
      subject:   `Appointment Reminder — ${scanDate}`,
      preheader: `Reminder: Your ${scan.scanName || 'ultrasound scan'} appointment on ${scanDate} at BOGU Diagnostics.`,
      heroUrl:   SCAN_URL,
      content,
    }),
  });
}

// ─────────────────────────────────────────────────────────────
// 8. Payment Reminder
// ─────────────────────────────────────────────────────────────
export async function sendPaymentReminderEmail(patient, outstandingServices) {
  if (!patient.email) return;

  const patientName = patient.firstName || 'Patient';
  const totalOwed   = outstandingServices.reduce((sum, s) => sum + ((s.price || 0) - (s.amountPaid || 0)), 0);

  const serviceRows = outstandingServices.map(s => {
    const id   = s.testId || s.scanId || '';
    const name = s.testName || s.scanName || '';
    const owed = (s.price || 0) - (s.amountPaid || 0);
    return `<tr>
      <td style="padding:7px 0;color:#555;font-size:13px;font-family:'Segoe UI',Arial,sans-serif;border-bottom:1px solid #fecaca;">${id} — ${name}</td>
      <td style="padding:7px 0;text-align:right;color:#ef4444;font-weight:600;font-size:13px;font-family:'Segoe UI',Arial,sans-serif;border-bottom:1px solid #fecaca;">${fmt(owed)}</td>
    </tr>`;
  }).join('');

  const content = `
    <p style="color:#333;font-size:16px;margin:0 0 8px;font-family:'Segoe UI',Arial,sans-serif;">Dear ${patientName},</p>
    <p style="color:#555;font-size:14px;line-height:1.7;margin:0 0 24px;font-family:'Segoe UI',Arial,sans-serif;">
      This is a friendly reminder about your outstanding balance for the following services:
    </p>
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#fef2f2;border-radius:8px;border:1px solid #fecaca;margin-bottom:20px;">
      <tr><td style="padding:16px 20px;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0">
          ${serviceRows}
          <tr>
            <td style="padding:10px 0 0;color:#1a1a2e;font-size:14px;font-weight:700;font-family:'Segoe UI',Arial,sans-serif;">Total Outstanding</td>
            <td style="padding:10px 0 0;text-align:right;color:#ef4444;font-weight:700;font-size:16px;font-family:'Segoe UI',Arial,sans-serif;">${fmt(totalOwed)}</td>
          </tr>
        </table>
      </td></tr>
    </table>
    <p style="color:#555;font-size:14px;line-height:1.7;margin:0 0 24px;font-family:'Segoe UI',Arial,sans-serif;">
      Please visit our centre or contact us to arrange payment. We accept cash, card, bank transfer, and mobile money.
    </p>
    <p style="color:#999;font-size:12px;margin:0;border-top:1px solid #eee;padding-top:18px;font-family:'Segoe UI',Arial,sans-serif;">
      If you have already settled this balance, please disregard this notice.
    </p>`;

  return sendEmail({
    to: patient.email,
    subject: `Payment Reminder — ${fmt(totalOwed)} Outstanding — BOGU Diagnostics`,
    html: wrap({
      subject:       'Payment Reminder — BOGU Diagnostics',
      preheader:     `You have an outstanding balance of ${fmt(totalOwed)} at BOGU Diagnostics.`,
      headerTitle:   '💳 Payment Reminder',
      headerSubtitle: `Outstanding Balance: ${fmt(totalOwed)}`,
      accentColor:   '#ef4444',
      content,
    }),
  });
}

// ─────────────────────────────────────────────────────────────
// 9. Equipment Maintenance Due
// ─────────────────────────────────────────────────────────────
export async function sendMaintenanceDueEmail(staff, equipmentList) {
  const rows = equipmentList.map(eq => `
    <tr>
      <td style="padding:7px 6px;color:#555;font-size:13px;font-family:'Segoe UI',Arial,sans-serif;border-bottom:1px solid #e2e8f0;">${eq.equipmentId}</td>
      <td style="padding:7px 6px;color:#1a1a2e;font-size:13px;font-weight:600;font-family:'Segoe UI',Arial,sans-serif;border-bottom:1px solid #e2e8f0;">${eq.name}</td>
      <td style="padding:7px 6px;color:#555;font-size:13px;font-family:'Segoe UI',Arial,sans-serif;border-bottom:1px solid #e2e8f0;">${eq.department}</td>
      <td style="padding:7px 6px;color:#ef4444;font-size:13px;font-weight:600;font-family:'Segoe UI',Arial,sans-serif;border-bottom:1px solid #e2e8f0;">${eq.nextMaintenanceDate ? new Date(eq.nextMaintenanceDate).toLocaleDateString('en-GB') : 'Not set'}</td>
    </tr>`).join('');

  const content = `
    <p style="color:#333;font-size:15px;margin:0 0 8px;font-family:'Segoe UI',Arial,sans-serif;">Hi ${staff.firstName},</p>
    <p style="color:#555;font-size:14px;line-height:1.7;margin:0 0 24px;font-family:'Segoe UI',Arial,sans-serif;">
      The following <strong>${equipmentList.length} piece${equipmentList.length !== 1 ? 's' : ''}</strong> of equipment ${equipmentList.length !== 1 ? 'are' : 'is'} due for maintenance within the next 7 days:
    </p>
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#fffbeb;border-radius:8px;border:1px solid #fde68a;margin-bottom:24px;">
      <tr>
        <td style="padding:10px 6px;color:#888;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;font-family:'Segoe UI',Arial,sans-serif;border-bottom:2px solid #fde68a;">ID</td>
        <td style="padding:10px 6px;color:#888;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;font-family:'Segoe UI',Arial,sans-serif;border-bottom:2px solid #fde68a;">Name</td>
        <td style="padding:10px 6px;color:#888;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;font-family:'Segoe UI',Arial,sans-serif;border-bottom:2px solid #fde68a;">Dept</td>
        <td style="padding:10px 6px;color:#888;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;font-family:'Segoe UI',Arial,sans-serif;border-bottom:2px solid #fde68a;">Due Date</td>
      </tr>
      ${rows}
    </table>
    ${alertBox('Please schedule maintenance promptly to avoid equipment downtime and ensure safe operations.', 'warning')}
    <p style="color:#999;font-size:12px;margin:0;border-top:1px solid #eee;padding-top:16px;font-family:'Segoe UI',Arial,sans-serif;">
      Automated alert from BOGU Diagnostics Equipment Management.
    </p>`;

  return sendEmail({
    to: staff.email,
    subject: `⚠️ ${equipmentList.length} Equipment Maintenance Due — BOGU Diagnostics`,
    html: wrap({
      subject:       'Equipment Maintenance Due',
      preheader:     `${equipmentList.length} piece${equipmentList.length !== 1 ? 's' : ''} of equipment need maintenance attention soon.`,
      headerTitle:   '🔧 Equipment Maintenance Due',
      headerSubtitle: `${equipmentList.length} item${equipmentList.length !== 1 ? 's' : ''} require attention`,
      accentColor:   '#d97706',
      content,
    }),
  });
}


