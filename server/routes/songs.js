const express = require('express');
const router  = express.Router();
const multer  = require('multer');
const Song    = require('../models/Song');
const { protect, adminOnly } = require('./auth');

// In-memory multer (files stored as buffer — swap for S3 in production)
const storage = multer.memoryStorage();
const upload  = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } }); // 50 MB

// ─── GET /api/songs ──────────────────────────────────────────────────────────
router.get('/', protect, async (req, res) => {
  const songs = await Song.find({}).sort({ createdAt: -1 });
  res.json(songs);
});

// ─── GET /api/songs/:id ──────────────────────────────────────────────────────
router.get('/:id', protect, async (req, res) => {
  const song = await Song.findById(req.params.id);
  if (!song) return res.status(404).json({ message: 'Song not found' });
  res.json(song);
});

// ─── POST /api/songs (admin only) ────────────────────────────────────────────
// Supports either URL link or file upload
router.post('/', protect, adminOnly, upload.fields([
  { name: 'audio', maxCount: 1 },
  { name: 'cover', maxCount: 1 },
]), async (req, res) => {
  try {
    const { title, artists, genre, url, coverURL } = req.body;
    if (!title) return res.status(400).json({ message: 'Track title is required.' });

    const parsedArtists = artists
      ? (Array.isArray(artists) ? artists : JSON.parse(artists))
      : [];

    const songData = {
      title,
      artists: parsedArtists,
      genre:   genre || '',
      uploadedBy: req.user.username,
    };

    // Audio: prefer uploaded file, fall back to URL
    if (req.files && req.files.audio) {
      const buf = req.files.audio[0].buffer;
      songData.url = `data:audio/mpeg;base64,${buf.toString('base64')}`;
    } else if (url) {
      songData.url = url;
    }

    // Cover: prefer uploaded file, fall back to URL
    if (req.files && req.files.cover) {
      const buf = req.files.cover[0].buffer;
      const mime = req.files.cover[0].mimetype;
      songData.cover = `data:${mime};base64,${buf.toString('base64')}`;
    } else if (coverURL) {
      songData.cover = coverURL;
    }

    const song = await Song.create(songData);
    res.status(201).json(song);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── DELETE /api/songs/:id (admin only) ──────────────────────────────────────
router.delete('/:id', protect, adminOnly, async (req, res) => {
  const song = await Song.findByIdAndDelete(req.params.id);
  if (!song) return res.status(404).json({ message: 'Song not found' });
  res.json({ message: 'Song deleted.' });
});

// ─── POST /api/songs/:id/stream (protected) ──────────────────────────────────
// Increment stream count by 1
router.post('/:id/stream', protect, async (req, res) => {
  const song = await Song.findByIdAndUpdate(
    req.params.id,
    { $inc: { streams: 1 } },
    { new: true }
  );
  if (!song) return res.status(404).json({ message: 'Song not found' });
  res.json({ streams: song.streams });
});

// ─── POST /api/songs/:id/like (protected) ────────────────────────────────────
// Toggle like for the current user
router.post('/:id/like', protect, async (req, res) => {
  const song = await Song.findById(req.params.id);
  if (!song) return res.status(404).json({ message: 'Song not found' });

  const username = req.user.username;
  const idx = song.likes.indexOf(username);
  if (idx > -1) {
    song.likes.splice(idx, 1);  // unlike
  } else {
    song.likes.push(username);  // like
  }
  await song.save();
  res.json({ liked: idx === -1, likeCount: song.likes.length });
});

// ─── POST /api/songs/:id/comment (protected) ─────────────────────────────────
router.post('/:id/comment', protect, async (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ message: 'Comment text is required.' });

  const song = await Song.findById(req.params.id);
  if (!song) return res.status(404).json({ message: 'Song not found' });

  song.comments.push({
    author: req.user.username,
    text:   text.trim(),
    time:   new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  });
  await song.save();
  res.json({ comments: song.comments });
});

// ─── GET /api/songs/charts/top (protected) ───────────────────────────────────
router.get('/charts/top', protect, async (req, res) => {
  const songs = await Song.find({});
  const scored = songs
    .map(s => ({ song: s, score: s.streams + s.likes.length * 3 + s.comments.length * 2 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map(x => x.song);
  res.json(scored);
});

module.exports = router;
