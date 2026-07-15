import logoOnly from '../../../image/logo/logo_only.jpg';
import { STAMP_BASE64 } from './stampBase64';
import { SCAN_TEMPLATES } from './TestTemplates';

const DEFAULT_LAB_SERVICES = [
  'Clinical Chemistry Test',
  'Haematology Test',
  'Medical Microbiology',
];

const DEFAULT_SCAN_SERVICES = [
  'Abdominal Ultrasound',
  'Pelvic Ultrasound',
  'Obstetric Scan',
];

function getPublicReportURL(accessToken) {
  if (!accessToken) return null;
  const origin = window.location.origin;
  return `${origin}/report/${accessToken}`;
}

function parseStructuredContent(content) {
  try {
    return JSON.parse(content);
  } catch {
    return null;
  }
}

function formatDate(value, options = { year: 'numeric', month: '2-digit', day: '2-digit' }) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('en-NG', options);
}

function formatDateTime(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function calculateAge(dateOfBirth) {
  if (!dateOfBirth) return '-';
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return '-';
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) age -= 1;
  return age >= 0 ? String(age) : '-';
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatTextBlock(value) {
  if (!value) return '';
  return escapeHtml(value).replace(/\n/g, '<br />');
}

function titleCase(value) {
  return String(value || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function normalizeStatus(status = '') {
  return String(status).trim().toLowerCase();
}

function getStatusTone(status = '') {
  const normalized = normalizeStatus(status);
  if (!normalized) return 'empty';
  if (normalized === 'critical') return 'critical';
  if (
    normalized === 'abnormal' ||
    normalized === 'reactive' ||
    normalized === 'positive' ||
    normalized === 'detected' ||
    normalized === 'seen' ||
    normalized === 'present' ||
    normalized === 'significant' ||
    normalized.includes('raised titre') ||
    normalized.includes('raised titer')
  ) {
    return 'attention';
  }
  if (
    normalized === 'normal' ||
    normalized === 'negative' ||
    normalized === 'non-reactive' ||
    normalized === 'not seen' ||
    normalized === 'not detected' ||
    normalized === 'absent' ||
    normalized === 'insignificant' ||
    normalized === 'within range'
  ) {
    return 'clear';
  }
  return 'neutral';
}

function getStatusLabel(status = '') {
  const normalized = normalizeStatus(status);
  if (!normalized) return '-';
  if (normalized === 'normal') return 'Normal';
  if (normalized === 'abnormal') return 'Abnormal';
  if (normalized === 'critical') return 'Critical';
  return String(status).trim();
}

function renderStatusBadge(status) {
  const tone = getStatusTone(status);
  return `<span class="result-status tone-${tone}">${escapeHtml(getStatusLabel(status))}</span>`;
}

function formatResults(results) {
  if (!results || results.length === 0) return '';

  return `
    <table class="results-table">
      <thead>
        <tr>
          <th>Parameter</th>
          <th>Result</th>
          <th>Unit</th>
          <th>Reference Range</th>
          <th>Status / Interpretation</th>
        </tr>
      </thead>
      <tbody>
        ${results.map((row) => {
          const tone = getStatusTone(row.status);
          return `
            <tr class="row-${tone}">
              <td class="param-cell">${escapeHtml(row.parameter || '-')}</td>
              <td class="value-cell">${escapeHtml(row.value || '-')}</td>
              <td>${escapeHtml(row.unit || '-')}</td>
              <td>${escapeHtml(row.referenceRange || '-')}</td>
              <td>${renderStatusBadge(row.status)}</td>
            </tr>
          `;
        }).join('')}
      </tbody>
    </table>
  `;
}

/* ──────────────────────────────────────────────────────────────
   URINE MCS / HVS — special multi-column layout matching the
   physical BOGU lab report: Urinalysis | Microscopy | Sensitivity
   ────────────────────────────────────────────────────────────── */
function formatUrineHvsResults(rows) {
  const SENSITIVITY_DRUGS = new Set([
    'GENTAMYCIN', 'RIFAMPICIN', 'SPARFLOXACIN', 'AMOXIL', 'ERYTHROMYCIN',
    'STREPTOMYCIN', 'AUGMENTIN', 'CEFFEIZIDIME', 'LEVOFLOXACIN', 'CIPROFLOXACIN',
    'DOXYCYCLINE', 'FLUCONOZOLE', 'SECHNIDAZOLE', 'AZITHROMYCIN', 'ROCEPHIN',
  ]);
  const CULTURE_PARAMS = new Set(['URINE CULTURE', 'HVS CULTURE']);

  const urinalysis = [];
  const urineMicro = [];
  const hvsMicro = [];
  const sensitivity = [];
  const culture = [];

  for (const row of rows) {
    const pUpper = (row.parameter || '').toUpperCase();
    if (CULTURE_PARAMS.has(pUpper)) {
      culture.push(row);
    } else if (SENSITIVITY_DRUGS.has(pUpper)) {
      sensitivity.push(row);
    } else if (pUpper.startsWith('URINE MICRO - ')) {
      urineMicro.push({ ...row, parameter: pUpper.replace('URINE MICRO - ', '') });
    } else if (pUpper.startsWith('HVS MICRO - ') || pUpper === 'TRICOMONAS (T.V)') {
      hvsMicro.push({ ...row, parameter: pUpper.replace('HVS MICRO - ', '') });
    } else {
      urinalysis.push(row);
    }
  }

  // Middle column: blank slot (pairs with APPEARANCE), then urine micro, HVS sub-header, then HVS micro
  const middle = [
    null,
    ...urineMicro,
    { _isHeader: true },
    ...hvsMicro,
  ];

  const maxRows = Math.max(urinalysis.length, middle.length, sensitivity.length);
  let tableRows = '';

  for (let i = 0; i < maxRows; i++) {
    const ul = urinalysis[i];
    const mid = middle[i];
    const sens = sensitivity[i];

    // Left (urinalysis) cells
    let leftCells;
    if (!ul) {
      leftCells = `<td></td><td></td>`;
    } else if ((ul.parameter || '').toUpperCase() === 'APPEARANCE') {
      leftCells = `<td class="param-cell"><strong>Appearance</strong>: ${escapeHtml(ul.value || '')}</td><td></td>`;
    } else {
      leftCells = `<td class="param-cell">${escapeHtml(ul.parameter || '')}</td><td class="value-cell">${escapeHtml(ul.value || '')}</td>`;
    }

    // Middle (microscopy) cells
    let midCells;
    if (!mid) {
      midCells = `<td></td><td></td>`;
    } else if (mid._isHeader) {
      midCells = `<td colspan="2" class="hvs-subheader">HVS MICROSCOPY</td>`;
    } else {
      midCells = `<td class="param-cell">${escapeHtml(mid.parameter || '')}</td><td class="value-cell">${escapeHtml(mid.value || '')}</td>`;
    }

    // Right (sensitivity) cells
    let rightCells;
    if (!sens) {
      rightCells = `<td></td><td></td>`;
    } else {
      rightCells = `<td class="param-cell">${escapeHtml(sens.parameter || '')}</td><td class="value-cell">${escapeHtml(sens.value || '')}</td>`;
    }

    tableRows += `<tr>${leftCells}${midCells}${rightCells}</tr>`;
  }

  // Culture notes section
  let cultureHtml = '';
  if (culture.length > 0) {
    const cultureLines = culture.map((row) => {
      const label = (row.parameter || '').toUpperCase() === 'HVS CULTURE' ? 'bHVS' : 'Urine';
      return `<div><strong>${escapeHtml(label)}:</strong> ${escapeHtml(row.value || '')}</div>`;
    });
    cultureHtml = `
      <div class="culture-section">
        <div class="culture-title">Culture:</div>
        ${cultureLines.join('')}
      </div>
    `;
  }

  return `
    <table class="results-table mcs-hvs-table">
      <thead>
        <tr>
          <th style="width:22%">URINALYSIS</th>
          <th style="width:10%">TEST RESULT</th>
          <th style="width:22%">URINE MICROSCOPY</th>
          <th style="width:10%">TEST RESULT</th>
          <th style="width:22%">SENSITIVITY</th>
          <th style="width:8%">1</th>
        </tr>
      </thead>
      <tbody>
        ${tableRows}
      </tbody>
    </table>
    <div class="sensitivity-legend">
      <strong>+++ - SENSITIVE</strong>&nbsp;&nbsp;&nbsp;
      <strong>++ - MODERATE</strong>&nbsp;&nbsp;&nbsp;
      <strong>+- WEAK SENSITIVE</strong>&nbsp;&nbsp;&nbsp;
      <strong>R - RESISTANCE</strong>
    </div>
    ${cultureHtml}
  `;
}

function formatMeasurements(measurements) {
  if (!measurements || measurements.length === 0) return '';

  return `
    <table class="results-table">
      <thead>
        <tr>
          <th>Parameter</th>
          <th>Value</th>
          <th>Unit</th>
          <th>Normal Range</th>
        </tr>
      </thead>
      <tbody>
        ${measurements.map((row) => `
          <tr>
            <td class="param-cell">${escapeHtml(row.parameter || '-')}</td>
            <td class="value-cell">${escapeHtml(row.value || '-')}</td>
            <td>${escapeHtml(row.unit || '-')}</td>
            <td>${escapeHtml(row.normalRange || '-')}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function renderSection(title, content, variant = '') {
  if (!content) return '';
  return `
    <div class="section ${variant}">
      <div class="section-title">${escapeHtml(title)}</div>
      <div class="section-content">${formatTextBlock(content)}</div>
    </div>
  `;
}

function getStaffName(ref) {
  if (!ref) return '';
  if (typeof ref === 'string') return ref;
  return `${ref.firstName || ''} ${ref.lastName || ''}`.trim();
}

function getServiceHighlights(report) {
  if (Array.isArray(report.serviceHighlights) && report.serviceHighlights.length > 0) {
    return report.serviceHighlights;
  }
  return report.reportCategory === 'scan' ? DEFAULT_SCAN_SERVICES : DEFAULT_LAB_SERVICES;
}

function getDocumentLabel(report) {
  if (report.documentLabel) return report.documentLabel;
  return report.reportCategory === 'scan' ? 'Diagnostic Imaging Report' : 'Medical Laboratory Report';
}

function getBannerTitle(report, structured) {
  if (report.bannerTitle) return report.bannerTitle;
  if (structured?.templateName) return structured.templateName;
  if (report.title) return report.title;
  return report.reportCategory === 'scan' ? 'Diagnostic Report' : 'Laboratory Result';
}

function getBannerSubtitle(report) {
  if (report.bannerSubtitle) return report.bannerSubtitle;
  return report.reportCategory === 'scan' ? 'Imaging Summary' : 'Result Sheet';
}

const generatePDFReport = (report, patient) => {
  const printWindow = window.open('', '_blank', 'width=900,height=700');
  if (!printWindow) {
    alert('Please allow popups to generate PDF reports');
    return;
  }

  const structured = parseStructuredContent(report.content);
  const publicURL = getPublicReportURL(report.accessToken);
  const reportDateLong = formatDate(report.createdAt, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const performedByName = getStaffName(report.createdBy) || getStaffName(report.orderedBy) || getStaffName(report.processedBy) || '';
  const approvedByName = getStaffName(report.approvedBy) || getStaffName(report.reportedBy) || '';
  const serviceHighlights = getServiceHighlights(report);
  const documentLabel = getDocumentLabel(report);
  const patientName = patient ? `${patient.firstName || ''} ${patient.lastName || ''}`.trim() : '-';
  const laboratoryIdentity = patient?.patientId || report.reportId || '-';
  const patientAge = calculateAge(patient?.dateOfBirth);
  const patientGender = patient?.gender ? titleCase(patient.gender) : '-';
  const specimenLabel = report.reportCategory === 'scan' ? 'Study' : 'Specimen';
  const collectionLabel = report.reportCategory === 'scan' ? 'Exam Date' : 'Date of Specimen Collection';
  const investigationLabel = report.reportCategory === 'scan' ? 'Procedure' : 'Investigation';
  const qrData = publicURL ? JSON.stringify(publicURL) : '""';

  let structuredSection = '';
  let hasStructuredFindings = false;

  if (structured?._type === 'lab_structured' && structured.rows?.length > 0) {
    const isUrineHvs =
      structured.category === 'culture_women' ||
      structured.rows.some((r) => (r.parameter || '').toUpperCase().startsWith('URINE MICRO - '));
    structuredSection = `
      <div class="section section-no-gap">
        ${isUrineHvs ? formatUrineHvsResults(structured.rows) : formatResults(structured.rows)}
      </div>
    `;
  }

  if (structured?._type === 'scan_structured') {
    // Check if findings contain per-organ sections (_sections format)
    let findingsHtml = '';
    if (structured.findings) {
      try {
        const parsedFindings = JSON.parse(structured.findings);
        if (parsedFindings._sections) {
          const reportTitle = structured.templateName
            ? `${structured.templateName.toUpperCase()} REPORT`
            : 'SCAN REPORT';

          if (structured.scanStyle === 'obstetric') {
            // ── Obstetric: dot-leader parameter-value rows ──
            const OBS_LABELS = {
              BPD: 'BIPARIETAL DIAMETER(BPD)',
              HC: 'HEAD CIRCUMFERENCE (HC)',
              AC: 'ABDOMINAL CIRCUMFERENCE(AC)',
              FL: 'FEMUR LENGTH(FL)',
              EGA: 'ESTIMATED GESTATIONAL AGE(EGA)',
              EDD: 'ESTIMATED DELIVERY DATE (EDD)',
              FETAL_CARDIAC: 'FETAL CARDIAC ACTIVITY',
              FETAL_PRESENTATION: 'FETAL PRESENTATION/ LIE',
              AMNIOTIC_FLUID: 'AMNIOTIC FLUID VOLUME',
              FETAL_WEIGHT: 'FETAL WEIGHT',
              PLACENTA_LOCATION: 'PLACENTA LOCATION',
              PLACENTA_MATURITY: 'PLACENTA MATURITY',
              FETAL_GENDER: 'FETAL GENDER',
              GROSS_FETAL_ANOMALY: 'GROSS FETAL ANOMALY',
              UTERINE_PELVIC_MASS: 'UTERINE/PELVIC MASS',
              CERVIX: 'CERVIX',
            };
            const obsRows = Object.entries(parsedFindings._sections)
              .filter(([key, val]) => key !== 'SUMMARY' && val?.trim())
              .map(([key, val]) => {
                const label = OBS_LABELS[key] || key.replace(/_/g, ' ');
                return `
                  <div class="obs-row">
                    <span class="obs-label">${escapeHtml(label)}</span>
                    <span class="obs-dots"></span>
                    <span class="obs-value">${escapeHtml(val.trim())}</span>
                  </div>`;
              }).join('');
            const summaryText = parsedFindings._sections['SUMMARY']?.trim();
            const summaryHtml = summaryText ? `
              <div class="obs-summary-row">
                <span class="obs-summary-label">SUMMARY: </span><span class="obs-summary-text">${escapeHtml(summaryText)}</span>
              </div>` : '';
            findingsHtml = `
              <div class="section section-no-gap">
                <div class="section-title abp-report-title">${escapeHtml(reportTitle)}</div>
                <div class="abp-findings-body">
                  ${obsRows}
                  ${summaryHtml}
                </div>
              </div>`;
          } else {
            // ── Organ-section style (abdominal, pelvic, etc.) ──
            const SECTION_LABELS = {
              // Abdominal-Pelvic
              LIVER: 'LIVER',
              GALL_BLADDER: 'GALL BLADDER',
              SPLEEN_PANCREAS: 'SPLEEN/PANCREAS',
              KIDNEYS: 'KIDNEYS',
              GIT: 'G.I.T',
              AORTA: 'ABDOMINAL AORTA/I.V.C/RETROPERITONEAL SPACE',
              PELVIC: 'PELVIC',
              // Pelvic
              UTERUS: 'UTERUS',
              ENDOMETRIUM: 'ENDOMETRUIM',
              CERVIX: 'CERVIX',
              OVARIES: 'OVARIES',
              ADNEXA: 'ADNEXA/P.O.D',
              // Shared
              URINARY_BLADDER: 'URINARY BLADDER',
              ASSESSMENT: 'ASSESSMENT',
              IMPRESSION: 'IMPRESSION',
            };
            // Keys treated as final conclusion section
            const FINAL_KEYS = ['ASSESSMENT', 'IMPRESSION'];
            const nonFinalRows = Object.entries(parsedFindings._sections)
              .filter(([key, text]) => !FINAL_KEYS.includes(key) && text?.trim())
              .map(([key, text]) => {
                const label = SECTION_LABELS[key] || key.replace(/_/g, ' ');
                return `
                  <div class="abp-organ-row">
                    <span class="abp-organ-label">${escapeHtml(label)}:</span>
                    <span class="abp-organ-text">${escapeHtml(text.trim())}</span>
                  </div>`;
              }).join('');
            const finalKey = FINAL_KEYS.find(k => parsedFindings._sections[k]?.trim());
            const finalText = finalKey ? parsedFindings._sections[finalKey]?.trim() : '';
            const finalLabel = finalKey ? (SECTION_LABELS[finalKey] || finalKey) : '';
            const finalHtml = finalText ? `
              <div class="abp-organ-row abp-assessment-row">
                <span class="abp-organ-label">${escapeHtml(finalLabel)}:</span>
                <div class="abp-assessment-text">${formatTextBlock(finalText)}</div>
              </div>` : '';
            findingsHtml = `
              <div class="section section-no-gap">
                <div class="section-title abp-report-title">${escapeHtml(reportTitle)}</div>
                <div class="abp-findings-body">
                  ${nonFinalRows}
                  ${finalHtml}
                </div>
              </div>`;
          }
        }
      } catch { /* fall through to plain text */ }
    }
    structuredSection = `
      ${structured.measurements?.length > 0 ? `
        <div class="section section-no-gap">
          <div class="section-title">Measurements</div>
          ${formatMeasurements(structured.measurements)}
        </div>
      ` : ''}
      ${findingsHtml || (structured.findings ? renderSection('Findings', structured.findings) : '')}
    `;
    hasStructuredFindings = Boolean(structured.findings);
  }

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>${escapeHtml(report.reportId || 'Report')} - BOGU Medical Lab</title>
      <script src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js"></script>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }

        body {
          font-family: Arial, Helvetica, sans-serif;
          background: #ffffff;
          color: #111827;
          font-size: 12px;
          line-height: 1.45;
        }

        .print-bar {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 20px;
          background: #0f172a;
          color: #ffffff;
          box-shadow: 0 2px 10px rgba(15, 23, 42, 0.18);
        }

        .print-bar span {
          font-size: 13px;
          font-weight: 700;
          letter-spacing: 0.2px;
        }

        .print-bar button {
          border: none;
          border-radius: 6px;
          background: #16a34a;
          color: #ffffff;
          padding: 8px 18px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }

        .page {
          position: relative;
          max-width: 840px;
          margin: 0 auto;
          padding: 84px 28px 28px;
        }

        .watermark {
          position: fixed;
          top: 150px;
          right: -40px;
          width: 440px;
          opacity: 0.1;
          pointer-events: none;
          z-index: 0;
        }

        .watermark img {
          width: 100%;
          height: auto;
          display: block;
        }

        .page-shell {
          position: relative;
          z-index: 1;
          border-top: 6px solid #13b8a6;
          padding-top: 18px;
        }

        .header-row {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 20px;
          margin-bottom: 16px;
        }

        .brand-block {
          display: flex;
          align-items: center;
          gap: 14px;
          min-width: 0;
        }

        .brand-logo {
          width: 78px;
          height: 78px;
          object-fit: contain;
          flex-shrink: 0;
        }

        .brand-text {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .brand-name {
          font-size: 28px;
          line-height: 0.95;
          font-weight: 800;
          letter-spacing: 0.3px;
          color: #1e3a5f;
        }

        .brand-name .accent {
          color: #13b8a6;
        }

        .brand-subtitle {
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 1.1px;
          color: #13b8a6;
        }

        .services-box {
          min-width: 220px;
          text-align: left;
          padding-top: 4px;
        }

        .services-title {
          font-size: 13px;
          color: #16a34a;
          text-decoration: underline;
          font-weight: 700;
          margin-bottom: 6px;
        }

        .services-box ul {
          padding-left: 18px;
          margin-bottom: 10px;
        }

        .services-box li {
          margin-bottom: 2px;
          color: #1f2937;
        }

        .services-date {
          font-size: 14px;
          font-weight: 700;
          color: #111827;
        }

        .meta-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
          margin-bottom: 18px;
        }

        .meta-card-title {
          color: #16a34a;
          font-weight: 700;
          font-size: 16px;
          margin-bottom: 10px;
        }

        .meta-row {
          display: flex;
          gap: 6px;
          margin-bottom: 10px;
          align-items: baseline;
        }

        .meta-label {
          font-weight: 700;
          color: #111827;
          min-width: 148px;
        }

        .meta-value {
          color: #1f2937;
          font-weight: 500;
          flex: 1;
        }

        .report-banner {
          margin-bottom: 16px;
        }

        .report-banner-main {
          background: #050505;
          color: #ffffff;
          text-align: center;
          padding: 8px 14px;
          font-size: 18px;
          font-weight: 800;
          letter-spacing: 0.7px;
          text-transform: uppercase;
        }

        .report-banner-sub {
          border: 1px solid #111827;
          border-top: none;
          text-align: center;
          padding: 5px 12px;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.8px;
          text-transform: uppercase;
          color: #111827;
        }

        .section {
          margin-bottom: 16px;
        }

        .section-no-gap {
          margin-bottom: 8px;
        }

        .section-title {
          font-size: 13px;
          font-weight: 800;
          letter-spacing: 0.7px;
          text-transform: uppercase;
          color: #0f172a;
          border-bottom: 1.5px solid #111827;
          padding-bottom: 4px;
          margin-bottom: 8px;
        }

        /* Abdominal-Pelvic scan report special title */
        .abp-report-title {
          text-align: center;
          color: #0e7490;
          border-bottom: 2px solid #0e7490;
          font-size: 13.5px;
          letter-spacing: 1px;
          text-decoration: underline;
          text-underline-offset: 3px;
          margin-bottom: 12px;
        }

        .abp-findings-body {
          padding: 2px 0;
        }

        .abp-organ-row {
          display: flex;
          align-items: baseline;
          gap: 6px;
          margin-bottom: 8px;
          line-height: 1.6;
        }

        .abp-organ-label {
          font-weight: 800;
          text-transform: uppercase;
          white-space: nowrap;
          flex-shrink: 0;
          color: #111827;
          font-size: 12px;
        }

        .abp-organ-text {
          color: #1f2937;
          font-size: 12px;
          line-height: 1.6;
        }

        .abp-assessment-row {
          flex-direction: column;
          align-items: flex-start;
          gap: 4px;
          margin-top: 10px;
          padding-top: 6px;
          border-top: 1px solid #d1d5db;
        }

        .abp-assessment-text {
          padding-left: 8px;
          color: #1f2937;
          font-size: 12px;
          line-height: 1.6;
          white-space: pre-wrap;
        }

        /* ── Obstetric scan: dot-leader rows ── */
        .obs-row {
          display: flex;
          align-items: baseline;
          margin-bottom: 5px;
        }
        .obs-label {
          font-weight: 700;
          text-transform: uppercase;
          white-space: nowrap;
          flex-shrink: 0;
          font-size: 12px;
          color: #111827;
        }
        .obs-dots {
          flex: 1;
          border-bottom: 1px dotted #374151;
          margin: 0 6px 3px;
          min-width: 20px;
        }
        .obs-value {
          white-space: nowrap;
          flex-shrink: 0;
          font-size: 12px;
          font-weight: 500;
          color: #1f2937;
        }
        .obs-summary-row {
          margin-top: 12px;
          padding-top: 8px;
          border-top: 1px solid #d1d5db;
          font-size: 12px;
          line-height: 1.6;
        }
        .obs-summary-label {
          font-weight: 800;
          text-transform: uppercase;
        }
        .obs-summary-text {
          font-weight: 700;
          text-transform: uppercase;
        }

        .section-content {
          color: #1f2937;
          white-space: normal;
          line-height: 1.65;
        }

        .section-summary {
          background: #f0fdf4;
          border: 1px solid #bbf7d0;
          padding: 10px 12px;
        }

        .results-table {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
          font-size: 12px;
        }

        .results-table th,
        .results-table td {
          border: 1px solid #6b7280;
          padding: 6px 8px;
          vertical-align: middle;
        }

        .results-table th {
          background: #f8fafc;
          color: #0f172a;
          font-size: 10.5px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .results-table .param-cell {
          font-weight: 700;
          color: #111827;
        }

        .results-table .value-cell {
          font-weight: 700;
          color: #0f172a;
        }

        .results-table .row-attention td {
          background: #fffbeb;
        }

        .results-table .row-critical td {
          background: #fef2f2;
        }

        .result-status {
          display: inline-block;
          min-width: 92px;
          padding: 4px 8px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 700;
          text-align: center;
          border: 1px solid transparent;
        }

        .result-status.tone-clear {
          color: #166534;
          background: #dcfce7;
          border-color: #86efac;
        }

        .result-status.tone-attention {
          color: #92400e;
          background: #fef3c7;
          border-color: #fcd34d;
        }

        .result-status.tone-critical {
          color: #991b1b;
          background: #fee2e2;
          border-color: #fca5a5;
        }

        .result-status.tone-neutral {
          color: #1d4ed8;
          background: #dbeafe;
          border-color: #93c5fd;
        }

        .result-status.tone-empty {
          color: #6b7280;
          background: #f3f4f6;
          border-color: #d1d5db;
        }

        /* ── Urine MCS / HVS multi-column table ── */
        .mcs-hvs-table {
          font-size: 11px;
        }

        .mcs-hvs-table th,
        .mcs-hvs-table td {
          padding: 4px 5px;
          vertical-align: top;
        }

        .hvs-subheader {
          background: #e2e8f0;
          font-weight: 800;
          text-align: center;
          font-size: 10.5px;
          text-transform: uppercase;
          letter-spacing: 0.4px;
          padding: 5px 6px;
        }

        .sensitivity-legend {
          font-size: 10px;
          font-weight: 600;
          border: 1px solid #6b7280;
          border-top: none;
          padding: 4px 8px;
          background: #f8fafc;
        }

        .culture-section {
          margin-top: 12px;
          border: 1px solid #6b7280;
          padding: 8px 10px;
          font-size: 12px;
          line-height: 1.9;
        }

        .culture-title {
          font-weight: 700;
          font-size: 12px;
          margin-bottom: 4px;
        }

        .qr-section {
          margin-top: 18px;
          display: flex;
          align-items: center;
          gap: 16px;
          border: 1px solid #d1d5db;
          padding: 12px;
          background: rgba(255, 255, 255, 0.88);
        }

        .qr-text h4 {
          font-size: 13px;
          margin-bottom: 4px;
          color: #0f172a;
        }

        .qr-text p {
          font-size: 11px;
          color: #374151;
          margin-bottom: 4px;
        }

        .qr-text .qr-url {
          font-size: 10px;
          word-break: break-all;
          color: #6b7280;
        }

        #qr-code-img {
          width: 96px;
          height: 96px;
          border: 1px solid #94a3b8;
          padding: 4px;
          background: #ffffff;
        }

        .stamp-section {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 16px;
          margin-top: 30px;
          padding-top: 18px;
          border-top: 1.5px solid #111827;
        }

        .stamp-box,
        .stamp-center-box {
          flex: 1;
          text-align: center;
        }

        .stamp-name {
          min-height: 18px;
          margin-bottom: 6px;
          font-size: 13px;
          font-weight: 700;
          color: #0f172a;
        }

        .stamp-line {
          border-top: 1px solid #111827;
          width: 180px;
          margin: 0 auto 6px;
        }

        .stamp-label {
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          color: #111827;
        }

        .stamp-dept {
          font-size: 10px;
          color: #6b7280;
          margin-top: 2px;
        }

        .official-stamp {
          width: 120px;
          height: 120px;
          object-fit: contain;
          transform: rotate(-8deg);
          opacity: 0.9;
          mix-blend-mode: multiply;
        }

        .footer {
          margin-top: 18px;
          border-top: 1px solid #d1d5db;
          padding-top: 10px;
          text-align: center;
          font-size: 10px;
          color: #4b5563;
        }

        .footer-brand {
          font-size: 11px;
          font-weight: 800;
          color: #0f172a;
          margin-bottom: 4px;
        }

        .footer-disclaimer {
          margin-top: 6px;
          font-style: italic;
        }

        @media print {
          .print-bar { display: none !important; }
          .page { padding-top: 24px; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      </style>
    </head>
    <body>
      <div class="print-bar">
        <span>${escapeHtml(report.reportId || 'Report')} | BOGU Medical Lab</span>
        <button onclick="window.print()">Download / Print PDF</button>
      </div>

      <div class="watermark">
        <img src="${logoOnly}" alt="BOGU watermark" />
      </div>

      <div class="page">
        <div class="page-shell">
          <div class="header-row">
            <div class="brand-block">
              <img src="${logoOnly}" alt="BOGU Medical Lab" class="brand-logo" />
              <div class="brand-text">
                <div class="brand-name"><span class="accent">BOGU</span><br />MEDICAL LAB</div>
                <div class="brand-subtitle">Professional Laboratory Report</div>
              </div>
            </div>

            <div class="services-box">
              <div class="services-title">Our Services</div>
              <ul>
                ${serviceHighlights.map((service) => `<li>${escapeHtml(service)}</li>`).join('')}
              </ul>
              <div class="services-date">${escapeHtml(reportDateLong)}</div>
            </div>
          </div>

          <div class="meta-grid">
            <div>
              <div class="meta-card-title">${escapeHtml(documentLabel)}</div>
              <div class="meta-row"><div class="meta-label">Name:</div><div class="meta-value">${escapeHtml(patientName || '-')}</div></div>
              <div class="meta-row"><div class="meta-label">Laboratory Identity:</div><div class="meta-value">${escapeHtml(laboratoryIdentity)}</div></div>
              <div class="meta-row"><div class="meta-label">Age:</div><div class="meta-value">${escapeHtml(patientAge)}</div></div>
              <div class="meta-row"><div class="meta-label">Gender:</div><div class="meta-value">${escapeHtml(patientGender)}</div></div>
            </div>

            <div>
              <div class="meta-card-title">Report Details</div>
              <div class="meta-row"><div class="meta-label">Date:</div><div class="meta-value">${escapeHtml(formatDate(report.createdAt))}</div></div>
              <div class="meta-row"><div class="meta-label">${escapeHtml(specimenLabel)}:</div><div class="meta-value">${escapeHtml(report.specimen || '-')}</div></div>
              <div class="meta-row"><div class="meta-label">${escapeHtml(collectionLabel)}:</div><div class="meta-value">${escapeHtml(formatDate(report.collectionDate))}</div></div>
              <div class="meta-row"><div class="meta-label">${escapeHtml(investigationLabel)}:</div><div class="meta-value">${escapeHtml(report.investigation || titleCase(report.reportType || 'Report'))}</div></div>
            </div>
          </div>

          <div class="report-banner">
            <div class="report-banner-main">${escapeHtml(String(getBannerTitle(report, structured) || '').toUpperCase())}</div>
            <div class="report-banner-sub">${escapeHtml(String(getBannerSubtitle(report) || '').toUpperCase())}</div>
          </div>

          ${structuredSection}
          ${!structured && report.content ? renderSection('Report Content', report.content) : ''}
          ${!structuredSection && report.results?.length ? `
            <div class="section section-no-gap">
              ${formatResults(report.results)}
            </div>
          ` : ''}
          ${report.measurements?.length && structured?._type !== 'scan_structured' ? `
            <div class="section section-no-gap">
              <div class="section-title">Measurements</div>
              ${formatMeasurements(report.measurements)}
            </div>
          ` : ''}
          ${report.findings && !hasStructuredFindings ? renderSection('Findings', report.findings) : ''}
          ${report.impression ? renderSection('Impression', report.impression) : ''}
          ${report.summary ? renderSection('Summary / Conclusion', report.summary, 'section-summary') : ''}
          ${report.resultSummary ? renderSection('Result Summary / Conclusion', report.resultSummary, 'section-summary') : ''}
          ${report.conclusion ? renderSection('Conclusion', report.conclusion) : ''}
          ${report.recommendation ? renderSection('Recommendation', report.recommendation) : ''}
          ${report.resultNotes ? renderSection('Additional Notes', report.resultNotes) : ''}

          ${publicURL ? `
            <div class="qr-section">
              <div id="qr-container">
                <img id="qr-code-img" alt="QR Code" />
              </div>
              <div class="qr-text">
                <h4>View Result Online</h4>
                <p>Scan to access the digital copy of this report and patient feedback page.</p>
                <p class="qr-url">${escapeHtml(publicURL)}</p>
              </div>
            </div>
          ` : ''}

          <div class="stamp-section">
            <div class="stamp-box">
              <div class="stamp-name">${escapeHtml(performedByName || '')}</div>
              <div class="stamp-line"></div>
              <div class="stamp-label">Performed By</div>
              <div class="stamp-dept">Laboratory Scientist / Medical Technician</div>
            </div>
            <div class="stamp-center-box">
              <img src="${STAMP_BASE64}" class="official-stamp" alt="Official Stamp" />
            </div>
            <div class="stamp-box">
              <div class="stamp-name">${escapeHtml(approvedByName || '')}</div>
              <div class="stamp-line"></div>
              <div class="stamp-label">Verified / Approved By</div>
              <div class="stamp-dept">Medical Officer / Lab Director</div>
            </div>
          </div>

          <div class="footer">
            <div class="footer-brand">BOGU Diagnostics Medical Diagnostic Center</div>
            <div>85 Aker road, Off Iwore, Port Harcourt, Rivers State | +2349169970038 | info@bogudiagnostics.com</div>
            <div>Generated ${escapeHtml(formatDateTime(new Date()))} | ${escapeHtml(report.reportId || 'Report')}</div>
            <div class="footer-disclaimer">This report is confidential and should be interpreted by a qualified medical professional in conjunction with clinical findings.</div>
          </div>
        </div>
      </div>

      ${publicURL ? `
        <script>
          try {
            var qrValue = ${qrData};
            var qr = qrcode(0, 'M');
            qr.addData(qrValue);
            qr.make();
            var img = document.getElementById('qr-code-img');
            if (img) {
              var modules = qr.getModuleCount();
              var cellSize = Math.floor(96 / modules);
              var canvas = document.createElement('canvas');
              canvas.width = 96;
              canvas.height = 96;
              var ctx = canvas.getContext('2d');
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, 96, 96);
              ctx.fillStyle = '#0f172a';
              var offset = Math.floor((96 - modules * cellSize) / 2);
              for (var row = 0; row < modules; row++) {
                for (var col = 0; col < modules; col++) {
                  if (qr.isDark(row, col)) {
                    ctx.fillRect(offset + col * cellSize, offset + row * cellSize, cellSize, cellSize);
                  }
                }
              }
              img.src = canvas.toDataURL('image/png');
            }
          } catch (error) {
            var container = document.getElementById('qr-container');
            if (container) {
              container.innerHTML = '<div style="width:96px;height:96px;border:1px solid #cbd5e1;display:flex;align-items:center;justify-content:center;font-size:10px;color:#64748b;text-align:center;">QR unavailable</div>';
            }
          }
        </script>
      ` : ''}
    </body>
    </html>
  `;

  printWindow.document.write(htmlContent);
  printWindow.document.close();
};

const generateLabTestPDF = (test, patient) => {
  let contentStr = '';
  if (test.results?.length > 0) {
    contentStr = JSON.stringify({
      _type: 'lab_structured',
      category: test.testCategory,
      templateName: titleCase(test.testCategory),
      rows: test.results,
    });
  }

  const specimen = Array.isArray(test.sampleType) && test.sampleType.length > 0
    ? test.sampleType.map((item) => titleCase(item)).join(', ')
    : 'Blood';

  const report = {
    reportId: test.testId,
    title: test.testName,
    reportType: `Lab Test (${titleCase(test.testCategory)})`,
    reportCategory: 'lab',
    documentLabel: 'Medical Laboratory Report',
    createdAt: test.createdAt,
    content: contentStr || `Sample Type: ${specimen}\nPriority: ${titleCase(test.priority || 'routine')}\nStatus: ${titleCase(test.status || 'completed')}`,
    results: test.results || [],
    resultNotes: test.resultNotes || '',
    resultSummary: test.resultSummary || '',
    accessToken: test.accessToken || null,
    createdBy: test.orderedBy || test.processedBy || null,
    approvedBy: test.approvedBy || test.verifiedBy || null,
    specimen,
    collectionDate: test.sampleCollectedAt || test.completedAt || test.createdAt,
    investigation: titleCase(test.testCategory || test.testName),
    bannerTitle: test.testName || titleCase(test.testCategory),
    bannerSubtitle: 'Laboratory Result',
    serviceHighlights: DEFAULT_LAB_SERVICES,
  };

  generatePDFReport(report, patient);
};

const generateScanPDF = (scan, patient) => {
  const scanTemplateName = SCAN_TEMPLATES[scan.scanType]?.name || titleCase(scan.scanType);
  let contentStr = '';
  if (scan.measurements?.length > 0 || scan.findings) {
    contentStr = JSON.stringify({
      _type: 'scan_structured',
      templateName: scanTemplateName,
      scanStyle: SCAN_TEMPLATES[scan.scanType]?.scanStyle || '',
      measurements: scan.measurements || [],
      findings: scan.findings || '',
    });
  }

  const report = {
    reportId: scan.scanId,
    title: scan.scanName,
    reportType: `Ultrasound Scan (${titleCase(scan.scanType)})`,
    reportCategory: 'scan',
    documentLabel: 'Diagnostic Imaging Report',
    createdAt: scan.createdAt,
    content: contentStr || '',
    findings: scan.findings || '',
    impression: scan.impression || '',
    recommendation: scan.recommendation || '',
    measurements: scan.measurements || [],
    summary: scan.impression || '',
    accessToken: scan.accessToken || null,
    createdBy: scan.performedBy || scan.requestedBy || null,
    approvedBy: scan.reportedBy || null,
    specimen: 'Ultrasound Imaging',
    collectionDate: scan.completedAt || scan.createdAt,
    investigation: titleCase(scan.scanType || scan.scanName),
    bannerTitle: scan.scanName || titleCase(scan.scanType),
    bannerSubtitle: 'Diagnostic Report',
    serviceHighlights: DEFAULT_SCAN_SERVICES,
  };

  generatePDFReport(report, patient);
};

export { generatePDFReport, generateLabTestPDF, generateScanPDF };
