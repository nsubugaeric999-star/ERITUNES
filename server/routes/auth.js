const express = require('express');
const router  = express.Router();
const jwt     = require('jsonwebtoken');
const User    = require('../models/User');

// ─── Middleware: verify JWT ───────────────────────────────────────────────────
const protect = (req, res, next) => {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer '))
    return res.status(401).json({ message: 'Not authorised — no token' });
  try {
    const decoded = jwt.verify(auth.split(' ')[1], process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ message: 'Invalid token' });
  }
};

const adminOnly = (req, res, next) => {
  if (!req.user.admin) return res.status(403).json({ message: 'Admin access required' });
  next();
};

// ─── POST /api/auth/login ─────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ message: 'Username and password required' });

  // Hardcoded admin account (never stored in DB)
  if (username === process.env.ADMIN_USERNAME && password === process.env.ADMIN_PASSWORD) {
    const payload = {
      username:     'Ericfx',
      displayName:  'Xavier Eric',
      admin:        true,
      verified:     true,
      artist:       true,
      developerBadge: true,
      accountApproved: true,
    };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });
    return res.json({ token, user: payload });
  }

  // Regular user
  const user = await User.findOne({ username });
  if (!user) return res.status(401).json({ message: 'Account not found.' });
  if (!user.accountApproved)
    return res.status(403).json({ message: '⏳ Account pending admin approval.' });

  const match = await user.matchPassword(password);
  if (!match) return res.status(401).json({ message: 'Wrong password.' });

  const payload = {
    _id:            user._id,
    username:       user.username,
    displayName:    user.displayName,
    admin:          user.admin,
    verified:       user.verified,
    artist:         user.artist,
    accountApproved: true,
  };
  const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: payload });
});

// ─── POST /api/auth/register ──────────────────────────────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { username, password, displayName, location, bio, website, avatar, inviteCode } = req.body;

    if (!username || !password)
      return res.status(400).json({ message: 'Username and password are required.' });

    if (username === 'Ericfx')
      return res.status(400).json({ message: 'Reserved username.' });

    const exists = await User.findOne({ username });
    if (exists) return res.status(400).json({ message: 'Username taken.' });

    const user = await User.create({
      username,
      pass:        password,
      displayName: displayName || username,
      location:    location   || '',
      bio:         bio        || '',
      website:     website    || '',
      avatar:      avatar     || null,
      inviteCode:  inviteCode || null,
      accountApproved: false,
    });

    res.status(201).json({ message: 'Account created — awaiting admin approval.', userId: user._id });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── GET /api/auth/me (protected) ────────────────────────────────────────────
router.get('/me', protect, async (req, res) => {
  if (req.user.username === 'Ericfx') return res.json(req.user);
  const user = await User.findById(req.user._id).select('-pass');
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json(user);
});

// ─── PUT /api/auth/profile (protected) ───────────────────────────────────────
router.put('/profile', protect, async (req, res) => {
  if (req.user.username === 'Ericfx')
    return res.status(403).json({ message: 'Admin profile is read-only via API.' });

  const { displayName, bio, location, website, avatar, socials } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ message: 'User not found' });

  if (displayName !== undefined) user.displayName = displayName;
  if (bio         !== undefined) user.bio         = bio;
  if (location    !== undefined) user.location    = location;
  if (website     !== undefined) user.website     = website;
  if (avatar      !== undefined) user.avatar      = avatar;
  if (socials     !== undefined) user.socials      = { ...user.socials, ...socials };

  await user.save();
  res.json({ message: 'Profile updated', user });
});

// ─── DELETE /api/auth/account (protected) ────────────────────────────────────
router.delete('/account', protect, async (req, res) => {
  if (req.user.username === 'Ericfx')
    return res.status(403).json({ message: 'Cannot delete admin account.' });
  await User.findByIdAndDelete(req.user._id);
  res.json({ message: 'Account deleted.' });
});

// ─── ADMIN: GET /api/auth/users ───────────────────────────────────────────────
router.get('/users', protect, adminOnly, async (req, res) => {
  const users = await User.find({}).select('-pass');
  res.json(users);
});

// ─── ADMIN: PUT /api/auth/users/:username/approve ────────────────────────────
router.put('/users/:username/approve', protect, adminOnly, async (req, res) => {
  const user = await User.findOneAndUpdate(
    { username: req.params.username },
    { accountApproved: true },
    { new: true }
  ).select('-pass');
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ message: 'Account approved', user });
});

// ─── ADMIN: PUT /api/auth/users/:username/role ────────────────────────────────
router.put('/users/:username/role', protect, adminOnly, async (req, res) => {
  const { verified, artist } = req.body;
  const update = {};
  if (verified !== undefined) update.verified = verified;
  if (artist   !== undefined) update.artist   = artist;
  const user = await User.findOneAndUpdate({ username: req.params.username }, update, { new: true }).select('-pass');
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ message: 'Role updated', user });
});

// ─── ADMIN: DELETE /api/auth/users/:username ─────────────────────────────────
router.delete('/users/:username', protect, adminOnly, async (req, res) => {
  if (req.params.username === 'Ericfx')
    return res.status(403).json({ message: 'Cannot delete admin.' });
  await User.findOneAndDelete({ username: req.params.username });
  res.json({ message: 'User deleted.' });
});

module.exports = router;
module.exports.protect    = protect;
module.exports.adminOnly  = adminOnly;
