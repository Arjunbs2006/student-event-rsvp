const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { UserDB } = require('../models/dbAdapter');
const {
  hashPassword,
  verifyPassword,
  signAuthToken,
  signOtpVerifiedToken,
  sanitizeUser
} = require('../utils/authUtils');

// In-memory OTP store with 5-minute TTL (matching blueprint Section 3.2)
const otpStore = new Map();
const OTP_TTL_MS = 5 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

function getSmtpTransporter() {
  const enabled = process.env.SMTP_ENABLED === 'true';
  if (!enabled || !process.env.EMAIL_USER || !process.env.EMAIL_APP_PASSWORD) {
    return null;
  }
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_APP_PASSWORD
    }
  });
}

// POST /api/auth/register (Public Student Sign Up)
exports.registerUser = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      rollNumber,
      department = 'CSE',
      yearOfStudy = '3rd Year'
    } = req.body;

    if (!name || !email || !password || !rollNumber) {
      return res.status(400).json({
        success: false,
        message: 'Full Name, Institutional Email, Roll Number, and Password are required.'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.'
      });
    }

    const cleanEmail = email.toLowerCase().trim();
    const existing = await UserDB.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists. Please sign in.'
      });
    }

    const created = await UserDB.create({
      name: name.trim(),
      email: cleanEmail,
      passwordHash: hashPassword(password),
      role: 'STUDENT', // Always lock public registration to STUDENT role
      rollNumber: rollNumber.toUpperCase().trim(),
      department,
      yearOfStudy,
      isEmailVerified: true
    });

    const token = signAuthToken(created);
    return res.status(201).json({
      success: true,
      message: 'Ventryx student account created.',
      token,
      user: sanitizeUser(created)
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Email is already registered.'
      });
    }
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/auth/login (Student, Volunteer, or Admin Login)
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.'
      });
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await UserDB.findOne({ email: cleanEmail });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    const token = signAuthToken(user);
    return res.json({
      success: true,
      message: `Signed in as ${user.role}`,
      token,
      user: sanitizeUser(user)
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/auth/otp/send (6-digit Institutional Email OTP)
exports.sendEmailOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !email.includes('@')) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid college email address.'
      });
    }

    const cleanEmail = email.toLowerCase().trim();
    const otpCode = String(crypto.randomInt(100000, 999999));
    const otpHash = crypto.createHash('sha256').update(otpCode).digest('hex');

    otpStore.set(cleanEmail, {
      otpHash,
      expiresAt: Date.now() + OTP_TTL_MS,
      attempts: 0
    });

    const transporter = getSmtpTransporter();
    if (transporter) {
      await transporter.sendMail({
        from: `"Ventryx Security" <${process.env.EMAIL_USER}>`,
        to: cleanEmail,
        subject: `Your Ventryx Verification Code: ${otpCode}`,
        html: `
          <div style="font-family: Inter, Arial, sans-serif; max-width: 420px; padding: 24px; border: 1px solid #1e3a8a; border-radius: 12px;">
            <h2 style="color: #1e3a8a; margin: 0 0 8px;">Ventryx Verification Code</h2>
            <p style="color: #334155; font-size: 14px;">Use the 6-digit code below to verify your institutional email. Expires in 5 minutes.</p>
            <div style="font-family: monospace; font-size: 28px; font-weight: bold; letter-spacing: 6px; background: #f1f5f9; padding: 14px; text-align: center; border-radius: 8px; color: #0f172a; margin: 16px 0;">
              ${otpCode}
            </div>
          </div>
        `
      });

      return res.json({
        success: true,
        smtpSent: true,
        message: `6-digit verification code sent to ${cleanEmail}.`
      });
    }

    // No SMTP configured: sandbox/demo preview mode so user can verify without Gmail credentials
    console.log(`[VENTRYX OTP] Verification code for ${cleanEmail}: ${otpCode}`);
    return res.json({
      success: true,
      smtpSent: false,
      devMode: true,
      demoOtp: otpCode,
      message: `Verification code generated for ${cleanEmail} (SMTP not configured — demo preview enabled).`
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to send OTP: ' + err.message });
  }
};

// POST /api/auth/otp/verify
exports.verifyEmailOtp = async (req, res) => {
  try {
    const { email, code, name, rollNumber, department, yearOfStudy } = req.body;
    if (!email || !code) {
      return res.status(400).json({
        success: false,
        message: 'Email and 6-digit verification code are required.'
      });
    }

    const cleanEmail = email.toLowerCase().trim();
    const record = otpStore.get(cleanEmail);

    if (!record) {
      return res.status(400).json({
        success: false,
        message: 'No active OTP found for this email. Please request a new code.'
      });
    }

    if (Date.now() > record.expiresAt) {
      otpStore.delete(cleanEmail);
      return res.status(400).json({
        success: false,
        message: 'OTP code expired (5-minute limit). Please request a new code.'
      });
    }

    if (record.attempts >= MAX_OTP_ATTEMPTS) {
      otpStore.delete(cleanEmail);
      return res.status(429).json({
        success: false,
        message: 'Too many invalid attempts. Please request a new OTP code.'
      });
    }

    const submittedHash = crypto.createHash('sha256').update(String(code).trim()).digest('hex');
    if (submittedHash !== record.otpHash) {
      record.attempts += 1;
      return res.status(401).json({
        success: false,
        message: `Invalid OTP code. ${MAX_OTP_ATTEMPTS - record.attempts} attempts remaining.`
      });
    }

    otpStore.delete(cleanEmail);

    // Find existing user or create verified STUDENT user automatically
    let user = await UserDB.findOne({ email: cleanEmail });
    if (!user) {
      user = await UserDB.create({
        name: name?.trim() || cleanEmail.split('@')[0],
        email: cleanEmail,
        passwordHash: null,
        role: 'STUDENT',
        rollNumber: rollNumber ? rollNumber.toUpperCase().trim() : null,
        department: department || 'CSE',
        yearOfStudy: yearOfStudy || '3rd Year',
        isEmailVerified: true
      });
    } else if (!user.isEmailVerified) {
      user = await UserDB.updateById(user._id, { isEmailVerified: true });
    }

    const token = signAuthToken(user);
    const otpVerifiedToken = signOtpVerifiedToken(cleanEmail);

    return res.json({
      success: true,
      message: 'Institutional email verified successfully!',
      token,
      otpVerifiedToken,
      user: sanitizeUser(user)
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/auth/me
exports.getMe = async (req, res) => {
  try {
    const user = await UserDB.findOne({ email: req.user.email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Account not found.' });
    }
    return res.json({ success: true, user: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/auth/users (ADMIN only)
exports.listUsers = async (req, res) => {
  try {
    const users = await UserDB.find({});
    return res.json({
      success: true,
      users: users.map(sanitizeUser)
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/auth/staff (ADMIN only: create VOLUNTEER or ADMIN account)
exports.createStaffUser = async (req, res) => {
  try {
    const { name, email, password, role = 'VOLUNTEER' } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required.'
      });
    }

    if (!['VOLUNTEER', 'ADMIN'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Staff role must be VOLUNTEER or ADMIN.'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters.'
      });
    }

    const cleanEmail = email.toLowerCase().trim();
    const existing = await UserDB.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Account ${cleanEmail} already exists.`
      });
    }

    const created = await UserDB.create({
      name: name.trim(),
      email: cleanEmail,
      passwordHash: hashPassword(password),
      role,
      rollNumber: role === 'ADMIN' ? 'ADMIN-STAFF' : 'GATE-STAFF',
      department: 'Operations',
      yearOfStudy: 'Staff',
      isEmailVerified: true
    });

    return res.status(201).json({
      success: true,
      message: `${role} account created for ${cleanEmail}.`,
      user: sanitizeUser(created)
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
