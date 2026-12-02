// Toppfelt, menyer, fangstkort og velkomst.
window.MountainPoki.ready.then(function () {
"use strict";
const Poki = window.MountainPoki;
const V = window.FV, P = window.Spill, ui = P.ui, $ = id => document.getElementById(id), { nf, kgf, SFX } = P;
const icon = (id, cls = "") => `<svg class="ic ${cls}"><use href="#${id}"/></svg>`;
// store tall kortes ned så de får plass på mobilen
const kort = n => n >= 1e9 ? (n / 1e9).toFixed(2) + "B" : n >= 1e6 ? (n / 1e6).toFixed(n >= 1e8 ? 0 : n >= 1e7 ? 1 : 2) + "M" : nf(n);
const coin = n => `${icon("coin", "coin")}${kort(n)}`;
const fish = id => V.FISH.find(f => f.id === id);
const pct = (a, b) => Math.round(Math.max(0, Math.min(1, a / b)) * 100);
const bar = w => `<div class="progress"><i style="width:${w}%"></i></div>`;

/* ---------- toppfelt ---------- */
function nextGoal() {
  const S = P.s, offers = V.offers(S);
  const locked = offers.find(o => o.kind === "place" && S.level < o.lvl);
  if (locked && S.level >= locked.lvl - 1) return { k: `Unlocks at level ${locked.lvl}`, n: locked.n, w: pct(S.xp, V.need(S.level)), p: "map" };
  // først de store kjøpene, ellers billigste utstyr
  const open = offers.filter(o => S.level >= o.lvl).sort((a, b) => a.cost - b.cost);
  const big = open.find(o => o.kind !== "gear"), gear = open.find(o => o.kind === "gear");
  const x = big && (!gear || big.cost < gear.cost * 4 || S.coins >= big.cost) ? big : gear || big;
  if (x) { const ok = S.coins >= x.cost; return { k: ok ? "Ready to buy!" : `${kort(S.coins)} of ${kort(x.cost)}`, n: x.n, w: pct(S.coins, x.cost), p: x.p }; }
  const q = V.kingReq(S).filter(q => q.ok).length;
  return { k: "Main goal", n: S.book.konge ? "Fill the fish book" : "The Mountain King", w: pct(S.book.konge ? V.totalStars(S) : q, S.book.konge ? 61 : 6), p: S.book.konge ? "book" : "cabin" };
}
const afford = (p, kinds) => V.offers(P.s).some(o => o.p === p && (!kinds || kinds.includes(o.kind)) && P.s.level >= o.lvl && P.s.coins >= o.cost);
const unread = () => P.s.page - P.s.read.length;
let pending = 0, goal, lastCoins = -1, knownPages = -1, doneQ = -1;
function badge(p, text) {
  const b = document.querySelector(`#nav [data-p="${p}"]`); let e = b.querySelector("em");
  if (!text) return e && e.remove();
  if (!e) { e = document.createElement("em"); b.appendChild(e); }
  e.textContent = text;
}
ui.hud = function () {
  const S = P.s;
  V.checkPages(S);
  $("coins").textContent = kort(Math.max(0, S.coins - pending));
  if (lastCoins >= 0 && S.coins - pending > lastCoins) { const p = document.querySelector(".purse"); p.classList.remove("pop"); void p.offsetWidth; p.classList.add("pop"); }
  lastCoins = S.coins - pending;
  $("lvl").textContent = S.level; $("xp").style.strokeDashoffset = 169.6 * (1 - Math.min(1, S.xp / V.need(S.level)));
  $("muIc").setAttribute("href", S.mute ? "#mutei" : "#snd");
  goal = nextGoal(); $("goalK").textContent = goal.k; $("goalT").textContent = goal.n; $("goalB").style.width = goal.w + "%";
  const done = S.quests.filter(q => q.have >= q.need).length + V.featReady(S);
  $("qBadge").hidden = !done; $("qBadge").textContent = done;
  if (doneQ >= 0 && done > doneQ) toast("Quest reward ready!", "scroll");
  doneQ = done;
  if (knownPages >= 0 && S.page > knownPages) toast("New page in Olav’s diary!", "book");
  knownPages = S.page;
  badge("shop", afford("shop", ["rod", "bait"]) ? "!" : ""); badge("map", afford("map") ? "!" : "");
  badge("tal", Object.values(S.tal).some(n => n < V.TCOST.length && S.points >= V.TCOST[n]) ? "!" : "");
  badge("cabin", unread() || (afford("cabin") ? "!" : ""));
  $("streak").hidden = S.streak < 2;
  if (S.streak >= 2) { $("streak").querySelector("b").textContent = S.streak + " in a row"; $("streak").querySelector("small").textContent = "+" + Math.round((V.streakMult(S) - 1) * 100) + "%"; }
};
ui.toast = (t, i) => toast(t, i);
const later = [];   // meldinger venter mens fangstkortet vises
function toast(text, ic = "star") {
  if (!$("catch").hidden) { if (!later.length) new MutationObserver((_, o) => { if ($("catch").hidden) { o.disconnect(); later.splice(0).forEach(x => toast(...x)); } }).observe($("catch"), { attributes: true }); later.push([text, ic]); return; }
  const d = document.createElement("div"); d.innerHTML = icon(ic) + "<span></span>"; d.lastChild.textContent = text;
  $("toast").appendChild(d); while ($("toast").children.length > 3) $("toast").firstChild.remove();
  setTimeout(() => d.remove(), 3500);
}

/* ---------- paneler ---------- */
let open = null, sel = null, wipe = false, shownLetter = null;
const btn = (act, i, label, ok = true, cls = "") => `<button class="btn ${cls}" data-a="${act}" data-i="${i}" ${ok ? "" : "disabled"}>${label}</button>`;
const item = (art, title, sub, right, cls = "") => `<div class="card item ${cls}"><div class="art">${art}</div><div class="txt"><b>${title}</b><small>${sub}</small></div>${right}</div>`;
const state = t => `<span class="state">${t}</span>`;
const locked = () => `<span class="state" style="color:var(--ink2)">${icon("lock")}</span>`;
const brown = id => icon(id).replace('class="ic ', 'style="color:#6b4128" class="ic ');
const rodArt = (r, i) => `<svg viewBox="0 0 48 48"><path d="M6 42 38 8" stroke="${r.c}" stroke-width="${3 + i * .5}" stroke-linecap="round"/><path d="M6 42l8-8.500" stroke="#2a1a10" stroke-width="${5 + i * .5}" stroke-linecap="round"/><path d="M38 8c5 5 4 14 4 22" fill="none" stroke="#6d5a44" stroke-width="1.400"/><circle cx="17" cy="35" r="5" fill="#d8a13c" stroke="#7a4c10" stroke-width="2"/><circle cx="42" cy="33" r="4" fill="#ff3a26"/></svg>`;
const meter = (n, of) => `<span class="meter">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? "f" : ""}"></i>`).join("")}</span>`;
const where = f => V.PLACES.filter(p => (p.boost[f.id] || 1) >= 1).map(p => p.n);
const buyBtn = (o, S) => btn("buy", o.kind + ":" + o.i, coin(o.cost), S.coins >= o.cost && S.level >= o.lvl);
const stars = n => "★".repeat(n) + "☆".repeat(5 - n);

const PANELS = {
  pause: () => ["Paused", btn("close", 0, "Resume", true, "wide")],
  shop: S => {
    const offers = V.offers(S), get = (kind, i) => offers.find(o => o.kind === kind && String(o.i) === String(i));
    const rods = V.RODS.map((r, i) => [r, i]).filter(([, i]) => i >= S.rod && i <= S.rod + 2);
    return ["Shop", `<h3>Fishing Rod (${S.rod + 1} of ${V.RODS.length})</h3>` + rods.map(([r, i]) => item(rodArt(r, i), i > S.rod + 1 ? "Up Next" : r.n, i > S.rod + 1 ? "Buy the previous rod first." : r.info + meter(i + 1, V.RODS.length),
        i === S.rod ? state("Equipped") : i === S.rod + 1 ? buyBtn(get("rod", i), S) : locked(), i === S.rod ? "now" : i > S.rod + 1 ? "dim" : "")).join("") +
      "<h3>Gear</h3>" + Object.entries(V.GEAR).map(([k, g]) => { const n = S.gear[k], o = get("gear", k);
        return item(brown(g.ic), g.n, `${g.info}<br><span class="lvl">Level ${n} of ${g.max}</span>`, o ? buyBtn(o, S) : state("Maxed")); }).join("") +
      "<h3>Bait</h3>" + V.BAITS.map((b, i) => item(`<svg viewBox="0 0 48 48"><use href="#b-${i}"/></svg>`, b.n, b.info,
        S.baitOwned.includes(i) ? (S.bait === i ? state("Equipped") : btn("use", i, "Equip", true, "green")) : i === S.baitOwned.length ? buyBtn(get("bait", i), S) : locked(),
        S.bait === i ? "now" : i > S.baitOwned.length ? "dim" : "")).join("")];
  },
  tal: S => {
    const keys = Object.keys(V.TALENTS);
    if (!sel) { const k = keys.find(k => S.tal[k] < 6) || keys[0]; sel = [k, Math.min(5, S.tal[k])]; }
    const [k, i] = sel, [name, info] = V.TALENTS[k].nodes[i], got = i < S.tal[k], next = i === S.tal[k];
    return ["Skills", `<div class="points"><b>${S.points}</b><span>${S.points === 1 ? "skill point" : "skill points"} to spend</span></div><div class="tree">` +
      keys.map(b => `<div class="branch"><span>${V.TALENTS[b].n}</span>${V.TCOST.map((c, n) => `<button class="node ${n < S.tal[b] ? "got" : n === S.tal[b] && S.points >= c ? "next" : ""} ${b === k && n === i ? "sel" : ""}" data-a="pick" data-i="${b}:${n}" aria-label="${V.TALENTS[b].nodes[n][0]}">${icon("t-" + b)}${n < S.tal[b] ? "" : `<small>${c}</small>`}</button>`).join("")}</div>`).join("") +
      `</div><h3>${V.TALENTS[k].n}, skill ${i + 1} of 6</h3>` + item(brown("t-" + k), name, info + ".",
        got ? state("Learned") : next ? btn("tal", k, `Learn (${V.TCOST[i]} p)`, S.points >= V.TCOST[i], "green") : locked(), got ? "now" : "")];
  },
  book: S => {
    if (sel && fish(sel)) {
      const f = fish(sel), e = S.book[f.id], r = V.RAR[f.r], known = e || f.r === 4, n = V.starsOf(S, f.id), need = V.STARS[f.r][n];
      return [e ? f.n : "Unknown", `<div class="card hero ${e ? "" : "un"}" style="--c:${r.c}"><img src="img/${f.id}.webp" alt=""><h4>${known ? f.n : "???"}</h4>
        <span class="chip">${r.n}</span>${e ? e.v.map(v => `<span class="chip" style="--c:${v === "gyllen" ? "#c8860a" : "#13806a"}">${icon("star")}${V.VAR[v].n}</span>`).join("") : ""}
        <p>${e ? f.txt : "Catch this fish to learn more."}</p>
        <div class="facts"><div><small>Heaviest</small><b>${e ? kgf(e.kg) : "–"}</b></div><div><small>Caught</small><b>${e ? nf(e.n) : 0}</b></div>
        <div><small>Where to find</small><b>${known ? (f.r === 4 ? "Deep Water" : where(f).join(", ")) : "?"}</b></div><div><small>Favorite bait</small><b>${V.BAITS[Math.min(3, f.r)].n}</b></div></div></div>
        <div class="card quest"><b style="color:#c8860a">${stars(n).slice(0, V.STARS[f.r].length)}</b>${need ? `${bar(pct(e ? e.n : 0, need))}<div class="row"><small>${nf(e ? e.n : 0)} of ${nf(need)} to next star</small></div>` : "<p>Mastered!</p>"}
        <div class="row"><small>Each star: +8% for this species and a coin bonus. Every 10 stars: +5% for all fish.</small></div></div>` + btn("back", 0, "Back to Fish Book", true, "wide")];
    }
    const n = Object.keys(S.book).length, st = V.totalStars(S);
    return ["Fish Book", `<p class="lead">${n} of ${V.FISH.length} species found · ${st} ${st === 1 ? "star" : "stars"} · +${5 * Math.floor(st / 10)}% on all fish</p>${bar(pct(st% 10, 10))}<div class="stamps">` +
      V.FISH.map(f => { const e = S.book[f.id], s_ = V.starsOf(S, f.id); return `<button class="stamp ${e ? "" : "un"}" style="--c:${V.RAR[f.r].c}" data-a="fish" data-i="${f.id}"><img src="img/${f.id}.webp" alt=""><b>${e || f.r === 4 ? f.n : "???"}</b><u>${"★".repeat(s_)}</u></button>`; }).join("") + "</div>"];
  },
  map: S => ["Map", V.PLACES.map((p, i) => {
    const own = S.places.includes(i), here = S.place === i, lvOk = S.level >= p.lvl, o = V.offers(S).find(o => o.kind === "place" && o.i === i);
    const fishHere = V.FISH.filter(f => f.r < 4 && (p.boost[f.id] || 1) >= 1 || (f.r === 4 && i === V.KING.place));
    return `<div class="card place ${own ? "" : "lock"}"><div class="pic" style="background-image:url(img/${p.id}-${V.phase(S.clock).id}.jpg)"><b>${p.n}</b>${here ? '<span class="chip">You are here</span>' : own ? "" : `<span class="chip">${icon("lock")}Level ${p.lvl}</span>`}</div>
      <div class="foot"><p>${p.info}</p>${here ? "" : own ? btn("go", i, "Go here", true, "green") : o && lvOk ? buyBtn(o, S) : `<span class="state" style="color:var(--ink2)">Level ${p.lvl}<br>${kort(V.price0(S, p.cost))} coins</span>`}</div>
      <div class="minis">${fishHere.map(f => `<img src="img/${f.id}.webp" alt="" class="${S.book[f.id] ? "" : "un"}">`).join("")}</div></div>`;
  }).join("")],
  cabin: S => {
    const k = S.book.konge, c = V.CABIN[S.cabin], o = V.offers(S).find(o => o.kind === "cabin");
    const best = Object.keys(S.book).filter(i => i !== "konge").map(fish).sort((a, b) => b.val - a.val).slice(0, c.slots);
    const next = V.PAGES[S.page];
    let diary = "";
    if (next) { const [h, need] = next.goal.g(S); diary += `<div class="card quest goalcard"><span class="pageno">Page ${S.page + 1} of ${V.PAGES.length}</span><small>Next page</small><b>${next.goal.l}</b>${bar(pct(h, need))}<div class="row"><span class="rew">${coin(next.coins)}${next.points ? ` + ${next.points} ${next.points === 1 ? "skill point" : "skill points"}` : ""}</span>${need > 1 ? state(nf(Math.min(h, need)) + " of " + nf(need)) : ""}</div></div>`; }
    // uleste først, deretter nyeste
    diary += V.PAGES.slice(0, S.page).map((l, i) => [l, i]).sort((a, b) => (S.read.includes(a[0].id) - S.read.includes(b[0].id)) || b[1] - a[1]).map(([l, i]) => {
      const o = shownLetter === l.id, nw = !S.read.includes(l.id);
      return `<button class="card letter ${nw ? "new" : ""}" data-a="letter" data-i="${l.id}"><span class="pageno">Page ${i + 1}</span><b>${l.t}</b>${o ? `<p>${l.x}</p>` : `<small>${nw ? `New! Tap to read${l.coins ? " for " + kort(l.coins) + " coins" : ""}` : "Tap to read"}</small>`}</button>`;
    }).join("");
    return [c.n, `<div class="wall"><div class="plaque ${k ? "" : "un"}"><img src="img/konge.webp" alt=""><b>${k ? "The Mountain King, " + kgf(k.kg) : "Spot above the fireplace"}</b></div>
      ${k ? "" : `<div class="checks">${V.kingReq(S).map(q => `<span class="${q.ok ? "ok" : ""}">${icon(q.ok ? "check" : "lock")}${q.n}</span>`).join("")}</div>`}
      <div class="trophies">${best.map(f => `<div class="tro"><img src="img/${f.id}.webp" alt=""><b>${f.n}, ${kgf(S.book[f.id].kg)}</b></div>`).join("")}${Array.from({ length: Math.max(0, c.slots - best.length) }, () => '<div class="tro empty">Empty spot</div>').join("")}</div></div>
      <h3>Olav’s Diary</h3>${diary}
      <h3>Upgrade (level ${S.cabin + 1} of ${V.CABIN.length})</h3>${o ? item(brown("house"), o.n, `${V.CABIN[o.i].info} Sale price ×${String(V.CABIN[o.i].mult)}.`, buyBtn(o, S)) : item(brown("house"), c.n, "Cabin fully upgraded.", state("Maxed"))}
      <button class="quiet" data-a="wipe">${wipe ? "Tap again to erase progress" : "Reset game"}</button>`];
  },
  records: S => {
    const st = Records.read(S);
    const rec = (label, value, detail = "") => `<div><small>${label}</small><b>${value}</b>${detail ? `<small>${detail}</small>` : ""}</div>`;
    const rows = st.species.map(entry => `<tr><th scope="row">${fish(entry.id).n}</th><td>${nf(entry.caught)}</td><td>${kgf(entry.heaviestKg)}</td></tr>`).join("");
    return ["Records", `<h3>Personal bests</h3><div class="records">
      ${rec("Heaviest fish", st.heavy ? kgf(st.heavy.kg) : "–", st.heavy ? fish(st.heavy.id).n : "")}
      ${rec("Total weight", kgf(st.totalKg), st.partialWeight ? "Since the Records update" : "")}
      ${rec("Species found", st.species.length + " / " + V.FISH.length)}
      ${rec("Best streak", nf(st.bestStreak))}
      ${rec("Fish caught", nf(st.caught))}
      ${rec("Best sale", st.rich ? kort(st.rich.val) : "–", st.rich ? fish(st.rich.id).n : "")}
      ${rec("Coins earned", kort(st.earned))}
      ${rec("Perfect casts", nf(st.perfect))}
      </div><h3>By species</h3>${rows ? `<table class="card species-records"><thead><tr><th scope="col">Species</th><th scope="col">Caught</th><th scope="col">Heaviest</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="lead">Land a fish to start your records.</p>'}
      <h3>Leaderboard</h3><p class="lead" id="standings">Online rankings are unavailable. Your personal bests are saved with your game.</p>`];
  },
  quest: S => ["Quests", `<div class="card quest chest">${brown("bag")}<div><b>Olav’s Chest</b><small>Claim ${V.CHEST} quests for coins and 1 skill point</small></div></div><div class="card quest chest"><div class="dots">${Array.from({ length: V.CHEST }, (_, i) => `<i class="${i < S.claimed % V.CHEST ? "f" : ""}"></i>`).join("")}</div><small>${S.claimed % V.CHEST} of ${V.CHEST}</small></div>` + S.quests.map((q, i) => {
    const d = q.have >= q.need;
    return `<div class="card quest ${d ? "done" : ""}"><b>${V.questTitle(q)}</b>${bar(pct(q.have, q.need))}<div class="row"><span class="rew">${coin(q.coins)} + ${nf(q.xp)} XP</span>${d ? btn("claim", i, "Claim", true, "green") : state(q.have + " of " + q.need)}</div></div>`;
  }).join("") + `<h3>Trophies (${V.FEATS.reduce((a, f) => a + V.featTier(S, f.id), 0)} of ${V.FEATS.length * 5})</h3>` +
    V.FEATS.map(f => [f, V.featTier(S, f.id)]).sort((a, b) => (b[1] < 5 && b[0].v(S) >= b[0].t[b[1]]) - (a[1] < 5 && a[0].v(S) >= a[0].t[a[1]])).map(([f, n]) => {
      const max = n >= f.t.length, need = f.t[Math.min(n, f.t.length - 1)], have = f.v(S), d = !max && have >= need, r = V.featReward(S, Math.min(n, 4));
      return `<div class="card quest feat ${d ? "done" : ""}"><div class="fh"><i class="med m${n}">${icon("star")}</i><div><b>${f.n}</b><small>${max ? "All medals earned!" : `${V.MEDALS[n]}: ${nf(need)} ${need === 1 && f.id === "glans" ? "shiny catch" : f.d}`}</small></div></div>${max ? "" : `${bar(pct(have, need))}<div class="row"><span class="rew">${coin(r.coins)}${r.points ? " + 1 skill point" : ""}</span>${d ? btn("feat", f.id, "Claim", true, "green") : state(nf(have) + " of " + nf(need))}</div>`}</div>`;
    }).join("")]
};
function render(name = open) {
  const [title, body] = PANELS[name](P.s), p = $("pbody"), y = p.scrollTop;
  $("ptitle").textContent = title; $("pcoins").textContent = kort(P.s.coins); p.innerHTML = body; p.scrollTop = y;
  if (name === "records") {
    const target = $("standings");
    Records.standings({ board: "heaviest", limit: 10 }).then(result => {
      if (!result || !target.isConnected) return;
      const list = document.createElement("ol");
      for (const row of result.top) {
        const li = document.createElement("li");
        li.textContent = row.name + " · " + kgf(row.score);
        li.value = row.rank;
        list.append(li);
      }
      target.textContent = result.ownRank ? "Your rank: " + nf(result.ownRank) : "Your score is unranked.";
      if (list.childElementCount) target.before(list);
    }).catch(() => { target.textContent = "Online rankings could not load."; });
  }
}
function show(name) {
  if (ui.open() || (name !== "pause" && P.mode !== "idle")) return;
  P.release();
  P.audio(); SFX.tap(); sel = null; wipe = false; shownLetter = null;
  render(name);
  open = name; $("sheet").hidden = false; $("pbody").scrollTop = 0; P.syncPlay();
}
const close = () => { $("sheet").hidden = true; open = null; ui.hud(); P.syncPlay(); };
ui.escape = () => { if (open) close(); else if (!ui.open()) show("pause"); };
document.querySelectorAll("#hud [data-p],#nav [data-p],#side [data-p]").forEach(b => b.onclick = () => show(b.dataset.p));
$("goal").onclick = () => show(goal.p);
$("mute").onclick = () => { if (ui.open()) return; P.s.mute = !P.s.mute; P.save(); ui.hud(); P.audio(); };
$("sheet").onclick = e => {
  if (e.target === $("sheet")) return close();
  const b = e.target.closest("[data-a]"); if (!b || b.disabled) return;
  const S = P.s, a = b.dataset.a, i = b.dataset.i;
  if (a === "close") return close();
  if (a === "buy") {
    const [kind, id] = i.split(":"), o = V.buy(S, kind, id);
    if (o) {
      SFX.coin();
      if (kind === "place") { P.travel(o.i); close(); P.say("Welcome to " + o.n + "!", "good", 3); return; }
      toast(kind === "rod" ? o.n + " is yours!" : kind === "bait" ? o.n + " equipped" : kind === "cabin" ? "Cabin upgraded!" : o.n, kind === "rod" ? "rod" : kind === "cabin" ? "house" : "hook");
    }
  }
  if (a === "use") { S.bait = +i; SFX.tap(); }
  if (a === "go") { P.travel(+i); close(); P.say(V.PLACES[+i].n, "good", 2); SFX.cast(); return; }
  if (a === "pick") { const [k, n] = i.split(":"); sel = [k, +n]; SFX.tap(); }
  if (a === "tal" && V.learn(S, i)) { toast(V.TALENTS[i].nodes[S.tal[i] - 1][0] + " learned!", "t-" + i); SFX.win(1); }
  if (a === "fish") { sel = i; SFX.tap(); }
  if (a === "back") sel = null;
  if (a === "letter") {
    shownLetter = shownLetter === i ? null : i;
    const p = V.readPage(S, i);
    if (p && (p.coins || p.points)) { SFX.win(2); toast(`+${kort(p.coins)} coins` + (p.points ? ` and ${p.points} ${p.points === 1 ? "skill point" : "skill points"}` : ""), "coin"); } else SFX.tap();
  }
  if (a === "feat") {
    const r = V.claimFeat(S, i);
    if (r) { SFX.win(3); toast(`${r.medal} medal: ${r.f.n}! +${kort(r.coins)} coins` + (r.points ? " and 1 skill point" : ""), "star"); }
  }
  if (a === "claim") {
    const r = V.claim(S, +i, Math.random);
    if (r) { SFX.win(r.chest ? 3 : 1); toast(`+${kort(r.q.coins)} coins` + (r.ups ? " and a level up!" : ""), "coin"); if (r.chest) toast(`Olav’s Chest! +${kort(r.chest.coins)} coins and 1 skill point`, "bag"); }
  }
  if (a === "wipe") { if (wipe) { P.reset(); close(); lastCoins = knownPages = doneQ = -1; return welcome(); } wipe = true; }
  V.checkPages(S); P.save(); ui.hud(); render(); if (a === "fish" || a === "back") $("pbody").scrollTop = 0;
};

/* ---------- fangstkortet ---------- */
function flyCoins(from) {
  const a = $("app").getBoundingClientRect(), f = from.getBoundingClientRect(), to = document.querySelector(".purse .coin").getBoundingClientRect();
  for (let i = 0; i < 9; i++) {
    const c = document.createElement("div"); c.className = "fly"; c.innerHTML = '<svg width="26" height="26"><use href="#coin"/></svg>';
    const x = f.left - a.left + f.width / 2 + (Math.random() - .5) * 120, y = f.top - a.top + (Math.random() - .5) * 40;
    c.style.left = x + "px"; c.style.top = y + "px"; c.style.transitionDelay = i * 35 + "ms"; $("app").appendChild(c);
    requestAnimationFrame(() => requestAnimationFrame(() => { c.style.translate = `${to.left - a.left - x}px ${to.top - a.top - y}px`; c.style.opacity = 0; }));
    setTimeout(() => c.remove(), 1100);
  }
}
ui.showCatch = function (c, res, how) {
  const S = P.s, f = c.f, r = V.RAR[f.r], size = c.size > .6 ? 3 : c.size > .25 ? 2 : 1, el = $("catch");
  const total = res.value + (res.star ? res.star.coins : 0);
  const chips = [res.first && ["New species", "#d6472f"], res.record && ["New record", "#d6472f"], c.giant && [`${V.GIANT.n} ×${V.GIANT.mult}`, "#b3441a"], c.v && [`${V.VAR[c.v].n} ×${V.VAR[c.v].mult}`, c.v === "gyllen" ? "#c8860a" : "#13806a"],
    res.double && ["Double catch ×2", "#8d4fd0"], S.frenzy > 0 && [`Fish frenzy ×${String(V.FRENZY_MULT)}`, "#1769b0"], c.nice && [`Quick hands +${Math.round(Math.min(V.NICE_MAX, c.nice) * V.NICE_STEP * 100)}%`, "#3f8a2f"], how.perfect && [`Perfect cast +${Math.round((V.perfectBonus(S) - 1) * 100)}%`, "#23807a"], how.strike && ["Perfect strike", "#23807a"], S.streak > 1 && [`${S.streak} in a row +${Math.round((V.streakMult(S) - 1) * 100)}%`, "#c9591c"],
    res.star && [`★ ${res.star.n} ${res.star.n === 1 ? "star" : "stars"} +${kort(res.star.coins)}`, "#c8860a"]].filter(Boolean);
  const n = V.starsOf(S, f.id), next = V.STARS[f.r][n];
  el.style.setProperty("--c", c.v === "gyllen" ? "#ffc400" : c.v === "nordlys" ? "#2fffc0" : c.giant ? "#ff7a2e" : r.c);
  el.innerHTML = `<div class="rays"></div><div class="trophy"><div class="catch-fish"><span class="ribbon">${r.n.toUpperCase()}</span><h2>${[c.giant && f.id !== "storrorret" && V.GIANT.n, c.v && V.VAR[c.v].n, f.n].filter(Boolean).join(" ")}</h2>
    <img src="img/${f.id}.webp" alt="${f.n}" class="${c.v || ""}">
    <div class="stars">${[0, 1, 2].map(i => icon("star", i < size ? "f" : "").replace("<svg ", `<svg style="animation-delay:${.35 + i * .16}s" `)).join("")}</div>
    <div class="weight">${kgf(c.kg)}</div></div><div class="catch-info"><div>${chips.map(x => `<span class="chip" style="--c:${x[1]}">${x[0]}</span>`).join("")}</div>
    ${res.first ? `<p>${f.txt}</p>` : ""}<div class="xpline">+${nf(res.xp)} XP${res.ups ? " · Level up! Skill points earned." : ""}${next ? `<br>${nf(S.book[f.id].n)} of ${nf(next)} to next star` : ""}</div>
    <button class="btn wide sellbtn" id="sell">Sell for ${coin(total)}</button>
    <button class="btn wide rewardbtn" id="reward-frenzy" hidden>🎬 Watch an ad: fish frenzy</button></div></div>`;
  el.hidden = false;
  // myntene vises i pungen først når man selger
  pending = total; ui.hud();
  const reward = $("reward-frenzy");
  reward.hidden = !Poki.canReward || S.stats.caught < 3 || S.frenzy > 0;
  const b = $("sell");
  let rewardAttempted = false;
  reward.onclick = async () => {
    if (b.disabled || rewardAttempted || reward.hidden) return;
    rewardAttempted = true;
    reward.hidden = true;
    if (await Poki.rewarded(P.pauseAd)) {
      P.startFrenzy();
      toast("Fish frenzy ready!", "fishic");
    }
    b.focus();
  };
  b.onclick = async () => {
    b.disabled = true;
    reward.hidden = true;
    if (Poki.canCommercial && !rewardAttempted && S.stats.caught % 3 === 0) {
      await Poki.commercial(P.pauseAd);
    }
    flyCoins(b);
    setTimeout(() => { pending = 0; ui.hud(); }, 650);
    el.hidden = true;
    P.idle();
    SFX.coin();
    if (res.ups) toast(`Level ${S.level}! +${kort(10 * S.level * S.level)} coins and skill points`, "tree");
  };
};

/* ---------- velkomst ---------- */
function welcome() {
  const S = P.s, el = $("intro");
  if (S.intro) return;
  const l = V.PAGES[0];
  el.innerHTML = `<h1 class="logo">Mountain Lake</h1><div class="note"><b>${l.t}</b><p>${l.x}</p><small>Olav</small></div><button class="btn wide" id="go">Go fishing</button>`;
  el.hidden = false;
  $("go").onclick = () => { el.hidden = true; S.intro = true; V.readPage(S, l.id); P.save(); P.audio(); P.beginPlay(); SFX.win(0); };
}
ui.open = () => !$("sheet").hidden || !$("catch").hidden || !$("intro").hidden;
P.start(); ui.hud(); welcome();
if (P.s.stats.caught) P.say("Welcome back!", "", 3);
});
