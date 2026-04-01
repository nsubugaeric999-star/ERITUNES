  // =================================================
  //  UPLOAD — Track upload, artist picker, cover image
  // =================================================

  function setMode(m) {
    uploadMode = m;
    el('tglUrl').style.background  = m === 'url'  ? 'var(--bg3)' : 'transparent';
    el('tglUrl').style.color        = m === 'url'  ? 'var(--text)' : 'var(--text3)';
    el('tglFile').style.background  = m === 'file' ? 'var(--bg3)' : 'transparent';
    el('tglFile').style.color       = m === 'file' ? 'var(--text)' : 'var(--text3)';
    el('urlGroup').classList.toggle('hidden',  m === 'file');
    el('fileGroup').classList.toggle('hidden', m === 'url');
  }

  function handleCoverUpload(inp) {
    if (!inp.files || !inp.files[0]) return;
    const reader = new FileReader();
    reader.onload = e => {
      const src = e.target.result;
      const preview = el('coverPreview');
      // Show image inside the preview box
      preview.innerHTML = `<img src="${src}" style="width:100%;height:100%;object-fit:cover;border-radius:10px;">
        <div id="coverPreviewOv" style="position:absolute;inset:0;background:rgba(0,0,0,.5);
          display:flex;align-items:center;justify-content:center;opacity:0;transition:.2s;font-size:18px;">📷</div>`;
      preview.dataset.base64 = src;
      const removeBtn = el('removeCoverBtn');
      if (removeBtn) removeBtn.style.display = 'inline-flex';
    };
    reader.readAsDataURL(inp.files[0]);
  }

  function removeCoverImage() {
    const preview = el('coverPreview');
    if (preview) {
      preview.innerHTML = `💿<div id="coverPreviewOv" style="position:absolute;inset:0;
        background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;
        opacity:0;transition:.2s;font-size:18px;">📷</div>`;
      delete preview.dataset.base64;
    }
    const fileInput = el('coverFile');
    if (fileInput) fileInput.value = '';
    const removeBtn = el('removeCoverBtn');
    if (removeBtn) removeBtn.style.display = 'none';
  }

  async function uploadTrack() {
    const title  = el('songTitle').value.trim();
    const genre  = el('songGenre').value.trim();
    let   url    = '';

    if (!title) { alert('Please name your track.'); return; }
    if (!selectedArtists.length) { alert('Please select at least one artist.'); return; }

    if (uploadMode === 'url') {
      url = el('songURL').value;
      if (!url) { alert('Provide a URL.'); return; }
    } else {
      const f = el('songFile').files[0];
      if (!f) { alert('Choose a file.'); return; }
      url = await fileToBase64(f);
    }

    const id = 'song_' + Date.now();

    songs.push({
      id,
      title,
      url,
      art:        coverArt,                      // cover image
      artists:    [...selectedArtists],
      artist:     selectedArtists[0],
      genre,
      uploadedBy: 'Ericfx',
      uploadedAt: new Date().toLocaleDateString('en-GB', { month:'short', year:'numeric' })
    });

    if (!songStats[id]) songStats[id] = { streams:0, likes:[], comments:[] };
    saveAll();
    renderFeed();
    refreshArtistPicker();

    alert(`🚀 Track is live! (${selectedArtists.length > 1 ? 'Collab: ' + selectedArtists.join(' feat. ') : selectedArtists[0]})`);

    // Reset form
    el('songTitle').value = '';
    el('songURL').value   = '';
    el('songGenre').value = '';
    el('coverURL').value  = '';
    pendingCover = null;
    removeCoverImage();
    selectedArtists = [];
    refreshArtistPickerUI();
  }

  function refreshArtistPicker() {
    const allArtists = [...users.filter(u => u.artist), { username: 'Ericfx', displayName: 'Ericfx', verified: true }];
    renderArtistPickerList(allArtists, '');
    refreshArtistPickerUI();
  }

  function renderArtistPickerList(artistList, query) {
    const container = el('artistPickerList');
    if (!container) return;
    const filtered = artistList.filter(a =>
      a.username.toLowerCase().includes(query.toLowerCase()) ||
      (a.displayName || '').toLowerCase().includes(query.toLowerCase())
    );
    container.innerHTML = filtered.map(a => {
      const chosen = selectedArtists.includes(a.username);
      return `<div class="artist-pick-row ${chosen ? 'chosen' : ''}" onclick="toggleArtistPick('${a.username}')">
        ${avHTML(a, 32, '50%')}
        <div>
          <div style="font-weight:600;font-size:13px;">${safeHtml(a.displayName || a.username)}${badge(a.username)}</div>
          <div style="font-size:11px;color:var(--text3);">@${a.username}</div>
        </div>
        ${chosen ? '<span class="artist-pick-check">✓</span>' : ''}
      </div>`;
    }).join('') || '<p style="font-size:13px;color:var(--text3);padding:8px;">No artists found.</p>';
  }

  function filterArtistPicker(query) {
    const allArtists = [...users.filter(u => u.artist), { username: 'Ericfx', displayName: 'Ericfx', verified: true }];
    renderArtistPickerList(allArtists, query);
  }

  function toggleArtistPick(username) {
    const idx = selectedArtists.indexOf(username);
    if (idx > -1) {
      selectedArtists.splice(idx, 1);
    } else {
      selectedArtists.push(username);
    }
    refreshArtistPickerUI();
    filterArtistPicker((el('artistSearch') || { value: '' }).value);
  }

  function refreshArtistPickerUI() {
    const tagContainer = el('artistPickerSelected');
    if (!tagContainer) return;
    if (!selectedArtists.length) {
      tagContainer.innerHTML = '<span style="font-size:12px;color:var(--text3);">No artists selected yet</span>';
      return;
    }
    tagContainer.innerHTML = selectedArtists.map((a, i) => {
      const label = i === 0 ? a : `feat. ${a}`;
      return `<span class="artist-tag">
        ${label}${badge(a)}
        <button class="artist-tag-remove" onclick="toggleArtistPick('${a}')" title="Remove">×</button>
      </span>`;
    }).join('');
  }

  function refreshArtistDropdown() { refreshArtistPicker(); }
  function renderArtistSel()       { refreshArtistPicker(); }


