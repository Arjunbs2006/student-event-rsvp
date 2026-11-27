const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const QRCode = require('qrcode');
const RegistrationModel = require('./Registration');
const UserModel = require('./User');
const { hashPassword, PASS_JWT_SECRET } = require('../utils/authUtils');

const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function isMongooseConnected() {
  return mongoose.connection.readyState === 1;
}

/**
 * Evaluates a subset of MongoDB query operators ($or, $regex) against a plain JS object
 * so local JSON persistence behaves identically to Mongoose queries.
 */
function matchesQuery(doc, query = {}) {
  for (const [key, val] of Object.entries(query)) {
    if (key === '$or' && Array.isArray(val)) {
      const anyMatched = val.some(subQuery => matchesQuery(doc, subQuery));
      if (!anyMatched) return false;
      continue;
    }
    if (typeof val === 'object' && val !== null && !Array.isArray(val)) {
      if (val.$regex !== undefined) {
        const re = new RegExp(val.$regex, val.$options || '');
        if (!re.test(String(doc[key] ?? ''))) return false;
        continue;
      }
    }
    if (doc[key] !== val) return false;
  }
  return true;
}

/**
 * Shared adapter factory supporting both Mongoose (when connected) and persistent JSON files.
 */
function createCollectionAdapter({ mongooseModel, fileName, idPrefix, beforeInsert }) {
  const filePath = path.join(DATA_DIR, fileName);
  let cache = [];

  function load() {
    try {
      if (fs.existsSync(filePath)) {
        cache = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      } else {
        cache = [];
        save();
      }
    } catch (err) {
      console.error(`Failed to load ${fileName}:`, err.message);
      cache = [];
    }
  }

  function save() {
    try {
      fs.writeFileSync(filePath, JSON.stringify(cache, null, 2), 'utf-8');
    } catch (err) {
      console.error(`Failed to save ${fileName}:`, err.message);
    }
  }

  load();

  return {
    async findOne(query = {}) {
      if (isMongooseConnected()) {
        return await mongooseModel.findOne(query).lean();
      }
      load();
      return cache.find(doc => matchesQuery(doc, query)) || null;
    },

    async find(query = {}) {
      if (isMongooseConnected()) {
        return await mongooseModel.find(query).sort({ createdAt: -1 }).lean();
      }
      load();
      return cache
        .filter(doc => matchesQuery(doc, query))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    },

    async countDocuments(query = {}) {
      if (isMongooseConnected()) {
        return await mongooseModel.countDocuments(query);
      }
      load();
      return cache.filter(doc => matchesQuery(doc, query)).length;
    },

    async create(data) {
      if (isMongooseConnected()) {
        const doc = await mongooseModel.create(data);
        return doc.toObject();
      }
      load();
      const record = beforeInsert ? beforeInsert(data, cache) : { ...data };
      const newRecord = {
        _id: `${idPrefix}_${Math.random().toString(36).substring(2, 10)}`,
        ...record,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      cache.push(newRecord);
      save();
      return newRecord;
    },

    async updateById(id, update) {
      if (isMongooseConnected()) {
        return await mongooseModel.findByIdAndUpdate(id, update, { new: true }).lean();
      }
      load();
      const index = cache.findIndex(d => d._id === id);
      if (index === -1) return null;

      const updated = { ...cache[index], ...update, updatedAt: new Date().toISOString() };
      if (update.$push) {
        for (const [field, item] of Object.entries(update.$push)) {
          updated[field] = [...(updated[field] || []), item];
        }
        delete updated.$push;
      }
      cache[index] = updated;
      save();
      return updated;
    },

    async clearLocal() {
      cache = [];
      if (fs.existsSync(filePath)) {
        try { fs.unlinkSync(filePath); } catch (e) {}
      }
    }
  };
}

const RegistrationDB = createCollectionAdapter({
  mongooseModel: RegistrationModel,
  fileName: 'registrations.json',
  idPrefix: 'reg',
  beforeInsert(data, existingList) {
    const cleanRoll = data.rollNumber.toUpperCase().trim();
    const dup = existingList.find(
      d => d.eventId === data.eventId && d.rollNumber.toUpperCase() === cleanRoll
    );
    if (dup) {
      const err = new Error(`E11000 duplicate key error: Duplicate registration for ${cleanRoll} in ${data.eventId}`);
      err.code = 11000;
      throw err;
    }
    return {
      eventId: data.eventId,
      studentName: data.studentName.trim(),
      rollNumber: cleanRoll,
      collegeEmail: data.collegeEmail.toLowerCase().trim(),
      department: data.department.trim(),
      yearOfStudy: data.yearOfStudy || '3rd Year',
      category: data.category || 'General Student',
      squadCode: data.squadCode || null,
      passToken: data.passToken,
      fallbackCode: data.fallbackCode,
      qrImageDataUrl: data.qrImageDataUrl,
      isCheckedIn: data.isCheckedIn || false,
      checkedInAt: data.checkedInAt || null,
      checkpoints: data.checkpoints || [],
      status: data.status || 'CONFIRMED'
    };
  }
});

const UserDB = createCollectionAdapter({
  mongooseModel: UserModel,
  fileName: 'users.json',
  idPrefix: 'usr',
  beforeInsert(data, existingList) {
    const cleanEmail = data.email.toLowerCase().trim();
    const dup = existingList.find(u => u.email.toLowerCase() === cleanEmail);
    if (dup) {
      const err = new Error(`E11000 duplicate key error: User with email ${cleanEmail} already exists.`);
      err.code = 11000;
      throw err;
    }
    return {
      name: data.name.trim(),
      email: cleanEmail,
      passwordHash: data.passwordHash || null,
      role: data.role || 'STUDENT',
      rollNumber: data.rollNumber ? data.rollNumber.toUpperCase().trim() : null,
      department: data.department || 'CSE',
      yearOfStudy: data.yearOfStudy || '3rd Year',
      isEmailVerified: Boolean(data.isEmailVerified)
    };
  }
});

async function seedDefaultRegistrations(jwtSecret = PASS_JWT_SECRET) {
  const existingCount = await RegistrationDB.countDocuments({});
  if (existingCount > 0) return;

  const defaultStudents = [
    {
      studentName: 'Aarav Sharma',
      rollNumber: '22CS104',
      collegeEmail: 'aarav.sharma@college.edu',
      department: 'CSE',
      yearOfStudy: '3rd Year',
      category: 'General Student',
      isCheckedIn: true,
      checkedInAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      checkpoints: [
        { checkpoint: 'MAIN_GATE', timestamp: new Date(Date.now() - 3600000 * 2).toISOString() },
        { checkpoint: 'LUNCH_DAY1', timestamp: new Date(Date.now() - 3600000).toISOString() }
      ]
    },
    {
      studentName: 'Diya Patel',
      rollNumber: '22IT045',
      collegeEmail: 'diya.patel@college.edu',
      department: 'IT',
      yearOfStudy: '3rd Year',
      category: 'Speaker',
      isCheckedIn: true,
      checkedInAt: new Date(Date.now() - 1800000).toISOString(),
      checkpoints: [
        { checkpoint: 'MAIN_GATE', timestamp: new Date(Date.now() - 1800000).toISOString() }
      ]
    },
    {
      studentName: 'Rohan Verma',
      rollNumber: '23EC088',
      collegeEmail: 'rohan.verma@college.edu',
      department: 'ECE',
      yearOfStudy: '2nd Year',
      category: 'General Student',
      isCheckedIn: false,
      checkedInAt: null,
      checkpoints: []
    },
    {
      studentName: 'Ananya Iyer',
      rollNumber: '21AI012',
      collegeEmail: 'ananya.iyer@college.edu',
      department: 'AIDS',
      yearOfStudy: '4th Year',
      category: 'Organizer',
      isCheckedIn: true,
      checkedInAt: new Date(Date.now() - 7200000).toISOString(),
      checkpoints: [
        { checkpoint: 'MAIN_GATE', timestamp: new Date(Date.now() - 7200000).toISOString() },
        { checkpoint: 'SWAG_BAG', timestamp: new Date(Date.now() - 5400000).toISOString() }
      ]
    },
    {
      studentName: 'Vikramaditya Rao',
      rollNumber: '22ME031',
      collegeEmail: 'vikram.rao@college.edu',
      department: 'MECH',
      yearOfStudy: '3rd Year',
      category: 'General Student',
      isCheckedIn: false,
      checkedInAt: null,
      checkpoints: []
    },
    {
      studentName: 'Sneha Reddy',
      rollNumber: '24CS009',
      collegeEmail: 'sneha.reddy@college.edu',
      department: 'CSE',
      yearOfStudy: '1st Year',
      category: 'General Student',
      isCheckedIn: false,
      checkedInAt: null,
      checkpoints: []
    }
  ];

  const eventId = process.env.EVENT_ID || 'TECHFEST-2026';

  for (const s of defaultStudents) {
    const fallbackCode = `VX26-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const passToken = jwt.sign(
      {
        type: 'EVENT_PASS',
        eventId,
        rollNumber: s.rollNumber,
        collegeEmail: s.collegeEmail,
        fallbackCode
      },
      jwtSecret,
      { expiresIn: '7d' }
    );
    const qrImageDataUrl = await QRCode.toDataURL(passToken, {
      errorCorrectionLevel: 'M',
      margin: 4,
      width: 320,
      color: { dark: '#0f172a', light: '#ffffff' }
    });

    await RegistrationDB.create({
      eventId,
      studentName: s.studentName,
      rollNumber: s.rollNumber,
      collegeEmail: s.collegeEmail,
      department: s.department,
      yearOfStudy: s.yearOfStudy,
      category: s.category,
      squadCode: null,
      passToken,
      fallbackCode,
      qrImageDataUrl,
      isCheckedIn: s.isCheckedIn,
      checkedInAt: s.checkedInAt,
      checkpoints: s.checkpoints,
      status: 'CONFIRMED'
    });
  }
}

async function seedDefaultUsers() {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@ventryx.edu').toLowerCase().trim();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@2026';
  const volunteerEmail = (process.env.VOLUNTEER_EMAIL || 'volunteer@ventryx.edu').toLowerCase().trim();
  const volunteerPassword = process.env.VOLUNTEER_PASSWORD || 'Gate@2026';

  const seedAccounts = [
    {
      name: 'Ventryx Chief Organizer',
      email: adminEmail,
      passwordHash: hashPassword(adminPassword),
      role: 'ADMIN',
      rollNumber: 'ADMIN-01',
      department: 'Administration',
      yearOfStudy: 'Faculty / Lead',
      isEmailVerified: true
    },
    {
      name: 'Main Gate Volunteer',
      email: volunteerEmail,
      passwordHash: hashPassword(volunteerPassword),
      role: 'VOLUNTEER',
      rollNumber: 'GATE-01',
      department: 'Operations',
      yearOfStudy: 'Staff',
      isEmailVerified: true
    },
    {
      name: 'Aarav Sharma',
      email: 'aarav.sharma@college.edu',
      passwordHash: hashPassword('Student@2026'),
      role: 'STUDENT',
      rollNumber: '22CS104',
      department: 'CSE',
      yearOfStudy: '3rd Year',
      isEmailVerified: true
    }
  ];

  for (const acc of seedAccounts) {
    const existing = await UserDB.findOne({ email: acc.email });
    if (!existing) {
      await UserDB.create(acc);
    }
  }
}

const DB = {
  isMongooseConnected,
  findOne: (...args) => RegistrationDB.findOne(...args),
  find: (...args) => RegistrationDB.find(...args),
  countDocuments: (...args) => RegistrationDB.countDocuments(...args),
  create: (...args) => RegistrationDB.create(...args),
  updateById: (...args) => RegistrationDB.updateById(...args),

  async init(jwtSecret) {
    await seedDefaultUsers();
    await seedDefaultRegistrations(jwtSecret);
  },

  async resetData(jwtSecret) {
    if (isMongooseConnected()) {
      await RegistrationModel.deleteMany({});
    } else {
      await RegistrationDB.clearLocal();
    }
    await seedDefaultRegistrations(jwtSecret);
  }
};

module.exports = {
  DB,
  RegistrationDB,
  UserDB,
  isMongooseConnected
};
