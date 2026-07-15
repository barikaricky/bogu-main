import express from 'express';
import crypto from 'crypto';
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from '@simplewebauthn/server';
import Staff from '../models/Staff.js';
import { generateToken, protect } from '../middleware/auth.js';

const router = express.Router();

// Config — adjust for production
const rpName = 'Bogu Diagnostics';

const getRpID = (req) => {
  if (process.env.WEBAUTHN_RP_ID) return process.env.WEBAUTHN_RP_ID;
  const origin = req.headers.origin || req.headers.host || '';
  try {
    const url = new URL(origin.startsWith('http') ? origin : `https://${origin}`);
    return url.hostname;
  } catch {
    return 'localhost';
  }
};

// Returns all valid origins so WebAuthn works on localhost, LAN, and production
const getAllowedOrigins = () => {
  const fromEnv = process.env.WEBAUTHN_ORIGIN
    ? process.env.WEBAUTHN_ORIGIN.split(',').map((s) => s.trim())
    : [];
  return [
    ...fromEnv,
    'http://localhost:5173',
    'http://localhost:5175',
    'http://localhost:3000',
    'https://bogudiagnostics.com',
    'https://www.bogudiagnostics.com',
    'https://bogu.netlify.app',
    'https://boguadmin.netlify.app',
  ].filter((v, i, a) => v && a.indexOf(v) === i);
};

// Helper: decode base64url to Buffer
const b64ToBuffer = (b64) => Buffer.from(b64, 'base64url');
const bufferToB64 = (buf) => Buffer.from(buf).toString('base64url');

// Generate a stable userID from the MongoDB _id
const userIdFromStaff = (staff) => {
  const hash = crypto.createHash('sha256').update(staff._id.toString()).digest();
  return new Uint8Array(hash);
};

// ─── Registration ────────────────────────────────────────

// POST /api/webauthn/register-options (protected — user must be logged in)
router.post('/register-options', protect, async (req, res) => {
  try {
    const staff = await Staff.findById(req.user._id);
    if (!staff) return res.status(404).json({ success: false, message: 'User not found' });

    const existingCredentials = (staff.webauthnCredentials || []).map((cred) => ({
      id: cred.credentialId,
      type: 'public-key',
      transports: cred.transports || [],
    }));

    const options = await generateRegistrationOptions({
      rpName,
      rpID: getRpID(req),
      userID: userIdFromStaff(staff),
      userName: staff.email,
      userDisplayName: `${staff.firstName} ${staff.lastName}`,
      attestationType: 'none',
      excludeCredentials: existingCredentials,
      authenticatorSelection: {
        residentKey: 'preferred',
        userVerification: 'preferred',
      },
    });

    // Store challenge temporarily
    staff.currentChallenge = options.challenge;
    await staff.save();

    res.json({ success: true, data: options });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/webauthn/register-verify (protected)
router.post('/register-verify', protect, async (req, res) => {
  try {
    const staff = await Staff.findById(req.user._id);
    if (!staff || !staff.currentChallenge) {
      return res.status(400).json({ success: false, message: 'No registration in progress' });
    }

    const verification = await verifyRegistrationResponse({
      response: req.body,
      expectedChallenge: staff.currentChallenge,
      expectedOrigin: getAllowedOrigins(),
      expectedRPID: getRpID(req),
    });

    if (!verification.verified || !verification.registrationInfo) {
      return res.status(400).json({ success: false, message: 'Verification failed' });
    }

    const { credential } = verification.registrationInfo;

    // v13: credential.id is already base64url string, publicKey is Uint8Array
    staff.webauthnCredentials.push({
      credentialId: credential.id,
      publicKey: bufferToB64(credential.publicKey),
      counter: credential.counter ?? 0,
      transports: req.body.response?.transports || [],
    });
    staff.currentChallenge = null;
    await staff.save();

    res.json({ success: true, message: 'Fingerprint registered successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── Authentication ──────────────────────────────────────

// POST /api/webauthn/login-options (public — before login)
router.post('/login-options', async (req, res) => {
  try {
    const { email } = req.body;

    // If email provided, get user-specific credentials
    let allowCredentials = [];
    let staff = null;
    if (email) {
      staff = await Staff.findOne({ email, isActive: true });
      if (staff && staff.webauthnCredentials?.length > 0) {
        allowCredentials = staff.webauthnCredentials.map((cred) => ({
          id: cred.credentialId,
          type: 'public-key',
          transports: cred.transports || [],
        }));
      }
    }

    const options = await generateAuthenticationOptions({
      rpID: getRpID(req),
      allowCredentials,
      userVerification: 'preferred',
    });

    // Store challenge against user or in a temporary way
    if (staff) {
      staff.currentChallenge = options.challenge;
      await staff.save();
    }

    res.json({ success: true, data: options, hasCredentials: allowCredentials.length > 0 });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/webauthn/login-verify (public)
router.post('/login-verify', async (req, res) => {
  try {
    const { email, credential } = req.body;

    if (!email || !credential) {
      return res.status(400).json({ success: false, message: 'email and credential are required' });
    }

    const staff = await Staff.findOne({ email, isActive: true });
    if (!staff || !staff.currentChallenge) {
      return res.status(400).json({ success: false, message: 'No authentication in progress' });
    }

    // Find matching credential
    const credentialIdB64 = credential.id;
    const storedCred = staff.webauthnCredentials.find(
      (c) => c.credentialId === credentialIdB64
    );

    if (!storedCred) {
      return res.status(400).json({ success: false, message: 'Credential not recognized' });
    }

    const verification = await verifyAuthenticationResponse({
      response: credential,
      expectedChallenge: staff.currentChallenge,
      expectedOrigin: getAllowedOrigins(),
      expectedRPID: getRpID(req),
      credential: {
        id: storedCred.credentialId,
        publicKey: b64ToBuffer(storedCred.publicKey),
        counter: storedCred.counter,
        transports: storedCred.transports,
      },
    });

    if (!verification.verified) {
      return res.status(400).json({ success: false, message: 'Verification failed' });
    }

    // Update counter
    storedCred.counter = verification.authenticationInfo.newCounter;
    staff.currentChallenge = null;
    staff.lastLogin = new Date();
    await staff.save();

    const token = generateToken(staff._id);

    res.json({
      success: true,
      data: { staff, token },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/webauthn/credentials/:credentialId (protected)
router.delete('/credentials/:credentialId', protect, async (req, res) => {
  try {
    const staff = await Staff.findById(req.user._id);
    if (!staff) return res.status(404).json({ success: false, message: 'User not found' });

    staff.webauthnCredentials = staff.webauthnCredentials.filter(
      (c) => c.credentialId !== req.params.credentialId
    );
    await staff.save();

    res.json({ success: true, message: 'Credential removed' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/webauthn/credentials (protected — list user's credentials)
router.get('/credentials', protect, async (req, res) => {
  try {
    const staff = await Staff.findById(req.user._id);
    if (!staff) return res.status(404).json({ success: false, message: 'User not found' });

    const credentials = (staff.webauthnCredentials || []).map((c) => ({
      credentialId: c.credentialId,
      createdAt: c.createdAt,
      transports: c.transports,
    }));

    res.json({ success: true, data: credentials });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
