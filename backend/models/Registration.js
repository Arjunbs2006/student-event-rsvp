const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema({
  eventId: { type: String, required: true, trim: true },
  studentName: { type: String, required: true, trim: true },
  rollNumber: { type: String, required: true, uppercase: true, trim: true },
  collegeEmail: { type: String, required: true, lowercase: true, trim: true },
  department: { type: String, required: true, trim: true },
  yearOfStudy: { type: String, default: '3rd Year', trim: true },
  category: { type: String, default: 'General Student', trim: true },
  squadCode: { type: String, default: null, trim: true },
  passToken: { type: String, required: true, unique: true },
  fallbackCode: { type: String, required: true },
  qrImageDataUrl: { type: String },
  isCheckedIn: { type: Boolean, default: false },
  checkedInAt: { type: Date, default: null },
  checkpoints: {
    type: [{
      checkpoint: { type: String, required: true },
      timestamp: { type: Date, default: Date.now }
    }],
    default: []
  },
  status: {
    type: String,
    enum: ['CONFIRMED', 'WAITLISTED', 'CANCELLED'],
    default: 'CONFIRMED'
  }
}, { timestamps: true });

// Compound unique index prevents duplicate registration per event
registrationSchema.index({ eventId: 1, rollNumber: 1 }, { unique: true });

module.exports = mongoose.model('Registration', registrationSchema);
