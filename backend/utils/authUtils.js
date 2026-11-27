const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const PASS_JWT_SECRET = process.env.JWT_SECRET || 'ventryx_pass_signing_secret_key_2026_x89a';
const AUTH_JWT_SECRET = process.env.AUTH_JWT_SECRET || (process.env.JWT_SECRET ? `${process.env.JWT_SECRET}_auth` : 'ventryx_auth_session_secret_2026_m72k');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, originalHex] = storedHash.split(':');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(originalHex, 'hex');
  if (derivedBuf.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, originalBuf);
}

function signAuthToken(user) {
  return jwt.sign(
    {
      type: 'AUTH_SESSION',
      userId: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      rollNumber: user.rollNumber || null,
      department: user.department || null,
      yearOfStudy: user.yearOfStudy || null
    },
    AUTH_JWT_SECRET,
    { expiresIn: '24h' }
  );
}

function verifyAuthToken(token) {
  const decoded = jwt.verify(token, AUTH_JWT_SECRET);
  if (decoded.type !== 'AUTH_SESSION') {
    throw new Error('Invalid token type for authentication session.');
  }
  return decoded;
}

function signOtpVerifiedToken(email) {
  return jwt.sign(
    {
      type: 'OTP_VERIFIED_EMAIL',
      email: email.toLowerCase().trim()
    },
    AUTH_JWT_SECRET,
    { expiresIn: '30m' }
  );
}

function verifyOtpVerifiedToken(token) {
  const decoded = jwt.verify(token, AUTH_JWT_SECRET);
  if (decoded.type !== 'OTP_VERIFIED_EMAIL') {
    throw new Error('Invalid OTP verification token.');
  }
  return decoded;
}

function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, ...safe } = user;
  return safe;
}

module.exports = {
  PASS_JWT_SECRET,
  AUTH_JWT_SECRET,
  hashPassword,
  verifyPassword,
  signAuthToken,
  verifyAuthToken,
  signOtpVerifiedToken,
  verifyOtpVerifiedToken,
  sanitizeUser
};
