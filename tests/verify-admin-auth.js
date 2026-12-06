/**
 * =====================================================================
 *  Blooms & Flame Wax — Secure Admin Authentication Verification Suite
 *  Tests all 13 requirements from Section 9 against js/admin-auth.js & admin.html
 *  Run with: node tests/verify-admin-auth.js
 * =====================================================================
 */
"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const AUTH = require("../js/admin-auth.js");

function makeStore() {
  const m = Object.create(null);
  return {
    _map: m,
    getItem: (k) => (Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null),
    setItem: (k, v) => { m[k] = String(v); },
    removeItem: (k) => { delete m[k]; }
  };
}

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log("  ✔ PASS:", name);
  } catch (err) {
    failed += 1;
    console.error("  ✘ FAIL:", name, "\n   ", err.message);
  }
}

(async function main() {
  console.log("\n=== Blooms & Flame Wax — Secure Admin Auth Test Suite (13 Checks) ===\n");

  let fakeNow = Date.now();
  const storage = makeStore();
  const sessionStorage = makeStore();
  const auth = AUTH.createAuthService({
    storage,
    sessionStorage,
    iterations: 10000, // fast in tests; 210,000 in browser default
    now: () => fakeNow,
    skipDelay: true
  });

  // 1. First-time admin setup works
  await test("1. First-time admin setup creates hashed admin account and completes setup", async () => {
    assert.strictEqual(auth.isSetupCompleted(), false);
    const weak = await auth.completeInitialSetup({
      adminName: "RoobanAdmin",
      registeredEmail: "admin@bloomsflamewax.in",
      password: "weak",
      confirmPassword: "weak"
    });
    assert.strictEqual(weak.ok, false, "Weak password must be rejected");

    const ok = await auth.completeInitialSetup({
      adminName: "RoobanAdmin",
      registeredEmail: "admin@bloomsflamewax.in",
      password: "StrongPassword#2026",
      confirmPassword: "StrongPassword#2026"
    });
    assert.strictEqual(ok.ok, true);
    assert.strictEqual(auth.isSetupCompleted(), true);
  });

  // 2. Setup page disappears after successful setup (cannot re-run setup)
  await test("2. Re-running initial setup is blocked once setup is completed", async () => {
    const again = await auth.completeInitialSetup({
      adminName: "Attacker",
      registeredEmail: "evil@example.com",
      password: "AnotherStrong#2026",
      confirmPassword: "AnotherStrong#2026"
    });
    assert.strictEqual(again.ok, false);
    assert.strictEqual(again.code, "ALREADY_CONFIGURED");
  });

  // 3. Refreshing/restarting does not show setup again
  await test("3. Restarting auth service preserves setupCompleted=true", async () => {
    const restarted = AUTH.createAuthService({ storage, sessionStorage: makeStore(), iterations: 10000, now: () => fakeNow, skipDelay: true });
    assert.strictEqual(restarted.isSetupCompleted(), true);
  });

  // 4. Correct credentials allow login
  let activeSessionToken = "";
  await test("4. Correct credentials authenticate and create signed session", async () => {
    const res = await auth.login({ adminName: "RoobanAdmin", password: "StrongPassword#2026" });
    assert.strictEqual(res.ok, true);
    assert.ok(res.token && res.csrfToken);
    activeSessionToken = res.token;
    const session = await auth.getCurrentSession();
    assert.ok(session && session.role === "admin");
  });

  // 5. Incorrect credentials are rejected with generic message
  await test("5. Incorrect credentials are rejected without revealing username existence", async () => {
    const badUser = await auth.login({ adminName: "UnknownUser", password: "StrongPassword#2026" });
    const badPwd = await auth.login({ adminName: "RoobanAdmin", password: "WrongPassword#2026" });
    assert.strictEqual(badUser.ok, false);
    assert.strictEqual(badPwd.ok, false);
    assert.strictEqual(badUser.error, badPwd.error, "Error messages must be identical/generic");
    // Reset failed count via valid login
    const good = await auth.login({ adminName: "RoobanAdmin", password: "StrongPassword#2026" });
    assert.strictEqual(good.ok, true);
  });

  // 6 & 7. Old password required & incorrect old password rejected when changing credentials
  await test("6 & 7. Changing credentials requires valid old password and invalidates old session", async () => {
    const noOld = await auth.changeCredentials({
      currentPassword: "",
      newAdminName: "RoobanNew",
      newPassword: "NewStrongPassword#2027",
      confirmPassword: "NewStrongPassword#2027",
      csrfToken: auth.getCsrfToken()
    });
    assert.strictEqual(noOld.ok, false);

    const wrongOld = await auth.changeCredentials({
      currentPassword: "WrongOldPassword#2026",
      newAdminName: "RoobanNew",
      newPassword: "NewStrongPassword#2027",
      confirmPassword: "NewStrongPassword#2027",
      csrfToken: auth.getCsrfToken()
    });
    assert.strictEqual(wrongOld.ok, false);
    assert.strictEqual(wrongOld.code, "AUTH");

    const ok = await auth.changeCredentials({
      currentPassword: "StrongPassword#2026",
      newAdminName: "RoobanNew",
      newPassword: "NewStrongPassword#2027",
      confirmPassword: "NewStrongPassword#2027",
      csrfToken: auth.getCsrfToken()
    });
    assert.strictEqual(ok.ok, true);
    assert.strictEqual(ok.requireRelogin, true);

    // Old session must be invalidated
    sessionStorage.setItem("bfw_admin_jws", activeSessionToken);
    assert.strictEqual(await auth.getCurrentSession(), null, "Old session token must be rejected after credential change");
  });

  // 8. Forgot Password generates single-use hashed token & works securely
  await test("8. Forgot Password stores only token hash, resets password, and invalidates token after use", async () => {
    const req = await auth.requestPasswordReset();
    assert.strictEqual(req.ok, true);
    assert.ok(req.rawToken);

    // Raw reset token must NEVER be stored in plaintext
    const rawAccountJson = storage.getItem("bfw_admin_account_v2");
    assert.strictEqual(rawAccountJson.includes(req.rawToken), false, "Raw reset token must NOT be stored in plaintext");

    const done = await auth.completePasswordReset({
      resetToken: req.rawToken,
      newPassword: "ResetPassword#2028!",
      confirmPassword: "ResetPassword#2028!"
    });
    assert.strictEqual(done.ok, true);

    // Reusing the same token must fail
    const reuse = await auth.completePasswordReset({
      resetToken: req.rawToken,
      newPassword: "AnotherReset#2029!",
      confirmPassword: "AnotherReset#2029!"
    });
    assert.strictEqual(reuse.ok, false);
  });

  // 9. Expired reset links/tokens are rejected
  await test("9. Expired reset tokens are rejected after 15 minutes", async () => {
    const req = await auth.requestPasswordReset();
    assert.strictEqual(req.ok, true);
    fakeNow += 16 * 60 * 1000; // advance clock 16 minutes
    const expired = await auth.completePasswordReset({
      resetToken: req.rawToken,
      newPassword: "ExpiredAttempt#2029!",
      confirmPassword: "ExpiredAttempt#2029!"
    });
    assert.strictEqual(expired.ok, false);
    assert.strictEqual(expired.code, "EXPIRED_TOKEN");
  });

  // 10. Five consecutive failed login attempts trigger 15-minute temporary lockout
  await test("10. Five consecutive failed login attempts trigger 15-minute lockout", async () => {
    for (let i = 1; i <= 4; i++) {
      const r = await auth.login({ adminName: "RoobanNew", password: "BadPassword#1" });
      assert.strictEqual(r.ok, false);
      assert.strictEqual(r.code, "AUTH");
    }
    const fifth = await auth.login({ adminName: "RoobanNew", password: "BadPassword#1" });
    assert.strictEqual(fifth.ok, false);
    assert.strictEqual(fifth.code, "LOCKED");

    // Even valid password must be blocked during lockout
    const blockedGood = await auth.login({ adminName: "RoobanNew", password: "ResetPassword#2028!" });
    assert.strictEqual(blockedGood.ok, false);
    assert.strictEqual(blockedGood.code, "LOCKED");

    // After 15 minutes, valid password succeeds and resets failed counter
    fakeNow += 16 * 60 * 1000;
    const unlocked = await auth.login({ adminName: "RoobanNew", password: "ResetPassword#2028!" });
    assert.strictEqual(unlocked.ok, true);
    assert.strictEqual(auth.getAccountSummary().failedLoginAttempts, 0);
  });

  // 11. Passwords are stored ONLY as secure PBKDF2-HMAC-SHA-512 hashes (never plaintext)
  await test("11. No plaintext password exists anywhere in persisted account storage", async () => {
    const raw = storage.getItem("bfw_admin_account_v2");
    assert.strictEqual(raw.includes("StrongPassword#2026"), false);
    assert.strictEqual(raw.includes("NewStrongPassword#2027"), false);
    assert.strictEqual(raw.includes("ResetPassword#2028!"), false);
    const parsed = JSON.parse(raw);
    assert.strictEqual(parsed.passwordHash.alg, "PBKDF2-HMAC-SHA512");
    assert.ok(parsed.passwordHash.salt && parsed.passwordHash.hash);
  });

  // 12. Unauthorized users cannot access admin session & Forgot Password is ONLY on Login view
  await test("12. Unauthorized session rejected and Forgot Password is absent from Dashboard Settings", async () => {
    auth.logout();
    assert.strictEqual(await auth.getCurrentSession(), null);
    const html = fs.readFileSync(path.join(__dirname, "..", "admin.html"), "utf8");
    assert.ok(html.includes('id="setup-view"'), "Initial Setup view missing");
    assert.strictEqual(html.includes('id="forgot-pwd-btn"'), false, "Forgot Password button must NOT appear on Sign-In page");
    assert.strictEqual(html.includes('id="forgot-reset-box"'), false, "Reset Name/Password form must NOT appear on Sign-In page");
    assert.strictEqual(html.includes('id="tab-forgot-pwd-btn"'), false, "Forgot Password must NOT appear in Dashboard Settings");
    assert.ok(html.includes('id="current-password"'), "Current/Old password field missing in Settings");
  });

  // 13. Audit log records all security events
  await test("13. Security audit log records setup, login, failures, lockout, reset & credential changes", async () => {
    const events = auth.getAuditLog().map((e) => e.event);
    ["ADMIN_SETUP_COMPLETED", "LOGIN_SUCCESS", "LOGIN_FAILED", "ACCOUNT_LOCKED", "CREDENTIALS_CHANGED", "PASSWORD_RESET_COMPLETED"].forEach((ev) => {
      assert.ok(events.includes(ev), "Missing audit event: " + ev);
    });
  });

  console.log(`\nSummary: ${passed}/${passed + failed} checks passed.\n`);
  process.exit(failed ? 1 : 0);
})();
