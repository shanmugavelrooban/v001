/* =========================================================
   Blooms & Flame Wax — New 3D Canvas Admin Santa Reminder AI (admin-santa.js)
   • Replaces old PNG mascot with new 3D Canvas Chibi Santa Robot (Santa Hat + Snowflake Scarf)
   • Admin-Only Notification Reminder AI (unread badge, live alerts, Remind Me timer, Mark Read)
   • Sits on top border of open chat box, supports hover Love, Drag-to-Move, Over-Click Angry & Go Home
   • Automatically hides on Sign-In, Add/Edit Product modal, and Admin ID & Password Change tab
   ========================================================= */
(() => {
  "use strict";
  if (!document.body || !document.body.classList.contains("admin-body")) return;
  if (document.getElementById("bfw-lexa-canvas") || document.getElementById("santa-ai-panel")) return;

  const ENQUIRIES_KEY = "bfw_enquiries_v1";
  const REMINDER_KEY = "bfw_admin_santa_reminder_v1";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const dashboardView = document.getElementById("dashboard-view");
  const productModal = document.getElementById("product-modal");
  const securityTab = document.getElementById("tab-security");

  const EMOTION_COLORS = {
    idle: "#00d8ff",
    happy: "#00d8ff",
    excited: "#facc15",
    love: "#ff4da6",
    thinking: "#a78bfa",
    angry: "#ff2438",
    goodbye: "#34d399",
    thanks: "#fb923c",
    surprise: "#f43f5e",
    cool: "#38bdf8",
    shy: "#f472b6",
    sad: "#60a5fa",
    frozen: "#7ee8ff",
    sleepy: "#818cf8"
  };

  /* ---------------- 1. Live Cloud Notification State Helpers ---------------- */
  function readNotifications() {
    if (window.BFW_ADMIN_STATE && Array.isArray(window.BFW_ADMIN_STATE.submissions)) {
      return window.BFW_ADMIN_STATE.submissions;
    }
    return [];
  }

  function saveNotifications(list) {
    try {
      if (window.BFW_ADMIN_STATE) window.BFW_ADMIN_STATE.submissions = list;
      const token = sessionStorage.getItem("bfw_admin_jws") || "";
      if (window.BFW_CLOUD && token) {
        list.forEach((item) => {
          if (item && item.id && item._syncRead) {
            delete item._syncRead;
            window.BFW_CLOUD.post({ action: "updateSubmissionStatus", token, id: item.id, status: item.status || "Read" }).catch(() => {});
          }
        });
      }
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
        item._syncRead = true;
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
        item._syncRead = true;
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

  /* ---------------- 2. Build 3D Canvas + Hit Target + Red Unread Badge + Bubble ---------------- */
  const canvas = document.createElement("canvas");
  canvas.id = "bfw-lexa-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  const botHit = document.createElement("button");
  botHit.id = "bfw-lexa-hit";
  botHit.type = "button";
  botHit.setAttribute("aria-label", "Open Admin Santa Notification Reminder");
  botHit.innerHTML = `<span class="santa-admin-badge" id="santa-admin-unread-badge" hidden>0</span>`;
  document.body.appendChild(botHit);
  const unreadBadge = botHit.querySelector("#santa-admin-unread-badge");

  const bubble = document.createElement("div");
  bubble.id = "bfw-lexa-bubble";
  bubble.setAttribute("role", "status");
  bubble.setAttribute("aria-live", "polite");
  bubble.innerHTML = `
    <span class="santa-msg-text">Checking your Admin notifications...</span>
    <div class="lexa-bubble-actions" id="lexa-bubble-actions" hidden>
      <button type="button" class="lexa-bubble-btn lexa-bubble-btn--yes" id="lexa-open-yes">Yes</button>
      <button type="button" class="lexa-bubble-btn lexa-bubble-btn--no" id="lexa-open-no">No</button>
    </div>`;
  document.body.appendChild(bubble);
  const bubbleText = bubble.querySelector(".santa-msg-text");
  const bubbleActions = bubble.querySelector("#lexa-bubble-actions");
  const openYesBtn = bubble.querySelector("#lexa-open-yes");
  const openNoBtn = bubble.querySelector("#lexa-open-no");

  /* ---------------- 3. Build Monochrome Admin Reminder Chat Panel ---------------- */
  const aiPanel = document.createElement("aside");
  aiPanel.id = "santa-ai-panel";
  aiPanel.setAttribute("role", "dialog");
  aiPanel.setAttribute("aria-label", "Admin Santa Notification Reminder");
  aiPanel.setAttribute("aria-hidden", "true");
  aiPanel.inert = true;
  aiPanel.innerHTML = `
    <div class="santa-ai-header">
      <div class="santa-ai-brand">
        <canvas class="lexa-avatar-canvas" id="lexa-avatar-canvas" width="84" height="84" aria-hidden="true"></canvas>
        <div class="santa-ai-title-wrap">
          <h3 class="santa-ai-title">Santa Reminder AI</h3>
          <div class="santa-ai-sub">
            <span class="santa-ai-dot" aria-hidden="true"></span>
            <span id="santa-admin-sub">Admin Notifications Only</span>
          </div>
        </div>
      </div>
      <div class="santa-ai-controls">
        <button type="button" class="santa-ai-icon-btn" id="lexa-move-lock" title="Pin or unpin bot">Don't Move</button>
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

  const avatarCanvas = aiPanel.querySelector("#lexa-avatar-canvas");
  const avatarCtx = avatarCanvas.getContext("2d");
  const aiSub = aiPanel.querySelector("#santa-admin-sub");
  const aiMessages = aiPanel.querySelector("#santa-ai-messages");
  const aiChips = aiPanel.querySelector("#santa-ai-chips");
  const aiForm = aiPanel.querySelector("#santa-ai-form");
  const aiInput = aiPanel.querySelector("#santa-ai-input");
  const aiClose = aiPanel.querySelector("#santa-ai-close");
  const moveLockBtn = aiPanel.querySelector("#lexa-move-lock");

  [
    { label: "Check Unread", query: "Check unread notifications" },
    { label: "Latest Alert", query: "Show latest notification" },
    { label: "Remind Me (5 min)", query: "Remind me in 5 min" },
    { label: "Open Notifications", query: "Open notifications tab" },
    { label: "Mark All Read", query: "Mark all notifications read" }
  ].forEach((chip) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "santa-chip";
    btn.textContent = chip.label;
    btn.addEventListener("click", () => handleAdminQuery(chip.query));
    aiChips.appendChild(btn);
  });

  /* ---------------- 4. State & Visibility ---------------- */
  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let isChatOpen = false;
  let chatInitialized = false;
  let lastUnreadCount = -1;
  let bubbleTimer, emotionTimer, reminderTimeout;

  const state = {
    emotion: "idle",
    moveLocked: false,
    isDragging: false,
    dragPointerId: null,
    dragStartX: 0,
    dragStartY: 0,
    dragOffsetX: 0,
    dragOffsetY: 0,
    dragMoved: false,
    customX: null,
    customY: null,
    mouseX: width * 0.5,
    mouseY: height * 0.5,
    squish: 0,
    clickTimestamps: [],
    botScreenX: width - 90,
    botScreenY: height - 30,
    botScale: 0.58
  };

  const particles = [];
  function spawnParticles(emo) {
    if (reduceMotion) return;
    const ox = state.botScreenX;
    const oy = state.botScreenY - 72 * state.botScale;
    const palette =
      emo === "angry" ? ["#ff1e38", "#ff6b00", "#fef08a"]
      : emo === "frozen" ? ["#e0f7ff", "#7ee8ff", "#38bdf8", "#ffffff"]
      : emo === "love" || emo === "shy" ? ["#ff4da6", "#f472b6", "#fbcfe8"]
      : emo === "sad" ? ["#60a5fa", "#93c5fd", "#bae6fd"]
      : ["#22d3ee", "#facc15", "#f472b6"];
    const count = emo === "frozen" ? 18 : 14;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 65 + Math.random() * 120;
      particles.push({
        x: ox, y: oy,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 70,
        size: 4 + Math.random() * 4,
        color: palette[i % palette.length],
        shape: emo === "frozen" ? "crystal" : (emo === "love" || emo === "shy" ? "heart" : (emo === "excited" ? "star" : "confetti")),
        rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 9,
        life: 0, maxLife: 0.85 + Math.random() * 0.45
      });
    }
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize, { passive: true });
  resize();

  function isDashboardUnlocked() {
    if (!dashboardView || dashboardView.hidden) return false;
    if (productModal && !productModal.hidden) return false;
    if (securityTab && securityTab.classList.contains("is-active")) return false;
    return true;
  }

  function syncDashboardVisibility() {
    const visible = isDashboardUnlocked();
    canvas.style.display = visible ? "" : "none";
    botHit.style.display = visible ? "" : "none";
    bubble.style.display = visible ? "" : "none";
    aiPanel.style.display = visible ? "" : "none";
    canvas.classList.toggle("is-visible", visible);
    botHit.classList.toggle("is-visible", visible);
    if (!visible && isChatOpen) closeChat();
    if (!visible) bubble.classList.remove("is-open");
    if (visible) syncUnreadUI(false);
  }

  function showBubble(text, angry = false, duration = 4200, showPromptActions = false) {
    if (!text || isChatOpen || !isDashboardUnlocked()) {
      bubble.classList.remove("is-open");
      if (bubbleActions) bubbleActions.hidden = true;
      return;
    }
    bubbleText.textContent = text;
    if (bubbleActions) bubbleActions.hidden = !showPromptActions;
    bubble.classList.toggle("is-angry", Boolean(angry));
    bubble.classList.add("is-open");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      bubble.classList.remove("is-open");
      if (bubbleActions) bubbleActions.hidden = true;
    }, duration);
  }

  function showOpenChatPrompt() {
    setEmotion("happy", undefined, 4500);
    showBubble("Do you want to open Admin Reminder Chat?", false, 8500, true);
  }

  function setEmotion(emo, bubbleMsg, duration = 4600) {
    state.emotion = emo;
    aiPanel.classList.toggle("is-angry", emo === "angry");
    if (bubbleMsg) showBubble(bubbleMsg, emo === "angry", duration);
    if (["angry", "frozen", "love", "sad", "excited", "happy", "thanks", "shy"].includes(emo)) {
      spawnParticles(emo);
    }
    clearTimeout(emotionTimer);
    if (emo !== "idle") {
      emotionTimer = setTimeout(() => {
        state.emotion = "idle";
        aiPanel.classList.remove("is-angry");
      }, duration);
    }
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
      setEmotion("surprise", isChatOpen ? undefined : msg, 5200);
      if (isChatOpen) {
        appendMessage("bot", {
          text: msg,
          notifications: [latest],
          actions: [{ label: "Open Notifications Tab", primary: true, onClick: openNotificationsTab }]
        });
      }
    }
    lastUnreadCount = count;
  }

  /* ---------------- 5. Persistent "Remember Me" Reminder Timer ---------------- */
  function saveReminder(dueAtMs, note) {
    try { localStorage.setItem(REMINDER_KEY, JSON.stringify({ dueAt: dueAtMs, note: note || "" })); } catch (_) {}
  }
  function clearSavedReminder() {
    try { localStorage.removeItem(REMINDER_KEY); } catch (_) {}
    clearTimeout(reminderTimeout);
  }
  function scheduleReminder(minutes, note) {
    const mins = Math.max(1, Math.min(180, Number(minutes) || 5));
    saveReminder(Date.now() + mins * 60 * 1000, note || "Check unread customer notifications");
    armReminderTimer();
    return mins;
  }
  function armReminderTimer() {
    clearTimeout(reminderTimeout);
    let data = null;
    try { data = JSON.parse(localStorage.getItem(REMINDER_KEY) || "null"); } catch (_) {}
    if (!data || !data.dueAt) return;
    const delay = data.dueAt - Date.now();
    const fire = () => {
      clearSavedReminder();
      if (!isDashboardUnlocked()) return;
      const unread = getUnreadNotifications();
      const text = unread.length
        ? `Reminder! You still have ${unread.length} unread notification${unread.length > 1 ? "s" : ""} waiting!`
        : "Reminder! Good news — you currently have 0 unread notifications!";
      setEmotion("excited", isChatOpen ? undefined : text, 6500);
      if (isChatOpen) {
        appendMessage("bot", {
          text,
          notifications: unread.slice(0, 3),
          actions: [
            { label: "Open Notifications Tab", primary: true, onClick: openNotificationsTab },
            { label: "Snooze 5 min", onClick: () => handleAdminQuery("Remind me in 5 min") }
          ]
        });
      }
    };
    if (delay <= 0) setTimeout(fire, 1200);
    else reminderTimeout = setTimeout(fire, delay);
  }

  /* ---------------- 6. Chat Messages & Admin Notification Brain ---------------- */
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
          card.appendChild(info);

          if (isUnread(n)) {
            const act = document.createElement("div");
            act.className = "santa-notif-card-actions";
            const readBtn = document.createElement("button");
            readBtn.type = "button";
            readBtn.className = "santa-chat-action-btn santa-chat-action-btn--primary";
            readBtn.textContent = "Mark Read";
            readBtn.addEventListener("click", () => {
              markOneRead(n.id);
              badge.textContent = "Read";
              readBtn.remove();
            });
            act.appendChild(readBtn);
            card.appendChild(act);
          }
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

  function generateAdminReply(rawQuery) {
    const q = (rawQuery || "").trim().toLowerCase();
    const all = readNotifications();
    const unread = all.filter(isUnread);

    if (/\b(angry|mad|grumpy|fight)\b/.test(q)) {
      return {
        emotion: "angry",
        text: "GRRR!! Angry red eyes mode activated! Say 'sorry' or 'love' to calm me down!",
        actions: [{ label: "Sorry!", primary: true, onClick: () => handleAdminQuery("sorry") }]
      };
    }
    if (/\b(cold|freeze|frozen|ice|crystal|frost|brrr)\b/.test(q)) {
      return {
        emotion: "frozen",
        text: "Brrr!! Cold crystal freeze! I am frozen inside an ice crystal! Tap below or type 'warm' to melt the ice!",
        actions: [{ label: "Melt Ice!", primary: true, onClick: () => handleAdminQuery("warm melt") }]
      };
    }
    if (/\b(warm|melt|fire|heat|unfreeze)\b/.test(q)) {
      return { emotion: "happy", text: "Phew! Warmed up and ready to watch your Admin notifications!" };
    }
    if (/\b(cool|shades|sunglasses)\b/.test(q)) {
      return { emotion: "cool", text: "Looking cool, Admin! All notifications under control." };
    }
    if (/\b(love|cute|heart|beautiful|nice|awesome|wow)\b/.test(q)) {
      return { emotion: "love", text: "Aww, sending you a glowing heart, Admin! Always happy to keep your notifications organized." };
    }
    if (/\b(cry|crying|tears|sad|upset|hurt)\b/.test(q)) {
      return {
        emotion: "sad",
        text: "Aww... *sniff* feeling a little teary! Cheer me up with 'love' or check your notifications!",
        actions: [{ label: "Send Love", primary: true, onClick: () => handleAdminQuery("love") }]
      };
    }
    if (/\b(tired|sleepy|nap|zzz)\b/.test(q)) {
      return { emotion: "sleepy", text: "Zzz... Taking a tiny nap, Admin — I will wake up if a new notification arrives!" };
    }
    if (/\b(sorry|calm down|forgive)\b/.test(q)) {
      state.clickTimestamps = [];
      return { emotion: "happy", text: "Forgiven! Back to watching your Admin notifications for you." };
    }
    if (/\b(mark all|read all|clear unread)\b/.test(q)) {
      const done = markAllRead();
      return {
        emotion: "thanks",
        text: done > 0 ? `Done! Marked ${done} notification${done > 1 ? "s" : ""} as read. You now have 0 unread.` : "All notifications are already read!"
      };
    }
    if (/\b(open|go to|show tab|view tab)\b/.test(q) && /\b(notif|submission|tab|list)\b/.test(q)) {
      openNotificationsTab();
      return { emotion: "happy", text: `Opened Requirement Notifications! You have ${unread.length} unread out of ${all.length} total.` };
    }
    if (/\b(remind|remember|snooze|alert me|timer)\b/.test(q)) {
      const match = q.match(/(\d+)\s*(min|minute|minutes|m\b)/i);
      const mins = scheduleReminder(match ? parseInt(match[1], 10) : 5, "Check Admin notifications");
      return {
        emotion: "excited",
        text: `Got it! I will remind you in ${mins} minute${mins === 1 ? "" : "s"} to check your Admin notifications (${unread.length} unread right now).`,
        actions: [
          { label: "Remind in 15 min", onClick: () => handleAdminQuery("Remind me in 15 min") },
          { label: "Cancel Reminder", onClick: () => { clearSavedReminder(); appendMessage("bot", "Reminder cancelled."); } }
        ]
      };
    }
    if (/\b(latest|recent|last|newest)\b/.test(q)) {
      const latest = all[0];
      if (!latest) return { emotion: "happy", text: "No customer notifications yet. I will alert you as soon as a new enquiry arrives!" };
      return {
        emotion: "surprise",
        text: `Latest notification (${isUnread(latest) ? "Unread" : latest.status || "Read"}):`,
        notifications: [latest],
        actions: [{ label: "Open Notifications Tab", primary: true, onClick: openNotificationsTab }]
      };
    }
    if (/\b(check|unread|notif|notification|notifications|count|how many|status|pending|new)\b/.test(q)) {
      if (!unread.length) {
        return {
          emotion: "happy",
          text: `All caught up! You have 0 unread notifications (${all.length} total saved).`,
          actions: [
            { label: "Remind Me (10 min)", primary: true, onClick: () => handleAdminQuery("Remind me in 10 min") },
            { label: "Open Notifications Tab", onClick: openNotificationsTab }
          ]
        };
      }
      return {
        emotion: "excited",
        text: `Reminder! You have ${unread.length} unread notification${unread.length > 1 ? "s" : ""} waiting:`,
        notifications: unread.slice(0, 4),
        actions: [
          { label: "Open Notifications Tab", primary: true, onClick: openNotificationsTab },
          { label: "Mark All Read", onClick: () => handleAdminQuery("Mark all notifications read") },
          { label: "Remind Me (5 min)", onClick: () => handleAdminQuery("Remind me in 5 min") }
        ]
      };
    }
    return {
      emotion: "happy",
      text: `Hello Admin! You currently have ${unread.length} unread notification${unread.length === 1 ? "" : "s"}. Tap an option below or type 'remind me in 5 min'.`,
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
    setEmotion("thinking", undefined, 1200);
    setTimeout(() => {
      const reply = generateAdminReply(clean);
      setEmotion(reply.emotion || "happy", undefined, 4500);
      appendMessage("bot", reply);
    }, 220);
  }

  /* ---------------- 7. Open / Close Chat & Interactions ---------------- */
  function openChat() {
    if (!isDashboardUnlocked()) return;
    isChatOpen = true;
    bubble.classList.remove("is-open");
    aiPanel.inert = false;
    aiPanel.classList.add("is-open");
    aiPanel.setAttribute("aria-hidden", "false");
    canvas.classList.add("is-chat-perched");

    if (!chatInitialized) {
      chatInitialized = true;
      const unread = getUnreadNotifications();
      appendMessage("bot", {
        text: unread.length
          ? `Welcome Admin! Reminder: you have ${unread.length} unread customer notification${unread.length > 1 ? "s" : ""} waiting.`
          : "Welcome Admin! I am your new 3D Santa Reminder AI. You currently have 0 unread notifications.",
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
    canvas.classList.remove("is-chat-perched");
  }

  window.addEventListener("pointermove", (e) => {
    state.mouseX = e.clientX;
    state.mouseY = e.clientY;
    if (state.isDragging && e.pointerId === state.dragPointerId) {
      const dx = e.clientX - state.dragStartX;
      const dy = e.clientY - state.dragStartY;
      if (!state.dragMoved && Math.hypot(dx, dy) > 8) {
        state.dragMoved = true;
        botHit.classList.add("is-dragging");
        setEmotion("love", "Moving me around the Admin Panel!", 2600);
      }
      if (state.dragMoved) {
        state.customX = Math.max(48, Math.min(width - 48, e.clientX + state.dragOffsetX));
        state.customY = Math.max(120, Math.min(height - 18, e.clientY + state.dragOffsetY));
      }
    }
  }, { passive: true });

  botHit.addEventListener("pointerenter", () => {
    if (!state.isDragging && !isChatOpen && state.emotion !== "angry") {
      const count = getUnreadNotifications().length;
      setEmotion("love", count > 0 ? `Reminder: ${count} unread notification${count > 1 ? "s" : ""}!` : "All caught up! 0 unread.", 2800);
    }
  });

  botHit.addEventListener("pointerdown", (e) => {
    if (state.moveLocked) return;
    state.isDragging = true;
    state.dragPointerId = e.pointerId;
    state.dragStartX = e.clientX;
    state.dragStartY = e.clientY;
    state.dragOffsetX = state.botScreenX - e.clientX;
    state.dragOffsetY = state.botScreenY - e.clientY;
    state.dragMoved = false;
    try { botHit.setPointerCapture(e.pointerId); } catch (_) {}
  });

  function finishDrag(e) {
    if (!state.isDragging || (e && e.pointerId !== state.dragPointerId)) return;
    const wasDragged = state.dragMoved;
    state.isDragging = false;
    state.dragPointerId = null;
    botHit.classList.remove("is-dragging");
    if (wasDragged) { state.squish = 1.0; setEmotion("happy", undefined, 2000); }
  }
  botHit.addEventListener("pointerup", finishDrag);
  botHit.addEventListener("pointercancel", finishDrag);

  botHit.addEventListener("click", () => {
    if (state.dragMoved) { state.dragMoved = false; return; }
    state.squish = 1.0;
    const now = Date.now();
    const gap = state.clickTimestamps.length ? now - state.clickTimestamps[state.clickTimestamps.length - 1] : 9999;
    state.clickTimestamps = state.clickTimestamps.filter((t) => now - t < 3500);
    state.clickTimestamps.push(now);
    const count = state.clickTimestamps.length;
    if (count >= 4) {
      const unreadCount = getUnreadNotifications().length;
      setEmotion("angry", unreadCount ? `GRRR! Stop poking me and check your ${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}!` : "GRRR! Easy on the clicks, Admin!", 4800);
      return;
    }
    if (count === 3 && gap < 1400) {
      setEmotion("thinking", "Whoa, easy Admin! One more click and I get angry!", 2800);
      return;
    }
    if (count === 2 && gap < 650) {
      setEmotion("shy", "Hehe, that tickles, Admin!", 2400);
      return;
    }
    if (isChatOpen) closeChat();
    else showOpenChatPrompt();
  });

  if (openYesBtn) {
    openYesBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (bubbleActions) bubbleActions.hidden = true;
      bubble.classList.remove("is-open");
      openChat();
    });
  }
  if (openNoBtn) {
    openNoBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (bubbleActions) bubbleActions.hidden = true;
      setEmotion("happy", "Okay Admin! Tap me anytime to check notifications.", 2600);
    });
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-cycle-theme]") && isDashboardUnlocked() && !isChatOpen) {
      setEmotion("cool", "Looking sleek, Admin!", 2600);
    }
  });

  if (moveLockBtn) {
    moveLockBtn.addEventListener("click", () => {
      state.moveLocked = !state.moveLocked;
      moveLockBtn.textContent = state.moveLocked ? "Allow Move" : "Don't Move";
      appendMessage("bot", state.moveLocked ? "Pinned in place!" : "Unlocked — you can drag me anywhere on the Admin Panel.");
    });
  }

  aiClose.addEventListener("click", closeChat);
  aiForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = aiInput.value;
    aiInput.value = "";
    handleAdminQuery(val);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isChatOpen) closeChat();
  });

  /* ---------------- 8. 3D Canvas Santa AI Robot Renderer ---------------- */
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function drawHeart(c, cx, cy, s) {
    c.beginPath();
    c.moveTo(cx, cy + s * 0.36);
    c.bezierCurveTo(cx - s * 0.56, cy - s * 0.04, cx - s * 0.56, cy - s * 0.56, cx, cy - s * 0.18);
    c.bezierCurveTo(cx + s * 0.56, cy - s * 0.56, cx + s * 0.56, cy - s * 0.04, cx, cy + s * 0.36);
    c.closePath(); c.fill();
  }
  function drawSnowflake(c, cx, cy, r) {
    c.save(); c.strokeStyle = "rgba(255,255,255,0.88)"; c.lineWidth = 1.6; c.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); c.stroke();
    }
    c.restore();
  }

  function drawStar(c, cx, cy, outerR, innerR, rot) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / 5 - Math.PI / 2 + rot;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath(); c.fill();
  }

  function drawVisor(c, emo, time, gx, gy) {
    const lx = -22 + gx, rx = 22 + gx, ey = -4 + gy, my = 15 + gy * 0.5;
    const blinking = time % 4.2 > 4.02;
    c.save(); c.lineCap = "round"; c.lineJoin = "round";
    if (emo === "angry") {
      c.fillStyle = "#ff2438"; c.shadowColor = "#ff0022"; c.shadowBlur = 18;
      c.beginPath(); c.moveTo(lx - 14, ey - 10); c.lineTo(lx + 13, ey + 2); c.lineTo(lx + 6, ey + 11); c.lineTo(lx - 12, ey + 5); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(rx + 14, ey - 10); c.lineTo(rx - 13, ey + 2); c.lineTo(rx - 6, ey + 11); c.lineTo(rx + 12, ey + 5); c.closePath(); c.fill();
    } else if (emo === "excited") {
      const pulse = 1 + Math.sin(time * 9) * 0.12;
      c.fillStyle = "#ffe14d"; c.shadowColor = "#f59e0b"; c.shadowBlur = 16;
      drawStar(c, lx, ey, 15 * pulse, 6.5 * pulse, Math.sin(time * 4) * 0.3);
      drawStar(c, rx, ey, 15 * pulse, 6.5 * pulse, -Math.sin(time * 4) * 0.3);
    } else if (emo === "love") {
      const beat = 1 + Math.sin(time * 7.5) * 0.12;
      c.fillStyle = "#ff5ca8"; c.shadowColor = "#ff2a85"; c.shadowBlur = 15;
      drawHeart(c, lx, ey + 3, 26 * beat); drawHeart(c, rx, ey + 3, 26 * beat);
    } else if (emo === "cool") {
      c.fillStyle = "#090d16"; c.strokeStyle = "#38bdf8"; c.lineWidth = 2.5;
      rr(c, lx - 16, ey - 10, 32, 20, 6); c.fill(); c.stroke();
      rr(c, rx - 16, ey - 10, 32, 20, 6); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(lx + 16, ey - 3); c.lineTo(rx - 16, ey - 3); c.stroke();
    } else if (emo === "shy") {
      c.strokeStyle = "#38f6ff"; c.lineWidth = 5;
      [lx, rx].forEach((ex) => { c.beginPath(); c.arc(ex, ey + 5, 11, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); });
      c.fillStyle = "rgba(255, 92, 168, 0.78)";
      c.beginPath(); c.ellipse(lx - 11, ey + 13, 8, 4.5, 0, 0, Math.PI * 2); c.ellipse(rx + 11, ey + 13, 8, 4.5, 0, 0, Math.PI * 2); c.fill();
    } else if (emo === "sad") {
      // Crying sad eyes + animated falling teardrops + trembling frown
      c.fillStyle = "#60a5fa"; c.shadowColor = "#3b82f6"; c.shadowBlur = 12;
      [lx, rx].forEach((ex) => {
        c.beginPath(); c.arc(ex, ey + 2, 11, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#ffffff"; c.beginPath(); c.arc(ex - 3, ey - 1, 3.5, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#60a5fa";
      });
      const tp = (time * 1.15) % 1;
      const tp2 = (time * 1.15 + 0.5) % 1;
      c.fillStyle = `rgba(125, 211, 252, ${(1 - tp).toFixed(2)})`;
      c.beginPath(); c.arc(lx - 4, ey + 11 + tp * 22, 3.6, 0, Math.PI * 2); c.arc(rx + 4, ey + 11 + tp * 22, 3.6, 0, Math.PI * 2); c.fill();
      c.fillStyle = `rgba(186, 230, 253, ${(1 - tp2).toFixed(2)})`;
      c.beginPath(); c.arc(lx + 2, ey + 12 + tp2 * 20, 2.8, 0, Math.PI * 2); c.arc(rx - 2, ey + 12 + tp2 * 20, 2.8, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "#60a5fa"; c.lineWidth = 4; c.beginPath(); c.arc(0, my + 9, 9, Math.PI * 1.2, Math.PI * 1.8); c.stroke();
    } else if (emo === "frozen") {
      const sh = Math.sin(time * 50) * 1.6;
      c.fillStyle = "#b8f4ff"; c.shadowColor = "#38bdf8"; c.shadowBlur = 16;
      [lx + sh, rx + sh].forEach((ex) => {
        c.beginPath(); c.moveTo(ex, ey - 12); c.lineTo(ex + 10, ey); c.lineTo(ex, ey + 12); c.lineTo(ex - 10, ey); c.closePath(); c.fill();
      });
      c.strokeStyle = "#e0f7ff"; c.lineWidth = 3.2;
      c.beginPath(); c.moveTo(-12 + sh, my + 2); c.lineTo(-6 + sh, my - 3); c.lineTo(0 + sh, my + 3); c.lineTo(6 + sh, my - 3); c.lineTo(12 + sh, my + 2); c.stroke();
    } else if (emo === "surprise") {
      c.strokeStyle = "#38f6ff"; c.lineWidth = 4.5;
      c.beginPath(); c.arc(lx, ey, 11, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.arc(rx, ey, 11, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.ellipse(0, my + 2, 6, 8, 0, 0, Math.PI * 2); c.stroke();
    } else if (emo === "sleepy") {
      c.strokeStyle = "#93c5fd"; c.lineWidth = 5;
      [lx, rx].forEach((ex) => { c.beginPath(); c.arc(ex, ey, 10, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); });
    } else if (emo === "happy" || emo === "thanks") {
      const col = emo === "thanks" ? "#fbbf24" : "#38f6ff";
      c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = 14; c.lineWidth = 6;
      [lx, rx].forEach((ex) => { c.beginPath(); c.arc(ex, ey + 5, 13, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); });
      c.fillStyle = col; c.beginPath(); c.arc(gx * 0.4, my - 4, 10, 0.08 * Math.PI, 0.92 * Math.PI); c.closePath(); c.fill();
    } else {
      c.fillStyle = "#38f6ff"; c.shadowColor = "#00e5ff"; c.shadowBlur = 14;
      const eh = blinking ? 2.5 : 13;
      [lx, rx].forEach((ex) => {
        c.beginPath(); c.ellipse(ex, ey, 10.5, eh, 0, 0, Math.PI * 2); c.fill();
        if (!blinking) { c.shadowBlur = 0; c.fillStyle = "#ffffff"; c.beginPath(); c.arc(ex - 3, ey - 4, 3.5, 0, Math.PI * 2); c.fill(); c.fillStyle = "#38f6ff"; c.shadowBlur = 14; }
      });
      c.strokeStyle = "#38f6ff"; c.lineWidth = 4.5;
      c.beginPath(); c.arc(gx * 0.4, my - 5, 9, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    }
    c.restore();
  }

  function drawRobot(x, y, scale, time, sitting) {
    const emo = state.emotion;
    const accent = EMOTION_COLORS[emo] || "#00d8ff";
    const gazeX = Math.max(-1, Math.min(1, (state.mouseX - x) / 260));
    const gazeY = Math.max(-1, Math.min(1, (state.mouseY - (y - 95 * scale)) / 220));
    const shakeX = emo === "angry" ? Math.sin(time * 42) * 4.5 : (emo === "frozen" ? Math.sin(time * 55) * 2.4 : (emo === "sad" ? Math.sin(time * 18) * 1.2 : 0));
    const bounceY = sitting ? Math.sin(time * 2.4) * 1.5 : (emo === "sad" ? 5 : Math.sin(time * 2.6) * 3);
    const sq = Math.sin(state.squish * Math.PI) * 0.12;

    ctx.save();
    ctx.translate(x + shakeX, y + bounceY);
    ctx.scale(scale * (1 + sq), scale * (1 - sq));

    const shell = (gx, gy, r) => {
      const g = ctx.createRadialGradient(gx - r * 0.35, gy - r * 0.35, r * 0.08, gx, gy, r);
      g.addColorStop(0, "#ffffff"); g.addColorStop(0.65, "#eef4ff"); g.addColorStop(1, "#b8c7e0");
      return g;
    };

    const legA = sitting ? 0.55 + Math.sin(time * 3.2) * 0.14 : 0;
    const legLift = sitting ? 16 : 0;
    [-1, 1].forEach((side) => {
      ctx.save(); ctx.translate(side * 24, -46 - legLift); ctx.rotate(side * legA);
      ctx.fillStyle = "#141e33"; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = shell(0, 16, 22); rr(ctx, -12, 2, 24, 30, 10); ctx.fill();
      ctx.fillStyle = shell(side * 2, 34, 24); ctx.beginPath(); ctx.ellipse(side * 3, 36, 20, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0f172a"; ctx.beginPath(); ctx.ellipse(side * 3, 44, 19, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = accent; ctx.shadowColor = accent; ctx.shadowBlur = 9; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(side * 3, 40, 14, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.restore();
    });

    ctx.fillStyle = shell(0, -76, 52); ctx.beginPath(); ctx.ellipse(0, -76, 40, 38, 0, 0, Math.PI * 2); ctx.fill();

    [-1, 1].forEach((side) => {
      ctx.save(); ctx.translate(side * 42, -92); ctx.rotate(side * -0.25);
      ctx.fillStyle = "#111b2e"; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = shell(0, 14, 18); rr(ctx, -10, 4, 20, 26, 10); ctx.fill();
      ctx.fillStyle = "#142038"; ctx.beginPath(); ctx.arc(0, 34, 12, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    // Red Snowflake Scarf
    const sway = Math.sin(time * 2.8) * 2.5;
    ctx.fillStyle = "#dc2626"; rr(ctx, -8 + sway * 0.5, -92, 16, 42, 5); ctx.fill();
    ctx.fillStyle = "#b91c1c"; rr(ctx, 6 + sway, -92, 15, 36, 5); ctx.fill();
    drawSnowflake(ctx, sway * 0.5, -70, 5);
    ctx.fillStyle = "#dc2626"; rr(ctx, -43, -108, 86, 22, 11); ctx.fill();
    drawSnowflake(ctx, -24, -97, 5); drawSnowflake(ctx, 4, -97, 5.5); drawSnowflake(ctx, 28, -97, 4.8);

    // Head + Visor + Santa Hat
    ctx.save(); ctx.translate(0, -148); ctx.rotate(gazeX * 0.06);
    [-1, 1].forEach((side) => {
      ctx.save(); ctx.translate(side * 66, 4);
      ctx.fillStyle = "#172554"; rr(ctx, -11, -24, 22, 48, 10); ctx.fill();
      ctx.strokeStyle = accent; ctx.shadowColor = accent; ctx.shadowBlur = 14; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(side * 4, -16); ctx.lineTo(side * 4, 16); ctx.stroke();
      ctx.restore();
    });
    ctx.fillStyle = shell(0, 0, 74); rr(ctx, -64, -48, 128, 98, 44); ctx.fill();
    ctx.fillStyle = emo === "angry" ? "#24070d" : "#0b162d";
    ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 4;
    rr(ctx, -52, -34, 104, 68, 28); ctx.fill(); ctx.stroke();
    drawVisor(ctx, emo, time, gazeX * 6, gazeY * 4);

    // Santa Hat
    const pom = Math.sin(time * 3.5) * 2.5;
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.moveTo(-54, -38);
    ctx.bezierCurveTo(-45, -104, 24, -112, 62, -62 + pom * 0.5);
    ctx.bezierCurveTo(72, -48 + pom, 66, -34 + pom, 54, -36);
    ctx.quadraticCurveTo(0, -52, -54, -38); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff";
    for (let b = -50; b <= 50; b += 14) {
      const archY = -37 - Math.cos((b / 56) * (Math.PI / 2)) * 11;
      ctx.beginPath(); ctx.arc(b, archY, 12.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(68, -42 + pom, 16, 0, Math.PI * 2); ctx.fill();
    if (emo === "angry") {
      const puff = (time * 2.2) % 1;
      ctx.fillStyle = `rgba(255, 235, 235, ${(1 - puff) * 0.85})`;
      ctx.beginPath(); ctx.arc(-58, -68 - puff * 24, 7 + puff * 5, 0, Math.PI * 2); ctx.arc(58, -74 - puff * 22, 6 + puff * 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#ff2438"; ctx.shadowColor = "#ff0022"; ctx.shadowBlur = 10; ctx.lineWidth = 3.5; ctx.lineCap = "round";
      const ax = 48, ay = -66 + Math.sin(time * 18) * 2.5;
      ctx.beginPath();
      ctx.moveTo(ax - 7, ay - 3); ctx.lineTo(ax - 2, ay - 2); ctx.lineTo(ax - 3, ay - 7);
      ctx.moveTo(ax + 7, ay - 3); ctx.lineTo(ax + 2, ay - 2); ctx.lineTo(ax + 3, ay - 7);
      ctx.moveTo(ax - 7, ay + 4); ctx.lineTo(ax - 2, ay + 3); ctx.lineTo(ax - 3, ay + 8);
      ctx.moveTo(ax + 7, ay + 4); ctx.lineTo(ax + 2, ay + 3); ctx.lineTo(ax + 3, ay + 8);
      ctx.stroke();
    }
    ctx.restore();

    // Glowing 3D Heart for Love emotion!
    if (emo === "love") {
      ctx.save();
      const beat = 1 + Math.sin(time * 7) * 0.08;
      ctx.translate(0, -68); ctx.scale(beat, beat);
      ctx.fillStyle = "#e11d48"; ctx.shadowColor = "#f43f5e"; ctx.shadowBlur = 18;
      drawHeart(ctx, 0, 4, 56);
      ctx.restore();
    }

    // Full Faceted Crystal Ice Block + Icicles + Orbiting Snowflakes for Frozen emotion!
    if (emo === "frozen") {
      ctx.save();
      const iceGrad = ctx.createLinearGradient(-82, -230, 82, 24);
      iceGrad.addColorStop(0, "rgba(224, 249, 255, 0.56)");
      iceGrad.addColorStop(0.45, "rgba(125, 224, 255, 0.34)");
      iceGrad.addColorStop(1, "rgba(56, 189, 248, 0.46)");
      ctx.fillStyle = iceGrad;
      ctx.strokeStyle = "rgba(235, 252, 255, 0.92)";
      ctx.lineWidth = 3.2; ctx.shadowColor = "#38bdf8"; ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(-58, -225); ctx.lineTo(12, -242); ctx.lineTo(74, -208);
      ctx.lineTo(84, -70); ctx.lineTo(64, 16); ctx.lineTo(-64, 16); ctx.lineTo(-82, -74);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(255, 255, 255, 0.52)"; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-58, -225); ctx.lineTo(-10, -145); ctx.lineTo(74, -208);
      ctx.moveTo(-10, -145); ctx.lineTo(18, 16); ctx.moveTo(-82, -74); ctx.lineTo(84, -70);
      ctx.stroke();
      ctx.fillStyle = "rgba(230, 252, 255, 0.85)";
      [[-46, -214, 18], [-12, -228, 24], [32, -220, 20], [58, -196, 16]].forEach(([ix, iy, ih]) => {
        ctx.beginPath(); ctx.moveTo(ix - 5, iy); ctx.lineTo(ix + 5, iy); ctx.lineTo(ix, iy + ih); ctx.closePath(); ctx.fill();
      });
      drawSnowflake(ctx, -62, -165 + Math.sin(time * 3) * 6, 8);
      drawSnowflake(ctx, 64, -140 + Math.cos(time * 3.5) * 6, 7);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawHeaderAvatar(time) {
    avatarCtx.clearRect(0, 0, 84, 84);
    avatarCtx.save(); avatarCtx.translate(42, 46); avatarCtx.scale(0.56, 0.56);
    avatarCtx.fillStyle = state.emotion === "angry" ? "#24070d" : "#0b162d";
    rr(avatarCtx, -52, -34, 104, 68, 28); avatarCtx.fill();
    drawVisor(avatarCtx, state.emotion, time, 0, 0);
    avatarCtx.restore();
  }

  let lastTs = performance.now();
  function tick(now) {
    const dt = Math.min((now - lastTs) / 1000, 0.05);
    lastTs = now;
    const time = now / 1000;

    if (isDashboardUnlocked() && !document.hidden) {
      ctx.clearRect(0, 0, width, height);
      if (state.squish > 0.01) state.squish = Math.max(0, state.squish - dt * 4.2);

      let pos, scale, sitting = false;
      if (isChatOpen) {
        const rect = aiPanel.getBoundingClientRect();
        pos = { x: Math.max(54, Math.min(width - 54, rect.left + rect.width * 0.5)), y: Math.max(82, rect.top + 8) };
        scale = width <= 640 ? 0.36 : 0.42;
        sitting = true;
      } else {
        pos = {
          x: state.customX !== null ? Math.max(48, Math.min(width - 48, state.customX)) : (width <= 640 ? width - 56 : width - 88),
          y: state.customY !== null ? Math.max(120, Math.min(height - 18, state.customY)) : height - 28
        };
        scale = width <= 640 ? 0.46 : 0.58;
      }

      state.botScreenX = pos.x;
      state.botScreenY = pos.y;
      state.botScale = scale;

      drawRobot(pos.x, pos.y, scale, time, sitting);
      if (isChatOpen) drawHeaderAvatar(time);

      botHit.style.pointerEvents = sitting ? "none" : "auto";
      botHit.style.width = `${Math.round(162 * scale)}px`;
      botHit.style.height = `${Math.round(210 * scale)}px`;
      botHit.style.left = `${pos.x}px`;
      botHit.style.top = `${pos.y}px`;

      bubble.style.left = `${Math.max(135, Math.min(width - 135, pos.x))}px`;
      bubble.style.top = `${Math.max(76, pos.y - 226 * scale)}px`;

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) { particles.splice(i, 1); continue; }
        p.vy += 240 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vrot * dt;
        ctx.save();
        ctx.globalAlpha = 1 - p.life / p.maxLife;
        ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
        if (p.shape === "crystal") drawSnowflake(ctx, 0, 0, p.size * 1.4);
        else if (p.shape === "heart") drawHeart(ctx, 0, 0, p.size * 2.1);
        else if (p.shape === "star") drawStar(ctx, 0, 0, p.size * 1.2, p.size * 0.55, 0);
        else ctx.fillRect(-p.size * 0.6, -p.size * 0.4, p.size * 1.2, p.size * 0.8);
        ctx.restore();
      }
    }
    window.requestAnimationFrame(tick);
  }

  /* ---------------- 9. Watchers & Startup ---------------- */
  if (dashboardView) new MutationObserver(syncDashboardVisibility).observe(dashboardView, { attributes: true, attributeFilter: ["hidden"] });
  if (productModal) new MutationObserver(syncDashboardVisibility).observe(productModal, { attributes: true, attributeFilter: ["hidden"] });
  if (securityTab) new MutationObserver(syncDashboardVisibility).observe(securityTab, { attributes: true, attributeFilter: ["class"] });

  window.addEventListener("storage", (e) => { if (e.key === ENQUIRIES_KEY) syncUnreadUI(true); });
  window.addEventListener("bfw:notifications-updated", () => syncUnreadUI(false));
  window.addEventListener("bfw:admin-notif-synced", () => syncUnreadUI(false));

  setInterval(() => {
    if (!isDashboardUnlocked() || isChatOpen) return;
    const count = getUnreadNotifications().length;
    if (count > 0) showBubble(`Reminder! ${count} unread notification${count > 1 ? "s" : ""} waiting — tap me!`, false, 4500);
  }, 35000);

  syncDashboardVisibility();
  armReminderTimer();
  drawHeaderAvatar(0);
  window.requestAnimationFrame(tick);

  setTimeout(() => {
    if (isDashboardUnlocked() && !isChatOpen) {
      const count = getUnreadNotifications().length;
      if (count > 0) showBubble(`Welcome Admin! You have ${count} unread notification${count > 1 ? "s" : ""} — tap me to review!`, false, 5000);
    }
  }, 2000);
})();
