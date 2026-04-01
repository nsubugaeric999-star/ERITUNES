  //  UPLOAD MODE
  // =================================================

  // =================================================


  //  CREATOR PROGRAM
  // =================================================

  function applyArtist() {
    if (artReqs.includes(currentUser.username)) { alert('Your application is already pending.'); return; }
    artReqs.push(currentUser.username); saveAll(); alert('Application submitted! 🎤 The admin will review it shortly.');
  }

  // =================================================
  //  ADMIN: ARTIST REQUESTS
  // =================================================

  function renderArtistRequests() {
    el('artistReqList').innerHTML = artReqs.map(username => `
      <div class="arow">
        <div class="arow-name" style="font-weight:600;">${safeHtml(username)}</div>
        <div class="arow-acts">
          <button class="btn btn-primary  btn-sm follow-btn" onclick="approveArtist('${username}')">✓ Approve</button>
          <button class="btn btn-blue     btn-sm follow-btn" onclick="verifyOnly('${username}')">★ Verify</button>
          <button class="btn btn-danger   btn-sm follow-btn" onclick="rejectArtist('${username}')">✕ Reject</button>
        </div>
      </div>`).join('') || '<p style="color:var(--text3);">No pending artist requests.</p>';
  }

  function approveArtist(username) {
    const u = users.find(x => x.username === username);
    if (u) { u.artist = true; u.verified = true; }
    artReqs = artReqs.filter(n => n !== username);
    saveAll(); renderArtistRequests(); refreshArtistDropdown(); renderUserManager(); alert('✅ Artist approved and verified!');
  }

  function verifyOnly(username) {
    const u = users.find(x => x.username === username);
    if (u) u.verified = true;
    saveAll(); renderArtistRequests(); renderUserManager(); renderSongsList(); alert('⭐ Verified!');
  }

  function rejectArtist(username) {
    artReqs = artReqs.filter(n => n !== username); saveAll(); renderArtistRequests();
  }

  // Build the artist multi-picker UI

  // Called when refreshArtistDropdown is called from elsewhere (keep alias working)

  // =================================================
  //  ADMIN: SONG MANAGER
  // =================================================

  function renderSongManager() {
    const container = el('songManagerList');
    if (!container) return;

    if (!songs.length) {
      container.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text3);"><div style="font-size:36px;margin-bottom:12px;">🎵</div><p>No tracks on the platform yet.</p></div>';
      return;
    }

    container.innerHTML = songs.map((song, idx) => {
      const stat = getStats(song.id || idx.toString());
      return `
        <div class="arow">
          <div style="width:44px;height:44px;min-width:44px;border-radius:8px;background:var(--bg4);
            display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;">🎵</div>
          <div class="arow-name">
            <div style="font-weight:600;font-size:14px;">${safeHtml(song.title)}</div>
            <div style="font-size:12px;color:var(--text3);margin-top:2px;">
              by ${artistLinksHtml(song)}
              ${song.genre ? `<span style="margin-left:6px;">· ${safeHtml(song.genre)}</span>` : ''}
            </div>
            <div style="font-size:11px;color:var(--text3);margin-top:3px;display:flex;gap:12px;">
              <span>▶ ${formatNum(stat.streams)} streams</span>
              <span>❤️ ${formatNum(stat.likes.length)} likes</span>
              <span>💬 ${stat.comments.length} comments</span>
              ${song.uploadedAt ? `<span>📅 ${song.uploadedAt}</span>` : ''}
            </div>
          </div>
          <div class="arow-acts">
            <button class="btn btn-primary btn-sm follow-btn" onclick="playSong(${idx})" title="Play this track">▶ Play</button>
            <button class="btn btn-ghost   btn-sm follow-btn" onclick="openSongDetail(${idx})" title="View details">Detail</button>
            <button class="btn btn-danger  btn-sm follow-btn" onclick="deleteSong(${idx})" style="background:rgba(232,65,75,.18);font-weight:700;" title="Delete this track">🗑 Delete</button>
          </div>
        </div>`;
    }).join('');
  }

  function deleteSong(idx) {
    const song = songs[idx];
    if (!song) return;
    if (!confirm(`⚠️ Delete "${song.title}" by ${formatArtistNames(song)}?\n\nThis will permanently remove the track and all its stats, likes, and comments. This cannot be undone.`)) return;

    const songId = song.id || idx.toString();

    // Remove the song
    songs.splice(idx, 1);

    // Remove its stats
    delete songStats[songId];

    // Remove from all playlists
    Object.values(playlists).forEach(pl => {
      pl.songIds = pl.songIds.filter(id => id !== songId);
    });

    // Remove from listening history
    Object.keys(history_).forEach(user => {
      history_[user] = history_[user].filter(id => id !== songId);
    });

    // Stop player if this song is playing
    if (currentSongIndex === idx) {
      audio.pause();
      audio.src = '';
      el('pTitle').textContent  = 'Select a song';
      el('pArtist').textContent = '—';
      el('playPauseBtn').textContent = '▶';
      currentSongIndex = -1;
      songQueue = [];
    } else if (currentSongIndex > idx) {
      currentSongIndex--;
    }

    saveAll();
    renderSongManager();
    renderFeed();
    renderNavPlaylists();
    refreshArtistDropdown();
    alert(`✅ "${song.title}" has been deleted.`);
  }

  // =================================================
  //  ADMIN: USER MANAGER
  // =================================================

  function renderUserManager() {
    const container = el('userManagerList'); if (!container) return;
    container.innerHTML = `
      <div style="margin-bottom:14px;padding:12px 16px;background:rgba(232,65,75,.06);
        border:1px solid rgba(232,65,75,.15);border-radius:12px;font-size:13px;color:var(--text2);
        display:flex;align-items:center;gap:10px;">
        🔒 <span>Passwords are visible to admin only. Handle this information with care.</span>
      </div>` +
      users.map(u => `
      <div class="arow">
        ${avHTML(u, 40, '50%')}
        <div class="arow-name">
          <div style="display:flex;align-items:center;gap:5px;margin-bottom:3px;">
            ${safeHtml(u.displayName||u.username)}${badge(u.username)}${onlineDot(u.username)}
          </div>
          <div style="font-size:12px;color:var(--text3);margin-bottom:5px;">
            @${u.username}
            ${u.artist?' · 🎤 Artist':' · 🎧 Listener'}
            ${u.invitedBy ? ` · <span style="color:#9b59ff;">🎟️ Invited by @${u.invitedBy}</span>` : ''}
            ${u.accountApproved ? '' : ' · <span style="color:var(--gold);">⏳ Pending</span>'}
          </div>
          <!-- Password row -->
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-size:11px;color:var(--text3);font-weight:600;">Password:</span>
            <div class="pass-wrap" id="pw_wrap_${u.username}">
              <span class="pass-dots" id="pw_dots_${u.username}">••••••••</span>
              <span class="pass-visible hidden" id="pw_text_${u.username}">${safeHtml(u.pass)}</span>
              <button class="pass-toggle-btn" onclick="togglePassword('${u.username}')" id="pw_btn_${u.username}" title="Show/hide password">👁</button>
              <button class="pass-copy-btn"   onclick="copyPassword('${u.username}','${safeHtml(u.pass)}')" title="Copy password">📋</button>
            </div>
          </div>
        </div>
        <div class="arow-acts">
          ${u.verified
            ? `<button class="btn btn-danger btn-sm follow-btn" onclick="revokeVerify('${u.username}')">Revoke ✕</button>`
            : `<button class="btn btn-blue   btn-sm follow-btn" onclick="verifyOnly('${u.username}')">Verify ★</button>`}
          ${u.artist
            ? `<button class="btn btn-orange btn-sm follow-btn" onclick="revokeArtist('${u.username}')">Revoke Artist</button>`
            : `<button class="btn btn-green  btn-sm follow-btn" onclick="grantArtist('${u.username}')">Grant Artist</button>`}
          <button class="btn btn-ghost  btn-sm follow-btn" onclick="openPublicProfile('${u.username}')">View</button>
          <button class="btn btn-danger btn-sm follow-btn" onclick="deleteAccount('${u.username}')"
            style="background:rgba(232,65,75,.18);font-weight:700;" title="Permanently delete this account">🗑 Delete</button>
        </div>
      </div>`).join('') || '<p style="color:var(--text3);">No registered users yet.</p>';
  }

  // Toggle password visibility for a single user row
  function togglePassword(username) {
    const dots = el('pw_dots_' + username);
    const text = el('pw_text_' + username);
    const btn  = el('pw_btn_'  + username);
    if (!dots || !text) return;
    const isHidden = dots.classList.contains('hidden') === false;
    if (isHidden) {
      // Currently showing dots — reveal password
      dots.classList.add('hidden');
      text.classList.remove('hidden');
      btn.textContent = '🙈';
      btn.title = 'Hide password';
    } else {
      // Currently showing password — hide it
      dots.classList.remove('hidden');
      text.classList.add('hidden');
      btn.textContent = '👁';
      btn.title = 'Show password';
    }
  }

  // Copy a password to clipboard
  function copyPassword(username, pass) {
    navigator.clipboard.writeText(pass).then(() => {
      const btn = document.querySelector(`#pw_wrap_${username} .pass-copy-btn`);
      if (btn) {
        const orig = btn.textContent;
        btn.textContent = '✓';
        btn.style.color = 'var(--green)';
        setTimeout(() => { btn.textContent = orig; btn.style.color = ''; }, 1500);
      }
    }).catch(() => {
      prompt('Copy this password:', pass);
    });
  }

  function renderAdminUsers() { renderUserManager(); }

  // Delete an account permanently
  function deleteAccount(username) {
    if (username === 'Ericfx') { alert('The admin account cannot be deleted.'); return; }
    if (!confirm(`⚠️ Permanently delete @${username}?\n\nThis will remove their account, messages, and all associated data. This cannot be undone.`)) return;

    // Remove user
    users = users.filter(u => u.username !== username);

    // Remove from artist requests
    artReqs = artReqs.filter(n => n !== username);

    // Remove their follows
    delete follows[username];
    Object.keys(follows).forEach(k => {
      follows[k] = follows[k].filter(f => f !== username);
    });

    // Remove their messages
    Object.keys(messages).forEach(key => {
      if (key.includes(username)) delete messages[key];
    });

    // Remove from playlists they own
    Object.keys(playlists).forEach(id => {
      if (playlists[id].owner === username) delete playlists[id];
    });

    // Remove their listening history
    delete history_[username];

    saveAll();
    renderUserManager();
    renderPendingApprovals();
    try { renderNavPlaylists(); } catch(e) {}
    try { renderPeople(); } catch(e) {}
    alert(`✅ @${username} has been permanently deleted.`);
  }

  function revokeVerify(n) { const u = users.find(x => x.username===n); if(u) u.verified=false; saveAll(); renderUserManager(); renderSongsList(); }
  function grantArtist(n)  { const u = users.find(x => x.username===n); if(u) u.artist=true;   saveAll(); renderUserManager(); refreshArtistDropdown(); }
  function revokeArtist(n) { const u = users.find(x => x.username===n); if(u) u.artist=false;  saveAll(); renderUserManager(); refreshArtistDropdown(); }

  // =================================================
  //  ADMIN: APPROVALS
  // =================================================

  function renderPendingApprovals() {
    const pending = users.filter(u => !u.accountApproved);
    const b = el('appBadge'); if (b) b.textContent = pending.length || '';
    const container = el('approvalsList'); if (!container) return;
    container.innerHTML = pending.length
      ? pending.map(u => `
          <div class="arow" style="border-color:rgba(245,158,11,.25);">
            ${avHTML(u, 40, '50%')}
            <div class="arow-name">
              <div style="font-weight:600;">${safeHtml(u.displayName||u.username)}</div>
              <div style="font-size:12px;color:var(--text3);">@${u.username} · ${u.joinDate||'recently'}</div>
              ${u.bio ? `<div style="font-size:12px;color:var(--text3);margin-top:2px;">${safeHtml(u.bio.slice(0,55))}${u.bio.length>55?'…':''}</div>` : ''}
            </div>
            <div class="arow-acts">
              <button class="btn btn-green  btn-sm follow-btn" onclick="approveAccount('${u.username}')">✓ Approve</button>
              <button class="btn btn-danger btn-sm follow-btn" onclick="rejectAccount('${u.username}')">✕ Reject</button>
            </div>
          </div>`).join('')
      : `<div style="text-align:center;padding:36px;color:var(--text3);"><div style="font-size:34px;margin-bottom:10px;">✅</div><p>All caught up!</p></div>`;
  }

  function renderApprovals() { renderPendingApprovals(); }

  function approveAccount(name) {
    const u = users.find(x => x.username===name); if(u) u.accountApproved=true;
    saveAll(); renderPendingApprovals(); renderUserManager(); alert(`✅ @${name} approved!`);
  }
  function rejectAccount(name) {
    if(!confirm(`Reject & delete @${name}?`)) return;
    users = users.filter(x => x.username !== name);
    saveAll(); renderPendingApprovals(); renderUserManager();
  }


  // =================================================
  //  ADMIN: INVITE CODE MANAGER
  // =================================================

  function generateInviteCode() {
    // Format: SONIC-XXXXXX  (6 random alphanumeric chars)
    const chars  = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let   result = 'SONIC-';
    for (let i = 0; i < 6; i++) {
      result += chars[Math.floor(Math.random() * chars.length)];
    }
    return result;
  }

  function generateInviteCodes() {
    const note = el('inviteNote').value.trim();
    const qty  = parseInt(el('inviteQty').value, 10);

    const newCodes = [];
    for (let i = 0; i < qty; i++) {
      let code;
      // Make sure we don't generate a duplicate
      do { code = generateInviteCode(); } while (inviteCodes[code]);

      inviteCodes[code] = {
        code,
        createdBy:  'Ericfx',
        note:       note || null,
        usedBy:     null,
        usedAt:     null,
        active:     true,
        createdAt:  new Date().toLocaleDateString('en-GB', { month: 'short', day: 'numeric', year: 'numeric' })
      };
      newCodes.push(code);
    }

    saveAll();
    renderInviteManager();
    el('inviteNote').value = '';

    // Show the codes in a popup so admin can copy them
    const codeText = newCodes.join('\n');
    alert(`✅ ${qty} invite code${qty > 1 ? 's' : ''} generated:\n\n${codeText}\n\nCopy and share these with people you want to invite!`);
  }

  function deactivateCode(code) {
    if (!inviteCodes[code]) return;
    if (!confirm(`Deactivate code "${code}"?\nThis will prevent it from being used.`)) return;
    inviteCodes[code].active = false;
    saveAll();
    renderInviteManager();
  }

  function reactivateCode(code) {
    if (!inviteCodes[code]) return;
    inviteCodes[code].active = true;
    saveAll();
    renderInviteManager();
  }

  function deleteInviteCode(code) {
    if (!inviteCodes[code]) return;
    if (!confirm(`Permanently delete code "${code}"?`)) return;
    delete inviteCodes[code];
    saveAll();
    renderInviteManager();
  }

  function copyCode(code) {
    navigator.clipboard.writeText(code).then(() => {
      // Brief visual feedback
      const btn = document.querySelector(`[data-copy="${code}"]`);
      if (btn) { const orig = btn.textContent; btn.textContent = 'Copied!'; setTimeout(() => { btn.textContent = orig; }, 1500); }
    }).catch(() => {
      // Fallback for browsers without clipboard API
      prompt('Copy this code:', code);
    });
  }

  function renderInviteManager() {
    const container = el('inviteCodeList');
    if (!container) return;

    const filter    = (el('inviteFilter') || { value: 'all' }).value;
    const allCodes  = Object.values(inviteCodes).sort((a, b) => {
      // Sort: unused active first, then used, then deactivated
      if (a.active && !a.usedBy && !(b.active && !b.usedBy)) return -1;
      if (!(a.active && !a.usedBy) && b.active && !b.usedBy) return 1;
      return 0;
    });

    const filtered = allCodes.filter(inv => {
      if (filter === 'active')   return inv.active && !inv.usedBy;
      if (filter === 'used')     return !!inv.usedBy;
      if (filter === 'inactive') return !inv.active;
      return true; // 'all'
    });

    if (!filtered.length) {
      container.innerHTML = `<div style="text-align:center;padding:36px;color:var(--text3);">
        <div style="font-size:34px;margin-bottom:10px;">🎟️</div>
        <p>${filter === 'all' ? 'No invite codes yet. Generate some above!' : 'No codes match this filter.'}</p>
      </div>`;
      return;
    }

    // Stats summary
    const totalActive = allCodes.filter(c => c.active && !c.usedBy).length;
    const totalUsed   = allCodes.filter(c => c.usedBy).length;
    const totalAll    = allCodes.length;

    container.innerHTML = `
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:18px;">
        <div class="stat-box" style="flex:1;min-width:100px;padding:12px;">
          <div class="stat-num" style="font-size:20px;">${totalAll}</div>
          <div class="stat-lbl">TOTAL</div>
        </div>
        <div class="stat-box" style="flex:1;min-width:100px;padding:12px;">
          <div class="stat-num" style="font-size:20px;color:var(--green);">${totalActive}</div>
          <div class="stat-lbl">AVAILABLE</div>
        </div>
        <div class="stat-box" style="flex:1;min-width:100px;padding:12px;">
          <div class="stat-num" style="font-size:20px;color:#9b59ff;">${totalUsed}</div>
          <div class="stat-lbl">USED</div>
        </div>
      </div>

      ${filtered.map(inv => {
        const isUsed    = !!inv.usedBy;
        const isActive  = inv.active && !isUsed;
        const statusColor   = isUsed ? '#9b59ff' : isActive ? 'var(--green)' : 'var(--text3)';
        const statusLabel   = isUsed ? '✓ Used' : isActive ? '● Available' : '— Deactivated';
        const invitedUser   = isUsed ? findUser(inv.usedBy) : null;

        return `
          <div class="arow" style="border-color:${isUsed ? 'rgba(155,89,255,.2)' : isActive ? 'rgba(29,185,84,.15)' : 'var(--gborder)'};">
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px;">
                <code style="font-size:15px;font-weight:700;letter-spacing:2px;color:${statusColor};
                  background:rgba(255,255,255,.05);padding:5px 12px;border-radius:8px;border:1px solid var(--gborder);">${inv.code}</code>
                <span style="font-size:12px;color:${statusColor};font-weight:600;">${statusLabel}</span>
              </div>
              <div style="font-size:12px;color:var(--text3);display:flex;gap:14px;flex-wrap:wrap;">
                <span>Created ${inv.createdAt}</span>
                ${inv.note ? `<span>📝 ${safeHtml(inv.note)}</span>` : ''}
                ${isUsed
                  ? `<span>👤 Used by <strong style="color:var(--text);">@${safeHtml(inv.usedBy)}</strong>${invitedUser ? badge(inv.usedBy) : ''} on ${inv.usedAt || 'unknown date'}</span>`
                  : ''}
              </div>
            </div>
            <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;">
              ${!isUsed ? `<button class="btn btn-ghost btn-sm follow-btn" data-copy="${inv.code}" onclick="copyCode('${inv.code}')">📋 Copy</button>` : ''}
              ${isActive  ? `<button class="btn btn-danger btn-sm follow-btn" onclick="deactivateCode('${inv.code}')">Deactivate</button>` : ''}
              ${!inv.active && !isUsed ? `<button class="btn btn-green btn-sm follow-btn" onclick="reactivateCode('${inv.code}')">Reactivate</button>` : ''}
              <button class="btn btn-danger btn-sm follow-btn" onclick="deleteInviteCode('${inv.code}')" style="opacity:.7;" title="Delete code">🗑</button>
            </div>
          </div>`;
      }).join('')}`;
  }


  // =================================================
  //  MESSAGE REQUEST ACTIONS
  // =================================================

  function renderMsgRequests() {
    const container = el('msgReqList'); if (!container) return;
    const reqs = (msgReqs[currentUser.username] || []).filter(r => r.accepted === null);
    if (!reqs.length) {
      container.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text3);"><div style="font-size:36px;margin-bottom:12px;">✉️</div><p>No pending message requests.</p></div>';
      return;
    }
    container.innerHTML = reqs.map(req => {
      const u = findUser(req.fromUsername) || { username: req.fromUsername, displayName: req.fromUsername, avatar: null };
      return `<div class="arow">
        ${avHTML(u, 42, '50%')}
        <div class="arow-name">
          <div style="font-weight:600;font-size:14px;">${safeHtml(u.displayName || req.fromUsername)}${badge(req.fromUsername)}</div>
          <div style="font-size:12px;color:var(--text3);">@${req.fromUsername} · ${safeHtml(req.at)}</div>
          <div style="font-size:12px;color:var(--text2);margin-top:3px;">Wants to send you a message</div>
        </div>
        <div class="arow-acts">
          <button class="btn btn-primary btn-sm follow-btn" onclick="acceptMsgReq('${req.fromUsername}')">✓ Accept</button>
          <button class="btn btn-danger  btn-sm follow-btn" onclick="declineMsgReq('${req.fromUsername}')">✕ Decline</button>
        </div>
      </div>`;
    }).join('');
  }

  function acceptMsgReq(fromUsername) {
    if (!msgReqs[currentUser.username]) return;
    const req = msgReqs[currentUser.username].find(r => r.fromUsername === fromUsername);
    if (req) req.accepted = true;
    saveAll(); renderMsgRequests(); refreshUnreadBadge();
    openDMWith(fromUsername);
  }

  function declineMsgReq(fromUsername) {
    if (!msgReqs[currentUser.username]) return;
    msgReqs[currentUser.username] = msgReqs[currentUser.username].filter(r => r.fromUsername !== fromUsername);
    saveAll(); renderMsgRequests(); refreshUnreadBadge();
  }

  function markReportRead(id) {
    const r = reports.find(x => x.id === id);
    if (r) r.read = true;
    saveAll(); renderReports();
  }

  function deleteReport(id) {
    reports = reports.filter(x => x.id !== id);
    saveAll(); renderReports();
  }

  // =================================================
  //  MISSING FUNCTIONS (not in original source)
  // =================================================

  // ── Cover image upload (admin upload page) ───────────────────────────────

  // ── Visitors log (admin page) ─────────────────────────────────────────────
  function renderVisitors() {
    const container = el('visitorList');
    if (!container) return;
    const query = (el('visitorSearch') || { value: '' }).value.trim().toLowerCase();
    const filtered = query
      ? visitors.filter(v => v.username.toLowerCase().includes(query) || v.page.toLowerCase().includes(query))
      : visitors;
    const list = [...filtered].reverse(); // most recent first

    if (!list.length) {
      container.innerHTML = `<div style="text-align:center;padding:40px;color:var(--text3);">
        <div style="font-size:36px;margin-bottom:10px;">👁️</div>
        <p>${query ? 'No matches.' : 'No visitors logged yet.'}</p>
      </div>`;
      return;
    }

    container.innerHTML = list.map(v => `
      <div class="arow" style="padding:12px 16px;">
        <span style="font-size:16px;">👤</span>
        <div style="flex:1;min-width:0;">
          <span style="font-weight:600;color:var(--text);">@${safeHtml(v.username)}</span>
          <span style="color:var(--text3);font-size:13px;margin-left:8px;">→ ${safeHtml(v.page)}</span>
        </div>
        <span style="font-size:12px;color:var(--text3);flex-shrink:0;">${safeHtml(v.at)}</span>
      </div>`).join('');
  }

  function clearVisitors() {
    if (!confirm('Clear the entire visitor log?')) return;
    visitors = [];
    saveAll();
    renderVisitors();
  }

  // ── Reports (admin page) ──────────────────────────────────────────────────
  function renderReports() {
    const container = el('reportList');
    if (!container) return;
    if (!reports.length) {
      container.innerHTML = `<div style="text-align:center;padding:40px;color:var(--text3);">
        <div style="font-size:36px;margin-bottom:10px;">⚠️</div><p>No reports yet.</p>
      </div>`;
      return;
    }
    container.innerHTML = [...reports].reverse().map(r => `
      <div class="arow" style="${r.read ? '' : 'border-color:rgba(232,65,75,.35);'}">
        <div style="flex:1;min-width:0;">
          <div style="font-weight:600;font-size:14px;margin-bottom:4px;">
            ${r.read ? '' : '<span style="background:var(--red);color:#fff;font-size:10px;padding:2px 7px;border-radius:20px;margin-right:6px;">NEW</span>'}
            <span style="color:var(--text);">@${safeHtml(r.target)}</span>
            <span style="color:var(--text3);font-size:12px;"> reported by @${safeHtml(r.reporter)}</span>
          </div>
          <div style="font-size:13px;color:var(--red);font-weight:600;">${safeHtml(r.reason)}</div>
          ${r.detail ? `<div style="font-size:13px;color:var(--text2);margin-top:4px;">${safeHtml(r.detail)}</div>` : ''}
          <div style="font-size:11px;color:var(--text3);margin-top:4px;">${safeHtml(r.at)}</div>
        </div>
        <div style="display:flex;gap:7px;flex-wrap:wrap;">
          ${!r.read ? `<button class="btn btn-ghost btn-sm" onclick="markReportRead('${r.id}')">✓ Mark read</button>` : ''}
          <button class="btn btn-danger btn-sm" onclick="deleteReport('${r.id}')">🗑 Delete</button>
        </div>
      </div>`).join('');
  }

  function refreshReportsBadge() {
    const badge = el('reportsBadge');
    if (!badge) return;
    const unread = reports.filter(r => !r.read).length;
    badge.textContent = unread || '';
    badge.style.display = unread ? 'inline-flex' : 'none';
  }

  // ── Report modal (submit a report on a user) ──────────────────────────────
  let reportTarget = null;

  function openReportModal(username) {
    reportTarget = username;
    const label = el('reportTargetLabel');
    if (label) label.textContent = `Reporting @${username}`;
    const reason = el('reportReason');
    if (reason) reason.value = '';
    const detail = el('reportDetail');
    if (detail) detail.value = '';
    const modal = el('reportModal');
    if (modal) modal.classList.add('on');
  }

  function closeReportModal() {
    const modal = el('reportModal');
    if (modal) modal.classList.remove('on');
    reportTarget = null;
  }

  function submitReport() {
    const reason = el('reportReason') ? el('reportReason').value : '';
    const detail = el('reportDetail') ? el('reportDetail').value.trim() : '';
    if (!reason) { alert('Please select a reason.'); return; }
    if (!reportTarget || !currentUser) return;

    reports.push({
      id:       'rpt_' + Date.now(),
      reporter: currentUser.username,
      target:   reportTarget,
      reason,
      detail,
      at:       new Date().toLocaleString(),
      read:     false,
    });
    saveAll();
    closeReportModal();
    alert('Report submitted. Thank you.');
  }

  // ── Unread messages badge ─────────────────────────────────────────────────
  function refreshUnreadBadge() {
    const badge = el('unreadBadge');
    if (!badge || !currentUser) return;
    // Count conversations with messages the current user hasn't sent
    let unread = 0;
    Object.entries(messages).forEach(([key, msgs]) => {
      if (!key.includes(currentUser.username)) return;
      const partner = key.replace(currentUser.username, '').replace('__', '');
      // Check msg requests
      const reqList = msgReqs[currentUser.username] || [];
      const hasRequest = reqList.some(r => r.fromUsername === partner && r.accepted === null);
      if (hasRequest) { unread++; return; }
      // Count unread messages (received, not by current user, after last seen)
      const lastSeen = parseInt(localStorage.getItem('seen_' + key) || '0');
      const unseen = (msgs || []).filter(m => m.sender !== currentUser.username && (m.ts || 0) > lastSeen);
      if (unseen.length) unread++;
    });
    // Also count pending message requests
    const pending = (msgReqs[currentUser.username] || []).filter(r => r.accepted === null).length;
    const total = unread + pending;
    badge.textContent = total || '';
    badge.style.display = total ? 'inline-flex' : 'none';
  }
