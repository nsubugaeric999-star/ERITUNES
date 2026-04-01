  //  MOBILE NAV
  // =================================================

  el('hbgBtn').addEventListener('click', () => {
    el('sideNav').classList.toggle('open');
    el('overlay').classList.toggle('on');
  });
  el('overlay').addEventListener('click', closeNav);

  function closeNav() {
    el('sideNav').classList.remove('open');
    el('overlay').classList.remove('on');
  }

  // =================================================
  //  AUTH
  // =================================================

  function hideAllAuthCards() {
    ['loginCard','su1','su2','su3','pendingCard'].forEach(id => el(id).classList.add('hidden'));
  }
  function showAuthCard(id) { hideAllAuthCards(); el(id).classList.remove('hidden'); }
  function goLogin() {
    showAuthCard('loginCard');
    el('liUser').value = '';
    el('liPass').value = '';
    el('loginErr').style.display = 'none';
  }
  function goSignup() {
    showAuthCard('su1');
    el('suUser').value = '';
    el('suPass').value = '';
    el('su1Err').style.display = 'none';
  }
  function goStep(n) { showAuthCard('su' + n); }
  function showFormError(id, msg) { const e = el(id); e.textContent = msg; e.style.display = 'block'; }

  function doLogin() {
    const u = el('liUser').value.trim();
    const p = el('liPass').value;
    if (!u || !p) { showFormError('loginErr', 'Please enter username and password.'); return; }

    let cu;
    if (u === 'Ericfx' && p === '5qejifyd') {
      cu = {
        username:        'Ericfx',
        displayName:     'Xavier Eric',
        admin:           true,
        verified:        true,
        artist:          true,
        bio:             '🎧 Founder & Developer of EriTunes | Building the future of music streaming | Full-Stack Developer & Music Curator',
        location:        'Worldwide',
        website:         '',
        joinDate:        'Jan 2024',
        avatar:          null,
        accountApproved: true,
        role:            'Developer & Founder',
        developerBadge:  true
      };
    } else {
      cu = users.find(x => x.username === u && x.pass === p);
      if (!cu)              { showFormError('loginErr', 'Account not found.'); return; }
      if (!cu.accountApproved) { showFormError('loginErr', '⏳ Account pending admin approval.'); return; }
    }
    currentUser = cu;
    pingOnline();
    launchApp();
  }

  function su1Next() {
    const u    = el('suUser').value.trim();
    const p    = el('suPass').value;
    const code = el('suInvite').value.trim().toUpperCase();

    if (!u || !p) { showFormError('su1Err', 'Fill in both fields.'); return; }
    if (u === 'Ericfx') { showFormError('su1Err', 'Reserved username.'); return; }
    if (users.find(x => x.username === u)) { showFormError('su1Err', 'Username taken.'); return; }

    // Validate invite code if provided
    if (code) {
      const invite = inviteCodes[code];
      if (!invite) { showFormError('su1Err', '❌ Invalid invite code. Check the code and try again.'); return; }
      if (!invite.active) { showFormError('su1Err', '❌ This invite code has been deactivated.'); return; }
      if (invite.usedBy)  { showFormError('su1Err', '❌ This invite code has already been used.'); return; }
    }

    signupData = { username: u, pass: p, inviteCode: code || null };
    el('avInit').textContent = u[0].toUpperCase();
    showAuthCard('su2');
  }

  // Live invite code preview as user types
  document.addEventListener('input', function(e) {
    if (e.target.id !== 'suInvite') return;
    const code = e.target.value.trim().toUpperCase();
    const icon = el('inviteCheckIcon');
    const info = el('inviteInfo');
    icon.style.display = 'none';
    info.style.display = 'none';
    if (!code) return;
    const invite = inviteCodes[code];
    if (invite && invite.active && !invite.usedBy) {
      icon.textContent = '✅';
      icon.style.display = 'block';
      info.textContent = `✓ Valid code — invited by @${invite.createdBy}${invite.note ? ' · "' + invite.note + '"' : ''}`;
      info.style.display = 'block';
      info.style.color = 'var(--green)';
    } else if (code.length >= 8) {
      icon.textContent = '❌';
      icon.style.display = 'block';
      info.textContent = invite && invite.usedBy ? 'Code already used.' : invite && !invite.active ? 'Code deactivated.' : 'Invalid code.';
      info.style.display = 'block';
      info.style.color = 'var(--red)';
    }
  });

  function su2Next() {
    signupData.displayName = el('suName').value.trim();
    signupData.location    = el('suLoc').value.trim();
    signupData.bio         = el('suBio').value.trim();
    signupData.website     = el('suWeb').value.trim();
    signupData.avatar      = pendingAvatar || null;
    verifyCode = String(Math.floor(100000 + Math.random() * 900000));
    el('codeDisplay').textContent = verifyCode;
    ['c0','c1','c2','c3','c4','c5'].forEach(id => el(id).value = '');
    showAuthCard('su3');
    el('c0').focus();
  }

  function codeStep(inputEl, i) {
    inputEl.value = inputEl.value.replace(/\D/, '');
    if (inputEl.value && i < 5) el('c' + (i + 1)).focus();
  }

  function finishSignup() {
    const typed = ['c0','c1','c2','c3','c4','c5'].map(id => el(id).value).join('');
    if (typed !== verifyCode) { showFormError('su3Err', '❌ Wrong code. Try again.'); return; }

    const inviteCode  = signupData.inviteCode || null;
    const invitedBy   = inviteCode && inviteCodes[inviteCode] ? inviteCodes[inviteCode].createdBy : null;

    // Create the new user account
    users.push({
      username:        signupData.username,
      pass:            signupData.pass,
      displayName:     signupData.displayName || signupData.username,
      location:        signupData.location  || '',
      bio:             signupData.bio        || '',
      website:         signupData.website    || '',
      avatar:          signupData.avatar     || null,
      artist:          false,
      verified:        false,
      accountApproved: false,
      invitedBy:       invitedBy,
      inviteCode:      inviteCode,
      joinDate:        new Date().toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
    });

    // Mark the invite code as used
    if (inviteCode && inviteCodes[inviteCode]) {
      inviteCodes[inviteCode].usedBy = signupData.username;
      inviteCodes[inviteCode].usedAt = new Date().toLocaleDateString('en-GB', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    saveAll();
    pendingAvatar = null;
    signupData    = {};
    showAuthCard('pendingCard');
  }

  function pickAvatar(inp) {
    if (!inp.files[0]) return;
    const r = new FileReader();
    r.onload = e => {
      pendingAvatar = e.target.result;
      el('avPick').innerHTML = `<img src="${pendingAvatar}"><div class="av-ov">📷</div>`;
    };
    r.readAsDataURL(inp.files[0]);
  }

  // =================================================
  //  LAUNCH APP
  // =================================================

  function launchApp() {
    el('authWrap').classList.add('hidden');
    el('sideNav').classList.remove('hidden');
    el('appMain').classList.remove('hidden');
    el('playerBar').classList.remove('hidden');
    el('hbgBtn').classList.remove('hidden');
    el('hbgBtn').style.display = 'flex';

    if (currentUser.admin) {
      el('adminNav').classList.remove('hidden');
      renderArtistRequests(); refreshArtistDropdown(); renderUserManager(); renderPendingApprovals(); renderSongManager(); renderInviteManager();
      refreshArtistPicker();
    }
    if (currentUser.artist) {
      el('navArtistDash').style.display = 'flex';
      el('navCreatorBtn').style.display = 'none';
    }

    // Set greeting based on time
    const h = new Date().getHours();
    const greet = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    el('feedGreeting').textContent = greet + ' ' + (currentUser.displayName || currentUser.username) + ' 👋';

    renderFeed();
    renderMyProfile();
    renderPeople();
    renderDMSidebar();
    renderNavPlaylists();
    renderPlaylistsGrid();
    renderGenreGrid();
    refreshUnreadBadge();
    refreshReportsBadge();
  }

  // =================================================
  //  LOGOUT
  // =================================================

  function doLogout() {
    if (!confirm('Log out?')) return;
    currentUser = null; pageHistory = []; currentSongIndex = -1; songQueue = [];
    audio.pause(); audio.src = '';
    ['sideNav','appMain','playerBar','adminNav'].forEach(id => {
      const p = el(id); if (p) { p.classList.add('hidden'); p.style.display = ''; }
    });
    const hbg = el('hbgBtn');
    if (hbg) { hbg.classList.add('hidden'); hbg.style.display = 'none'; }
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('on'));
    const first = document.querySelector('.nav-btn');
    if (first) first.classList.add('on');
    document.querySelectorAll('main section').forEach(s => s.classList.add('hidden'));
    el('feed').classList.remove('hidden');
    el('backBtn').classList.add('hidden');
    el('navArtistDash').style.display = 'none';
    el('navCreatorBtn').style.display = '';
    closeNav();
    const aw = el('authWrap');
    aw.classList.remove('hidden'); aw.style.display = 'flex';
    ['su1','su2','su3','pendingCard'].forEach(id => { const e = el(id); if (e) e.classList.add('hidden'); });
    el('loginCard').classList.remove('hidden');
    el('liUser').value = ''; el('liPass').value = '';
    const err = el('loginErr'); if (err) { err.style.display = 'none'; err.textContent = ''; }
  }

  // =================================================
