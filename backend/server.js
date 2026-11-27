require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { DB, isMongooseConnected } = require('./models/dbAdapter');
const { PASS_JWT_SECRET } = require('./utils/authUtils');
const { authenticate, optionalAuth, authorize } = require('./middleware/authMiddleware');
const {
  registerUser,
  loginUser,
  sendEmailOtp,
  verifyEmailOtp,
  getMe,
  listUsers,
  createStaffUser
} = require('./controllers/authController');
const {
  registerStudent,
  verifyAndCheckIn,
  getEventStats,
  getMyPass,
  lookupTicket,
  listAttendees,
  cancelRegistration,
  resetDemo
} = require('./controllers/ticketController');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Health check endpoint (Railway healthcheck target)
app.get('/api/health', (req, res) => {
  res.json({
    service: 'Ventryx (Venue + Entry + Matrix)',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    database: isMongooseConnected() ? 'MongoDB Cluster' : 'Resilient File-Backed Persistent Store',
    auth: 'RBAC JWT + Email OTP',
    version: '2.1.0-ventryx'
  });
});

// Authentication & Identity Routes
app.post('/api/auth/register', registerUser);
app.post('/api/auth/login', loginUser);
app.post('/api/auth/otp/send', sendEmailOtp);
app.post('/api/auth/otp/verify', verifyEmailOtp);
app.get('/api/auth/me', authenticate, getMe);
app.get('/api/auth/users', authenticate, authorize('ADMIN'), listUsers);
app.post('/api/auth/staff', authenticate, authorize('ADMIN'), createStaffUser);

// Event Stats (Public summary, staff receives full check-in activity feed)
app.get('/api/events/:eventId/stats', optionalAuth, getEventStats);
app.get('/api/events/stats', optionalAuth, (req, res) => {
  req.params.eventId = process.env.EVENT_ID || 'TECHFEST-2026';
  getEventStats(req, res);
});

// Protected RSVP, Pass & Gate Scanner Routes
app.post('/api/tickets/rsvp', optionalAuth, registerStudent);
app.get('/api/tickets/my-pass', authenticate, getMyPass);
app.get('/api/tickets/lookup', authenticate, lookupTicket);
app.post('/api/tickets/cancel', authenticate, cancelRegistration);

// Staff-Only Gate Verification & Admin Operations
app.post('/api/tickets/check-in', authenticate, authorize('VOLUNTEER', 'ADMIN'), verifyAndCheckIn);
app.get('/api/tickets/list', authenticate, authorize('ADMIN'), listAttendees);
app.post('/api/tickets/reset-demo', authenticate, authorize('ADMIN'), resetDemo);

// Serve Frontend Static Dist if present (unified Railway deployment)
const distPath = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// Initialize DB store and start server
async function startServer() {
  const mongoUri = process.env.MONGO_URI;
  if (mongoUri) {
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 2500 });
      console.log('Connected to MongoDB successfully.');
    } catch (err) {
      console.warn('MongoDB connection not available, operating in resilient local persistence mode:', err.message);
    }
  }

  await DB.init(PASS_JWT_SECRET);

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`=======================================================`);
    console.log(`VENTRYX (Venue + Entry + Matrix) Server running on port ${PORT}`);
    console.log(`Application URL: http://localhost:${PORT}`);
    console.log(`Auth: RBAC JWT (ADMIN / VOLUNTEER / STUDENT) + Email OTP`);
    console.log(`=======================================================`);
  });
}

startServer();
