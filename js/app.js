/* AI Learning Corner — kiosk app. Plain JS + GSAP, no build step. */
(() => {
  "use strict";
  const C = window.STANDEE_CONFIG, CATS = window.CATEGORIES, LOCAL = window.OFFLINE_VIDEOS || [];
  // A playlist line in videos.js ({playlist: "PL…"}) becomes one card; its episodes come from playlists.js.
  const PLS = window.PLAYLISTS || {};
  const VIDS = (window.VIDEOS || []).map(v => {
    if (!v.playlist) return v;
    const eps = (PLS[v.playlist] || []).map(([id, title, secs]) => ({ id, title, secs }));
    if (!eps.length) { console.warn("Playlist has no saved episodes; run Add Video again for", v.playlist); return null; }
    const secs = eps.reduce((a, e) => a + e.secs, 0);
    return { ...v, id: v.playlist, thumb: eps[0].id, eps, count: eps.length, mins: Math.round(secs / 60), course: true, isPl: true };
  }).filter(Boolean);
  const totalVideos = list => list.reduce((a, v) => a + (v.count || 1), 0);
  const countLabel = list => list.length && list.every(v => v.isPl) ? `${pad(list.length)} playlist${list.length > 1 ? "s" : ""}` : `${pad(list.length)} video${list.length > 1 ? "s" : ""}`;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = n => String(n).padStart(2, "0");
  const themeRgb = name => `rgb(${getComputedStyle(document.documentElement).getPropertyValue(name).trim().split(/[\s,]+/).slice(0, 3).join(",")})`;
  const UR = { Urdu: "اردو", Hindi: "ہندی" };

  gsap.registerPlugin(SplitText, CustomEase);
  CustomEase.create("io", "0.76,0,0.24,1");
  CustomEase.create("out", "0.16,1,0.3,1");
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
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
    star:     '<svg viewBox="0 0 24 24"><path d="M12 0c.8 6.8 5.2 11.2 12 12-6.8.8-11.2 5.2-12 12-.8-6.8-5.2-11.2-12-12C6.8 11.2 11.2 6.8 12 0Z"/></svg>',
    mark:     '<svg viewBox="0 0 24 24"><path d="M12 1.5c.9 6.1 4.4 9.6 10.5 10.5-6.1.9-9.6 4.4-10.5 10.5C11.1 16.4 7.6 12.9 1.5 12 7.6 11.1 11.1 7.6 12 1.5Z"/></svg>',
  };
  $$("[data-ui]").forEach(el => el.innerHTML = UI[el.dataset.ui]);
  $$("[data-mark]").forEach(el => el.innerHTML = UI.mark);
  $$("[data-lib]").forEach(el => el.textContent = C.libraryName);
  $$("[data-title]").forEach(el => el.textContent = C.title);
  $$("[data-lede]").forEach(el => el.textContent = C.lede);
  $$("[data-lede-ur]").forEach(el => el.textContent = C.ledeUr || "");
  document.title = C.title;

  // Labels that "decode" (scramble) in: set their text through this so the effect always lands on the current value.
  const setTxt = (el, t) => { if (!el) return; gsap.killTweensOf(el); el.textContent = t; el.dataset.final = t; };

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
  let fromIntro = false; let playing = false, userPaused = false, muted = false, lastTouch = Date.now(), videoStart = 0, endTl = null;

  const isOnline = () => online && ytReady;
  const matchLang = v => lang === "All" || (lang === "UrHi" ? (v.lang === "Urdu" || v.lang === "Hindi") : v.lang === lang);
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
    gsap.timeline().fromTo("#toast", { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: .6, ease: "out" })
      .to("#toast", { autoAlpha: 0, y: 20, duration: .4, ease: "power2.in" }, `+=${ms / 1000}`);
  }
  document.addEventListener("pointerdown", e => {
    lastTouch = Date.now();
    if (REDUCE || FX.SIMPLE) return;
    FX.field.burst(e.clientX, e.clientY);
    const r = document.createElement("span"); r.className = "ripple";
    r.style.left = e.clientX + "px"; r.style.top = e.clientY + "px"; document.body.appendChild(r);
    gsap.fromTo(r, { scale: .2, opacity: 1 }, { scale: 2.4, opacity: 0, duration: .8, ease: "out", onComplete: () => r.remove() });
  }, { passive: true, capture: true });
  ["keydown", "wheel", "touchmove"].forEach(ev => document.addEventListener(ev, () => lastTouch = Date.now(), { passive: true, capture: true }));
  document.addEventListener("contextmenu", e => e.preventDefault());
  // Finger on the glass feeds the neural field; a drag on the idle screen is play, not a tap.
  let down = null, dragged = false;
  document.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY }; dragged = false; FX.field.setPointer(e.clientX, e.clientY, true); }, { passive: true });
  document.addEventListener("pointermove", e => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 28) dragged = true;
    if (down || e.pointerType === "mouse") FX.field.setPointer(e.clientX, e.clientY, !!down || e.pointerType === "mouse");
    if (dragged && screen === "idle") lastTouch = Date.now();
  }, { passive: true });
  const lift = () => { down = null; FX.field.setPointer(0, 0, false); };
  document.addEventListener("pointerup", lift, { passive: true });
  document.addEventListener("pointercancel", lift, { passive: true });

  // ---------------------------------------------------------------- transitions
  function setScreen(id) {
    Object.entries(screens).forEach(([k, el]) => el.classList.toggle("on", k === id));
    screen = id;
    FX.field.mount(screens.home);            // the network lives behind the inner screens only
    FX.field.setActive(id !== "idle");       // the start screen shows just the video, no network on top
  }
  const CAPTIONS = { idle: () => C.title, home: () => "Index", chapter: () => "", player: () => "Now playing" };
  // Each kind of move has its own transition: forward into a chapter = portal from the tapped row,
  // back up the hierarchy = sideways slide, anything else = band/blind curtain (alternating).
  const DEPTH = { idle: 0, home: 1, chapter: 2, player: 3 };
  async function go(id, prepare, { curtain = true, caption, mode, from: fromRow } = {}) {
    if (busy) return;
    busy = true;
    const from = screen;
    const animate = curtain && !REDUCE && from;
    if (animate && FX.SIMPLE) {                       // simple mode: old screen fades out, new one fades in
      const fromEl = screens[from];
      await gsap.to(fromEl, { autoAlpha: 0, duration: .2, ease: "power1.in" });
      leave(from, id);
      prepare && prepare();
      setScreen(id);
      enter(id);
      gsap.set(fromEl, { clearProps: "opacity,visibility" });
      gsap.fromTo(screens[id], { autoAlpha: 0 }, { autoAlpha: 1, duration: .3, ease: "power1.out", clearProps: "opacity,visibility" });
      reveal(screens[id], .05);
      busy = false;
      return;
    }
    if (animate && !mode) mode = DEPTH[id] < DEPTH[from] && id !== "idle" ? "slide" : "curtain";
    if (animate && mode === "slide") {
      leave(from, id);
      prepare && prepare();
      screens[id].classList.add("on");
      FX.field.warp();
      await FX.slide(screens[from], screens[id], 1);
      setScreen(id);
      enter(id);
      gsap.set([screens[from], screens[id]], { clearProps: "transform,opacity,visibility" });
      reveal(screens[id], 0, true);
      busy = false;
      return;
    }
    if (animate && mode === "portal" && fromRow) {
      const c = catOf(chapterTarget) || {}, n = CATS.findIndex(x => x.id === chapterTarget);
      const p = FX.portal(fromRow.getBoundingClientRect(), n >= 0 ? pad(n + 1) : "—", c.name || "", c.ur || "");
      FX.field.warp();
      await p.in();
      leave(from, id);
      prepare && prepare();
      setScreen(id);
      enter(id);
      p.out();
      reveal(screens[id], .3);
      busy = false;
      return;
    }
    if (animate) { FX.field.warp(); await FX.curtain.in(caption ?? CAPTIONS[id]()); }
    leave(from, id);
    prepare && prepare();
    setScreen(id);
    enter(id);
    if (animate) FX.curtain.out();
    reveal(screens[id], animate ? .3 : 0);
    busy = false;
  }
  let chapterTarget = null;
  function goChapter(id, fromRow) {
    const c = catOf(id) || {}, n = CATS.findIndex(x => x.id === id);
    chapterTarget = id;
    return go("chapter", () => renderChapter(id), { caption: (n >= 0 ? `Chapter ${pad(n + 1)} — ` : "") + (c.name || ""),
      mode: fromRow && screen === "home" ? "portal" : undefined, from: fromRow });
  }
  // Touching the idle screen: the index opens as a circle growing from the finger.
  async function goShock(x, y) {
    if (busy) return;
    if (FX.SIMPLE) return go("home", renderHome);
    busy = true;
    renderHome();
    screens.home.classList.add("on");
    if (!REDUCE && !FX.LITE) { await FX.shockReveal(screens.home, screens.idle, x, y); }
    leave("idle", "home");
    setScreen("home");
    gsap.set([screens.home, screens.idle], { clearProps: "clipPath,transform,opacity,visibility" });
    reveal(screens.home, 0);
    FX.field.warp();
    busy = false;
  }

  function leave(from, to) {
    if (from === "idle" && to !== "idle") stopIdle();
    if (from === "player" && to !== "player") stopPlayback();
  }
  function enter(id) {
    if (id === "idle") startIdle();
  }

  // Masked line reveals, fades, row staggers, self-drawing icons.
  function reveal(root, delay = 0, light = false) {
    if (REDUCE) return;
    if (FX.SIMPLE) {                                  // one gentle fade-up of the text blocks and the rows on screen
      const els = [...$$("[data-fade]", root), ...$$("[data-row]", root).filter(r => r.getBoundingClientRect().top < innerHeight)].slice(0, 12);
      if (els.length) gsap.from(els, { autoAlpha: 0, y: 14, duration: .45, ease: "power2.out", stagger: .03, delay, clearProps: "transform,opacity,visibility" });
      return;
    }
    if (light) { $$("[data-scramble]", root).forEach((el, i) => FX.scramble(el, delay + i * .05)); requestAnimationFrame(() => FX.scrollFx(root)); return; }
    $$("[data-split]", root).forEach(el => FX.splitReveal(el, delay + .05));
    $$("[data-scramble]", root).forEach((el, i) => FX.scramble(el, delay + .15 + i * .06));
    $$(".ch-stats b", root).forEach((el, i) => FX.countUp(el, delay + .4 + i * .08));
    requestAnimationFrame(() => FX.scrollFx(root));
    const fades = $$("[data-fade]", root);
    if (fades.length) gsap.from(fades, { y: 28, autoAlpha: 0, duration: 1, ease: "out", stagger: .06, delay: delay + .2, clearProps: "transform,opacity,visibility" });
    const rows = $$("[data-row]", root).filter(r => r.getBoundingClientRect().top < innerHeight);
    if (rows.length) gsap.from(rows, { y: 46, autoAlpha: 0, duration: 1.05, ease: "out", stagger: .065, delay: delay + .28, clearProps: "transform,opacity,visibility" });
    $$("[data-draw] svg", root).forEach(svg => drawSvg(svg, delay + .2));
  }
  function drawSvg(svg, delay = 0) {
    const shapes = $$("path,circle,rect,ellipse,line,polyline", svg);
    shapes.forEach(p => { const L = p.getTotalLength ? p.getTotalLength() : 200; gsap.set(p, { strokeDasharray: L, strokeDashoffset: L }); });
    gsap.to(shapes, { strokeDashoffset: 0, duration: 1.8, ease: "out", stagger: .09, delay });
  }

  // ---------------------------------------------------------------- IDLE
  const head = $("#idleHead");
  const words = C.cycleWords && C.cycleWords.length ? C.cycleWords : ["think."];
  let wordIdx = 0, cycleTimer = null, marqueeTw = null, clockTimer = null, heartbeat = null;
  // Headline: every line but the last is thin, the last is a big outlined word, then the cycling word.
  const hl = C.headline && C.headline.length ? C.headline : ["Learn how", "machines"];
  head.innerHTML = hl.map((l, i) => i < hl.length - 1
      ? `<span class="ln thin"><span class="t">${esc(l)}</span></span>`
      : `<span class="ln"><span class="bold" data-text="${esc(l)}">${esc(l)}</span></span>`).join("") +
    `<span class="ln cyc"><em class="cycle" id="cycle" data-text="${esc(words[0])}">${esc(words[0])}</em></span>`;
  $("#idleUr").textContent = C.headlineUr || "";

  function tickClock() { $("#clock").textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); }

  function startIdle() {
    dropYt();                                             // back on the start screen: free the main player first
    tickClock(); clearInterval(clockTimer); clockTimer = setInterval(tickClock, 10000);
    if (REDUCE) head.classList.add("lit");
    if (!REDUCE) {
      FX.headline(head);
      gsap.from($$("[data-intro]", screens.idle), { y: 30, autoAlpha: 0, duration: 1.2, ease: "out", stagger: .08, delay: .45, clearProps: "transform,opacity,visibility" });
      if (!FX.LITE && !fromIntro) gsap.from(".begin", { scale: .4, rotate: -90, autoAlpha: 0, duration: 1.4, ease: "expo.out", delay: .5, clearProps: "opacity,visibility" });
      if (!FX.SIMPLE) gsap.fromTo(".idle-media", { scale: 1.12 }, { scale: 1, duration: 2.4, ease: "out" });
      FX.idleIntro(screens.idle);
      clearInterval(cycleTimer); cycleTimer = setInterval(cycleWord, 3000);
    }
    showIdleStill();
    fromIntro = false;
  }
  function stopIdle() {
    clearInterval(cycleTimer); clearInterval(clockTimer); clearInterval(heartbeat);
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
  // Every 3 s the last word glitches into the next one; every other time a weight wave rolls through the thin line.
  let cycles = 0;
  function cycleWord() {
    wordIdx = (wordIdx + 1) % words.length;
    FX.glitchTo($("#cycle"), words[wordIdx]);
    if (++cycles % 2 === 0) FX.weightWave(head);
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
  const todayLabel = () => new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

  // Start screen background: a still picture of the video of the day (no video playing, so no lag and no Wi-Fi use).
  const still = $("#idleStill");
  still.onload = () => { still.style.visibility = ""; };
  still.onerror = () => { still.style.visibility = "hidden"; };
  function showIdleStill() {
    const v = navigator.onLine ? videoOfDay(VIDS) : null;
    if (!v) { still.style.visibility = "hidden"; $("#nowPlaying").innerHTML = ""; return; }
    const id = v.thumb || v.id;
    if (!still.src.includes(`/vi/${id}/`)) still.src = `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;   // small picture: it is blurred anyway
    $("#nowPlaying").innerHTML = `<span class="np-k">Video of the day</span><b>${esc(v.title)}</b>`;
  }

  // ---------------------------------------------------------------- HOME
  function moveSegPill(animate = true) {
    const btn = $(`#seg [data-lang="${lang}"]`);
    $$("#seg button").forEach(b => { b.classList.toggle("on", b === btn); b.setAttribute("aria-selected", b === btn); });
    gsap.to(".seg-pill", { x: btn.offsetLeft, width: btn.offsetWidth, duration: animate ? .6 : 0, ease: "out" });
  }

  function renderHome() {
    const on = isOnline();
    $("#seg").style.visibility = on ? "" : "hidden";
    $("#offline").style.display = on ? "none" : "block";
    const vids = visible();
    setTxt($("#homeCount"), on ? `${totalVideos(vids).toLocaleString("en")} videos · ${{ All: "English, Urdu & Hindi", English: "English", UrHi: "Urdu & Hindi" }[lang]}` : `${LOCAL.length} saved videos`);

    const f = videoOfDay(vids);
    $("#feature").innerHTML = f ? `
      <button class="feature" data-fade data-flip-id="feat-${esc(f.id)}" data-vid="${esc(f.id)}" data-cat-of="${esc(f.cat)}">
        <span class="ph">${thumbImg(f, "maxres", "8")}
          <span class="tag-start today">Video of the day <span class="ur">آج کی ویڈیو</span></span>
          <span class="tag-date">${esc(todayLabel())}</span>
          <span class="ph-foot"><span><h3>${esc(f.title)}</h3><span class="mono"><bdi>${esc(f.channel)}</bdi> · ${fmtDur(f.mins)} · uploaded ${fmtDate(f.date)}</span></span>
          <span class="playdot">${UI.playfill}</span></span>
        </span>
      </button>` : "";

    let chaps = CATS.map(c => { const l = vids.filter(v => v.cat === c.id); return { ...c, n: l.length, label: countLabel(l) }; }).filter(c => c.n);
    if (LOCAL.length || !on) chaps.push({ ...LOCAL_CAT, n: LOCAL.length });
    chaps = chaps.filter(c => c.n);
    setTxt($("#chapCount"), `${pad(chaps.length)} chapters`);
    $(".index-head").style.display = chaps.length ? "" : "none";
    $("#index").innerHTML = chaps.length ? chaps.map((c, i) => `
      <li data-row><button class="row" data-flip-id="row-${esc(c.id)}" data-cat="${esc(c.id)}">
        <span class="fill"></span>
        <span class="num">${pad(i + 1)}</span>
        <span class="ico">${ICONS[c.icon] || ICONS.spark}</span>
        <span class="rt"><span class="rn">${esc(c.name)}</span><span class="rh ur">${esc(c.ur || "")}</span></span>
        <span class="cnt">${c.label || pad(c.n) + " videos"}</span>
        <span class="arr">${UI.arrow}</span>
      </button></li>`).join("")
      : `<li class="empty">No internet connection, and no videos are saved on this standee yet.<br>Please ask the library staff for help.</li>`;
    requestAnimationFrame(() => moveSegPill(false));
  }

  function setLang(l) {
    if (l === lang) return;
    lang = l; moveSegPill();
    if (FX.SIMPLE) { renderHome(); gsap.fromTo("#index, #feature", { autoAlpha: 0 }, { autoAlpha: 1, duration: .3, ease: "power1.out", clearProps: "opacity,visibility" }); return; }
    const sel = "#index .row, #feature .feature";
    const state = Flip.getState(sel);
    renderHome();
    Flip.from(state, { targets: sel, duration: .9, ease: "io", stagger: .035, scale: true, prune: true,
      onEnter: els => gsap.fromTo(els, { autoAlpha: 0, y: 40, rotationX: -25, transformPerspective: 900 }, { autoAlpha: 1, y: 0, rotationX: 0, duration: .8, ease: "out", stagger: .04 }) });
    FX.scramble($("#homeCount")); FX.scramble($("#chapCount"));
    FX.field.warp();
  }

  // ---------------------------------------------------------------- CHAPTER
  function renderChapter(id) {
    chapter = id; items = chapterItems(id);
    const c = catOf(id), n = CATS.findIndex(x => x.id === id);
    setTxt($("#crumb"), c.name);
    setTxt($("#chCount"), countLabel(items));
    $("#chNum").textContent = id === "__local" ? "—" : pad(n + 1);
    $("#chIcon").innerHTML = ICONS[c.icon] || ICONS.spark;
    $("#chTitle").textContent = c.name;
    $("#chTitle").setAttribute("data-split", "");
    $("#chUr").textContent = c.ur || "";
    $("#chDesc").textContent = c.desc || "";
    const mins = items.reduce((a, v) => a + (v.mins || 0), 0);
    const desi = items.filter(v => UR[v.lang]).length;
    const newest = items.map(v => v.date || "").sort().pop();
    const pls = items.filter(v => v.isPl).length;
    $("#chStats").innerHTML = (pls ? `<div><b>${pad(pls)}</b>Playlists</div><div><b>${totalVideos(items).toLocaleString("en")}</b>Videos</div>` : `<div><b>${pad(items.length)}</b>Videos</div>`) + `<div><b>${mins >= 600 ? Math.round(mins / 60) + " hrs" : fmtDur(mins)}</b>Watch time</div>` +
      (desi ? `<div><b>${pad(desi)}</b>Urdu / Hindi</div>` : "") + (newest ? `<div><b>${fmtDate(newest)}</b>Latest video</div>` : "");
    $("#chList").innerHTML = items.length ? items.map((v, i) => i === 0 ? featHtml(v) : rowHtml(v, i)).join("")
      : `<div class="empty">No videos in this chapter for the selected language.</div>`;
    $("#chScroll").scrollTop = 0;
  }
  const metaLine = v => `<bdi>${esc(v.channel)}</bdi>${v.views ? " · " + fmtViews(v.views) : ""}`;
  const dateLine = v => v.date ? `<span class="vdate">${v.isPl ? "Updated " : ""}${fmtDate(v.date)}</span>` : "";
  const featHtml = v => `
    <button class="vfeat" data-row data-vid="${esc(v.id)}">
      <span class="thumb">${thumbImg(v, "maxres", "7")}<span class="dur">${fmtDur(v.mins)}</span></span>
      <span class="vbody"><span class="vt">${esc(v.title)}</span>
        <span class="mono vm">${metaLine(v)}</span>
        <span class="tags">${dateLine(v)}${newTag(v)}${langTag(v)}${courseTag(v)}</span></span>
    </button>`;
  const rowHtml = (v, i) => `
    <button class="vrow" data-row data-vid="${esc(v.id)}">
      <span class="thumb">${thumbImg(v)}<span class="dur">${fmtDur(v.mins)}</span></span>
      <span class="vbody"><span class="mono idx">${pad(i + 1)}</span><span class="vt">${esc(v.title)}</span>
        <span class="mono vm">${metaLine(v)}</span>
        <span class="tags">${dateLine(v)}${newTag(v)}${langTag(v)}${courseTag(v)}</span></span>
    </button>`;

  // ---------------------------------------------------------------- PLAYER
  const playId = v => v.isPl ? v.eps[ep].id : v.id;
  const playSecs = v => v.isPl ? v.eps[ep].secs : v.mins * 60;
  function preparePlayer(v, epIndex = 0) {
    current = v; ep = v.isPl ? Math.max(0, Math.min(epIndex, v.count - 1)) : 0;
    const c = catOf(chapter) || {}, i = items.findIndex(x => x.id === v.id);
    setTxt($("#pCrumb"), c.name || "");
    setTxt($("#pPos"), v.isPl ? `${pad(ep + 1)} / ${v.count}` : i >= 0 ? `${pad(i + 1)} / ${pad(items.length)}` : "");
    $("#pTitle").textContent = v.isPl ? v.eps[ep].title : v.title;
    $("#pMeta").innerHTML = (v.isPl
      ? [`<bdi>${esc(v.channel)}</bdi>`, fmtDur(Math.max(1, Math.round(v.eps[ep].secs / 60))), `Playlist updated ${fmtDate(v.date)}`, UR[v.lang] ? `<span class="ur">${UR[v.lang]}</span>` : ""]
      : [`<bdi>${esc(v.channel)}</bdi>`, v.views ? fmtViews(v.views) : "", fmtDur(v.mins), v.date ? "Uploaded " + fmtDate(v.date) : "", UR[v.lang] ? `<span class="ur">${UR[v.lang]}</span>` : ""])
      .filter(Boolean).join('<span class="sep"></span>');
    $("#epbar").style.display = v.isPl ? "" : "none";
    if (!v.local) FX.ambient(v.isPl ? v.eps[ep].id : (v.thumb || v.id));
    if (v.isPl) {
      $("#epName").textContent = v.title;
      setTxt($("#epPos"), `Video ${ep + 1} of ${v.count}`);
      $("#epPrev").disabled = ep === 0; $("#epNext").disabled = ep === v.count - 1;
    }
    const url = v.local ? null : v.isPl ? `https://www.youtube.com/watch?v=${v.eps[ep].id}&list=${v.playlist}` : `https://www.youtube.com/watch?v=${v.id}`;
    $("#takehome").style.display = url ? "" : "none";
    if (url) {
      $("#qr").innerHTML = "";
      new QRCode($("#qr"), { text: url, width: 256, height: 256, colorDark: themeRgb("--ink-rgb"), colorLight: themeRgb("--paper-rgb"), correctLevel: QRCode.CorrectLevel.M });
      $("#thKicker").textContent = v.isPl ? "Continue the playlist" : v.course ? "Continue at home" : "Take it home";
      $("#thH").innerHTML = v.isPl ? "Take the whole <em>series</em> with you." : v.course ? "Finish this <em>course</em> on your phone." : "Scan to keep <em>watching.</em>";
      $("#thP").textContent = v.isPl
        ? `This playlist has ${v.count} videos (${fmtDur(v.mins)}). Scan to carry on from video ${ep + 1} on your phone, with the full playlist.`
        : v.course
        ? `This course runs ${fmtDur(v.mins)}. Watch a few minutes here, then point your phone camera at the code to pick it up later.`
        : "Point your phone camera at the code to watch again, save it, or share it with a friend.";
    }
    if (v.isPl) {
      $("#upLabel").textContent = "All videos in this playlist";
      $("#upCount").textContent = `${v.count} videos`;
      $(".upnext-h").style.display = "";
      $("#upnext").innerHTML = v.eps.map((e, k) => `
        <button class="eprow${k === ep ? " on" : ""}" data-ep="${k}">
          <span class="ep-n">${k === ep ? UI.playfill : pad(k + 1)}</span>
          <span class="ep-t">${esc(e.title)}</span>
          <span class="ep-d">${fmtTime(e.secs)}</span>
        </button>`).join("");
    } else {
      const rest = i >= 0 ? [...items.slice(i + 1), ...items.slice(0, i)].slice(0, 4) : [];
      $("#upLabel").textContent = "Up next";
      $("#upCount").textContent = rest.length ? `${pad(rest.length)} more` : "";
      $(".upnext-h").style.display = rest.length ? "" : "none";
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
      el.style.display = "block"; el.src = v.file; el.muted = muted; el.play().catch(() => {});
      return;
    }
    el.pause(); el.style.display = "none";
    $("#ytPlayer").style.visibility = "";
    if (yt && yt.loadVideoById) { yt.loadVideoById(playId(v)); muted ? yt.mute() : yt.unMute(); return; }
    if (ytBooting) return;
    ytBooting = true;
    yt = new YT.Player("ytPlayer", {
      host: "https://www.youtube-nocookie.com", videoId: playId(v),
      playerVars: { autoplay: 1, controls: 0, rel: 0, playsinline: 1, fs: 0, iv_load_policy: 3, disablekb: 1,
                    cc_load_policy: C.captions ? 1 : 0, cc_lang_pref: { Hindi: "hi", Urdu: "ur" }[v.lang] || "en", hl: "en", origin: location.origin },
      events: {
        onReady: e => { muted ? e.target.mute() : e.target.unMute(); e.target.setVolume(100); fitVideos(); if (screen === "player") e.target.loadVideoById(playId(current)); },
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
    gsap.fromTo(ic, { autoAlpha: 1, scale: .7 }, { autoAlpha: 0, scale: 1.4, duration: .8, ease: "out" });
  }
  $("#shield").addEventListener("click", togglePlay);
  $("#cPlay").addEventListener("click", togglePlay);
  $("#cRestart").addEventListener("click", () => {
    hideEnd(); videoStart = Date.now();
    if (current.local) { el.currentTime = 0; el.play(); } else if (yt) { yt.seekTo(0, true); yt.playVideo(); }
  });
  $("#cMute").addEventListener("click", () => {
    muted = !muted; setMuteUi();
    if (current && current.local) el.muted = muted; else if (yt) muted ? yt.mute() : yt.unMute();
  });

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
      .to("#endsheet", { yPercent: 0, duration: .8, ease: "out" })
      .to(ring, { strokeDashoffset: L, duration: secs, ease: "none" }, 0)
      .to(cd, { t: 0, duration: secs, ease: "none", onUpdate: () => $("#cdNum").textContent = Math.ceil(cd.t) }, 0)
      .call(() => next ? (pl ? playEp(ep + 1) : playNext(next)) : goChapter(chapter));
  }
  function hideEnd(instant) {
    $("#stage").classList.remove("ended");
    if (endTl) { endTl.kill(); endTl = null; }
    gsap.to("#endsheet", { yPercent: 110, duration: instant ? 0 : .5, ease: "io" });
  }
  function playEp(k) { if (current && current.isPl && k >= 0 && k < current.count) playNext(current, k, k < ep ? -1 : 1); }
  function playNext(v, epIndex = 0, dir = 1) {
    hideEnd();
    const parts = ["#stage", "#epbar", "#plScroll"];
    const shift = FX.SIMPLE ? 0 : 14 * dir;
    gsap.timeline()
      .to(parts, { xPercent: -shift, autoAlpha: 0, duration: FX.SIMPLE ? .2 : .38, ease: "power2.in", stagger: FX.SIMPLE ? 0 : .04 })
      .call(() => { preparePlayer(v, epIndex); startPlayback(v); })
      .fromTo(parts, { xPercent: shift, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, duration: FX.SIMPLE ? .35 : .65, ease: "out", stagger: FX.SIMPLE ? 0 : .06, clearProps: "transform" })
      .add(() => reveal(screens.player), "<");
  }

  // Shared-element transition: the tapped thumbnail grows into the video stage.
  async function openVideo(v, fromBtn) {
    if (busy || !v) return;
    if (screen === "player") { playNext(v); return; }
    const img = fromBtn && fromBtn.querySelector(".thumb img, .ph img");
    if (!img || REDUCE || FX.SIMPLE) { await go("player", () => preparePlayer(v)); startPlayback(v); return; }
    busy = true;
    const r = img.getBoundingClientRect();
    const clone = img.cloneNode(); clone.removeAttribute("loading"); clone.className = "flip-clone";
    Object.assign(clone.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
    document.body.appendChild(clone);
    const fromEl = screens[screen], fromId = screen;
    preparePlayer(v);
    screens.player.classList.add("on"); gsap.set(screens.player, { autoAlpha: 0 });
    const s = $("#stage").getBoundingClientRect();
    await gsap.timeline()
      .to(fromEl, { autoAlpha: 0, scale: .96, duration: .5, ease: "power2.inOut" }, 0)
      .to(clone, { left: s.left, top: s.top, width: s.width, height: s.height, borderRadius: 0, duration: .9, ease: "io" }, 0)
      .to(screens.player, { autoAlpha: 1, duration: .45, ease: "power1.out" }, .5);
    leave(fromId, "player");
    setScreen("player");
    gsap.set([fromEl, screens.player], { clearProps: "opacity,visibility,transform" });
    startPlayback(v);
    reveal(screens.player, 0);
    gsap.to(clone, { autoAlpha: 0, duration: .8, delay: 1, ease: "power1.out", onComplete: () => clone.remove() });
    busy = false;
  }

  // ---------------------------------------------------------------- close the app (staff)
  // Power button → confirm → hold "Hold to close" for 1.5 s. On the standee the local server closes the kiosk
  // browser and stops itself. On a website (Netlify / Android kiosk browser) it leaves full screen and closes
  // the tab if the browser allows it.
  const quitEl = $("#quit"), holdBtn = $("#quitYes"), holdFill = $("#quitYes i");
  let holdTw = null, quitTimer = null;
  function openQuit() {
    quitEl.classList.add("on"); gsap.set(holdFill, { scaleX: 0 });
    gsap.fromTo(".quit-card", { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .5, ease: "out" });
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
    if (booting || busy || !window.SFX) return;
    if (e.target.closest("#powerBtn, #quit")) { if (e.target.closest("#powerBtn, #quitNo")) SFX.play("tap"); return; }
    if (screen === "idle") { if (!dragged) SFX.play("begin"); return; }
    const t = e.target.closest("button, #prHit");
    if (!t || t.disabled) return;
    SFX.play(t.dataset.vid || t.dataset.cat ? "open" : ["idle", "home", "chapter"].includes(t.dataset.act) ? "back" : "tap");
  }, true);
  document.addEventListener("click", e => {
    if (booting) return;
    if (e.target.closest("#powerBtn")) { openQuit(); return; }
    if (e.target.closest("#quit")) { if (e.target.closest("#quitNo") || e.target === quitEl) closeQuit(); return; }
    const t = e.target.closest("[data-cat],[data-vid],[data-lang],[data-act],[data-ep]");
    if (screen === "idle" && !busy) { if (dragged) return; goShock(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2); return; }
    if (!t || busy) return;
    if (t.dataset.ep !== undefined) playEp(+t.dataset.ep);
    else if (t.dataset.lang) setLang(t.dataset.lang);
    else if (t.dataset.cat) {
      t.classList.add("pressed");
      gsap.to($(".fill", t), { scaleX: 1, duration: .4, ease: "io" });
      setTimeout(() => goChapter(t.dataset.cat, t), 120);
    } else if (t.dataset.vid) {
      if (t.dataset.catOf) { chapter = t.dataset.catOf; items = chapterItems(chapter); }
      openVideo(items.find(v => v.id === t.dataset.vid), t);
    } else if (t.dataset.act === "home") go("home", renderHome, { caption: "Index · " + pad(CATS.length) + " chapters" });
    else if (t.dataset.act === "idle") { lang = "All"; chapter = null; go("idle"); }
    else if (t.dataset.act === "chapter") chapter ? goChapter(chapter) : go("home", renderHome, { caption: "Index · " + pad(CATS.length) + " chapters" });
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

  // ---------------------------------------------------------------- boot
  // The boot intro plays while YouTube loads in the background; the start screen appears as it powers off.
  // Touches are ignored until it is gone, so skipping the intro doesn't also open the index.
  let booting = true;
  loadYT();
  document.fonts.ready.then(() => FX.boot({
    title: C.title, ur: C.titleUr || "",
    onReveal: () => { fromIntro = true; go("idle", null, { curtain: false }); },
    landOn: () => $(".begin .core"),
  })).catch(e => { console.error(e); if (!screen) go("idle", null, { curtain: false }); })
    .finally(() => setTimeout(() => { booting = false; }, 250));

  // Android / any browser: the first touch switches to true full screen (browsers only allow this after a touch),
  // and the service worker lets Chrome "install" the page as a full-screen app.
  document.addEventListener("pointerdown", () => {
    const d = document.documentElement;
    if (!document.fullscreenElement && d.requestFullscreen && !matchMedia("(display-mode: fullscreen)").matches) d.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
  }, { capture: true });
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
