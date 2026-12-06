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
    payload = Object.assign({}, payload || {});
    payload.token = state.token;
    if (window.BFW_CLOUD && window.BFW_API_READY && window.BFW_API_READY()) {
      return window.BFW_CLOUD.post(payload);
    }
    var url = CFG.APPS_SCRIPT_WEB_APP_URL;
    if (!url) return Promise.resolve({ ok: false, offline: true });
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

  /** Converts a chosen local File into a compact JPEG data URL (<= 42 KB) so it syncs cleanly to the central cloud DB */
  function fileToDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var maxSide = 480;
          var scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
          var w = Math.max(1, Math.round(img.width * scale));
          var h = Math.max(1, Math.round(img.height * scale));
          var canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          var quality = 0.78;
          var out = canvas.toDataURL("image/jpeg", quality);
          while (out.length > 42000 && quality > 0.35) {
            quality -= 0.1;
            out = canvas.toDataURL("image/jpeg", quality);
          }
          resolve(out);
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
      var live = refreshApiStatus();
      var verifyPromise = (live && state.token && window.BFW_CLOUD)
        ? window.BFW_CLOUD.post({ action: "verify", token: state.token }).then(function (r) { return Boolean(r && r.ok); })
        : auth.getCurrentSession().then(function (s) { return Boolean(s); });
      verifyPromise.then(function (valid) {
        if (!valid) { showLogin(); return; }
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
      if (window.BFW_CLOUD && window.BFW_API_READY && window.BFW_API_READY()) {
        return window.BFW_CLOUD.post(payload);
      }
      return Promise.resolve({ ok: false, offline: true, error: "Central cloud database not configured." });
    }

    function checkServerSetupStatus() {
      if (!window.BFW_API_READY || !window.BFW_API_READY() || !window.BFW_CLOUD) return Promise.resolve(false);
      return window.BFW_CLOUD.get("setupStatus")
        .then(function (data) { return Boolean(data && data.ok && data.setupCompleted === true); })
        .catch(function () { return false; });
    }

    /* ---------- Email Dispatch Helpers (Central Cloud Recovery — No Sign-In Reset Box) ---------- */
    function sendRecoveryEmail(recoveryData) {
      if (!window.BFW_API_READY || !window.BFW_API_READY() || !window.BFW_CLOUD) {
        return Promise.resolve({ ok: false, offline: true });
      }
      var reqId = "rcv_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
      var activeName = (recoveryData && (recoveryData.adminName || recoveryData.registeredEmail)) || "";
      var activePwd = (recoveryData && recoveryData.currentPassword) || "";
      var regEmail = (recoveryData && recoveryData.registeredEmail) || "";
      return window.BFW_CLOUD.post({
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
      });
    }

    /* ---------- 1. First-Time Admin Setup Form (One-Time Globally in Central Cloud DB) ---------- */
    if (setupForm) {
      setupForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var btn = setupForm.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        showBoxLoading(setupStatus);

        var setupName = setupForm.adminName ? setupForm.adminName.value.trim() : "";
        var setupEmail = setupForm.registeredEmail ? setupForm.registeredEmail.value.trim().toLowerCase() : "";
        var setupPwd = setupForm.password ? setupForm.password.value : "";
        var setupConfirm = setupForm.confirmPassword ? setupForm.confirmPassword.value : "";

        var nameV = AUTH_LIB.validateAdminName(setupName);
        if (!nameV.ok) { showBoxStatus(setupStatus, "error", nameV.error); if (btn) btn.disabled = false; return; }
        var emailV = AUTH_LIB.validateEmail(setupEmail);
        if (!emailV.ok) { showBoxStatus(setupStatus, "error", emailV.error); if (btn) btn.disabled = false; return; }
        var pwdV = AUTH_LIB.validatePasswordStrength(setupPwd);
        if (!pwdV.ok) { showBoxStatus(setupStatus, "error", pwdV.error); if (btn) btn.disabled = false; return; }
        if (setupPwd !== setupConfirm) { showBoxStatus(setupStatus, "error", "Passwords do not match."); if (btn) btn.disabled = false; return; }

        var live = refreshApiStatus();
        var setupPromise = live
          ? postAppsScriptJson({
              action: "setupAdmin",
              adminName: nameV.value,
              registeredEmail: emailV.value,
              password: setupPwd
            })
          : auth.completeInitialSetup({
              adminName: nameV.value,
              registeredEmail: emailV.value,
              password: setupPwd,
              confirmPassword: setupConfirm
            });

        setupPromise.then(function (res) {
          if (!res || !res.ok) {
            showBoxStatus(setupStatus, "error", (res && res.error) || "Could not complete admin setup.");
            if (res && res.code === "ALREADY_CONFIGURED") {
              serverSetupCompleted = true;
              removeSetupViewPermanently();
              showLogin("Admin account is already configured. Please sign in.", "info");
            }
            return;
          }
          serverSetupCompleted = true;
          setupForm.reset();
          showBoxStatus(setupStatus, "success", "Admin setup completed! Please sign in.");
          toast("Admin setup completed!");
          setTimeout(function () {
            removeSetupViewPermanently();
            showLogin("Admin setup completed and saved to central database. Please sign in.", "success");
          }, 550);
        }).finally(function () {
          if (btn) btn.disabled = false;
        });
      });
    }

    /* ---------- 4. Forgot Password (Emails Current/Old Admin Name & Password from Central Cloud — No Sign-In Reset Box) ---------- */
    if (forgotPwdBtn) {
      forgotPwdBtn.addEventListener("click", function () {
        forgotPwdBtn.disabled = true;
        showBoxLoading(loginStatus);

        var live = refreshApiStatus();
        var reqPromise = live
          ? sendRecoveryEmail({})
          : auth.requestPasswordReset().then(function (res) {
              if (!res.ok) return res;
              return sendRecoveryEmail(res);
            });

        reqPromise.then(function (mailRes) {
          if (mailRes && mailRes.offline) {
            showStatus("error", "Email service is not connected yet. Configure your Google Apps Script Web App URL in js/config.js.");
            return;
          }
          if (!mailRes || !mailRes.ok) {
            showStatus("error", (mailRes && mailRes.error) || "Could not send recovery email right now. Please try again.");
            return;
          }
          showStatus("success", "Your current Admin Name & Password have been sent to your registered email. Sign in to change them in the Admin Panel.");
          toast("Recovery email sent!");
        }).finally(function () {
          forgotPwdBtn.disabled = false;
        });
      });
    }

    /* ---------- 2. Admin Login (Verified Against Central Cloud Database) ---------- */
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

      var loginPromise = liveApi
        ? postAppsScriptJson({ action: "login", adminName: enteredId, password: pwd })
        : auth.login({ adminName: enteredId, password: pwd });

      loginPromise.then(function (res) {
        if (!res || !res.ok) {
          showStatus("error", (res && res.error) || "Invalid credentials. Please try again.");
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

    /* ---------- Central Cloud Data Loading & Real-Time Polling (Single Source of Truth) ---------- */
    var seededDefaultProductsOnce = false;
    var syncInFlight = false;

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

    function publishAdminStateForHelpers() {
      window.BFW_ADMIN_STATE = {
        products: state.products,
        submissions: state.submissions,
        settings: state.settings || { santaBotEnabled: true }
      };
    }

    function applyCloudSubmissions(list) {
      var rows = Array.isArray(list) ? list : [];
      state.submissions = rows.map(function (row) {
        var st = String(row.status || "New").trim() || "New";
        return {
          id: String(row.id || "").trim(),
          submittedAt: row.submittedAt || new Date().toISOString(),
          name: row.name || "Website Visitor",
          email: row.email || "Not provided",
          phone: row.phone || "",
          product: row.product || "Handmade Requirement",
          message: row.message || "",
          status: st,
          unread: st === "New",
          page: row.page || "website"
        };
      }).filter(function (s) { return Boolean(s.id); });
      state.submissions.sort(function (a, b) {
        return String(b.submittedAt || "").localeCompare(String(a.submittedAt || ""));
      });
      publishAdminStateForHelpers();
      renderSubmissions();
    }

    function applyCloudSettings(settings) {
      var enabled = !(settings && settings.santaBotEnabled === false);
      state.settings = { santaBotEnabled: enabled };
      if (santaToggle) santaToggle.checked = enabled;
      if (santaStateLabel) santaStateLabel.textContent = enabled ? "ON" : "OFF";
      publishAdminStateForHelpers();
      window.dispatchEvent(new CustomEvent("bfw:santa-toggle", { detail: { enabled: enabled } }));
    }

    /** Pulls latest Products, Submissions, and Settings directly from the Central Cloud Database */
    function syncAdminFromCloud(silent) {
      liveApi = refreshApiStatus();
      if (!liveApi || !window.BFW_CLOUD) {
        state.products = (window.BFW_PRODUCTS || []).map(function (p) { return Object.assign({}, p); });
        state.submissions = [];
        syncCategoryDatalist();
        publishAdminStateForHelpers();
        renderProducts();
        renderSubmissions();
        return Promise.resolve();
      }
      if (syncInFlight) return Promise.resolve();
      syncInFlight = true;
      return apiPost({ action: "adminSync" })
        .then(function (data) {
          if (!data || !data.ok) {
            if (data && data.code === "AUTH") {
              showLogin("Session expired or credentials changed on another device. Please sign in again.", "error");
              return;
            }
            if (!silent) toast((data && data.error) || "Could not sync with central cloud database.");
            return;
          }
          var cloudProds = Array.isArray(data.products) ? data.products : [];
          // First-time seed: if central Products sheet is completely empty, upload default catalogue once
          if (!cloudProds.length && !seededDefaultProductsOnce && Array.isArray(window.BFW_PRODUCTS) && window.BFW_PRODUCTS.length) {
            seededDefaultProductsOnce = true;
            return apiPost({ action: "importProducts", products: window.BFW_PRODUCTS }).then(function () {
              syncInFlight = false;
              return syncAdminFromCloud(true);
            });
          }
          state.products = cloudProds;
          syncCategoryDatalist();
          applyCloudSettings(data.settings || { santaBotEnabled: true });
          applyCloudSubmissions(data.submissions || []);
          renderProducts();
        })
        .catch(function () {
          if (!silent) toast("Temporary network error while syncing with cloud database.");
        })
        .finally(function () {
          syncInFlight = false;
        });
    }

    var cloudPollTimer = null;
    function ensureCloudSyncPoll() {
      if (cloudPollTimer) return;
      cloudPollTimer = setInterval(function () {
        if (!dashView.hidden && !document.hidden) {
          syncAdminFromCloud(true);
        }
      }, 8000);
      window.addEventListener("focus", function () {
        if (!dashView.hidden) syncAdminFromCloud(true);
      });
      document.addEventListener("visibilitychange", function () {
        if (!document.hidden && !dashView.hidden) syncAdminFromCloud(true);
      });
    }

    function loadAdminData() {
      syncAdminFromCloud(false);
      ensureCloudSyncPoll();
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
            var updated = Object.assign({}, p, { image: dataUrl });
            apiPost({ action: "saveProduct", product: updated }).then(function (res) {
              if (!res || !res.ok) {
                toast((res && res.error) || "Could not save photo to central cloud.");
                return;
              }
              toast("Synced updated photo for " + p.name + " to all devices.");
              syncAdminFromCloud(true);
            });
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

      var submitBtn = prodForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      apiPost({ action: "saveProduct", product: product }).then(function (res) {
        if (!res || !res.ok) {
          toast((res && res.error) || "Could not save product to central cloud database.");
          return;
        }
        resetProductForm();
        closeProductModal();
        toast("Product saved to central database and synced to all devices.");
        syncAdminFromCloud(true);
      }).finally(function () {
        if (submitBtn) submitBtn.disabled = false;
      });
    });

    function removeProduct(id) {
      apiPost({ action: "deleteProduct", id: id }).then(function (res) {
        if (!res || !res.ok) {
          toast((res && res.error) || "Could not delete product from central database.");
          return;
        }
        toast("Product removed across all devices.");
        syncAdminFromCloud(true);
      });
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
      publishAdminStateForHelpers();
      renderSubmissions();
      apiPost({ action: "updateSubmissionStatus", id: s.id, status: s.status }).then(function (res) {
        if (!res || !res.ok) toast((res && res.error) || "Could not update status in cloud.");
        else toast("Notification marked as read across all devices.");
        syncAdminFromCloud(true);
      });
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
          var nextStatus = sel.value;
          s.status = nextStatus;
          s.unread = (nextStatus === "New");
          publishAdminStateForHelpers();
          renderSubmissions();
          apiPost({ action: "updateSubmissionStatus", id: s.id, status: nextStatus }).then(function (res) {
            if (!res || !res.ok) toast((res && res.error) || "Could not update status in cloud.");
            else toast("Notification status updated to " + nextStatus + " across all devices.");
            syncAdminFromCloud(true);
          });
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
                  apiPost({ action: "deleteSubmission", id: s.id }).then(function (res) {
                    if (!res || !res.ok) {
                      toast((res && res.error) || "Could not delete notification from cloud.");
                      return;
                    }
                    toast("Notification removed across all devices.");
                    syncAdminFromCloud(true);
                  });
                }
              })
            ])
          ])
        ]);
        return tr;
      });
      subTbody.replaceChildren.apply(subTbody, rows);
    }

    document.getElementById("refresh-submissions-btn").addEventListener("click", function () { syncAdminFromCloud(false); });
    if (clearSubsBtn) {
      clearSubsBtn.addEventListener("click", function () {
        apiPost({ action: "clearSubmissions" }).then(function (res) {
          if (!res || !res.ok) {
            toast((res && res.error) || "Could not clear notifications in cloud.");
            return;
          }
          toast("All notifications cleared across all devices.");
          syncAdminFromCloud(true);
        });
      });
    }

    // Also refresh immediately if another tab on the same browser records a click
    window.addEventListener("bfw:notifications-updated", function () {
      if (!dashView.hidden) syncAdminFromCloud(true);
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

    /* ---------- 3. Change Admin Name & Password (Verified Against Central Cloud Old Password + Synced Globally) ---------- */
    document.getElementById("password-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var form = e.currentTarget;
      var submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      showBoxLoading(pwdChangeStatus);

      var curPwd = form.currentPassword ? form.currentPassword.value : "";
      var nextName = form.newAdminId ? form.newAdminId.value.trim() : "";
      var nextPwdPlain = form.newPassword ? form.newPassword.value : "";
      var confirmPwd = form.confirmNewPassword ? form.confirmNewPassword.value : "";

      var nameV = AUTH_LIB.validateAdminName(nextName);
      if (!nameV.ok) { showBoxStatus(pwdChangeStatus, "error", nameV.error); if (submitBtn) submitBtn.disabled = false; return; }
      var pwdV = AUTH_LIB.validatePasswordStrength(nextPwdPlain);
      if (!pwdV.ok) { showBoxStatus(pwdChangeStatus, "error", pwdV.error); if (submitBtn) submitBtn.disabled = false; return; }
      if (nextPwdPlain !== confirmPwd) { showBoxStatus(pwdChangeStatus, "error", "New password and confirmation do not match."); if (submitBtn) submitBtn.disabled = false; return; }

      var live = refreshApiStatus();
      var changePromise = live
        ? apiPost({
            action: "changePassword",
            currentPassword: curPwd,
            newAdminName: nameV.value,
            newPassword: nextPwdPlain
          })
        : auth.changeCredentials({
            currentPassword: curPwd,
            newAdminName: nameV.value,
            newPassword: nextPwdPlain,
            confirmPassword: confirmPwd,
            csrfToken: auth.getCsrfToken()
          });

      changePromise.then(function (res) {
        if (!res || !res.ok) {
          showBoxStatus(pwdChangeStatus, "error", (res && res.error) || "Could not update credentials.");
          return;
        }
        form.reset();
        var doneMsg = res.message || "Admin Name & Password updated and sent to your registered email. Please sign in again.";
        showBoxStatus(pwdChangeStatus, "success", doneMsg);
        toast("Admin Name & Password updated!");
        setTimeout(function () {
          showLogin(doneMsg, "success");
        }, 700);
      }).finally(function () {
        if (submitBtn) submitBtn.disabled = false;
      });
    });

    /* ---------- Santa AI Chatbot ON / OFF Admin Control (Saved in Central Cloud DB for All Devices) ---------- */
    var santaToggle = document.getElementById("santa-bot-toggle");
    var santaStateLabel = document.getElementById("santa-bot-state-label");

    if (santaToggle) {
      santaToggle.addEventListener("change", function () {
        var enabled = Boolean(santaToggle.checked);
        if (santaStateLabel) santaStateLabel.textContent = enabled ? "ON" : "OFF";
        apiPost({ action: "saveSettings", settings: { santaBotEnabled: enabled } }).then(function (res) {
          if (!res || !res.ok) {
            toast((res && res.error) || "Could not sync Santa AI Chatbot setting to cloud.");
            syncAdminFromCloud(true);
            return;
          }
          window.dispatchEvent(new CustomEvent("bfw:santa-toggle", { detail: { enabled: enabled } }));
          toast("Santa AI Chatbot turned " + (enabled ? "ON" : "OFF") + " across all devices.");
        });
      });
    }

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

    /* ---------- Application Start Flow: Central Cloud Setup Status -> Admin Login -> Admin Dashboard ---------- */
    auth.wipeLegacyPlaintext();
    liveApi = refreshApiStatus();
    if (liveApi) {
      checkServerSetupStatus().then(function (alreadyConfiguredOnServer) {
        if (alreadyConfiguredOnServer) {
          serverSetupCompleted = true;
          removeSetupViewPermanently();
          if (state.token) {
            showDashboard();
          } else {
            showLogin();
          }
        } else {
          showSetupView();
        }
        syncSideVideoByScreenSize();
      });
    } else if (auth.isSetupCompleted()) {
      removeSetupViewPermanently();
      auth.getCurrentSession().then(function (session) {
        if (session) showDashboard();
        else showLogin();
        syncSideVideoByScreenSize();
      });
    } else {
      showSetupView();
      syncSideVideoByScreenSize();
    }
  });
})();
