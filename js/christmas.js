/* =========================================================
   Blooms & Flame Wax — Christmas Mode (christmas.js)
   • Automatic schedule: Dec 1 – Dec 31 (auto-removes 6 days after Dec 25)
   • Live Christmas Countdown on homepage right side
   • Subtle crystal snowfall after scrolling past the first homepage screen
   • No floating bot / mascot
   ========================================================= */
(function () {
  "use strict";

  var XMAS_START_MONTH = 12;
  var XMAS_START_DAY = 1;
  var XMAS_DAY = 25;
  var XMAS_DAYS_AFTER_END = 6; // Dec 25 + 6 = Dec 31 (Jan 1 = Normal Mode)

  function isChristmasSeasonNow() {
    var now = new Date();
    var y = now.getFullYear();
    var start = new Date(y, XMAS_START_MONTH - 1, XMAS_START_DAY, 0, 0, 0, 0);
    var end = new Date(y, 11, XMAS_DAY + XMAS_DAYS_AFTER_END, 23, 59, 59, 999);
    return now >= start && now <= end;
  }

  var root = document.documentElement;
  if (!isChristmasSeasonNow()) {
    root.classList.remove("xmas-mode");
    return;
  }
  root.classList.add("xmas-mode");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var page = (document.body && document.body.getAttribute("data-page")) || "";
  var isHome = page === "home";
  var isActive = false;

  /* ---------------- 1. Live Christmas Countdown (First Page Right Side) ---------------- */
  function initHeroCountdown() {
    var box = document.querySelector("[data-xmas-hero-countdown]");
    if (!box) return;
    var grid = box.querySelector("[data-xmas-hero-grid]");
    var label = box.querySelector("[data-xmas-hero-label]");
    var u = {
      days: box.querySelector('[data-unit="days"]'),
      hours: box.querySelector('[data-unit="hours"]'),
      mins: box.querySelector('[data-unit="mins"]'),
      secs: box.querySelector('[data-unit="secs"]')
    };
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    var y = new Date().getFullYear();
    var target = new Date(y, 11, XMAS_DAY, 0, 0, 0, 0).getTime();
    var timer = 0;

    function tick() {
      var diff = target - Date.now();
      if (diff <= 0) {
        if (grid) grid.hidden = true;
        if (label) label.textContent = "🎄 Merry Christmas! Festive Mode Live";
        clearInterval(timer);
        return;
      }
      var s = Math.floor(diff / 1000);
      if (u.days) u.days.textContent = pad(Math.floor(s / 86400));
      if (u.hours) u.hours.textContent = pad(Math.floor((s % 86400) / 3600));
      if (u.mins) u.mins.textContent = pad(Math.floor((s % 3600) / 60));
      if (u.secs) u.secs.textContent = pad(s % 60);
    }
    tick();
    timer = setInterval(tick, 1000);
  }
  initHeroCountdown();

  /* ---------------- 2. Subtle Crystal Snowfall Canvas ---------------- */
  function initSnow() {
    if (reduceMotion.matches) return { sync: function () {} };
    var canvas = document.createElement("canvas");
    canvas.className = "xmas-snow-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    var ctx = canvas.getContext("2d");
    if (!ctx) return { sync: function () {} };

    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var w = 0, h = 0, flakes = [], raf = 0, running = false;

    function isLight() {
      return document.documentElement.getAttribute("data-theme") === "light";
    }

    function spawn(anywhere) {
      var crystal = Math.random() < 0.55;
      var r = crystal ? (Math.random() * 4.5 + 4.2) : (Math.random() * 2.4 + 2.0);
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -18,
        r: r,
        vy: 0.38 + Math.random() * 0.65,
        vx: (Math.random() - 0.5) * 0.32,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.01,
        phase: Math.random() * Math.PI * 2,
        crystal: crystal
      };
    }

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.round(Math.min(44, Math.max(20, w / 34)));
      while (flakes.length < count) flakes.push(spawn(true));
      flakes.length = count;
    }

    function frame() {
      ctx.clearRect(0, 0, w, h);
      var light = isLight();
      var color = light ? "54,124,184" : "222,243,255";

      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.vy;
        f.phase += 0.016;
        f.rot += f.vr;
        f.x += f.vx + Math.sin(f.phase) * 0.32;
        if (f.y > h + 20) flakes[i] = f = spawn(false);

        var alpha = (light ? 0.42 : 0.56) + Math.sin(f.phase * 1.5) * 0.16;
        if (f.crystal) {
          var s = f.r;
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          ctx.strokeStyle = "rgba(" + color + "," + alpha + ")";
          ctx.lineWidth = Math.max(1.1, s * 0.16);
          ctx.lineCap = "round";
          ctx.beginPath();
          for (var k = 0; k < 6; k++) {
            ctx.moveTo(0, 0); ctx.lineTo(0, -s);
            ctx.moveTo(0, -s * 0.55); ctx.lineTo(-s * 0.28, -s * 0.78);
            ctx.moveTo(0, -s * 0.55); ctx.lineTo(s * 0.28, -s * 0.78);
            ctx.rotate(Math.PI / 3);
          }
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.fillStyle = "rgba(" + color + "," + alpha + ")";
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (!running && isActive && !document.hidden && !reduceMotion.matches) {
        running = true;
        raf = requestAnimationFrame(frame);
      }
    }
    function stop() {
      running = false;
      cancelAnimationFrame(raf);
    }

    var rt;
    window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(resize, 180); }, { passive: true });
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else start(); });
    resize();
    return { sync: function () { if (isActive) start(); else stop(); } };
  }

  /* ---------------- 3. Scroll Gate (Keep First Homepage Screen Clean) ---------------- */
  var snow = initSnow();

  function setActive(active) {
    if (isActive === active) return;
    isActive = active;
    document.body.classList.toggle("xmas-active", active);
    snow.sync();
  }

  if (isHome) {
    var syncScroll = function () {
      var threshold = Math.min(Math.round(window.innerHeight * 0.45), 360);
      setActive(window.scrollY > threshold);
    };
    window.addEventListener("scroll", syncScroll, { passive: true });
    syncScroll();
  } else {
    setTimeout(function () { setActive(true); }, 260);
  }
})();
