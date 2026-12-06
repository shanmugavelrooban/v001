/**
 * Blooms & Flame Wax — Clean Centralized Google Apps Script Backend
 * • Email is sent ONLY for Contact Page submissions (action: 'contact').
 * • Zero Forgot Password / Recovery / Click-tracking endpoints.
 * • Centralized Admin Auth (PQC HS512 JWS + Multi-Device Rotating Refresh Tokens),
 *   Products, Contact Submissions, and Site Settings.
 */

var CONFIG = {
  VERSION: '2.0.0',
  BRAND_NAME: 'Blooms & Flame Wax',
  SUBMISSIONS_SHEET: 'contextdetails',
  PRODUCTS_SHEET: 'Products',
  ADMIN_SHEET: 'AdminAccounts',
  AUDIT_SHEET: 'AuditLog',
  SEND_AUTO_REPLY: true,
  TOKEN_TTL_SECONDS: 2 * 60 * 60,
  REFRESH_TOKEN_TTL_SECONDS: 7 * 24 * 60 * 60,
  JWT_ISSUER: 'bfw-apps-script',
  JWT_AUDIENCE: 'bfw-admin',
  PQC_SUITE: 'PQC-HYBRID-LWE256-AES256GCM-SHA512',
  MAX_LOGIN_ATTEMPTS: 5,
  LOCKOUT_SECONDS: 15 * 60,
  PASSWORD_ITERATIONS: 2000,
  MIN_PASSWORD_LENGTH: 10,
  RATE_WINDOW_SECONDS: 10 * 60,
  RATE_LIMIT_PER_EMAIL: 3,
  RATE_LIMIT_GLOBAL: 40,
  MAX_BODY_BYTES: 250000,
  MAX_URLS_IN_MESSAGE: 3,
  LIMITS: { name: 80, email: 254, phone: 20, message: 2000, product: 80 },
  SUBMISSION_STATUSES: ['New', 'Read', 'Replied', 'Closed']
};

var SUBMISSION_HEADERS = ['ID', 'Submitted At', 'Name', 'Email', 'Phone', 'Message', 'Product', 'Status', 'Page'];
var PRODUCT_HEADERS = ['ID', 'Name', 'Category', 'Description', 'Image', 'Price', 'Badge', 'Visible', 'Sort Order', 'Updated At', 'Category Label', 'Offer', 'Image 2', 'Image 3', 'Featured'];
var ADMIN_HEADERS = ['Admin ID', 'Admin Name', 'Password Hash', 'Registered Email', 'Setup Completed', 'Failed Login Attempts', 'Lockout Until', 'Password Updated At', 'Created At', 'Last Login At'];
var AUDIT_HEADERS = ['Time', 'Event', 'Detail'];

/* ===================== 1. SETUP & OWNER RESET ===================== */
function setup() {
  var props = PropertiesService.getScriptProperties();
  getSpreadsheet_();
  getSheet_(CONFIG.SUBMISSIONS_SHEET, SUBMISSION_HEADERS);
  getSheet_(CONFIG.PRODUCTS_SHEET, PRODUCT_HEADERS);
  getSheet_(CONFIG.ADMIN_SHEET, ADMIN_HEADERS);
  getSheet_(CONFIG.AUDIT_SHEET, AUDIT_HEADERS);
  if (!props.getProperty('JWT_SECRET')) props.setProperty('JWT_SECRET', 'PQC-' + randomSecret_());
  if (!props.getProperty('TOKEN_VERSION')) props.setProperty('TOKEN_VERSION', '1');
  var plain = props.getProperty('ADMIN_PASSWORD');
  if (plain) {
    storePassword_(plain);
    props.deleteProperty('ADMIN_PASSWORD');
    props.setProperty('ADMIN_SETUP_COMPLETED', 'true');
    syncAdminSheetRecord_({ adminName: props.getProperty('ADMIN_NAME') || 'admin', registeredEmail: getAdminEmail_() || '', setupCompleted: true });
  }
  return { ok: true };
}

/** Run manually in Apps Script Editor (Run ▶ resetAdminSetup) to clear old admin login & start fresh once. */
function resetAdminSetup() {
  var props = PropertiesService.getScriptProperties();
  ['ADMIN_ID', 'ADMIN_NAME', 'ADMIN_PASSWORD', 'ADMIN_PASSWORD_HASH', 'ADMIN_PASSWORD_SALT', 'ADMIN_RECOVERY_CT', 'ADMIN_SETUP_COMPLETED', 'REFRESH_TOKEN_HASH', 'REFRESH_TOKENS_JSON']
    .forEach(function (k) { props.deleteProperty(k); });
  props.setProperty('TOKEN_VERSION', String(Number(props.getProperty('TOKEN_VERSION') || 1) + 1));
  CacheService.getScriptCache().remove('login_fails');
  try {
    var sheet = getSheet_(CONFIG.ADMIN_SHEET, ADMIN_HEADERS);
    var last = sheet.getLastRow();
    if (last >= 2) {
      if (typeof sheet.deleteRows === 'function') sheet.deleteRows(2, last - 1);
      else for (var r = last; r >= 2; r--) sheet.deleteRow(r);
    }
  } catch (e) {}
  audit_('ADMIN_SETUP_RESET_BY_OWNER', '');
  console.log('Admin setup cleared ✔ — Open admin.html to set a new Admin Name & Password once.');
  return { ok: true };
}

function ensureSetup_() {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('JWT_SECRET') || !props.getProperty('ADMIN_PASSWORD_HASH')) setup();
}

/* ===================== 2. WEB APP ENTRY POINTS ==================== */
function doGet(e) {
  try {
    ensureSetup_();
    var action = (e && e.parameter && e.parameter.action) || 'health';
    if (action === 'sync') return json_({ ok: true, setupCompleted: handleSetupStatus_().setupCompleted, settings: getSiteSettings_(), products: getPublicProducts_(), updatedAt: getDataVersion_() });
    if (action === 'products') return json_({ ok: true, products: getPublicProducts_(), updatedAt: getDataVersion_() });
    if (action === 'settings') return json_({ ok: true, settings: getSiteSettings_(), updatedAt: getDataVersion_() });
    if (action === 'setupStatus') return json_(handleSetupStatus_());
    return json_({ ok: true, service: CONFIG.BRAND_NAME, version: CONFIG.VERSION });
  } catch (err) { return fail_(err); }
}

function doPost(e) {
  try {
    ensureSetup_();
    if (!e || !e.postData) return json_(setup());
    var data = parseBody_(e);
    switch (data.action) {
      case 'contact':                return json_(handleContact_(data));
      case 'setupStatus':            return json_(handleSetupStatus_());
      case 'setupAdmin':             return json_(handleSetupAdmin_(data));
      case 'login':                  return json_(handleLogin_(data));
      case 'refresh':                return json_(handleRefresh_(data));
      case 'logout':                 return json_(handleLogout_(data));
      case 'verify':                 requireAdmin_(data); return json_({ ok: true, adminName: PropertiesService.getScriptProperties().getProperty('ADMIN_NAME') || 'Admin', registeredEmail: getAdminEmail_() || '' });
      case 'adminSync':              requireAdmin_(data); return json_(handleAdminSync_());
      case 'saveSettings':           requireAdmin_(data); return json_(saveSettings_(data));
      case 'listSubmissions':        requireAdmin_(data); return json_(listSubmissions_());
      case 'updateSubmissionStatus': requireAdmin_(data); return json_(updateSubmissionStatus_(data));
      case 'deleteSubmission':       requireAdmin_(data); return json_(deleteSubmission_(data));
      case 'clearSubmissions':       requireAdmin_(data); return json_(clearSubmissions_());
      case 'listProducts':           requireAdmin_(data); return json_({ ok: true, products: readProducts_(true), updatedAt: getDataVersion_() });
      case 'saveProduct':            requireAdmin_(data); return json_(saveProduct_(data));
      case 'deleteProduct':          requireAdmin_(data); return json_(deleteProduct_(data));
      case 'importProducts':         requireAdmin_(data); return json_(importProducts_(data));
      case 'changePassword':         requireAdmin_(data); return json_(changePassword_(data));
      case 'logoutAll':              requireAdmin_(data); return json_(logoutAll_());
      default: throw clientError_('Unknown action.', 'BAD_ACTION');
    }
  } catch (err) { return fail_(err); }
}

/* ===================== 3. CONTACT PAGE EMAIL ONLY ================= */
function handleContact_(data) {
  if (data.website) { audit_('BOT_HONEYPOT', ''); return { ok: true, message: 'Thank you!' }; }
  var reqId = cleanText_(data.clientReqId, 64);
  if (reqId) {
    var cache = CacheService.getScriptCache();
    if (cache.get('req_' + reqId)) return { ok: true, deduplicated: true, message: 'Thank you! Your message has been sent.' };
    cache.put('req_' + reqId, '1', 600);
  }
  var v = validateContact_(data);
  if (!v.ok) throw clientError_(v.errors.join(' '), 'VALIDATION', v.fields);
  var c = v.clean;
  var rateKey = 'rl_user_' + digestHex_((c.email || c.phone).toLowerCase());
  if (!rateLimit_(rateKey, CONFIG.RATE_LIMIT_PER_EMAIL, CONFIG.RATE_WINDOW_SECONDS) || !rateLimit_('rl_global', CONFIG.RATE_LIMIT_GLOBAL, CONFIG.RATE_WINDOW_SECONDS)) {
    throw clientError_('Too many messages. Please try again in a few minutes.', 'RATE_LIMIT');
  }
  var id = Utilities.getUuid(), now = new Date();
  withLock_(function () {
    getSheet_(CONFIG.SUBMISSIONS_SHEET, SUBMISSION_HEADERS).appendRow([id, now, safeCell_(c.name), safeCell_(c.email || '—'), safeCell_(c.phone), safeCell_(c.message), safeCell_(c.product), 'New', safeCell_(c.page)]);
    bumpDataVersion_();
  });
  var mailWarning = false;
  try { sendAdminNotification_(c, id, now); } catch (e1) { mailWarning = true; }
  if (CONFIG.SEND_AUTO_REPLY && c.email) { try { sendAutoReply_(c); } catch (e2) {} }
  return { ok: true, id: id, message: 'Thank you, ' + c.name.split(' ')[0] + '! Your message has been sent.', mailWarning: mailWarning };
}

function validateContact_(d) {
  var errors = [], fields = {};
  var name = cleanText_(d.name, CONFIG.LIMITS.name), email = cleanText_(d.email, CONFIG.LIMITS.email).toLowerCase();
  var phone = cleanText_(d.phone, CONFIG.LIMITS.phone), message = cleanText_(d.message, CONFIG.LIMITS.message, true);
  var product = cleanText_(d.product, CONFIG.LIMITS.product), page = cleanText_(d.page, 40);
  if (!/^[\p{L}\p{M}][\p{L}\p{M} .'\-]{1,79}$/u.test(name)) { errors.push('Please enter a valid name.'); fields.name = true; }
  if (!/^\+?[0-9][0-9 ()\-]{6,19}$/.test(phone) || phone.replace(/\D/g, '').length < 7) { errors.push('Please enter a valid phone number.'); fields.phone = true; }
  if (email && !isValidEmail_(email)) { errors.push('Please enter a valid e-mail address or leave it empty.'); fields.email = true; }
  if (message.length < 2) { errors.push('Please enter a message.'); fields.message = true; }
  if ((message.match(/https?:\/\/|www\./gi) || []).length > CONFIG.MAX_URLS_IN_MESSAGE) { errors.push('Message contains too many links.'); fields.message = true; }
  if (/<\s*\/?\s*(script|iframe|object|embed|svg|img|style|link|meta)\b/i.test(message)) { errors.push('HTML tags are not allowed in the message.'); fields.message = true; }
  if (product && !/^[\p{L}\p{N} &'\-()]{1,80}$/u.test(product)) product = '';
  if (!/^[a-z\-]{0,40}$/.test(page)) page = '';
  return { ok: errors.length === 0, errors: errors, fields: fields, clean: { name: name, email: email, phone: phone, message: message, product: product, page: page } };
}

function sendAdminNotification_(c, id, when) {
  var toEmail = getAdminEmail_();
  if (!toEmail) return;
  var tz = Session.getScriptTimeZone() || 'Asia/Kolkata';
  var stamp = Utilities.formatDate(when, tz, 'dd MMM yyyy, HH:mm') + ' (' + tz + ')';
  var rows = [['Name', c.name], ['Phone', c.phone], ['E-mail', c.email || 'Not provided'], ['Product', c.product || '—'], ['Received', stamp], ['Reference', id]];
  var table = rows.map(function (r) { return '<tr><td style="padding:6px 12px;color:#8a6d5a;font-weight:600">' + escapeHtml_(r[0]) + '</td><td style="padding:6px 12px">' + escapeHtml_(r[1]) + '</td></tr>'; }).join('');
  var html = '<div style="font-family:Arial,sans-serif;color:#2a1d22;max-width:600px"><h2 style="color:#b5733b">New website enquiry</h2><table style="border-collapse:collapse">' + table + '</table><h3 style="margin-top:20px">Message</h3><div style="white-space:pre-wrap;background:#faf5ef;padding:14px;border-radius:8px">' + escapeHtml_(c.message) + '</div></div>';
  var text = rows.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') + '\n\nMessage:\n' + c.message;
  var opts = { to: toEmail, subject: headerSafe_(CONFIG.BRAND_NAME + ' — New enquiry from ' + c.name + ' (' + c.phone + ')'), body: text, htmlBody: html, name: CONFIG.BRAND_NAME + ' Website' };
  if (c.email) opts.replyTo = c.email;
  MailApp.sendEmail(opts);
}

function sendAutoReply_(c) {
  var first = c.name.split(' ')[0].slice(0, 40);
  var html = '<div style="font-family:Georgia,serif;color:#2a1d22;max-width:560px;line-height:1.6"><h2 style="color:#b5733b;font-weight:normal">Thank you, ' + escapeHtml_(first) + ' 🕯️</h2><p>We have received your message and our studio team will get back to you within 1–2 working days.</p>' + (c.product ? '<p>Product of interest: <strong>' + escapeHtml_(c.product) + '</strong></p>' : '') + '<p>Warm regards,<br>' + escapeHtml_(CONFIG.BRAND_NAME) + '</p></div>';
  MailApp.sendEmail({ to: c.email, subject: headerSafe_('We received your message — ' + CONFIG.BRAND_NAME), body: 'Thank you, ' + first + '!\n\nWe have received your message and will reply within 1–2 working days.\n\n— ' + CONFIG.BRAND_NAME, htmlBody: html, name: CONFIG.BRAND_NAME, replyTo: getAdminEmail_() });
}

/* ===================== 4. ADMIN AUTH (PQC HS512 + REFRESH) ======== */
function handleSetupStatus_() {
  var props = PropertiesService.getScriptProperties();
  return { ok: true, setupCompleted: props.getProperty('ADMIN_SETUP_COMPLETED') === 'true' || Boolean(props.getProperty('ADMIN_PASSWORD_HASH')) };
}

function handleSetupAdmin_(data) {
  return withLock_(function () {
    var props = PropertiesService.getScriptProperties();
    if (props.getProperty('ADMIN_SETUP_COMPLETED') === 'true' || props.getProperty('ADMIN_PASSWORD_HASH')) throw clientError_('Initial admin setup has already been completed.', 'ALREADY_CONFIGURED');
    var adminName = cleanText_(data.adminName, 80), email = cleanText_(data.registeredEmail, 120).toLowerCase(), password = String(data.password || '');
    if (!adminName || adminName.length < 3) throw clientError_('Admin name must be at least 3 characters.', 'VALIDATION');
    if (!email || !isValidEmail_(email)) throw clientError_('A valid registered admin email is required.', 'VALIDATION');
    validatePasswordStrength_(password);
    var adminId = Utilities.getUuid(), nowIso = new Date().toISOString();
    storePassword_(password);
    props.setProperties({ ADMIN_ID: adminId, ADMIN_NAME: adminName, ADMIN_EMAIL: email, ADMIN_SETUP_COMPLETED: 'true' });
    syncAdminSheetRecord_({ adminId: adminId, adminName: adminName, registeredEmail: email, setupCompleted: true, failedLoginAttempts: 0, lockoutUntil: '', passwordUpdatedAt: nowIso, createdAt: nowIso, lastLoginAt: '' });
    bumpDataVersion_();
    audit_('ADMIN_SETUP_COMPLETED', adminName);
    return { ok: true, adminName: adminName, registeredEmail: email, message: 'Initial admin setup completed. Please log in.' };
  });
}

function handleLogin_(data) {
  var cache = CacheService.getScriptCache(), fails = Number(cache.get('login_fails') || 0);
  if (fails >= CONFIG.MAX_LOGIN_ATTEMPTS) throw clientError_('Too many failed attempts. Try again in 15 minutes.', 'LOCKED');
  var props = PropertiesService.getScriptProperties();
  var storedName = String(props.getProperty('ADMIN_NAME') || '').trim().toLowerCase();
  var storedEmail = String(getAdminEmail_() || '').trim().toLowerCase();
  var enteredId = cleanText_(data.adminName || data.adminId, 120).toLowerCase();
  var idOk = !storedName ? true : (enteredId !== '' && (safeEqual_(enteredId, storedName) || (storedEmail !== '' && safeEqual_(enteredId, storedEmail))));
  var password = typeof data.password === 'string' ? data.password : '';
  if (!idOk || !password || password.length > 200 || !checkPassword_(password)) {
    var nextFails = fails + 1;
    cache.put('login_fails', String(nextFails), CONFIG.LOCKOUT_SECONDS);
    Utilities.sleep(Math.min(3000, 400 * nextFails));
    audit_('LOGIN_FAILED', 'attempt ' + nextFails);
    throw clientError_('Invalid credentials. Please try again.', 'AUTH');
  }
  cache.remove('login_fails');
  var now = Math.floor(Date.now() / 1000), ver = getTokenVersion_(), sid = Utilities.getUuid();
  syncAdminSheetRecord_({ failedLoginAttempts: 0, lockoutUntil: '', lastLoginAt: new Date().toISOString() });
  var token = signJwt_({ iss: CONFIG.JWT_ISSUER, aud: CONFIG.JWT_AUDIENCE, sub: 'admin', role: 'admin', use: 'access', sid: sid, iat: now, nbf: now, exp: now + CONFIG.TOKEN_TTL_SECONDS, jti: Utilities.getUuid(), ver: ver });
  var refreshToken = issueRefreshToken_(now, ver, sid);
  audit_('LOGIN_OK', 'sid=' + sid);
  return { ok: true, token: token, refreshToken: refreshToken, adminName: props.getProperty('ADMIN_NAME') || 'Admin', registeredEmail: getAdminEmail_() || '', expiresAt: (now + CONFIG.TOKEN_TTL_SECONDS) * 1000 };
}

function readRefreshSessions_() {
  var list = [];
  try { list = JSON.parse(PropertiesService.getScriptProperties().getProperty('REFRESH_TOKENS_JSON') || '[]'); } catch (e) { list = []; }
  var now = Math.floor(Date.now() / 1000);
  return (Array.isArray(list) ? list : []).filter(function (s) { return s && s.sid && s.hash && typeof s.exp === 'number' && s.exp > now; });
}
function writeRefreshSessions_(list) { PropertiesService.getScriptProperties().setProperty('REFRESH_TOKENS_JSON', JSON.stringify((list || []).slice(-10))); }
function issueRefreshToken_(nowSec, ver, sid) {
  var exp = nowSec + CONFIG.REFRESH_TOKEN_TTL_SECONDS;
  var rt = signJwt_({ iss: CONFIG.JWT_ISSUER, aud: CONFIG.JWT_AUDIENCE, sub: 'admin', role: 'admin', use: 'refresh', sid: sid, iat: nowSec, nbf: nowSec, exp: exp, jti: Utilities.getUuid(), ver: ver });
  var list = readRefreshSessions_().filter(function (s) { return s.sid !== sid; });
  list.push({ sid: sid, hash: digestHex_(rt), exp: exp });
  writeRefreshSessions_(list);
  return rt;
}
function handleRefresh_(data) {
  return withLock_(function () {
    var rt = typeof (data && data.refreshToken) === 'string' ? data.refreshToken : '';
    var claims = verifyJwt_(rt, 'refresh');
    if (!claims || !claims.sid) throw clientError_('Session expired. Please sign in again.', 'AUTH');
    var list = readRefreshSessions_(), entry = null;
    for (var i = 0; i < list.length; i++) if (list[i].sid === claims.sid) { entry = list[i]; break; }
    if (!entry || !safeEqual_(digestHex_(rt), entry.hash)) { logoutAll_(); audit_('REFRESH_REUSE_DETECTED', ''); throw clientError_('Refresh token reuse detected. Please sign in again.', 'AUTH'); }
    var now = Math.floor(Date.now() / 1000), ver = getTokenVersion_();
    var nextAccess = signJwt_({ iss: CONFIG.JWT_ISSUER, aud: CONFIG.JWT_AUDIENCE, sub: 'admin', role: 'admin', use: 'access', sid: claims.sid, iat: now, nbf: now, exp: now + CONFIG.TOKEN_TTL_SECONDS, jti: Utilities.getUuid(), ver: ver });
    return { ok: true, token: nextAccess, refreshToken: issueRefreshToken_(now, ver, claims.sid), expiresAt: (now + CONFIG.TOKEN_TTL_SECONDS) * 1000 };
  });
}
function handleLogout_(data) {
  return withLock_(function () {
    var claims = verifyJwt_(typeof (data && data.refreshToken) === 'string' ? data.refreshToken : '', 'refresh');
    if (claims && claims.sid) writeRefreshSessions_(readRefreshSessions_().filter(function (s) { return s.sid !== claims.sid; }));
    return { ok: true };
  });
}
function requireAdmin_(data) {
  var claims = verifyJwt_(data && data.token, 'access');
  if (!claims) throw clientError_('Session expired or invalid. Please log in again.', 'AUTH');
  return claims;
}
function signJwt_(payload) {
  var input = b64url_(JSON.stringify({ alg: 'HS512', typ: 'JWT', pqc: CONFIG.PQC_SUITE })) + '.' + b64url_(JSON.stringify(payload));
  return input + '.' + hmac_(input);
}
function verifyJwt_(token, expectedUse) {
  if (typeof token !== 'string' || token.length > 2048) return null;
  var p = token.split('.');
  if (p.length !== 3 || !p[0] || !p[1] || !p[2]) return null;
  var h, c;
  try { h = JSON.parse(b64urlDecode_(p[0])); c = JSON.parse(b64urlDecode_(p[1])); } catch (e) { return null; }
  if (!h || h.alg !== 'HS512' || h.typ !== 'JWT' || !safeEqual_(hmac_(p[0] + '.' + p[1]), p[2])) return null;
  var now = Math.floor(Date.now() / 1000);
  if (!c || c.iss !== CONFIG.JWT_ISSUER || c.aud !== CONFIG.JWT_AUDIENCE || c.role !== 'admin' || typeof c.exp !== 'number' || c.exp <= now || c.ver !== getTokenVersion_()) return null;
  if (expectedUse === 'refresh' && c.use !== 'refresh') return null;
  if (expectedUse === 'access' && c.use === 'refresh') return null;
  return c;
}
function hmac_(input) {
  var secret = PropertiesService.getScriptProperties().getProperty('JWT_SECRET');
  if (!secret) throw new Error('JWT_SECRET missing — run setup() first.');
  var sig = (Utilities.MacAlgorithm && Utilities.MacAlgorithm.HMAC_SHA_512 && typeof Utilities.computeHmacSignature === 'function')
    ? Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_512, input, secret)
    : Utilities.computeHmacSha256Signature(input, secret);
  return Utilities.base64EncodeWebSafe(sig).replace(/=+$/, '');
}
function hashPassword_(password, salt) {
  var h = salt + ':' + password;
  var use512 = Utilities.MacAlgorithm && Utilities.MacAlgorithm.HMAC_SHA_512 && typeof Utilities.computeHmacSignature === 'function';
  for (var i = 0; i < CONFIG.PASSWORD_ITERATIONS; i++) h = Utilities.base64Encode(use512 ? Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_512, h + password, salt) : Utilities.computeHmacSha256Signature(h + password, salt));
  return h;
}
function storePassword_(plain) {
  var props = PropertiesService.getScriptProperties(), salt = randomSecret_();
  props.setProperties({ ADMIN_PASSWORD_SALT: salt, ADMIN_PASSWORD_HASH: hashPassword_(plain, salt) });
  props.deleteProperty('ADMIN_RECOVERY_CT');
}
function checkPassword_(password) {
  var props = PropertiesService.getScriptProperties(), salt = props.getProperty('ADMIN_PASSWORD_SALT'), hash = props.getProperty('ADMIN_PASSWORD_HASH');
  if (!salt || !hash) throw clientError_('Admin password not configured.', 'NOT_CONFIGURED');
  return safeEqual_(hashPassword_(password, salt), hash);
}
function changePassword_(data) {
  return withLock_(function () {
    if (!checkPassword_(String(data.currentPassword || ''))) throw clientError_('Current password is incorrect.', 'AUTH');
    var next = String(data.newPassword || '');
    validatePasswordStrength_(next);
    var props = PropertiesService.getScriptProperties(), nextName = cleanText_(data.newAdminName, 80);
    if (nextName && nextName.length >= 3) props.setProperty('ADMIN_NAME', nextName);
    var activeName = nextName || props.getProperty('ADMIN_NAME') || 'Admin';
    storePassword_(next); logoutAll_();
    syncAdminSheetRecord_({ adminName: activeName, passwordUpdatedAt: new Date().toISOString() });
    bumpDataVersion_(); audit_('PASSWORD_CHANGED', activeName);
    return { ok: true, adminName: activeName, message: 'Admin Name & Password updated. Please log in again.' };
  });
}
function logoutAll_() {
  var props = PropertiesService.getScriptProperties();
  props.setProperty('TOKEN_VERSION', String(Number(props.getProperty('TOKEN_VERSION') || 1) + 1));
  props.deleteProperty('REFRESH_TOKEN_HASH'); props.deleteProperty('REFRESH_TOKENS_JSON');
  return { ok: true };
}
function validatePasswordStrength_(pwd) {
  if (typeof pwd !== 'string' || pwd.length < CONFIG.MIN_PASSWORD_LENGTH || pwd.length > 200) throw clientError_('Password must be at least 10 characters.', 'VALIDATION');
  if (!/[A-Z]/.test(pwd) || !/[a-z]/.test(pwd) || !/[0-9]/.test(pwd) || !/[^A-Za-z0-9]/.test(pwd)) throw clientError_('Password must include uppercase, lowercase, a number, and a special character.', 'VALIDATION');
}

/* ===================== 5. CENTRAL SYNC, PRODUCTS & SUBMISSIONS ==== */
function getDataVersion_() { return PropertiesService.getScriptProperties().getProperty('DATA_VERSION') || new Date().toISOString(); }
function bumpDataVersion_() { var v = new Date().toISOString(); PropertiesService.getScriptProperties().setProperty('DATA_VERSION', v); return v; }
function getSiteSettings_() { var s = PropertiesService.getScriptProperties().getProperty('SETTING_SANTA_BOT_ENABLED'); return { santaBotEnabled: s === null ? true : s !== 'false' }; }
function saveSettings_(data) {
  return withLock_(function () {
    var inc = (data && data.settings) || data;
    if (inc && inc.santaBotEnabled !== undefined) PropertiesService.getScriptProperties().setProperty('SETTING_SANTA_BOT_ENABLED', (inc.santaBotEnabled === true || String(inc.santaBotEnabled) === 'true') ? 'true' : 'false');
    return { ok: true, settings: getSiteSettings_(), updatedAt: bumpDataVersion_() };
  });
}
function handleAdminSync_() { return { ok: true, products: readProducts_(true), submissions: listSubmissions_().submissions, settings: getSiteSettings_(), updatedAt: getDataVersion_() }; }

function listSubmissions_() {
  var sheet = getSheet_(CONFIG.SUBMISSIONS_SHEET, SUBMISSION_HEADERS), last = sheet.getLastRow();
  if (last < 2) return { ok: true, submissions: [] };
  var start = Math.max(2, last - 499);
  var list = sheet.getRange(start, 1, last - start + 1, SUBMISSION_HEADERS.length).getValues().map(function (r) {
    return { id: String(r[0]), submittedAt: r[1] instanceof Date ? r[1].toISOString() : String(r[1]), name: String(r[2]), email: String(r[3]), phone: String(r[4]), message: String(r[5]), product: String(r[6]), status: String(r[7] || 'New'), page: String(r[8] || '') };
  }).reverse();
  return { ok: true, submissions: list };
}
function findRowById_(sheet, id) {
  if (!/^[A-Za-z0-9_\-]{6,64}$/.test(String(id || ''))) throw clientError_('Invalid ID.', 'VALIDATION');
  var last = sheet.getLastRow();
  if (last < 2) return -1;
  var ids = sheet.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) return i + 2;
  return -1;
}
function updateSubmissionStatus_(data) {
  if (CONFIG.SUBMISSION_STATUSES.indexOf(data.status) === -1) throw clientError_('Invalid status.', 'VALIDATION');
  return withLock_(function () {
    var sheet = getSheet_(CONFIG.SUBMISSIONS_SHEET, SUBMISSION_HEADERS), row = findRowById_(sheet, data.id);
    if (row < 0) throw clientError_('Submission not found.', 'NOT_FOUND');
    sheet.getRange(row, 8).setValue(data.status);
    return { ok: true, updatedAt: bumpDataVersion_() };
  });
}
function deleteSubmission_(data) {
  return withLock_(function () {
    var sheet = getSheet_(CONFIG.SUBMISSIONS_SHEET, SUBMISSION_HEADERS), row = findRowById_(sheet, data.id);
    if (row < 0) throw clientError_('Submission not found.', 'NOT_FOUND');
    sheet.deleteRow(row);
    return { ok: true, updatedAt: bumpDataVersion_() };
  });
}
function clearSubmissions_() {
  return withLock_(function () {
    var sheet = getSheet_(CONFIG.SUBMISSIONS_SHEET, SUBMISSION_HEADERS), last = sheet.getLastRow();
    if (last >= 2) { if (typeof sheet.deleteRows === 'function') sheet.deleteRows(2, last - 1); else for (var r = last; r >= 2; r--) sheet.deleteRow(r); }
    return { ok: true, cleared: Math.max(0, last - 1), updatedAt: bumpDataVersion_() };
  });
}

function readProducts_(includeHidden) {
  var sheet = getSheet_(CONFIG.PRODUCTS_SHEET, PRODUCT_HEADERS), last = sheet.getLastRow();
  if (last < 2) return [];
  return sheet.getRange(2, 1, last - 1, PRODUCT_HEADERS.length).getValues().filter(function (r) { return r[0]; }).map(function (r) {
    return { id: String(r[0]), name: String(r[1]), category: String(r[2]), description: String(r[3]), image: String(r[4]), price: String(r[5]), badge: String(r[6]), visible: r[7] === true || String(r[7]).toUpperCase() === 'TRUE' || r[7] === '', sortOrder: Number(r[8]) || 0, categoryLabel: String(r[10] || ''), offer: String(r[11] || ''), image2: String(r[12] || ''), image3: String(r[13] || ''), featured: r[14] === '' || r[14] === undefined ? true : (r[14] === true || String(r[14]).toUpperCase() === 'TRUE') };
  }).filter(function (p) { return includeHidden || p.visible; }).sort(function (a, b) { return a.sortOrder - b.sortOrder; });
}
function getPublicProducts_() {
  var cache = CacheService.getScriptCache(), hit = cache.get('public_products');
  if (hit) return JSON.parse(hit);
  var list = readProducts_(false);
  try { cache.put('public_products', JSON.stringify(list), 60); } catch (e) {}
  return list;
}
function isSafeProductImage_(img) {
  if (!img || img.indexOf('..') !== -1) return false;
  return /^(assets\/[A-Za-z0-9_\-\/]+\.(jpe?g|png|webp|avif)|https:\/\/[A-Za-z0-9.\-]+\/[^\s"'<>`]*)$/.test(img) || (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+\/=]+$/.test(img) && img.length <= 48000);
}
function validateProduct_(p) {
  p = p || {};
  var errors = [], name = cleanText_(p.name, 80), id = cleanText_(p.id, 60).toLowerCase() || slug_(name);
  var category = cleanText_(p.category, 40).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'floral';
  var categoryLabel = cleanText_(p.categoryLabel, 40), description = cleanText_(p.description, 500, true);
  var image = String(p.image || '').trim().slice(0, 48000), image2 = String(p.image2 || '').trim().slice(0, 48000), image3 = String(p.image3 || '').trim().slice(0, 48000);
  var price = cleanText_(p.price, 20), offer = cleanText_(p.offer, 40), badge = cleanText_(p.badge, 24), sortOrder = Math.max(0, Math.min(9999, parseInt(p.sortOrder, 10) || 0));
  if (!/^[a-z0-9][a-z0-9\-]{0,59}$/.test(id)) errors.push('Invalid product ID.');
  if (name.length < 2) errors.push('Product name is required.');
  if (/[<>]/.test(name + description + badge + price + offer + categoryLabel)) errors.push('Invalid characters.');
  if (!isSafeProductImage_(image)) errors.push('Invalid main image.');
  if (image2 && !isSafeProductImage_(image2)) errors.push('Invalid image 2.');
  if (image3 && !isSafeProductImage_(image3)) errors.push('Invalid image 3.');
  return { ok: errors.length === 0, errors: errors, clean: { id: id, name: name, category: category, categoryLabel: categoryLabel, description: description, image: image, image2: image2, image3: image3, price: price, offer: offer, badge: badge, visible: p.visible !== false && p.visible !== 'false', featured: p.featured !== false && p.featured !== 'false', sortOrder: sortOrder } };
}
function productRow_(c) { return [c.id, safeCell_(c.name), c.category, safeCell_(c.description), safeCell_(c.image), safeCell_(c.price), safeCell_(c.badge), c.visible, c.sortOrder, new Date(), safeCell_(c.categoryLabel || ''), safeCell_(c.offer || ''), safeCell_(c.image2 || ''), safeCell_(c.image3 || ''), c.featured !== false]; }
function saveProduct_(data) {
  var v = validateProduct_(data.product);
  if (!v.ok) throw clientError_(v.errors.join(' '), 'VALIDATION');
  return withLock_(function () {
    var sheet = getSheet_(CONFIG.PRODUCTS_SHEET, PRODUCT_HEADERS), row = findProductRow_(sheet, v.clean.id);
    if (row > 0) sheet.getRange(row, 1, 1, PRODUCT_HEADERS.length).setValues([productRow_(v.clean)]);
    else sheet.appendRow(productRow_(v.clean));
    CacheService.getScriptCache().remove('public_products');
    return { ok: true, product: v.clean, updatedAt: bumpDataVersion_() };
  });
}
function deleteProduct_(data) {
  var id = cleanText_(data.id, 60);
  if (!/^[a-z0-9][a-z0-9\-]{0,59}$/.test(id)) throw clientError_('Invalid product ID.', 'VALIDATION');
  return withLock_(function () {
    var sheet = getSheet_(CONFIG.PRODUCTS_SHEET, PRODUCT_HEADERS), row = findProductRow_(sheet, id);
    if (row < 0) throw clientError_('Product not found.', 'NOT_FOUND');
    sheet.deleteRow(row); CacheService.getScriptCache().remove('public_products');
    return { ok: true, updatedAt: bumpDataVersion_() };
  });
}
function importProducts_(data) {
  var list = Array.isArray(data.products) ? data.products.slice(0, 100) : [], added = 0, skipped = 0, errors = [];
  withLock_(function () {
    var sheet = getSheet_(CONFIG.PRODUCTS_SHEET, PRODUCT_HEADERS);
    list.forEach(function (p, i) {
      var v = validateProduct_(p);
      if (!v.ok) { errors.push('#' + (i + 1) + ': ' + v.errors[0]); return; }
      if (findProductRow_(sheet, v.clean.id) > 0) { skipped++; return; }
      sheet.appendRow(productRow_(v.clean)); added++;
    });
    CacheService.getScriptCache().remove('public_products');
    if (added > 0) bumpDataVersion_();
  });
  return { ok: true, added: added, skipped: skipped, errors: errors, updatedAt: getDataVersion_() };
}
function findProductRow_(sheet, id) {
  var last = sheet.getLastRow();
  if (last < 2) return -1;
  var ids = sheet.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) return i + 2;
  return -1;
}

/* ===================== 6. SECURITY & INFRASTRUCTURE =============== */
function syncAdminSheetRecord_(patch) {
  try {
    var props = PropertiesService.getScriptProperties(), sheet = getSheet_(CONFIG.ADMIN_SHEET, ADMIN_HEADERS);
    var ex = sheet.getLastRow() >= 2 ? sheet.getRange(2, 1, 1, ADMIN_HEADERS.length).getValues()[0] : [], nowIso = new Date().toISOString();
    var row = [patch.adminId || ex[0] || props.getProperty('ADMIN_ID') || Utilities.getUuid(), safeCell_(patch.adminName || ex[1] || props.getProperty('ADMIN_NAME') || 'admin'), props.getProperty('ADMIN_PASSWORD_HASH') || ex[2] || '', safeCell_(patch.registeredEmail || ex[3] || getAdminEmail_() || ''), patch.setupCompleted !== undefined ? Boolean(patch.setupCompleted) : (ex[4] === true || props.getProperty('ADMIN_SETUP_COMPLETED') === 'true'), patch.failedLoginAttempts !== undefined ? Number(patch.failedLoginAttempts) : (Number(ex[5]) || 0), patch.lockoutUntil !== undefined ? String(patch.lockoutUntil) : String(ex[6] || ''), patch.passwordUpdatedAt || ex[7] || nowIso, patch.createdAt || ex[8] || nowIso, patch.lastLoginAt !== undefined ? String(patch.lastLoginAt) : String(ex[9] || '')];
    if (sheet.getLastRow() >= 2) sheet.getRange(2, 1, 1, ADMIN_HEADERS.length).setValues([row]); else sheet.appendRow(row);
  } catch (e) {}
}
function cleanText_(v, max, ml) {
  if (v === null || v === undefined) return '';
  var s = String(v).normalize('NFC');
  s = ml ? s.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '') : s.replace(/[\u0000-\u001F\u007F]/g, ' ');
  s = s.replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '');
  return (ml ? s.replace(/\n{4,}/g, '\n\n\n') : s.replace(/\s{2,}/g, ' ')).trim().slice(0, max);
}
function safeCell_(v) { var s = String(v === undefined || v === null ? '' : v); return /^[=+\-@\t\r\uFF1D\uFF0B\uFF0D\uFF20]/.test(s) ? "'" + s : s; }
function escapeHtml_(v) { return String(v === undefined || v === null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/`/g, '&#96;'); }
function headerSafe_(v) { return String(v).replace(/[\r\n]+/g, ' ').slice(0, 180); }
function isValidEmail_(e) { return typeof e === 'string' && e.length <= 254 && /^[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~\-]+@[A-Za-z0-9](?:[A-Za-z0-9\-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9\-]{0,61}[A-Za-z0-9])?)+$/.test(e) && !/\.\./.test(e); }
function rateLimit_(k, lim, win) { var c = CacheService.getScriptCache(), n = Number(c.get(k) || 0); if (n >= lim) return false; c.put(k, String(n + 1), win); return true; }
function digestHex_(s) { var a = (Utilities.DigestAlgorithm && Utilities.DigestAlgorithm.SHA_512) || Utilities.DigestAlgorithm.SHA_256; return Utilities.computeDigest(a, s).map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('').slice(0, 64); }
function slug_(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60); }
function b64url_(s) { return Utilities.base64EncodeWebSafe(Utilities.newBlob(s).getBytes()).replace(/=+$/, ''); }
function b64urlDecode_(s) { if (!/^[A-Za-z0-9_\-]+$/.test(s)) throw new Error('bad b64'); var pad = s.length % 4 ? '===='.slice(s.length % 4) : ''; return Utilities.newBlob(Utilities.base64DecodeWebSafe(s + pad)).getDataAsString(); }
function safeEqual_(a, b) { a = String(a); b = String(b); var l = Math.max(a.length, b.length), d = a.length ^ b.length; for (var i = 0; i < l; i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; }
function getTokenVersion_() { return Number(PropertiesService.getScriptProperties().getProperty('TOKEN_VERSION') || 1); }
function randomSecret_() { return (Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); }
function parseBody_(e) {
  var raw = e && e.postData && e.postData.contents;
  if (!raw && e && e.parameter && e.parameter.action) return Object.assign({}, e.parameter);
  if (!raw || raw.length > CONFIG.MAX_BODY_BYTES) throw clientError_('Invalid request.', 'BAD_REQUEST');
  var data = null;
  try { data = JSON.parse(raw); } catch (err) {
    if (e && e.parameter && e.parameter.action) data = Object.assign({}, e.parameter);
    else if (raw.indexOf('action=') !== -1) { data = {}; raw.split('&').forEach(function (pair) { var i = pair.indexOf('='); if (i > 0) data[decodeURIComponent(pair.slice(0, i).replace(/\+/g, ' '))] = decodeURIComponent(pair.slice(i + 1).replace(/\+/g, ' ')); }); }
    else throw clientError_('Invalid JSON.', 'BAD_REQUEST');
  }
  if (!data || typeof data !== 'object' || Array.isArray(data) || typeof data.action !== 'string') throw clientError_('Invalid request.', 'BAD_REQUEST');
  return data;
}
function getSpreadsheet_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('SPREADSHEET_ID'), ss = null;
  if (id) try { ss = SpreadsheetApp.openById(id); } catch (e) {}
  if (!ss) try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e2) {}
  if (!ss && typeof SpreadsheetApp.create === 'function') { ss = SpreadsheetApp.create('Blooms Flame Wax Database'); props.setProperty('SPREADSHEET_ID', ss.getId()); }
  if (!ss) throw new Error('No spreadsheet found.');
  return ss;
}
function getSheet_(name, headers) {
  var ss = getSpreadsheet_(), sheet = ss.getSheetByName(name);
  if (!sheet) { sheet = ss.insertSheet(name); sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold'); sheet.setFrozenRows(1); }
  else if (sheet.getLastRow() >= 1 && typeof sheet.getLastColumn === 'function' && sheet.getLastColumn() < headers.length) { sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold'); }
  return sheet;
}
function getAdminEmail_() {
  var email = PropertiesService.getScriptProperties().getProperty('ADMIN_EMAIL');
  if (!isValidEmail_(email || '')) try { email = Session.getEffectiveUser().getEmail() || Session.getActiveUser().getEmail(); } catch (e) {}
  return isValidEmail_(email || '') ? email : '';
}
function withLock_(fn) { var lock = LockService.getScriptLock(); lock.waitLock(10000); try { return fn(); } finally { lock.releaseLock(); } }
function audit_(ev, det) { try { getSheet_(CONFIG.AUDIT_SHEET, AUDIT_HEADERS).appendRow([new Date(), ev, safeCell_(String(det || '').slice(0, 200))]); } catch (e) {} }
function clientError_(m, c, f) { var e = new Error(m); e.isClient = true; e.code = c || 'ERROR'; e.fields = f || null; return e; }
function fail_(err) { return (err && err.isClient) ? json_({ ok: false, error: err.message, code: err.code, fields: err.fields }) : json_({ ok: false, error: 'Server error.', code: 'SERVER' }); }
function json_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
