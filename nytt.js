// Runde 4: vær, liv ved vannet og funn som flyter. Bare tegning – reglene ligger i data.js.
(() => {
"use strict";
const rnd = Math.random;
const drops = Array.from({ length: 150 }, () => ({ x: rnd() * 900, y: rnd() * 1440, v: 900 + rnd() * 500, l: 22 + rnd() * 26 }));
const birds = [], jumps = [];
let birdT = 4, jumpT = 3, amount = { regn: 0, take: 0, lys: 0 }, ringT = 0;

// himmelen: nordlys (tegnes bak alt annet)
function sky(g, now) {
  if (amount.lys < .02) return;
  g.save(); g.globalCompositeOperation = "lighter";
  for (let b = 0; b < 3; b++) {
    const col = ["70,255,180", "60,200,255", "170,120,255"][b], base = 150 + b * 75;
    for (let x = -20; x < 830; x += 14) {
      const y = base + Math.sin(x / 130 + now / 2600 + b * 2) * 48 + Math.sin(x / 47 - now / 1700) * 14;
      const h = 130 + Math.sin(x / 61 + now / 900 + b) * 60, a = amount.lys * (.11 + .07 * Math.sin(x / 90 - now / 1100 + b * 3));
      const gr = g.createLinearGradient(0, y - h, 0, y + 20);
      gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(.75, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr; g.fillRect(x, y - h, 15, h + 20);
    }
  }
  g.restore();
}

// fugler og fisk som spretter langt ute
function life(g, dt, phase, splash) {
  if ((birdT -= dt) <= 0) {
    birdT = 14 + rnd() * 18;
    if (phase !== "natt") { const y = 250 + rnd() * 270, dir = rnd() < .5 ? 1 : -1; for (let i = 0, n = 1 + Math.floor(rnd() * 4); i < n; i++) birds.push({ x: (dir > 0 ? -40 : 850) - dir * i * 34, y: y + i * (rnd() * 26 - 8), dir, p: rnd() * 6, s: .8 + rnd() * .5 }); }
  }
  g.strokeStyle = "rgba(20,28,40,.65)"; g.lineWidth = 3; g.lineCap = "round";
  for (let i = birds.length - 1; i >= 0; i--) {
    const b = birds[i]; b.x += b.dir * 52 * dt; b.p += dt * 7;
    if (b.x < -80 || b.x > 890) { birds.splice(i, 1); continue; }
    const f = Math.sin(b.p) * 7 * b.s, w = 13 * b.s;
    g.beginPath(); g.moveTo(b.x - w, b.y - f); g.quadraticCurveTo(b.x - w * .4, b.y - f * .3 - 3, b.x, b.y); g.quadraticCurveTo(b.x + w * .4, b.y - f * .3 - 3, b.x + w, b.y - f); g.stroke();
  }
  if ((jumpT -= dt) <= 0) { jumpT = 5 + rnd() * 9; jumps.push({ x: 440 + rnd() * 220, y: 690 + rnd() * 60, t: 0, dir: rnd() < .5 ? 1 : -1 }); }
  for (let i = jumps.length - 1; i >= 0; i--) {
    const j = jumps[i], k = (j.t += dt) / .6;
    if (k >= 1) { splash(j.x + j.dir * 22, j.y, 5, .35); jumps.splice(i, 1); continue; }
    g.save(); g.translate(j.x + j.dir * 22 * k, j.y - Math.sin(k * Math.PI) * 34); g.scale(j.dir, 1); g.rotate((k - .5) * 2);
    g.fillStyle = "#16293a"; g.beginPath(); g.moveTo(11, 0); g.quadraticCurveTo(0, -6, -8, 0); g.lineTo(-13, -5); g.lineTo(-13, 5); g.lineTo(-8, 0); g.quadraticCurveTo(0, 6, 11, 0); g.fill(); g.restore();
  }
}

function weather(g, dt, id, now, ring) {
  for (const k in amount) amount[k] += ((id === (k === "lys" ? "nordlys" : k) ? 1 : 0) - amount[k]) * Math.min(1, dt * .8);
  if (amount.take > .02) {
    const a = amount.take;
    g.fillStyle = `rgba(214,226,232,${.2 * a})`; g.fillRect(-20, -20, 850, 1480);
    for (let i = 0; i < 6; i++) {
      const y = 560 + i * 85, x = ((now / (60 + i * 17) + i * 310) % 1300) - 250;
      for (const dx of [x, x - 650]) { g.save(); g.translate(dx, y); g.scale(1, .2); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 360); gr.addColorStop(0, `rgba(232,240,244,${.42 * a})`); gr.addColorStop(1, "rgba(232,240,244,0)"); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 360, 0, 7); g.fill(); g.restore(); }
    }
  }
  if (amount.regn > .02) {
    const a = amount.regn;
    g.fillStyle = `rgba(22,36,58,${.24 * a})`; g.fillRect(-20, -20, 850, 1480);
    g.strokeStyle = `rgba(200,225,255,${.42 * a})`; g.lineWidth = 2; g.beginPath();
    for (const d of drops) { d.y += d.v * dt; d.x -= d.v * dt * .16; if (d.y > 1460) { d.y = -40; d.x = rnd() * 1000; } g.moveTo(d.x, d.y); g.lineTo(d.x - d.l * .16, d.y + d.l); }
    g.stroke();
    if ((ringT -= dt) <= 0) { ringT = .07; ring(40 + rnd() * 730, 720 + rnd() * 380, .35 * a); }
  }
}

// kiste eller flaskepost som dupper i vannet
function find(g, f, now) {
  const bob = Math.sin(now / 420 + f.x) * 5, a = Math.min(1, f.age * 2, f.life);
  g.save(); g.globalAlpha = a; g.translate(f.x, f.y + bob);
  const glow = g.createRadialGradient(0, -8, 2, 0, -8, 62); glow.addColorStop(0, "rgba(255,220,110,.6)"); glow.addColorStop(1, "rgba(255,220,110,0)"); g.fillStyle = glow; g.beginPath(); g.arc(0, -8, 62, 0, 7); g.fill();
  g.rotate(Math.sin(now / 600 + f.y) * .12);
  if (f.kind === "kiste") {
    g.fillStyle = "#7a4a22"; g.strokeStyle = "#2f1a0a"; g.lineWidth = 3; g.beginPath(); g.rect(-27, -16, 54, 28); g.fill(); g.stroke();
    g.fillStyle = "#98602e"; g.beginPath(); g.moveTo(-27, -16); g.quadraticCurveTo(0, -42, 27, -16); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#ffcd45"; g.fillRect(-19, -29, 6, 41); g.fillRect(13, -29, 6, 41); g.fillRect(-6, -19, 12, 13);
  } else {
    g.rotate(-.75); g.fillStyle = "rgba(120,220,190,.92)"; g.strokeStyle = "#0e4c40"; g.lineWidth = 3;
    g.beginPath(); g.roundRect ? g.roundRect(-13, -22, 26, 42, 10) : g.rect(-13, -22, 26, 42); g.fill(); g.stroke();
    g.beginPath(); g.rect(-6, -36, 12, 15); g.fill(); g.stroke(); g.fillStyle = "#a06a36"; g.fillRect(-6, -42, 12, 7); g.fillStyle = "#fff3d6"; g.fillRect(-6, -12, 12, 22);
  }
  g.restore();
  g.save(); g.globalAlpha = a * (.5 + .5 * Math.sin(now / 160)); g.fillStyle = "#fff6c8"; const x = f.x + 30, y = f.y - 40 + bob, r = 11;
  g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill(); g.restore();
}
window.FX = { sky, life, weather, find };
})();
