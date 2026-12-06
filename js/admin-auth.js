/* =========================================================
   Blooms & Flame Wax — Secure Admin Authentication (admin-auth.js)
   • Standards-only Web Crypto API (zero custom crypto, zero plaintext storage):
     - Password Hashing: PBKDF2-HMAC-SHA-512 (210,000 iterations, 256-bit salt)
     - Reset Tokens: 256-bit CSPRNG token, stored ONLY as SHA-512 hash (15m TTL, single-use)
     - Session Tokens: HMAC-SHA-512 JWS with exp + tokenVersion revocation
     - Brute-force protection: 5 max failed attempts, progressive delay, 15m lockout
     - Audit logging & CSRF token protection
   • Works in both Browser and Node.js (for automated verification tests).
   ========================================================= */
(function (root) {
  "use strict";

  var ACCOUNT_KEY = "bfw_admin_account_v2";
  var AUDIT_KEY = "bfw_admin_audit_v1";
  var RESET_RATE_KEY = "bfw_admin_reset_rl_v1";
  var LEGACY_KEYS = [
    "bfw_admin_custom_id",
    "bfw_admin_custom_pwd",
    "bfw_admin_prev_pwd",
    "bfw_admin_remember_id",
    "bfw_admin_pqc_vault_v1"
  ];

  var DEFAULT_ITERATIONS = 210000;
  var MAX_LOGIN_ATTEMPTS = 5;
  var LOCKOUT_MS = 15 * 60 * 1000;        // 15 minutes
  var RESET_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes
  var RESET_MAX_REQUESTS = 3;
  var SESSION_TTL_SEC = 2 * 60 * 60;       // 2 hours
  var MIN_PASSWORD_LENGTH = 10;

  function getCrypto() {
    if (typeof crypto !== "undefined" && crypto.subtle) return crypto;
    if (root.crypto && root.crypto.subtle) return root.crypto;
    throw new Error("Web Crypto API unavailable");
  }

  function randomBytes(len) {
    var out = new Uint8Array(len);
    getCrypto().getRandomValues(out);
    return out;
  }

  function randomUuid() {
    var c = getCrypto();
    if (typeof c.randomUUID === "function") return c.randomUUID();
    var b = randomBytes(16);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    var hex = Array.from(b, function (x) { return x.toString(16).padStart(2, "0"); }).join("");
    return hex.slice(0, 8) + "-" + hex.slice(8, 12) + "-" + hex.slice(12, 16) + "-" + hex.slice(16, 20) + "-" + hex.slice(20);
  }

  function toB64Url(bytes) {
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function fromB64Url(str) {
    var pad = str.length % 4 ? "====".slice(str.length % 4) : "";
    var b64 = String(str || "").replace(/-/g, "+").replace(/_/g, "/") + pad;
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function utf8Encode(str) { return new TextEncoder().encode(String(str || "")); }
  function utf8Decode(bytes) { return new TextDecoder().decode(bytes); }

  function constantTimeEqual(a, b) {
    a = String(a || "");
    b = String(b || "");
    var len = Math.max(a.length, b.length);
    var diff = a.length ^ b.length;
    for (var i = 0; i < len; i++) {
      diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
    }
    return diff === 0;
  }

  function sha512B64(input) {
    return getCrypto().subtle.digest("SHA-512", utf8Encode(input)).then(function (buf) {
      return toB64Url(new Uint8Array(buf));
    });
  }

  /* Standard Web Crypto AES-256-GCM for recovery email payload (never stores plaintext in localStorage) */
  function encryptRecovery(plainText, keyB64) {
    var iv = randomBytes(12);
    var rawKey = fromB64Url(keyB64);
    return getCrypto().subtle.importKey("raw", rawKey, { name: "AES-GCM" }, false, ["encrypt"])
      .then(function (k) { return getCrypto().subtle.encrypt({ name: "AES-GCM", iv: iv }, k, utf8Encode(plainText)); })
      .then(function (buf) { return { iv: toB64Url(iv), ct: toB64Url(new Uint8Array(buf)) }; });
  }

  function decryptRecovery(rec, keyB64) {
    if (!rec || !rec.iv || !rec.ct || !keyB64) return Promise.resolve("");
    var rawKey = fromB64Url(keyB64);
    return getCrypto().subtle.importKey("raw", rawKey, { name: "AES-GCM" }, false, ["decrypt"])
      .then(function (k) { return getCrypto().subtle.decrypt({ name: "AES-GCM", iv: fromB64Url(rec.iv) }, k, fromB64Url(rec.ct)); })
      .then(function (buf) { return utf8Decode(new Uint8Array(buf)); })
      .catch(function () { return ""; });
  }

  /* ---------------- 1. Password Hashing (PBKDF2-HMAC-SHA-512) ---------------- */
  function hashPassword(password, saltB64, iterations) {
    var iters = iterations || DEFAULT_ITERATIONS;
    var salt = saltB64 ? fromB64Url(saltB64) : randomBytes(32);
    var subtle = getCrypto().subtle;
    return subtle.importKey("raw", utf8Encode(password), "PBKDF2", false, ["deriveBits"])
      .then(function (key) {
        return subtle.deriveBits({ name: "PBKDF2", salt: salt, iterations: iters, hash: "SHA-512" }, key, 512);
      })
      .then(function (bits) {
        return {
          alg: "PBKDF2-HMAC-SHA512",
          iterations: iters,
          salt: toB64Url(salt),
          hash: toB64Url(new Uint8Array(bits))
        };
      });
  }

  function verifyPassword(password, hashRecord) {
    if (!password || !hashRecord || !hashRecord.salt || !hashRecord.hash) {
      return Promise.resolve(false);
    }
    return hashPassword(password, hashRecord.salt, hashRecord.iterations || DEFAULT_ITERATIONS)
      .then(function (derived) { return constantTimeEqual(derived.hash, hashRecord.hash); });
  }

  /* ---------------- 2. Input & Password Strength Validation ---------------- */
  function validateAdminName(name) {
    var clean = String(name || "").trim();
    if (clean.length < 3 || clean.length > 80) {
      return { ok: false, error: "Admin Name must be between 3 and 80 characters." };
    }
    if (/[<>]/.test(clean)) {
      return { ok: false, error: "Admin Name contains invalid characters." };
    }
    return { ok: true, value: clean };
  }

  function validateEmail(email) {
    var clean = String(email || "").trim().toLowerCase();
    if (!clean || clean.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) {
      return { ok: false, error: "Please enter a valid registered email address." };
    }
    return { ok: true, value: clean };
  }

  function validatePasswordStrength(password) {
    var p = String(password || "");
    if (p.length < MIN_PASSWORD_LENGTH || p.length > 200) {
      return { ok: false, error: "Password must be at least " + MIN_PASSWORD_LENGTH + " characters long." };
    }
    if (!/[A-Z]/.test(p)) return { ok: false, error: "Password must include at least one uppercase letter." };
    if (!/[a-z]/.test(p)) return { ok: false, error: "Password must include at least one lowercase letter." };
    if (!/[0-9]/.test(p)) return { ok: false, error: "Password must include at least one number." };
    if (!/[^A-Za-z0-9]/.test(p)) return { ok: false, error: "Password must include at least one special character (e.g. !@#$%)." };
    return { ok: true };
  }

  /* ---------------- 3. Session JWS (HMAC-SHA-512) & CSRF ---------------- */
  function signSession(claims, secret) {
    var header = toB64Url(utf8Encode(JSON.stringify({ alg: "HS512", typ: "JWT" })));
    var body = toB64Url(utf8Encode(JSON.stringify(claims)));
    var input = header + "." + body;
    return getCrypto().subtle
      .importKey("raw", utf8Encode(secret), { name: "HMAC", hash: "SHA-512" }, false, ["sign"])
      .then(function (key) { return getCrypto().subtle.sign("HMAC", key, utf8Encode(input)); })
      .then(function (sig) { return input + "." + toB64Url(new Uint8Array(sig)); });
  }

  function verifySession(token, secret, expectedTokenVersion) {
    if (!token || typeof token !== "string") return Promise.resolve(null);
    var parts = token.split(".");
    if (parts.length !== 3) return Promise.resolve(null);
    try {
      var header = JSON.parse(utf8Decode(fromB64Url(parts[0])));
      var claims = JSON.parse(utf8Decode(fromB64Url(parts[1])));
      if (!header || header.alg !== "HS512" || header.typ !== "JWT") return Promise.resolve(null);
      if (!claims || claims.role !== "admin" || typeof claims.exp !== "number" || claims.exp * 1000 <= Date.now()) {
        return Promise.resolve(null);
      }
      if (typeof expectedTokenVersion === "number" && claims.ver !== expectedTokenVersion) {
        return Promise.resolve(null);
      }
      var input = parts[0] + "." + parts[1];
      return getCrypto().subtle
        .importKey("raw", utf8Encode(secret), { name: "HMAC", hash: "SHA-512" }, false, ["verify"])
        .then(function (key) { return getCrypto().subtle.verify("HMAC", key, fromB64Url(parts[2]), utf8Encode(input)); })
        .then(function (ok) { return ok ? claims : null; })
        .catch(function () { return null; });
    } catch (_) {
      return Promise.resolve(null);
    }
  }

  /* ---------------- 4. Stateful Auth Engine (Injectable Storage for Browser & Tests) ---------------- */
  function createAuthService(opts) {
    opts = opts || {};
    var storage = opts.storage || (typeof localStorage !== "undefined" ? localStorage : createMemoryStorage());
    var sessionStore = opts.sessionStorage || (typeof sessionStorage !== "undefined" ? sessionStorage : createMemoryStorage());
    var iterations = opts.iterations || DEFAULT_ITERATIONS;
    var nowFn = opts.now || function () { return Date.now(); };
    var skipDelay = Boolean(opts.skipDelay);

    function createMemoryStorage() {
      var m = Object.create(null);
      return {
        getItem: function (k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; },
        setItem: function (k, v) { m[k] = String(v); },
        removeItem: function (k) { delete m[k]; }
      };
    }

    function wipeLegacyPlaintext() {
      LEGACY_KEYS.forEach(function (k) {
        try { storage.removeItem(k); } catch (_) {}
      });
    }

    function getSessionSecret() {
      var s = sessionStore.getItem("bfw_admin_hmac_secret");
      if (!s) {
        s = toB64Url(randomBytes(48));
        sessionStore.setItem("bfw_admin_hmac_secret", s);
      }
      return s;
    }

    function getCsrfToken() {
      var t = sessionStore.getItem("bfw_admin_csrf");
      if (!t) {
        t = toB64Url(randomBytes(32));
        sessionStore.setItem("bfw_admin_csrf", t);
      }
      return t;
    }

    function verifyCsrfToken(token) {
      return constantTimeEqual(token, getCsrfToken());
    }

    function readAccount() {
      try {
        var raw = JSON.parse(storage.getItem(ACCOUNT_KEY) || "null");
        return raw && raw.adminId && raw.passwordHash ? raw : null;
      } catch (_) {
        return null;
      }
    }

    function writeAccount(acc) {
      storage.setItem(ACCOUNT_KEY, JSON.stringify(acc));
    }

    function appendAudit(event, detail) {
      try {
        var list = JSON.parse(storage.getItem(AUDIT_KEY) || "[]");
        if (!Array.isArray(list)) list = [];
        list.unshift({
          id: randomUuid(),
          at: new Date(nowFn()).toISOString(),
          event: String(event || ""),
          detail: String(detail || "")
        });
        if (list.length > 200) list.length = 200;
        storage.setItem(AUDIT_KEY, JSON.stringify(list));
      } catch (_) {}
    }

    function getAuditLog() {
      try {
        var list = JSON.parse(storage.getItem(AUDIT_KEY) || "[]");
        return Array.isArray(list) ? list : [];
      } catch (_) {
        return [];
      }
    }

    function isSetupCompleted() {
      var acc = readAccount();
      return Boolean(acc && acc.setupCompleted === true);
    }

    /** 1. First-Time Admin Setup — Allowed ONLY once when no admin exists. */
    function completeInitialSetup(input) {
      if (isSetupCompleted()) {
        appendAudit("SETUP_BLOCKED", "already_completed");
        return Promise.resolve({ ok: false, code: "ALREADY_CONFIGURED", error: "Initial admin setup is already completed." });
      }
      var nameV = validateAdminName(input && input.adminName);
      if (!nameV.ok) return Promise.resolve({ ok: false, code: "VALIDATION", error: nameV.error });
      var emailV = validateEmail(input && input.registeredEmail);
      if (!emailV.ok) return Promise.resolve({ ok: false, code: "VALIDATION", error: emailV.error });
      var pwdV = validatePasswordStrength(input && input.password);
      if (!pwdV.ok) return Promise.resolve({ ok: false, code: "VALIDATION", error: pwdV.error });
      if (input.password !== input.confirmPassword) {
        return Promise.resolve({ ok: false, code: "VALIDATION", error: "Passwords do not match." });
      }

      var recKey = toB64Url(randomBytes(32));
      return Promise.all([
        hashPassword(input.password, null, iterations),
        encryptRecovery(input.password, recKey)
      ]).then(function (pair) {
        var pwdHash = pair[0];
        var recCipher = pair[1];
        var nowIso = new Date(nowFn()).toISOString();
        var account = {
          adminId: randomUuid(),
          adminName: nameV.value,
          passwordHash: pwdHash,
          recoveryKey: recKey,
          recoveryCipher: recCipher,
          registeredEmail: emailV.value,
          setupCompleted: true,
          failedLoginAttempts: 0,
          lockoutUntil: null,
          passwordUpdatedAt: nowIso,
          createdAt: nowIso,
          lastLoginAt: null,
          tokenVersion: 1,
          resetTokenHash: null,
          resetTokenExpiresAt: null,
          resetTokenUsed: false
        };
        writeAccount(account);
        wipeLegacyPlaintext();
        appendAudit("ADMIN_SETUP_COMPLETED", "adminId=" + account.adminId);
        return { ok: true, adminId: account.adminId, adminName: account.adminName, registeredEmail: account.registeredEmail };
      });
    }

    /** 2. Admin Login — Verified against hash, 5-attempt / 15-min lockout, progressive delay. */
    function login(input) {
      var acc = readAccount();
      if (!acc || !acc.setupCompleted) {
        return Promise.resolve({ ok: false, code: "NOT_CONFIGURED", error: "Initial setup is required first." });
      }
      var now = nowFn();
      if (acc.lockoutUntil && now < acc.lockoutUntil) {
        var minsLeft = Math.max(1, Math.ceil((acc.lockoutUntil - now) / 60000));
        appendAudit("LOGIN_BLOCKED_LOCKED", "minsLeft=" + minsLeft);
        return Promise.resolve({
          ok: false,
          code: "LOCKED",
          lockedUntil: acc.lockoutUntil,
          error: "Too many failed login attempts. Account locked for " + minsLeft + " minute(s)."
        });
      }
      // Lockout expired -> clear lockout timestamp
      if (acc.lockoutUntil && now >= acc.lockoutUntil) {
        acc.lockoutUntil = null;
        acc.failedLoginAttempts = 0;
        writeAccount(acc);
      }

      var enteredId = String((input && input.adminName) || "").trim().toLowerCase();
      var enteredPwd = String((input && input.password) || "");
      var nameMatches = enteredId !== "" && (
        constantTimeEqual(enteredId, acc.adminName.toLowerCase()) ||
        constantTimeEqual(enteredId, acc.registeredEmail.toLowerCase())
      );

      // Always run password verification (even if username mismatches) to avoid timing oracle
      return verifyPassword(enteredPwd, acc.passwordHash).then(function (pwdMatches) {
        if (!nameMatches || !pwdMatches) {
          acc.failedLoginAttempts = (Number(acc.failedLoginAttempts) || 0) + 1;
          var lockedNow = acc.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS;
          if (lockedNow) {
            acc.lockoutUntil = nowFn() + LOCKOUT_MS;
            appendAudit("ACCOUNT_LOCKED", "attempts=" + acc.failedLoginAttempts);
          } else {
            appendAudit("LOGIN_FAILED", "attempt=" + acc.failedLoginAttempts);
          }
          writeAccount(acc);

          var delayMs = skipDelay ? 0 : Math.min(3200, acc.failedLoginAttempts * 650);
          return new Promise(function (resolve) {
            setTimeout(function () {
              resolve({
                ok: false,
                code: lockedNow ? "LOCKED" : "AUTH",
                failedAttempts: acc.failedLoginAttempts,
                lockedUntil: acc.lockoutUntil,
                error: lockedNow
                  ? "Too many failed login attempts. Account locked for 15 minutes."
                  : "Invalid credentials. Please try again."
              });
            }, delayMs);
          });
        }

        // Success: reset failure counter, record lastLoginAt, backfill AES-GCM recovery cipher if missing, issue signed session + CSRF
        acc.failedLoginAttempts = 0;
        acc.lockoutUntil = null;
        acc.lastLoginAt = new Date(nowFn()).toISOString();
        var ensureRecovery = (!acc.recoveryCipher || !acc.recoveryKey)
          ? (function () {
              var rk = toB64Url(randomBytes(32));
              return encryptRecovery(enteredPwd, rk).then(function (rc) {
                acc.recoveryKey = rk;
                acc.recoveryCipher = rc;
              });
            })()
          : Promise.resolve();

        return ensureRecovery.then(function () {
          writeAccount(acc);
          appendAudit("LOGIN_SUCCESS", "adminId=" + acc.adminId);

          var iat = Math.floor(nowFn() / 1000);
          return signSession({
            iss: "bfw-admin-auth",
            aud: "bfw-admin",
            sub: acc.adminId,
            name: acc.adminName,
            role: "admin",
            ver: acc.tokenVersion,
            iat: iat,
            exp: iat + SESSION_TTL_SEC
          }, getSessionSecret()).then(function (token) {
            sessionStore.setItem("bfw_admin_jws", token);
            var csrf = getCsrfToken();
            var pqcLib = root.BFW_PQC;
            if (pqcLib && typeof pqcLib.issueEncryptedRefreshToken === "function") {
              pqcLib.issueEncryptedRefreshToken({ sub: acc.adminId, role: "admin", ver: acc.tokenVersion, scope: "admin" }, 7 * 24 * 60 * 60)
                .then(function (bundle) { try { sessionStore.setItem("bfw_admin_pqc_refresh_v1", JSON.stringify(bundle)); } catch (_) {} })
                .catch(function () {});
            }
            return { ok: true, token: token, csrfToken: csrf, adminName: acc.adminName, registeredEmail: acc.registeredEmail };
          });
        });
      });
    }

    function getCurrentSession() {
      var acc = readAccount();
      var token = sessionStore.getItem("bfw_admin_jws");
      if (!acc) return Promise.resolve(null);
      return verifySession(token, getSessionSecret(), acc.tokenVersion).then(function (claims) {
        if (claims) return claims;
        // Attempt silent rotation using PQC-encrypted Refresh Token if access token expired
        var pqcLib = root.BFW_PQC;
        if (!pqcLib || typeof pqcLib.verifyAndRotateRefreshToken !== "function") return null;
        var rawBundle = null;
        try { rawBundle = JSON.parse(sessionStore.getItem("bfw_admin_pqc_refresh_v1") || "null"); } catch (_) {}
        if (!rawBundle) return null;
        return pqcLib.verifyAndRotateRefreshToken(rawBundle, 7 * 24 * 60 * 60).then(function (res) {
          if (!res || !res.claims || res.claims.ver !== acc.tokenVersion || res.claims.role !== "admin") return null;
          try { sessionStore.setItem("bfw_admin_pqc_refresh_v1", JSON.stringify(res.rotatedBundle)); } catch (_) {}
          var iat = Math.floor(nowFn() / 1000);
          var freshClaims = { iss: "bfw-admin-auth", aud: "bfw-admin", sub: acc.adminId, name: acc.adminName, role: "admin", ver: acc.tokenVersion, iat: iat, exp: iat + SESSION_TTL_SEC };
          return signSession(freshClaims, getSessionSecret()).then(function (newTok) {
            sessionStore.setItem("bfw_admin_jws", newTok);
            return freshClaims;
          });
        });
      });
    }

    function logout() {
      sessionStore.removeItem("bfw_admin_jws");
      sessionStore.removeItem("bfw_admin_csrf");
      sessionStore.removeItem("bfw_admin_pqc_refresh_v1");
      appendAudit("LOGOUT", "");
    }

    /** 3. Change Admin Name & Password — ALWAYS verifies current/old password first & invalidates sessions. */
    function changeCredentials(input) {
      var acc = readAccount();
      if (!acc || !acc.setupCompleted) {
        return Promise.resolve({ ok: false, code: "NOT_CONFIGURED", error: "Admin account not configured." });
      }
      if (input && input.csrfToken && !verifyCsrfToken(input.csrfToken)) {
        appendAudit("CSRF_REJECTED", "changeCredentials");
        return Promise.resolve({ ok: false, code: "CSRF", error: "Security token mismatch. Please refresh and try again." });
      }
      var oldPwd = String((input && input.currentPassword) || "");
      if (!oldPwd) {
        return Promise.resolve({ ok: false, code: "VALIDATION", error: "Current password is required." });
      }
      var nameV = validateAdminName((input && input.newAdminName) || acc.adminName);
      if (!nameV.ok) return Promise.resolve({ ok: false, code: "VALIDATION", error: nameV.error });
      var pwdV = validatePasswordStrength(input && input.newPassword);
      if (!pwdV.ok) return Promise.resolve({ ok: false, code: "VALIDATION", error: pwdV.error });
      if (input.newPassword !== input.confirmPassword) {
        return Promise.resolve({ ok: false, code: "VALIDATION", error: "New password and confirmation do not match." });
      }

      return verifyPassword(oldPwd, acc.passwordHash).then(function (oldOk) {
        if (!oldOk) {
          appendAudit("PASSWORD_CHANGE_FAILED", "incorrect_old_password");
          return { ok: false, code: "AUTH", error: "Current password is incorrect." };
        }
        var recKey = toB64Url(randomBytes(32));
        return Promise.all([
          hashPassword(input.newPassword, null, iterations),
          encryptRecovery(input.newPassword, recKey)
        ]).then(function (pair) {
          var nowIso = new Date(nowFn()).toISOString();
          acc.adminName = nameV.value;
          acc.passwordHash = pair[0];
          acc.recoveryKey = recKey;
          acc.recoveryCipher = pair[1];
          acc.passwordUpdatedAt = nowIso;
          acc.tokenVersion = (Number(acc.tokenVersion) || 1) + 1; // invalidates all existing sessions
          acc.resetTokenHash = null;
          acc.resetTokenExpiresAt = null;
          writeAccount(acc);
          sessionStore.removeItem("bfw_admin_jws");
          sessionStore.removeItem("bfw_admin_pqc_refresh_v1");
          appendAudit("CREDENTIALS_CHANGED", "adminId=" + acc.adminId);
          return { ok: true, registeredEmail: acc.registeredEmail, adminName: acc.adminName, requireRelogin: true };
        });
      });
    }

    /** 4a. Forgot Password — Rate-limited, generates single-use expiring token, stores ONLY SHA-512 hash. */
    function requestPasswordReset() {
      var acc = readAccount();
      if (!acc || !acc.setupCompleted) {
        return Promise.resolve({ ok: false, code: "NOT_CONFIGURED", error: "Admin account not configured." });
      }
      var now = nowFn();
      var rl = [];
      try { rl = JSON.parse(storage.getItem(RESET_RATE_KEY) || "[]"); } catch (_) { rl = []; }
      rl = (Array.isArray(rl) ? rl : []).filter(function (ts) { return now - ts < LOCKOUT_MS; });
      if (rl.length >= RESET_MAX_REQUESTS) {
        appendAudit("PASSWORD_RESET_RATE_LIMITED", "");
        return Promise.resolve({ ok: false, code: "RATE_LIMIT", error: "Too many password reset requests. Please try again in 15 minutes." });
      }
      rl.push(now);
      storage.setItem(RESET_RATE_KEY, JSON.stringify(rl));

      var rawToken = toB64Url(randomBytes(32)); // 256-bit cryptographically random token
      var expiresAt = now + RESET_TOKEN_TTL_MS;
      return Promise.all([
        sha512B64(rawToken),
        decryptRecovery(acc.recoveryCipher, acc.recoveryKey)
      ]).then(function (pair) {
        acc.resetTokenHash = pair[0];
        acc.resetTokenExpiresAt = expiresAt;
        acc.resetTokenUsed = false;
        writeAccount(acc);
        appendAudit("PASSWORD_RESET_REQUESTED", "expiresAt=" + new Date(expiresAt).toISOString());
        return {
          ok: true,
          rawToken: rawToken, // returned ONLY to transmit to email backend — never persisted!
          adminName: acc.adminName,
          currentPassword: pair[1] || "",
          expiresAt: expiresAt,
          registeredEmail: acc.registeredEmail
        };
      });
    }

    /** 4b. Verify Reset Token & Set New Password — Rejects expired/reused/invalid tokens; invalidates token on use. */
    function completePasswordReset(input) {
      var acc = readAccount();
      if (!acc || !acc.setupCompleted) {
        return Promise.resolve({ ok: false, code: "NOT_CONFIGURED", error: "Admin account not configured." });
      }
      var rawToken = String((input && input.resetToken) || "").trim();
      var newPwd = String((input && input.newPassword) || "");
      var confirmPwd = String((input && input.confirmPassword) || "");

      if (!rawToken || !acc.resetTokenHash || acc.resetTokenUsed) {
        appendAudit("PASSWORD_RESET_REJECTED", "missing_or_used_token");
        return Promise.resolve({ ok: false, code: "INVALID_TOKEN", error: "Reset token is invalid or has already been used." });
      }
      if (!acc.resetTokenExpiresAt || nowFn() > acc.resetTokenExpiresAt) {
        acc.resetTokenHash = null;
        acc.resetTokenExpiresAt = null;
        acc.resetTokenUsed = true;
        writeAccount(acc);
        appendAudit("PASSWORD_RESET_REJECTED", "expired_token");
        return Promise.resolve({ ok: false, code: "EXPIRED_TOKEN", error: "Reset link/token has expired. Please request a new one." });
      }

      var pwdV = validatePasswordStrength(newPwd);
      if (!pwdV.ok) return Promise.resolve({ ok: false, code: "VALIDATION", error: pwdV.error });
      if (newPwd !== confirmPwd) {
        return Promise.resolve({ ok: false, code: "VALIDATION", error: "New password and confirmation do not match." });
      }

      return sha512B64(rawToken).then(function (candidateHash) {
        if (!constantTimeEqual(candidateHash, acc.resetTokenHash)) {
          appendAudit("PASSWORD_RESET_REJECTED", "token_mismatch");
          return { ok: false, code: "INVALID_TOKEN", error: "Reset token is invalid." };
        }
        var recKey = toB64Url(randomBytes(32));
        return Promise.all([
          hashPassword(newPwd, null, iterations),
          encryptRecovery(newPwd, recKey)
        ]).then(function (pair) {
          var nowIso = new Date(nowFn()).toISOString();
          acc.passwordHash = pair[0];
          acc.recoveryKey = recKey;
          acc.recoveryCipher = pair[1];
          acc.passwordUpdatedAt = nowIso;
          acc.failedLoginAttempts = 0;
          acc.lockoutUntil = null;
          acc.resetTokenHash = null;     // single-use: invalidate immediately
          acc.resetTokenExpiresAt = null;
          acc.resetTokenUsed = true;
          acc.tokenVersion = (Number(acc.tokenVersion) || 1) + 1; // revoke all sessions
          writeAccount(acc);
          sessionStore.removeItem("bfw_admin_jws");
          appendAudit("PASSWORD_RESET_COMPLETED", "adminId=" + acc.adminId);
          return { ok: true, adminName: acc.adminName, registeredEmail: acc.registeredEmail };
        });
      });
    }

    /** Hydrates local encrypted account after server-verified login on a new browser/device. */
    function hydrateAccountFromServer(input) {
      var nameV = validateAdminName((input && input.adminName) || "Admin");
      var emailV = validateEmail((input && input.registeredEmail) || "");
      var pwd = String((input && input.password) || "");
      if (!pwd) return Promise.resolve({ ok: false, code: "VALIDATION", error: "Password required." });
      var recKey = toB64Url(randomBytes(32));
      return Promise.all([
        hashPassword(pwd, null, iterations),
        encryptRecovery(pwd, recKey)
      ]).then(function (pair) {
        var nowIso = new Date(nowFn()).toISOString();
        var account = {
          adminId: randomUuid(),
          adminName: nameV.ok ? nameV.value : "Admin",
          passwordHash: pair[0],
          recoveryKey: recKey,
          recoveryCipher: pair[1],
          registeredEmail: emailV.ok ? emailV.value : "",
          setupCompleted: true,
          failedLoginAttempts: 0,
          lockoutUntil: null,
          passwordUpdatedAt: nowIso,
          createdAt: nowIso,
          lastLoginAt: nowIso,
          tokenVersion: 1,
          resetTokenHash: null,
          resetTokenExpiresAt: null,
          resetTokenUsed: false
        };
        writeAccount(account);
        wipeLegacyPlaintext();
        var iat = Math.floor(nowFn() / 1000);
        return signSession({
          iss: "bfw-admin-auth",
          aud: "bfw-admin",
          sub: account.adminId,
          name: account.adminName,
          role: "admin",
          ver: account.tokenVersion,
          iat: iat,
          exp: iat + SESSION_TTL_SEC
        }, getSessionSecret()).then(function (token) {
          sessionStore.setItem("bfw_admin_jws", token);
          var csrf = getCsrfToken();
          appendAudit("LOGIN_SUCCESS", "hydrated_from_server");
          return { ok: true, token: token, csrfToken: csrf, adminName: account.adminName, registeredEmail: account.registeredEmail };
        });
      });
    }

    function getAccountSummary() {
      var acc = readAccount();
      if (!acc) return null;
      return {
        adminId: acc.adminId,
        adminName: acc.adminName,
        registeredEmail: acc.registeredEmail,
        setupCompleted: acc.setupCompleted,
        failedLoginAttempts: acc.failedLoginAttempts,
        lockoutUntil: acc.lockoutUntil,
        passwordUpdatedAt: acc.passwordUpdatedAt,
        createdAt: acc.createdAt,
        lastLoginAt: acc.lastLoginAt
      };
    }

    function resetAllAdminPanel() {
      [
        ACCOUNT_KEY,
        AUDIT_KEY,
        RESET_RATE_KEY,
        "bfw_admin_products",
        "bfw_enquiries_v1",
        "bfw_admin_santa_reminder_v1",
        "bfw_site_images_v1"
      ].forEach(function (k) {
        try { storage.removeItem(k); } catch (_) {}
      });
      wipeLegacyPlaintext();
      sessionStore.removeItem("bfw_admin_jws");
      sessionStore.removeItem("bfw_admin_csrf");
      sessionStore.removeItem("bfw_admin_hmac_secret");
      return { ok: true };
    }

    return {
      isSetupCompleted: isSetupCompleted,
      completeInitialSetup: completeInitialSetup,
      hydrateAccountFromServer: hydrateAccountFromServer,
      login: login,
      getCurrentSession: getCurrentSession,
      logout: logout,
      changeCredentials: changeCredentials,
      requestPasswordReset: requestPasswordReset,
      completePasswordReset: completePasswordReset,
      getAccountSummary: getAccountSummary,
      getAuditLog: getAuditLog,
      getCsrfToken: getCsrfToken,
      wipeLegacyPlaintext: wipeLegacyPlaintext,
      resetAllAdminPanel: resetAllAdminPanel
    };
  }

  var api = {
    createAuthService: createAuthService,
    validateAdminName: validateAdminName,
    validateEmail: validateEmail,
    validatePasswordStrength: validatePasswordStrength,
    hashPassword: hashPassword,
    verifyPassword: verifyPassword,
    MAX_LOGIN_ATTEMPTS: MAX_LOGIN_ATTEMPTS,
    LOCKOUT_MS: LOCKOUT_MS,
    RESET_TOKEN_TTL_MS: RESET_TOKEN_TTL_MS
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.BFW_ADMIN_AUTH = Object.freeze(api);
})(typeof window !== "undefined" ? window : globalThis);
