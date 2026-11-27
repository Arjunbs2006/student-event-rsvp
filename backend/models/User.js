const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, default: null },
  role: {
    type: String,
    enum: ['STUDENT', 'VOLUNTEER', 'ADMIN'],
    default: 'STUDENT'
  },
  rollNumber: { type: String, default: null, uppercase: true, trim: true },
  department: { type: String, default: 'CSE', trim: true },
  yearOfStudy: { type: String, default: '3rd Year', trim: true },
  isEmailVerified: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
