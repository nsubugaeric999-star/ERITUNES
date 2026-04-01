const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  author:    { type: String, required: true },   // username
  text:      { type: String, required: true },
  time:      { type: String, default: () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
}, { _id: false });

const songSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  // Support both single artist (legacy) and multi-artist collaborations
  artists: {
    type: [String],   // array of usernames
    default: [],
  },
  genre: {
    type: String,
    default: '',
  },
  // Audio source — either a remote URL or a base64/binary stored reference
  url: {
    type: String,
    default: '',
  },
  // Cover image — remote URL or base64 data URL
  cover: {
    type: String,
    default: null,
  },
  uploadedBy: {
    type: String,   // admin username who published the track
    default: 'Ericfx',
  },
  // Engagement stats embedded for fast reads
  streams: {
    type: Number,
    default: 0,
  },
  likes: {
    type: [String],   // array of usernames who liked the track
    default: [],
  },
  comments: {
    type: [commentSchema],
    default: [],
  },
  uploadedAt: {
    type: String,
    default: () => new Date().toLocaleDateString('en-GB', { month: 'short', day: 'numeric', year: 'numeric' }),
  },
}, { timestamps: true });

module.exports = mongoose.model('Song', songSchema);
