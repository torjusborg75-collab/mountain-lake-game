// Alle tall, tekster og regler. Brukes av både spillet og sim.js.
(function (G) {
"use strict";
const RAR = [
  { n: "Common", c: "#7f9aa6", xp: 8 }, { n: "Uncommon", c: "#4d9a4f", xp: 18 }, { n: "Rare", c: "#2f7fd0", xp: 45 },
  { n: "Epic", c: "#8d4fd0", xp: 120 }, { n: "Legendary", c: "#d9930a", xp: 900 }
];
// id, navn, sjeldenhet, bitevekt, kg-min, kg-maks, verdi, styrke, tekst
const FISH = [
  ["orekyte","Minnow",0,26,0.01,0.05,6,0.4,"Tiny and bold. It loves stealing worms."],
  ["mort","Roach",0,30,0.1,0.8,10,0.5,"Red eyes and plenty of friends."],
  ["abbor","Perch",0,28,0.2,1.8,15,0.7,"Stripy and feisty. It raises its fin when it’s angry."],
  ["sik","Whitefish",0,18,0.3,2.5,19,0.8,"Shiny and shy. It likes to nibble first."],
  ["roye","Arctic Char",1,14,0.3,3,40,1.0,"This red-bellied fish likes cold, clear water."],
  ["orret","Brown Trout",1,14,0.4,4,50,1.2,"A mountain favorite. It leaps high when hooked."],
  ["lake","Burbot",1,8,0.5,5,62,1.3,"It wakes at sunset. Tough as an old boot."],
  ["harr","Grayling",2,5,0.4,2,140,1.5,"Its back fin looks like a sail. Rare and hard to forget."],
  ["gjedde","Pike",2,4.5,1,12,210,2.1,"It hides in the reeds, then strikes in a flash."],
  ["kanada","Lake Trout",2,3,2,18,320,2.5,"It came from far away and settled in deep water."],
  ["storrorret","Giant Trout",3,1,4,17,1050,3.2,"A trout big enough to eat other trout. Few ever see it."],
  ["gammelgjedda","Old Pike",3,0.7,10,26,1600,3.9,"Moss on its back and three old lures in its mouth."],
  ["konge","The Mountain King",4,0.22,40,62,40000,11,"Olav searched for this fish for forty years. Now you know it’s real."]
].map(a => ({ id: a[0], n: a[1], r: a[2], w: a[3], min: a[4], max: a[5], val: a[6], str: a[7], txt: a[8] }));
const RODS = [
  ["Stick Rod", 1.0, 0, "#8a5a32", "A stick and some string. Just enough to fish."],
  ["Bamboo Rod", 1.35, 500, "#c2a04e", "Tougher than it looks."],
  ["Fiberglass Rod", 1.75, 7000, "#2f7f6f", "Bends without breaking."],
  ["Telescopic Rod", 2.2, 80000, "#3d6fb0", "Casts far and takes a beating."],
  ["Carbon Rod", 2.75, 900000, "#2b2f3a", "Light, stiff, and ready for pike."],
  ["Classic Salmon Rod", 3.4, 4500000, "#6d2f4f", "Made by hand in the village."],
  ["Olav’s Old Rod", 4.2, 20000000, "#4a5a2a", "Olav polished it every night for forty years."],
  ["The Master Rod", 5.2, 80000000, "#a4261c", "Built for one fish."]
].map(a => ({ n: a[0], p: a[1], cost: a[2], c: a[3], info: a[4] }));
const BAITS = [
  { n: "Worm", info: "Small fish love it.", m: [1, .35, .05, 0, 0], cost: 0 },
  { n: "Spinner", info: "Flashes underwater and attracts uncommon fish.", m: [.8, 1, .35, .05, 0], cost: 600 },
  { n: "Fly", info: "Tied by hand to tempt rare fish.", m: [.35, .9, 1, .28, 0], cost: 250000 },
  { n: "Gold Lure", info: "Attracts epic fish and even bigger ones at night.", m: [.15, .5, 1, 1, 1], cost: 10000000 }
];
// utstyr med mange trinn: alltid noe innen rekkevidde
const GEAR = {
  snelle: { n: "Reel", info: "Reel 3% faster per upgrade.", max: 20, base: 220, g: 1.9, ic: "t-styrke" },
  snore: { n: "Fishing Line", info: "Handle 2.5% more tension per upgrade.", max: 20, base: 260, g: 1.9, ic: "hook" },
  ovn: { n: "Smoker", info: "Earn 6% more per upgrade.", max: 30, base: 300, g: 1.66, ic: "flame" },
  lykt: { n: "Fishing Lantern", info: "Find 3% more rare fish and variants per upgrade.", max: 20, base: 600, g: 1.95, ic: "sun" }
};
const CABIN = [
  ["Small Cabin", 1, 0, "One room, one stove, two trophy spots."],
  ["Cabin with Fish Shop", 1.15, 2200, "Neighbors start knocking."],
  ["New Fireplace", 1.3, 25000, "Warm enough for long evenings."],
  ["Cabin with Porch", 1.5, 220000, "Sell fish right off the porch."],
  ["Boathouse", 1.7, 1300000, "A roof for your boat."],
  ["Great Room", 1.95, 3500000, "Room for the whole village."],
  ["Fish Market", 2.2, 11000000, "The truck comes on Fridays."],
  ["Grand Cabin", 2.5, 28000000, "People drive miles to buy your fish."],
  ["Mountain Lodge", 2.85, 65000000, "A cozy stay with fresh trout."],
  ["Mountain King’s Hall", 3.4, 150000000, "A fireplace fit for a king."]
].map((a, i) => ({ n: a[0], mult: a[1], cost: a[2], info: a[3], slots: Math.min(2 + i, 10) }));
const PLACES = [
  { id: "brygge", n: "The Dock", lvl: 1, cost: 0, rare: 1, info: "A quiet spot by the cabin.",
    boost: { orekyte: 1.3, mort: 1.5, abbor: 1.2 } },
  { id: "vik", n: "Reed Bay", lvl: 6, cost: 3000, rare: 1.15, info: "Pike lurk among the reeds and lilies.",
    boost: { orekyte: .6, abbor: 1.7, lake: 2.2, gjedde: 2.8, gammelgjedda: 2.4, roye: .5 } },
  { id: "bat", n: "Deep Water", lvl: 15, cost: 600000, rare: 1.35, info: "Row out where the big fish swim.",
    boost: { orekyte: .15, mort: .4, abbor: .6, roye: 2.2, orret: 1.9, kanada: 2.6, storrorret: 2.6, harr: 1.5 } }
];
// seks evner per gren, i rekkefølge
const TALENTS = {
  styrke: { n: "Strength", nodes: [["Strong Arms", "Reel 10% faster"], ["Firm Grip", "8% more rod power"], ["Tired Fish", "Fish tire faster after a pull"], ["Mountain Strength", "12% more rod power. Needed for The Mountain King"], ["Big Catch", "Big fish are worth 25% more"], ["Olav’s Grip", "Save your line from one break per fight"]] },
  hand: { n: "Steady Hand", nodes: [["Calm Pulse", "More time to strike"], ["Smooth Reel", "Tension builds 12% slower"], ["Read the Water", "See pulls sooner"], ["True Aim", "Perfect casts earn +40% instead of +20%"], ["Clean Strike", "Perfect strikes give a bigger head start"], ["Still Water", "Fish bite 25% faster"]] },
  lykke: { n: "Luck", nodes: [["Lucky Clover", "15% more rare fish"], ["Sharp Eye", "30% more variants and giants"], ["Double Catch", "6% chance to hook two fish"], ["Night Eye", "Earn 40% more at night"], ["Bigger Fish", "Catch bigger fish"], ["Aurora Luck", "Twice as many variants"]] },
  handel: { n: "Trading", nodes: [["Haggler", "Earn 10% more per fish"], ["Regular", "Streak bonus grows up to 20 catches"], ["Quest Pro", "Earn 30% more from quests"], ["Good Name", "Earn 15% more per fish"], ["Merchant", "Shop prices drop by 10%"], ["Trading Post", "Earn 25% more per fish"]] }
};
const TCOST = [1, 3, 5, 8, 12, 18];
const VAR = { gyllen: { n: "Golden", mult: 5, p: 1 / 55 }, nordlys: { n: "Aurora", mult: 15, p: 1 / 120 } };
const GIANT = { n: "Giant", mult: 4, p: 1 / 40 };
const DAY = [{ id: "dag", n: "Day", s: 150 }, { id: "kveld", n: "Dusk", s: 70 }, { id: "natt", n: "Night", s: 100 }];
const KING = { rod: 7, bait: 3, styrke: 4, place: 2, stars: 48, pity: 120 };
// artsmesterskap: antall fanget for hver stjerne, etter sjeldenhet
const STARS = [[3, 25, 120, 450, 1200], [2, 18, 75, 250, 700], [1, 7, 30, 100, 280], [1, 4, 12, 32, 80], [1]];
const starsOf = (s, id) => { const e = s.book[id]; if (!e) return 0; return STARS[FISH.find(f => f.id === id).r].filter(n => e.n >= n).length; };
const totalStars = s => Object.keys(s.book).reduce((a, id) => a + starsOf(s, id), 0);
const has = (s, k, n) => s.tal[k] >= n;

/* ---------- Olavs dagbok: ett blad om gangen, hvert med mål og belønning ---------- */
const goal = (l, g) => ({ l, g });
const fisk = n => goal(`Catch ${n.toLocaleString("en-US")} fish`, s => [s.stats.caught, n]);
const arter = n => goal(`Find ${n} species`, s => [Object.keys(s.book).length, n]);
const stj = n => goal(`Earn ${n} fish book stars`, s => [totalStars(s), n]);
const niva = n => goal(`Reach level ${n}`, s => [s.level, n]);
const eie = (l, f) => goal(l, s => [f(s) ? 1 : 0, 1]);
const PAGES = [
  ["To the New Keeper", eie("Visit the lake", () => true), 0, 0, "The key is under the bucket. Worms are in the box. I fished here for forty years, but one fish always got away. You’ll know it by its shadow."],
  ["Ripples", arter(3), 120, 1, "Some days the lake is so still you could count every cloud in it. Then a tiny ripple gives the whole thing away."],
  ["The Shadow", eie("Spot something huge", s => s.seenKing), 150, 0, "You saw it, right? It looked longer than the boat. My stick rod didn’t stand a chance."],
  ["A Day’s Work", fisk(30), 300, 1, "Every fish earned me a coin or two. That’s how I bought my first strong line."],
  ["First Rare Catch", eie("Catch a rare fish", s => Object.keys(s.book).some(i => FISH.find(f => f.id === i).r >= 2)), 700, 1, "You found one of the rare ones! I still remember my first. I ran all the way to the village to tell everyone."],
  ["Reed Bay", eie("Unlock Reed Bay on the map", s => s.places.includes(1)), 1200, 1, "There’s a pike in those reeds with moss on her back. She’s stolen three of my lures."],
  ["Stars in the Book", stj(10), 2500, 1, "I marked each fish I got good at catching. The more stars I earned, the more people paid."],
  ["The Pike", eie("Catch a pike", s => !!s.book.gjedde), 4000, 1, "Now you know what a real pull feels like. That fish has earned its place in the lake."],
  ["One Hundred and Fifty", fisk(150), 6000, 1, "Most people stop counting after a hundred. I kept going. I reached 41,207."],
  ["The Fireplace", eie("Build the New Fireplace", s => s.cabin >= 2), 8000, 1, "A warm hearth makes for a patient angler."],
  ["Eight Old Friends", arter(8), 12000, 1, "Eight species! Burbot in the dark, char in clear water. You’re starting to read the lake."],
  ["Twenty Stars", stj(20), 25000, 2, "Even the fish I knew best could surprise me."],
  ["The Rowboat", eie("Unlock Deep Water on the map", s => s.places.includes(2)), 40000, 1, "I saw it out in the middle at night, under the aurora. It went for gold. My arms weren’t strong enough."],
  ["Something Shiny", eie("Catch a Golden or Aurora fish", s => Object.values(s.book).some(e => e.v.length)), 50000, 1, "Some fish carry light in their scales. People pay well for those."],
  ["The Shy Ones", eie("Catch an epic fish", s => !!(s.book.storrorret || s.book.gammelgjedda)), 90000, 2, "The biggest fish have names around here. You know one now."],
  ["Five Hundred", fisk(500), 150000, 2, "Five hundred fish! Your arms must be getting stronger."],
  ["Level Twenty-Two", niva(22), 250000, 2, "You learn faster than I did. Don’t tell anyone."],
  ["Thirty Stars", stj(30), 500000, 2, "Thirty stars. That’s when I bought my first really good rod."],
  ["The Whole Village", fisk(1500), 900000, 2, "They ask at the shop what bait I use. I say worms. They never believe me."],
  ["My Old Rod", eie("Buy Olav’s Old Rod", s => s.rod >= 6), 1500000, 2, "There it is. I thought it was good enough. Almost."],
  ["The Two Old Giants", eie("Catch Giant Trout and Old Pike", s => !!(s.book.storrorret && s.book.gammelgjedda)), 2000000, 2, "Two trophies on the wall. Just one spot left, over the fireplace."],
  ["Three Thousand", fisk(3000), 3000000, 2, "Three thousand fish. You really mean it."],
  ["Forty Stars", stj(40), 4000000, 3, "The book is almost full. One fish is still keeping its story to itself."],
  ["The Master Rod", eie("Buy the Master Rod", s => s.rod >= 7), 6000000, 3, "A gold lure, deep water and a dark sky. That’s where I last saw it."],
  ["You’re Ready", stj(48), 8000000, 3, "The lake looks different at night. Even after all these years, I still like to sit and watch it."],
  ["Thank You", eie("Land The Mountain King", s => !!s.book.konge), 20000000, 5, "If you catch it, hang it over the fireplace. Then put the kettle on. I’ve waited a long time for this."]
].map((a, i) => ({ id: "s" + i, t: a[0], goal: a[1], coins: a[2], points: a[3], x: a[4] }));
function checkPages(s) {
  let n = 0;
  while (s.page < PAGES.length) { const [h, need_] = PAGES[s.page].goal.g(s); if (h < need_) break; s.page++; n++; }
  return n;
}
function readPage(s, id) {
  const i = PAGES.findIndex(p => p.id === id); if (i < 0 || i >= s.page || s.read.includes(id)) return null;
  const p = PAGES[i]; s.read.push(id); s.coins += p.coins; s.stats.earned += p.coins; s.points += p.points; return p;
}

const fresh = () => ({ coins: 0, xp: 0, level: 1, points: 0, rod: 0, baitOwned: [0], bait: 0, cabin: 0, place: 0, places: [0],
  tal: { styrke: 0, hand: 0, lykke: 0, handel: 0 }, gear: { snelle: 0, snore: 0, ovn: 0, lykt: 0 }, book: {}, casts: 0, spawns: 0, dry: 0, kingTries: 0, clock: 0, mute: false,
  streak: 0, quests: [], questN: 0, claimed: 0, avg: 15, page: 1, read: [], seenKing: false, intro: false,
  stats: { caught: 0, lost: 0, bestStreak: 0, earned: 0, perfect: 0, heavy: null, rich: null, totalKg: 0, partialWeight: false } });
const phase = clock => { let t = clock % 320; for (const d of DAY) { if (t < d.s) return d; t -= d.s; } return DAY[0]; };
const power = s => RODS[s.rod].p * (has(s, "styrke", 2) ? 1.08 : 1) * (has(s, "styrke", 4) ? 1.12 : 1);
const need = l => Math.round(40 * Math.pow(l, 2.15));
const kingReq = s => [
  { n: "Master Rod", ok: s.rod >= KING.rod }, { n: "Gold Lure equipped", ok: s.bait === KING.bait },
  { n: "Mountain Strength", ok: has(s, "styrke", KING.styrke) }, { n: KING.stars + " stars (you have " + totalStars(s) + ")", ok: totalStars(s) >= KING.stars },
  { n: "Fish in Deep Water", ok: s.place === KING.place }, { n: "Night", ok: phase(s.clock).id === "natt" }
];

/* ---------- kjøp ---------- */
const price0 = (s, c) => Math.round(c * (has(s, "handel", 5) ? .9 : 1));
const gearCost = (s, k) => price0(s, GEAR[k].base * Math.pow(GEAR[k].g, s.gear[k]));
// alt som kan kjøpes nå: neste av hver type
function offers(s) {
  const out = [], add = (kind, i, n, cost, p, lvl = 1) => out.push({ kind, i, n, cost: price0(s, cost), lvl, p });
  if (RODS[s.rod + 1]) add("rod", s.rod + 1, RODS[s.rod + 1].n, RODS[s.rod + 1].cost, "shop");
  const b = s.baitOwned.length; if (BAITS[b]) add("bait", b, BAITS[b].n, BAITS[b].cost, "shop");
  for (const k in GEAR) if (s.gear[k] < GEAR[k].max) out.push({ kind: "gear", i: k, n: GEAR[k].n + " Lv. " + (s.gear[k] + 1), cost: gearCost(s, k), lvl: 1, p: "shop" });
  const c = s.cabin + 1; if (CABIN[c]) add("cabin", c, CABIN[c].n, CABIN[c].cost, "cabin");
  const p = s.places.length; if (PLACES[p]) add("place", p, PLACES[p].n, PLACES[p].cost, "map", PLACES[p].lvl);
  return out;
}
function buy(s, kind, i) {
  const o = offers(s).find(o => o.kind === kind && String(o.i) === String(i));
  if (!o || s.coins < o.cost || s.level < o.lvl) return null;
  s.coins -= o.cost;
  if (kind === "rod") s.rod = o.i;
  if (kind === "bait") { s.baitOwned.push(o.i); s.bait = o.i; }
  if (kind === "gear") s.gear[o.i]++;
  if (kind === "cabin") s.cabin = o.i;
  if (kind === "place") { s.places.push(o.i); s.place = o.i; }
  checkPages(s);
  return o;
}
function learn(s, k) {
  const n = s.tal[k]; if (n >= TCOST.length || s.points < TCOST[n]) return false;
  s.points -= TCOST[n]; s.tal[k]++; return true;
}

/* ---------- vær ---------- */
const WEATHER = { klart: { n: "Clear" }, regn: { n: "Rain", txt: "Rain brings faster bites and more rare fish." },
  take: { n: "Fog", txt: "Fog rolls in. Giant fish are more common." }, nordlys: { n: "Aurora", txt: "The aurora is out. Aurora fish are more common!" } };
const SKY = ["klart", "klart", "regn", "klart", "take", "klart", "regn", "klart"], SKY_S = 130;
function weather(s) {
  const i = Math.floor(s.clock / SKY_S), w = SKY[(i + Math.floor(i / SKY.length) * 3) % SKY.length];
  return w === "klart" && phase(s.clock).id === "natt" ? "nordlys" : w;
}
const FRENZY_MULT = 1.5, NICE_STEP = .05, NICE_MAX = 5;

/* ---------- funn i vannet ---------- */
const NOTES = ["“The King likes deep water.” – O.", "“Rainy days are fishing days.” – O.", "“Big fish come out in the fog.” – O.", "“Some days all I catch is the quiet.” – O.", "“Coffee’s on the hearth.” – O."];
function openFind(s, kind, rnd = Math.random) {
  const base = Math.max(40, s.avg), st = s.stats;
  st.finds = (st.finds || 0) + 1;
  const coins = Math.round(base * (kind === "kiste" ? 9 + 8 * rnd() : 3 + 3 * rnd())), points = rnd() < (kind === "kiste" ? .06 : .22) ? 1 : 0;
  const xp = Math.round((kind === "kiste" ? 15 : 35) + s.level * (kind === "kiste" ? 6 : 14));
  s.coins += coins; st.earned += coins; s.points += points; const ups = addXp(s, xp);
  return { coins, points, xp, ups, note: kind === "flaske" ? NOTES[st.finds % NOTES.length] : "" };
}

/* ---------- trofeer ---------- */
const FEATS = [
  { id: "fisk", n: "Angler", d: "fish caught", v: s => s.stats.caught, t: [10, 100, 500, 2000, 6000] },
  { id: "perfekt", n: "Sharp Caster", d: "perfect casts", v: s => s.stats.perfect, t: [5, 40, 200, 800, 2500] },
  { id: "rekke", n: "Steady Streak", d: "in a row", v: s => s.stats.bestStreak, t: [5, 10, 20, 35, 60] },
  { id: "nice", n: "Quick Hands", d: "quick releases", v: s => s.stats.nice || 0, t: [5, 50, 250, 1000, 3000] },
  { id: "funn", n: "Treasure Hunter", d: "treasures found", v: s => s.stats.finds || 0, t: [3, 15, 50, 150, 400] },
  { id: "glans", n: "Shiny Catch", d: "shiny catches", v: s => s.stats.shiny || 0, t: [1, 5, 20, 75, 200] },
  { id: "kjempe", n: "Giant Hunter", d: "giant fish", v: s => s.stats.giants || 0, t: [1, 5, 20, 60, 150] },
  { id: "regn", n: "Rain Angler", d: "fish caught in rain", v: s => s.stats.rain || 0, t: [5, 40, 150, 600, 1500] }
];
const MEDALS = ["Wood", "Bronze", "Silver", "Gold", "Diamond"];
const featTier = (s, id) => (s.feats || {})[id] || 0;
const featReward = (s, tier) => ({ coins: Math.round(Math.max(40, s.avg) * [5, 10, 20, 40, 80][tier]), points: tier >= 1 ? 1 : 0 });
const featReady = s => FEATS.filter(f => featTier(s, f.id) < f.t.length && f.v(s) >= f.t[featTier(s, f.id)]).length;
function claimFeat(s, id) {
  const f = FEATS.find(f => f.id === id), n = featTier(s, id); if (!f || n >= f.t.length || f.v(s) < f.t[n]) return null;
  const r = featReward(s, n); (s.feats || (s.feats = {}))[id] = n + 1; s.coins += r.coins; s.stats.earned += r.coins; s.points += r.points;
  return Object.assign(r, { f, medal: MEDALS[n] });
}
const varLuck = s => (1 + .03 * s.gear.lykt) * (has(s, "lykke", 2) ? 1.3 : 1) * (has(s, "lykke", 6) ? 2 : 1);
function make(s, f, rnd, extra) {
  const ph = phase(s.clock).id, size = Math.pow(rnd(), has(s, "lykke", 5) ? 1.25 : 1.8), luck = varLuck(s);
  let v = null, giant = false;
  if (s.stats.caught > 3) {
    if (ph === "natt" && rnd() < VAR.nordlys.p * luck * (weather(s) === "nordlys" ? 4 : 1)) v = "nordlys";
    else if (rnd() < VAR.gyllen.p * luck) v = "gyllen";
  }
  if (s.stats.caught > 25 && f.r < 4) giant = rnd() < GIANT.p * Math.min(2, luck) * (weather(s) === "take" ? 2.5 : 1);
  return Object.assign({ f, size, v, giant, kg: (f.min + (f.max - f.min) * size) * (giant ? 1.4 : 1) }, extra);
}
// En ny skygge i vannet. present = skyggene som allerede svømmer der.
function spawn(s, rnd, present = []) {
  s.spawns++;
  const ph = phase(s.clock).id, ready = kingReq(s).every(q => q.ok), pl = PLACES[s.place];
  const any = fn => present.some(fn);
  // glimt av Fjellkongen lenge før man er klar
  if (!ready && s.stats.caught >= 10 && !any(c => c.tease) && (!s.seenKing || rnd() < 1 / 150))
    return make(s, FISH[12], rnd, { tease: true });
  if (s.stats.caught < 2 && s.spawns <= 4) return make(s, FISH[s.spawns % 2 ? 1 : 2], rnd);
  if (ready && !any(c => c.f.id === "konge")) {
    s.kingTries++;
    if (s.kingTries >= KING.pity) { s.kingTries = 0; return make(s, FISH[12], rnd); }
  }
  const anyRare = Object.keys(s.book).some(id => FISH.find(f => f.id === id).r >= 2);
  if (((!anyRare && s.stats.caught >= 12) || s.dry >= 35) && !any(c => c.f.r >= 2))
    return make(s, FISH[s.place === 1 ? 8 : 7], rnd);
  const list = FISH.map(x => {
    let w = x.w * BAITS[s.bait].m[x.r] * (pl.boost[x.id] || 1);
    if (x.r >= 2) w *= (has(s, "lykke", 1) ? 1.15 : 1) * (1 + .03 * s.gear.lykt) * pl.rare * (weather(s) === "regn" ? 1.2 : 1);
    if (x.id === "lake") w *= ph === "natt" ? 3 : .5;
    if (x.id === "konge" && (!ready || any(c => c.f.id === "konge"))) w = 0;
    return w;
  });
  let t = rnd() * list.reduce((a, b) => a + b, 0), i = 0;
  while (t > list[i]) t -= list[i++];
  return make(s, FISH[i], rnd);
}
const difficulty = (s, c) => {
  if (c.tease) return 9;
  const d = c.f.str * (.85 + .3 * c.size) * (c.f.id === "konge" ? 1.35 : 1) / Math.pow(power(s), .7);
  const p = d + [0, 0, .6, 1.1, 1.2][c.f.r];             // sjelden fisk gir mer press
  return c.giant ? Math.max(1.8, p * 1.6) : p;   // kjemper gir alltid kamp, også sent i spillet
};
const strikeWindow = (s, c) => (s.stats.caught < 3 ? 1.7 : 1.1 - .07 * c.f.r) + (has(s, "hand", 1) ? .18 : 0);
const perfectBonus = s => has(s, "hand", 4) ? 1.4 : 1.2;
const streakCap = s => has(s, "handel", 2) ? 20 : 10;
const streakMult = s => 1 + .05 * Math.min(s.streak, streakCap(s));
const mastery = (s, id) => (1 + .08 * starsOf(s, id)) * (1 + .05 * Math.floor(totalStars(s) / 10));
const shopMult = s => CABIN[s.cabin].mult * (1 + .06 * s.gear.ovn) * (has(s, "handel", 1) ? 1.1 : 1) * (has(s, "handel", 4) ? 1.15 : 1) * (has(s, "handel", 6) ? 1.25 : 1);
// verdien før den selges, inkludert bonusene
function price(s, c, perfect) {
  return Math.round(c.f.val * (.7 + .9 * c.size) * (c.v ? VAR[c.v].mult : 1) * (c.giant ? GIANT.mult : 1) * shopMult(s) * mastery(s, c.f.id) *
    (c.size > .7 && has(s, "styrke", 5) ? 1.25 : 1) * (has(s, "lykke", 4) && phase(s.clock).id === "natt" ? 1.4 : 1) *
    (perfect ? perfectBonus(s) : 1) * streakMult(s) * (s.frenzy > 0 ? FRENZY_MULT : 1) * (1 + NICE_STEP * Math.min(NICE_MAX, c.nice || 0)));
}
function addXp(s, xp) {
  s.xp += xp; let ups = 0;
  while (s.xp >= need(s.level)) { s.xp -= need(s.level); s.level++; s.points++; s.coins += 10 * s.level * s.level; ups++; }
  return ups;
}

/* ---------- oppdrag ---------- */
function questTitle(q) {
  const fish = FISH.find(f => f.id === q.f);
  const count = q.need.toLocaleString("en-US");
  if (q.type === "perfekt") return `Make ${count} perfect casts`;
  if (q.type === "rekke") return `Catch ${count} fish in a row`;
  if (q.type === "bedre") return `Catch ${count} uncommon or rarer fish`;
  if (q.type === "art" && fish) return `Catch ${count} × ${fish.n}`;
  if (q.type === "tung" && fish) return `${fish.n}: ${q.kg} kg or more`;
  return `Catch ${count} fish`;
}

const QUEST_TYPES = ["fisk", "art", "perfekt", "rekke", "tung", "bedre"];
function newQuest(s, rnd) {
  const seen = FISH.filter(f => s.book[f.id] && f.r < 3);
  const open = s.quests.map(q => q.type);
  let pool = QUEST_TYPES.filter(t => !open.includes(t));
  if (seen.length < 2) pool = pool.filter(t => t !== "art" && t !== "tung");
  if (!seen.some(f => f.r >= 1)) pool = pool.filter(t => t !== "bedre");
  const type = s.questN < 1 ? "fisk" : s.questN < 2 ? "perfekt" : pool[Math.floor(rnd() * pool.length)];
  s.questN++;
  const lv = s.level, big = 1 + lv / 25, pay = Math.max(30, s.avg) * (has(s, "handel", 3) ? 1.3 : 1);
  const q = { type, have: 0, need: 1, coins: Math.round(pay * (4 + 3 * rnd()) * big), xp: Math.round(25 + 14 * lv) };
  const n = (a, b) => Math.round((a + Math.floor(rnd() * b)) * big);
  if (type === "fisk") { q.need = n(4, 4); }
  if (type === "perfekt") { q.need = n(2, 2); }
  if (type === "rekke") { q.need = 4 + Math.floor(rnd() * 3) + Math.min(6, Math.floor(lv / 6)); }
  if (type === "bedre") { q.need = n(2, 2); }
  if (type === "art") { const f = seen[Math.floor(rnd() * seen.length)]; q.f = f.id; q.need = f.r >= 2 ? 1 : n(2, 2); q.coins = Math.round(q.coins * (1 + .5 * f.r)); }
  if (type === "tung") { const f = seen[Math.floor(rnd() * seen.length)]; q.f = f.id; const k = f.min + (f.max - f.min) * .3; q.kg = k < 1 ? Math.round(k * 20) / 20 : Math.round(k * 2) / 2; q.coins = Math.round(q.coins * (1.2 + .4 * f.r)); }
  q.n = questTitle(q);
  return q;
}
const fillQuests = (s, rnd) => { while (s.quests.length < 3) s.quests.push(newQuest(s, rnd)); };
function questProgress(s, c, perfect) {
  for (const q of s.quests) {
    if (q.type === "fisk") q.have++;
    if (q.type === "perfekt" && perfect) q.have++;
    if (q.type === "rekke") q.have = Math.max(q.have, Math.min(s.streak, q.need));
    if (q.type === "bedre" && c.f.r >= 1) q.have++;
    if (q.type === "art" && c.f.id === q.f) q.have++;
    if (q.type === "tung" && c.f.id === q.f && c.kg >= q.kg) q.have++;
    q.have = Math.min(q.have, q.need);
  }
}
// hvert femte oppdrag gir Olavs kiste
const CHEST = 5;
function claim(s, i, rnd) {
  const q = s.quests[i]; if (!q || q.have < q.need) return null;
  s.coins += q.coins; s.stats.earned += q.coins; const ups = addXp(s, q.xp); let chest = null;
  if (++s.claimed % CHEST === 0) {
    const coins = q.coins * 4; s.coins += coins; s.stats.earned += coins; s.points++; chest = { coins, points: 1 };
  }
  s.quests.splice(i, 1); fillQuests(s, rnd); checkPages(s);
  return { q, ups, chest };
}

function land(s, c, perfect, rnd = Math.random) {
  const old = s.book[c.f.id], e = old || { n: 0, kg: 0, v: [] };
  const first = !old, record = !!old && c.kg > e.kg, before = starsOf(s, c.f.id);
  s.streak++; let value = price(s, c, perfect);
  const double = c.f.r < 3 && has(s, "lykke", 3) && rnd() < .06; if (double) value *= 2;
  e.n += double ? 2 : 1; e.kg = Math.max(e.kg, c.kg); if (c.v && !e.v.includes(c.v)) e.v.push(c.v);
  s.book[c.f.id] = e; s.coins += value;
  const st = s.stats; st.caught++; st.earned += value; st.totalKg += c.kg * (double ? 2 : 1); if (perfect) st.perfect++;
  if (c.v) st.shiny = (st.shiny || 0) + 1; if (c.giant) st.giants = (st.giants || 0) + 1; if (weather(s) === "regn") st.rain = (st.rain || 0) + 1;
  st.bestStreak = Math.max(st.bestStreak, s.streak);
  if (!st.heavy || c.kg > st.heavy.kg) st.heavy = { id: c.f.id, kg: c.kg };
  if (!st.rich || value > st.rich.val) st.rich = { id: c.f.id, val: value };
  s.dry = c.f.r >= 2 ? 0 : s.dry + 1;
  s.avg = Math.max(15, Math.round(s.avg * .95 + Math.min(value, s.avg * 6) * .05));
  const after = starsOf(s, c.f.id);
  let star = null;
  if (after > before) { const coins = Math.round(c.f.val * 5 * after * after * shopMult(s)); s.coins += coins; st.earned += coins; star = { n: after, coins }; }
  const xp = RAR[c.f.r].xp * (first ? 3 : 1) * (c.giant ? 3 : 1) + (star ? 30 * after : 0), ups = addXp(s, xp);
  questProgress(s, c, perfect);
  const pages = checkPages(s);
  return { first, record, xp, ups, value, star, double, pages };
}
function lose(s) { s.streak = 0; s.stats.lost++; for (const q of s.quests) if (q.type === "rekke" && q.have < q.need) q.have = 0; }

/* ---------- kampen med fisken ---------- */
// Hold inne for å dra. Slipp bare når den rykker eller hopper.
function fightStart(s, c, rnd, perfect) {
  const d = difficulty(s, c), r = c.f.r, forgiving = s.stats.caught < 10 && !c.tease;
  const strain = forgiving ? .38 : [1.22, 2.45, 3.25, 4.85, 2.75][r] *
    (.88 + .36 * c.size) * (c.giant ? 1.6 : 1) * Math.pow([1.35, 1.75, 2.75, 4.2, 6.3][r] / power(s), .64);
  return { d, strain, forgiving, sustained: !forgiving && r >= 2, pullHeld: 0,
    p: perfect ? (has(s, "hand", 5) ? .42 : .32) : .2, t: .25, stam: 1,
    run: 0, warn: 0, jump: 0, again: false, pattern: "pull", slack: 0, next: .95 + rnd() * 1.1, time: 0, ev: null,
    tol: (1 + .025 * s.gear.snore) * (has(s, "hand", 2) ? 1.12 : 1), reel: (1 + .03 * s.gear.snelle) * (has(s, "styrke", 1) ? 1.1 : 1),
    warnT: (forgiving ? .8 : [.65, .60, .55, .50, .65][r]) + (has(s, "hand", 3) ? .17 : 0),
    tire: has(s, "styrke", 3) ? 1.6 : 1, save: has(s, "styrke", 6) };
}
function fightStep(r, hold, dt, rnd) {
  r.ev = null; r.time += dt;
  const d = Math.min(r.d, 5), tired = 1 - r.stam;
  if (r.warn > 0) {
    if ((r.warn -= dt) <= 0) {
      if (r.pattern === "fake") r.ev = "fake";
      else if (r.pattern === "jump") { r.jump = .72; r.ev = "hopp"; }
      else { r.run = (r.pattern === "long" ? 1.25 : .58) + Math.min(.22, d * .09); r.ev = "rykk"; }
    }
  } else if (r.run > 0 || r.jump > 0) {
    r.run = Math.max(0, r.run - dt); r.jump = Math.max(0, r.jump - dt);
    if (!r.run && !r.jump) {
      r.stam = Math.max(0, r.stam - .16 * r.tire / (.7 + .3 * d));
      if (r.again) { r.again = false; r.pattern = "pull"; r.warn = r.warnT * .8; r.ev = "varsel"; }
    }
  } else if ((r.next -= dt) <= 0) {
    r.warn = r.warnT; r.next = Math.max(.85, 2.5 - .45 * d) + rnd() * 1.2 + tired; r.ev = "varsel";
    const pattern = rnd();
    r.pattern = r.forgiving ? "pull" : pattern < .08 ? "fake" : pattern < .22 ? "jump" : pattern < .39 ? "long" : "pull";
    r.again = !r.forgiving && d > 1.25 && pattern >= .39 && pattern < .59;
  }
  const running = r.run > 0, jumping = r.jump > 0, busy = running || jumping;
  if (!hold) r.pullHeld = 0;
  if (busy && hold) r.pullHeld += dt;
  const overload = r.sustained ? Math.max(0, r.pullHeld - .55) * 4 : 0;
  if (busy) r.t += hold ? dt * (r.strain * (jumping ? 1.35 : 1) * (1 - .24 * tired) / r.tol + overload) : -dt * .95;
  else if (hold) r.t += (Math.min(.64, .29 + .10 * d) - r.t) * Math.min(1, dt * 2.4);
  else r.t -= dt * .8;
  r.t = Math.max(0, r.t);
  const rate = .126 * r.reel / (.6 + .37 * d) * (1 + .6 * tired);
  if (!busy) { r.p += hold ? dt * rate : -dt * (.015 + .007 * d); if (hold) r.stam = Math.max(0, r.stam - dt * .045 / (.6 + .4 * d)); }
  else r.p -= dt * .011 * d;
  r.slack = hold ? 0 : r.slack + dt;
  if (r.t >= 1) { if (!r.save) return "snapp"; r.save = false; r.t = .55; r.ev = "holdt"; }
  if (r.slack > 4.5) return "slakk";
  if (r.p >= 1) return "fanget";
  if (r.p <= 0) return "borte";
  return null;
}

G.FV = { questTitle, RAR, FISH, RODS, BAITS, GEAR, CABIN, PLACES, TALENTS, TCOST, VAR, GIANT, DAY, KING, STARS, PAGES, CHEST, fresh, phase, power, need, kingReq, spawn, difficulty, strikeWindow,
  perfectBonus, streakMult, starsOf, totalStars, mastery, shopMult, price, price0, gearCost, offers, buy, learn, has, checkPages, readPage, addXp, newQuest, fillQuests, claim, land, lose, fightStart, fightStep,
  WEATHER, weather, FRENZY_MULT, NICE_STEP, NICE_MAX, openFind, FEATS, MEDALS, featTier, featReward, featReady, claimFeat };
if (typeof module !== "undefined") module.exports = G.FV;
})(typeof window !== "undefined" ? window : globalThis);
