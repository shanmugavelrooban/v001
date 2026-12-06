/**
 * Vercel Serverless Function — Same-Origin Apps Script Cloud Proxy (/api/apps-script)
 * Follows Google Apps Script 302 redirects server-side so all browsers (laptop & mobile)
 * get clean JSON responses with zero CORS issues.
 */
"use strict";

const https = require("https");

const DEFAULT_APPS_SCRIPT_URL =
  process.env.APPS_SCRIPT_WEB_APP_URL ||
  "https://script.google.com/macros/s/AKfycbw27wj_rQuP4n4WSeb48MjzVCpoZKsYuN56ACGDUdNdijJXACbdq_N3pMMclNq_lIrv/exec";

const MAX_BODY_BYTES = 2 * 1024 * 1024; // 2 MB for product payloads / imports

function isAllowedTarget(url) {
  return /^https:\/\/script\.google\.com\/(?:a\/macros\/[^/]+\/)?macros\/s\/[A-Za-z0-9_-]+\/(?:exec|dev)(?:\?.*)?$/.test(
    String(url || "").trim()
  );
}

function forwardToAppsScript(targetUrl, bodyStr, redirectsLeft) {
  return new Promise((resolve, reject) => {
    if (redirectsLeft <= 0) return reject(new Error("Too many redirects"));
    let parsed;
    try {
      parsed = new URL(targetUrl);
    } catch (err) {
      return reject(err);
    }

    const isPost = bodyStr !== null;
    const options = {
      hostname: parsed.hostname,
      path: parsed.pathname + parsed.search,
      method: isPost ? "POST" : "GET",
      headers: isPost
        ? {
            "Content-Type": "text/plain;charset=utf-8",
            "Content-Length": Buffer.byteLength(bodyStr)
          }
        : {}
    };

    const req = https.request(options, (res) => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume();
        const nextBody = res.statusCode === 307 || res.statusCode === 308 ? bodyStr : null;
        return resolve(forwardToAppsScript(res.headers.location, nextBody, redirectsLeft - 1));
      }
      let data = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => {
        data += chunk;
      });
      res.on("end", () => resolve({ status: res.statusCode, body: data }));
    });

    req.on("error", reject);
    req.setTimeout(20000, () => {
      req.destroy(new Error("Upstream timeout"));
    });
    if (isPost) req.write(bodyStr);
    req.end();
  });
}

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === "object") return resolve(req.body);
    if (typeof req.body === "string") {
      try {
        return resolve(JSON.parse(req.body));
      } catch (e) {
        return reject(new Error("Invalid JSON body"));
      }
    }
    let raw = "";
    req.setEncoding("utf8");
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > MAX_BODY_BYTES) reject(new Error("Body too large"));
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  try {
    if (req.method === "GET") {
      const q = req.query || {};
      const targetBase = isAllowedTarget(q.targetUrl) ? q.targetUrl : DEFAULT_APPS_SCRIPT_URL;
      const urlObj = new URL(targetBase);
      Object.keys(q).forEach((k) => {
        if (k !== "targetUrl") urlObj.searchParams.set(k, String(q[k]));
      });
      const upstream = await forwardToAppsScript(urlObj.toString(), null, 5);
      const parsed = JSON.parse(upstream.body);
      return res.status(200).json(parsed);
    }

    if (req.method === "POST") {
      const body = await readRawBody(req);
      const targetUrl = isAllowedTarget(body.targetUrl) ? body.targetUrl : DEFAULT_APPS_SCRIPT_URL;
      const payload = body.payload && typeof body.payload === "object" ? body.payload : body;
      const upstream = await forwardToAppsScript(targetUrl, JSON.stringify(payload || {}), 5);
      try {
        const parsed = JSON.parse(upstream.body);
        return res.status(200).json(parsed);
      } catch (_) {
        return res.status(502).json({
          ok: false,
          error: "Apps Script returned non-JSON. Ensure Web App deployment access is set to 'Anyone'."
        });
      }
    }

    return res.status(405).json({ ok: false, error: "Method not allowed" });
  } catch (err) {
    return res.status(502).json({ ok: false, error: err && err.message ? err.message : "Proxy error" });
  }
};
