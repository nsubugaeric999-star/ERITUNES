  //  PAGE NAVIGATION
  // =================================================

  function pg(pageId, btn) {
    // Log this visit
    if (currentUser) {
      visitors.push({ username: currentUser.username, page: pageId, at: new Date().toLocaleString() });
      if (visitors.length > 500) visitors = visitors.slice(-500); // keep last 500
      saveAll();
    }
    const cur = [...document.querySelectorAll('main section')].find(s => !s.classList.contains('hidden'));
    if (cur && cur.id !== pageId) pageHistory.push(cur.id);
    document.querySelectorAll('main section').forEach(s => s.classList.add('hidden'));
    el(pageId).classList.remove('hidden');
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('on'));
    if (btn) btn.classList.add('on');
    closeNav();
    // Show back bar only on sub-pages
    const SUB_PAGES = ['pubProfile','songDetail','playlistDetail','editProfile','msgRequests','topicDetail','claimTopic'];
    const bar = el('globalBackBar');
    if (bar) bar.style.display = SUB_PAGES.includes(pageId) ? 'block' : 'none';

    if (pageId === 'people')         renderPeople();
    if (pageId === 'dms')            renderDMSidebar();
    if (pageId === 'profile')        renderMyProfile();
    if (pageId === 'adminUsers')     renderUserManager();
    if (pageId === 'adminApprovals') renderPendingApprovals();
    if (pageId === 'adminSongs')     renderSongManager();
    if (pageId === 'adminInvites')   renderInviteManager();
    if (pageId === 'adminArtists')   renderArtistRequests();
    if (pageId === 'charts')         renderCharts();
    if (pageId === 'artistDash')     renderArtistDashboard();
    if (pageId === 'playlists')      renderPlaylistsGrid();
    if (pageId === 'search')         renderGenreGrid();
    if (pageId === 'songDetail_current' && currentSongIndex >= 0) openSongDetail(currentSongIndex);
    if (pageId === 'editProfile')    openEditProfilePage();
    if (pageId === 'adminVisitors')  renderVisitors();
    if (pageId === 'adminReports')   renderReports();
    if (pageId === 'msgRequests')    renderMsgRequests();
  }

  function goBack() {
    if (!pageHistory.length) { pg('feed'); return; }
    const prev = pageHistory.pop();
    document.querySelectorAll('main section').forEach(s => s.classList.add('hidden'));
    el(prev).classList.remove('hidden');
    const SUB_PAGES2 = ['pubProfile','songDetail','playlistDetail','editProfile','msgRequests','topicDetail','claimTopic'];
    const barG = el('globalBackBar'); if (barG) barG.style.display = SUB_PAGES2.includes(prev) ? 'block' : 'none';
    if (prev === 'people')      renderPeople();
    if (prev === 'dms')         renderDMSidebar();
    if (prev === 'profile')     renderMyProfile();
    if (prev === 'charts')      renderCharts();
    if (prev === 'artistDash')  renderArtistDashboard();
    if (prev === 'playlists')   renderPlaylistsGrid();
    if (prev === 'feed')        renderFeed();
  }

  // =================================================
  //  VERIFIED BADGE
  // =================================================

  // Shows the developer badge for Ericfx in addition to verified

  // =================================================
  //  UPLOAD MODE
  // =================================================

  // =================================================
  //  FEED
  // =================================================

  function renderFeed() {
    // Recommendations
    const recs = getRecommendations(6);
    el('recList').innerHTML = recs.map(song => {
      const idx   = songs.indexOf(song);
      const stats = getStats(song.id || idx.toString());
      return `<div class="music-card" onclick="playSong(${idx})">
        <div class="card-art">${song.art
          ? `<img src="${song.art}">`
          : '<div class="disc-art" style="width:100%;height:100%;border-radius:8px;"></div>'}
          <button class="card-play" onclick="event.stopPropagation();playSong(${idx})">▶</button>
        </div>
        <div class="card-title">${safeHtml(song.title)}</div>
        <div class="card-sub">${safeHtml(formatArtistNames(song))} · ${formatNum(stats.streams)} plays</div>
      </div>`;
    }).join('') || `<p style="color:var(--text3);font-size:14px;">Play some songs to get personalized recommendations.</p>`;

    // Recent history
    const hist = history_[currentUser?.username] || [];
    if (hist.length) {
      el('recentSection').classList.remove('hidden');
      const recentSongs = hist.slice(0, 6).map(sid => {
        const s = songs.find(x => (x.id || songs.indexOf(x).toString()) === sid);
        return s ? { song: s, idx: songs.indexOf(s) } : null;
      }).filter(Boolean);

      el('recentList').innerHTML = recentSongs.map(({ song, idx }) => `
        <div class="music-card" onclick="playSong(${idx})">
          <div class="card-art">${song.art ? `<img src="${song.art}">` : '🎵'}
            <button class="card-play" onclick="event.stopPropagation();playSong(${idx})">▶</button>
          </div>
          <div class="card-title">${safeHtml(song.title)}</div>
          <div class="card-sub">${safeHtml(formatArtistNames(song))}</div>
        </div>`).join('');
    }

    // All songs list
    renderSongsList();
  }

  function renderSongsList(targetEl = 'songsList', songSet = songs) {
    el(targetEl).innerHTML = songSet.map((song, i) => {
      const idx   = songs.indexOf(song);
      const stat  = getStats(song.id || idx.toString());
      const liked = stat.likes.includes(currentUser?.username);
      const isPlaying = idx === currentSongIndex;
      return `<div class="song-row" id="sr_${idx}">
        <span class="sr-num">${i + 1}</span>
        <span class="sr-play-btn" onclick="playSong(${idx})">▶</span>
        <div class="sr-art${song.art ? '' : ' disc-wrap'}" style="${song.art ? '' : 'border-radius:50%;'}">${song.art ? `<img src="${song.art}">` : '<div class="disc-art" style="width:100%;height:100%;"></div>'}</div>
        <div class="sr-info">
          <div class="sr-title${isPlaying ? ' playing' : ''}">${safeHtml(song.title)}${isPlaying ? ' 🎵' : ''}</div>
          <div class="sr-artist" title="${safeHtml(formatArtistNames(song))}${song.genre ? ' · ' + safeHtml(song.genre) : ''}">
            ${safeHtml(formatArtistNames(song))}${song.genre ? ' · ' + safeHtml(song.genre) : ''}
          </div>
        </div>
        <div class="sr-stats">
          <span class="sr-stat">▶ ${formatNum(stat.streams)}</span>
          <span class="sr-stat">${liked ? '❤️' : '🤍'} ${formatNum(stat.likes.length)}</span>
          <span class="sr-stat">💬 ${stat.comments.length}</span>
        </div>
        <div class="sr-actions">
          <button class="btn btn-ghost btn-sm" onclick="openAddToPlaylist(${idx})" title="Add to playlist">＋</button>
          <button class="btn btn-ghost btn-sm" onclick="openSongDetail(${idx})" title="Details">💬</button>
          ${currentUser && currentUser.admin ? `<button class="btn btn-danger btn-sm" onclick="deleteSong(${idx})" title="Delete song" style="opacity:.7;">🗑</button>` : ''}
        </div>
      </div>`;
    }).join('') || `<p style="color:var(--text3);text-align:center;margin-top:40px;">No tracks yet.</p>`;
  }

  function renderSongs() { try { renderFeed(); } catch(e) { console.warn('renderFeed error:', e); } }

  // =================================================
  //  SEARCH
  // =================================================

  function renderGenreGrid() {
    el('genreGrid').innerHTML = GENRES.map((g, i) => `
      <div class="genre-card" style="background:${GENRE_COLORS[i % GENRE_COLORS.length]};"
        onclick="searchByGenre('${g}')">
        ${g}
      </div>`).join('');
  }

  function searchByGenre(genre) {
    el('searchInput').value = genre;
    runSearch();
  }

  function runSearch() {
    const q = el('searchInput').value.trim().toLowerCase();
    if (!q) { el('searchResults').innerHTML = `<p style="font-size:16px;font-weight:600;margin-bottom:16px;">Browse all</p><div id="genreGrid" class="genre-grid"></div>`; renderGenreGrid(); return; }

    const matchSongs    = songs.filter(s => s.title.toLowerCase().includes(q) || getSongArtists(s).join(' ').toLowerCase().includes(q) || (s.genre||'').toLowerCase().includes(q));
    const matchArtists  = users.filter(u => u.artist && u.accountApproved && ((u.username||'').toLowerCase().includes(q) || (u.displayName||'').toLowerCase().includes(q)));
    const matchPl       = Object.values(playlists).filter(p => p.owner === currentUser?.username && p.name.toLowerCase().includes(q));

    let html = '';

    if (matchSongs.length) {
      html += `<div class="search-category">SONGS</div><div id="searchSongsEl">`;
      html += matchSongs.slice(0, 8).map((song, i) => {
        const idx  = songs.indexOf(song);
        const stat = getStats(song.id || idx.toString());
        return `<div class="song-row">
          <span class="sr-num">${i+1}</span>
          <span class="sr-play-btn" onclick="playSong(${idx})">▶</span>
          <div class="sr-art disc-wrap" style="border-radius:50%;"><div class="disc-art" style="width:100%;height:100%;"></div></div>
          <div class="sr-info">
            <div class="sr-title">${safeHtml(song.title)}</div>
            <div class="sr-artist">${safeHtml(formatArtistNames(song))}${song.genre ? " · " + safeHtml(song.genre) : ""}</div>
          </div>
          <div class="sr-stats"><span class="sr-stat">▶ ${formatNum(stat.streams)}</span></div>
          <div class="sr-actions">
            <button class="btn btn-ghost btn-sm" onclick="openAddToPlaylist(${idx})">＋</button>
            <button class="btn btn-primary btn-sm" onclick="playSong(${idx})">▶</button>
          </div>
        </div>`;
      }).join('');
      html += '</div>';
    }

    if (matchArtists.length) {
      html += `<div class="search-category" style="margin-top:22px;">ARTISTS</div>`;
      html += `<div class="ugrid">` + matchArtists.slice(0, 6).map(u => `
        <div class="ucard" onclick="openPublicProfile('${u.username}')">
          <div class="ucav">${u.avatar ? `<img src="${u.avatar}">` : (u.displayName||u.username)[0].toUpperCase()}</div>
          <div style="font-weight:600;font-size:13px;">${safeHtml(u.displayName||u.username)}${badge(u.username)}</div>
          <div style="font-size:11px;color:var(--text3);margin-top:2px;">Artist</div>
        </div>`).join('') + '</div>';
    }

    if (matchPl.length) {
      html += `<div class="search-category" style="margin-top:22px;">PLAYLISTS</div>`;
      html += `<div class="cards-grid">` + matchPl.slice(0, 4).map(pl => `
        <div class="music-card" onclick="openPlaylist('${pl.id}')">
          <div class="card-art">🎵<button class="card-play" onclick="event.stopPropagation();playPlaylist('${pl.id}')">▶</button></div>
          <div class="card-title">${safeHtml(pl.name)}</div>
          <div class="card-sub">${pl.songIds.length} songs</div>
        </div>`).join('') + '</div>';
    }

    if (!matchSongs.length && !matchArtists.length && !matchPl.length) {
      html = `<p style="color:var(--text3);font-size:14px;">No results for "<strong>${safeHtml(q)}</strong>"</p>`;
    }

    el('searchResults').innerHTML = html;
  }

  // =================================================
  //  PLAYLISTS
  // =================================================

  function openCreatePlaylist() { el('createPlaylistModal').classList.add('on'); el('plName').value = ''; el('plDesc').value = ''; }
  function closeCreatePlaylist() { el('createPlaylistModal').classList.remove('on'); }

  function createPlaylist() {
    const name = el('plName').value.trim();
    if (!name) { alert('Name your playlist.'); return; }
    const id = 'pl_' + Date.now();
    playlists[id] = { id, name, desc: el('plDesc').value.trim(), owner: currentUser.username, songIds: [], createdAt: new Date().toLocaleDateString('en-GB', { month:'short', year:'numeric' }) };
    saveAll();
    closeCreatePlaylist();
    renderNavPlaylists();
    renderPlaylistsGrid();
    openPlaylist(id);
  }

  function renderNavPlaylists() {
    const myPl = Object.values(playlists).filter(p => p.owner === currentUser?.username);
    el('navPlaylists').innerHTML = myPl.map(pl => `
      <div class="playlist-mini" onclick="openPlaylist('${pl.id}')">
        <div class="playlist-mini-art">🎵</div>
        <div class="playlist-mini-info">
          <div class="playlist-mini-name">${safeHtml(pl.name)}</div>
          <div class="playlist-mini-sub">Playlist · ${pl.songIds.length} songs</div>
        </div>
      </div>`).join('');
  }

  function renderPlaylistsGrid() {
    const myPl = Object.values(playlists).filter(p => p.owner === currentUser?.username);

    // Liked songs virtual playlist
    const likedIds = (songStats ? songs.filter((_,i) => { const st = getStats(songs[i].id || i.toString()); return st.likes.includes(currentUser?.username); }) : []);

    let html = `<div class="music-card" onclick="openLikedSongs()">
      <div class="card-art" style="background:linear-gradient(135deg,#450af5,#c4efd9);">❤️
        <button class="card-play" onclick="event.stopPropagation();playLikedSongs()">▶</button>
      </div>
      <div class="card-title">Liked Songs</div>
      <div class="card-sub">${likedIds.length} liked songs</div>
    </div>`;

    html += myPl.map(pl => `
      <div class="music-card" onclick="openPlaylist('${pl.id}')">
        <div class="card-art">🎵<button class="card-play" onclick="event.stopPropagation();playPlaylist('${pl.id}')">▶</button></div>
        <div class="card-title">${safeHtml(pl.name)}</div>
        <div class="card-sub">Playlist · ${pl.songIds.length} songs</div>
      </div>`).join('');

    el('playlistsGrid').innerHTML = html;
  }

  function openPlaylist(id) {
    const pl = playlists[id];
    if (!pl) return;
    const plSongs = pl.songIds.map(sid => songs.find(s => s.id === sid)).filter(Boolean);
    const isOwner = pl.owner === currentUser?.username;

    el('playlistDetailContent').innerHTML = `
      <div class="playlist-header">
        <div class="playlist-art-big">🎵</div>
        <div class="playlist-meta">
          <div class="playlist-type">PLAYLIST</div>
          <div class="playlist-name">${safeHtml(pl.name)}</div>
          ${pl.desc ? `<div class="playlist-desc">${safeHtml(pl.desc)}</div>` : ''}
          <div class="playlist-info-row">
            <span>${safeHtml(pl.owner)}</span>
            <span>•</span>
            <span>${plSongs.length} songs</span>
            <span>•</span>
            <span>Created ${pl.createdAt}</span>
          </div>
        </div>
      </div>
      <div class="page-content">
        <div style="display:flex;gap:12px;align-items:center;margin-bottom:20px;">
          <button class="btn-play" onclick="playPlaylist('${id}')">▶</button>
          ${isOwner ? `<button class="btn btn-danger btn-sm" onclick="deletePlaylist('${id}')">Delete</button>` : ''}
        </div>
        <div id="pl_songs_${id}"></div>
      </div>`;

    el(`pl_songs_${id}`).innerHTML = plSongs.length
      ? plSongs.map((song, i) => {
          const idx  = songs.indexOf(song);
          const stat = getStats(song.id || idx.toString());
          return `<div class="song-row">
            <span class="sr-num">${i+1}</span>
            <span class="sr-play-btn" onclick="playSong(${idx})">▶</span>
            <div class="sr-art disc-wrap" style="border-radius:50%;"><div class="disc-art" style="width:100%;height:100%;"></div></div>
            <div class="sr-info">
              <div class="sr-title">${safeHtml(song.title)}</div>
              <div class="sr-artist">${safeHtml(formatArtistNames(song))}${song.genre ? " · " + safeHtml(song.genre) : ""}</div>
            </div>
            <div class="sr-stats"><span class="sr-stat">▶ ${formatNum(stat.streams)}</span></div>
            <div class="sr-actions">
              ${isOwner ? `<button class="btn btn-danger btn-sm" onclick="removeFromPlaylist('${id}','${song.id}')">Remove</button>` : ''}
            </div>
          </div>`;
        }).join('')
      : `<p style="color:var(--text3);font-size:14px;padding:20px 0;">This playlist is empty. Add songs from the feed.</p>`;

    const cur = [...document.querySelectorAll('main section')].find(s => !s.classList.contains('hidden'));
    if (cur && cur.id !== 'playlistDetail') pageHistory.push(cur.id);
    document.querySelectorAll('main section').forEach(s => s.classList.add('hidden'));
    el('playlistDetail').classList.remove('hidden');

  }

  function openLikedSongs() {
    const likedSongs = songs.filter((s, i) => getStats(s.id || i.toString()).likes.includes(currentUser?.username));

    el('playlistDetailContent').innerHTML = `
      <div class="playlist-header">
        <div class="playlist-art-big" style="background:linear-gradient(135deg,#450af5,#c4efd9);">❤️</div>
        <div class="playlist-meta">
          <div class="playlist-type">PLAYLIST</div>
          <div class="playlist-name">Liked Songs</div>
          <div class="playlist-info-row"><span>${currentUser.displayName||currentUser.username}</span><span>•</span><span>${likedSongs.length} songs</span></div>
        </div>
      </div>
      <div class="page-content">
        <div style="margin-bottom:20px;"><button class="btn-play" onclick="playLikedSongs()">▶</button></div>
        <div id="likedSongsList"></div>
      </div>`;

    el('likedSongsList').innerHTML = likedSongs.map((song, i) => {
      const idx = songs.indexOf(song);
      const st  = getStats(song.id || idx.toString());
      return `<div class="song-row">
        <span class="sr-num">${i+1}</span>
        <span class="sr-play-btn" onclick="playSong(${idx})">▶</span>
        <div class="sr-art disc-wrap" style="border-radius:50%;"><div class="disc-art" style="width:100%;height:100%;"></div></div>
        <div class="sr-info"><div class="sr-title">${safeHtml(song.title)}</div><div class="sr-artist">${safeHtml(song.artist)}${badge(song.artist)}</div></div>
        <div class="sr-stats"><span class="sr-stat">▶ ${formatNum(st.streams)}</span></div>
      </div>`;
    }).join('') || `<p style="color:var(--text3);font-size:14px;padding:20px 0;">You haven't liked any songs yet.</p>`;

    const cur = [...document.querySelectorAll('main section')].find(s => !s.classList.contains('hidden'));
    if (cur && cur.id !== 'playlistDetail') pageHistory.push(cur.id);
    document.querySelectorAll('main section').forEach(s => s.classList.add('hidden'));
    el('playlistDetail').classList.remove('hidden');

  }

  function deletePlaylist(id) {
    if (!confirm('Delete this playlist?')) return;
    delete playlists[id];
    saveAll(); renderNavPlaylists(); renderPlaylistsGrid();
    goBack();
  }

  function removeFromPlaylist(playlistId, songId) {
    if (!playlists[playlistId]) return;
    playlists[playlistId].songIds = playlists[playlistId].songIds.filter(id => id !== songId);
    saveAll(); openPlaylist(playlistId);
  }

  function playPlaylist(id) {
    const pl = playlists[id];
    if (!pl || !pl.songIds.length) { alert('Playlist is empty.'); return; }
    songQueue = pl.songIds.map(sid => songs.findIndex(s => s.id === sid)).filter(i => i >= 0);
    if (songQueue.length) playSong(songQueue[0]);
  }

  function playLikedSongs() {
    const liked = songs.map((s, i) => ({ s, i })).filter(({ s, i }) => getStats(s.id || i.toString()).likes.includes(currentUser?.username));
    if (!liked.length) { alert('You have no liked songs.'); return; }
    songQueue = liked.map(x => x.i);
    playSong(songQueue[0]);
  }

  // Add to playlist modal
  function openAddToPlaylist(idx) {
    songBeingAdded = idx;
    const myPl = Object.values(playlists).filter(p => p.owner === currentUser?.username);
    el('addToPlaylistList').innerHTML = myPl.length
      ? myPl.map(pl => `
          <div class="playlist-mini" onclick="confirmAddToPlaylist('${pl.id}')" style="cursor:pointer;">
            <div class="playlist-mini-art">🎵</div>
            <div class="playlist-mini-info">
              <div class="playlist-mini-name">${safeHtml(pl.name)}</div>
              <div class="playlist-mini-sub">${pl.songIds.length} songs</div>
            </div>
          </div>`).join('')
      : `<p style="color:var(--text3);font-size:14px;">No playlists yet. <span onclick="closeAddToPlaylist();openCreatePlaylist();" style="color:var(--green);cursor:pointer;">Create one</span></p>`;
    el('addToPlaylistModal').classList.add('on');
  }
  function closeAddToPlaylist() { el('addToPlaylistModal').classList.remove('on'); songBeingAdded = null; }
  function confirmAddToPlaylist(plId) {
    if (songBeingAdded === null) return;
    const song = songs[songBeingAdded];
    if (!song) return;
    const pl = playlists[plId];
    if (!pl) return;
    if (pl.songIds.includes(song.id)) { alert('Already in this playlist.'); closeAddToPlaylist(); return; }
    pl.songIds.push(song.id);
    saveAll(); closeAddToPlaylist(); renderNavPlaylists();
    alert(`Added to "${pl.name}" ✓`);
  }

  // =================================================
  //  CHARTS
  // =================================================

  function renderCharts() {
    const scored = [...songs].map((song, oi) => {
      const st = getStats(song.id || oi.toString());
      return { song, oi, score: st.streams + st.likes.length * 3 + st.comments.length * 2 };
    }).sort((a, b) => b.score - a.score).slice(0, 10);

    const rankEmoji = pos => pos === 1 ? '🥇' : pos === 2 ? '🥈' : pos === 3 ? '🥉' : '#' + pos;
    const rankClass = pos => pos === 1 ? 'gold' : pos === 2 ? 'silver' : pos === 3 ? 'bronze' : '';

    el('chartsList').innerHTML = scored.length
      ? scored.map(({ song, oi }, i) => {
          const pos  = i + 1;
          const stat = getStats(song.id || oi.toString());
          return `<div class="song-row">
            <span class="sr-num ${rankClass(pos)}" style="font-size:18px;min-width:36px;">${rankEmoji(pos)}</span>
            <span class="sr-play-btn" onclick="playSong(${oi})">▶</span>
            <div class="sr-art disc-wrap" style="border-radius:50%;"><div class="disc-art" style="width:100%;height:100%;"></div></div>
            <div class="sr-info">
              <div class="sr-title">${safeHtml(song.title)}</div>
              <div class="sr-artist">${safeHtml(formatArtistNames(song))}${song.genre ? ' · ' + safeHtml(song.genre) : ''}</div>
            </div>
            <div class="sr-stats">
              <span class="sr-stat">▶ ${formatNum(stat.streams)}</span>
              <span class="sr-stat">❤️ ${formatNum(stat.likes.length)}</span>
            </div>
            <div class="sr-actions">
              <button class="btn btn-ghost btn-sm follow-btn" onclick="openSongDetail(${oi})">Detail</button>
              <button class="btn btn-primary btn-sm follow-btn" onclick="playSong(${oi})">▶ Play</button>
            </div>
          </div>`;
        }).join('')
      : `<div style="text-align:center;padding:40px;color:var(--text3);"><div style="font-size:40px;margin-bottom:14px;">🏆</div><p>Play some tracks to build the chart!</p></div>`;
  }

  // =================================================
  //  ARTIST DASHBOARD
  // =================================================

  function renderArtistDashboard() {
    const myTracks = songs.filter(s => getSongArtists(s).includes(currentUser.username));
    let totalStreams = 0, totalLikes = 0;
    myTracks.forEach(s => {
      const st = getStats(s.id || songs.indexOf(s).toString());
      totalStreams += st.streams; totalLikes += st.likes.length;
    });
    const followers = Object.values(follows).filter(arr => arr.includes(currentUser.username)).length;

    el('artistDashContent').innerHTML = `
      <div style="max-width:720px;">
        <div class="stats-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:24px;">
          <div class="stat-box"><div class="stat-num">${formatNum(totalStreams)}</div><div class="stat-lbl">STREAMS</div></div>
          <div class="stat-box"><div class="stat-num">${formatNum(totalLikes)}</div><div class="stat-lbl">LIKES</div></div>
          <div class="stat-box"><div class="stat-num">${myTracks.length}</div><div class="stat-lbl">TRACKS</div></div>
          <div class="stat-box"><div class="stat-num">${formatNum(followers)}</div><div class="stat-lbl">FOLLOWERS</div></div>
        </div>
        <h3 style="margin-bottom:14px;">Your Tracks</h3>
        ${myTracks.length
          ? myTracks.map(song => {
              const oi = songs.indexOf(song);
              const st = getStats(song.id || oi.toString());
              return `<div class="song-row">
                <span class="sr-play-btn" onclick="playSong(${oi})" style="display:flex;">▶</span>
                <div class="sr-art disc-wrap" style="border-radius:50%;"><div class="disc-art" style="width:100%;height:100%;"></div></div>
                <div class="sr-info"><div class="sr-title">${safeHtml(song.title)}</div><div class="sr-artist">${safeHtml(formatArtistNames(song))}${song.genre ? " · " + safeHtml(song.genre) : ""}</div></div>
                <div class="sr-stats">
                  <span class="sr-stat" style="color:var(--green);">▶ ${formatNum(st.streams)}</span>
                  <span class="sr-stat" style="color:#f43f5e;">❤️ ${formatNum(st.likes.length)}</span>
                  <span class="sr-stat" style="color:var(--blue);">💬 ${st.comments.length}</span>
                </div>
                <div class="sr-actions" style="opacity:1;">
                  <button class="btn btn-ghost btn-sm follow-btn" onclick="openSongDetail(${oi})">View</button>
                </div>
              </div>`;
            }).join('')
          : '<p style="color:var(--text3);font-size:14px;padding:20px 0;">No tracks yet. Ask admin to upload your music.</p>'}
      </div>`;
  }

  function renderArtistDash() { renderArtistDashboard(); }

  // =================================================
  //  MY PROFILE
  // =================================================

  function renderMyProfile() {
    const u = currentUser;
    const following  = (follows[u.username] || []).length;
    const followers  = Object.values(follows).filter(arr => arr.includes(u.username)).length;
    const myPlCount  = Object.values(playlists).filter(p => p.owner === u.username).length;

    el('myProfileBox').innerHTML = `
      <div class="pbanner"></div>
      <div style="padding:0 28px 28px;">
        <div class="pav">${u.avatar ? `<img src="${u.avatar}">` : `<div class="pav-init">${(u.displayName||u.username)[0].toUpperCase()}</div>`}</div>
        <div style="display:flex;justify-content:flex-end;margin-bottom:12px;">
          <button class="btn btn-ghost btn-sm follow-btn" onclick="openEditProfilePage()">✏️ Edit Profile</button>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
          <span style="font-family:'Syne',sans-serif;font-size:26px;font-weight:800;">${safeHtml(u.displayName||u.username)}</span>
          ${badge(u.username)}
          ${u.admin ? '<span class="admin-pill">Admin</span>' : ''}
          ${onlineDot(u.username)}
        </div>
        <div style="color:var(--text3);font-size:13px;margin-bottom:12px;">@${u.username}</div>
        ${u.bio ? `<p style="color:var(--text2);font-size:14px;line-height:1.7;margin-bottom:14px;">${safeHtml(u.bio)}</p>` : ''}
        <div style="display:flex;gap:20px;flex-wrap:wrap;margin-bottom:16px;">
          <span style="font-size:14px;"><strong>${followers}</strong> <span style="color:var(--text3);">followers</span></span>
          <span style="font-size:14px;"><strong>${following}</strong> <span style="color:var(--text3);">following</span></span>
          <span style="font-size:14px;"><strong>${myPlCount}</strong> <span style="color:var(--text3);">playlists</span></span>
        </div>
        <div style="display:flex;gap:14px;flex-wrap:wrap;margin-bottom:12px;">
          ${u.location ? `<span style="color:var(--text3);font-size:13px;">📍 ${safeHtml(u.location)}</span>` : ''}
          ${u.website  ? `<a href="${safeHtml(u.website)}" target="_blank" style="color:var(--green);font-size:13px;">🔗 ${safeHtml(u.website)}</a>` : ''}
          ${u.joinDate ? `<span style="color:var(--text3);font-size:13px;">📅 Joined ${u.joinDate}</span>` : ''}
          ${u.dob      ? `<span style="color:var(--text3);font-size:13px;">🎂 ${safeHtml(u.dob)}</span>` : ''}
          ${u.gender && u.gender !== '' ? `<span style="color:var(--text3);font-size:13px;">👤 ${safeHtml(u.gender)}</span>` : ''}
        </div>
        ${u.social && (u.social.instagram || u.social.twitter || u.social.soundcloud) ? `
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px;">
          ${u.social.instagram ? `<a href="https://instagram.com/${encodeURIComponent(u.social.instagram)}" target="_blank"
            style="display:inline-flex;align-items:center;gap:5px;background:var(--bg4);border:1px solid var(--gborder);
            padding:6px 12px;border-radius:500px;font-size:12px;color:var(--text);text-decoration:none;">📸 @${safeHtml(u.social.instagram)}</a>` : ''}
          ${u.social.twitter ? `<a href="https://twitter.com/${encodeURIComponent(u.social.twitter)}" target="_blank"
            style="display:inline-flex;align-items:center;gap:5px;background:var(--bg4);border:1px solid var(--gborder);
            padding:6px 12px;border-radius:500px;font-size:12px;color:var(--text);text-decoration:none;">𝕏 @${safeHtml(u.social.twitter)}</a>` : ''}
          ${u.social.soundcloud ? `<a href="${safeHtml(u.social.soundcloud)}" target="_blank"
            style="display:inline-flex;align-items:center;gap:5px;background:var(--bg4);border:1px solid var(--gborder);
            padding:6px 12px;border-radius:500px;font-size:12px;color:var(--text);text-decoration:none;">☁️ SoundCloud</a>` : ''}
        </div>` : ''}
        <div style="background:var(--bg3);border:1px solid var(--gborder);border-radius:12px;padding:12px 16px;display:inline-flex;align-items:center;gap:8px;">
          ${u.artist ? '<span style="color:var(--green);font-weight:600;">🎤 Verified Creator</span>' : '<span style="color:var(--text3);">🎧 Listener</span>'}
        </div>
        ${u.developerBadge || u.username === 'Ericfx' ? `
        <div style="margin-top:16px;background:linear-gradient(135deg,rgba(29,185,84,.12),rgba(32,212,245,.08));
          border:1px solid rgba(29,185,84,.25);border-radius:16px;padding:18px 20px;">
          <div style="font-size:11px;font-weight:700;color:var(--green);letter-spacing:2px;margin-bottom:10px;text-transform:uppercase;">Platform Developer</div>
          <div style="display:flex;align-items:center;gap:12px;">
            <div style="width:52px;height:52px;border-radius:50%;background:linear-gradient(135deg,var(--green),var(--blue));
              display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:800;color:#000;flex-shrink:0;">
              ${u.avatar ? `<img src="${u.avatar}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">` : u.username[0].toUpperCase()}
            </div>
            <div>
              <div style="font-weight:700;font-size:15px;color:var(--text);">Xavier Eric</div>
              <div style="font-size:13px;color:var(--text2);margin-top:2px;">Founder & Full-Stack Developer</div>
              <div style="font-size:12px;color:var(--text3);margin-top:3px;">🎵 EriTunes © ${new Date().getFullYear()}</div>
            </div>
          </div>
        </div>` : ''}
        <div style="margin-top:22px;">
          <h3 style="margin-bottom:14px;">My Playlists</h3>
          <button class="btn btn-ghost btn-sm follow-btn" onclick="pg('playlists')" style="margin-bottom:14px;">View All Playlists</button>
        </div>
      </div>`;
  }

  // =================================================
  //  EDIT PROFILE — Full Page
  // =================================================

  function openEditProfilePage() {
    const u = currentUser;

    // Populate all fields
    el('eName').value        = u.displayName || '';
    el('eUsername').value    = u.username    || '';
    el('eLoc').value         = u.location    || '';
    el('eBio').value         = u.bio         || '';
    el('eWeb').value         = u.website     || '';
    el('eDob').value         = u.dob         || '';
    el('eGender').value      = u.gender      || '';
    el('eSocInsta').value    = (u.social && u.social.instagram) || '';
    el('eSocTwitter').value  = (u.social && u.social.twitter)   || '';
    el('eSocSoundcloud').value = (u.social && u.social.soundcloud) || '';

    // Render avatar
    const circle  = el('editAvCircle');
    const initEl  = el('editAvInit');
    const rmBtn   = el('removePhotoBtn');
    if (u.avatar) {
      // Show existing photo
      if (initEl) initEl.style.display = 'none';
      circle.style.backgroundImage = `url('${u.avatar}')`;
      circle.style.backgroundSize  = 'cover';
      circle.style.backgroundPosition = 'center';
      if (rmBtn) rmBtn.style.display = 'inline-flex';
    } else {
      circle.style.backgroundImage = '';
      if (initEl) { initEl.style.display = ''; initEl.textContent = (u.displayName || u.username)[0].toUpperCase(); }
      if (rmBtn) rmBtn.style.display = 'none';
    }

    // Navigate to the edit profile section
    const cur = [...document.querySelectorAll('main section')].find(s => !s.classList.contains('hidden'));
    if (cur && cur.id !== 'editProfile') pageHistory.push(cur.id);
    document.querySelectorAll('main section').forEach(s => s.classList.add('hidden'));
    el('editProfile').classList.remove('hidden');
    const bar5 = el('globalBackBar'); if (bar5) bar5.style.display = 'block';
  }

  // Legacy aliases (keep backwards compat)
  function openEdit()  { openEditProfilePage(); }
  function closeEdit() { goBack(); }

  // Handle avatar file selection on edit page
  function handleEditAvatar(inp) {
    if (!inp.files[0]) return;
    const file = inp.files[0];
    if (file.size > 5 * 1024 * 1024) { alert('Photo too large. Please choose a file under 5MB.'); return; }

    const r = new FileReader();
    r.onload = e => {
      pendingAvatar = e.target.result;
      const circle = el('editAvCircle');
      const initEl = el('editAvInit');
      if (initEl) initEl.style.display = 'none';
      circle.style.backgroundImage    = `url('${pendingAvatar}')`;
      circle.style.backgroundSize     = 'cover';
      circle.style.backgroundPosition = 'center';
      const rmBtn = el('removePhotoBtn');
      if (rmBtn) rmBtn.style.display = 'inline-flex';
    };
    r.readAsDataURL(file);
  }

  // Remove profile photo
  function removeProfilePhoto() {
    pendingAvatar    = '__remove__';  // special flag
    const circle = el('editAvCircle');
    const initEl = el('editAvInit');
    circle.style.backgroundImage = '';
    if (initEl) {
      initEl.style.display  = '';
      initEl.textContent    = (currentUser.displayName || currentUser.username)[0].toUpperCase();
    }
    const rmBtn = el('removePhotoBtn');
    if (rmBtn) rmBtn.style.display = 'none';
  }

  // Kept for legacy calls
  function editAvPick(inp) { handleEditAvatar(inp); }

  function saveEdit() {
    const newName = el('eName').value.trim() || currentUser.username;

    currentUser.displayName = newName;
    currentUser.location    = el('eLoc').value.trim();
    currentUser.bio         = el('eBio').value.trim();
    currentUser.website     = el('eWeb').value.trim();
    currentUser.dob         = el('eDob').value;
    currentUser.gender      = el('eGender').value;
    currentUser.social      = {
      instagram:  el('eSocInsta').value.trim().replace(/^@/, ''),
      twitter:    el('eSocTwitter').value.trim().replace(/^@/, ''),
      soundcloud: el('eSocSoundcloud').value.trim()
    };

    // Handle avatar
    if (pendingAvatar === '__remove__') {
      currentUser.avatar = null;
      pendingAvatar      = null;
    } else if (pendingAvatar) {
      currentUser.avatar = pendingAvatar;
      pendingAvatar      = null;
    }

    // Sync back to users array
    if (currentUser.username !== 'Ericfx') {
      const i = users.findIndex(u => u.username === currentUser.username);
      if (i > -1) users[i] = { ...currentUser };
    }

    saveAll();

    // Show success feedback
    const saveBtn = document.querySelector('#editProfile .btn-primary');
    if (saveBtn) {
      const orig = saveBtn.textContent;
      saveBtn.textContent = '✅ Saved!';
      saveBtn.style.background = '#22c55e';
      setTimeout(() => { saveBtn.textContent = orig; saveBtn.style.background = ''; }, 2000);
    }

    // Refresh profile and people
    renderMyProfile();
    renderPeople();
  }

  // Let the user delete their own account
  function confirmDeleteOwnAccount() {
    if (currentUser.username === 'Ericfx') { alert('The admin account cannot be deleted.'); return; }
    if (!confirm(`⚠️ Delete your account "@${currentUser.username}"?\n\nThis will permanently remove all your data. This cannot be undone.`)) return;
    const username = currentUser.username;
    doLogout();  // log out first
    // Then delete from the array
    users = users.filter(u => u.username !== username);
    saveAll();
    alert('Your account has been deleted.');
  }

  // =================================================
  //  PUBLIC PROFILE + FOLLOW
  // =================================================

  function followUser(target) {
    if (!currentUser || target === currentUser.username) return;
    if (!follows[currentUser.username]) follows[currentUser.username] = [];
    const arr = follows[currentUser.username];
    const i   = arr.indexOf(target);
    if (i > -1) arr.splice(i, 1); else arr.push(target);
    saveAll(); openPublicProfile(target);
  }

  function openPublicProfile(username) {
    if (username === currentUser.username) { pg('profile'); return; }
    const u = username === 'Ericfx'
      ? { username:'Ericfx', displayName:'Ericfx 🎵', admin:true, verified:true, artist:true, bio:'🎧 Founder & Developer of EriTunes | Building the future of music streaming | Full-Stack Developer & Music Curator', location:'Worldwide', website:'', joinDate:'Jan 2024', avatar:null, role:'Developer & Founder', developerBadge:true }
      : findUser(username);
    if (!u) { alert('User not found.'); return; }

    const theirTracks    = songs.filter(s => getSongArtists(s).includes(username));
    const totalStreams    = theirTracks.reduce((sum, s) => sum + getStats(s.id || songs.indexOf(s).toString()).streams, 0);
    const totalLikes     = theirTracks.reduce((sum, s) => sum + getStats(s.id || songs.indexOf(s).toString()).likes.length, 0);
    const followerCount  = Object.values(follows).filter(arr => arr.includes(username)).length;
    const myFollowing    = follows[currentUser.username] || [];
    const isFollowing    = myFollowing.includes(username);

    el('pubProfileContent').innerHTML = `
      <div class="pbanner"></div>
      <div style="padding:0 28px 28px;">
        <div class="pav">${u.avatar ? `<img src="${u.avatar}">` : `<div class="pav-init">${(u.displayName||u.username)[0].toUpperCase()}</div>`}</div>
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-bottom:12px;">
          <button class="btn ${isFollowing ? 'btn-ghost' : 'btn-primary'} btn-sm follow-btn" onclick="followUser('${u.username}')">
            ${isFollowing ? 'Following ✓' : 'Follow'}
          </button>
          <button class="btn btn-ghost btn-sm follow-btn" onclick="startConversation('${u.username}')">💬 Message</button>
        <button class="report-btn" onclick="openReportModal('${u.username}')" title="Report this account">⚠️ Report</button>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
          <span style="font-family:'Syne',sans-serif;font-size:26px;font-weight:800;">${safeHtml(u.displayName||u.username)}</span>
          ${badge(u.username)}
          ${u.admin ? '<span class="admin-pill">Admin</span>' : ''}
          ${onlineDot(u.username)}
        </div>
        <div style="color:var(--text3);font-size:13px;margin-bottom:6px;">
          @${u.username}
          ${isOnline(u.username) ? '<span style="color:#22c55e;font-size:12px;margin-left:8px;">● Online</span>' : '<span style="color:var(--text3);font-size:12px;margin-left:8px;">● Offline</span>'}
        </div>
        <div style="display:flex;gap:20px;flex-wrap:wrap;margin-bottom:12px;">
          <span style="font-size:14px;"><strong>${followerCount}</strong> <span style="color:var(--text3);">followers</span></span>
          ${u.artist ? `<span style="font-size:14px;"><strong>${theirTracks.length}</strong> <span style="color:var(--text3);">tracks</span></span>` : ''}
        </div>
        ${u.bio ? `<p style="color:var(--text2);font-size:14px;line-height:1.7;margin-bottom:14px;">${safeHtml(u.bio)}</p>` : ''}
        <div style="display:flex;gap:14px;flex-wrap:wrap;margin-bottom:20px;">
          ${u.location ? `<span style="color:var(--text3);font-size:13px;">📍 ${safeHtml(u.location)}</span>` : ''}
          ${u.website  ? `<a href="${safeHtml(u.website)}" target="_blank" style="color:var(--green);font-size:13px;">🔗 ${safeHtml(u.website)}</a>` : ''}
          ${u.joinDate ? `<span style="color:var(--text3);font-size:13px;">📅 Joined ${u.joinDate}</span>` : ''}
          ${u.gender && u.gender !== '' ? `<span style="color:var(--text3);font-size:13px;">👤 ${safeHtml(u.gender)}</span>` : ''}
        </div>
        ${u.social && (u.social.instagram || u.social.twitter || u.social.soundcloud) ? `
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:18px;">
          ${u.social.instagram ? `<a href="https://instagram.com/${encodeURIComponent(u.social.instagram)}" target="_blank"
            style="display:inline-flex;align-items:center;gap:5px;background:var(--bg4);border:1px solid var(--gborder);
            padding:6px 12px;border-radius:500px;font-size:12px;color:var(--text);text-decoration:none;">
            📸 @${safeHtml(u.social.instagram)}</a>` : ''}
          ${u.social.twitter ? `<a href="https://twitter.com/${encodeURIComponent(u.social.twitter)}" target="_blank"
            style="display:inline-flex;align-items:center;gap:5px;background:var(--bg4);border:1px solid var(--gborder);
            padding:6px 12px;border-radius:500px;font-size:12px;color:var(--text);text-decoration:none;">
            𝕏 @${safeHtml(u.social.twitter)}</a>` : ''}
          ${u.social.soundcloud ? `<a href="${safeHtml(u.social.soundcloud)}" target="_blank"
            style="display:inline-flex;align-items:center;gap:5px;background:var(--bg4);border:1px solid var(--gborder);
            padding:6px 12px;border-radius:500px;font-size:12px;color:var(--text);text-decoration:none;">
            ☁️ SoundCloud</a>` : ''}
        </div>` : ''}

        ${u.artist && theirTracks.length ? `
          <div class="stats-grid" style="margin-bottom:20px;">
            <div class="stat-box"><div class="stat-num">${formatNum(totalStreams)}</div><div class="stat-lbl">STREAMS</div></div>
            <div class="stat-box"><div class="stat-num">${theirTracks.length}</div><div class="stat-lbl">TRACKS</div></div>
            <div class="stat-box"><div class="stat-num">${formatNum(totalLikes)}</div><div class="stat-lbl">LIKES</div></div>
          </div>
          <h3 style="margin-bottom:12px;">Popular</h3>
          ${theirTracks.map(song => {
            const oi   = songs.indexOf(song);
            const stat = getStats(song.id || oi.toString());
            return `<div class="song-row">
              <span class="sr-play-btn" onclick="playSong(${oi})" style="display:flex;">▶</span>
              <div class="sr-art disc-wrap" style="border-radius:50%;"><div class="disc-art" style="width:100%;height:100%;"></div></div>
              <div class="sr-info"><div class="sr-title">${safeHtml(song.title)}</div><div class="sr-artist">${safeHtml(formatArtistNames(song))}${song.genre ? " · " + safeHtml(song.genre) : ""}</div></div>
              <div class="sr-stats"><span class="sr-stat">▶ ${formatNum(stat.streams)}</span><span class="sr-stat">❤️ ${formatNum(stat.likes.length)}</span></div>
              <div class="sr-actions">
                <button class="btn btn-ghost btn-sm follow-btn" onclick="openAddToPlaylist(${oi})">＋</button>
                <button class="btn btn-primary btn-sm follow-btn" onclick="playSong(${oi})">▶</button>
              </div>
            </div>`;
          }).join('')}` : ''}
      </div>`;

    const cur = [...document.querySelectorAll('main section')].find(s => !s.classList.contains('hidden'));
    if (cur && cur.id !== 'pubProfile') pageHistory.push(cur.id);
    document.querySelectorAll('main section').forEach(s => s.classList.add('hidden'));
    el('pubProfile').classList.remove('hidden');
    const bar = el('globalBackBar'); if (bar) bar.style.display = 'block';
    closeNav();
  }

  function openPub(u) { openPublicProfile(u); }

  // =================================================
  //  PEOPLE PAGE
  // =================================================

  function renderPeople() {
    const q = (el('peopleQ') || { value: '' }).value.toLowerCase();
    const list = users.filter(u => u.accountApproved && (
      (u.username||'').toLowerCase().includes(q) || (u.displayName||'').toLowerCase().includes(q)
    ));
    el('usersGrid').innerHTML = list.map(u => {
      const followerCount = Object.values(follows).filter(arr => arr.includes(u.username)).length;
      const isFollowing   = (follows[currentUser?.username] || []).includes(u.username);
      return `<div class="ucard" onclick="openPublicProfile('${u.username}')">
        <div style="position:relative;width:56px;margin:0 auto 10px;">
          <div class="ucav">${u.avatar ? `<img src="${u.avatar}">` : (u.displayName||u.username)[0].toUpperCase()}</div>
          <span class="ucav-dot">${onlineDot(u.username)}</span>
        </div>
        <div style="font-weight:600;font-size:13px;display:flex;align-items:center;justify-content:center;gap:3px;">${safeHtml(u.displayName||u.username)}${badge(u.username)}</div>
        <div style="font-size:11px;color:var(--text3);margin-top:2px;">@${u.username}</div>
        <div style="font-size:11px;color:var(--text3);margin-top:2px;">${followerCount} followers</div>
        ${u.artist ? '<div style="font-size:11px;color:var(--green);margin-top:5px;">🎤 Artist</div>' : '<div style="font-size:11px;color:var(--text3);margin-top:5px;">🎧 Listener</div>'}
        <button class="btn ${isFollowing ? 'btn-ghost' : 'btn-primary'} btn-sm follow-btn" style="margin-top:10px;width:100%;" onclick="event.stopPropagation();followUser('${u.username}')">
          ${isFollowing ? 'Following' : 'Follow'}
        </button>
      </div>`;
    }).join('') || '<p style="color:var(--text3);">No users found.</p>';
  }

  // =================================================
