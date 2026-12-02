/* AI Learning Corner — kiosk app. Plain JS + GSAP, no build step. */
(() => {
  "use strict";
  const C = window.STANDEE_CONFIG, CATS = window.CATEGORIES, LOCAL = window.OFFLINE_VIDEOS || [];
  // A playlist line in videos.js ({playlist: "PL…"}) becomes one card; its episodes come from playlists.js.
  const PLS = window.PLAYLISTS || {};
  // The standee shows only "Urdu": videos marked Hindi are listed as Urdu, and "in Hindi", "urdu/hindi", "#hindi" are
  // taken out of titles on screen. cc keeps the real language so YouTube still picks the right captions.
  const noHindi = s => String(s ?? "").replace(/\s*(?:\b(?:in|and)\s+|[\/&#]\s*)?hindi\b/gi, "")
    .replace(/\s{2,}/g, " ").replace(/\s+([,)\]])/g, "$1").replace(/[\s|:\-–]+$/, "").trim();
  const VIDS = (window.VIDEOS || []).map(raw => {
    const v = { ...raw, title: noHindi(raw.title), cc: raw.lang, lang: raw.lang === "Hindi" ? "Urdu" : raw.lang };
    if (!v.playlist) return v;
    const eps = (PLS[v.playlist] || []).map(([id, title, secs]) => ({ id, title: noHindi(title), secs }));
    if (!eps.length) { console.warn("Playlist has no saved episodes; run Add Video again for", v.playlist); return null; }
    const secs = eps.reduce((a, e) => a + e.secs, 0);
    return { ...v, id: v.playlist, thumb: eps[0].id, eps, count: eps.length, mins: Math.round(secs / 60), course: true, isPl: true };
  }).filter(Boolean);
  const totalVideos = list => list.reduce((a, v) => a + (v.count || 1), 0);
  const countLabel = list => list.length && list.every(v => v.isPl) ? `${list.length} playlist${list.length > 1 ? "s" : ""}` : `${list.length} video${list.length > 1 ? "s" : ""}`;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = n => String(n).padStart(2, "0");
  const UR = { Urdu: "اردو" };

  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const html = document.documentElement;
  html.dataset.theme = ["amber", "cyan", "lime", "violet", "blue", "orange"].includes(C.theme) ? C.theme : "amber";
  if (C.effects === "lite" || C.effects === "off") html.classList.add("still");   // freezes the idle mosaic
  gsap.set("#endsheet", { yPercent: 110, autoAlpha: 1 });

  // ---------------------------------------------------------------- icons
  const ICONS = {
    spark:   '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="6"/><path d="M24 4v8M24 36v8M4 24h8M36 24h8M9.9 9.9l5.6 5.6M32.5 32.5l5.6 5.6M38.1 9.9l-5.6 5.6M15.5 32.5l-5.6 5.6"/></svg>',
    network: '<svg viewBox="0 0 48 48"><path d="M12 13.5 21 22M12 34.5 21 26M27 22l9-8.5M27 26l9 8.5M9 15.5v17M39 15.5v17"/><circle cx="9" cy="12" r="3.5"/><circle cx="9" cy="36" r="3.5"/><circle cx="24" cy="24" r="3.5"/><circle cx="39" cy="12" r="3.5"/><circle cx="39" cy="36" r="3.5"/></svg>',
    sparkle: '<svg viewBox="0 0 48 48"><path d="M20 5c1.3 9.3 5.7 13.7 15 15-9.3 1.3-13.7 5.7-15 15-1.3-9.3-5.7-13.7-15-15 9.3-1.3 13.7-5.7 15-15Z"/><path d="M37 30c.6 4.2 2.6 6.2 6.5 6.8-3.9.6-5.9 2.6-6.5 6.7-.6-4.1-2.6-6.1-6.5-6.7 3.9-.6 5.9-2.6 6.5-6.8Z"/></svg>',
    prompt:  '<svg viewBox="0 0 48 48"><rect x="5" y="9" width="38" height="30" rx="5"/><path d="m13 19 6 5-6 5M23 29h10"/></svg>',
    globe:   '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18"/><ellipse cx="24" cy="24" rx="8" ry="18"/><path d="M6.5 18h35M6.5 30h35"/></svg>',
    shield:  '<svg viewBox="0 0 48 48"><path d="M24 5 8 11v11c0 10.5 6.8 18.5 16 21 9.2-2.5 16-10.5 16-21V11L24 5Z"/><path d="M15 24s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6Z"/><circle cx="24" cy="24" r="2.5"/></svg>',
    chip:    '<svg viewBox="0 0 48 48"><rect x="12" y="12" width="24" height="24" rx="3"/><rect x="19" y="19" width="10" height="10" rx="1.5"/><path d="M18 5v7M24 5v7M30 5v7M18 36v7M24 36v7M30 36v7M5 18h7M5 24h7M5 30h7M36 18h7M36 24h7M36 30h7"/></svg>',
    playlist:'<svg viewBox="0 0 48 48"><rect x="5" y="13" width="28" height="22" rx="3"/><path d="m16 19.5 8 4.5-8 4.5z"/><path d="M38 13v22M43 16v16M11 8h22"/></svg>',
    layers:  '<svg viewBox="0 0 48 48"><path d="M24 6 4 16l20 10 20-10L24 6Z"/><path d="m4 24 20 10 20-10M4 32l20 10 20-10"/></svg>',
    disk:    '<svg viewBox="0 0 48 48"><rect x="7" y="7" width="34" height="34" rx="4"/><path d="M15 7v11h16V7M14 41V28h20v13"/></svg>',
  };
  const UI = {
    back:     '<svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    arrow:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    fwd:      '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    restart:  '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.6"/><path d="M4 4v4.6h4.6"/></svg>',
    play:     '<svg viewBox="0 0 24 24"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.4-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z"/></svg>',
    playfill: '<svg viewBox="0 0 24 24" style="fill:currentColor;stroke:none"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.4-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z"/></svg>',
    pause:    '<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4.2" height="16" rx="1"/><rect x="13.8" y="4" width="4.2" height="16" rx="1"/></svg>',
    sound:    '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5H4Z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.3a8 8 0 0 1 0 11.4"/></svg>',
    mute:     '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5H4Z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/></svg>',
    minus:    '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
    plus:     '<svg viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg>',
    star:    '<svg viewBox="0 0 24 24"><path d="M12 0c.8 6.8 5.2 11.2 12 12-6.8.8-11.2 5.2-12 12-.8-6.8-5.2-11.2-12-12C6.8 11.2 11.2 6.8 12 0Z"/></svg>',
    // logo: an open book with a spark above it — learning + AI
    mark:     '<svg viewBox="0 0 24 24"><path d="M11.3 8.2C8.6 6.6 5.8 6.2 3 7v11.6c2.8-.8 5.6-.4 8.3 1.2ZM12.7 8.2c2.7-1.6 5.5-2 8.3-1.2v11.6c-2.8-.8-5.6-.4-8.3 1.2ZM12 .8c.35 1.9 1.1 2.65 3 3-1.9.35-2.65 1.1-3 3-.35-1.9-1.1-2.65-3-3 1.9-.35 2.65-1.1 3-3Z"/></svg>',
    chev:     '<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>',
    cc:       '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10.5 10.2a2.3 2.3 0 1 0 0 3.6M17 10.2a2.3 2.3 0 1 0 0 3.6"/></svg>',
    qr:       '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18v2M18 14h2"/></svg>',
    free:     '<svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 0-7.8Z"/></svg>',
  };
  $$("[data-ui]").forEach(el => el.innerHTML = UI[el.dataset.ui]);
  $$("[data-mark]").forEach(el => el.innerHTML = UI.mark);
  $$("[data-lib]").forEach(el => el.textContent = C.libraryName);
  $$("[data-title]").forEach(el => el.textContent = C.title);
  document.title = C.title;

  // Labels that "decode" (scramble) in: set their text through this so the effect always lands on the current value.
  const setTxt = (el, t) => { if (el) el.textContent = t; };

  // ---------------------------------------------------------------- formatting
  const fmtDur = m => m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? " " + pad(m % 60) : ""}` : `${m} min`;
  const fmtViews = v => v >= 1e6 ? (v / 1e6).toFixed(1).replace(/\.0$/, "") + "M views" : v >= 1e3 ? Math.round(v / 1e3) + "K views" : v + " views";
  const fmtTime = s => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = pad(s % 60);
    return h ? `${h}:${pad(m)}:${x}` : `${m}:${x}`; };
  const LEVELS = { Beginner: 1, Student: 2, Advanced: 3 };
  const levelHtml = l => l ? `<span class="lvl"><i>${[1, 2, 3].map(n => `<b class="${n <= (LEVELS[l] || 0) ? "on" : ""}"></b>`).join("")}</i>${esc(l)}</span>` : "";
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const fmtDate = d => { if (!d) return ""; const [y, m] = d.split("-"); return `${MONTHS[+m - 1]} ${y}`; };
  const isNew = v => v.date && (Date.now() - new Date(v.date + "T00:00:00").getTime()) < (C.newMonths || 12) * 30.44 * 864e5;
  const langTag = v => UR[v.lang] ? `<span class="tag ur">${UR[v.lang]}</span>` : "";
  const newTag = v => isNew(v) ? `<span class="tag new">New</span>` : "";
  const courseTag = v => v.isPl ? `<span class="tag course">Playlist · ${v.count} videos</span>` : v.course ? `<span class="tag course">Full course</span>` : "";
  const shortCourse = v => v.isPl ? `<span class="tag course">${v.count} videos</span>` : v.course ? `<span class="tag course">Course</span>` : "";
  // YouTube answers a missing maxres/sd thumbnail with a tiny grey placeholder, so check the real width and step down.
  window.__thumb = img => { const order = ["maxresdefault", "sddefault", "hqdefault"], cur = order.findIndex(k => img.src.includes(k));
    if (img.naturalWidth < 200 && cur >= 0 && cur < order.length - 1) img.src = img.src.replace(order[cur], order[cur + 1]); };
  const thumbImg = (v, size = "hq", px = "") => v.local ? `<span class="thumb-local">${UI.playfill}</span>`
    : `<img alt="" loading="lazy" decoding="async" ${px ? `data-parallax="${px}"` : ""} src="https://i.ytimg.com/vi/${esc(v.thumb || v.id)}/${size === "maxres" ? "maxresdefault" : size + "default"}.jpg" onload="__thumb(this)" onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${esc(v.thumb || v.id)}/hqdefault.jpg'">`;

  // ---------------------------------------------------------------- state
  const screens = { idle: $("#idle"), home: $("#home"), chapter: $("#chapter"), player: $("#player") };
  let screen = null, busy = false, lang = "All";
  let chapter = null, items = [], current = null, ep = 0;
  let online = navigator.onLine, ytReady = false, yt = null, ytBooting = false;
  let playing = false, userPaused = false, muted = false, vol = 100, lastTouch = Date.now(), videoStart = 0, endTl = null;

  const isOnline = () => online && ytReady;
  const matchLang = v => lang === "All" || v.lang === lang;
  const visible = () => isOnline() ? VIDS.filter(matchLang) : [];
  const LOCAL_CAT = { id: "__local", icon: "disk", name: "Saved on this standee", ur: "اس اسٹینڈی پر محفوظ ویڈیوز", desc: "These videos play even without an internet connection." };
  const catOf = id => id === "__local" ? LOCAL_CAT : CATS.find(c => c.id === id);
  const chapterItems = id => id === "__local" ? LOCAL.map((v, i) => ({ ...v, id: "__l" + i, local: true })) : visible().filter(v => v.cat === id);

  // ---------------------------------------------------------------- video quality cap
  // YouTube chooses the stream quality from the player's size on screen. On a 55" display a full-width player asks
  // for 1440p/4K and buffers on normal Wi-Fi. So each player is rendered at the size of the quality we want
  // (e.g. 1280×720 pixels) and then scaled up to fill its box. Change videoQuality in config.js.
  function fitIframe(iframe, box, quality, cover, extra = 1) {
    if (!iframe || !box) return;
    const dpr = devicePixelRatio || 1, iw = Math.round(quality * 16 / 9 / dpr), ih = Math.round(quality / dpr);
    const bw = box.clientWidth, bh = box.clientHeight;
    if (!bw || !bh) return;
    const s = (cover ? Math.max(bw / iw, bh / ih) : Math.min(bw / iw, bh / ih)) * extra;
    Object.assign(iframe.style, { position: "absolute", left: "50%", top: "50%", right: "auto", bottom: "auto",
      width: iw + "px", height: ih + "px", transformOrigin: "50% 50%", transform: `translate(-50%, -50%) scale(${s.toFixed(4)})` });
  }
  function fitVideos() {
    try { if (yt && yt.getIframe) fitIframe(yt.getIframe(), $("#stage"), C.videoQuality || 720, false); } catch {}
  }
  addEventListener("resize", fitVideos);

  // ---------------------------------------------------------------- toast & ripple
  function toast(msg, ms = 4200) {
    $("#toastText").textContent = msg;
    gsap.killTweensOf("#toast");
    gsap.timeline().fromTo("#toast", { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: .5, ease: "power3.out" })
      .to("#toast", { autoAlpha: 0, y: 20, duration: .4, ease: "power2.in" }, `+=${ms / 1000}`);
  }
  ["pointerdown", "keydown", "wheel", "touchmove"].forEach(ev => document.addEventListener(ev, () => lastTouch = Date.now(), { passive: true, capture: true }));
  document.addEventListener("contextmenu", e => e.preventDefault());
  // A drag (e.g. swiping a shelf, or on the idle screen) is not a tap.
  let down = null, dragged = false;
  document.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY }; dragged = false; }, { passive: true });
  document.addEventListener("pointermove", e => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 28) dragged = true;
    if (dragged && screen === "idle") lastTouch = Date.now();
  }, { passive: true });
  const lift = () => { down = null; };
  document.addEventListener("pointerup", lift, { passive: true });
  document.addEventListener("pointercancel", lift, { passive: true });

  // ---------------------------------------------------------------- transitions
  function setScreen(id) {
    Object.entries(screens).forEach(([k, el]) => el.classList.toggle("on", k === id));
    screen = id;
  }
  // Every screen change is the same calm move: the old screen fades out, the new one fades in.
  async function go(id, prepare, { curtain = true } = {}) {
    if (busy) return;
    busy = true;
    const from = screen, fromEl = screens[from];
    const animate = curtain && !REDUCE && from;
    if (animate) await gsap.to(fromEl, { autoAlpha: 0, duration: .2, ease: "power1.in" });
    leave(from, id);
    prepare && prepare();
    setScreen(id);
    enter(id);
    if (animate) {
      gsap.set(fromEl, { clearProps: "opacity,visibility" });
      gsap.fromTo(screens[id], { autoAlpha: 0 }, { autoAlpha: 1, duration: .3, ease: "power1.out", clearProps: "opacity,visibility" });
    }
    reveal(screens[id], .05);
    busy = false;
  }
  const goChapter = id => go("chapter", () => renderChapter(id));

  function leave(from, to) {
    if (from === "idle" && to !== "idle") stopIdle();
    if (from === "player" && to !== "player") stopPlayback();
  }
  function enter(id) {
    if (id === "idle") startIdle();
  }

  // One gentle fade-up of the text blocks and the rows on screen.
  function reveal(root, delay = 0) {
    if (REDUCE) return;
    const els = [...$$("[data-fade]", root), ...$$("[data-row]", root).filter(r => r.getBoundingClientRect().top < innerHeight)].slice(0, 12);
    if (els.length) gsap.from(els, { autoAlpha: 0, y: 14, duration: .45, ease: "power2.out", stagger: .04, delay, clearProps: "transform,opacity,visibility" });
  }

  // ---------------------------------------------------------------- IDLE
  const head = $("#idleHead");
  const words = C.cycleWords && C.cycleWords.length ? C.cycleWords : ["think."];
  let wordIdx = 0, cycleTimer = null, clockTimer = null;
  const hl = C.headline && C.headline.length ? C.headline : ["Learn how", "machines"];
  head.innerHTML = hl.map(l => `<span>${esc(l)}</span>`).join("") + `<span class="cyc" id="cycle">${esc(words[0])}</span>`;
  $("#idleUr").textContent = C.headlineUr || "";

  // Thumbnail mosaic: 4 rows of real thumbnails, each row doubled so a -50% CSS drift loops seamlessly.
  // Built once; the 3 AM reload refreshes it. Small 320 px thumbnails, so it is light on Wi-Fi and memory.
  (function buildMosaic() {
    const ids = [...new Set(VIDS.filter(v => !v.course).map(v => v.thumb || v.id))];
    let s = Math.floor(Date.now() / 864e5); const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    const per = 7, rows = [0, 1, 2, 3].map(r => ids.slice(r * per, r * per + per)).filter(r => r.length);
    $("#mosaic").innerHTML = rows.map(r => {
      const imgs = r.map(id => `<img alt="" decoding="async" src="https://i.ytimg.com/vi/${esc(id)}/mqdefault.jpg">`).join("");
      return `<div class="m-row">${imgs}${imgs}</div>`;
    }).join("");
  })();

  function tickClock() { $("#clock").textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); }

  function startIdle() {
    dropYt();                                             // back on the start screen: free the main player first
    tickClock(); clearInterval(clockTimer); clockTimer = setInterval(tickClock, 10000);
    clearInterval(cycleTimer);
    if (!REDUCE) cycleTimer = setInterval(cycleWord, 3200);
    showIdleStill();
  }
  function stopIdle() {
    clearInterval(cycleTimer); clearInterval(clockTimer);
  }
  // Only one YouTube player exists at a time: each one is a whole embedded page (150-300 MB), too much for a 4 GB standee.
  // A destroyed player takes its <div> with it, so a fresh empty one is put back for the next new YT.Player().
  function freshDiv(id, box, before) {
    const old = document.getElementById(id); if (old) old.remove();
    const d = document.createElement("div"); d.id = id; box.insertBefore(d, before || null); return d;
  }
  function dropYt() {
    if (!yt) return;
    try { yt.destroy(); } catch {}
    yt = null; ytBooting = false; freshDiv("ytPlayer", $("#stage"), $("#localPlayer"));
  }
  // Every few seconds the last word of the headline cross-fades into the next one.
  function cycleWord() {
    wordIdx = (wordIdx + 1) % words.length;
    const el = $("#cycle");
    gsap.timeline().to(el, { autoAlpha: 0, y: -10, duration: .35, ease: "power2.in" })
      .call(() => { el.textContent = words[wordIdx]; })
      .fromTo(el, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: .5, ease: "power3.out" });
  }

  // Video of the day: every short video in a fixed shuffled order, one per day, so nothing repeats until all have shown.
  function videoOfDay(list) {
    const pool = list.filter(v => !v.isPl && !v.course && !v.local && v.mins <= (C.dailyMaxMinutes || 25));
    if (!pool.length) return list[0];
    let s = 20261124; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const order = pool.slice();
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const now = new Date(), day = Math.floor((now.getTime() - now.getTimezoneOffset() * 6e4) / 864e5);
    return order[day % order.length];
  }

  // Start screen: the mosaic (online only), the size of the library and the title of the video of the day.
  function showIdleStill() {
    const on = navigator.onLine, v = on ? videoOfDay(VIDS) : null;
    $("#mosaic").classList.toggle("off", !on);
    $("#idleStats").textContent = on ? `${totalVideos(VIDS).toLocaleString("en")} videos in English and Urdu · ${CATS.length} chapters` : "";
    $("#nowPlaying").innerHTML = v ? `${thumbImg(v, "mq")}<span><span class="kicker">Video of the day</span><b>${esc(v.title)}</b></span>` : "";
  }

  // ---------------------------------------------------------------- HOME
  function moveSegPill(animate = true) {
    const btn = $(`#seg [data-lang="${lang}"]`);
    $$("#seg button").forEach(b => { b.classList.toggle("on", b === btn); b.setAttribute("aria-selected", b === btn); });
    gsap.to(".seg-pill", { x: btn.offsetLeft, width: btn.offsetWidth, duration: animate ? .4 : 0, ease: "power3.out" });
  }

  const SHELF_MAX = 8;
  const cardHtml = (v, catId) => `
    <button class="card" data-vid="${esc(v.id)}" data-cat-of="${esc(catId)}">
      <span class="thumb">${thumbImg(v, "mq")}<span class="tl">${newTag(v)}${langTag(v)}${shortCourse(v)}</span><span class="dur">${fmtDur(v.mins)}</span></span>
      <span class="vt">${esc(v.title)}</span>
      <span class="meta"><bdi>${esc(v.channel)}</bdi></span>
    </button>`;

  function renderHome() {
    const on = isOnline();
    $("#seg").style.visibility = on ? "" : "hidden";
    $("#offline").style.display = on ? "none" : "block";
    const vids = visible();
    setTxt($("#homeCount"), on ? `${totalVideos(vids).toLocaleString("en")} videos · ${{ All: "English and Urdu", English: "English", Urdu: "Urdu" }[lang]}` : `${LOCAL.length} saved videos`);

    const f = videoOfDay(vids);
    $("#feature").innerHTML = f ? `
      <button class="feature" data-fade data-vid="${esc(f.id)}" data-cat-of="${esc(f.cat)}">
        ${thumbImg(f, "maxres")}
        <span class="badge">Video of the day <span class="ur">آج کی ویڈیو</span></span>
        <span class="f-foot"><span class="h-m">${esc(f.title)}</span>
          <span class="f-row"><span class="watch"><span class="watch-i">${UI.playfill}</span>Watch now</span>
          <span class="meta"><bdi>${esc(f.channel)}</bdi> · ${fmtDur(f.mins)}</span></span></span>
      </button>` : "";

    let chaps = CATS.map(c => { const l = vids.filter(v => v.cat === c.id); return { ...c, list: l, label: countLabel(l) }; });
    if (LOCAL.length || !on) chaps.push({ ...LOCAL_CAT, list: chapterItems("__local"), label: `${LOCAL.length} saved` });
    chaps = chaps.filter(c => c.list.length);
    $("#shelves").innerHTML = chaps.length ? chaps.map(c => `
      <section class="shelf" data-row>
        <button class="shelf-h" data-cat="${esc(c.id)}">
          <span class="ico">${ICONS[c.icon] || ICONS.spark}</span>
          <span class="shelf-t"><b>${esc(c.name)}</b><span class="ur">${esc(c.ur || "")}</span></span>
          <span class="shelf-n">${c.label}<span class="ui">${UI.chev}</span></span>
        </button>
        <div class="rail">${c.list.slice(0, SHELF_MAX).map(v => cardHtml(v, c.id)).join("")}${c.list.length > SHELF_MAX ? `
          <button class="card more" data-cat="${esc(c.id)}"><span class="thumb"><b><span class="ui">${UI.fwd}</span>See all ${c.list.length}</b></span></button>` : ""}</div>
      </section>`).join("")
      : `<div class="empty">No internet connection, and no videos are saved on this standee yet.<br>Please ask the library staff for help.</div>`;
    requestAnimationFrame(() => moveSegPill(false));
  }

  function setLang(l) {
    if (l === lang) return;
    lang = l; moveSegPill();
    renderHome();
    if (!REDUCE) gsap.fromTo("#shelves, #feature", { autoAlpha: 0 }, { autoAlpha: 1, duration: .3, ease: "power1.out", clearProps: "opacity,visibility" });
  }

  // ---------------------------------------------------------------- CHAPTER
  function renderChapter(id) {
    chapter = id; items = chapterItems(id);
    const c = catOf(id), n = CATS.findIndex(x => x.id === id);
    setTxt($("#chCount"), id === "__local" ? "" : `Chapter ${n + 1} of ${CATS.length}`);
    $("#chIcon").innerHTML = ICONS[c.icon] || ICONS.spark;
    $("#chTitle").textContent = c.name;
    $("#chUr").textContent = c.ur || "";
    $("#chDesc").textContent = c.desc || "";
    const mins = items.reduce((a, v) => a + (v.mins || 0), 0);
    const desi = items.filter(v => UR[v.lang]).length;
    const newest = items.map(v => v.date || "").sort().pop();
    const pls = items.filter(v => v.isPl).length;
    $("#chStats").textContent = [pls ? `${pls} playlists · ${totalVideos(items).toLocaleString("en")} videos` : countLabel(items),
      mins >= 600 ? Math.round(mins / 60) + " hours" : fmtDur(mins), desi ? `${desi} in Urdu` : "", newest ? `latest ${fmtDate(newest)}` : ""]
      .filter(Boolean).join("  ·  ");
    $("#chList").innerHTML = items.length ? items.map((v, i) => i === 0 ? featHtml(v) : rowHtml(v, i)).join("")
      : `<div class="empty">No videos in this chapter for the selected language.</div>`;
    $("#chScroll").scrollTop = 0;
  }
  const metaLine = v => `<bdi>${esc(v.channel)}</bdi>${v.views ? " · " + fmtViews(v.views) : ""}`;
  const dateLine = v => v.date ? `<span class="vdate">${v.isPl ? "Updated " : ""}${fmtDate(v.date)}</span>` : "";
  const featHtml = v => `
    <button class="vfeat" data-row data-vid="${esc(v.id)}">
      <span class="thumb">${thumbImg(v, "maxres")}<span class="dur">${fmtDur(v.mins)}</span></span>
      <span class="vbody"><span class="vt">${esc(v.title)}</span>
        <span class="meta">${metaLine(v)}</span>
        <span class="tags">${dateLine(v)}${newTag(v)}${langTag(v)}${courseTag(v)}</span></span>
    </button>`;
  const rowHtml = v => `
    <button class="vrow" data-row data-vid="${esc(v.id)}">
      <span class="thumb">${thumbImg(v, "mq")}<span class="dur">${fmtDur(v.mins)}</span></span>
      <span class="vbody"><span class="vt">${esc(v.title)}</span>
        <span class="meta">${metaLine(v)}</span>
        <span class="tags">${dateLine(v)}${newTag(v)}${langTag(v)}${courseTag(v)}</span></span>
    </button>`;

  // ---------------------------------------------------------------- PLAYER
  const playId = v => v.isPl ? v.eps[ep].id : v.id;
  const playSecs = v => v.isPl ? v.eps[ep].secs : v.mins * 60;
  function preparePlayer(v, epIndex = 0) {
    current = v; ep = v.isPl ? Math.max(0, Math.min(epIndex, v.count - 1)) : 0;
    const c = catOf(chapter) || {}, i = items.findIndex(x => x.id === v.id);
    setTxt($("#pCrumb"), c.name || "");
    setTxt($("#pPos"), v.isPl ? `${ep + 1} of ${v.count}` : i >= 0 ? `${i + 1} of ${items.length}` : "");
    $("#pTitle").textContent = v.isPl ? v.eps[ep].title : v.title;
    $("#pMeta").innerHTML = (v.isPl
      ? [`<bdi>${esc(v.channel)}</bdi>`, fmtDur(Math.max(1, Math.round(v.eps[ep].secs / 60))), `Playlist updated ${fmtDate(v.date)}`, UR[v.lang] ? `<span class="ur">${UR[v.lang]}</span>` : ""]
      : [`<bdi>${esc(v.channel)}</bdi>`, v.views ? fmtViews(v.views) : "", fmtDur(v.mins), v.date ? "Uploaded " + fmtDate(v.date) : "", UR[v.lang] ? `<span class="ur">${UR[v.lang]}</span>` : ""])
      .filter(Boolean).join('<span class="sep"></span>');
    $("#epbar").style.display = v.isPl ? "" : "none";
    if (v.isPl) {
      $("#epName").textContent = v.title;
      setTxt($("#epPos"), `Video ${ep + 1} of ${v.count}`);
      $("#epPrev").disabled = ep === 0; $("#epNext").disabled = ep === v.count - 1;
    }
    const url = v.local ? null : v.isPl ? `https://www.youtube.com/watch?v=${v.eps[ep].id}&list=${v.playlist}` : `https://www.youtube.com/watch?v=${v.id}`;
    $("#takehome").style.display = url ? "" : "none";
    if (url) {
      $("#qr").innerHTML = "";
      new QRCode($("#qr"), { text: url, width: 256, height: 256, colorDark: "#0A0B0E", colorLight: "#FFFFFF", correctLevel: QRCode.CorrectLevel.M });
      $("#thKicker").textContent = v.isPl ? "Continue the playlist" : v.course ? "Continue at home" : "Take it home";
      $("#thH").innerHTML = v.isPl ? "Take the whole series with you." : v.course ? "Finish this course on your phone." : "Scan to keep watching.";
      $("#thP").textContent = v.isPl
        ? `This playlist has ${v.count} videos (${fmtDur(v.mins)}). Scan to carry on from video ${ep + 1} on your phone, with the full playlist.`
        : v.course
        ? `This course runs ${fmtDur(v.mins)}. Watch a few minutes here, then point your phone camera at the code to pick it up later.`
        : "Point your phone camera at the code to watch again, save it, or share it with a friend.";
    }
    if (v.isPl) {
      $("#upLabel").textContent = "All videos in this playlist";
      $("#upCount").textContent = `${v.count} videos`;
      $(".sec-h").style.display = "";
      $("#upnext").innerHTML = v.eps.map((e, k) => `
        <button class="eprow${k === ep ? " on" : ""}" data-ep="${k}">
          <span class="ep-n">${k === ep ? UI.playfill : pad(k + 1)}</span>
          <span class="ep-t">${esc(e.title)}</span>
          <span class="ep-d">${fmtTime(e.secs)}</span>
        </button>`).join("");
    } else {
      const rest = i >= 0 ? [...items.slice(i + 1), ...items.slice(0, i)].slice(0, 4) : [];
      $("#upLabel").textContent = "Up next";
      $("#upCount").textContent = rest.length ? `${rest.length} more` : "";
      $(".sec-h").style.display = rest.length ? "" : "none";
      $("#upnext").innerHTML = rest.map(x => rowHtml(x, items.indexOf(x))).join("");
    }
    $("#plScroll").scrollTop = 0;
    setProgress(0, playSecs(v));
  }

  function startPlayback(v) {
    hideEnd(true);
    videoStart = Date.now(); playing = false; userPaused = false; setPlayUi(true);
    const el = $("#localPlayer");
    if (v.local) {
      try { yt && yt.stopVideo(); } catch {}
      $("#ytPlayer").style.visibility = "hidden";
      el.style.display = "block"; el.src = v.file; applyVol(); el.play().catch(() => {});
      return;
    }
    el.pause(); el.style.display = "none";
    $("#ytPlayer").style.visibility = "";
    if (yt && yt.loadVideoById) { yt.loadVideoById(playId(v)); applyVol(); return; }
    if (ytBooting) return;
    ytBooting = true;
    yt = new YT.Player("ytPlayer", {
      host: "https://www.youtube-nocookie.com", videoId: playId(v),
      playerVars: { autoplay: 1, controls: 0, rel: 0, playsinline: 1, fs: 0, iv_load_policy: 3, disablekb: 1,
                    cc_load_policy: C.captions ? 1 : 0, cc_lang_pref: { Hindi: "hi", Urdu: "ur" }[v.cc || v.lang] || "en", hl: "en", origin: location.origin },
      events: {
        onReady: e => { applyVol(); fitVideos(); if (screen === "player") e.target.loadVideoById(playId(current)); },
        onStateChange: onYtState, onError: onYtError,
      },
    });
  }
  function stopPlayback() {
    playing = false; hideEnd(true);
    try { yt && yt.stopVideo && yt.stopVideo(); } catch {}
    const el = $("#localPlayer"); el.pause(); el.removeAttribute("src"); el.load();
  }

  function onYtState(e) {
    if (screen !== "player") { try { e.target.stopVideo(); } catch {} return; }
    const S = YT.PlayerState;
    if (e.data === S.PLAYING) { playing = true; setPlayUi(true); }
    else if (e.data === S.PAUSED) { playing = false; setPlayUi(false); }
    else if (e.data === S.ENDED) onEnded();
  }
  function onYtError(e) {
    const why = { 2: "the video link is wrong", 5: "of a playback problem", 100: "it was removed", 101: "its owner does not allow it", 150: "its owner does not allow it", 153: "of a setup problem" }[e.data] || "of an error";
    console.warn("YouTube error", e.data, current && playId(current));
    if (current && current.isPl && ep < current.count - 1) {
      toast(`Video ${ep + 1} can't play here because ${why}. Skipping to the next one.`);
      setTimeout(() => playEp(ep + 1), 1500); return;
    }
    toast(`This video can't play here because ${why}. Please choose another one.`);
    setTimeout(() => goChapter(chapter), 1800);
  }
  const el = $("#localPlayer");
  el.addEventListener("play", () => { playing = true; setPlayUi(true); });
  el.addEventListener("pause", () => { playing = false; setPlayUi(false); });
  el.addEventListener("ended", onEnded);
  el.addEventListener("error", () => { if (!current || !current.local) return; toast("This saved video can't be played. Please tell the library staff."); setTimeout(() => goChapter("__local"), 1800); });

  function setPlayUi(isPlaying) {
    $("#playIcon").innerHTML = isPlaying ? UI.pause : UI.play;
    $("#playLabel").textContent = isPlaying ? "Pause" : "Play";
  }
  function setMuteUi() { $("#muteIcon").innerHTML = muted ? UI.mute : UI.sound; $("#muteLabel").textContent = muted ? "Muted" : "Sound"; }
  setPlayUi(true); setMuteUi();

  function togglePlay() {
    if (!current) return;
    const wasPlaying = playing;
    userPaused = wasPlaying;                  // the visitor chose to pause (or to play again)
    if (current.local) el.paused ? el.play() : el.pause();
    else if (yt && yt.getPlayerState) wasPlaying ? yt.pauseVideo() : yt.playVideo();
    const ic = $("#tapicon"); ic.innerHTML = wasPlaying ? UI.pause : UI.playfill;
    gsap.fromTo(ic, { autoAlpha: 1, scale: .7 }, { autoAlpha: 0, scale: 1.4, duration: .7, ease: "power3.out" });
  }
  $("#shield").addEventListener("click", togglePlay);
  $("#cPlay").addEventListener("click", togglePlay);
  $("#cRestart").addEventListener("click", () => {
    hideEnd(); videoStart = Date.now();
    if (current.local) { el.currentTime = 0; el.play(); } else if (yt) { yt.seekTo(0, true); yt.playVideo(); }
  });
  $("#cMute").addEventListener("click", () => {
    muted = !muted; if (!muted && !vol) vol = 50;   // unmuting at 0% would still be silent
    applyVol();
  });

  // volume: − / + buttons in 10% steps, or tap / drag the bar. Shared by the YouTube player and saved videos.
  function applyVol() {
    el.volume = vol / 100; el.muted = muted;
    if (yt && yt.setVolume) { yt.setVolume(vol); muted ? yt.mute() : yt.unMute(); }
    $("#volFill").style.transform = `scaleX(${muted ? 0 : vol / 100})`;
    $("#volN").textContent = muted ? "Off" : vol + "%";
    $("#volHit").setAttribute("aria-valuenow", muted ? 0 : vol);
    setMuteUi();
  }
  function setVol(n) { vol = Math.round(Math.min(100, Math.max(0, n))); muted = vol === 0; applyVol(); }
  $("#vDown").addEventListener("click", () => setVol((muted ? 0 : vol) - 10));
  $("#vUp").addEventListener("click", () => setVol((muted ? 0 : vol) + 10));
  const volAt = e => { const r = $("#volHit").getBoundingClientRect(); setVol((e.clientX - r.left) / r.width * 100); };
  $("#volHit").addEventListener("pointerdown", e => { $("#volHit").setPointerCapture(e.pointerId); volAt(e); });
  $("#volHit").addEventListener("pointermove", e => { if (e.buttons) volAt(e); });
  applyVol();

  // progress bar
  function times() {
    if (!current) return [0, 0];
    if (current.local) return [el.currentTime || 0, el.duration || current.mins * 60];
    try { return [yt.getCurrentTime() || 0, yt.getDuration() || playSecs(current)]; } catch { return [0, playSecs(current)]; }
  }
  function setProgress(cur, dur) {
    const p = dur ? Math.min(1, cur / dur) : 0;
    $("#prFill").style.transform = `scaleX(${p})`;
    $("#prKnob").style.left = (p * 100) + "%";
    $("#tCur").textContent = fmtTime(cur); $("#tDur").textContent = fmtTime(dur);
  }
  setInterval(() => { if (screen === "player" && current) setProgress(...times()); }, 250);
  $("#prHit").addEventListener("click", e => {
    const r = $("#prHit").getBoundingClientRect(), p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const [, dur] = times();
    if (current.local) el.currentTime = p * dur; else if (yt) yt.seekTo(p * dur, true);
    setProgress(p * dur, dur);
  });

  // end of video: if nobody touched the screen during the video, go back to idle; otherwise count down to the next video
  function onEnded() {
    playing = false; setPlayUi(false); $("#stage").classList.add("ended");
    if (lastTouch < videoStart + 1500) { go("idle"); return; }
    const pl = current.isPl, i = items.findIndex(x => x.id === current.id);
    const next = pl ? (ep < current.count - 1 ? current.eps[ep + 1] : null) : items[i + 1];
    $("#esKicker").textContent = next ? (pl ? `Next · video ${ep + 2} of ${current.count}` : "Up next") : pl ? "End of playlist" : "End of chapter";
    $("#esTitle").textContent = next ? next.title : pl ? "You've watched every video in this playlist." : "You've watched every video in this chapter.";
    $("#esNext").style.display = next ? "" : "none";
    const secs = C.nextVideoCountdown || 12, ring = $("#cdRing"), L = 2 * Math.PI * 46, cd = { t: secs };
    gsap.set(ring, { strokeDasharray: L, strokeDashoffset: 0 });
    endTl = gsap.timeline()
      .to("#endsheet", { yPercent: 0, duration: .5, ease: "power3.out" })
      .to(ring, { strokeDashoffset: L, duration: secs, ease: "none" }, 0)
      .to(cd, { t: 0, duration: secs, ease: "none", onUpdate: () => $("#cdNum").textContent = Math.ceil(cd.t) }, 0)
      .call(() => next ? (pl ? playEp(ep + 1) : playNext(next)) : goChapter(chapter));
  }
  function hideEnd(instant) {
    $("#stage").classList.remove("ended");
    if (endTl) { endTl.kill(); endTl = null; }
    gsap.to("#endsheet", { yPercent: 110, duration: instant ? 0 : .4, ease: "power2.inOut" });
  }
  function playEp(k) { if (current && current.isPl && k >= 0 && k < current.count) playNext(current, k); }
  function playNext(v, epIndex = 0) {
    hideEnd();
    const parts = ["#stage", "#epbar", "#plScroll"];
    gsap.timeline()
      .to(parts, { autoAlpha: 0, duration: .2, ease: "power2.in" })
      .call(() => { preparePlayer(v, epIndex); startPlayback(v); })
      .fromTo(parts, { autoAlpha: 0 }, { autoAlpha: 1, duration: .35, ease: "power3.out" })
      .add(() => reveal(screens.player), "<");
  }

  async function openVideo(v) {
    if (busy || !v) return;
    if (screen === "player") { playNext(v); return; }
    await go("player", () => preparePlayer(v));
    startPlayback(v);
  }

  // ---------------------------------------------------------------- close the app (staff)
  // Power button → confirm → hold "Hold to close" for 1.5 s. On the standee the local server closes the kiosk
  // browser and stops itself. On a website (Netlify / Android kiosk browser) it leaves full screen and closes
  // the tab if the browser allows it.
  const quitEl = $("#quit"), holdBtn = $("#quitYes"), holdFill = $("#quitYes i");
  let holdTw = null, quitTimer = null;
  function openQuit() {
    quitEl.classList.add("on"); gsap.set(holdFill, { scaleX: 0 });
    gsap.fromTo(".quit-card", { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .4, ease: "power3.out" });
    clearTimeout(quitTimer); quitTimer = setTimeout(closeQuit, 20000);          // nobody answered: put it away
  }
  function closeQuit() { clearTimeout(quitTimer); if (holdTw) holdTw.kill(); quitEl.classList.remove("on"); }
  async function quitApp() {
    window.SFX && SFX.play("off");
    const local = ["localhost", "127.0.0.1"].includes(location.hostname);
    if (local) { try { await fetch("__quit", { cache: "no-store" }); } catch {} }
    try { if (document.fullscreenElement) await document.exitFullscreen(); } catch {}
    window.close();
    setTimeout(() => { closeQuit(); toast(local ? "The standee could not close by itself. Press Alt+F4." : "Full screen is off. You can now close this browser tab.", 8000); }, 1500);
  }
  holdBtn.addEventListener("pointerdown", () => {
    if (holdTw) holdTw.kill();
    holdTw = gsap.fromTo(holdFill, { scaleX: 0 }, { scaleX: 1, duration: 1.5, ease: "none", onComplete: quitApp });
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach(ev => holdBtn.addEventListener(ev, () => {
    if (holdTw && holdTw.progress() < 1) { holdTw.kill(); gsap.to(holdFill, { scaleX: 0, duration: .3, ease: "power2.out" }); }
  }));

  // ---------------------------------------------------------------- input routing
  // Touch sounds: start screen = "begin", opening a chapter or video = "open", going back = "back", anything else = "tap".
  document.addEventListener("click", e => {
    if (busy || !window.SFX) return;
    if (e.target.closest("#powerBtn, #quit")) { if (e.target.closest("#powerBtn, #quitNo")) SFX.play("tap"); return; }
    if (screen === "idle") { if (!dragged) SFX.play("begin"); return; }
    const t = e.target.closest("button, #prHit");
    if (!t || t.disabled) return;
    SFX.play(t.dataset.vid || t.dataset.cat ? "open" : ["idle", "home", "chapter"].includes(t.dataset.act) ? "back" : "tap");
  }, true);
  document.addEventListener("click", e => {
    if (e.target.closest("#powerBtn")) { openQuit(); return; }
    if (e.target.closest("#quit")) { if (e.target.closest("#quitNo") || e.target === quitEl) closeQuit(); return; }
    const t = e.target.closest("[data-cat],[data-vid],[data-lang],[data-act],[data-ep]");
    if (screen === "idle" && !busy) { if (dragged) return; go("home", renderHome); return; }
    if (!t || busy || dragged) return;   // a swipe along a shelf is not a tap on a video
    if (t.dataset.ep !== undefined) playEp(+t.dataset.ep);
    else if (t.dataset.lang) setLang(t.dataset.lang);
    else if (t.dataset.cat) goChapter(t.dataset.cat);
    else if (t.dataset.vid) {
      if (t.dataset.catOf) { chapter = t.dataset.catOf; items = chapterItems(chapter); }
      openVideo(items.find(v => v.id === t.dataset.vid));
    } else if (t.dataset.act === "home") go("home", renderHome);
    else if (t.dataset.act === "idle") { lang = "All"; chapter = null; go("idle"); }
    else if (t.dataset.act === "chapter") chapter ? goChapter(chapter) : go("home", renderHome);
    else if (t.dataset.act === "next") { if (current.isPl) playEp(ep + 1); else { const i = items.findIndex(x => x.id === current.id); items[i + 1] && playNext(items[i + 1]); } }
    else if (t.dataset.act === "ep-prev") playEp(ep - 1);
    else if (t.dataset.act === "ep-next") playEp(ep + 1);
  });

  // Idle timer: never interrupts a video that is playing.
  setInterval(() => {
    if (screen === "idle" || busy || playing) return;
    if (endTl && endTl.isActive()) return;
    // A video was just started (auto-next after the countdown, or a tap): it is still loading, so `playing` is
    // false for a moment. Without this, an old lastTouch (the visitor watched a whole video) sent the standee
    // back to the start screen instead of playing the next video.
    // (YouTube's own state can't tell this apart: it briefly reports "paused" while switching videos.)
    if (screen === "player" && Date.now() - videoStart < 30000 && !userPaused) return;
    if (Date.now() - lastTouch > C.idleSeconds * 1000) { lang = "All"; chapter = null; go("idle"); }
  }, 1000);

  // ---------------------------------------------------------------- online / offline
  function loadYT() {
    if (window.YT && window.YT.Player) return;
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => { s.remove(); setTimeout(loadYT, 60000); };
    document.head.appendChild(s);
  }
  window.onYouTubeIframeAPIReady = () => {
    ytReady = true; online = true;
    if (screen === "home") renderHome();
  };
  addEventListener("online", () => { online = true; loadYT(); if (screen === "home") renderHome(); if (screen === "idle") showIdleStill(); });
  addEventListener("offline", () => { online = false; if (screen === "home") renderHome(); if (screen === "idle") showIdleStill(); });

  // Reload once a night (3 AM, while idle) to pick up list changes and keep the browser fresh.
  setInterval(() => { const d = new Date(); if (d.getHours() === 3 && d.getMinutes() < 2 && screen === "idle" && performance.now() > 300000) location.reload(); }, 60000);

  if (location.protocol === "file:") toast("Open the standee with “Start Standee.bat”. YouTube videos cannot play from a file.", 20000);

  // ---------------------------------------------------------------- start
  loadYT();
  go("idle", null, { curtain: false });

  // Android / any browser: the first touch switches to true full screen (browsers only allow this after a touch),
  // and the service worker lets Chrome "install" the page as a full-screen app.
  document.addEventListener("pointerdown", () => {
    const d = document.documentElement;
    if (!document.fullscreenElement && d.requestFullscreen && !matchMedia("(display-mode: fullscreen)").matches) d.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
  }, { capture: true });
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
