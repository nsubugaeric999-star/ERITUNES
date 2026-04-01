  //  DMs — Full Messenger Layout
  // =================================================

  function buildConvoKey(a, b) { return [a, b].sort().join('::'); }

  // Open a DM with a specific user and navigate to the messages page
  function openDMWith(username) {
    dmPartner = username;
    pg('dms');
    renderDMSidebar();
    renderDMChat();
  }

  // Smart message start — sends request if not already connected
  function startConversation(username) {
    if (!currentUser || username === currentUser.username) return;
    const convoKey = buildConvoKey(currentUser.username, username);
    const hasMessages = messages[convoKey] && messages[convoKey].length > 0;
    const theyFollowMe = (follows[username] || []).includes(currentUser.username);
    const iFollowThem  = (follows[currentUser.username] || []).includes(username);
    // Allow DM if: mutual follow, or existing convo, or accepted request
    if (hasMessages || theyFollowMe || iFollowThem) {
      openDMWith(username);
    } else {
      // Send a message request
      if (confirm(`Send a message request to @${username}?`)) {
        sendMessageRequest(username);
      }
    }
  }

  // Get the preview text for a conversation (last message snippet)
  function getConvoPreview(key) {
    const msgs = messages[key] || [];
    if (!msgs.length) return 'No messages yet';
    const last = msgs[msgs.length - 1];
    const prefix = last.from === currentUser.username ? 'You: ' : '';
    const text = last.text.length > 35 ? last.text.slice(0, 35) + '…' : last.text;
    return prefix + text;
  }

  // Get last message time for sidebar
  function getConvoTime(key) {
    const msgs = messages[key] || [];
    if (!msgs.length) return '';
    return msgs[msgs.length - 1].time || '';
  }

  // Filter sidebar by search query
  function filterDMSidebar(query) {
    renderDMSidebar(query);
  }

  // Build avatar element for DM sidebar/chat (compact)
  function dmAvatar(user, size = 42) {
    const init = ((user && (user.displayName || user.username)) || '?')[0].toUpperCase();
    const style = `width:${size}px;height:${size}px;border-radius:50%;overflow:hidden;
      background:linear-gradient(135deg,var(--green),var(--blue));
      display:flex;align-items:center;justify-content:center;
      font-size:${Math.round(size * 0.38)}px;font-weight:800;color:#000;flex-shrink:0;`;
    if (user && user.avatar) {
      return `<div style="${style}"><img src="${user.avatar}" style="width:100%;height:100%;object-fit:cover;"></div>`;
    }
    return `<div style="${style}">${init}</div>`;
  }

  function renderDMSidebar(searchQuery = '') {
    const keys     = Object.keys(messages).filter(k => k.includes(currentUser.username));
    const contacts = keys.map(k => k.split('::').find(n => n !== currentUser.username)).filter(Boolean);

    // Always include dmPartner at top if not already there
    if (dmPartner && !contacts.includes(dmPartner)) contacts.unshift(dmPartner);

    // Sort by last message time (most recent first)
    contacts.sort((a, b) => {
      const keyA = buildConvoKey(currentUser.username, a);
      const keyB = buildConvoKey(currentUser.username, b);
      const msgsA = messages[keyA] || [];
      const msgsB = messages[keyB] || [];
      return msgsB.length - msgsA.length;
    });

    // Apply search filter
    const filtered = searchQuery
      ? contacts.filter(name => name.toLowerCase().includes(searchQuery.toLowerCase()))
      : contacts;

    const container = el('dmConvos');
    if (!container) return;

    if (!filtered.length) {
      container.innerHTML = `<div style="padding:20px 10px;text-align:center;color:var(--text3);font-size:13px;">
        ${searchQuery ? "No conversations match." : "No messages yet. Go to someone's profile and tap Message."}
      </div>`;
      return;
    }

    container.innerHTML = filtered.map(name => {
      const u       = findUser(name) || { username: name, displayName: name, avatar: null };
      const key     = buildConvoKey(currentUser.username, name);
      const preview = getConvoPreview(key);
      const time    = getConvoTime(key);
      const active  = dmPartner === name;

      return `<div class="dm-convo-item ${active ? 'active' : ''}"
          onclick="dmPartner='${name}'; renderDMChat(); renderDMSidebar();">
        <div class="dm-convo-av">
          <div class="dm-convo-av-img">
            ${u.avatar ? `<img src="${u.avatar}">` : (u.displayName || name)[0].toUpperCase()}
          </div>
          <span class="dm-convo-dot">${onlineDot(name)}</span>
        </div>
        <div class="dm-convo-info">
          <div class="dm-convo-name">${safeHtml(u.displayName || name)}${badge(name)}</div>
          <div class="dm-convo-preview">${safeHtml(preview)}</div>
        </div>
        <div class="dm-convo-time">${time}</div>
      </div>`;
    }).join('');
  }

  function renderDMChat() {
    const chatArea = el('dmChatArea');
    if (!chatArea) return;

    if (!dmPartner) {
      chatArea.innerHTML = `
        <div class="dm-empty">
          <div class="dm-empty-icon">💬</div>
          <div class="dm-empty-title">Your messages</div>
          <div class="dm-empty-sub">Select a conversation on the left or go to someone's profile and tap Message.</div>
        </div>`;
      return;
    }

    const key      = buildConvoKey(currentUser.username, dmPartner);
    const msgs     = messages[key] || [];
    const partner  = findUser(dmPartner) || { username: dmPartner, displayName: dmPartner, avatar: null };
    const meUser   = currentUser;

    // Group messages: show avatar only on first in a sequence from same sender
    let bubbleHtml = '';
    let lastSender = null;
    let lastDate   = null;

    msgs.forEach((m, i) => {
      const isSent     = m.from === meUser.username;
      const senderUser = isSent ? meUser : partner;
      const isFirstInGroup = m.from !== lastSender;
      const nextMsg    = msgs[i + 1];
      const isLastInGroup = !nextMsg || nextMsg.from !== m.from;

      // Date divider
      if (m.date && m.date !== lastDate) {
        bubbleHtml += `<div class="dm-date-divider">${safeHtml(m.date)}</div>`;
        lastDate = m.date;
      }

      // Show sender name only for received messages, first in group
      const nameLabel = !isSent && isFirstInGroup
        ? `<div style="font-size:11px;font-weight:600;color:var(--text3);margin-bottom:3px;margin-left:36px;">${safeHtml(partner.displayName || dmPartner)}</div>`
        : '';

      // Avatar: show on last message in group (received only), hidden placeholder otherwise
      const avatarEl = !isSent
        ? (isLastInGroup
            ? `<div class="dm-bubble-av">${partner.avatar ? `<img src="${partner.avatar}">` : (partner.displayName || dmPartner)[0].toUpperCase()}</div>`
            : `<div class="dm-bubble-av hidden-av"></div>`)
        : '';

      bubbleHtml += `
        ${nameLabel}
        <div class="dm-bubble-wrap ${isSent ? 'sent' : 'recv'}">
          ${avatarEl}
          <div>
            <div class="dm-bubble ${isSent ? 'sent' : 'recv'}">${safeHtml(m.text)}</div>
            ${isLastInGroup ? `<div class="dm-bubble-time">${m.time}</div>` : ''}
          </div>
        </div>`;

      lastSender = m.from;
    });

    chatArea.innerHTML = `
      <!-- Chat Header -->
      <div class="dm-chat-header">
        <div class="dm-chat-header-av">
          ${partner.avatar ? `<img src="${partner.avatar}">` : (partner.displayName || dmPartner)[0].toUpperCase()}
        </div>
        <div style="flex:1;min-width:0;">
          <div class="dm-chat-header-name">
            ${safeHtml(partner.displayName || dmPartner)}${badge(dmPartner)}
          </div>
          <div class="dm-chat-header-status">
            ${isOnline(dmPartner)
              ? '<span style="color:#22c55e;">● Active now</span>'
              : '<span>● Offline</span>'}
          </div>
        </div>
        <button class="btn btn-ghost btn-sm follow-btn" onclick="openPublicProfile('${dmPartner}')" style="flex-shrink:0;">View Profile</button>
      </div>

      <!-- Messages -->
      <div class="dm-messages" id="dmMsgs">
        ${msgs.length ? bubbleHtml
          : `<div class="dm-empty">
               <div class="dm-empty-icon">👋</div>
               <div class="dm-empty-title">Say hello!</div>
               <div class="dm-empty-sub">You haven't messaged ${safeHtml(partner.displayName || dmPartner)} yet. Send a message to start the conversation.</div>
             </div>`}
      </div>

      <!-- Input Bar -->
      <div class="dm-input-bar">
        <input id="dmIn" class="dm-input" placeholder="Message ${safeHtml(partner.displayName || dmPartner)}…"
          onkeydown="if(event.key==='Enter' && !event.shiftKey){event.preventDefault();sendDM();}">
        <button class="dm-send-btn" onclick="sendDM()" id="dmSendBtn">➤</button>
      </div>`;

    // Scroll to bottom
    const msgBox = el('dmMsgs');
    if (msgBox) msgBox.scrollTop = msgBox.scrollHeight;

    // Focus input
    setTimeout(() => { const inp = el('dmIn'); if (inp) inp.focus(); }, 50);
  }

  function sendDM() {
    const inp  = el('dmIn');
    const text = inp ? inp.value.trim() : '';
    if (!text || !dmPartner) return;

    const key = buildConvoKey(currentUser.username, dmPartner);
    if (!messages[key]) messages[key] = [];

    messages[key].push({
      from: currentUser.username,
      to:   dmPartner,
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      date: new Date().toLocaleDateString('en-GB', { weekday: 'short', month: 'short', day: 'numeric' })
    });

    saveAll();
    if (inp) inp.value = '';
    renderDMChat();
    renderDMSidebar();
    refreshUnreadBadge();
  }

  function renderDMList() { renderDMSidebar(); }

  // =================================================
