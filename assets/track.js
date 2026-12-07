/* Portfolio — anonymous visit statistics: device type, browser, language, timezone, referrer, time on page.
   No IP address, no precise location, no name / phone / e-mail. Needs assets/config.js */
(function () {
  "use strict";
  var C = window.PF_CFG;
  if (!C || !C.url || C.url.indexOf("PASTE") === 0) return;
  try { if (localStorage.getItem("av_admin") === "1") return; } catch (e) {}   // don't count the owner
  var ua = navigator.userAgent || "";
  if (/bot|crawl|spider|slurp|headless|lighthouse|preview/i.test(ua)) return;

  function device() {
    if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return "Tablette";
    if (/Mobi|iPhone|iPod|Android/i.test(ua)) return "Téléphone";
    return "PC";
  }
  function os() {
    if (/Windows NT 10/.test(ua)) return "Windows";
    if (/Windows/.test(ua)) return "Windows (ancien)";
    if (/iPhone|iPad|iPod/.test(ua)) return "iOS";
    if (/Android ([\d.]+)/.test(ua)) return "Android " + RegExp.$1.split(".")[0];
    if (/Mac OS X/.test(ua)) return "macOS";
    if (/CrOS/.test(ua)) return "ChromeOS";
    if (/Linux/.test(ua)) return "Linux";
    return "Autre";
  }
  function browser() {
    if (/FBAN|FBAV|FB_IAB/.test(ua)) return "Facebook (in-app)";
    if (/Instagram/.test(ua)) return "Instagram (in-app)";
    if (/LinkedInApp/.test(ua)) return "LinkedIn (in-app)";
    if (/EdgA?\/|Edg\//.test(ua)) return "Edge";
    if (/OPR\/|Opera/.test(ua)) return "Opera";
    if (/SamsungBrowser/.test(ua)) return "Samsung Internet";
    if (/Firefox|FxiOS/.test(ua)) return "Firefox";
    if (/Chrome|CriOS/.test(ua)) return "Chrome";
    if (/Safari/.test(ua)) return "Safari";
    return "Autre";
  }
  function rnd() { return Math.random().toString(36).slice(2, 12) + Date.now().toString(36); }
  var vid = "";
  try { vid = localStorage.getItem("av_vid"); if (!vid) { vid = rnd(); localStorage.setItem("av_vid", vid); } } catch (e) {}
  var ref = "";
  try { var ru = document.referrer ? new URL(document.referrer) : null; ref = ru ? ru.hostname + (ru.pathname.length > 1 ? ru.pathname : "") : "direct"; } catch (e) { ref = "direct"; }
  if (ref.split("/")[0] === location.hostname) ref = "interne";
  var tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}

  var IPHONES = {
    "320x568": "iPhone SE (1re gén.) / 5s", "375x667": "iPhone 6/7/8/SE 2-3", "414x736": "iPhone 6/7/8 Plus",
    "375x812": "iPhone X/XS/11 Pro/12-13 mini", "414x896": "iPhone XR/11/XS Max/11 Pro Max",
    "390x844": "iPhone 12/13/14", "428x926": "iPhone 12-13 Pro Max/14 Plus", "393x852": "iPhone 14 Pro/15/16",
    "430x932": "iPhone 14-15 Pro Max/15-16 Plus", "402x874": "iPhone 16 Pro", "440x956": "iPhone 16 Pro Max"
  };
  function brandOf(m) {
    if (/^SM-/.test(m)) return "Samsung " + m;
    if (/^Pixel/i.test(m)) return "Google " + m;
    if (/^(Redmi|POCO|Mi |M\d{4}|2\d{5,8}[A-Z]{1,3}$)/i.test(m)) return "Xiaomi " + m;
    if (/^RMX/.test(m)) return "Realme " + m;
    if (/^CPH/.test(m)) return "OPPO " + m;
    if (/^(V\d{4}|vivo)/i.test(m)) return "vivo " + m;
    return m;
  }
  function model(hi) {
    if (/iPhone/.test(ua)) {
      var w = Math.min(screen.width, screen.height), h = Math.max(screen.width, screen.height);
      return "≈ " + (IPHONES[w + "x" + h] || "iPhone");
    }
    if (/iPad/.test(ua)) return "iPad";
    if (hi && hi.model) return brandOf(hi.model);
    var m = ua.match(/Android [\d.]+; ([^;)]+?)(?: Build|[;)])/);
    if (m && m[1] && m[1] !== "K" && !/^(Linux|Mobile|U)$/.test(m[1])) return brandOf(m[1].trim());
    return "";
  }

  function post(type, row) {
    row.type = type;
    return fetch(C.url, {
      method: "POST", mode: "no-cors", keepalive: true,
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(row)
    }).catch(function () {});
  }

  // session id + active time (counted only while the tab is visible)
  var sid = "";
  try { sid = sessionStorage.getItem("pf_sid"); if (!sid) { sid = rnd(); sessionStorage.setItem("pf_sid", sid); } } catch (e) { sid = rnd(); }
  var base = 0; try { base = parseFloat(sessionStorage.getItem("pf_t")) || 0; } catch (e) {}
  var start = document.visibilityState === "visible" ? Date.now() : null;
  var lastKey = "";
  function active() { return base + (start ? (Date.now() - start) / 1000 : 0); }
  function save() { try { sessionStorage.setItem("pf_t", String(active())); } catch (e) {} }
  // engagement: deepest scroll (%) and which contact / outbound links were clicked
  var maxScroll = 0, clicks = {};
  function scrollPct() {
    var d = document.documentElement, h = Math.max(d.scrollHeight, document.body ? document.body.scrollHeight : 0) - window.innerHeight;
    var p = h > 0 ? Math.round((window.pageYOffset || d.scrollTop || 0) / h * 100) : 100;
    if (p > maxScroll) maxScroll = Math.min(100, p);
  }
  window.addEventListener("scroll", scrollPct, { passive: true });
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    var h = a.getAttribute("href") || "", k = "";
    if (/^mailto:/i.test(h)) k = "email";
    else if (/^tel:/i.test(h)) k = "telephone";
    else if (/wa\.me|whatsapp/i.test(h)) k = "whatsapp";
    else if (/linkedin\.com/i.test(h)) k = "linkedin";
    else if (/github\.com/i.test(h)) k = "github";
    else if (/\.pdf($|\?)/i.test(h) || a.hasAttribute("download")) k = "pdf/cv";
    else if (/^https?:/i.test(h) && a.hostname !== location.hostname) k = "lien externe";
    if (k) clicks[k] = 1;
  }, true);
  function ping(force) {
    var s = Math.min(7200, Math.round(active())); scrollPct();
    var cl = Object.keys(clicks).join(", "), key = s + "|" + maxScroll + "|" + cl;
    if (s < 1 || (!force && key === lastKey)) return;
    lastKey = key;
    post("ping", { site: C.site, sid: sid, visitor: vid, seconds: s, scroll: maxScroll, clicks: cl });
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") { base = active(); start = null; save(); ping(true); }
    else { start = Date.now(); }
  });
  window.addEventListener("pagehide", function () { base = active(); start = null; save(); ping(true); });
  setInterval(function () { if (start) { save(); ping(false); } }, 15000);

  // the visit row: once per browser session
  try { if (sessionStorage.getItem("pf_sent")) return; sessionStorage.setItem("pf_sent", "1"); } catch (e) {}
  function extras() {
    var u = {}, q = ""; try { var sp = new URLSearchParams(location.search); ["utm_source", "utm_medium", "utm_campaign"].forEach(function (k) { if (sp.get(k)) u[k.slice(4)] = sp.get(k); }); q = Object.keys(u).map(function (k) { return k + "=" + u[k]; }).join("&"); } catch (e) {}
    var c = navigator.connection || {}, nav = (performance.getEntriesByType && performance.getEntriesByType("navigation")[0]) || null, load = 0;
    if (nav && nav.loadEventEnd > 0) load = Math.round(nav.loadEventEnd); else if (nav) load = Math.round(nav.domContentLoadedEventEnd || 0);
    return {
      viewport: (window.innerWidth || 0) + "x" + (window.innerHeight || 0) + " @" + (window.devicePixelRatio || 1),
      scheme: window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "sombre" : "clair",
      conn: (c.effectiveType || "") + (c.saveData ? " (eco)" : ""), utm: q.slice(0, 100), load_ms: load
    };
  }
  function send(hi) {
    var x = extras();
    post("visit", {
      site: C.site, path: (location.pathname || "/").slice(0, 200),
      device: device(), os: os(), browser: browser(), model: model(hi).slice(0, 60),
      screen: (screen.width || 0) + "x" + (screen.height || 0),
      lang: (navigator.language || "").slice(0, 20), tz: tz.slice(0, 60),
      referrer: ref.slice(0, 200), visitor: vid, sid: sid,
      viewport: x.viewport, scheme: x.scheme, conn: x.conn, utm: x.utm, load_ms: x.load_ms
    });
  }
  var uad = navigator.userAgentData, sentOnce = false;
  function once(hi) { if (sentOnce) return; sentOnce = true; send(hi); }
  if (uad && uad.getHighEntropyValues) {
    uad.getHighEntropyValues(["model"]).then(once, function () { once(null); });
    setTimeout(function () { once(null); }, 1200);
  } else once(null);
})();
