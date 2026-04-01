  //  PLAYER
  // =================================================

  const audio = el('audio');

  audio.addEventListener('timeupdate', () => {
    if (!audio.duration) return;
    const pct = (audio.currentTime / audio.duration) * 100;
    el('progressFill').style.width = pct + '%';
    el('progCurrent').textContent  = fmtTime(audio.currentTime);
    el('progTotal').textContent    = fmtTime(audio.duration);

    // Keep media session position in sync
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.setPositionState({
          duration:     audio.duration     || 0,
          playbackRate: audio.playbackRate || 1,
          position:     audio.currentTime  || 0
        });
      } catch(e) {}
    }
  });

  audio.addEventListener('ended', () => {
    if (repeatMode) { audio.currentTime = 0; audio.play(); return; }
    playNext();
  });

  function playSong(idx) {
    currentSongIndex = idx;
    const song = songs[idx];
    audio.src = song.url;

    audio.play().catch(err => {
      console.warn('Playback error:', err);
      // Retry once on user gesture if autoplay was blocked
      document.addEventListener('click', () => audio.play().catch(() => {}), { once: true });
    });

    el('pTitle').textContent  = song.title;
    el('pArtist').textContent = formatArtistNames(song) + (song.genre ? ' · ' + song.genre : '');
    el('playPauseBtn').innerHTML = '⏸'; el('playPauseBtn').title = 'Pause';

    // Update player art — real cover or spinning disc
    const artWrap = el('playerArt');
    if (song.art) {
      artWrap.innerHTML = `<img src="${song.art}" style="width:100%;height:100%;object-fit:cover;">`;
      artWrap.classList.remove('disc-wrap');
    } else {
      artWrap.innerHTML = '<div class="disc-art spinning" id="playerDisc"></div>';
      artWrap.classList.add('disc-wrap');
    }

    const sid = song.id || idx.toString();
    getStats(sid).streams++;
    recordListen(sid);
    saveAll();

    // Update Media Session (lock screen & notification controls)
    updateMediaSession(song);

    renderSongsList();
    refreshPlayerLike();

    // Build queue from all songs if no explicit queue
    if (!songQueue.length || !songQueue.includes(idx)) {
      songQueue = songs.map((_, i) => i);
    }
  }

  // Media Session API — enables lock screen controls, notification bar, headphone buttons
  function updateMediaSession(song) {
    if (!('mediaSession' in navigator)) return;

    const artistNames = formatArtistNames(song);

    navigator.mediaSession.metadata = new MediaMetadata({
      title:  song.title     || 'Unknown Title',
      artist: artistNames    || 'Unknown Artist',
      album:  song.genre     || 'EriTunes',
      artwork: [
        { src: 'https://via.placeholder.com/96x96/1db954/000000?text=🎵',  sizes: '96x96',   type: 'image/png' },
        { src: 'https://via.placeholder.com/192x192/1db954/000000?text=🎵', sizes: '192x192', type: 'image/png' },
        { src: 'https://via.placeholder.com/512x512/1db954/000000?text=🎵', sizes: '512x512', type: 'image/png' },
      ]
    });

    navigator.mediaSession.setActionHandler('play',          () => { audio.play();  el('playPauseBtn').textContent = '⏸'; });
    navigator.mediaSession.setActionHandler('pause',         () => { audio.pause(); el('playPauseBtn').textContent = '▶'; });
    navigator.mediaSession.setActionHandler('previoustrack', () => playPrev());
    navigator.mediaSession.setActionHandler('nexttrack',     () => playNext());
    navigator.mediaSession.setActionHandler('seekto',        (d) => { if (d.seekTime) audio.currentTime = d.seekTime; });
    navigator.mediaSession.setActionHandler('stop',          () => { audio.pause(); audio.currentTime = 0; el('playPauseBtn').textContent = '▶'; });
  }

  // Keep audio playing in background (Screen Wake Lock for supported browsers)
  let wakeLock = null;
  async function requestWakeLock() {
    if (!('wakeLock' in navigator)) return;
    try {
      wakeLock = await navigator.wakeLock.request('screen');
    } catch (e) {
      // Silently ignore — not critical
    }
  }
  async function releaseWakeLock() {
    if (wakeLock) { try { await wakeLock.release(); } catch(e) {} wakeLock = null; }
  }

  // Re-acquire wake lock when page becomes visible again
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'visible' && !audio.paused) {
      await requestWakeLock();
      // Update media session position state
      if ('mediaSession' in navigator && audio.duration) {
        navigator.mediaSession.setPositionState({
          duration:     audio.duration,
          playbackRate: audio.playbackRate,
          position:     audio.currentTime
        });
      }
    }
  });

  audio.addEventListener('play',  () => {
    requestWakeLock();
    el('playPauseBtn').innerHTML = '⏸';
    el('playPauseBtn').title     = 'Pause';
  });
  audio.addEventListener('pause', () => {
    releaseWakeLock();
    el('playPauseBtn').innerHTML = '▶';
    el('playPauseBtn').title     = 'Play';
    const disc = el('playerDisc');
    if (disc) disc.classList.remove('spinning');
  });
  audio.addEventListener('play', () => {
    const disc = el('playerDisc');
    if (disc) disc.classList.add('spinning');
  });

  function togglePlay() {
    if (audio.paused) {
      audio.play().catch(() => {});
      el('playPauseBtn').innerHTML = '⏸';
      el('playPauseBtn').title = 'Pause';
    } else {
      audio.pause();
      el('playPauseBtn').innerHTML = '▶';
      el('playPauseBtn').title = 'Play';
    }
  }

  function playNext() {
    if (!songQueue.length) return;
    let next;
    if (shuffleMode) {
      next = songQueue[Math.floor(Math.random() * songQueue.length)];
    } else {
      const pos = songQueue.indexOf(currentSongIndex);
      next = songQueue[(pos + 1) % songQueue.length];
    }
    playSong(next);
  }

  function playPrev() {
    if (!songQueue.length) return;
    const pos  = songQueue.indexOf(currentSongIndex);
    const prev = songQueue[(pos - 1 + songQueue.length) % songQueue.length];
    playSong(prev);
  }

  function toggleShuffle() {
    shuffleMode = !shuffleMode;
    el('shuffleBtn').classList.toggle('active', shuffleMode);
  }

  function toggleRepeat() {
    repeatMode = !repeatMode;
    el('repeatBtn').classList.toggle('active', repeatMode);
  }

  function seekTo(e) {
    if (!audio.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct  = (e.clientX - rect.left) / rect.width;
    audio.currentTime = pct * audio.duration;
  }

  function setVolume(v) { audio.volume = parseFloat(v); }

  function refreshPlayerLike() {
    if (currentSongIndex < 0) return;
    const sid   = songs[currentSongIndex].id || currentSongIndex.toString();
    const liked = getStats(sid).likes.includes(currentUser?.username);
    const btn   = el('pLikeBtn');
    btn.textContent = liked ? '♥' : '♡';
    btn.classList.toggle('liked', liked);
  }

  function likeCurrentSong() {
    if (currentSongIndex < 0 || !currentUser) return;
    const sid  = songs[currentSongIndex].id || currentSongIndex.toString();
    const stat = getStats(sid);
    const i    = stat.likes.indexOf(currentUser.username);
    if (i > -1) stat.likes.splice(i, 1); else stat.likes.push(currentUser.username);
    saveAll(); refreshPlayerLike(); renderSongsList();
    const det = el('songDetail');
    if (det && !det.classList.contains('hidden')) openSongDetail(currentSongIndex);
  }

  // =================================================
  //  SONG DETAIL
  // =================================================

  function openSongDetail(idx) {
    const song  = songs[idx];
    const sid   = song.id || idx.toString();
    const stat  = getStats(sid);
    const liked = stat.likes.includes(currentUser?.username);

    el('songDetailContent').innerHTML = `
      <div style="max-width:620px;">
        <div class="gp" style="margin-bottom:16px;">
          <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:18px;">
            <div style="width:64px;height:64px;min-width:64px;background:var(--bg4);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:28px;">🎵</div>
            <div style="flex:1;min-width:0;">
              <div style="font-family:'Syne',sans-serif;font-size:22px;font-weight:800;">${safeHtml(song.title)}</div>
              <div style="display:flex;align-items:center;gap:5px;margin-top:4px;">
                <span style="color:var(--text2);font-size:14px;">${safeHtml(formatArtistNames(song))}</span>
              </div>
              ${song.genre ? `<span style="font-size:12px;color:var(--text3);">${safeHtml(song.genre)}</span>` : ''}
            </div>
          </div>
          <div class="stats-grid">
            <div class="stat-box"><div class="stat-num">${formatNum(stat.streams)}</div><div class="stat-lbl">STREAMS</div></div>
            <div class="stat-box"><div class="stat-num">${formatNum(stat.likes.length)}</div><div class="stat-lbl">LIKES</div></div>
            <div class="stat-box"><div class="stat-num">${stat.comments.length}</div><div class="stat-lbl">COMMENTS</div></div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn-play" onclick="playSong(${idx})" style="width:46px;height:46px;font-size:16px;">▶</button>
            <button class="btn ${liked ? 'btn-danger' : 'btn-ghost'} btn-sm follow-btn" onclick="toggleSongLike(${idx})">${liked ? '❤️ Liked' : '🤍 Like'}</button>
            <button class="btn btn-ghost btn-sm follow-btn" onclick="openAddToPlaylist(${idx})">＋ Add to Playlist</button>
          </div>
        </div>
        <div class="gp">
          <h3 style="margin-bottom:14px;">💬 Comments (${stat.comments.length})</h3>
          <div id="cmtList" style="margin-bottom:14px;">
            ${stat.comments.length
              ? stat.comments.map(c => `
                  <div class="cmt">
                    <div class="cmt-author">@${safeHtml(c.author)}${badge(c.author)}</div>
                    <div class="cmt-text">${safeHtml(c.text)}</div>
                    <div class="cmt-time">${c.time}</div>
                  </div>`).join('')
              : '<p style="color:var(--text3);font-size:13px;">No comments yet — be first!</p>'}
          </div>
          <div style="display:flex;gap:9px;">
            <input id="cmtInput" class="inp" placeholder="Add a comment..." style="flex:1;margin:0;padding:11px 13px;font-size:14px;" onkeydown="if(event.key==='Enter')postComment(${idx})">
            <button class="btn btn-primary btn-sm follow-btn" onclick="postComment(${idx})" style="padding:11px 18px;">Post</button>
          </div>
        </div>
      </div>`;

    const cur = [...document.querySelectorAll('main section')].find(s => !s.classList.contains('hidden'));
    if (cur && cur.id !== 'songDetail') pageHistory.push(cur.id);
    document.querySelectorAll('main section').forEach(s => s.classList.add('hidden'));
    el('songDetail').classList.remove('hidden');

  }

  function toggleSongLike(idx) {
    const sid  = songs[idx].id || idx.toString();
    const stat = getStats(sid);
    const i    = stat.likes.indexOf(currentUser.username);
    if (i > -1) stat.likes.splice(i, 1); else stat.likes.push(currentUser.username);
    saveAll(); openSongDetail(idx); renderSongsList(); refreshPlayerLike();
  }

  function likeSong(i) { toggleSongLike(i); }

  function postComment(idx) {
    const inp  = el('cmtInput');
    const text = inp.value.trim();
    if (!text) return;
    const sid = songs[idx].id || idx.toString();
    getStats(sid).comments.push({ author: currentUser.username, text, time: new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' }) });
    saveAll(); openSongDetail(idx);
  }

  // =================================================
