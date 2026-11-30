/* AI Learning Corner — motion layer: neural field, sliced transitions, shockwave reveal, scroll physics, tilt, ambient glow.
   Everything here is decoration: if it fails or effects are set to "lite", the app still works. */
window.FX = (() => {
  "use strict";
  const C = window.STANDEE_CONFIG || {};
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Performance tiers. "full" = everything; "balanced" = no blur/grain/video filter, network at 3/4 resolution, 30 fps;
  // "lite" = no 3D/scroll effects, network at half resolution, 24 fps; "off" = no network at all.
  // With effects: "auto" Android/low-end devices (e.g. a 4 GB Android standee) start on "lite", other screens on "full",
  // and if the screen runs below ~40 fps the tier steps down by itself (never below "lite") and is remembered on this device.
  // "lite" also turns off the network background and the start-up intro.
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const weak = /Android/i.test(navigator.userAgent) || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  const wanted = C.effects || "auto";
  const OFF = REDUCE || wanted === "off";
  // motion: "simple" (default) = calm standee mode: short fades between screens, no intro, no network, no 3D, no text effects.
  // motion: "rich" = the original showy transitions (curtains, portals, shockwave, letter reveals), tiered by `effects`.
  const SIMPLE = C.motion !== "rich";
  let TIER = OFF || SIMPLE ? "lite" : wanted === "auto" ? (store.get("fxTier3") || (weak ? "lite" : "full")) : wanted;
  if (!["full", "balanced", "lite"].includes(TIER)) TIER = "balanced";
  const TUNE = {                       // canvas resolution, ms between frames, max nodes
    full:     { scale: () => Math.min(devicePixelRatio || 1, 1.5), gap: 0,  max: 150, dens: 3.2 },
    balanced: { scale: () => .75,                                  gap: 31, max: 75,  dens: 2.2 },
    lite:     { scale: () => .5,                                   gap: 41, max: 50,  dens: 1.6 },
  };
  const html = document.documentElement;
  html.classList.add("fx-" + TIER);
  // Colour theme from config.js; the canvas reads the same colours as the CSS ("R,G,B" strings).
  const THEMES = ["cyan", "lime", "violet", "blue", "orange"];
  html.dataset.theme = THEMES.includes(C.theme) ? C.theme : "cyan";
  const cssRgb = name => getComputedStyle(html).getPropertyValue(name).trim().split(/[\s,]+/).slice(0, 3).join(",");
  const A = cssRgb("--accent-rgb"), A2 = cssRgb("--accent2-rgb"), HI = cssRgb("--hi-rgb"), P = cssRgb("--paper-rgb"), INK = cssRgb("--ink-rgb");
  let LITE = TIER === "lite";
  const isFull = () => TIER === "full";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  gsap.registerPlugin(ScrollTrigger, ScrambleTextPlugin, Flip);
  const SCRAMBLE = "01<>/\\|=+*#AI";

  // ================================================================== neural field (canvas)
  const field = (() => {
    const cv = $("#neural");
    const none = { burst() {}, warp() {}, setActive() {}, mount() {}, setPointer() {}, retune() {}, kill() {} };
    if (!cv || OFF || LITE) { if (cv) cv.style.display = "none"; return none; }
    const ctx = cv.getContext("2d");
    let W = 0, H = 0, D = 0, nodes = [], pulses = [], packets = [], active = true, warp = 0, last = performance.now();
    const finger = { x: 0, y: 0, on: false, glow: 0 };
    function resize() {
      const T = TUNE[TIER], dpr = T.scale();          // below 1 = drawn smaller and stretched: a quarter of the work, same look
      W = innerWidth; H = innerHeight; D = Math.min(W, H * .5625) * .2;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.max(36, Math.min(T.max, (W * H) / (D * D) * T.dens)));
      nodes = Array.from({ length: n }, () => {
        const a = Math.random() * Math.PI * 2, s = .12 + Math.random() * .22;
        return { x: Math.random() * W, y: Math.random() * H, vx: Math.cos(a) * s, vy: Math.sin(a) * s, bx: Math.cos(a) * s, by: Math.sin(a) * s,
                 r: .8 + Math.random() * 1.8, hot: Math.random() < .16, c: Math.random() < .35 ? A2 : A };
      });
    }
    let dead = false;
    function frame(t) {
      if (dead) return;
      requestAnimationFrame(frame);
      if (t - last < TUNE[TIER].gap) return;            // balanced ~30 fps, lite ~24 fps
      const dt = Math.min(3, (t - last) / 16.67); last = t;
      if (!active || document.hidden) return;
      ctx.clearRect(0, 0, W, H);
      const sp = 1 + warp * 7; warp *= .93;
      // move
      for (const n of nodes) {
        n.vx += (n.bx - n.vx) * .02; n.vy += (n.by - n.vy) * .02;          // ease back to cruising velocity
        n.x += n.vx * dt * sp; n.y += n.vy * dt * sp;
        if (n.x < -20) n.x = W + 20; else if (n.x > W + 20) n.x = -20;
        if (n.y < -20) n.y = H + 20; else if (n.y > H + 20) n.y = -20;
      }
      // shockwaves
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.r += (D * .09) * dt; p.life -= .012 * dt;
        if (p.life <= 0) { pulses.splice(i, 1); continue; }
        for (const n of nodes) {
          const dx = n.x - p.x, dy = n.y - p.y, d = Math.hypot(dx, dy) || 1;
          if (Math.abs(d - p.r) < D * .35) { const f = 1.6 * p.life; n.vx += dx / d * f; n.vy += dy / d * f; n.flash = 1; }
        }
        ctx.strokeStyle = `rgba(${A},${p.life * .55})`; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = `rgba(${P},${p.life * .18})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * .72, 0, Math.PI * 2); ctx.stroke();
      }
      // a finger on the glass becomes a hub: nearby nodes are drawn towards it and wire up to it
      finger.glow += ((finger.on ? 1 : 0) - finger.glow) * .12 * dt;
      if (finger.glow > .02) {
        const R = D * 1.9;
        for (const n of nodes) {
          const dx = finger.x - n.x, dy = finger.y - n.y, d = Math.hypot(dx, dy) || 1;
          if (d > R) continue;
          const k = 1 - d / R;
          if (finger.on && d > D * .35) { n.vx += dx / d * .07 * k * dt; n.vy += dy / d * .07 * k * dt; }
          ctx.strokeStyle = `rgba(${A},${k * .75 * finger.glow})`; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(finger.x, finger.y); ctx.lineTo(n.x, n.y); ctx.stroke();
          n.flash = Math.max(n.flash || 0, k * finger.glow);
        }
        const g = ctx.createRadialGradient(finger.x, finger.y, 0, finger.x, finger.y, D * .5);
        g.addColorStop(0, `rgba(${HI},${.55 * finger.glow})`); g.addColorStop(1, `rgba(${A},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(finger.x, finger.y, D * .5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(${HI},${finger.glow})`; ctx.beginPath(); ctx.arc(finger.x, finger.y, 4, 0, Math.PI * 2); ctx.fill();
      }
      // links
      const D2 = D * D; ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
          if (d2 > D2) continue;
          const k = 1 - Math.sqrt(d2) / D, hot = a.hot || b.hot;
          ctx.strokeStyle = hot ? `rgba(${(a.hot ? a : b).c},${k * .42})` : `rgba(${P},${k * .16})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          if (hot && Math.random() < .0009 * dt && packets.length < 24) packets.push({ a, b, t: 0 });
        }
      }
      // signal packets travelling along links
      for (let i = packets.length - 1; i >= 0; i--) {
        const p = packets[i]; p.t += .018 * dt * sp;
        if (p.t >= 1) { packets.splice(i, 1); continue; }
        const x = p.a.x + (p.b.x - p.a.x) * p.t, y = p.a.y + (p.b.y - p.a.y) * p.t;
        if (isFull()) {
          const g = ctx.createRadialGradient(x, y, 0, x, y, 7);
          g.addColorStop(0, `rgba(${HI},.95)`); g.addColorStop(1, `rgba(${A},0)`);
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
        } else { ctx.fillStyle = `rgba(${HI},.9)`; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill(); }
      }
      // nodes
      for (const n of nodes) {
        const f = n.flash || 0; if (f) n.flash = Math.max(0, f - .03 * dt);
        ctx.fillStyle = n.hot || f > .1 ? `rgba(${n.hot ? n.c : A},${.55 + f * .45})` : `rgba(${P},.38)`;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r + f * 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    addEventListener("resize", resize);
    resize(); requestAnimationFrame(frame);
    return {
      burst(x, y, life = 1) { pulses.push({ x, y, r: 0, life }); if (pulses.length > 6) pulses.shift(); },
      setPointer(x, y, on) { finger.x = x; finger.y = y; finger.on = on; },
      // the canvas lives behind the screens, except on the idle screen where it floats over the video
      mount(screenEl) {
        const inIdle = screenEl && screenEl.id === "idle";
        const target = inIdle ? screenEl : document.body, before = inIdle ? screenEl.querySelector(".layer") : document.body.firstChild;
        if (cv.parentNode !== target) target.insertBefore(cv, before);
        cv.classList.toggle("on-idle", inIdle);
      },
      warp() { warp = 1; },
      setActive(on) { if (dead) return; active = on; gsap.to(cv, { autoAlpha: on ? 1 : 0, duration: .8 }); },
      retune() { resize(); },
      kill() { dead = true; cv.style.display = "none"; nodes = pulses = packets = []; cv.width = cv.height = 0; },
    };
  })();

  // ================================================================== sliced transition with decoding label
  const curtain = (() => {
    // Two looks that alternate: horizontal bands sweeping across, and vertical blinds rising from the floor.
    const root = $(".curtain"), N = 7, sz = `calc(${(100 / N).toFixed(4)}% + 1px)`;
    const make = d => Array.from({ length: N }, (_, i) => {
      const p = (i * 100 / N).toFixed(4);
      return `<div class="band ${d}" style="${d === "h" ? `top:${p}%;height:${sz};left:0;right:0` : `left:${p}%;width:${sz};top:0;bottom:0`}"><i class="ba"></i><i class="bb"></i></div>`;
    }).join("");
    root.innerHTML = make("h") + make("v") +
      `<div class="c-label"><span class="mark" data-mark></span><span class="c-text mono"></span><span class="c-line"></span></div>`;
    const S = { h: { A: $$(".band.h .ba", root), B: $$(".band.h .bb", root), p: "scaleX", o1: "0% 50%", o2: "100% 50%" },
                v: { A: $$(".band.v .ba", root), B: $$(".band.v .bb", root), p: "scaleY", o1: "50% 100%", o2: "50% 0%" } };
    const label = $(".c-label", root), text = $(".c-text", root), line = $(".c-line", root);
    gsap.set([...S.h.A, ...S.h.B], { scaleX: 0, scaleY: 1 }); gsap.set([...S.v.A, ...S.v.B], { scaleX: 1, scaleY: 0 }); gsap.set(label, { autoAlpha: 0 });
    let k = S.h, turn = 0;
    return {
      in(caption = "", look) {
        k = S[look || (turn++ % 2 ? "v" : "h")];
        const { A, B, p, o1 } = k;
        return new Promise(res => {
          gsap.timeline({ onComplete: res })
            .set(root, { autoAlpha: 1 })
            .set([...A, ...B], { transformOrigin: o1 })
            .to(A, { [p]: 1, duration: .5, ease: "io", stagger: { each: .045, from: "center" } }, 0)
            .to(B, { [p]: 1, duration: .5, ease: "io", stagger: { each: .045, from: "center" } }, .09)
            .set(label, { autoAlpha: 1 }, .42)
            .fromTo(".c-label .mark", { scale: 0, rotate: -120 }, { scale: 1, rotate: 0, duration: .55, ease: "back.out(2)" }, .42)
            .fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: .5, ease: "io" }, .45)
            .to(text, { duration: .55, scrambleText: { text: caption, chars: SCRAMBLE, speed: .9 } }, .45);
        });
      },
      out() {
        const { A, B, p, o2 } = k;
        return gsap.timeline()
          .to(label, { autoAlpha: 0, y: -14, duration: .25, ease: "power2.in" }, 0)
          .set([...A, ...B], { transformOrigin: o2 }, .1)
          .to(B, { [p]: 0, duration: .55, ease: "io", stagger: { each: .04, from: "edges" } }, .1)
          .to(A, { [p]: 0, duration: .55, ease: "io", stagger: { each: .04, from: "edges" } }, .2)
          .set(label, { y: 0 }).set(text, { textContent: "" }).set(root, { autoAlpha: 0 });
      },
    };
  })();

  // ================================================================== portal: a tapped row grows into the next screen
  function portal(rect, num, title, ur) {
    const el = document.createElement("div"); el.className = "portal";
    el.innerHTML = `<div class="p-in"><span class="p-kick mono">Chapter</span><span class="p-num"></span><span class="p-title"></span><span class="p-ur ur"></span></div>`;
    $(".p-num", el).textContent = num; $(".p-title", el).textContent = title; $(".p-ur", el).textContent = ur || "";
    document.body.appendChild(el);
    const inner = $(".p-in", el), W = innerWidth, H = innerHeight;
    gsap.set(el, { x: rect.left, y: rect.top, scaleX: rect.width / W, scaleY: rect.height / H, transformOrigin: "0 0" });
    gsap.set(inner, { autoAlpha: 0 });
    return {
      in: () => new Promise(res => gsap.timeline({ onComplete: res })
        .to(el, { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: .75, ease: "io" })
        .fromTo(inner, { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: .55, ease: "out" }, .45)
        .fromTo($(".p-num", el), { yPercent: 35, scale: .9 }, { yPercent: 0, scale: 1, duration: .8, ease: "out" }, .45)),
      out: () => gsap.timeline({ onComplete: () => el.remove() })
        .to(inner, { yPercent: -30, autoAlpha: 0, duration: .45, ease: "power2.in" })
        .to(el, { yPercent: -100, duration: .75, ease: "io" }, .12),
    };
  }

  // ================================================================== slide: going back, screens move sideways
  function slide(fromEl, toEl, dir = 1) {
    const box = fromEl.getBoundingClientRect();
    const edge = document.createElement("span"); edge.className = "slide-edge";
    edge.style.left = (dir > 0 ? box.left : box.right) + "px"; document.body.appendChild(edge);
    gsap.set(toEl, { xPercent: -100 * dir });
    return new Promise(res => gsap.timeline({ onComplete: () => { edge.remove(); res(); } })
      .to(fromEl, { xPercent: 100 * dir, duration: .8, ease: "io" }, 0)
      .to(toEl, { xPercent: 0, duration: .8, ease: "io" }, 0)
      .fromTo(edge, { x: 0, opacity: 1 }, { x: box.width * dir, duration: .8, ease: "io" }, 0)
      .to(edge, { opacity: 0, duration: .2 }, .65));
  }

  // ================================================================== shockwave reveal (idle → index)
  function shockReveal(toEl, fromEl, x, y) {
    const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 40;
    const ring = document.createElement("span"); ring.className = "shock-ring";
    ring.style.left = x + "px"; ring.style.top = y + "px"; document.body.appendChild(ring);
    // screens are see-through (the neural field shows behind them), so give the incoming one a solid backing
    // during the reveal and melt it away afterwards
    return new Promise(res => gsap.timeline({ onComplete: () => {
        ring.remove(); res();
        gsap.fromTo(toEl, { backgroundColor: `rgba(${INK},1)` }, { backgroundColor: `rgba(${INK},0)`, duration: .9, ease: "power1.out", clearProps: "backgroundColor" });
      } })
      .set(toEl, { clipPath: `circle(0px at ${x}px ${y}px)`, autoAlpha: 1, backgroundColor: `rgba(${INK},1)` })
      .to(toEl, { clipPath: `circle(${R}px at ${x}px ${y}px)`, duration: 1.15, ease: "io" }, 0)
      .to(fromEl, { scale: .9, autoAlpha: .2, duration: 1.15, ease: "io" }, 0)
      .fromTo(ring, { width: 0, height: 0, opacity: 1 }, { width: R * 2, height: R * 2, opacity: 0, duration: 1.2, ease: "out" }, 0));
  }

  // ================================================================== text: char reveals, scramble, counters
  function splitReveal(el, delay = 0) {
    const s = SplitText.create(el, { type: "lines,chars", mask: "lines", linesClass: "sl" });
    gsap.from(s.chars, { yPercent: 120, rotationX: -70, transformOrigin: "50% 100% -30", duration: 1.1, ease: "out",
      stagger: { each: .018 }, delay, onComplete: () => s.revert() });
  }
  function scramble(el, delay = 0) {
    if (!el) return;
    if (el.dataset.final === undefined) el.dataset.final = el.textContent;   // fixed labels: remember once; changing labels use setTxt()
    const txt = el.dataset.final;
    gsap.killTweensOf(el);
    gsap.fromTo(el, { textContent: "" }, { duration: .9, delay, scrambleText: { text: txt, chars: SCRAMBLE, speed: .7, revealDelay: .15 } });
  }
  function countUp(el, delay = 0) {
    const raw = el.textContent.trim();
    if (!/^\d[\d,]*$/.test(raw)) return;
    const end = parseInt(raw.replace(/,/g, ""), 10), padTo = raw.startsWith("0") ? raw.length : 0, comma = raw.includes(",");
    const o = { v: 0 };
    gsap.to(o, { v: end, duration: 1.6, delay, ease: "power3.out", onUpdate: () => {
      const n = Math.round(o.v); el.textContent = comma ? n.toLocaleString("en") : padTo ? String(n).padStart(padTo, "0") : String(n);
    } });
  }

  // ================================================================== scroll physics per screen
  const scrollSets = new Map();
  function scrollFx(screenEl) {
    (scrollSets.get(screenEl) || []).forEach(t => t.kill());
    const st = [];
    const sc = $(".scroller", screenEl);
    if (!sc || LITE) { scrollSets.set(screenEl, st); return; }
    // rows below the fold reveal as they scroll in (3D tilt-up)
    const below = $$("[data-row]", screenEl).filter(r => r.getBoundingClientRect().top >= innerHeight * .98);
    gsap.set(below, { opacity: 0 });                 // transparent, not hidden: still tappable if anything goes wrong
    st.push(...ScrollTrigger.batch(below, { scroller: sc, start: "top 96%", once: true,
      onEnter: b => gsap.fromTo(b, { y: 70, rotationX: -18, transformPerspective: 1000, transformOrigin: "50% 0%", opacity: 0 },
        { y: 0, rotationX: 0, opacity: 1, duration: 1.1, ease: "out", stagger: .08, overwrite: true, clearProps: "transform,opacity" }) }));
    // velocity skew on the lists
    const lists = $$("[data-skew]", screenEl);
    if (lists.length && isFull()) {
      const proxy = { s: 0 }, set = gsap.quickSetter(lists, "skewY", "deg"), clamp = gsap.utils.clamp(-5, 5);
      st.push(ScrollTrigger.create({ scroller: sc, onUpdate: self => {
        const s = clamp(self.getVelocity() / -280);
        if (Math.abs(s) > Math.abs(proxy.s)) { proxy.s = s; gsap.to(proxy, { s: 0, duration: .9, ease: "power3", overwrite: true, onUpdate: () => set(proxy.s) }); }
      } }));
    }
    // parallax: [data-parallax="-12"] moves by that many % over its pass through the screen
    $$("[data-parallax]", screenEl).forEach(el => {
      const amt = parseFloat(el.dataset.parallax) || 10;
      const tw = gsap.fromTo(el, { yPercent: -amt }, { yPercent: amt, ease: "none",
        scrollTrigger: { scroller: sc, trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: .6 } });
      st.push(tw.scrollTrigger);
    });
    // big chapter numeral drifts and fades, icon spins
    const num = $(".ch-num", screenEl), ico = $(".ch-icon", screenEl);
    if (num) { const tw = gsap.to(num, { yPercent: 45, autoAlpha: .2, ease: "none", scrollTrigger: { scroller: sc, start: 0, end: innerHeight * .6, scrub: .5 } }); st.push(tw.scrollTrigger); }
    if (ico) { const tw = gsap.to(ico, { rotate: 90, ease: "none", scrollTrigger: { scroller: sc, start: 0, end: innerHeight, scrub: .5 } }); st.push(tw.scrollTrigger); }
    scrollSets.set(screenEl, st);
  }

  // ================================================================== tactile 3D press
  const PRESSABLE = ".vrow, .vfeat, .feature, .row, .eprow, .ctl, .round, .begin";
  let pressed = null;
  function press(e) {
    if (LITE) return;
    const el = e.target.closest(PRESSABLE); if (!el) return;
    pressed = el;
    const r = el.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5;
    const big = r.width > innerWidth * .5;
    gsap.to(el, { rotationY: dx * (big ? 7 : 14), rotationX: -dy * (big ? 7 : 14), scale: .965, transformPerspective: 900, duration: .28, ease: "power2.out", overwrite: "auto" });
  }
  function release() {
    if (!pressed) return;
    gsap.to(pressed, { rotationX: 0, rotationY: 0, scale: 1, duration: 1.1, ease: "elastic.out(1, .42)", overwrite: "auto", clearProps: "transform" });
    pressed = null;
  }
  addEventListener("pointerdown", press, { passive: true });
  addEventListener("pointerup", release, { passive: true });
  addEventListener("pointercancel", release, { passive: true });

  // ================================================================== ambient glow behind the player
  const amb = $("#ambient");
  let ambSide = 0;
  function ambient(videoId) {
    if (!amb || !isFull() || !videoId) return;
    const imgs = $$("img", amb), next = imgs[ambSide ^ 1], cur = imgs[ambSide];
    next.onload = () => { gsap.to(next, { autoAlpha: 1, duration: 1.4, ease: "power1.inOut" }); gsap.to(cur, { autoAlpha: 0, duration: 1.4, ease: "power1.inOut" }); };
    next.src = `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
    ambSide ^= 1;
  }
  const ambTw = amb && isFull() ? gsap.to(amb, { scale: 1.12, duration: 6, ease: "sine.inOut", yoyo: true, repeat: -1 }) : null;

  // ================================================================== frame-rate watchdog (effects: "auto")
  if (wanted === "auto" && !OFF && TIER !== "lite") {
    let frames = 0, t0 = performance.now(), slow = 0;
    const startAt = performance.now() + 6000;               // ignore the first seconds (loading)
    (function tick(t) {
      if (TIER === "lite") return;
      requestAnimationFrame(tick);
      if (t < startAt || document.hidden) { frames = 0; t0 = t; return; }
      frames++;
      if (t - t0 < 5000) return;
      const fps = frames * 1000 / (t - t0); frames = 0; t0 = t;
      slow = fps < 40 ? slow + 1 : 0;
      if (slow >= 2) {                                       // two slow windows in a row: step down
        slow = 0;
        const next = TIER === "full" ? "balanced" : "lite";
        console.info(`[FX] ${Math.round(fps)} fps on "${TIER}", switching to "${next}"`);
        html.classList.replace("fx-" + TIER, "fx-" + next);
        TIER = next; LITE = TIER === "lite"; store.set("fxTier3", TIER);
        if (ambTw) ambTw.kill();
        if (LITE) field.kill(); else field.retune();
      }
    })(performance.now());
  }

  // ================================================================== idle-screen motion graphics
  function idleIntro(root) {
    if (LITE) return;
    gsap.fromTo($$(".hud i", root), { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1.1, ease: "back.out(1.8)", stagger: .09, delay: .35 });
    $$("[data-scramble]", root).forEach((el, i) => scramble(el, .4 + i * .1));
  }
  if (!LITE) {
    gsap.to(".begin", { y: -10, duration: 2.4, ease: "sine.inOut", yoyo: true, repeat: -1 });
    // corners breathe in and out like a viewfinder
    [[".hud .tl", 1, 1], [".hud .tr", -1, 1], [".hud .bl", 1, -1], [".hud .br", -1, -1]].forEach(([s, x, y]) =>
      gsap.to(s, { x: x * 6, y: y * 6, duration: 1.8, ease: "sine.inOut", yoyo: true, repeat: -1 }));
  }

  // ================================================================== intro (once, when the app loads)
  // Streams of light gather into one point → it ignites into the brand orb (shockwave + bloom) → the logo and name
  // resolve → the orb flies onto the "Touch to begin" button while the start screen appears around it.
  // Any touch skips to the landing. Never blocks the app: if anything goes wrong it removes itself after 12 s.
  function boot({ title = "", ur = "", onReveal = () => {}, landOn = () => null } = {}) {
    const el = $("#boot");
    if (!el || REDUCE || LITE || C.intro === false) { if (el) el.remove(); onReveal(); return Promise.resolve(); }
    el.classList.add("on");
    const snd = name => window.SFX && SFX.play(name);
    if (window.SFX) SFX.init();
    const cv = $(".b-canvas", el), orb = $(".b-orb", el), ring = $(".b-ring", el), bloom = $(".b-bloom", el);
    const mark = $(".b-mark", el), h = $("#bootTitle"), urEl = $("#bootUr"), kick = $(".b-kicker", el), rule = $(".b-rule", el), skip = $(".b-skip", el);
    h.textContent = title; urEl.textContent = ur;
    const chars = SplitText.create(h, { type: "chars" }).chars;

    // ---- particle streams (canvas)
    const g = cv.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, TIER === "full" ? 1.5 : 1);
    const W = innerWidth, Hh = innerHeight, cx = W / 2, cy = Hh * .4;
    cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const R = Math.hypot(W, Hh) * .62, N = { full: 420, balanced: 240, lite: 130 }[TIER];
    const cols = [A, A, A, A2, A2, HI, P];
    const parts = Array.from({ length: N }, () => ({
      a: Math.random() * Math.PI * 2, r0: R * (.35 + Math.random() * .75), spin: (Math.random() - .5) * 1.6,
      delay: Math.random() * .45, s: .5 + Math.random() * 1.4, c: cols[Math.floor(Math.random() * cols.length)], px: null, py: null }));
    const st = { p: 0 };
    let drawing = true;
    function draw() {
      if (!drawing) return;
      g.globalCompositeOperation = "destination-out"; g.fillStyle = "rgba(0,0,0,.22)"; g.fillRect(0, 0, W, Hh);   // trails
      g.globalCompositeOperation = "lighter"; g.lineCap = "round";
      for (const q of parts) {
        const t = Math.max(0, Math.min(1, (st.p - q.delay) / (1 - q.delay)));
        if (t <= 0) continue;
        const e = t * t * t, r = q.r0 * (1 - e) + 2, ang = q.a + q.spin * e;
        const x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r;
        const al = Math.min(1, t * 3) * (t > .94 ? (1 - t) / .06 : 1);
        if (q.px !== null) {
          g.strokeStyle = `rgba(${q.c},${al * .85})`; g.lineWidth = q.s;
          g.beginPath(); g.moveTo(q.px, q.py); g.lineTo(x, y); g.stroke();
        }
        q.px = x; q.py = y;
      }
      // the gathering point glows brighter as the light arrives
      const k = Math.pow(st.p, 2.2), gr = g.createRadialGradient(cx, cy, 0, cx, cy, 30 + 90 * k);
      gr.addColorStop(0, `rgba(${HI},${.25 + .6 * k})`); gr.addColorStop(1, `rgba(${A},0)`);
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 30 + 90 * k, 0, Math.PI * 2); g.fill();
    }
    gsap.ticker.add(draw);

    let finished, exiting = false;
    const done = new Promise(r => finished = r);
    const cleanup = () => { drawing = false; gsap.ticker.remove(draw); el.remove(); finished(); };

    const tl = gsap.timeline();
    tl.call(snd, ["swell"], .05)
      .fromTo(skip, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, .6)
      .to(st, { p: 1, duration: 2.1, ease: "none" }, .1)
      .addLabel("hit", 2.05)
      .call(snd, ["impact"], "hit")
      .set([orb, ring], { visibility: "visible" }, "hit")
      .fromTo(orb, { scale: .05 }, { scale: 1, duration: 1.1, ease: "expo.out" }, "hit")
      .fromTo(ring, { scale: .2, autoAlpha: 1 }, { scale: 3.4, autoAlpha: 0, duration: 1.5, ease: "expo.out" }, "hit")
      .fromTo(bloom, { autoAlpha: 1 }, { autoAlpha: 0, duration: 1.3, ease: "power2.out" }, "hit")
      .to(cv, { autoAlpha: 0, duration: .9 }, "hit+=.15")
      .fromTo(mark, { scale: 0, rotate: -120 }, { scale: 1, rotate: 0, duration: 1, ease: "back.out(1.7)" }, "hit+=.2")
      .addLabel("title", "hit+=.4")
      .call(snd, ["logo"], "title")
      .fromTo(kick, { autoAlpha: 0, letterSpacing: ".9em" }, { autoAlpha: 1, letterSpacing: ".4em", duration: 1.4, ease: "expo.out" }, "title")
      .fromTo(chars, { autoAlpha: 0, yPercent: 40, filter: "blur(12px)" },
        { autoAlpha: 1, yPercent: 0, filter: "blur(0px)", duration: 1, ease: "out", stagger: { each: .035, from: "center" } }, "title+=.1")
      .to(rule, { scaleX: 1, duration: 1.1, ease: "expo.inOut" }, "title+=.35")
      .fromTo(urEl, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: .9, ease: "out" }, "title+=.6")
      .call(exit, null, "title+=2.1");
    if (LITE) tl.timeScale(1.25);

    // ---- landing: the orb flies onto the start button as the start screen appears
    function exit(skipped = false) {
      if (exiting) return; exiting = true;
      tl.pause();
      if (skipped && window.SFX) SFX.hush(.3);
      try { onReveal(); } catch (e) { console.error(e); }
      const target = landOn();                                   // the start button's glowing core
      const o = orb.getBoundingClientRect();
      const x2 = tl.time() >= tl.labels.hit && target ? target.getBoundingClientRect() : null;
      const out = gsap.timeline({ onComplete: cleanup });
      out.to([kick, h, rule, urEl, skip], { autoAlpha: 0, y: -16, duration: .45, ease: "power2.in", stagger: .03 }, 0)
         .to(cv, { autoAlpha: 0, duration: .3 }, 0)
         .to(el, { backgroundColor: "rgba(0,0,0,0)", duration: .9, ease: "power1.inOut" }, .15);
      if (x2 && x2.width) {
        snd("land");
        out.to(orb, { x: (x2.left + x2.width / 2) - (o.left + o.width / 2), y: (x2.top + x2.height / 2) - (o.top + o.height / 2),
                      scale: x2.width / o.width, duration: 1, ease: "expo.inOut" }, .1)
           .to(mark, { autoAlpha: 0, scale: .5, duration: .4 }, .3)
           .to(orb, { autoAlpha: 0, duration: .35 }, 1.05);
      } else {
        out.to([orb, ring], { autoAlpha: 0, scale: 1.4, duration: .5 }, 0);
      }
    }
    el.addEventListener("pointerdown", () => exit(true), { once: true });
    setTimeout(() => { if (document.body.contains(el)) { try { onReveal(); } catch {} cleanup(); } }, 12000);
    return done;
  }

  // ================================================================== start-screen typography
  // Thin lines: letters blur in, then a font-weight wave rolls through them (Geist is a variable font).
  // Bold word: wipes in from the left, then a light sweeps along its outline. Cycling word: blurs in, then melts from word to word.
  const splitThin = el => el._split || (el._split = SplitText.create(el, { type: "chars", charsClass: "ch" }));
  function headline(head) {
    head.classList.remove("lit");
    if (LITE) { head.classList.add("lit"); gsap.fromTo(head, { autoAlpha: 0 }, { autoAlpha: 1, duration: .6, delay: .1, ease: "power1.out", clearProps: "opacity,visibility" }); return; }
    const thins = $$(".thin .t", head), bold = $(".bold", head), cyc = $(".cycle", head);
    const tl = gsap.timeline({ delay: .15, onComplete: () => head.classList.add("lit") });
    thins.forEach((t, i) => {
      const ch = splitThin(t).chars; gsap.set(ch, { "--wg": 300 });
      tl.fromTo(ch, { autoAlpha: 0, yPercent: 70, filter: "blur(14px)" },
        { autoAlpha: 1, yPercent: 0, filter: "blur(0px)", duration: 1, ease: "out", stagger: .035, clearProps: "filter,transform" }, i * .12);
    });
    if (bold) tl.fromTo(bold, { autoAlpha: 0, clipPath: "inset(-10% 100% -10% 0%)", filter: "blur(8px)" },
        { autoAlpha: 1, clipPath: "inset(-10% 0% -10% 0%)", filter: "blur(0px)", duration: 1.3, ease: "expo.inOut", clearProps: "clipPath,filter" }, .3);
    if (cyc) tl.fromTo(cyc, { autoAlpha: 0, yPercent: 30, filter: "blur(22px)" },
        { autoAlpha: 1, yPercent: 0, filter: "blur(0px)", duration: 1.1, ease: "out", clearProps: "filter,transform" }, .7)
;
    tl.add(() => weightWave(head), 1.6);
  }
  function weightWave(head) {
    if (!isFull()) return;
    $$(".thin .t", head).forEach((t, i) => t._split && gsap.to(t._split.chars, {
      "--wg": 700, duration: .45, ease: "sine.inOut", yoyo: true, repeat: 1, stagger: .055, delay: i * .25, overwrite: true }));
  }
  // The cycling word melts out (blur + rise) and the next one settles in. Clean on purpose: no symbol scrambling.
  function glitchTo(el, text) {
    el.dataset.text = text;
    gsap.killTweensOf(el);
    if (el.textContent === text) { gsap.set(el, { clearProps: "opacity,visibility,transform,filter" }); return; }
    if (LITE) {                                        // plain crossfade: opacity only, no blur
      gsap.timeline().to(el, { autoAlpha: 0, duration: .25, ease: "power1.in" })
        .add(() => { el.textContent = text; })
        .to(el, { autoAlpha: 1, duration: .4, ease: "power1.out", clearProps: "opacity,visibility" });
      return;
    }
    gsap.timeline()
      .to(el, { autoAlpha: 0, yPercent: -18, filter: "blur(14px)", duration: .4, ease: "power2.in" })
      .add(() => { el.textContent = text; })
      .fromTo(el, { autoAlpha: 0, yPercent: 18, filter: "blur(14px)" },
        { autoAlpha: 1, yPercent: 0, filter: "blur(0px)", duration: .75, ease: "out", clearProps: "filter,transform" });
  }


  return { SIMPLE, get LITE() { return LITE; }, get tier() { return TIER; }, field, curtain, portal, slide, shockReveal, splitReveal, scramble, countUp, scrollFx, ambient, idleIntro,
           boot, headline, weightWave, glitchTo };
})();
