/* AI Learning Corner — sound design, made on the fly with the Web Audio API (no sound files to download).
   Everything runs through a soft reverb and a limiter and sits low in the mix: this is a library.
   Turn sounds off with `sounds: false` in config.js, or change `soundVolume` (0 to 1).
   Browsers only allow sound after the first touch; the standee launcher starts Edge with
   --autoplay-policy=no-user-gesture-required, so on the standee the intro sound plays straight away. */
window.SFX = (() => {
  "use strict";
  const C = window.STANDEE_CONFIG || {};
  const ENABLED = C.sounds !== false;
  let ctx = null, out = null, verb = null, introBus = null, noiseBuf = null;

  function init() {
    if (!ENABLED) return null;
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -18; limiter.knee.value = 12; limiter.ratio.value = 8; limiter.attack.value = .003; limiter.release.value = .25;
        out = ctx.createGain(); out.gain.value = Math.max(0, Math.min(1, C.soundVolume ?? .35));
        out.connect(limiter); limiter.connect(ctx.destination);
        // reverb: a generated 2.6 s room tail, mixed in quietly
        const len = Math.round(ctx.sampleRate * 2.6), ir = ctx.createBuffer(2, len, ctx.sampleRate);
        for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
        const conv = ctx.createConvolver(); conv.buffer = ir;
        verb = ctx.createGain(); verb.gain.value = .55; verb.connect(conv); conv.connect(out);
        introBus = ctx.createGain(); introBus.connect(out);
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const n = noiseBuf.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
      } catch { ctx = null; return null; }
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }
  addEventListener("pointerdown", init, { capture: true, passive: true });
  const live = () => ctx && ctx.state === "running";

  // envelope: soft attack, hold, smooth release (all exponential, so nothing clicks)
  function env(g, s, v, a, d) {
    g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(v, s + a); g.gain.exponentialRampToValueAtTime(.0001, s + d);
  }
  function route(node, bus, send) {
    node.connect(bus || out);
    if (send) { const sg = ctx.createGain(); sg.gain.value = send; node.connect(sg); sg.connect(verb); }
  }
  function osc({ type = "sine", f = 440, f2 = f, t = 0, d = .3, v = .05, a = .01, bus, send = .3, detune = 0 }) {
    const s = ctx.currentTime + t, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.detune.value = detune;
    o.frequency.setValueAtTime(f, s); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, s + d * .9);
    env(g, s, v, a, d); o.connect(g); route(g, bus, send); o.start(s); o.stop(s + d + .1);
  }
  function noise({ t = 0, d = .5, v = .02, a = .05, f = 800, f2 = f, q = .7, type = "lowpass", bus, send = .4 }) {
    const s = ctx.currentTime + t, src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf; src.loop = true;
    fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, s); fl.frequency.exponentialRampToValueAtTime(f2, s + d);
    env(g, s, v, a, d); src.connect(fl); fl.connect(g); route(g, bus, send); src.start(s); src.stop(s + d + .1);
  }

  const S = {
    // ---------- touches: short, soft, rounded
    tap()   { osc({ f: 1046.5, d: .16, v: .035, a: .003, send: .25 }); osc({ f: 2093, d: .08, v: .008, a: .002, send: .2 }); },
    open()  { osc({ f: 659.25, d: .3, v: .035, a: .004 }); osc({ f: 987.77, d: .45, v: .03, a: .004, t: .07 }); },
    back()  { osc({ f: 783.99, f2: 587.33, d: .28, v: .03, a: .004 }); },
    begin() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => osc({ f, d: 1.4, v: .02, a: .03, t: i * .035, send: .6 }));
              noise({ d: .9, v: .012, a: .2, f: 400, f2: 3000, send: .5 }); },
    // ---------- intro, in step with the animation in js/fx.js (boot)
    swell(d = 2.1) {   // pad + airy riser while the particles gather
      const B = introBus;
      [110, 164.81, 220].forEach((f, i) => osc({ f, d: d + .7, v: .022, a: d * .9, detune: i === 2 ? 6 : -4, bus: B, send: .7 }));
      noise({ d: d + .25, v: .018, a: d * .95, f: 250, f2: 3200, q: 1.2, bus: B, send: .6 });
    },
    impact() {         // the particles meet: a deep soft hit and a breath of air
      osc({ f: 72, f2: 36, d: 1.6, v: .2, a: .006, bus: introBus, send: .25 });
      noise({ d: 1.1, v: .03, a: .008, f: 1400, f2: 180, bus: introBus, send: .9 });
    },
    logo() {           // warm A-major chord as the name appears
      [220, 329.63, 440, 554.37, 659.25].forEach((f, i) => {
        osc({ f, d: 3.4, v: .022, a: .08, t: i * .045, bus: introBus, send: .8 });
        osc({ type: "triangle", f: f * 2, d: 1.6, v: .004, a: .05, t: i * .045, bus: introBus, send: .9 });
      });
    },
    land() {           // the orb settles onto the start button
      osc({ f: 880, f2: 440, d: .5, v: .02, a: .01, send: .7 }); osc({ f: 110, f2: 82, d: .7, v: .06, a: .01, send: .3 });
    },
  };

  return {
    init,
    play(name, ...args) { if (!ENABLED || !S[name]) return; if (!ctx) init(); if (!live()) return; try { S[name](...args); } catch {} },
    // fade out whatever the intro is still playing (used when the intro is skipped)
    hush(sec = .35) { if (!live() || !introBus) return; const s = ctx.currentTime; introBus.gain.cancelScheduledValues(s);
      introBus.gain.setValueAtTime(introBus.gain.value, s); introBus.gain.linearRampToValueAtTime(0, s + sec); },
  };
})();
