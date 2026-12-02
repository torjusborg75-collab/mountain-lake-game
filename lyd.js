// All sound is synthesised here (no files): soft mallet notes, water, wood and wind.
(() => {
"use strict";
window.Lyd = { make(muted, rnd) {
  let ac, out, wet, white, brown, lapT, paused = false;
  function audio() {
    if (muted()) { if (ac && ac.state === "running") ac.suspend(); return null; }
    try {
      if (!ac) build();
      if (ac.state === "suspended" && !paused) ac.resume();
      return ac;
    } catch (e) { return null; }
  }
  function build() {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor(), soft = ac.createBiquadFilter();
    comp.threshold.value = -18; comp.ratio.value = 3; soft.type = "lowpass"; soft.frequency.value = 6500;
    out = ac.createGain(); out.gain.value = .85; out.connect(soft).connect(comp).connect(ac.destination);
    // a short, dark room echo
    const len = Math.floor(ac.sampleRate * 1.3), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let v = 0; for (let i = 0; i < len; i++) { v += ((rnd() * 2 - 1) - v) * .35; d[i] = v * Math.pow(1 - i / len, 3); } }
    const conv = ac.createConvolver(), back = ac.createGain(); conv.buffer = ir; back.gain.value = .32; wet = ac.createGain(); wet.connect(conv).connect(back).connect(out);
    white = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); brown = ac.createBuffer(1, ac.sampleRate * 6, ac.sampleRate);
    const w = white.getChannelData(0); for (let i = 0; i < w.length; i++) w[i] = rnd() * 2 - 1;
    const b = brown.getChannelData(0); let v = 0; for (let i = 0; i < b.length; i++) { v = (v + (rnd() * 2 - 1) * .02) / 1.02; b[i] = v * 3.2; }
    const edge = 4000; for (let i = 0; i < edge; i++) { const k = i / edge; b[i] *= k; b[b.length - 1 - i] *= k; }
    // quiet lake air
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = brown; src.loop = true; f.type = "lowpass"; f.frequency.value = 420; g.gain.value = .05;
    src.connect(f).connect(g).connect(out); src.start();
    clearInterval(lapT); lapT = setInterval(() => { if (ac.state === "running" && rnd() < .6) noise({ f: 380 + rnd() * 320, to: 220, d: .5 + rnd() * .5, vol: .018 + rnd() * .02, a: .18, q: .8, send: .4 }); }, 1400);
  }
  // one sine partial with a soft attack
  function tone(f, { d = .3, vol = .1, when = 0, to, a = .006, send = .25 } = {}) {
    if (!audio()) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + when;
    o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d);
    o.connect(g).connect(out); if (send) { const s = ac.createGain(); s.gain.value = send; g.connect(s).connect(wet); }
    o.start(t); o.stop(t + a + d + .05);
  }
  function noise({ f = 1000, to = f * .5, d = .3, vol = .1, q = 1, when = 0, a = .012, type = "bandpass", send = .2 }) {
    if (!audio()) return;
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + when;
    s.buffer = white; s.loop = true; b.type = type; b.Q.value = q;
    b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + a + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d);
    s.connect(b).connect(g).connect(out); if (send) { const w = ac.createGain(); w.gain.value = send; g.connect(w).connect(wet); }
    s.start(t, rnd()); s.stop(t + a + d + .05);
  }
  // wooden mallet (marimba-like)
  function mallet(f, when = 0, vol = .14, d = .55) {
    tone(f, { when, vol, d }); tone(f * 3.93, { when, vol: vol * .16, d: d * .18, send: .1 }); tone(f * 2, { when, vol: vol * .1, d: d * .5 });
    noise({ f: Math.min(5000, f * 5), d: .02, vol: vol * .18, q: 1.5, when, a: .002, send: 0 });
  }
  const droplet = (f, when, vol = .06) => tone(f, { to: f * 1.9, d: .07, vol, when, a: .004, send: .5 });
  const knock = (f, vol = .1, when = 0) => { tone(f, { to: f * .7, d: .06, vol, when, a: .002, send: .1 }); noise({ f: f * 4, d: .018, vol: vol * .5, q: 2, when, a: .001, send: 0 }); };
  function splashAt(big, when = 0) {
    noise({ f: 1600 * (big ? 1 : 1.2), to: 320, d: big ? .55 : .28, vol: big ? .22 : .11, q: .6, when });
    noise({ f: 280, to: 90, d: big ? .35 : .18, vol: big ? .2 : .09, type: "lowpass", when });
    for (let i = 0, n = big ? 7 : 3; i < n; i++) droplet(500 + rnd() * 900, when + .08 + rnd() * (big ? .5 : .25), .018 + rnd() * .03);
  }
  const N = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5];   // C major pentatonic
  const SFX = {
    cast: () => { noise({ f: 500, to: 2600, d: .28, vol: .09, q: 1.4, a: .09 }); for (let i = 0; i < 5; i++) knock(1300 + rnd() * 300, .025, .05 + i * .045); },
    plop: () => { tone(380, { to: 130, d: .12, vol: .16 }); splashAt(false, .02); },
    nibble: () => { tone(300, { to: 190, d: .08, vol: .13 }); droplet(620, .05, .05); },
    bite: () => { tone(260, { to: 80, d: .18, vol: .22 }); splashAt(true); mallet(N[3], 0, .17, .3); mallet(N[5], .09, .19, .45); },
    hook: () => { tone(150, { to: 70, d: .22, vol: .2 }); noise({ f: 900, to: 300, d: .16, vol: .12 }); knock(520, .1); },
    click: t => knock(620 + t * 520 + rnd() * 40, .045),
    strain: () => { tone(190 + rnd() * 30, { to: 250, d: .09, vol: .05, a: .03 }); noise({ f: 2200, d: .05, vol: .025, q: 6 }); },
    warn: () => { tone(220, { to: 330, d: .25, vol: .13, a: .05 }); knock(420, .08); },
    splash: () => splashAt(true),
    snap: () => { noise({ f: 4200, to: 900, d: .07, vol: .26, q: 1.2, a: .001 }); tone(900, { to: 110, d: .28, vol: .12 }); },
    lose: () => { mallet(N[2] / 2, 0, .12, .4); mallet(N[0] / 2, .2, .12, .6); },
    coin: () => [0, 1, 2, 3].forEach(i => mallet(N[4 + i] , i * .055, .075, .25)),
    tap: () => knock(480, .09),
    step: () => noise({ f: 240 + rnd() * 80, to: 120, d: .07, vol: .08, type: "lowpass", send: 0 }),
    win: r => { N.slice(0, 4 + Math.min(r, 4)).forEach((f, i) => mallet(f, i * .09, .13, .6)); if (r > 1) [N[0], N[2], N[3]].forEach(f => tone(f / 2, { d: 1.2, vol: .05, a: .12, when: .25, send: .6 })); },
    chime: () => { mallet(N[5], 0, .09, .5); mallet(N[7], .11, .09, .7); },
    bird: () => { const f = 2100 + rnd() * 600; [0, .16].forEach((w, i) => tone(f * (i ? .86 : 1), { to: f * (i ? 1 : 1.18), d: .1, vol: .012, when: w, a: .03, send: .9 })); },
    cricket: () => [0, .07, .14].forEach(w => tone(3900, { d: .035, vol: .005, when: w, a: .01, send: .4 }))
  };
  return { audio, SFX, pause(v) { paused = v; if (ac) v ? ac.suspend() : audio(); } };
} };
})();
