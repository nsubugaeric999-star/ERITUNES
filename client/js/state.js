// =================================================
  //  DATA
  // =================================================

  let users       = JSON.parse(localStorage.getItem('st_users'))     || [];
  let songs       = JSON.parse(localStorage.getItem('st_songs'))     || [];
  let artReqs     = JSON.parse(localStorage.getItem('st_artReqs'))   || [];
  let messages    = JSON.parse(localStorage.getItem('st_msgs'))      || {};
  let songStats   = JSON.parse(localStorage.getItem('st_stats'))     || {};
  let onlineMap   = JSON.parse(localStorage.getItem('st_online'))    || {};
  let playlists   = JSON.parse(localStorage.getItem('st_playlists')) || {};
  // playlists shape: { id: { id, name, desc, owner, songIds:[], createdAt } }
  let follows     = JSON.parse(localStorage.getItem('st_follows'))   || {};
  // follows shape: { follower: [followee, ...] }
  let history_    = JSON.parse(localStorage.getItem('st_history'))   || {};
  // history_: { username: [songId, ...] } (max 20, most recent first)

  // inviteCodes: { code: { code, createdBy, note, usedBy: null|username, usedAt: null|date, active: true } }
  let inviteCodes = JSON.parse(localStorage.getItem('st_invites'))   || {};

  // Visitor log, reports, and message requests (missing from original declarations)
  let visitors    = JSON.parse(localStorage.getItem('st_visitors'))  || [];
  let reports     = JSON.parse(localStorage.getItem('st_reports'))   || [];
  let msgReqs     = JSON.parse(localStorage.getItem('st_msgReqs'))   || {};

  let currentUser      = null;
  let uploadMode       = 'url';
  let dmPartner        = null;
  let pendingAvatar    = null;
  let signupData       = {};
  let verifyCode       = '';
  let pageHistory      = [];
  let currentSongIndex = -1;
  let songQueue        = [];    // ordered list of indices for playback
  let shuffleMode      = false;
  let repeatMode       = false;
  let songBeingAdded   = null;  // index of song for add-to-playlist
  let selectedArtists  = [];   // array of usernames chosen in the multi-artist picker

  const GENRES = ['Afrobeat','Hip-Hop','Pop','R&B','Jazz','Gospel','Dancehall','Amapiano','Drill','Electronic','Rock','Classical'];
  const GENRE_COLORS = ['#1a3a1a','#1a1a3a','#2a1a1a','#2a1a2a','#1a2a2a','#2a2a1a','#1a1a2a','#2a1a1a','#1a2a1a','#1a1a3a','#2a1a2a','#1a2a2a'];

  function saveAll() {
    localStorage.setItem('st_users',     JSON.stringify(users));
    localStorage.setItem('st_songs',     JSON.stringify(songs));
    localStorage.setItem('st_artReqs',   JSON.stringify(artReqs));
    localStorage.setItem('st_msgs',      JSON.stringify(messages));
    localStorage.setItem('st_stats',     JSON.stringify(songStats));
    localStorage.setItem('st_online',    JSON.stringify(onlineMap));
    localStorage.setItem('st_playlists', JSON.stringify(playlists));
    localStorage.setItem('st_follows',   JSON.stringify(follows));
    localStorage.setItem('st_history',   JSON.stringify(history_));
    localStorage.setItem('st_invites',   JSON.stringify(inviteCodes));
    localStorage.setItem('st_visitors',  JSON.stringify(visitors));
    localStorage.setItem('st_reports',   JSON.stringify(reports));
    localStorage.setItem('st_msgReqs',   JSON.stringify(msgReqs));
  }

  function findUser(u)  { return users.find(x => x.username === u) || null; }
  function el(id)       { return document.getElementById(id); }
  function safeHtml(t)  { const d = document.createElement('div'); d.appendChild(document.createTextNode(t || '')); return d.innerHTML; }

  function getStats(sid) {
    if (!songStats[sid]) songStats[sid] = { streams: 0, likes: [], comments: [] };
    return songStats[sid];
  }

  // Returns an array of artist usernames — handles both old {artist: string} and new {artists: []}
  function getSongArtists(song) {
    if (song.artists && Array.isArray(song.artists) && song.artists.length) return song.artists;
    if (song.artist) return [song.artist];
    return [];
  }

  // Returns a formatted string like "Artist A feat. Artist B"
  function formatArtistNames(song) {
    const artists = getSongArtists(song);
    if (artists.length === 0) return 'Unknown Artist';
    if (artists.length === 1) return artists[0];
    const [main, ...feats] = artists;
    return `${main} feat. ${feats.join(', ')}`;
  }

  // Returns HTML with clickable artist names + badges
  function artistLinksHtml(song) {
    return getSongArtists(song).map((a, i) => {
      const sep = i === 0 ? '' : i === 1 ? ' <span style="color:var(--text3);">feat.</span> ' : ', ';
      return `${sep}<span onclick="openPublicProfile('${safeHtml(a)}')" style="cursor:pointer;">${safeHtml(a)}</span>${badge(a)}`;
    }).join('');
  }

  function formatNum(n) {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
    if (n >= 1_000)     return (n / 1_000).toFixed(1) + 'K';
    return String(n);
  }

  function fmtTime(secs) {
    if (!secs || isNaN(secs)) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  const fileToBase64 = f => new Promise((res, rej) => {
    const r = new FileReader();
    r.readAsDataURL(f);
    r.onload = () => res(r.result);
    r.onerror = rej;
  });

  // =================================================
  //  LISTENING HISTORY + RECOMMENDATIONS
  // =================================================

  function recordListen(songId) {
    if (!currentUser) return;
    const key = currentUser.username;
    if (!history_[key]) history_[key] = [];
    history_[key] = history_[key].filter(id => id !== songId);
    history_[key].unshift(songId);
    if (history_[key].length > 30) history_[key] = history_[key].slice(0, 30);
    saveAll();
  }

  function getRecommendations(count = 6) {
    if (!currentUser) return songs.slice(0, count);
    const listenHistory = history_[currentUser.username] || [];

    // Build genre preference from history
    const genreScore = {};
    listenHistory.forEach(sid => {
      const song = songs.find(s => (s.id || songs.indexOf(s).toString()) === sid);
      if (song && song.genre) {
        genreScore[song.genre] = (genreScore[song.genre] || 0) + 1;
      }
    });

    // Score each song
    const scored = songs.map((song, idx) => {
      const sid   = song.id || idx.toString();
      const stats = getStats(sid);
      let score   = stats.streams * 0.1 + stats.likes.length * 0.5;

      // Boost songs matching listened genres
      if (song.genre && genreScore[song.genre]) {
        score += genreScore[song.genre] * 2;
      }

      // Boost songs from followed artists
      const following = follows[currentUser.username] || [];
      if (getSongArtists(song).some(a => following.includes(a))) score += 3;

      // Penalise recently heard songs
      if (listenHistory.slice(0, 5).includes(sid)) score -= 5;

      return { song, idx, score };
    });

    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, count)
      .map(x => x.song);
  }

  // =================================================
  //  ONLINE PRESENCE
  // =================================================

  function pingOnline() {
    if (!currentUser) return;
    onlineMap[currentUser.username] = Date.now();
    saveAll();
  }

  function isOnline(username) {
    const t = onlineMap[username];
    return t && (Date.now() - t) < 120_000;
  }

  function onlineDot(username) {
    return isOnline(username)
      ? '<span class="online-dot"  title="Online"></span>'
      : '<span class="offline-dot" title="Offline"></span>';
  }

  setInterval(pingOnline, 30_000);

  // =================================================
  //  VERIFIED BADGE
  // =================================================

  function badge(name) {
    const u = findUser(name);
    if (!((u && u.verified) || name === 'Ericfx')) return '';
    return `<span class="vbadge" title="Verified"><svg viewBox="0 0 24 24" fill="none">
      <path d="M12 2L14.09 8.26L20.5 8.27L15.45 12.14L17.36 18.45L12 14.77L6.64 18.45L8.55 12.14L3.5 8.27L9.91 8.26Z" fill="#20d4f5" stroke="#20d4f5" stroke-width=".5"/>
      <path d="M9 12L11 14L15 10" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    </svg></span>`;
  }

  // Shows the developer badge for Ericfx in addition to verified
  function devBadge(name, userObj) {
    const u = userObj || findUser(name);
    if ((u && u.developerBadge) || name === 'Ericfx') {
      return `<span class="dev-pill" title="Platform Developer">DEV</span>`;
    }
    return '';
  }

  function avHTML(user, size = 44, radius = '50%') {
    const s = `width:${size}px;height:${size}px;min-width:${size}px;border-radius:${radius};overflow:hidden;background:linear-gradient(135deg,var(--green),var(--blue));display:flex;align-items:center;justify-content:center;font-size:${Math.round(size*.38)}px;font-weight:800;color:#000;flex-shrink:0;`;
    if (user && user.avatar) return `<div style="${s}"><img src="${user.avatar}" style="width:100%;height:100%;object-fit:cover;"></div>`;
    return `<div style="${s}">${((user&&(user.displayName||user.username))||'?')[0].toUpperCase()}</div>`;
  }

  // =================================================
