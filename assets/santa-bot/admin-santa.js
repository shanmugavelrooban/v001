/* =========================================================
   Blooms & Flame Wax — Admin-Only Santa Notification AI Bot
   • Runs ONLY on admin.html (visible only when Admin Dashboard is unlocked)
   • 100% focused on checking Requirement Notifications & "Remember Me" reminders
   • Live unread badge, proactive reminders, custom timer, Mark Read & Open Tab
   ========================================================= */
(() => {
  "use strict";
  if (!document.body || !document.body.classList.contains("admin-body")) return;
  if (document.getElementById("christmas-santa-widget")) return;

  const ENQUIRIES_KEY = "bfw_enquiries_v1";
  const REMINDER_KEY = "bfw_admin_santa_reminder_v1";

  const scriptUrl = (document.currentScript && document.currentScript.src) || window.location.href;
  const asset = (rel) => new URL(rel, scriptUrl).href;

  const POSES = {
    base: asset("santa-mascot.png"),
    hi: asset("poses/santa-hi.png"),
    jump: asset("poses/santa-jump.png"),
    winkGift: asset("poses/santa-wink-gift.png"),
    dance: asset("poses/santa-dance.png"),
    scroll: asset("poses/santa-scroll.png"),
    party: asset("poses/santa-party.png"),
    walk: asset("santa-walk.gif"),
    cheer: asset("poses/santa-cheer.png"),
    angry: asset("poses/santa-angry.png")
  };
  Object.values(POSES).forEach((src) => { const im = new Image(); im.src = src; });

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dashboardView = document.getElementById("dashboard-view");
  const productModal = document.getElementById("product-modal");
  const securityTab = document.getElementById("tab-security");

  /* ---------------- 1. Notification Data Helpers ---------------- */
  function readNotifications() {
    try {
      const raw = JSON.parse(localStorage.getItem(ENQUIRIES_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (_) {
      return [];
    }
  }

  function saveNotifications(list) {
    try {
      localStorage.setItem(ENQUIRIES_KEY, JSON.stringify(list));
      window.dispatchEvent(new CustomEvent("bfw:notifications-updated"));
    } catch (_) {}
  }

  function isUnread(item) {
    return item && (item.unread === true || (item.unread === undefined && item.status === "New"));
  }

  function getUnreadNotifications() {
    return readNotifications().filter(isUnread);
  }

  function markOneRead(id) {
    const list = readNotifications();
    let changed = false;
    list.forEach((item) => {
      if (item && item.id === id && isUnread(item)) {
        item.unread = false;
        if (item.status === "New") item.status = "Read";
        changed = true;
      }
    });
    if (changed) saveNotifications(list);
    syncUnreadUI(false);
    return changed;
  }

  function markAllRead() {
    const list = readNotifications();
    let count = 0;
    list.forEach((item) => {
      if (isUnread(item)) {
        item.unread = false;
        if (item.status === "New") item.status = "Read";
        count += 1;
      }
    });
    if (count > 0) saveNotifications(list);
    syncUnreadUI(false);
    return count;
  }

  function openNotificationsTab() {
    const tabBtn = document.querySelector('.admin-tab[data-tab="submissions"]');
    if (tabBtn) tabBtn.click();
    const panel = document.getElementById("tab-submissions");
    if (panel) panel.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }

  /* ---------------- 2. Build Admin Santa Widget ---------------- */
  const root = document.createElement("div");
  root.id = "christmas-santa-widget";
  root.classList.add("santa-admin-only");
  root.innerHTML = `
    <div id="christmas-santa-message" role="status" aria-live="polite">
      <span class="santa-msg-text">Checking your Admin notifications...</span>
      <button type="button" class="santa-bubble-cta" data-open-admin-santa>Check Now</button>
    </div>
    <button id="christmas-santa-trigger" type="button" aria-label="Open Admin Santa Notification Reminder">
      <span id="christmas-santa-emotion" aria-hidden="true"></span>
      <span class="santa-admin-badge" id="santa-admin-unread-badge" hidden>0</span>
      <img src="${POSES.walk}" alt="Admin Santa Notification Reminder Bot" />
    </button>`;
  document.body.appendChild(root);

  /* ---------------- 3. Build Admin Santa Notification Panel ---------------- */
  const aiPanel = document.createElement("aside");
  aiPanel.id = "santa-ai-panel";
  aiPanel.setAttribute("role", "dialog");
  aiPanel.setAttribute("aria-label", "Admin Santa Notification Reminder");
  aiPanel.setAttribute("aria-hidden", "true");
  aiPanel.inert = true;
  aiPanel.innerHTML = `
    <div class="santa-ai-header">
      <div class="santa-ai-brand">
        <img class="santa-ai-avatar" id="santa-ai-avatar" src="${POSES.scroll}" alt="Admin Santa Avatar" />
        <div class="santa-ai-title-wrap">
          <h3 class="santa-ai-title">Santa Reminder AI</h3>
          <div class="santa-ai-sub">
            <span class="santa-ai-dot" aria-hidden="true"></span>
            <span id="santa-admin-sub">Admin Notifications Only</span>
          </div>
        </div>
      </div>
      <div class="santa-ai-controls">
        <button type="button" class="santa-ai-icon-btn" id="santa-header-stop" title="Stop or Resume Santa">⏸ Stop</button>
        <button type="button" class="santa-ai-icon-btn santa-ai-close" id="santa-ai-close" aria-label="Close Admin Santa">&times;</button>
      </div>
    </div>
    <div class="santa-ai-messages" id="santa-ai-messages" aria-live="polite"></div>
    <div class="santa-ai-chips" id="santa-ai-chips"></div>
    <form class="santa-ai-form" id="santa-ai-form" autocomplete="off">
      <input type="text" class="santa-ai-input" id="santa-ai-input" placeholder="Check notifications or say 'remind me in 5 min'..." aria-label="Message Admin Santa" maxlength="200" />
      <button type="submit" class="santa-ai-send" aria-label="Send message"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2L11 13"/><path d="M22 2L15 22L11 13L2 9L22 2Z"/></svg></button>
    </form>`;
  document.body.appendChild(aiPanel);

  const santaBtn = root.querySelector("#christmas-santa-trigger");
  const santaImg = santaBtn.querySelector("img");
  const unreadBadge = root.querySelector("#santa-admin-unread-badge");
  const bubble = root.querySelector("#christmas-santa-message");
  const bubbleText = bubble.querySelector(".santa-msg-text");
  const aiAvatar = aiPanel.querySelector("#santa-ai-avatar");
  const aiSub = aiPanel.querySelector("#santa-admin-sub");
  const aiMessages = aiPanel.querySelector("#santa-ai-messages");
  const aiChips = aiPanel.querySelector("#santa-ai-chips");
  const aiForm = aiPanel.querySelector("#santa-ai-form");
  const aiInput = aiPanel.querySelector("#santa-ai-input");
  const aiClose = aiPanel.querySelector("#santa-ai-close");
  const headerStopBtn = aiPanel.querySelector("#santa-header-stop");

  const ADMIN_CHIPS = [
    { label: "Check Unread", query: "Check unread notifications" },
    { label: "Latest Alert", query: "Show latest notification" },
    { label: "Remind Me (5 min)", query: "Remind me in 5 min" },
    { label: "Open Notifications", query: "Open notifications tab" },
    { label: "Mark All Read", query: "Mark all notifications read" }
  ];

  ADMIN_CHIPS.forEach((chip) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "santa-chip";
    btn.textContent = chip.label;
    btn.addEventListener("click", () => handleAdminQuery(chip.query));
    aiChips.appendChild(btn);
  });

  /* ---------------- 4. State, Visibility & Walk Engine ---------------- */
  let isHovering = false;
  let isChatOpen = false;
  let isAngry = false;
  let chatInitialized = false;
  let bubbleTimer, angryTimer, reminderTimeout;
  let lastUnreadCount = -1;
  let recentClicks = [];

  const state = {
    x: 20,
    targetX: 280,
    mode: "walk",
    isStopped: false,
    pauseUntil: 0,
    lastFrame: 0,
    facingRight: true
  };

  function isDashboardUnlocked() {
    if (!dashboardView || dashboardView.hidden) return false;
    if (productModal && !productModal.hidden) return false;
    if (securityTab && securityTab.classList.contains("is-active")) return false;
    return true;
  }

  function syncDashboardVisibility() {
    const unlocked = isDashboardUnlocked();
    root.style.display = unlocked ? "" : "none";
    aiPanel.style.display = unlocked ? "" : "none";
    root.classList.toggle("is-visible", unlocked);
    root.style.pointerEvents = unlocked ? "" : "none";
    if (!unlocked && isChatOpen) closeChat();
    if (unlocked) syncUnreadUI(false);
  }

  function showBubble(text, duration = 4400) {
    if (isChatOpen || !isDashboardUnlocked()) return;
    bubbleText.textContent = text;
    bubble.classList.add("is-open");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      if (!isHovering) bubble.classList.remove("is-open");
    }, duration);
  }

  function syncUnreadUI(announceNew) {
    const unread = getUnreadNotifications();
    const count = unread.length;
    unreadBadge.textContent = count > 99 ? "99+" : String(count);
    unreadBadge.hidden = count === 0;
    aiSub.textContent = count > 0
      ? `${count} Unread Notification${count > 1 ? "s" : ""}`
      : "All Notifications Read";

    if (announceNew && lastUnreadCount >= 0 && count > lastUnreadCount && isDashboardUnlocked()) {
      const latest = unread[0];
      const msg = `New Notification! ${latest.name || "Customer"} enquired about ${latest.product || "Candles"} — tap me to check!`;
      santaImg.src = POSES.winkGift;
      state.pauseUntil = performance.now() + 2200;
      if (isChatOpen) {
        appendMessage("bot", {
          text: msg,
          notifications: [latest],
          actions: [{ label: "Open Notifications Tab", primary: true, onClick: openNotificationsTab }]
        });
      } else {
        showBubble(msg, 5500);
      }
    }
    lastUnreadCount = count;
  }

  /* ---------------- 5. "Remember Me" Reminder Scheduler ---------------- */
  function saveReminder(dueAtMs, note) {
    try {
      localStorage.setItem(REMINDER_KEY, JSON.stringify({ dueAt: dueAtMs, note: note || "" }));
    } catch (_) {}
  }

  function clearSavedReminder() {
    try { localStorage.removeItem(REMINDER_KEY); } catch (_) {}
    clearTimeout(reminderTimeout);
  }

  function scheduleReminder(minutes, note) {
    const mins = Math.max(1, Math.min(180, Number(minutes) || 5));
    const dueAt = Date.now() + mins * 60 * 1000;
    saveReminder(dueAt, note || "Check unread customer notifications");
    armReminderTimer();
    return mins;
  }

  function armReminderTimer() {
    clearTimeout(reminderTimeout);
    let data = null;
    try {
      data = JSON.parse(localStorage.getItem(REMINDER_KEY) || "null");
    } catch (_) {}
    if (!data || !data.dueAt) return;

    const delay = data.dueAt - Date.now();
    const fire = () => {
      clearSavedReminder();
      if (!isDashboardUnlocked()) return;
      const unread = getUnreadNotifications();
      const note = data.note || "Check your Admin notifications";
      const text = unread.length
        ? `Reminder! (${note}) — You still have ${unread.length} unread notification${unread.length > 1 ? "s" : ""} waiting!`
        : `Reminder! (${note}) — Good news, you currently have 0 unread notifications!`;
      santaImg.src = POSES.cheer;
      state.pauseUntil = performance.now() + 3000;
      if (isChatOpen) {
        appendMessage("bot", {
          text,
          notifications: unread.slice(0, 3),
          actions: [
            { label: "Open Notifications Tab", primary: true, onClick: openNotificationsTab },
            { label: "Snooze 5 min", onClick: () => handleAdminQuery("Remind me in 5 min") }
          ]
        });
      } else {
        showBubble(text, 7000);
      }
    };

    if (delay <= 0) setTimeout(fire, 1200);
    else reminderTimeout = setTimeout(fire, delay);
  }

  /* ---------------- 6. Chat UI Renderer ---------------- */
  function appendMessage(role, contentObj) {
    const row = document.createElement("div");
    row.className = `santa-chat-row santa-chat-row--${role}`;
    const msgBubble = document.createElement("div");
    msgBubble.className = "santa-chat-bubble";

    if (typeof contentObj === "string") {
      msgBubble.textContent = contentObj;
    } else {
      const p = document.createElement("div");
      p.textContent = contentObj.text;
      msgBubble.appendChild(p);

      if (Array.isArray(contentObj.notifications) && contentObj.notifications.length) {
        const list = document.createElement("div");
        list.className = "santa-product-list";
        contentObj.notifications.forEach((n) => {
          const card = document.createElement("div");
          card.className = "santa-product-card santa-notif-card";

          const info = document.createElement("div");
          info.className = "santa-product-info";

          const badge = document.createElement("span");
          badge.className = "santa-product-badge";
          badge.textContent = isUnread(n) ? "Unread" : (n.status || "Read");

          const name = document.createElement("span");
          name.className = "santa-product-name";
          name.textContent = `${n.name || "Customer"} — ${n.product || "General Enquiry"}`;

          const desc = document.createElement("span");
          desc.className = "santa-product-desc";
          desc.textContent = n.message || n.phone || n.email || "Tap Open Notifications to inspect.";

          info.appendChild(badge);
          info.appendChild(name);
          info.appendChild(desc);

          const actions = document.createElement("div");
          actions.className = "santa-notif-card-actions";
          if (isUnread(n)) {
            const readBtn = document.createElement("button");
            readBtn.type = "button";
            readBtn.className = "santa-chat-action-btn santa-chat-action-btn--primary";
            readBtn.textContent = "Mark Read";
            readBtn.addEventListener("click", () => {
              markOneRead(n.id);
              badge.textContent = "Read";
              readBtn.remove();
            });
            actions.appendChild(readBtn);
          }

          card.appendChild(info);
          if (actions.childNodes.length) card.appendChild(actions);
          list.appendChild(card);
        });
        msgBubble.appendChild(list);
      }

      if (Array.isArray(contentObj.actions) && contentObj.actions.length) {
        const actWrap = document.createElement("div");
        actWrap.className = "santa-chat-actions";
        contentObj.actions.forEach((act) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `santa-chat-action-btn${act.primary ? " santa-chat-action-btn--primary" : ""}`;
          btn.textContent = act.label;
          btn.addEventListener("click", act.onClick);
          actWrap.appendChild(btn);
        });
        msgBubble.appendChild(actWrap);
      }
    }

    row.appendChild(msgBubble);
    aiMessages.appendChild(row);
    aiMessages.scrollTop = aiMessages.scrollHeight;
  }

  /* ---------------- 7. Admin Notification AI Brain ---------------- */
  function generateAdminReply(rawQuery) {
    const q = (rawQuery || "").trim().toLowerCase();
    const all = readNotifications();
    const unread = all.filter(isUnread);

    if (/\b(sorry|calm down|forgive)\b/.test(q)) {
      calmDownSanta();
      return {
        pose: POSES.party,
        text: "Forgiven! Back to watching your Admin notifications for you."
      };
    }

    if (/\b(mark all|read all|clear unread)\b/.test(q)) {
      const done = markAllRead();
      return {
        pose: POSES.party,
        text: done > 0
          ? `Done! Marked ${done} notification${done > 1 ? "s" : ""} as read. You now have 0 unread notifications.`
          : "All notifications are already read! Nothing left unread."
      };
    }

    if (/\b(open|go to|show tab|view tab)\b/.test(q) && /\b(notif|submission|tab|list)\b/.test(q)) {
      openNotificationsTab();
      return {
        pose: POSES.scroll,
        text: `Opened the Requirement Notifications tab! You currently have ${unread.length} unread out of ${all.length} total notification${all.length === 1 ? "" : "s"}.`
      };
    }

    if (/\b(remind|remember|snooze|alert me|timer)\b/.test(q)) {
      const match = q.match(/(\d+)\s*(min|minute|minutes|m\b)/i);
      const mins = match ? parseInt(match[1], 10) : 5;
      const setMins = scheduleReminder(mins, "Check Admin notifications");
      return {
        pose: POSES.winkGift,
        text: `Got it! I will remember and remind you in ${setMins} minute${setMins === 1 ? "" : "s"} to check your Admin notifications (${unread.length} unread right now).`,
        actions: [
          { label: "Remind in 15 min", onClick: () => handleAdminQuery("Remind me in 15 min") },
          { label: "Cancel Reminder", onClick: () => { clearSavedReminder(); appendMessage("bot", "Reminder cancelled."); } }
        ]
      };
    }

    if (/\b(latest|recent|last|newest)\b/.test(q)) {
      const latest = all[0];
      if (!latest) {
        return {
          pose: POSES.hi,
          text: "You have no customer notifications yet. As soon as a customer submits the Contact form or clicks WhatsApp enquiry, I will alert you here!"
        };
      }
      return {
        pose: POSES.scroll,
        text: `Here is your latest notification (${isUnread(latest) ? "Unread" : latest.status || "Read"}):`,
        notifications: [latest],
        actions: [{ label: "Open Notifications Tab", primary: true, onClick: openNotificationsTab }]
      };
    }

    if (/\b(check|unread|notif|notification|notifications|count|how many|status|pending|new)\b/.test(q)) {
      if (!unread.length) {
        return {
          pose: POSES.cheer,
          text: `All caught up! You have 0 unread notifications (${all.length} total saved). Would you like me to remind you later?`,
          actions: [
            { label: "Remind Me (10 min)", primary: true, onClick: () => handleAdminQuery("Remind me in 10 min") },
            { label: "Open Notifications Tab", onClick: openNotificationsTab }
          ]
        };
      }
      return {
        pose: POSES.scroll,
        text: `Reminder! You have ${unread.length} unread notification${unread.length > 1 ? "s" : ""} waiting:`,
        notifications: unread.slice(0, 4),
        actions: [
          { label: "Open Notifications Tab", primary: true, onClick: openNotificationsTab },
          { label: "Mark All Read", onClick: () => handleAdminQuery("Mark all notifications read") },
          { label: "Remind Me (5 min)", onClick: () => handleAdminQuery("Remind me in 5 min") }
        ]
      };
    }

    if (/\b(hi|hello|hey|how are you)\b/.test(q)) {
      return {
        pose: POSES.hi,
        text: unread.length
          ? `Hello Admin! Quick reminder — you have ${unread.length} unread notification${unread.length > 1 ? "s" : ""} waiting to be checked.`
          : "Hello Admin! Everything is quiet right now — 0 unread notifications. Ask me to check notifications or set a 'remind me' timer anytime!",
        actions: [
          { label: "Check Unread", primary: true, onClick: () => handleAdminQuery("Check unread notifications") },
          { label: "Remind Me (5 min)", onClick: () => handleAdminQuery("Remind me in 5 min") }
        ]
      };
    }

    return {
      pose: POSES.scroll,
      text: `I am your Admin-only Notification Reminder Santa! Right now you have ${unread.length} unread notification${unread.length === 1 ? "" : "s"}. Tap a button below or type 'remind me in 5 min'.`,
      actions: [
        { label: "Check Unread", primary: true, onClick: () => handleAdminQuery("Check unread notifications") },
        { label: "Remind Me (5 min)", onClick: () => handleAdminQuery("Remind me in 5 min") },
        { label: "Open Notifications Tab", onClick: openNotificationsTab }
      ]
    };
  }

  function handleAdminQuery(text) {
    const clean = (text || "").trim();
    if (!clean) return;
    if (!isChatOpen) openChat();
    appendMessage("user", clean);
    setTimeout(() => {
      const reply = generateAdminReply(clean);
      if (reply.pose) aiAvatar.src = reply.pose;
      appendMessage("bot", reply);
    }, 220);
  }

  /* ---------------- 8. Open / Close / Angry Over-Click ---------------- */
  function openChat() {
    if (!isDashboardUnlocked()) return;
    isChatOpen = true;
    bubble.classList.remove("is-open");
    aiPanel.inert = false;
    aiPanel.classList.add("is-open");
    aiPanel.setAttribute("aria-hidden", "false");
    root.style.setProperty("--santa-flip", "1");
    santaImg.src = POSES.scroll;

    if (!chatInitialized) {
      chatInitialized = true;
      const unread = getUnreadNotifications();
      appendMessage("bot", {
        text: unread.length
          ? `Welcome Admin! Reminder: you have ${unread.length} unread customer notification${unread.length > 1 ? "s" : ""} waiting.`
          : "Welcome Admin! I am your Santa Notification Reminder AI. You currently have 0 unread notifications.",
        notifications: unread.slice(0, 3),
        actions: [
          { label: "Open Notifications Tab", primary: true, onClick: openNotificationsTab },
          { label: "Remind Me (5 min)", onClick: () => handleAdminQuery("Remind me in 5 min") }
        ]
      });
    }
    setTimeout(() => aiInput.focus(), 180);
  }

  function closeChat() {
    isChatOpen = false;
    if (document.activeElement && aiPanel.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    aiPanel.inert = true;
    aiPanel.classList.remove("is-open");
    aiPanel.setAttribute("aria-hidden", "true");
    state.pauseUntil = 0;
    if (!isAngry) {
      santaImg.src = state.isStopped ? POSES.base : (reduceMotion ? POSES.hi : POSES.walk);
    }
  }

  function calmDownSanta() {
    isAngry = false;
    clearTimeout(angryTimer);
    root.classList.remove("is-angry");
    aiPanel.classList.remove("is-angry");
    recentClicks = [];
    aiAvatar.src = POSES.scroll;
    santaImg.src = isChatOpen ? POSES.scroll : (state.isStopped ? POSES.base : POSES.walk);
  }

  function triggerAngrySanta() {
    isAngry = true;
    root.classList.remove("is-walking", "is-running");
    root.classList.add("is-angry");
    aiPanel.classList.add("is-angry");
    santaImg.src = POSES.angry;
    aiAvatar.src = POSES.angry;
    state.pauseUntil = performance.now() + 4200;
    const unread = getUnreadNotifications().length;
    const msg = unread
      ? `GRRR! Stop over-clicking me and check your ${unread} unread notification${unread > 1 ? "s" : ""}!`
      : "GRRR! Easy on the clicks, Admin! I am watching your notifications!";
    if (isChatOpen) appendMessage("bot", msg);
    else showBubble(msg, 4000);
    clearTimeout(angryTimer);
    angryTimer = setTimeout(calmDownSanta, 4200);
  }

  /* ---------------- 9. Walk Loop & Events ---------------- */
  function getBounds() {
    const pad = window.innerWidth <= 600 ? 10 : 18;
    const width = window.innerWidth <= 600 ? 96 : 118;
    return { minX: pad, maxX: Math.max(pad + 60, window.innerWidth - width - pad) };
  }

  function pickNextDestination() {
    const { minX, maxX } = getBounds();
    const mid = minX + (maxX - minX) * 0.5;
    state.targetX = state.x < mid
      ? Math.round(mid + Math.random() * (maxX - mid - 20))
      : Math.round(minX + Math.random() * (mid - minX - 20));
  }

  function startLoop() {
    const { minX, maxX } = getBounds();
    state.x = minX;
    state.targetX = Math.min(maxX, Math.round(window.innerWidth * 0.72));
    root.style.setProperty("--santa-x", `${state.x}px`);
    syncDashboardVisibility();
    armReminderTimer();

    // Proactive periodic reminder if unread notifications are waiting
    setInterval(() => {
      if (!isDashboardUnlocked() || isChatOpen || isAngry) return;
      const unread = getUnreadNotifications();
      if (unread.length > 0) {
        showBubble(`Reminder! ${unread.length} unread notification${unread.length > 1 ? "s" : ""} waiting — tap me!`, 4600);
      }
    }, 35000);

    if (reduceMotion) {
      santaImg.src = POSES.scroll;
      return;
    }

    function tick(now) {
      if (!state.lastFrame) state.lastFrame = now;
      const dt = Math.min(0.05, (now - state.lastFrame) / 1000);
      state.lastFrame = now;

      const paused = !isDashboardUnlocked() || state.isStopped || isHovering || isChatOpen || isAngry || document.hidden;
      if (!paused && now >= state.pauseUntil) {
        const diff = state.targetX - state.x;
        const dist = Math.abs(diff);
        if (dist <= 4) {
          pickNextDestination();
          state.pauseUntil = now + 1400;
        } else {
          const dir = diff > 0 ? 1 : -1;
          state.facingRight = dir > 0;
          state.x += dir * Math.min(dist, 64 * dt);
          root.style.setProperty("--santa-x", `${state.x.toFixed(1)}px`);
          root.style.setProperty("--santa-flip", state.facingRight ? "1" : "-1");
          if (santaImg.src !== POSES.walk) santaImg.src = POSES.walk;
          root.classList.add("is-walking");
        }
      } else {
        root.classList.remove("is-walking");
      }
      window.requestAnimationFrame(tick);
    }
    window.requestAnimationFrame(tick);
  }

  root.addEventListener("mouseenter", () => {
    isHovering = true;
    root.style.setProperty("--santa-flip", "1");
    if (!isChatOpen && !isAngry && isDashboardUnlocked()) {
      santaImg.src = POSES.scroll;
      const count = getUnreadNotifications().length;
      showBubble(
        count > 0
          ? `Reminder: ${count} unread notification${count > 1 ? "s" : ""} waiting!`
          : "All caught up! 0 unread notifications.",
        3200
      );
    }
  });

  root.addEventListener("mouseleave", () => {
    isHovering = false;
    if (!isChatOpen && !isAngry && !reduceMotion) {
      santaImg.src = state.isStopped ? POSES.base : POSES.walk;
    }
  });

  santaBtn.addEventListener("click", () => {
    const now = Date.now();
    recentClicks = recentClicks.filter((t) => now - t < 3500);
    recentClicks.push(now);
    if (recentClicks.length >= 4) {
      triggerAngrySanta();
      return;
    }
    if (isChatOpen) closeChat();
    else openChat();
  });

  root.querySelector("[data-open-admin-santa]").addEventListener("click", (e) => {
    e.stopPropagation();
    openChat();
  });

  aiClose.addEventListener("click", closeChat);
  headerStopBtn.addEventListener("click", () => {
    state.isStopped = !state.isStopped;
    headerStopBtn.textContent = state.isStopped ? "▶ Play" : "⏸ Stop";
    if (state.isStopped) santaImg.src = POSES.base;
    else if (!isChatOpen && !reduceMotion) santaImg.src = POSES.walk;
  });

  aiForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = aiInput.value;
    aiInput.value = "";
    handleAdminQuery(val);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isChatOpen) closeChat();
  });

  // Watch #dashboard-view, #product-modal, and #tab-security so Santa hides on Add/Edit Product & Admin Name/Password Change views
  if (dashboardView) {
    new MutationObserver(syncDashboardVisibility).observe(dashboardView, { attributes: true, attributeFilter: ["hidden"] });
  }
  if (productModal) {
    new MutationObserver(syncDashboardVisibility).observe(productModal, { attributes: true, attributeFilter: ["hidden"] });
  }
  if (securityTab) {
    new MutationObserver(syncDashboardVisibility).observe(securityTab, { attributes: true, attributeFilter: ["class"] });
  }
  window.addEventListener("storage", (e) => {
    if (e.key === ENQUIRIES_KEY) syncUnreadUI(true);
  });
  window.addEventListener("bfw:notifications-updated", () => syncUnreadUI(false));
  window.addEventListener("bfw:admin-notif-synced", () => syncUnreadUI(false));

  startLoop();
  // First gentle reminder 2.2s after dashboard opens if unread notifications exist
  setTimeout(() => {
    if (isDashboardUnlocked() && !isChatOpen) {
      const count = getUnreadNotifications().length;
      if (count > 0) {
        showBubble(`Welcome Admin! You have ${count} unread notification${count > 1 ? "s" : ""} — tap me to review!`, 5200);
      }
    }
  }, 2200);
})();
