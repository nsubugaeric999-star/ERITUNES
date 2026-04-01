require('dotenv').config();
const express    = require('express');
const cors       = require('cors');
const path       = require('path');
const connectDB  = require('./config/db');

const app = express();

// ── Connect Database ──────────────────────────────────────────────────────────
connectDB();

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({
  origin: "https://eritunes-w62t.onrender.com"
}));
app.use(express.json({ limit: '50mb' }));        // large payloads for base64 audio/images
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// ── API Routes ────────────────────────────────────────────────────────────────
app.use('/api/auth',  require('./routes/auth'));
app.use('/api/songs', require('./routes/songs'));

// ── Serve Frontend (production) ───────────────────────────────────────────────
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client')));
  app.get('*', (req, res) =>
    res.sendFile(path.resolve(__dirname, '../client', 'index.html'))
  );
} else {
  app.get('/', (req, res) => res.send('🎵 Sonic Tunes API is running in development mode.'));
}

// ── Error Handler ─────────────────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Internal server error', error: err.message });
});

// ── Start ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
