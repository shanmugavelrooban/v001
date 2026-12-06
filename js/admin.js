/* =========================================================
   Blooms & Flame Wax — Admin Panel Controller (admin.js)
   • Task 1: Top-right icon-only theme switcher & "Sign In" button
   • Task 2: Editable Category input + datalist to add new categories
   • Task 3:
     - Only "Admin ID & Password Change" shown (no JWS token inspector UI)
     - Auto-sends Current & Updated Password to Admin Gmail on BOTH
       Password Update and Forgot Password click (verified 1-time flow)
     - "+ New Product" button, editable Offer box, and 1–3 Images per
       product (*Important Image 1 required, Image 2 & 3 optional)
   ========================================================= */
(function () {
  "use strict";
  var SEC = window.BFW_SEC;
  var CFG = window.BFW_CONFIG;
  var AUTH_LIB = window.BFW_ADMIN_AUTH;
  var auth = AUTH_LIB.createAuthService();
  var CATS = Object.assign({}, window.BFW_CATEGORIES || {});
  var TOKEN_KEY = "bfw_admin_jws";
  var ENQUIRIES_KEY = "bfw_enquiries_v1";

  var state = {
    token: sessionStorage.getItem(TOKEN_KEY) || "",
    products: [],
    submissions: []
  };

  function b64urlFromBytes(bytes) {
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64urlEncodeString(str) {
    return b64urlFromBytes(new TextEncoder().encode(str));
  }
  function b64urlDecodeString(str) {
    var pad = str.length % 4 ? "====".slice(str.length % 4) : "";
    var b64 = (str + pad).replace(/-/g, "+").replace(/_/g, "/");
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function getLocalSecret() {
    var s = sessionStorage.getItem(LOCAL_SECRET_KEY);
    if (!s) {
      var arr = new Uint8Array(32);
      crypto.getRandomValues(arr);
      s = b64urlFromBytes(arr);
      sessionStorage.setItem(LOCAL_SECRET_KEY, s);
    }
    return s;
  }

  function signLocalJws(claims) {
    if (PQC && typeof PQC.signPqcJws === "function") {
      return PQC.signPqcJws(claims, getLocalSecret());
    }
    var header = b64urlEncodeString(JSON.stringify({ alg: "HS256", typ: "JWT" }));
    var payload = b64urlEncodeString(JSON.stringify(claims));
    var signingInput = header + "." + payload;
    var enc = new TextEncoder();
    return crypto.subtle
      .importKey("raw", enc.encode(getLocalSecret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"])
      .then(function (key) { return crypto.subtle.sign("HMAC", key, enc.encode(signingInput)); })
      .then(function (sig) { return signingInput + "." + b64urlFromBytes(new Uint8Array(sig)); });
  }

  function decodeJwsClaims(token) {
    if (!token || typeof token !== "string") return null;
    var parts = token.split(".");
    if (parts.length !== 3) return null;
    try {
      var header = JSON.parse(b64urlDecodeString(parts[0]));
      var claims = JSON.parse(b64urlDecodeString(parts[1]));
      if (!header || (header.alg !== "HS512" && header.alg !== "HS256") || header.typ !== "JWT") return null;
      if (!claims || typeof claims.exp !== "number" || claims.exp * 1000 <= Date.now()) return null;
      return { header: header, claims: claims };
    } catch (e) {
      return null;
    }
  }

  /**
   * Verified One-Time Hidden <form method="POST" target="iframe"> Transport
   * Same process as contact.html (zero fetch/XHR = zero CORS/CORB).
   */
  function sendViaContactProcess(url, payload, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var frameName = "bfw_gas_frame_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
      var iframe = SEC.el("iframe", {
        name: frameName,
        title: "Form transport",
        "aria-hidden": "true",
        tabindex: "-1"
      });
      iframe.hidden = true;
      document.body.appendChild(iframe);

      var tempForm = SEC.el("form", {
        method: "POST",
        action: url,
        target: frameName,
        enctype: "application/x-www-form-urlencoded",
        "accept-charset": "UTF-8"
      });
      tempForm.hidden = true;

      Object.keys(payload).forEach(function (key) {
        var rawVal = payload[key];
        var val = rawVal === undefined || rawVal === null
          ? ""
          : (typeof rawVal === "object" ? JSON.stringify(rawVal) : String(rawVal));
        tempForm.appendChild(SEC.el("input", { type: "hidden", name: key, value: val }));
      });
      document.body.appendChild(tempForm);

      var settled = false;
      var timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error("Timeout"));
      }, timeoutMs || 15000);

      function cleanup() {
        clearTimeout(timer);
        if (tempForm.parentNode) tempForm.parentNode.removeChild(tempForm);
        setTimeout(function () {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        }, 500);
      }

      iframe.addEventListener("load", function () {
        if (settled) return;
        settled = true;
        cleanup();
        resolve({ ok: true });
      });

      iframe.addEventListener("error", function () {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error("Network error"));
      });

      tempForm.submit();
    });
  }

  function apiPost(payload) {
    payload.token = state.token;
    var url = CFG.APPS_SCRIPT_WEB_APP_URL;
    if (!url) return Promise.resolve({ ok: true });
    return sendViaContactProcess(url, payload, CFG.REQUEST_TIMEOUT_MS);
  }

  /* Legacy PQC/plaintext helpers replaced by standard Web Crypto BFW_ADMIN_AUTH (js/admin-auth.js) */

  function categoryDisplayLabel(cat) {
    var raw = String(cat || "").trim();
    if (!raw) return "Floral Blooms";
    var low = raw.toLowerCase();
    if (CATS[low]) return CATS[low];
    return raw;
  }

  function normalizeCategorySlug(catInput) {
    var raw = SEC.cleanText(catInput, 40);
    var low = raw.toLowerCase();
    if (CATS[low]) return { slug: low, label: CATS[low] };
    // Check if user selected label like "Floral Blooms"
    var foundKey = Object.keys(CATS).find(function (k) { return CATS[k].toLowerCase() === low; });
    if (foundKey) return { slug: foundKey, label: CATS[foundKey] };
    var slug = low.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "custom";
    CATS[slug] = raw || "Custom";
    return { slug: slug, label: raw || "Custom" };
  }

  /** Converts a chosen local File into a compact PNG data URL so it displays immediately */
  function fileToDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var maxSide = 680;
          var scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
          var w = Math.max(1, Math.round(img.width * scale));
          var h = Math.max(1, Math.round(img.height * scale));
          var canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/png", 0.88));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var setupView = document.getElementById("setup-view");
    var setupForm = document.getElementById("setup-form");
    var setupStatus = document.getElementById("setup-status");
    var loginView = document.getElementById("login-view");
    var dashView = document.getElementById("dashboard-view");
    var logoutBtn = document.getElementById("logout-btn");
    var loginLogoutBtn = document.getElementById("login-logout-btn");
    var loginForm = document.getElementById("login-form");
    var loginStatus = document.getElementById("login-status");
    var pwdChangeStatus = document.getElementById("pwd-change-status");
    var toastEl = document.getElementById("admin-toast");
    var adminIdInput = document.getElementById("admin-id");
    var adminPwdInput = document.getElementById("admin-password");
    var togglePwdBtn = document.getElementById("toggle-pwd-btn");
    var forgotPwdBtn = document.getElementById("forgot-pwd-btn");
    var newAdminIdInput = document.getElementById("new-admin-id");
    var newProductBtn = document.getElementById("new-product-btn");
    var categoryDatalist = document.getElementById("category-options");

    // Keep Admin Email input box empty on load (only generic placeholder shown)
    if (adminIdInput) adminIdInput.value = "";
    if (newAdminIdInput) newAdminIdInput.value = "";

    // Show / Hide password toggle
    if (togglePwdBtn && adminPwdInput) {
      togglePwdBtn.addEventListener("click", function () {
        var isPwd = adminPwdInput.type === "password";
        adminPwdInput.type = isPwd ? "text" : "password";
        togglePwdBtn.setAttribute("aria-label", isPwd ? "Hide password" : "Show password");
      });
    }

    function refreshApiStatus() {
      return Boolean(window.BFW_API_READY && window.BFW_API_READY());
    }

    var liveApi = refreshApiStatus();

    function toast(msg) {
      toastEl.textContent = msg;
      toastEl.classList.add("is-visible");
      clearTimeout(toast._t);
      toast._t = setTimeout(function () { toastEl.classList.remove("is-visible"); }, 3600);
    }

    function showBoxStatus(el, type, msg) {
      if (!el) return;
      el.className = "form-status form-status--" + type + " is-visible";
      el.textContent = msg;
    }

    function showBoxLoading(el) {
      if (!el) return;
      el.className = "form-status form-status--info is-visible";
      var bar = SEC.el("div", { class: "admin-loading-wrap", "aria-label": "Loading" }, [
        SEC.el("div", { class: "admin-loading-bar" }, [
          SEC.el("span", { class: "admin-loading-bar__fill" })
        ])
      ]);
      el.replaceChildren(bar);
    }

    function showStatus(type, msg) {
      showBoxStatus(loginStatus, type, msg);
    }

    function setToken(token) {
      state.token = token || "";
      if (state.token) sessionStorage.setItem(TOKEN_KEY, state.token);
      else sessionStorage.removeItem(TOKEN_KEY);
    }

    var serverSetupCompleted = false;

    function removeSetupViewPermanently() {
      if (setupView) {
        setupView.hidden = true;
        if (setupView.parentNode) setupView.parentNode.removeChild(setupView);
        setupView = null;
      }
    }

    function showSetupView() {
      if (auth.isSetupCompleted() || serverSetupCompleted) {
        removeSetupViewPermanently();
        showLogin();
        return;
      }
      if (setupView) setupView.hidden = false;
      loginView.hidden = true;
      dashView.hidden = true;
    }

    function showDashboard() {
      auth.getCurrentSession().then(function (session) {
        if (!session) { showLogin(); return; }
        removeSetupViewPermanently();
        loginView.hidden = true;
        dashView.hidden = false;
        loadAdminData();
      });
    }

    function showLogin(msg, msgType) {
      auth.logout();
      setToken("");
      if (auth.isSetupCompleted() || serverSetupCompleted) removeSetupViewPermanently();
      else if (setupView) setupView.hidden = true;
      dashView.hidden = true;
      loginView.hidden = false;
      if (adminIdInput) adminIdInput.value = "";
      if (adminPwdInput) adminPwdInput.value = "";
      if (msg) showStatus(msgType || "error", msg);
    }

    function postAppsScriptJson(payload) {
      var url = CFG.APPS_SCRIPT_WEB_APP_URL;
      if (!url || typeof fetch !== "function") return Promise.resolve({ ok: false, offline: true });
      var isLocalhost = /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname || "");
      var req = isLocalhost
        ? fetch("/api/apps-script", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ targetUrl: url, payload: payload })
          })
        : fetch(url, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify(payload)
          });
      return req
        .then(function (r) { return r.ok ? r.json() : { ok: false, error: "Server error." }; })
        .catch(function () { return { ok: false, error: "Could not reach Apps Script server." }; });
    }

    function checkServerSetupStatus() {
      if (!window.BFW_API_READY || !window.BFW_API_READY()) return Promise.resolve(false);
      var url = CFG.APPS_SCRIPT_WEB_APP_URL || "";
      if (!url || typeof fetch !== "function") return Promise.resolve(false);
      var endpoint = url + (url.indexOf("?") === -1 ? "?" : "&") + "action=setupStatus&_t=" + Date.now();
      return fetch(endpoint, { method: "GET", cache: "no-store" })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (data) { return Boolean(data && data.ok && data.setupCompleted === true); })
        .catch(function () { return false; });
    }

    /* ---------- Email Dispatch Helpers (Sends Admin Name & Password to Registered Email; No Sign-In Reset Box) ---------- */
    function sendRecoveryEmail(recoveryData) {
      if (!window.BFW_API_READY || !window.BFW_API_READY()) {
        return Promise.resolve({ ok: false, offline: true });
      }
      var reqId = "rcv_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
      var activeName = (recoveryData && (recoveryData.adminName || recoveryData.registeredEmail)) || "Admin";
      var activePwd = (recoveryData && recoveryData.currentPassword) || "";
      var regEmail = (recoveryData && recoveryData.registeredEmail) || "";
      var payload = {
        action: "forgotPassword",
        syncCredentials: "false",
        clientReqId: reqId,
        eventType: "Admin Password Recovery",
        alertMessage: "SECURITY ALERT: A Forgot Password recovery request was triggered on the Admin Sign-In page. Use your current Admin Name and Password below to sign in, then open Admin ID & Password Change inside the Admin Panel if you want to update them.",
        adminId: activeName,
        adminName: activeName,
        adminPassword: activePwd,
        currentPassword: activePwd,
        updatedPassword: activePwd,
        requestedBy: regEmail || activeName,
        registeredEmail: regEmail,
        email: regEmail,
        sentAt: new Date().toLocaleString(),
        website: ""
      };
      return sendViaContactProcess(CFG.APPS_SCRIPT_WEB_APP_URL, payload, CFG.REQUEST_TIMEOUT_MS)
        .then(function () { return { ok: true }; })
        .catch(function () { return { ok: false }; });
    }

    function sendPasswordChangedEmail(registeredEmail, eventType, adminName, passwordText) {
      if (!window.BFW_API_READY || !window.BFW_API_READY()) return Promise.resolve({ ok: false, offline: true });
      var reqId = "chg_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
      var activeName = adminName || registeredEmail || "Admin";
      var activePwd = passwordText || "";
      return sendViaContactProcess(CFG.APPS_SCRIPT_WEB_APP_URL, {
        action: "forgotPassword",
        syncCredentials: "true",
        clientReqId: reqId,
        eventType: eventType || "Admin Name & Password Updated",
        alertMessage: "SECURITY ALERT: Your Admin Name and Password were changed and synced to Apps Script. If you did not make this change, secure your Admin Panel immediately.",
        adminId: activeName,
        adminName: activeName,
        adminPassword: activePwd,
        currentPassword: activePwd,
        updatedPassword: activePwd,
        requestedBy: registeredEmail || activeName,
        registeredEmail: registeredEmail || "",
        email: registeredEmail || "",
        sentAt: new Date().toLocaleString(),
        website: ""
      }, CFG.REQUEST_TIMEOUT_MS).catch(function () { return { ok: false }; });
    }

    /* ---------- 1. First-Time Admin Setup Form (One-Time Only — Permanently Removed Once Set) ---------- */
    if (setupForm) {
      setupForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var btn = setupForm.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        showBoxLoading(setupStatus);

        var setupName = setupForm.adminName ? setupForm.adminName.value.trim() : "";
        var setupEmail = setupForm.registeredEmail ? setupForm.registeredEmail.value.trim().toLowerCase() : "";
        var setupPwd = setupForm.password ? setupForm.password.value : "";

        auth.completeInitialSetup({
          adminName: setupName,
          registeredEmail: setupEmail,
          password: setupPwd,
          confirmPassword: setupForm.confirmPassword ? setupForm.confirmPassword.value : ""
        }).then(function (res) {
          if (!res.ok) {
            showBoxStatus(setupStatus, "error", res.error);
            return;
          }
          var syncDone = Promise.resolve();
          if (window.BFW_API_READY && window.BFW_API_READY()) {
            syncDone = sendViaContactProcess(CFG.APPS_SCRIPT_WEB_APP_URL, {
              action: "setupAdmin",
              adminName: setupName,
              registeredEmail: setupEmail,
              password: setupPwd
            }, CFG.REQUEST_TIMEOUT_MS)
              .catch(function () {})
              .then(function () {
                return sendPasswordChangedEmail(setupEmail, "Initial Admin Account Setup", setupName, setupPwd);
              });
          }
          return syncDone.then(function () {
            setupForm.reset();
            showBoxStatus(setupStatus, "success", "Admin setup completed! Please sign in.");
            toast("Admin setup completed!");
            setTimeout(function () {
              removeSetupViewPermanently();
              showLogin("Admin setup completed. Please sign in with your Name and Password.", "success");
            }, 550);
          });
        }).finally(function () {
          if (btn) btn.disabled = false;
        });
      });
    }

    /* ---------- 4. Forgot Password (Emails Current/Old Admin Name & Password — Never Shows Reset Form on Sign-In) ---------- */
    if (forgotPwdBtn) {
      forgotPwdBtn.addEventListener("click", function () {
        forgotPwdBtn.disabled = true;
        showBoxLoading(loginStatus);

        var recoveryPromise = auth.isSetupCompleted()
          ? auth.requestPasswordReset()
          : (serverSetupCompleted
              ? Promise.resolve({ ok: true, adminName: "", currentPassword: "", registeredEmail: "" })
              : Promise.resolve({ ok: false, error: "Admin account not configured." }));

        recoveryPromise.then(function (res) {
          if (!res.ok) {
            showStatus("error", res.error);
            return;
          }
          return sendRecoveryEmail(res).then(function (mailRes) {
            if (mailRes && mailRes.offline) {
              showStatus("error", "Email service is not connected yet. Configure your Google Apps Script Web App URL in js/config.js.");
              return;
            }
            if (!mailRes || !mailRes.ok) {
              showStatus("error", "Could not send recovery email right now. Please try again.");
              return;
            }
            showStatus("success", "Your current Admin Name & Password have been sent to your registered email. Sign in to change them in the Admin Panel.");
            toast("Recovery email sent!");
          });
        }).finally(function () {
          forgotPwdBtn.disabled = false;
        });
      });
    }

    /* ---------- 2. Admin Login (PBKDF2-HMAC-SHA-512 Hash Verification + 5-Attempt 15-Min Lockout) ---------- */
    loginForm.addEventListener("submit", function (e) {
      e.preventDefault();
      liveApi = refreshApiStatus();

      var enteredId = (adminIdInput ? adminIdInput.value : "").trim();
      var pwd = (adminPwdInput ? adminPwdInput.value : "");
      var submitBtn = loginForm.querySelector('button[type="submit"]');

      if (!enteredId || !pwd) {
        showStatus("error", "Invalid credentials. Please try again.");
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      showBoxLoading(loginStatus);

      var loginPromise;
      if (auth.isSetupCompleted()) {
        loginPromise = auth.login({ adminName: enteredId, password: pwd });
      } else if (serverSetupCompleted && liveApi) {
        loginPromise = postAppsScriptJson({ action: "login", adminName: enteredId, password: pwd }).then(function (srv) {
          if (!srv || !srv.ok) {
            return { ok: false, error: (srv && srv.error) || "Invalid credentials. Please try again." };
          }
          return auth.hydrateAccountFromServer({
            adminName: srv.adminName || enteredId,
            registeredEmail: srv.registeredEmail || "",
            password: pwd
          });
        });
      } else {
        loginPromise = Promise.resolve({ ok: false, error: "Initial setup is required first." });
      }

      loginPromise.then(function (res) {
        if (!res.ok) {
          showStatus("error", res.error);
          if (adminPwdInput) adminPwdInput.value = "";
          return;
        }
        if (adminPwdInput) adminPwdInput.value = "";
        loginStatus.className = "form-status";
        setToken(res.token);
        showDashboard();
      }).finally(function () {
        if (submitBtn) submitBtn.disabled = false;
      });
    });

    logoutBtn.addEventListener("click", function () { showLogin("Signed out.", "info"); toast("Signed out."); });
    if (loginLogoutBtn) {
      loginLogoutBtn.addEventListener("click", function () {
        auth.logout();
        setToken("");
        if (adminIdInput) adminIdInput.value = "";
        if (adminPwdInput) adminPwdInput.value = "";
        showStatus("info", "Session cleared.");
        toast("Logged out.");
      });
    }

    /* ---------- Tabs ---------- */
    var tabs = Array.prototype.slice.call(document.querySelectorAll(".admin-tab[data-tab]"));
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        var target = tab.getAttribute("data-tab");
        tabs.forEach(function (t) { t.setAttribute("aria-selected", String(t === tab)); });
        ["products", "submissions", "security"].forEach(function (name) {
          var el = document.getElementById("tab-" + name);
          if (el) el.classList.toggle("is-active", name === target);
        });
      });
    });

    // Populate studio images datalist
    var datalist = document.getElementById("studio-images");
    (window.BFW_PRODUCTS || []).forEach(function (p) {
      datalist.appendChild(SEC.el("option", { value: p.image }));
    });

    // Wire up Choose File buttons for Image 1, Image 2, and Image 3
    document.querySelectorAll('input[type="file"][data-target-input]').forEach(function (fileInp) {
      fileInp.addEventListener("change", function () {
        var file = fileInp.files && fileInp.files[0];
        if (!file) return;
        var targetId = fileInp.getAttribute("data-target-input");
        var targetInput = document.getElementById(targetId);
        if (!targetInput) return;
        fileToDataUrl(file)
          .then(function (dataUrl) {
            targetInput.value = dataUrl;
            toast("Loaded image: " + file.name);
          })
          .catch(function () {
            toast("Could not read image file.");
          });
      });
    });

    /* ---------- Data loading ---------- */
    function loadLocalProducts() {
      try {
        var saved = JSON.parse(localStorage.getItem("bfw_admin_products") || "null");
        if (Array.isArray(saved) && saved.length) {
          saved.forEach(function (p) {
            if (p && typeof p.image === "string") {
              p.image = p.image.replace(/^(assets\/images\/products\/[a-z0-9\-]+)\.png$/i, "$1.jpg");
            }
          });
          return saved;
        }
      } catch (e) { /* ignore */ }
      return (window.BFW_PRODUCTS || []).map(function (p) { return Object.assign({}, p); });
    }
    function saveLocalProducts(list) {
      try { localStorage.setItem("bfw_admin_products", JSON.stringify(list)); } catch (e) { /* ignore */ }
    }

    function syncCategoryDatalist() {
      if (!categoryDatalist) return;
      var labels = {};
      Object.keys(CATS).forEach(function (k) { labels[CATS[k]] = true; });
      state.products.forEach(function (p) {
        var lbl = p.categoryLabel || categoryDisplayLabel(p.category);
        if (lbl) labels[lbl] = true;
      });
      categoryDatalist.replaceChildren.apply(
        categoryDatalist,
        Object.keys(labels).map(function (l) { return SEC.el("option", { value: l }); })
      );
    }

    function loadLocalSubmissions() {
      try {
        var list = JSON.parse(localStorage.getItem(ENQUIRIES_KEY) || "[]");
        return Array.isArray(list) ? list : [];
      } catch (e) {
        return [];
      }
    }

    var READ_IDS_KEY = "bfw_admin_read_ids_v1";
    var DELETED_IDS_KEY = "bfw_admin_deleted_ids_v1";

    function loadIdSet(key) {
      try {
        var arr = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(arr) ? arr : [];
      } catch (e) { return []; }
    }

    function addIdToSet(key, id) {
      if (!id) return;
      var arr = loadIdSet(key);
      if (arr.indexOf(id) === -1) {
        arr.unshift(id);
        try { localStorage.setItem(key, JSON.stringify(arr.slice(0, 600))); } catch (e) {}
      }
    }

    function removeIdFromSet(key, id) {
      if (!id) return;
      var arr = loadIdSet(key).filter(function (x) { return x !== id; });
      try { localStorage.setItem(key, JSON.stringify(arr)); } catch (e) {}
    }

    function saveLocalSubmissions(list) {
      try {
        localStorage.setItem(ENQUIRIES_KEY, JSON.stringify(list));
      } catch (e) { /* ignore */ }
    }

    /** Fetches live shared notifications from Google Apps Script so clicks/forms from ANY device appear here */
    function fetchCloudNotifications() {
      if (!window.BFW_API_READY || !window.BFW_API_READY()) return Promise.resolve();
      var url = CFG.APPS_SCRIPT_WEB_APP_URL || "";
      if (!url || typeof fetch !== "function") return Promise.resolve();
      var endpoint = url + (url.indexOf("?") === -1 ? "?" : "&") + "action=notifications&_t=" + Date.now();
      return fetch(endpoint, { method: "GET", cache: "no-store" })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (data) {
          if (!data || !data.ok || !Array.isArray(data.submissions)) return;
          var readIds = loadIdSet(READ_IDS_KEY);
          var deletedIds = loadIdSet(DELETED_IDS_KEY);
          var localList = loadLocalSubmissions();
          var byId = {};

          localList.forEach(function (item) {
            if (item && item.id && deletedIds.indexOf(item.id) === -1) {
              byId[item.id] = item;
            }
          });

          data.submissions.forEach(function (row) {
            var id = String(row.id || "").trim();
            if (!id || deletedIds.indexOf(id) !== -1) return;
            var existing = byId[id];
            var serverStatus = String(row.status || "New").trim() || "New";
            var isLocallyRead = readIds.indexOf(id) !== -1 || (existing && existing.unread === false);
            var finalStatus = isLocallyRead && serverStatus === "New" ? (existing && existing.status && existing.status !== "New" ? existing.status : "Read") : serverStatus;
            byId[id] = {
              id: id,
              submittedAt: row.submittedAt || (existing && existing.submittedAt) || new Date().toISOString(),
              name: row.name || (existing && existing.name) || "Website Visitor",
              email: row.email || (existing && existing.email) || "Not provided",
              phone: row.phone || (existing && existing.phone) || "",
              product: row.product || (existing && existing.product) || "Handmade Requirement",
              message: row.message || (existing && existing.message) || "",
              status: finalStatus,
              unread: finalStatus === "New" && !isLocallyRead,
              page: row.page || (existing && existing.page) || "website"
            };
          });

          var merged = Object.keys(byId).map(function (k) { return byId[k]; });
          merged.sort(function (a, b) {
            return String(b.submittedAt || "").localeCompare(String(a.submittedAt || ""));
          });
          state.submissions = merged.slice(0, 300);
          saveLocalSubmissions(state.submissions);
          renderSubmissions();
        })
        .catch(function () { /* stay gracefully on local list if offline */ });
    }

    var cloudPollTimer = null;
    function ensureCloudNotificationPoll() {
      if (cloudPollTimer) return;
      cloudPollTimer = setInterval(function () {
        if (!dashView.hidden && !document.hidden) {
          fetchCloudNotifications();
        }
      }, 30000);
    }

    function loadAdminData() {
      state.products = loadLocalProducts();
      syncCategoryDatalist();
      // Start fresh (0 fake rows — only real WhatsApp & Contact requirement notifications)
      state.submissions = loadLocalSubmissions();
      renderProducts();
      renderSubmissions();
      fetchCloudNotifications();
      ensureCloudNotificationPoll();
    }

    /* ---------- Render Products (1–3 Images + Editable Offer + Custom Category + Modal) ---------- */
    var prodTbody = document.getElementById("products-tbody");
    var prodForm = document.getElementById("product-form");
    var productModal = document.getElementById("product-modal");
    var closeProductModalBtn = document.getElementById("close-product-modal-btn");
    var cancelProductModalBtn = document.getElementById("cancel-product-modal-btn");

    function openProductModal() {
      if (!productModal) return;
      productModal.hidden = false;
      document.body.style.overflow = "hidden";
      setTimeout(function () { if (prodForm && prodForm.name) prodForm.name.focus(); }, 60);
    }

    function closeProductModal() {
      if (!productModal) return;
      productModal.hidden = true;
      document.body.style.overflow = "";
    }

    if (closeProductModalBtn) closeProductModalBtn.addEventListener("click", closeProductModal);
    if (cancelProductModalBtn) cancelProductModalBtn.addEventListener("click", closeProductModal);
    if (productModal) {
      productModal.addEventListener("click", function (ev) {
        if (ev.target === productModal) closeProductModal();
      });
    }
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && productModal && !productModal.hidden) closeProductModal();
    });

    var editingOriginalId = "";

    function fillProductForm(p) {
      editingOriginalId = p.id || "";
      prodForm.id.value = p.id || "";
      prodForm.name.value = p.name || "";
      prodForm.category.value = p.categoryLabel || categoryDisplayLabel(p.category);
      prodForm.badge.value = p.badge || "";
      prodForm.offer.value = p.offer || "";
      prodForm.price.value = p.price || "";
      prodForm.sortOrder.value = p.sortOrder || 100;
      prodForm.image.value = p.image || "";
      prodForm.image2.value = p.image2 || "";
      prodForm.image3.value = p.image3 || "";
      prodForm.description.value = p.description || "";
      prodForm.visible.checked = p.visible !== false;
      if (prodForm.featured) prodForm.featured.checked = p.featured !== false;
      document.getElementById("product-form-title").textContent = "Edit Product: " + p.name;
      openProductModal();
    }

    function resetProductForm() {
      editingOriginalId = "";
      prodForm.reset();
      prodForm.visible.checked = true;
      if (prodForm.featured) prodForm.featured.checked = true;
      document.getElementById("product-form-title").textContent = "Add New Product";
    }
    document.getElementById("prod-reset-btn").addEventListener("click", resetProductForm);

    if (newProductBtn) {
      newProductBtn.addEventListener("click", function () {
        resetProductForm();
        openProductModal();
      });
    }

    function renderProducts() {
      document.getElementById("stat-products").textContent = String(state.products.length);
      document.getElementById("stat-visible").textContent = String(state.products.filter(function (p) { return p.visible !== false; }).length);

      var rows = state.products.map(function (p) {
        var imgs = [p.image, p.image2, p.image3].filter(Boolean);
        var thumbNodes = imgs.map(function (src, idx) {
          return SEC.el("img", {
            class: "admin-table__thumb",
            src: src,
            alt: p.name + " view " + (idx + 1),
            title: "Image " + (idx + 1)
          });
        });

        var quickFile = SEC.el("input", { type: "file", accept: "image/*" });
        quickFile.hidden = true;
        quickFile.addEventListener("change", function () {
          var f = quickFile.files && quickFile.files[0];
          if (!f) return;
          fileToDataUrl(f).then(function (dataUrl) {
            p.image = dataUrl;
            saveLocalProducts(state.products);
            renderProducts();
            if (liveApi) apiPost({ action: "saveProduct", product: p });
            toast("Updated main image for " + p.name);
          });
        });
        var changeImgBtn = SEC.el("label", {
          class: "btn btn--ghost btn--small img-upload-btn",
          title: "Change product photo directly",
          text: "Change Photo"
        }, [quickFile]);

        return SEC.el("tr", {}, [
          SEC.el("td", {}, [
            SEC.el("div", { class: "admin-thumbs-row" }, thumbNodes),
            SEC.el("div", { class: "privacy-note", text: imgs.length + (imgs.length === 1 ? " image" : " images") }),
            changeImgBtn
          ]),
          SEC.el("td", {}, [
            SEC.el("strong", { text: p.name }),
            p.badge ? SEC.el("div", { class: "product-card__cat", text: p.badge }) : null,
            p.offer ? SEC.el("span", { class: "admin-offer-pill", text: p.offer }) : null,
            SEC.el("div", { class: "privacy-note", text: p.price || "Price on request" })
          ]),
          SEC.el("td", { text: p.categoryLabel || categoryDisplayLabel(p.category) }),
          SEC.el("td", { text: (p.visible !== false ? "Visible" : "Hidden") + (p.featured ? " · Home" : "") }),
          SEC.el("td", {}, [
            SEC.el("div", { class: "panel-actions" }, [
              SEC.el("button", { type: "button", class: "btn btn--ghost btn--small", text: "Edit", onclick: function () { fillProductForm(p); } }),
              SEC.el("button", { type: "button", class: "btn btn--ghost btn--small btn-danger", text: "Delete", onclick: function () { removeProduct(p.id); } })
            ])
          ])
        ]);
      });
      prodTbody.replaceChildren.apply(prodTbody, rows);
    }

    prodForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = SEC.cleanText(prodForm.name.value, 80);
      var rawImg1 = (prodForm.image.value || "").trim();
      if (!name) { toast("Please enter the Candle Name."); prodForm.name.focus(); return; }
      if (!rawImg1) { toast("Image 1 (Main Image) is required (*Important)."); prodForm.image.focus(); return; }

      var catInfo = normalizeCategorySlug(prodForm.category.value);
      var id = SEC.cleanText(prodForm.id.value, 60).toLowerCase() || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
      var rawImg2 = (prodForm.image2.value || "").trim();
      var rawImg3 = (prodForm.image3.value || "").trim();

      var product = {
        id: id,
        name: name,
        category: catInfo.slug,
        categoryLabel: catInfo.label,
        badge: SEC.cleanText(prodForm.badge.value, 24),
        offer: SEC.cleanText(prodForm.offer.value, 40),
        price: SEC.cleanText(prodForm.price.value, 20),
        sortOrder: Number(prodForm.sortOrder.value) || 100,
        image: SEC.safeImageSrc(rawImg1),
        image2: rawImg2 ? SEC.safeImageSrc(rawImg2) : "",
        image3: rawImg3 ? SEC.safeImageSrc(rawImg3) : "",
        description: SEC.cleanText(prodForm.description.value, 500, true),
        visible: prodForm.visible.checked,
        featured: prodForm.featured ? prodForm.featured.checked : true
      };
      if (!product.description) { toast("Please enter a description."); prodForm.description.focus(); return; }

      var idx = editingOriginalId
        ? state.products.findIndex(function (x) { return x.id === editingOriginalId; })
        : state.products.findIndex(function (x) { return x.id === product.id; });
      if (idx >= 0) state.products[idx] = product;
      else state.products.push(product);
      saveLocalProducts(state.products);
      syncCategoryDatalist();
      resetProductForm();
      renderProducts();
      closeProductModal();
      if (liveApi) apiPost({ action: "saveProduct", product: product });
      toast("Product saved with " + [product.image, product.image2, product.image3].filter(Boolean).length + " image(s).");
    });

    function removeProduct(id) {
      state.products = state.products.filter(function (p) { return p.id !== id; });
      saveLocalProducts(state.products);
      renderProducts();
      if (liveApi) apiPost({ action: "deleteProduct", id: id });
      toast("Product removed.");
    }

    /* ---------- Render Submissions / WhatsApp Requirement Notifications (Click to Read -> Decreases Counter) ---------- */
    var subTbody = document.getElementById("submissions-tbody");
    var tabNotifBadge = document.getElementById("tab-notif-badge");
    var clearSubsBtn = document.getElementById("clear-submissions-btn");

    function isUnreadSubmission(s) {
      return s && (s.unread === true || (s.unread === undefined && s.status === "New"));
    }

    function updateNotificationCountUI() {
      var unreadCount = state.submissions.filter(isUnreadSubmission).length;
      var statEl = document.getElementById("stat-submissions");
      if (statEl) statEl.textContent = String(unreadCount);
      if (tabNotifBadge) {
        tabNotifBadge.textContent = String(unreadCount);
        tabNotifBadge.hidden = unreadCount === 0;
      }
      window.dispatchEvent(new CustomEvent("bfw:admin-notif-synced"));
    }

    function markSubmissionAsRead(s) {
      if (!isUnreadSubmission(s)) return;
      s.unread = false;
      if (s.status === "New") s.status = "Read";
      addIdToSet(READ_IDS_KEY, s.id);
      saveLocalSubmissions(state.submissions);
      renderSubmissions();
      if (liveApi) apiPost({ action: "updateSubmissionStatus", id: s.id, status: s.status });
      toast("Notification marked as read (" + state.submissions.filter(isUnreadSubmission).length + " unread remaining).");
    }

    function renderSubmissions() {
      updateNotificationCountUI();

      if (!state.submissions.length) {
        subTbody.replaceChildren(
          SEC.el("tr", {}, [
            SEC.el("td", {
              colspan: "7",
              text: "No requirement notifications yet. Click any WhatsApp Chat requirement on the website to receive live notifications here."
            })
          ])
        );
        return;
      }

      var rows = state.submissions.map(function (s) {
        var unread = isUnreadSubmission(s);
        var sel = SEC.el("select", { class: "status-select", "aria-label": "Status for " + s.name },
          ["New", "Read", "Replied", "Closed"].map(function (st) {
            return SEC.el("option", { value: st, text: st, selected: s.status === st });
          })
        );
        sel.addEventListener("click", function (ev) { ev.stopPropagation(); });
        sel.addEventListener("change", function () {
          s.status = sel.value;
          s.unread = (sel.value === "New");
          if (s.unread) removeIdFromSet(READ_IDS_KEY, s.id);
          else addIdToSet(READ_IDS_KEY, s.id);
          saveLocalSubmissions(state.submissions);
          renderSubmissions();
          if (liveApi) apiPost({ action: "updateSubmissionStatus", id: s.id, status: sel.value });
          toast("Notification status updated to " + sel.value + ".");
        });

        var tr = SEC.el("tr", {
          class: unread ? "is-unread-row" : "is-read-row",
          title: unread ? "Click to mark this notification as read" : "Read notification",
          onclick: function () {
            if (unread) markSubmissionAsRead(s);
          }
        }, [
          SEC.el("td", { text: (s.submittedAt || "").slice(0, 16).replace("T", " ") }),
          SEC.el("td", {}, [
            unread ? SEC.el("span", { class: "unread-dot", "aria-hidden": "true" }) : null,
            SEC.el("strong", { text: s.name })
          ]),
          SEC.el("td", {}, [
            SEC.el("div", { text: s.email }),
            SEC.el("div", { class: "privacy-note", text: s.phone })
          ]),
          SEC.el("td", {}, [SEC.el("strong", { text: s.product || "—" })]),
          SEC.el("td", { text: s.message }),
          SEC.el("td", {}, [sel]),
          SEC.el("td", {}, [
            SEC.el("div", { class: "panel-actions" }, [
              unread
                ? SEC.el("button", {
                    type: "button",
                    class: "btn btn--primary btn--small",
                    text: "Read",
                    onclick: function (ev) {
                      ev.stopPropagation();
                      markSubmissionAsRead(s);
                    }
                  })
                : null,
              SEC.el("button", {
                type: "button",
                class: "btn btn--ghost btn--small btn-danger",
                text: "Delete",
                onclick: function (ev) {
                  ev.stopPropagation();
                  addIdToSet(DELETED_IDS_KEY, s.id);
                  state.submissions = state.submissions.filter(function (x) { return x.id !== s.id; });
                  saveLocalSubmissions(state.submissions);
                  renderSubmissions();
                  toast("Notification removed.");
                }
              })
            ])
          ])
        ]);
        return tr;
      });
      subTbody.replaceChildren.apply(subTbody, rows);
    }

    document.getElementById("refresh-submissions-btn").addEventListener("click", loadAdminData);
    if (clearSubsBtn) {
      clearSubsBtn.addEventListener("click", function () {
        state.submissions.forEach(function (s) { if (s && s.id) addIdToSet(DELETED_IDS_KEY, s.id); });
        state.submissions = [];
        saveLocalSubmissions([]);
        renderSubmissions();
        toast("All notifications cleared — fresh start.");
      });
    }

    // Live sync across tabs when a visitor clicks a WhatsApp requirement on index.html / shop.html / about.html / contact.html
    window.addEventListener("storage", function (e) {
      if (e.key === ENQUIRIES_KEY) {
        state.submissions = loadLocalSubmissions();
        renderSubmissions();
      }
    });
    window.addEventListener("bfw:notifications-updated", function () {
      state.submissions = loadLocalSubmissions();
      renderSubmissions();
    });

    /* ---------- Safe CSV Exports ---------- */
    function downloadCsv(filename, headers, rows) {
      var lines = [headers.map(SEC.csvCell).join(",")];
      rows.forEach(function (r) { lines.push(r.map(SEC.csvCell).join(",")); });
      var blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = SEC.el("a", { href: url, download: filename });
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }

    document.getElementById("export-products-btn").addEventListener("click", function () {
      downloadCsv("bfw-products.csv", ["ID", "Name", "Category", "Badge", "Offer", "Price", "Image1", "Image2", "Image3", "Visible", "Description"],
        state.products.map(function (p) { return [p.id, p.name, p.categoryLabel || p.category, p.badge, p.offer || "", p.price, p.image, p.image2 || "", p.image3 || "", p.visible, p.description]; }));
    });

    document.getElementById("export-submissions-btn").addEventListener("click", function () {
      downloadCsv("bfw-enquiries.csv", ["ID", "SubmittedAt", "Name", "Email", "Phone", "Product", "Status", "Message"],
        state.submissions.map(function (s) { return [s.id, s.submittedAt, s.name, s.email, s.phone, s.product, s.status, s.message]; }));
    });

    /* ---------- 3. Change Admin Name & Password (ALWAYS Requires Current/Old Password + Re-Login) ---------- */
    document.getElementById("password-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var form = e.currentTarget;
      var submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      showBoxLoading(pwdChangeStatus);

      var nextPwdPlain = form.newPassword ? form.newPassword.value : "";
      auth.changeCredentials({
        currentPassword: form.currentPassword ? form.currentPassword.value : "",
        newAdminName: form.newAdminId ? form.newAdminId.value : "",
        newPassword: nextPwdPlain,
        confirmPassword: form.confirmNewPassword ? form.confirmNewPassword.value : "",
        csrfToken: auth.getCsrfToken()
      }).then(function (res) {
        if (!res.ok) {
          showBoxStatus(pwdChangeStatus, "error", res.error);
          return;
        }
        form.reset();
        return sendPasswordChangedEmail(res.registeredEmail, "Admin Name & Password Changed", res.adminName, nextPwdPlain).then(function (mailRes) {
          var doneMsg = (mailRes && mailRes.ok)
            ? "Admin Name & Password updated and sent to your registered email. Please sign in again."
            : "Admin Name & Password updated. Please sign in again.";
          showBoxStatus(pwdChangeStatus, "success", doneMsg);
          toast("Admin Name & Password updated!");
          setTimeout(function () {
            showLogin(doneMsg, "success");
          }, 700);
        });
      }).finally(function () {
        if (submitBtn) submitBtn.disabled = false;
      });
    });

    /* ---------- Santa AI Chatbot ON / OFF Admin Control ---------- */
    var SANTA_BOT_KEY = "bfw_santa_bot_enabled";
    var santaToggle = document.getElementById("santa-bot-toggle");
    var santaStateLabel = document.getElementById("santa-bot-state-label");

    function syncSantaToggleUI() {
      var enabled = localStorage.getItem(SANTA_BOT_KEY) !== "false";
      if (santaToggle) santaToggle.checked = enabled;
      if (santaStateLabel) santaStateLabel.textContent = enabled ? "ON" : "OFF";
    }
    syncSantaToggleUI();

    if (santaToggle) {
      santaToggle.addEventListener("change", function () {
        var enabled = Boolean(santaToggle.checked);
        localStorage.setItem(SANTA_BOT_KEY, enabled ? "true" : "false");
        if (santaStateLabel) santaStateLabel.textContent = enabled ? "ON" : "OFF";
        window.dispatchEvent(new CustomEvent("bfw:santa-toggle", { detail: { enabled: enabled } }));
        toast("Santa AI Chatbot turned " + (enabled ? "ON" : "OFF") + ".");
      });
    }

    window.addEventListener("storage", function (e) {
      if (e.key === SANTA_BOT_KEY) syncSantaToggleUI();
    });

    /* ---------- Auto-Stop Side Video When Screen Size Decreases & Play When Increased ---------- */
    var sideVideos = Array.prototype.slice.call(document.querySelectorAll(".auth-split__video"));
    var mqSmall = window.matchMedia("(max-width: 900px)");
    function syncSideVideoByScreenSize() {
      sideVideos.forEach(function (v) {
        if (mqSmall.matches) {
          try { v.pause(); } catch (e) { /* ignore */ }
        } else if (!loginView.hidden || (setupView && !setupView.hidden)) {
          var p = v.play();
          if (p && p.catch) p.catch(function () {});
        }
      });
    }
    if (mqSmall && mqSmall.addEventListener) {
      mqSmall.addEventListener("change", syncSideVideoByScreenSize);
    }
    window.addEventListener("resize", syncSideVideoByScreenSize, { passive: true });

    /* ---------- Application Start Flow: Setup (Once Only) -> Admin Login -> Admin Dashboard ---------- */
    auth.wipeLegacyPlaintext();
    if (auth.isSetupCompleted()) {
      removeSetupViewPermanently();
      auth.getCurrentSession().then(function (session) {
        if (session) {
          showDashboard();
        } else {
          showLogin();
        }
        syncSideVideoByScreenSize();
      });
    } else {
      checkServerSetupStatus().then(function (alreadyConfiguredOnServer) {
        if (alreadyConfiguredOnServer) {
          serverSetupCompleted = true;
          removeSetupViewPermanently();
          showLogin();
        } else {
          showSetupView();
        }
        syncSideVideoByScreenSize();
      });
    }
  });
})();
