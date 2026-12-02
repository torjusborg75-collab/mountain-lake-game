// Spillet: lyd, scene, skygger i vannet, kast, napp og kamp. Menyene ligger i meny.js.
window.MountainPoki.ready.then(function () {
"use strict";
const V = window.FV, $ = id => document.getElementById(id), KEY = "fjellvannet-v3", rnd = Math.random;
let S = V.fresh();
try {
  const o = JSON.parse(localStorage.getItem(KEY));
  if (o && o.tal && o.book) S = Object.assign(S, o, { tal: Object.assign(S.tal, o.tal), gear: Object.assign(S.gear, o.gear), stats: Object.assign(S.stats, o.stats) });
  if (S.stats.caught && o?.stats?.totalKg == null) S.stats.partialWeight = true;
} catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const nf = n => Math.round(n).toLocaleString("en-US");
const kgf = k => k < 1 ? Math.round(k * 1000) + " g" : k.toFixed(1) + " kg";
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- lyd ---------- */
const LYD = Lyd.make(() => S.mute, rnd), { audio, SFX } = LYD;
const buzz = ms => { try { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(ms); } catch (e) {} };

/* ---------- scene ---------- */
const Poki = window.MountainPoki;
const app = $("app"), scene = $("scene"), cv = $("cv"), g = cv.getContext("2d");
let wide;
function fit() {
  const w = app.clientWidth, h = app.clientHeight;
  wide = w > h;
  const sw = wide ? 1600 : 810, sh = wide ? 900 : 1440;
  const k = Math.max(w / sw, h / sh);
  Object.assign(scene.style, { width: sw * k + "px", height: sh * k + "px", left: (w - sw * k) / 2 + "px", top: (h - sh * k) / 2 + "px" });
  Object.assign(cv.style, { width: 810 * k + "px", height: 1440 * k + "px", left: (wide ? 395 * k : 0) + "px", top: (wide ? -310 * k : 0) + "px" });
}
addEventListener("resize", fit); new ResizeObserver(fit).observe(app); fit();

// hvor i vannet man kan kaste, per fiskeplass: [x1, y1, x2, y2]
const ZONES = {
  brygge: [[460, 712, 690, 862], [150, 802, 262, 862]],
  vik: [[165, 730, 290, 858], [468, 730, 640, 858], [292, 714, 466, 742]],
  bat: [[115, 718, 290, 858], [292, 712, 466, 742], [468, 718, 695, 858]]
};
// figuren: hendene (der stanga holdes) og stangtuppen per stilling. Samme tall som grafikk/scene_forgrunn.py
const POSE = { rolig: { hand: [410, 811], tip: [602, 668] }, kast: { hand: [388, 756], tip: [612, 548] }, dra: { hand: [402, 782], tip: [528, 548] },
  gaa1: { hand: [403, 816], tip: [500, 606] }, gaa2: { hand: [402, 816], tip: [502, 612] } };
const FIGBOX = [170, 620, 470, 580];
const AXIS = 342;            // midt på kroppen i figurbildet; speiles rundt denne når fisken er til venstre
let face = 1;
let find = null, findT = 35, frenzyT = 170, sky = "";
/* ---------- hvor figuren står (verdenskoordinater, samme kamera som renderen) ---------- */
const CAM = [.1, -2.4, 3.7], SP = Math.sin(3.5 * Math.PI / 180), CP = Math.cos(3.5 * Math.PI / 180), FPX = 1440 * 29 / 36, CY = 720 - .055 * 1440;
const HOME = [-.35, 8.25];
// gåfelt per plass: [x1, x2, y1, y2]. Robåten har ikke noe.
const WALK = { brygge: [-.85, -.2, 5.7, 8.3], vik: [-1.5, .2, 5.9, 8.35] };
const gz = () => place() === "bat" ? .09 : .45;
function proj(x, y, z = gz()) {
  const vx = x - CAM[0], vy = y - CAM[1], vz = z - CAM[2], d = vy * CP - vz * SP;
  return { x: 405 + FPX * vx / d, y: CY - FPX * (vy * SP + vz * CP) / d, d };
}
function ground(sx, sy) {
  const a = (sx - 405) / FPX, b = (CY - sy) / FPX, dz = -SP + b * CP, t = (gz() - CAM[2]) / dz;
  return t > 0 ? [CAM[0] + a * t, CAM[1] + (CP + b * SP) * t] : null;
}
let fig = [...HOME], walkTo = null, walkT = 0;
// figurspriten er tegnet på hjemmeplassen; flytt og skaler den dit figuren står
function figXform() { const a = proj(...HOME), b = proj(...fig); return { a, b, k: a.d / b.d }; }
function tryWalk(x, y) {
  const W = WALK[place()]; if (!W || y < 895) return false;
  const p = ground(x, y); if (!p || p[0] < W[0] - .6 || p[0] > W[1] + .6 || p[1] < W[2] - .5 || p[1] > W[3] + .3) return false;
  walkTo = [clamp(p[0], W[0], W[1]), clamp(p[1], W[2], W[3])]; walkT = 0; S.walked = true; say("");
  const q = proj(...walkTo); rings.push({ x: q.x, y: q.y, r: 14, a: .8 });
  return true;
}
function updateWalk(dt) {
  if (!walkTo) return;
  const dx = walkTo[0] - fig[0], dy = walkTo[1] - fig[1], d = Math.hypot(dx, dy), step = 1.5 * dt;
  if (d <= step) { fig = walkTo; walkTo = null; return; }
  fig = [fig[0] + dx / d * step, fig[1] + dy / d * step];
  const before = Math.floor(walkT / .24); walkT += dt;
  if (Math.floor(walkT / .24) !== before) SFX.step();   // skritt
}
const imgs = {};
const img = src => imgs[src] || (imgs[src] = Object.assign(new Image(), { src }));
const place = () => V.PLACES[S.place].id;
const zones = () => ZONES[place()];
const depth = y => .62 + clamp((y - 710) / 150, 0, 1) * .55;
function clampZone(x, y) {
  let best, bd = 1e9;
  for (const [a, b, c, d] of zones()) { const px = clamp(x, a, c), py = clamp(y, b, d), q = (px - x) ** 2 + (py - y) ** 2; if (q < bd) { bd = q; best = [px, py]; } }
  return best;
}
function randomIn(r) { const z = r || zones()[Math.floor(rnd() * zones().length)]; return [lerp(z[0], z[2], rnd()), lerp(z[1], z[3], rnd())]; }
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, (ay - by) * 1.8);

let bgKey = "", bgTop = $("bgA"), bgLow = $("bgB"), figNow = "dag", figOld = "dag", figMix = 1;
function setScene(ph) {
  const key = place() + "-" + ph + (wide ? "-wide" : "");
  if (key === bgKey) return;
  const moved = !bgKey || bgKey.split("-")[0] !== place();
  bgKey = key;
  const next = bgLow; next.onload = () => { if (bgKey !== key) return; next.classList.add("on"); next.style.zIndex = 0; bgTop.classList.remove("on"); [bgTop, bgLow] = [next, bgTop]; };
  next.src = "img/" + key + ".jpg";
  $("cv").style.zIndex = 1;
  if (ph !== figNow) { figOld = figNow; figNow = ph; figMix = moved ? 1 : 0; }
}

/* ---------- tilstand ---------- */
let mode = "idle", t = 0, w = null, reel = null, hooked = null, hold = false, bob = [500, 800], from = [0, 0];
let aimedCast = false;
let shadows = [], spawnT = 0, rings = [], drops = [], texts = [], leap = null, shake = 0, clickT = 0, creakT = 0, msgT = 0, msgKey = "", poseT = 0;
const flies = Array.from({ length: 24 }, () => ({ x: rnd() * 810, y: 620 + rnd() * 560, p: rnd() * 7 }));
const ui = { open: () => false };
let started = false, adPaused = false;
function syncPlay() {
  Poki.playing(started && !adPaused && !document.hidden && !ui.open() && mode !== "result");
}
function beginPlay() { started = true; syncPlay(); }
function pauseAd(value) {
  adPaused = value;
  app.inert = value;
  release();
  LYD.pause(value || document.hidden);
  syncPlay();
}      // meny.js fyller inn

function say(text, cls = "", sec = 2.4) {
  const m = $("msg"); msgT = text ? sec : 0;
  if (!text) { m.innerHTML = ""; msgKey = ""; return; }
  if (msgKey === text) return;
  msgKey = text; m.innerHTML = "<span></span>"; m.firstChild.textContent = text; m.firstChild.className = cls;
}
function button(label, icon = "rod", cls = "", accessible = label) {
  $("castTx").textContent = label; $("castIc").setAttribute("href", "#" + icon);
  const b = $("cast"); if (b.getAttribute("aria-label") !== accessible) b.setAttribute("aria-label", accessible); b.classList.remove("calm", "hold", "now"); if (cls) b.classList.add(cls);
}
function setMode(m) {
  mode = m; t = 0;
  app.classList.toggle("busy", m !== "idle");
  app.classList.toggle("fighting", m === "fight");
  $("fight").hidden = m !== "fight";
  if (m === "idle") button("CAST");
  if (m === "fly") button("", "wait", "calm", "Fishing rod");
  syncPlay();
  if (m !== "fight") $("vign").style.opacity = 0;
}
function splash(x, y, n = 14, power = 1) {
  for (let i = 0; i < n; i++) drops.push({ x, y, vx: (rnd() - .5) * 220 * power, vy: (-90 - rnd() * 240) * power, a: 1, s: 3 + rnd() * 4 });
  rings.push({ x, y, r: 8, a: .9 });
}
const float = (x, y, text, color = "#fff") => texts.push({ x, y, text, color, a: 1.4 });

/* ---------- skyggene ---------- */
function length(c, y) { const big = c.tease || c.f.id === "konge"; return (big ? 175 : (34 + Math.min(c.f.str, 4.5) * 17 + c.size * 14) * (c.giant ? 1.45 : 1)) * depth(y); }
function addShadow(near) {
  const c = V.spawn(S, rnd, shadows.map(s => s.c));
  const zi = Math.floor(rnd() * zones().length), z = zones()[zi];
  let [x, y] = near ? clampZone(near[0] + (rnd() < .5 ? -1 : 1) * 130, near[1] + (rnd() - .5) * 60) : randomIn(z);
  const [tx, ty] = randomIn(z);
  const s = { c, x, y, tx, ty, z, a: Math.atan2(ty - y, tx - x), alpha: 0, life: c.tease ? 14 : 25 + rnd() * 25, state: "swim", phase: rnd() * 7 };
  shadows.push(s); return s;
}
function flee(s) { s.state = "flee"; s.a = Math.atan2(s.y - bob[1] + 1, s.x - bob[0] + 1); splash(s.x, s.y, 5, .5); }
function resetWater() { shadows = []; addShadow(); addShadow(); addShadow(); }
function moveTo(s, x, y, speed, dt) {
  const dx = x - s.x, dy = y - s.y, d = Math.hypot(dx, dy);
  if (d < 2) return true;
  const turn = Math.atan2(dy, dx), diff = Math.atan2(Math.sin(turn - s.a), Math.cos(turn - s.a));
  s.a += diff * Math.min(1, dt * 5);
  const k = Math.min(1, speed * dt / d); s.x += dx * k; s.y += dy * k; return false;
}
function updateShadows(dt) {
  const rush = S.frenzy > 0;
  if ((spawnT -= dt) <= 0 && shadows.filter(s => s.state !== "flee").length < (rush ? 6 : 3)) { addShadow(); spawnT = rush ? .5 : 2.2; }
  for (const s of shadows) {
    s.phase += dt * (s.state === "swim" ? 4 : s.state === "flee" ? 16 : 7);
    const going = s.state === "flee" || s.state === "gone";
    s.alpha = clamp(s.alpha + dt * (going ? -1.4 : .8), 0, 1);
    if (s.state === "swim") {
      if (moveTo(s, s.tx, s.ty, 24 * depth(s.y), dt)) [s.tx, s.ty] = randomIn(s.z);
      if ((s.life -= dt) <= 0) s.state = "gone";
    } else if (s.state === "flee") { s.x += Math.cos(s.a) * 220 * dt; s.y += Math.sin(s.a) * 80 * dt; }
  }
  shadows = shadows.filter(s => !((s.state === "flee" || s.state === "gone") && s.alpha <= 0));
}

/* ---------- hendelser ---------- */
function updateEvents(dt) {
  const id = V.weather(S);
  if (id !== sky) {
    if (sky && V.WEATHER[id].txt) { ui.toast && ui.toast(V.WEATHER[id].txt, "star"); if (id === "nordlys") SFX.win(2); }
    sky = id;
  }
  const tx = id === "klart" ? V.phase(S.clock).n : V.WEATHER[id].n;   // ikonet viser tid på døgnet
  if ($("phTx").textContent !== tx) $("phTx").textContent = tx;
  if (S.frenzy > 0) { S.frenzy = Math.max(0, S.frenzy - (mode === "fight" || mode === "bite" ? 0 : dt)); if (!S.frenzy) say("The fish frenzy ended.", "", 2); }
  else if (S.stats.caught >= 6 && (frenzyT -= dt) <= 0 && mode === "idle") {
    frenzyT = 190 + rnd() * 130; S.frenzy = 40; spawnT = 0; say("Fish frenzy!", "good", 3); SFX.win(3); buzz([60, 40, 60]);
  }
  const rush = $("rush"); rush.hidden = !(S.frenzy > 0); if (S.frenzy > 0) rush.textContent = "Fish frenzy ×" + String(V.FRENZY_MULT) + " · " + Math.ceil(S.frenzy) + " s";
  if (find) {
    find.age += dt; if (mode !== "fly") find.life -= dt;
    if (find.life <= 0) find = null;
  } else if (S.stats.caught >= 3 && (findT -= dt) <= 0) spawnFind();
}
function spawnFind(kind) {
  const [x, y] = randomIn(); findT = 55 + rnd() * 60;
  find = { kind: kind || (rnd() < .55 ? "kiste" : "flaske"), x, y: Math.max(740, y), age: 0, life: 22 };
  splash(find.x, find.y, 8, .5); SFX.chime();

}
function takeFind() {
  const f = find, r = V.openFind(S, f.kind); find = null;
  splash(f.x, f.y, 24, 1.1); SFX.coin(); SFX.win(2); buzz([50, 40, 90]);
  float(f.x, f.y - 50, "+" + nf(r.coins), "#ffdc6b");
  setMode("idle"); say(r.note || "An old chest!", "good", 3);
  ui.toast && ui.toast(`+${nf(r.coins)} coins, +${r.xp} XP` + (r.points ? " and 1 skill point" : ""), "coin");
  if (r.ups) ui.toast && ui.toast("Level up! Skill points earned.", "tree");
  save(); hud();
}

/* ---------- kast og napp ---------- */
function nearestShadow(x, y) {
  let fish = null, distance = Infinity;
  for (const s of shadows) {
    if (s.state !== "swim") continue;
    const d = dist(s.x, s.y, x, y) - length(s.c, s.y) * .28;
    if (d < distance) { distance = d; fish = s; }
  }
  return { fish, distance };
}
function autoSpot() {
  // Sample water independently of the shadows. Prefer ordinary nearby water.
  const initial = randomIn();
  if (rnd() < .17) return initial;
  for (let i = 0; i < 18; i++) {
    const spot = randomIn(), { distance } = nearestShadow(...spot);
    if (distance >= 85 && distance < 150 && (!find || dist(...spot, find.x, find.y) >= 90)) return spot;
  }
  return initial;
}
function cast(x, y) {
  if (mode !== "idle" || ui.open()) return;
  walkTo = null;
  aimedCast = x !== undefined;
  const findCast = aimedCast && find && dist(x, y, find.x, find.y) < 90;
  bob = aimedCast ? (findCast ? [find.x, find.y] : clampZone(x, y)) : autoSpot();
  aimedCast = aimedCast && (findCast || dist(x, y, ...bob) < 20);
  setMode("fly"); hooked = null; S.casts++; say(""); SFX.cast();
}
function landBob() {
  if (aimedCast && find && dist(bob[0], bob[1], find.x, find.y) < 90) return takeFind();
  setMode("wait"); SFX.plop(); splash(bob[0], bob[1], 8, .6);
  const { fish: best, distance: bd } = nearestShadow(...bob);
  w = { ph: "search", t: 3.5 + rnd() * 3, perfect: false, dip: 0 };
  if (aimedCast && best && bd < 14) { flee(best); say("That cast scared it off!", "bad"); w.t += 1; SFX.splash(); }
  else if (aimedCast && best && bd < 85) { hooked = best; w.perfect = true; w.t = .5; say("Perfect cast!", "good"); float(bob[0], bob[1] - 40, "+" + Math.round((V.perfectBonus(S) - 1) * 100) + "%", "#ffdc6b"); SFX.chime(); }
  else if (best && bd < 150) { hooked = best; w.t = .9; }
  else if (best && bd < 240) { hooked = best; w.t = 2.6 + rnd() * 2; }

  if (hooked) hooked.state = "notice";
  if (S.stats.caught < 2) say("Strike when the bobber goes under", "", 2.8);
}
function startCome() {
  if (!hooked) { hooked = shadows.find(s => s.state === "swim") || addShadow(bob); hooked.state = "notice"; }
  const c = hooked.c;
  w.ph = "come"; w.dur = w.t = 1.4 + c.f.r * .75 + rnd() * 1.7;
  w.speed = Math.max(18, Math.hypot(hooked.x - bob[0], hooked.y - bob[1]) / w.dur);
  w.side = hooked.x < bob[0] ? -1 : 1;
}
function updateWait(dt) {
  const s = hooked; w.t -= dt * (V.has(S, "hand", 6) ? 1.33 : 1) * (S.frenzy > 0 ? 1.8 : 1) * (sky === "regn" ? 1.35 : 1); w.dip = Math.max(0, w.dip - dt * 4);
  if (rnd() < dt * .5) rings.push({ x: bob[0], y: bob[1], r: 6, a: .35 });
  if (w.ph === "search") { if (w.t <= 0) startCome(); return; }
  const L = length(s.c, bob[1]);
  if (w.ph === "come") {
    moveTo(s, bob[0] + w.side * L * .75, bob[1] + 10, w.speed * 1.2, dt);
    if (w.t <= 0) { w.ph = "circle"; w.t = .6 + rnd() * 1.5; w.ang = w.side < 0 ? Math.PI : 0; }
  } else if (w.ph === "circle") {
    w.ang += dt * 1.9; moveTo(s, bob[0] + Math.cos(w.ang) * L * .8, bob[1] + Math.sin(w.ang) * L * .28 + 8, 110, dt);
    if (w.t <= 0) { w.ph = "nibble"; w.left = Math.floor(rnd() * (2 + Math.min(s.c.f.r, 2))); if (S.stats.caught === 1) w.left = 2; w.t = .8 + rnd() * .9; }
  } else if (w.ph === "nibble") {
    const dir = s.x < bob[0] ? -1 : 1, near = w.dip > .4 ? .42 : .72;
    moveTo(s, bob[0] + dir * L * near, bob[1] + 7, 130, dt); s.a = dir < 0 ? 0 : Math.PI;
    if (w.t <= 0) {
      if (w.left > 0) { w.left--; w.dip = 1; w.t = .75 + rnd() * 1.15; SFX.nibble(); buzz(25); rings.push({ x: bob[0], y: bob[1], r: 8, a: .8 }); }
      else bite();
    }
  }
}
function bite() {
  setMode("bite"); w.win = V.strikeWindow(S, hooked.c); say("");
  splash(bob[0], bob[1], 20, .9); SFX.bite(); buzz([90, 40, 140]); shake = .3;
}
function strike() {
  const c = hooked.c, perfect = t < .42;
  setMode("fight"); hooked.state = "fight";
  reel = V.fightStart(S, c, rnd, perfect); reel.perfect = perfect; from = [...bob];
  SFX.hook(); buzz(60); shake = .25; splash(bob[0], bob[1], 12);
  say(""); button("REEL", "hook", "hold");
  const big = c.tease || c.f.id === "konge";
  $("fName").textContent = big ? "Something HUGE!" : c.giant ? "A giant fish!" : c.v ? "Something shiny!" : c.f.r >= 3 ? "A powerful fish!" : c.f.r === 2 ? "A strong fish!" : c.f.str >= 1 ? "A good one!" : "A little fighter!";
  fightHud(false);
}
function lose(reason, sound = "lose") {
  const s = hooked; V.lose(S); SFX[sound](); if (s) flee(s);
  setMode("idle"); say(reason, "bad", 3.6); splash(bob[0], bob[1], 14); hooked = null; leap = null; save(); hud();
}
function press() {
  if (adPaused || ui.open() || document.hidden) return;
  beginPlay(); hold = true; $("cast").classList.add("down"); audio();
  if (mode === "idle") cast();
  else if (mode === "wait") {
    if (w.ph === "nibble") { if (hooked) flee(hooked); hooked = null; setMode("idle"); say("Too early!", "bad", 3); SFX.lose(); }
    else { if (hooked) hooked.state = "swim"; hooked = null; setMode("idle"); say(""); SFX.cast(); }
  } else if (mode === "bite") strike();
}
const release = () => { hold = false; $("cast").classList.remove("down"); };

function fightHud(danger) {
  const bar = $("fTen"); bar.style.width = clamp(reel.t, 0, 1) * 100 + "%";
  bar.parentNode.classList.toggle("hot", reel.t > .74);
  $("fight").classList.toggle("danger", danger);
  const hint = danger ? "LET GO" : S.stats.caught < 2 ? "Hold to reel, let go when it pulls" : "Hold to reel";
  if ($("fHint").textContent !== hint) $("fHint").textContent = hint;
}
function updateFight(dt) {
  const c = hooked.c, res = V.fightStep(reel, hold, t < .35 ? 0 : dt, rnd);
  if (reel.ev === "varsel") reel.armed = hold;
  if (reel.ev === "rykk" || reel.ev === "hopp") reel.react = reel.armed || hold ? .4 : 0;
  if (reel.react > 0) {
    reel.react -= dt;
    if (!hold) {
      reel.react = 0; reel.armed = false; c.nice = (c.nice || 0) + 1; S.stats.nice = (S.stats.nice || 0) + 1;
      float(bob[0], bob[1] - 70, c.nice > V.NICE_MAX ? "Quick release!" : "Quick release! +" + Math.round(c.nice * V.NICE_STEP * 100) + "%", "#9dffb0"); SFX.chime();
    }
  }
  if (reel.ev === "varsel") { shake = .14; SFX.warn(); buzz(60); }
  if (reel.ev === "rykk") { SFX.splash(); buzz(120); }
  if (reel.ev === "hopp") { SFX.splash(); buzz([60, 60, 120]); leap = { t: 0, x: bob[0], y: bob[1], c }; splash(bob[0], bob[1], 24, 1.2); }
  if (reel.ev === "holdt") { say("Olav’s Grip saved the line!", "good", 1.4); SFX.hook(); shake = .3; }
  // duppen følger fisken inn mot land
  const k = clamp((reel.p - .2) / .8, 0, 1), now = performance.now();
  const sway = reel.run > 0 ? Math.sin(now / 65) * 55 : Math.sin(now / 310) * 30 * reel.stam + 6;
  // inn på samme side som den ble kroket, så figuren aldri skjuler fisken
  const left = from[0] < 405, bx = lerp(from[0], left ? 245 : 515, k) + sway * depth(from[1]);
  bob = [left ? Math.min(bx, 272) : Math.max(bx, 485), lerp(from[1], 866, k) + Math.sin(now / 190) * 5];
  hooked.x = bob[0]; hooked.y = bob[1] + 20; hooked.alpha = 1;
  hooked.a = Math.atan2(-60, bob[0] - 405) + Math.sin(now / (reel.run > 0 ? 70 : 240)) * (reel.run > 0 ? .9 : .5);
  hooked.phase += dt * (reel.run > 0 ? 18 : 6);
  if (reel.run > 0) { shake = Math.max(shake, .06); if (rnd() < dt * 18) splash(bob[0], bob[1], 3, .8); }
  if (hold && (clickT -= dt) <= 0) { SFX.click(reel.t); clickT = .16 - reel.t * .11; }
  if (reel.t > .84) { if ((creakT -= dt) <= 0) { SFX.strain(); creakT = .2; } shake = Math.max(shake, .05); }
  const danger = reel.warn > 0 || reel.run > 0 || reel.jump > 0;
  fightHud(danger);
  $("fProg").style.width = clamp(reel.p, 0, 1) * 100 + "%"; $("fFish").style.left = (1 - clamp(reel.p, 0, 1)) * 100 + "%";
  $("fStam").firstChild.style.width = reel.stam * 100 + "%";
  $("vign").style.opacity = clamp((reel.t - .74) * 4, 0, 1);
  if (c.tease && (reel.t > .9 || reel.time > 3.2)) { S.seenKing = true; lose("Snap! The Mountain King broke the line.", "snap"); return; }
  const hint = c.f.r >= 2 ? ` Fish: ${c.f.n}.` : "";
  if (res === "fanget") caught();
  else if (res === "snapp") lose("Line snapped!" + hint, "snap");
  else if (res === "slakk") lose("Too much slack." + hint);
  else if (res === "borte") lose((reel.d > 2 ? "That fish was too strong." : "It got away.") + hint);
}
function caught() {
  const c = hooked.c, perfect = w.perfect;
  const res = V.land(S, c, perfect); shadows = shadows.filter(s => s !== hooked); hooked = null; leap = null;
  splash(bob[0], bob[1], 30, 1.3); SFX.splash(); say(""); release(); setMode("result"); save();
  SFX.win(c.f.r + (c.v ? 2 : 0)); buzz(c.f.r > 1 || c.v ? [80, 50, 80, 50, 200] : 70);
  ui.showCatch(c, res, { perfect, strike: reel.perfect });
}

/* ---------- pek og tast ---------- */
app.addEventListener("pointerdown", e => {
  if (adPaused || ui.open() || e.target.closest(".sheet,.over,#nav,#hud,#side")) return;
  e.preventDefault();
  if (e.target.closest("#cast")) return press();
  if (mode === "bite" || mode === "fight" || (mode === "wait" && w.ph === "nibble")) return press();
  if (mode !== "idle") return;
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 810, y = (e.clientY - r.top) / r.height * 1440;
  if (tryWalk(x, y)) { beginPlay(); audio(); }
  else if (y > 660 && y < 930) { beginPlay(); audio(); cast(x, y); }
});
["pointerup", "pointercancel", "blur"].forEach(n => addEventListener(n, release));
addEventListener("keydown", e => {
  if (e.key.startsWith("Arrow")) { e.preventDefault(); return; }
  if (e.key === "Escape" && !adPaused && !e.repeat) ui.escape?.();
  if (e.code !== "Space") return;
  if (ui.open() && !adPaused && e.target.closest?.("button")) return;
  e.preventDefault();
  if (!e.repeat) press();
});
addEventListener("keyup", e => { if (e.code === "Space") release(); });
$("cast").addEventListener("click", e => { if (e.detail === 0 && (mode === "idle" || mode === "bite")) { press(); release(); } });
app.addEventListener("contextmenu", e => e.preventDefault());

/* ---------- løkke ---------- */
let last = performance.now(), saveT = 0, hudT = 0, shown = "", chirpT = 4;
function update(dt) {
  const paused = ui.open();
  if ((saveT += dt) > 5) { saveT = 0; save(); }
  const ph = V.phase(S.clock);
  setScene(ph.id);
  if (ph.id !== shown) {

    shown = ph.id; $("phIc").setAttribute("href", "#" + { dag: "sun", kveld: "dusk", natt: "moon" }[ph.id]);
  }
  if (figMix < 1) figMix = Math.min(1, figMix + dt / 1.6);
  if (paused) return;
  S.clock += dt; t += dt;
  if (msgT > 0 && (msgT -= dt) <= 0) say("");
  if ((chirpT -= dt) <= 0) {
    chirpT = 5 + rnd() * 9;
    if (navigator.userActivation?.hasBeenActive !== false) { if (ph.id === "dag") SFX.bird(); else if (ph.id === "natt") SFX.cricket(); }
  }
  updateEvents(dt);
  updateShadows(dt);
  if (mode === "idle") updateWalk(dt);
  if (mode === "fly" && t > .62) landBob();
  else if (mode === "wait") updateWait(dt);
  else if (mode === "bite") {
    if (rnd() < dt * 12) splash(bob[0] + (rnd() - .5) * 40, bob[1], 3, .6);
    if (t > w.win) { if (hooked.c.tease) S.seenKing = true; lose("Too late! It spat out the hook."); }
  } else if (mode === "fight") updateFight(dt);
  if (mode === "idle" && S.stats.caught < 2 && msgT <= 0) say("Tap the water", "", Infinity);

}

/* ---------- tegning ---------- */
function drawShadow(s) {
  const L = length(s.c, s.y) * (s.state === "fight" ? 1.15 : 1), big = s.c.tease || s.c.f.id === "konge";
  g.save(); g.translate(s.x, s.y); g.scale(1, .46); g.rotate(s.a);
  const wag = Math.sin(s.phase) * .16;
  g.globalAlpha = s.alpha * (shown === "dag" ? .8 : .86); g.fillStyle = "#020a14";
  if ("filter" in g) g.filter = "blur(2.5px)";
  g.beginPath(); g.moveTo(L * .5, 0);
  g.bezierCurveTo(L * .34, -L * .2, -L * .05, -L * .19, -L * .3, -L * .04 + wag * L * .16);
  g.lineTo(-L * .54, -L * .17 + wag * L * .5); g.quadraticCurveTo(-L * .45, wag * L * .4, -L * .54, L * .17 + wag * L * .5);
  g.lineTo(-L * .3, L * .04 + wag * L * .16);
  g.bezierCurveTo(-L * .05, L * .19, L * .34, L * .2, L * .5, 0); g.fill();
  g.strokeStyle = "rgba(196,232,255,.34)"; g.lineWidth = 3.5; g.stroke();   // lys kant, synlig også i mørkt vann
  g.beginPath(); g.moveTo(L * .16, -L * .13); g.lineTo(-L * .08, -L * .3); g.lineTo(-L * .02, -L * .12); g.moveTo(L * .16, L * .13); g.lineTo(-L * .08, L * .3); g.lineTo(-L * .02, L * .12); g.fill();
  g.restore();
  // sjeldne fisk glitrer
  if ((s.c.f.r >= 2 || s.c.v || s.c.giant || big) && s.state !== "flee") {
    const col = s.c.v === "gyllen" ? "#ffd451" : s.c.v === "nordlys" ? "#4dffc4" : big ? "#ffcf4a" : s.c.giant ? "#ff9a5a" : ["", "", "#7cc4ff", "#cf9bff"][s.c.f.r];
    const n = performance.now() / 1000 + s.phase * .1;
    for (let i = 0; i < 3; i++) {
      const a = Math.max(0, Math.sin(n * 2.2 + i * 2.1)) * s.alpha; if (a < .15) continue;
      const x = s.x + Math.cos(i * 2.4 + Math.floor((n * 2.2 + i * 2.1) / 6.283)) * L * .34, y = s.y + Math.sin(i * 1.7) * L * .09 - 6, r = 10 * a;
      g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill();
    }
    g.globalAlpha = 1;
  }
}
const figSrc = (pose, f) => `img/fig-${pose}-${f}${place() === "bat" ? "-bat" : ""}.webp`;
function drawFigure(pose) {
  if (figMix < 1) { const a = img(figSrc(pose, figOld)); if (a.complete && a.naturalWidth) g.drawImage(a, ...FIGBOX); }
  const b = img(figSrc(pose, figNow));
  g.globalAlpha = figMix < 1 ? figMix : 1; if (b.complete && b.naturalWidth) g.drawImage(b, ...FIGBOX); g.globalAlpha = 1;
}
function drawRod(pose, bend, target) {
  const p = POSE[pose], boat = place() === "bat", h = boat ? [p.hand[0], p.hand[1] + 38] : p.hand, rest = boat ? [p.tip[0], p.tip[1] + 62] : p.tip;
  const tip = [lerp(rest[0], target[0], bend * .26), lerp(rest[1], target[1], bend * .26)];
  const c = [lerp(h[0], rest[0], .68), lerp(h[1], rest[1], .68)];
  const q = k => [(1 - k) ** 2 * h[0] + 2 * (1 - k) * k * c[0] + k * k * tip[0], (1 - k) ** 2 * h[1] + 2 * (1 - k) * k * c[1] + k * k * tip[1]];
  g.lineCap = "round";
  const butt = [h[0] - (c[0] - h[0]) * .2, h[1] - (c[1] - h[1]) * .2];
  g.strokeStyle = "#2a1a10"; g.lineWidth = 11; g.beginPath(); g.moveTo(...butt); g.lineTo(...q(.08)); g.stroke();
  const col = V.RODS[S.rod].c;
  for (let i = 0; i < 16; i++) { g.strokeStyle = col; g.lineWidth = 7.5 - i * .38; g.beginPath(); g.moveTo(...q(i / 16)); g.lineTo(...q((i + 1) / 16)); g.stroke(); }
  g.fillStyle = "#d8a13c"; g.beginPath(); g.arc(...q(.1), 7, 0, 7); g.fill();
  return tip;
}
function draw(dt) {
  g.clearRect(0, 0, 810, 1440);
  const now = performance.now();
  FX.sky(g, now);
  FX.life(g, dt, shown, splash);
  for (const s of shadows) drawShadow(s);
  if (find) FX.find(g, find, now);
  rings = rings.filter(r => (r.a -= dt * .55) > 0);
  for (const r of rings) { r.r += dt * 72; g.strokeStyle = `rgba(255,238,220,${r.a})`; g.lineWidth = 2.5; g.beginPath(); g.ellipse(r.x, r.y, r.r * depth(r.y), r.r * .25 * depth(r.y), 0, 0, 7); g.stroke(); }
  // figur, stang, snøre
  if (mode === "fly") poseT = t < .26 ? 1 : 0;
  const walking = mode === "idle" && walkTo;
  const pose = walking ? (Math.floor(walkT / .24)% 2 ? "gaa2" : "gaa1") : mode === "fly" && poseT ? "kast" : mode === "result" || (mode === "fight" && (hold || reel.jump > 0)) ? "dra" : "rolig";
  const out = mode === "wait" || mode === "bite" || mode === "fight";
  const bend = mode === "fight" ? clamp(reel.t * 1.1, 0, 1) : mode === "bite" ? .5 + .2 * Math.sin(now / 50) : 0;
  // stanga tegnes først, så kroppen ligger foran håndtaket og hendene holder rundt det
  const { a, b, k } = figXform(), hop = walking ? Math.abs(Math.sin(walkT / .24 * Math.PI)) * 5 : 0;
  const body = b.x + (AXIS - a.x) * k;
  if (walking) face = walkTo[0] < fig[0] - .05 ? -1 : 1;
  else if (out || mode === "fly") face = bob[0] < body ? -1 : 1;
  const mir = x => face < 0 ? 2 * AXIS - x : x;
  g.save(); g.translate(b.x, b.y - hop * k); g.scale(k, k); g.translate(-a.x, -a.y);
  if (face < 0) { g.translate(2 * AXIS, 0); g.scale(-1, 1); }
  const local = drawRod(pose, bend, [mir(a.x + (bob[0] - b.x) / k), a.y + (bob[1] - b.y) / k]);
  drawFigure(pose);
  g.restore();
  const tip = [b.x + (mir(local[0]) - a.x) * k, b.y - hop * k + (local[1] - a.y) * k];
  let end, under = false;
  if (mode === "fly") { const k = clamp(t / .62, 0, 1); end = [lerp(tip[0], bob[0], k), lerp(tip[1], bob[1], k) - Math.sin(k * Math.PI) * 230]; }
  else if (out) {
    const dip = mode === "bite" ? 1 : mode === "wait" ? w.dip : .4;
    end = [bob[0], bob[1] + (mode === "wait" ? Math.sin(now / 460) * 2.5 : 0) + Math.sin(Math.min(1, dip) * 1.57) * 9]; under = mode === "bite";
  } else end = [tip[0] + 6 + Math.sin(now / 700) * 6, tip[1] + 86];
  const tight = mode === "fight" ? 1 - Math.min(1, reel.t * 1.4) : 1;
  g.strokeStyle = mode === "fight" && reel.t > .78 ? "#ff6242" : "rgba(255,246,228,.92)"; g.lineWidth = mode === "fight" && reel.t > .78 ? 3 : 1.8;
  if (Math.abs(end[0] - body) < 70 * k) g.globalCompositeOperation = "destination-over";   // snøret går bak figuren når fisken er rett bak
  g.beginPath(); g.moveTo(...tip); g.quadraticCurveTo((tip[0] + end[0]) / 2, (tip[1] + end[1]) / 2 + (out ? 55 * tight : 0), end[0], end[1]); g.stroke();
  g.globalCompositeOperation = "source-over";
  if (mode !== "result") {
    const k = out || mode === "fly" ? depth(bob[1]) : 1, sunk = out ? (mode === "bite" ? .95 : w && mode === "wait" ? w.dip * .7 : .25) : 0;
    if (!under) {
      g.save(); if (out) { g.beginPath(); g.rect(0, 0, 810, bob[1] + 7); g.clip(); }
      const y = end[1] + sunk * 14 * k;
      g.fillStyle = "#fff4e6"; g.beginPath(); g.ellipse(end[0], y - 11 * k, 7 * k, 8 * k, 0, 0, 7); g.fill();
      g.fillStyle = "#ff3a26"; g.beginPath(); g.ellipse(end[0], y - 1 * k, 11 * k, 11 * k, 0, 0, 7); g.fill();
      g.fillStyle = "#ffd9c9aa"; g.beginPath(); g.arc(end[0] - 4 * k, y - 5 * k, 3 * k, 0, 7); g.fill(); g.restore();
    }
  }
  // fisken som hopper
  if (leap) {
    leap.t += dt; const k = leap.t / .85;
    if (k >= 1) { splash(bob[0], bob[1], 20, 1.1); SFX.splash(); leap = null; }
    else {
      const im = img(`img/${leap.c.f.id}.webp`), wdt = 90 + Math.min(leap.c.f.str, 4.5) * 34;
      g.save(); g.translate(leap.x + (k - .5) * 120, leap.y - Math.sin(k * Math.PI) * 190); g.rotate((k - .5) * 2.1);
      if (im.complete) { g.filter = "filter" in g ? "brightness(.38) saturate(.5)" : "none"; g.drawImage(im, -wdt / 2, -wdt * .28, wdt, wdt * .5625); } g.restore();
    }
  }
  drops = drops.filter(d => (d.a -= dt * 1.5) > 0);
  for (const d of drops) { d.vy += 640 * dt; d.x += d.vx * dt; d.y += d.vy * dt; g.fillStyle = `rgba(232,247,255,${d.a})`; g.beginPath(); g.arc(d.x, d.y, d.s * .6, 0, 7); g.fill(); }
  FX.weather(g, dt, sky, now, (x, y, a) => rings.push({ x, y, r: 3, a }));
  if (shown !== "dag" && sky !== "regn") for (const f of flies) {
    f.p += dt; const x = f.x + Math.sin(f.p * .7) * 30, y = f.y + Math.cos(f.p) * 18, a = (shown === "natt" ? .9 : .6) * (.5 + .5 * Math.sin(f.p * 2.3));
    g.fillStyle = `rgba(255,229,138,${a * .22})`; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = `rgba(255,240,180,${a})`; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill();
  }
  texts = texts.filter(x => (x.a -= dt) > 0);
  g.font = "700 40px system-ui, sans-serif"; g.textAlign = "center";
  for (const x of texts) { x.y -= dt * 46; g.globalAlpha = Math.min(1, x.a); g.lineWidth = 7; g.strokeStyle = "#0c1c28"; g.strokeText(x.text, x.x, x.y); g.fillStyle = x.color; g.fillText(x.text, x.x, x.y); }
  g.globalAlpha = 1;
  shake = Math.max(0, shake - dt * .7);
  scene.style.translate = shake > 0 ? `${(rnd() - .5) * shake * 30}px ${(rnd() - .5) * shake * 22}px` : "0 0";
}
function hud() { ui.hud && ui.hud(); }
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, .1); last = now;
  if (!adPaused) { update(dt); draw(dt); if ((hudT += dt) > .4) { hudT = 0; hud(); } }
  requestAnimationFrame(frame);
}
document.addEventListener("visibilitychange", () => { release(); save(); last = performance.now(); LYD.pause(document.hidden || adPaused); syncPlay(); });
Object.keys(POSE).forEach(p => ["dag", "kveld", "natt"].forEach(f => img(`img/fig-${p}-${f}.webp`)));
["rolig", "kast", "dra"].forEach(p => ["dag", "kveld", "natt"].forEach(f => img(`img/fig-${p}-${f}-bat.webp`)));
V.FISH.forEach(f => img("img/" + f.id + ".webp"));

window.Spill = {
  get s() { return S; }, ui, save, nf, kgf, say, SFX, audio,
  get mode() { return mode; },
  beginPlay, syncPlay, pauseAd, release,
  startFrenzy() { S.frenzy = Math.max(S.frenzy || 0, 40); spawnT = 0; save(); },
  idle() { setMode("idle"); },
  travel(i) { S.place = i; setMode("idle"); hooked = null; find = null; face = 1; bgKey = ""; fig = [...HOME]; walkTo = null; resetWater(); save(); },
  reset() { started = false; const m = S.mute; find = null; sky = ""; S = V.fresh(); S.mute = m; V.fillQuests(S, rnd); this.travel(0); },
  start() {
    V.fillQuests(S, rnd); resetWater(); setMode("idle"); setScene(V.phase(S.clock).id);
    Promise.allSettled([bgLow, ...Object.values(imgs)].map(async image => image.decode?.())).then(() => Poki.loaded());
    requestAnimationFrame(frame);
  }
};
});
