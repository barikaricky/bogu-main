/* ═══════════════════════════════════════════════════════════
   Staff ID Card Generator — BOGU Diagnostics
   Generates printable staff ID cards with:
   - Front: Staff photo, name, role, department, ID
   - Back: QR code with staff details
   ═══════════════════════════════════════════════════════════ */

import { LOGO_BASE64 } from './logoBase64';

const STORAGE_KEY = 'bogu_staff_photos';

export function saveStaffPhoto(staffId, dataUrl) {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    stored[staffId] = dataUrl;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  } catch (e) {
    console.error('Failed to save staff photo', e);
  }
}

export function getStaffPhoto(staffId) {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return stored[staffId] || null;
  } catch {
    return null;
  }
}

export function hasStaffPhoto(staffId) {
  return !!getStaffPhoto(staffId);
}

export function generateIDCard(staff) {
  const photo = getStaffPhoto(staff._id);
  const fullName = `${staff.firstName || ''} ${staff.lastName || ''}`.trim();
  const role = (staff.role || 'Staff').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  const department = (staff.department || '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  const staffId = staff._id ? staff._id.slice(-8).toUpperCase() : 'N/A';

  const qrData = `BOGU Staff | ${fullName} | ${role} | ID: ${staffId}`;

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>ID Card — ${fullName}</title>
      <script src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js"><\/script>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700&display=swap');
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: 'Inter', sans-serif;
          background: #f3f4f6;
          display: flex;
          gap: 32px;
          justify-content: center;
          align-items: flex-start;
          padding: 40px;
          flex-wrap: wrap;
        }

        /* Print button bar */
        .print-bar {
          position: fixed; top: 0; left: 0; right: 0;
          background: #0a1628; padding: 10px 24px;
          display: flex; justify-content: space-between; align-items: center;
          z-index: 100;
        }
        .print-bar span { color: #fff; font-size: 14px; font-weight: 500; }
        .print-bar button {
          padding: 7px 22px; background: #22c55e; color: #fff;
          border: none; border-radius: 8px; font-size: 14px;
          font-weight: 600; cursor: pointer;
        }
        .print-bar button:hover { background: #16a34a; }

        .card-wrap { margin-top: 60px; }

        /* ID Card */
        .id-card {
          width: 340px;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 8px 32px rgba(0,0,0,0.18);
          background: #fff;
        }

        /* Front */
        .card-front {
          background: linear-gradient(145deg, #0a1628, #132742);
          padding: 0 0 24px;
          display: flex;
          flex-direction: column;
          align-items: center;
          position: relative;
        }
        .card-header {
          width: 100%;
          background: linear-gradient(135deg, #22c55e, #16a34a);
          padding: 14px 20px;
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .card-header img { height: 36px; width: auto; object-fit: contain; border-radius: 6px; }
        .card-header-text h2 {
          color: #fff; font-size: 14px; font-weight: 700; letter-spacing: 0.5px;
        }
        .card-header-text p {
          color: rgba(255,255,255,0.85); font-size: 9px; letter-spacing: 1px; text-transform: uppercase;
        }
        .card-photo-wrap {
          margin-top: 20px;
          width: 90px; height: 90px;
          border-radius: 50%;
          border: 3px solid #22c55e;
          overflow: hidden;
          background: #1e3a5f;
        }
        .card-photo-wrap img { width: 100%; height: 100%; object-fit: cover; }
        .card-photo-placeholder {
          width: 100%; height: 100%;
          display: flex; align-items: center; justify-content: center;
          font-size: 32px; color: rgba(255,255,255,0.3);
        }
        .card-name {
          color: #fff; font-size: 18px; font-weight: 700;
          margin-top: 12px; text-align: center; padding: 0 16px;
        }
        .card-role {
          color: #22c55e; font-size: 11px; font-weight: 600;
          text-transform: uppercase; letter-spacing: 1.5px; margin-top: 4px;
        }
        .card-dept {
          color: rgba(255,255,255,0.55); font-size: 11px; margin-top: 2px;
        }
        .card-id {
          margin-top: 14px;
          background: rgba(255,255,255,0.07);
          border: 1px solid rgba(255,255,255,0.12);
          border-radius: 8px;
          padding: 6px 20px;
          color: rgba(255,255,255,0.7);
          font-size: 11px;
          letter-spacing: 2px;
          font-weight: 600;
        }
        .card-id span { color: #22c55e; }

        /* Back */
        .card-back {
          background: #fff;
          padding: 20px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
        }
        .card-back-title {
          font-size: 11px; font-weight: 700;
          color: #0a1628; text-transform: uppercase; letter-spacing: 1.5px;
        }
        #qr-back { margin: 4px 0; }
        .card-back-note {
          font-size: 9px; color: #9ca3af; text-align: center; line-height: 1.5;
        }
        .card-back-footer {
          width: 100%; border-top: 1px solid #e5e7eb;
          padding-top: 10px; text-align: center;
          font-size: 9px; color: #6b7280;
        }

        @media print {
          .print-bar { display: none !important; }
          body { padding: 10px; background: #fff; margin-top: 0; }
          .card-wrap { margin-top: 0; }
        }
      </style>
    </head>
    <body>
      <div class="print-bar">
        <span>🪪 ID Card — ${fullName}</span>
        <button onclick="window.print()">⬇ Print / Save</button>
      </div>

      <div class="card-wrap">
        <!-- FRONT -->
        <div class="id-card">
          <div class="card-front">
            <div class="card-header">
              <img src="${LOGO_BASE64}" alt="BOGU Logo" />
              <div class="card-header-text">
                <h2>BOGU Diagnostics</h2>
                <p>Staff Identification</p>
              </div>
            </div>
            <div class="card-photo-wrap">
              ${photo
                ? `<img src="${photo}" alt="${fullName}" />`
                : `<div class="card-photo-placeholder">👤</div>`
              }
            </div>
            <div class="card-name">${fullName}</div>
            <div class="card-role">${role}</div>
            ${department ? `<div class="card-dept">${department}</div>` : ''}
            <div class="card-id">ID: <span>${staffId}</span></div>
          </div>

          <!-- BACK -->
          <div class="card-back">
            <div class="card-back-title">Scan to verify</div>
            <div id="qr-back"></div>
            <div class="card-back-note">
              This card is property of BOGU Diagnostics.<br/>
              If found, please return to the front desk.
            </div>
            <div class="card-back-footer">
              bogudiagnostics.com &nbsp;|&nbsp; info@bogudiagnostics.com
            </div>
          </div>
        </div>
      </div>

      <script>
        try {
          var qr = qrcode(0, 'M');
          qr.addData(${JSON.stringify(qrData)});
          qr.make();
          document.getElementById('qr-back').innerHTML = qr.createImgTag(3, 6);
        } catch(e) {
          document.getElementById('qr-back').innerHTML = '<p style="font-size:10px;color:#9ca3af;">QR unavailable</p>';
        }
      <\/script>
    </body>
    </html>
  `;

  const win = window.open('', '_blank', 'width=520,height=700');
  if (win) {
    win.document.write(html);
    win.document.close();
  }
}
