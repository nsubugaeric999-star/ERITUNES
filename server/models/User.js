const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  pass: {
    type: String,
    required: true,
  },
  displayName: {
    type: String,
    default: '',
  },
  bio: {
    type: String,
    default: '',
  },
  location: {
    type: String,
    default: '',
  },
  website: {
    type: String,
    default: '',
  },
  avatar: {
    type: String,   // base64 data URL or remote URL
    default: null,
  },
  artist: {
    type: Boolean,
    default: false,
  },
  verified: {
    type: Boolean,
    default: false,
  },
  admin: {
    type: Boolean,
    default: false,
  },
  developerBadge: {
    type: Boolean,
    default: false,
  },
  accountApproved: {
    type: Boolean,
    default: false,
  },
  invitedBy: {
    type: String,
    default: null,
  },
  inviteCode: {
    type: String,
    default: null,
  },
  role: {
    type: String,
    default: '',
  },
  // Social links
  socials: {
    instagram: { type: String, default: '' },
    twitter:   { type: String, default: '' },
    soundcloud: { type: String, default: '' },
  },
  joinDate: {
    type: String,
    default: () => new Date().toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }),
  },
}, { timestamps: true });

// Hash password before saving (only if modified)
userSchema.pre('save', async function (next) {
  if (!this.isModified('pass')) return next();
  const salt = await bcrypt.genSalt(10);
  this.pass = await bcrypt.hash(this.pass, salt);
  next();
});

// Compare plain password with hash
userSchema.methods.matchPassword = async function (plain) {
  return bcrypt.compare(plain, this.pass);
};

module.exports = mongoose.model('User', userSchema);
