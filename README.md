# 🎵 Sonic Tunes (EriTunes)

A full-featured music streaming platform with social features, built with vanilla JS (frontend) and Node.js + MongoDB (backend).

---

## Folder Structure

```
sonic-tunes/
├── client/                 # Frontend (vanilla HTML/CSS/JS)
│   ├── index.html          # Entry point → redirects to dashboard
│   ├── dashboard.html      # Main app shell (all pages/sections)
│   │
│   ├── css/
│   │   └── style.css       # All styles (design tokens, layout, components)
│   │
│   └── js/
│       ├── auth.js         # Data init, auth flow, login/signup, launch
│       ├── app.js          # Navigation, feed, search, playlists, charts, profile, people
│       ├── player.js       # Audio playback, media session, progress bar, queue
│       └── upload.js       # Track upload, artist picker, DMs, admin panels
│
├── server/                 # Backend (Node.js / Express)
│   ├── server.js           # Express app entry point
│   ├── routes/
│   │   ├── auth.js         # /api/auth — login, register, profile, admin user mgmt
│   │   └── songs.js        # /api/songs — CRUD, stream count, likes, comments, charts
│   │
│   ├── models/
│   │   ├── User.js         # Mongoose User schema
│   │   └── Song.js         # Mongoose Song schema (with embedded comments/likes)
│   │
│   └── config/
│       └── db.js           # MongoDB connection
│
├── package.json
├── .env                    # Environment variables (never commit this)
└── README.md
```

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
Edit `.env`:
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/sonic-tunes
JWT_SECRET=your_super_secret_key
ADMIN_USERNAME=Ericfx
ADMIN_PASSWORD=your_admin_password
```

### 3. Run the server
```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

### 4. Open the app
Open `client/dashboard.html` directly in your browser, **or** serve it via the Express server (it serves `client/` as static files in production mode).

---

## Features

| Feature | Details |
|---|---|
| 🔐 Auth | Login, 3-step signup with invite codes, admin approval |
| 🎵 Player | Audio playback, shuffle/repeat, progress seek, volume, Media Session API |
| 📋 Playlists | Create, edit, delete playlists; Liked Songs virtual playlist |
| 🔍 Search | Search songs, artists, playlists; browse by genre |
| 🏆 Charts | Top 10 ranked by streams + likes + comments |
| 👤 Profiles | Public profiles, follow/unfollow, artist badges, verified badges |
| 💬 DMs | Direct messaging with message requests |
| 📊 Dashboard | Artist stats (streams, likes, followers per track) |
| 🛡 Admin | Upload tracks, manage users, approve accounts, invite codes, reports |

---

## API Endpoints

### Auth  `/api/auth`
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/login` | — | Login, returns JWT |
| POST | `/register` | — | Create account |
| GET | `/me` | ✅ | Get current user |
| PUT | `/profile` | ✅ | Update profile |
| DELETE | `/account` | ✅ | Delete own account |
| GET | `/users` | 🔒 Admin | List all users |
| PUT | `/users/:username/approve` | 🔒 Admin | Approve account |
| PUT | `/users/:username/role` | 🔒 Admin | Set verified/artist |
| DELETE | `/users/:username` | 🔒 Admin | Delete user |

### Songs  `/api/songs`
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | ✅ | All songs |
| GET | `/:id` | ✅ | Single song |
| POST | `/` | 🔒 Admin | Upload track (URL or file) |
| DELETE | `/:id` | 🔒 Admin | Delete track |
| POST | `/:id/stream` | ✅ | Increment stream count |
| POST | `/:id/like` | ✅ | Toggle like |
| POST | `/:id/comment` | ✅ | Add comment |
| GET | `/charts/top` | ✅ | Top 10 chart |

---

## Tech Stack

**Frontend:** Vanilla HTML5 · CSS3 (custom properties) · ES6+ JavaScript · Web Audio API · Media Session API

**Backend:** Node.js · Express · Mongoose · MongoDB · JWT · bcryptjs · multer
