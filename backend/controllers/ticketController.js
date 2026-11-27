const { DB } = require('../models/dbAdapter');
const jwt = require('jsonwebtoken');
const QRCode = require('qrcode');
const nodemailer = require('nodemailer');
const { PASS_JWT_SECRET, verifyOtpVerifiedToken } = require('../utils/authUtils');

const MAX_SEAT_CAPACITY = parseInt(process.env.MAX_SEAT_CAPACITY || '300', 10);

// Configurable Nodemailer transporter (only when SMTP_ENABLED=true)
let transporter = null;
if (process.env.SMTP_ENABLED === 'true' && process.env.EMAIL_USER && process.env.EMAIL_APP_PASSWORD) {
  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_APP_PASSWORD
    }
  });
}

// 1. Register Student & Issue Cryptographic QR Pass
exports.registerStudent = async (req, res) => {
  try {
    const {
      eventId = process.env.EVENT_ID || 'TECHFEST-2026',
      studentName,
      rollNumber,
      collegeEmail,
      department = 'CSE',
      yearOfStudy = '3rd Year',
      category = 'General Student',
      squadCode,
      otpVerifiedToken
    } = req.body;

    if (!studentName || !rollNumber || !collegeEmail) {
      return res.status(400).json({
        success: false,
        message: 'Student Name, Roll Number, and College Email are strictly required.'
      });
    }

    const cleanRollNumber = rollNumber.toUpperCase().trim();
    const cleanEmail = collegeEmail.toLowerCase().trim();

    // Verify identity via either authenticated session OR verified Email OTP token
    let emailAuthorized = false;
    if (req.user) {
      if (req.user.role === 'ADMIN' || req.user.email === cleanEmail) {
        emailAuthorized = true;
      }
    }
    if (!emailAuthorized && otpVerifiedToken) {
      try {
        const otpDecoded = verifyOtpVerifiedToken(otpVerifiedToken);
        if (otpDecoded.email === cleanEmail) {
          emailAuthorized = true;
        }
      } catch (e) {
        return res.status(401).json({
          success: false,
          message: 'Email OTP verification expired or invalid. Please re-verify your college email.'
        });
      }
    }

    if (!emailAuthorized) {
      return res.status(401).json({
        success: false,
        message: 'Please verify your college email via OTP or sign in before issuing your Ventryx pass.'
      });
    }

    // Check duplicate compound key (eventId + rollNumber)
    const existingStudent = await DB.findOne({
      eventId,
      rollNumber: cleanRollNumber
    });

    if (existingStudent) {
      return res.status(409).json({
        success: false,
        message: `Student with Roll Number ${cleanRollNumber} has already registered for ${eventId}. Duplicate seats are prohibited.`,
        existingTicket: existingStudent
      });
    }

    // Real-Time Seat Capacity Lock Check
    const confirmedCount = await DB.countDocuments({ eventId, status: 'CONFIRMED' });
    let registrationStatus = 'CONFIRMED';
    if (confirmedCount >= MAX_SEAT_CAPACITY) {
      registrationStatus = 'WAITLISTED';
    }

    // Generate human-readable 8-character verification hash fallback
    const randomHex = Math.random().toString(36).substring(2, 6).toUpperCase();
    const fallbackCode = `VX26-${randomHex}`;

    // Sign a tamper-proof JWT containing student & event metadata (distinct EVENT_PASS type)
    const passToken = jwt.sign(
      {
        type: 'EVENT_PASS',
        eventId,
        rollNumber: cleanRollNumber,
        collegeEmail: cleanEmail,
        studentName: studentName.trim(),
        department,
        fallbackCode,
        status: registrationStatus
      },
      PASS_JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Render high-contrast QR Code as Base64 Data URL (Airline standard: black on white, 4 quiet zone)
    const qrImageDataUrl = await QRCode.toDataURL(passToken, {
      errorCorrectionLevel: 'M',
      margin: 4,
      width: 320,
      color: { dark: '#0f172a', light: '#ffffff' }
    });

    // Save to Database
    const registration = await DB.create({
      eventId,
      studentName,
      rollNumber: cleanRollNumber,
      collegeEmail: cleanEmail,
      department,
      yearOfStudy,
      category,
      squadCode: squadCode ? squadCode.toUpperCase().trim() : null,
      passToken,
      fallbackCode,
      qrImageDataUrl,
      isCheckedIn: false,
      checkedInAt: null,
      checkpoints: [],
      status: registrationStatus
    });

    // Dispatch Email with Embedded QR Pass (Async / Non-blocking)
    if (transporter) {
      transporter.sendMail({
        from: `"Ventryx Events Team" <${process.env.EMAIL_USER}>`,
        to: cleanEmail,
        subject: `Ventryx Entry Pass Confirmed: ${eventId} (${registration.rollNumber})`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 440px; border: 2px solid #1e3a8a; border-radius: 8px; overflow: hidden;">
            <div style="background-color: #1e3a8a; color: #ffffff; padding: 16px; text-align: center;">
              <h2 style="margin: 0; font-size: 20px;">VENTRYX &bull; ${eventId}</h2>
              <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">Main Auditorium &bull; Gate 2 Entrance</p>
            </div>
            <div style="padding: 20px; text-align: center; background-color: #ffffff;">
              <p style="font-size: 15px; color: #1e293b; margin-top: 0;">Hi <strong>${registration.studentName}</strong>,</p>
              <p style="font-size: 14px; color: #475569;">Your RSVP is confirmed. Present this cryptographic QR code at the venue gate for instant scanning:</p>
              <img src="${qrImageDataUrl}" alt="Event Entry QR Code" style="width: 240px; height: 240px; margin: 12px auto; display: block; border: 1px solid #e2e8f0; padding: 4px;" />
              <div style="background: #f1f5f9; padding: 12px; border-radius: 6px; font-family: monospace; font-size: 14px; color: #0f172a; margin-top: 12px;">
                <strong>Fallback Code:</strong> ${fallbackCode}
              </div>
            </div>
          </div>
        `
      }).catch(err => console.warn('Email dispatch warning (continuing without blocking):', err.message));
    }

    return res.status(201).json({
      success: true,
      message: registrationStatus === 'CONFIRMED'
        ? 'Registration successful! Ventryx digital pass issued.'
        : 'Auditorium capacity full! You have been placed on the priority WAITLIST.',
      ticket: {
        id: registration._id,
        eventId: registration.eventId,
        studentName: registration.studentName,
        rollNumber: registration.rollNumber,
        collegeEmail: registration.collegeEmail,
        department: registration.department,
        yearOfStudy: registration.yearOfStudy,
        category: registration.category,
        squadCode: registration.squadCode,
        passToken: registration.passToken,
        fallbackCode: registration.fallbackCode,
        qrCode: qrImageDataUrl,
        status: registration.status,
        isCheckedIn: registration.isCheckedIn,
        createdAt: registration.createdAt
      }
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Duplicate entry detected. This roll number is already registered for this event.'
      });
    }
    console.error('Registration error:', err);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while processing RSVP: ' + err.message
    });
  }
};

// 2. Gate Verification & Atomic Check-In Controller (VOLUNTEER or ADMIN)
exports.verifyAndCheckIn = async (req, res) => {
  try {
    const { passToken, fallbackCode, checkpoint = 'MAIN_GATE' } = req.body;

    if (!passToken && !fallbackCode) {
      return res.status(400).json({
        status: 'INVALID',
        message: 'No QR passToken or fallback verification code provided.'
      });
    }

    let decoded = null;

    if (passToken) {
      try {
        decoded = jwt.verify(passToken, PASS_JWT_SECRET);
        if (decoded.type && decoded.type !== 'EVENT_PASS') {
          return res.status(200).json({
            status: 'INVALID',
            message: 'Presented token is not a valid Ventryx Event Pass.'
          });
        }
      } catch (jwtErr) {
        return res.status(200).json({
          status: 'INVALID',
          message: 'Cryptographic signature verification failed: Forged, tampered, or expired QR pass.'
        });
      }
    }

    // Find student in registry
    let query = {};
    if (decoded && decoded.rollNumber) {
      query = { eventId: decoded.eventId, rollNumber: decoded.rollNumber.toUpperCase() };
    } else if (fallbackCode) {
      const cleanCode = fallbackCode.trim().toUpperCase();
      query = {
        $or: [
          { fallbackCode: cleanCode },
          { rollNumber: cleanCode }
        ]
      };
    }

    const student = await DB.findOne(query);

    if (!student) {
      return res.status(200).json({
        status: 'INVALID',
        message: 'Pass not found in event registry. Student has not RSVP\'d.'
      });
    }

    if (student.status === 'CANCELLED') {
      return res.status(200).json({
        status: 'INVALID',
        message: `Pass for ${student.studentName} (${student.rollNumber}) was CANCELLED.`
      });
    }

    if (student.status === 'WAITLISTED') {
      return res.status(200).json({
        status: 'INVALID',
        message: `Student ${student.studentName} is on WAITLIST. Seat not yet confirmed.`
      });
    }

    // Multi-Checkpoint Duplicate Scan Detection
    const existingCheckpoint = (student.checkpoints || []).find(cp => cp.checkpoint === checkpoint);

    if (existingCheckpoint) {
      const scanDate = new Date(existingCheckpoint.timestamp);
      const timeStr = scanDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      return res.status(200).json({
        status: 'ALREADY_USED',
        message: `DUPLICATE — ALREADY CHECKED IN at ${checkpoint}`,
        checkedInAt: timeStr,
        checkpoint,
        student: {
          studentName: student.studentName,
          rollNumber: student.rollNumber,
          department: student.department,
          category: student.category
        }
      });
    }

    const newCheckpointLog = {
      checkpoint,
      timestamp: new Date().toISOString(),
      verifiedBy: req.user ? req.user.email : 'gate-scanner'
    };

    const updatePayload = {
      $push: { checkpoints: newCheckpointLog }
    };

    if (checkpoint === 'MAIN_GATE') {
      updatePayload.isCheckedIn = true;
      updatePayload.checkedInAt = new Date().toISOString();
    }

    const updated = await DB.updateById(student._id, updatePayload);

    return res.status(200).json({
      status: 'VERIFIED',
      message: `VERIFIED — ALLOW ENTRY (${checkpoint})`,
      checkpoint,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      student: {
        studentName: updated.studentName,
        rollNumber: updated.rollNumber,
        department: updated.department,
        yearOfStudy: updated.yearOfStudy,
        category: updated.category,
        squadCode: updated.squadCode
      }
    });
  } catch (err) {
    console.error('Check-in error:', err);
    return res.status(500).json({
      status: 'ERROR',
      message: 'Internal server error verifying pass: ' + err.message
    });
  }
};

// 3. Real-Time Event Stats & Analytics Dashboard API
exports.getEventStats = async (req, res) => {
  try {
    const eventId = req.params.eventId || process.env.EVENT_ID || 'TECHFEST-2026';
    const allRegistrations = await DB.find({ eventId });

    const confirmedList = allRegistrations.filter(r => r.status === 'CONFIRMED');
    const waitlistedList = allRegistrations.filter(r => r.status === 'WAITLISTED');
    const checkedInList = confirmedList.filter(r => r.isCheckedIn);

    const departmentBreakdown = {};
    confirmedList.forEach(r => {
      const dept = r.department || 'Other';
      departmentBreakdown[dept] = (departmentBreakdown[dept] || 0) + 1;
    });

    const checkpointCounts = {
      MAIN_GATE: 0,
      LUNCH_DAY1: 0,
      SWAG_BAG: 0,
      WORKSHOP_A: 0
    };

    confirmedList.forEach(r => {
      (r.checkpoints || []).forEach(cp => {
        if (checkpointCounts[cp.checkpoint] !== undefined) {
          checkpointCounts[cp.checkpoint]++;
        }
      });
    });

    const isStaff = req.user && ['ADMIN', 'VOLUNTEER'].includes(req.user.role);
    const recentActivities = [];
    if (isStaff) {
      confirmedList.forEach(r => {
        (r.checkpoints || []).forEach(cp => {
          recentActivities.push({
            studentName: r.studentName,
            rollNumber: r.rollNumber,
            department: r.department,
            checkpoint: cp.checkpoint,
            timestamp: cp.timestamp
          });
        });
      });
      recentActivities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    }

    res.json({
      success: true,
      event: {
        eventId,
        title: process.env.EVENT_TITLE || 'Ventryx TechFest 2026 & AI Symposium',
        venue: process.env.EVENT_VENUE || 'Main Auditorium — Hall 2, East Campus',
        date: process.env.EVENT_DATE || 'November 24, 2026',
        reportingTime: process.env.REPORTING_TIME || '09:00 AM IST',
        maxCapacity: MAX_SEAT_CAPACITY
      },
      stats: {
        maxCapacity: MAX_SEAT_CAPACITY,
        registeredCount: confirmedList.length,
        remainingSeats: Math.max(0, MAX_SEAT_CAPACITY - confirmedList.length),
        fillPercentage: Math.min(100, Math.round((confirmedList.length / MAX_SEAT_CAPACITY) * 100)),
        waitlistCount: waitlistedList.length,
        checkedInCount: checkedInList.length,
        attendanceRate: confirmedList.length > 0 ? Math.round((checkedInList.length / confirmedList.length) * 100) : 0,
        departmentBreakdown,
        checkpointCounts,
        recentActivities: recentActivities.slice(0, 10)
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// 4. Get Logged-in Student's Own Pass
exports.getMyPass = async (req, res) => {
  try {
    const cleanEmail = req.user.email.toLowerCase();
    const conditions = [{ collegeEmail: cleanEmail }];
    if (req.user.rollNumber) {
      conditions.push({ rollNumber: req.user.rollNumber.toUpperCase() });
    }

    const ticket = await DB.findOne({ $or: conditions });
    if (!ticket) {
      return res.json({ success: true, ticket: null });
    }
    return res.json({
      success: true,
      ticket: { ...ticket, qrCode: ticket.qrImageDataUrl }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// 5. Ticket Lookup (Protected: Staff can query any; Student can query own)
exports.lookupTicket = async (req, res) => {
  try {
    const { query } = req.query;
    if (!query) {
      return res.status(400).json({ success: false, message: 'Please provide roll number, fallback code, or email.' });
    }

    const clean = query.trim();
    const ticket = await DB.findOne({
      $or: [
        { rollNumber: clean.toUpperCase() },
        { collegeEmail: clean.toLowerCase() },
        { fallbackCode: clean.toUpperCase() }
      ]
    });

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'No registration pass found for this identifier.' });
    }

    const isStaff = ['ADMIN', 'VOLUNTEER'].includes(req.user.role);
    const isOwner = ticket.collegeEmail === req.user.email || (req.user.rollNumber && ticket.rollNumber === req.user.rollNumber);
    if (!isStaff && !isOwner) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Students can only retrieve their own digital pass.'
      });
    }

    res.json({ success: true, ticket });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// 6. List All Attendees (ADMIN only)
exports.listAttendees = async (req, res) => {
  try {
    const { search, status, department } = req.query;
    let list = await DB.find({});

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(r =>
        r.studentName.toLowerCase().includes(q) ||
        r.rollNumber.toLowerCase().includes(q) ||
        r.collegeEmail.toLowerCase().includes(q) ||
        (r.fallbackCode && r.fallbackCode.toLowerCase().includes(q))
      );
    }

    if (status && status !== 'ALL') {
      list = list.filter(r => r.status === status);
    }

    if (department && department !== 'ALL') {
      list = list.filter(r => r.department === department);
    }

    res.json({ success: true, count: list.length, attendees: list });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// 7. Automated Waitlist Seat Promotion on Cancellation (ADMIN or Owner Student)
exports.cancelRegistration = async (req, res) => {
  try {
    const { rollNumber, eventId = process.env.EVENT_ID || 'TECHFEST-2026' } = req.body;
    if (!rollNumber) {
      return res.status(400).json({ success: false, message: 'Roll number is required.' });
    }
    const cleanRoll = rollNumber.toUpperCase().trim();

    const student = await DB.findOne({ eventId, rollNumber: cleanRoll });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student pass not found.' });
    }

    const isAdmin = req.user.role === 'ADMIN';
    const isOwner = student.collegeEmail === req.user.email || (req.user.rollNumber && student.rollNumber === req.user.rollNumber);
    if (!isAdmin && !isOwner) {
      return res.status(403).json({
        success: false,
        message: 'You are only authorized to cancel your own RSVP.'
      });
    }

    await DB.updateById(student._id, { status: 'CANCELLED' });

    const waitlisted = await DB.find({ eventId, status: 'WAITLISTED' });
    let promoted = null;
    if (waitlisted.length > 0) {
      const firstWaitlisted = waitlisted[0];
      promoted = await DB.updateById(firstWaitlisted._id, { status: 'CONFIRMED' });
    }

    res.json({
      success: true,
      message: `Registration for ${cleanRoll} cancelled.`,
      promotedStudent: promoted ? promoted.studentName : null
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// 8. Reset Demo Data (ADMIN only)
exports.resetDemo = async (req, res) => {
  try {
    await DB.resetData(PASS_JWT_SECRET);
    res.json({ success: true, message: 'Demo data reseeded successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
