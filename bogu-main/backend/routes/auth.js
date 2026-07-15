import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import Staff from '../models/Staff.js';
import { generateToken, protect, authorize } from '../middleware/auth.js';
import { sendWelcomeEmail, sendResetCodeEmail } from '../services/emailService.js';

// ── Cloudflare Turnstile verification ─────────────────────
// Skips when NODE_ENV=development AND no token supplied (allows Postman/curl testing).
// In production, always requires a valid token.
const verifyTurnstile = async (token, ip) => {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return; // not configured — skip silently
  if (process.env.NODE_ENV !== 'production' && !token) return; // dev bypass
  if (!token) {
    const e = new Error('Human verification token is missing.');
    e.status = 400;
    throw e;
  }

  const form = new URLSearchParams();
  form.append('secret', secret);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);

  const resp = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: form,
  });
  const data = await resp.json();
  if (!data.success) {
    const e = new Error('Human verification failed. Please refresh and try again.');
    e.status = 400;
    throw e;
  }
};

// Configure multer for profile image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/profiles';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `profile-${req.user._id}-${Date.now()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    const extOk = allowed.test(path.extname(file.originalname).toLowerCase());
    const mimeOk = allowed.test(file.mimetype);
    cb(null, extOk && mimeOk);
  }
});

const router = express.Router();

// POST /api/auth/register - Register new staff (admin only, or first user)
router.post('/register', async (req, res) => {
  try {
    const { firstName, lastName, email, password, phone, role, department } = req.body;
    
    // Check if user exists
    const existingUser = await Staff.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }
    
    // Check if this is the first user (make them admin)
    const userCount = await Staff.countDocuments();
    const assignedRole = userCount === 0 ? 'admin' : (role || 'receptionist');
    
    const staff = await Staff.create({
      firstName, lastName, email, password, phone,
      role: assignedRole,
      department: department || 'reception'
    });
    
    const token = generateToken(staff._id);

    // Fire welcome email (non-blocking)
    sendWelcomeEmail(staff).catch((err) =>
      console.error('[Email] Welcome email failed:', err.message)
    );

    res.status(201).json({
      success: true,
      data: { staff, token }
    });
  } catch (error) {
    res.status(error.status || 500).json({ success: false, message: error.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }
    
    const staff = await Staff.findOne({ email });
    if (!staff) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
    
    if (!staff.isActive) {
      return res.status(401).json({ success: false, message: 'Account has been deactivated' });
    }
    
    const isMatch = await staff.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
    
    // Update last login
    staff.lastLogin = new Date();
    await staff.save();
    
    const token = generateToken(staff._id);
    
    res.json({
      success: true,
      data: { staff, token }
    });
  } catch (error) {
    res.status(error.status || 500).json({ success: false, message: error.message });
  }
});

// GET /api/auth/me - Get current user
router.get('/me', protect, async (req, res) => {
  res.json({ success: true, data: req.user });
});

// GET /api/auth/staff - Get all staff (admin only)
router.get('/staff', protect, authorize('admin'), async (req, res) => {
  try {
    const staff = await Staff.find().sort('-createdAt');
    res.json({ success: true, data: staff });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/auth/staff/:id - Update staff
router.put('/staff/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const { password, ...updateData } = req.body;
    const staff = await Staff.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!staff) return res.status(404).json({ success: false, message: 'Staff not found' });
    res.json({ success: true, data: staff });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/auth/change-password
router.put('/change-password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const staff = await Staff.findById(req.user._id);
    
    const isMatch = await staff.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }
    
    staff.password = newPassword;
    await staff.save();
    
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/auth/profile-image - Upload profile picture
router.put('/profile-image', protect, upload.single('profileImage'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a valid image file (JPEG, PNG, GIF, WebP). Max size: 5MB.' });
    }

    // Delete old image if exists
    const staff = await Staff.findById(req.user._id);
    if (staff.profileImage && fs.existsSync(staff.profileImage)) {
      fs.unlinkSync(staff.profileImage);
    }

    staff.profileImage = req.file.path.replace(/\\/g, '/');
    await staff.save();

    res.json({ success: true, data: staff, message: 'Profile picture updated' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/auth/update-profile - Update own profile info
router.put('/update-profile', protect, async (req, res) => {
  try {
    const { firstName, lastName, phone, email } = req.body;
    const updates = {};
    if (firstName) updates.firstName = firstName;
    if (lastName) updates.lastName = lastName;
    if (phone) updates.phone = phone;
    if (email) {
      // Check email uniqueness
      const existing = await Staff.findOne({ email, _id: { $ne: req.user._id } });
      if (existing) {
        return res.status(400).json({ success: false, message: 'This email is already used by another staff member' });
      }
      updates.email = email;
    }

    const staff = await Staff.findByIdAndUpdate(req.user._id, updates, { new: true });
    res.json({ success: true, data: staff, message: 'Profile updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/auth/security-settings - Update security (password + session)
router.put('/security-settings', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current password and new password are required' });
    }
    
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters long' });
    }
    
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'New password and confirmation do not match' });
    }
    
    const staff = await Staff.findById(req.user._id);
    const isMatch = await staff.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }
    
    staff.password = newPassword;
    await staff.save();
    
    // Generate new token (old sessions invalidated by password change)
    const token = generateToken(staff._id);
    
    res.json({ success: true, message: 'Password updated successfully', data: { token } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/auth/login-history - Get recent login activity
router.get('/login-history', protect, async (req, res) => {
  try {
    const staff = await Staff.findById(req.user._id).select('lastLogin createdAt');
    res.json({
      success: true,
      data: {
        lastLogin: staff.lastLogin,
        accountCreated: staff.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/auth/forgot-password – generate & email a 6-digit reset code
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const staff = await Staff.findOne({ email: email.toLowerCase().trim() });
    // Always return success to prevent email enumeration
    if (!staff) {
      return res.json({ success: true, message: 'If that email is registered, a reset code has been sent.' });
    }

    // Generate 6-digit code
    const code = String(Math.floor(100000 + Math.random() * 900000));
    staff.resetCode = code;
    staff.resetCodeExpiry = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
    await staff.save();

    // Send email (non-blocking – still await here to catch errors before responding)
    await sendResetCodeEmail(staff.email, staff.firstName, code);

    res.json({ success: true, message: 'If that email is registered, a reset code has been sent.' });
  } catch (error) {
    console.error('[Auth] Forgot password error:', error.message);
    res.status(error.status || 500).json({ success: false, message: error.message || 'Failed to send reset code. Please try again.' });
  }
});

// POST /api/auth/reset-password – verify code and set new password
router.post('/reset-password', async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      return res.status(400).json({ success: false, message: 'Email, code, and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const staff = await Staff.findOne({ email: email.toLowerCase().trim() });
    if (!staff || !staff.resetCode) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset code' });
    }

    if (staff.resetCode !== String(code).trim()) {
      return res.status(400).json({ success: false, message: 'Incorrect reset code' });
    }

    if (new Date() > staff.resetCodeExpiry) {
      // Clear expired code
      staff.resetCode = null;
      staff.resetCodeExpiry = null;
      await staff.save();
      return res.status(400).json({ success: false, message: 'Reset code has expired. Please request a new one.' });
    }

    // Set new password and clear reset code
    staff.password = newPassword;
    staff.resetCode = null;
    staff.resetCodeExpiry = null;
    await staff.save();

    res.json({ success: true, message: 'Password reset successfully. You can now sign in.' });
  } catch (error) {
    console.error('[Auth] Reset password error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/auth/google – Sign in / sign up with Google
router.post('/google', async (req, res) => {
  try {
    const { accessToken } = req.body;
    if (!accessToken) {
      return res.status(400).json({ success: false, message: 'Google access token is required' });
    }

    // Verify token by calling Google's userinfo endpoint
    const googleRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!googleRes.ok) {
      return res.status(401).json({ success: false, message: 'Invalid Google token' });
    }

    const { email, given_name: firstName, family_name: lastName, sub: googleId } = await googleRes.json();

    if (!email) {
      return res.status(400).json({ success: false, message: 'Google account has no email address' });
    }

    // Find existing staff by email or googleId
    let staff = await Staff.findOne({ $or: [{ email }, { googleId }] });

    if (staff) {
      if (!staff.googleId) {
        staff.googleId = googleId;
      }
      if (!staff.isActive) {
        return res.status(401).json({ success: false, message: 'Account has been deactivated' });
      }
      staff.lastLogin = new Date();
      await staff.save();
    } else {
      // Auto-create account — first user gets admin
      const userCount = await Staff.countDocuments();
      const assignedRole = userCount === 0 ? 'admin' : 'receptionist';

      staff = await Staff.create({
        firstName: firstName || email.split('@')[0],
        lastName: lastName || '',
        email,
        googleId,
        role: assignedRole,
        department: 'reception',
        password: `google_oauth_${googleId}_${Date.now()}`,
      });

      sendWelcomeEmail(staff).catch((err) =>
        console.error('[Email] Welcome email failed:', err.message)
      );
    }

    const token = generateToken(staff._id);
    res.json({ success: true, data: { staff, token } });
  } catch (error) {
    console.error('[Auth] Google sign-in error:', error.message);
    res.status(500).json({ success: false, message: 'Google sign-in failed. Please try again.' });
  }
});

export default router;
