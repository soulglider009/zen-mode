/* Zen Mode — saved progress, the question registry, and the scheduler (coverage first, missed items come back). */
(function () {
  const Z = window.Z;
  const KEY = 'zenmode.v1';

  // ---------- dates ----------
  const pad2 = (v) => String(v).padStart(2, '0');
  const today = () => {
    const d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  };
  const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00:00').getTime() - new Date(a + 'T12:00:00').getTime()) / 864e5);
  Z.today = today;
  Z.dayDiff = dayDiff;

  // ---------- saved state ----------
  const freshDay = () => ({ date: today(), xp: 0, ans: 0, ok: 0, ms: 0, best: 0, rem: 0, done: {}, goalHit: 0 });
  function fresh() {
    return {
      v: 1, name: 'Zen', section: 'both', sound: true, music: true, haptic: true, goal: 1000, testDate: '2026-12-05',
      xp: 0, turn: 0, streak: { n: 0, last: '' }, day: freshDay(),
      tot: { ans: 0, ok: 0, best: 0, ms: 0, rem: 0, boss: 0, stages: 0, chests: 0 },
      sk: {}, u: {}, shield: 0, boost: 0, hats: ['yuzu'], hat: 'yuzu',
    };
  }
  Z.storageOK = true;
  Z.load = function () {
    let s = null;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) s = JSON.parse(raw);
    } catch (e) {
      Z.storageOK = false;
    }
    const d = fresh();
    if (s && s.v === 1) {
      Object.assign(d, s);
      d.day = Object.assign(freshDay(), s.day || {});
      d.tot = Object.assign(fresh().tot, s.tot || {});
      d.streak = Object.assign({ n: 0, last: '' }, s.streak || {});
      if (!Array.isArray(d.hats) || !d.hats.length) d.hats = ['yuzu'];
    }
    Z.S = d;
    Z.rollDay();
  };
  Z.saveNow = function () {
    try {
      localStorage.setItem(KEY, JSON.stringify(Z.S));
    } catch (e) {
      Z.storageOK = false;
    }
  };
  let saveT = 0;
  Z.save = function () {
    clearTimeout(saveT);
    saveT = setTimeout(Z.saveNow, 200);
  };
  Z.reset = function () {
    const keep = { name: Z.S.name, sound: Z.S.sound, music: Z.S.music, haptic: Z.S.haptic, testDate: Z.S.testDate, section: Z.S.section, goal: Z.S.goal };
    Z.S = Object.assign(fresh(), keep);
    Z.saveNow();
  };
  Z.rollDay = function () {
    const t = today(),
      S = Z.S;
    if (S.day.date !== t) S.day = freshDay();
    if (S.streak.last && dayDiff(S.streak.last, t) > 1) S.streak.n = 0;
  };

  // ---------- levels & unlocks ----------
  Z.need = (L) => 60 + 30 * L;
  Z.levelInfo = function (xp) {
    let L = 1,
      rem = xp;
    while (rem >= Z.need(L)) {
      rem -= Z.need(L);
      L++;
    }
    return { L, into: rem, need: Z.need(L) };
  };
  const TITLES = [[1, 'Rookie'], [3, 'Warming Up'], [6, 'Locked In'], [10, 'Cooking'], [15, 'Sharp'], [20, 'Menace'], [28, 'Machine'], [36, 'Elite'], [45, 'Legend'], [60, 'Final Boss']];
  Z.title = (L) => {
    let t = TITLES[0][1];
    for (const [lv, name] of TITLES) if (L >= lv) t = name;
    return t;
  };
  // lvl: unlocks at that level; lvl 0: only from mystery boxes
  Z.HATS = [
    { id: 'yuzu', n: 'Yuzu', lvl: 1 }, { id: 'shades', n: 'Shades', lvl: 2 }, { id: 'band', n: 'Headband', lvl: 4 }, { id: 'phones', n: 'Headphones', lvl: 7 },
    { id: 'cap', n: 'Cap', lvl: 10 }, { id: 'crown', n: 'Crown', lvl: 14 }, { id: 'wizard', n: 'Wizard hat', lvl: 19 }, { id: 'halo', n: 'Halo', lvl: 25 },
    { id: 'grad', n: 'Grad cap', lvl: 32 }, { id: 'party', n: 'Party hat', lvl: 0 }, { id: 'flower', n: 'Flower', lvl: 0 }, { id: 'bow', n: 'Bow tie', lvl: 0 },
  ];
  // daily quests climb through tiers, so there is always a next one to chase
  Z.QUESTS = [
    { id: 'ans', n: (g) => `Answer ${g} questions`, goals: [50, 150, 300, 600, 1000], xp: [100, 200, 300, 500, 800], get: (S) => S.day.ans },
    { id: 'combo', n: (g) => `Hit a ${g} combo`, goals: [10, 20, 30, 50], xp: [100, 200, 300, 500], get: (S) => S.day.best },
    { id: 'rem', n: (g) => `Win ${g} rematches`, goals: [5, 15, 30, 60], xp: [100, 200, 300, 500], get: (S) => S.day.rem },
  ];
  Z.quest = function (q, S) {
    const tier = Math.min(Number(S.day.done[q.id]) || 0, q.goals.length),
      max = tier >= q.goals.length,
      i = max ? q.goals.length - 1 : tier;
    return { tier, max, goal: q.goals[i], xp: q.xp[i], name: q.n(q.goals[i]), v: q.get(S) };
  };

  // ---------- registry of everything that can be asked ----------
  const U = {};
  const bySkill = {};
  for (const k in Z.SKILLS) bySkill[k] = { st: [], g: [] };
  function reg(u) {
    if (!Z.SKILLS[u.skill]) return;
    U[u.id] = u;
    bySkill[u.skill][u.gen ? 'g' : 'st'].push(u.id);
  }
  const vlen = (s) => String(s).replace(/\[\[|\]\]|\{\{|\}\}|\^|[()|]/g, '').length;
  Z.vlen = vlen;
  Z.init = function () {
    (Z.GENS || []).forEach(reg);
    (Z.MATH_CARDS || []).forEach(reg);
    (Z.RW_ITEMS || []).forEach(reg);
    (Z.VOCAB || []).forEach((v) => {
      reg({ id: v.id + '#s', skill: 'vocab', tier: v.tier, v, kind: 'vs' });
      reg({ id: v.id + '#m', skill: 'vocab', tier: v.tier, v, kind: 'vm', fast: 1 });
    });
    for (const id in U) {
      const u = U[id];
      if (!u.gen && !u.kind && !u.seg && !u.pre && !u.table && u.q.length <= 95 && u.c.every((c) => vlen(c) <= 26)) u.fast = 1;
    }
  };
  Z.U = U;
  Z.bySkill = bySkill;

  // ---------- helpers ----------
  const rnd = (n) => Math.floor(Math.random() * n);
  function shuffle(a) {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) {
      const j = rnd(i + 1);
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  }
  Z.shuffle = shuffle;
  function wpick(arr, wf) {
    let tot = 0;
    const ws = arr.map((a) => {
      const w = Math.max(0, wf(a));
      tot += w;
      return w;
    });
    if (tot <= 0) return arr[rnd(arr.length)];
    let r = Math.random() * tot;
    for (let i = 0; i < arr.length; i++) {
      r -= ws[i];
      if (r <= 0) return arr[i];
    }
    return arr[arr.length - 1];
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const LET = ['A', 'B', 'C', 'D'];

  function meanings(v) {
    let pool = Z.VOCAB.filter((x) => x.id !== v.id && (!v.g || x.g !== v.g) && x.pos === v.pos);
    if (pool.length < 3) pool = Z.VOCAB.filter((x) => x.id !== v.id && (!v.g || x.g !== v.g));
    const out = [],
      gs = new Set();
    for (const x of shuffle(pool)) {
      if (x.g && gs.has(x.g)) continue;
      if (x.g) gs.add(x.g);
      out.push(x.m);
      if (out.length === 3) break;
    }
    return out;
  }

  // ---------- build a card ready to show ----------
  Z.card = function (id, o) {
    o = o || {};
    const u = U[id],
      st = Z.S.u[id],
      sec = Z.SKILLS[u.skill].sec;
    let c;
    if (u.gen) {
      const seed = st && st.b === 0 && st.sd != null ? st.sd : (Math.random() * 4294967296) >>> 0;
      const m = (Z.S.sk[u.skill] || {}).m || 0;
      const r = u.gen(Z.rng(seed), m < 0.4 ? 1 : m < 0.75 ? 2 : 3);
      c = { q: r.q, c: r.c, x: r.x, ans: r.ans, u: r.u, fig: r.fig, table: r.table, seed, canPad: !!(u.pad && r.ans !== undefined) };
    } else if (u.kind === 'vs') {
      c = { q: u.v.s, c: [u.v.w, ...u.v.no], x: `${cap(u.v.w)} = ${u.v.m}.` };
    } else if (u.kind === 'vm') {
      c = { q: `“${u.v.w}” most nearly means:`, c: [u.v.m, ...meanings(u.v)], x: u.v.s.replace('___', u.v.w) };
    } else if (u.seg) {
      c = { seg: u.seg, bad: u.bad, fix: u.fix, x: u.x };
    } else {
      c = { q: u.q, c: u.c, x: u.x, pre: u.pre, table: u.table, long: u.long };
    }
    c.id = id;
    c.skill = u.skill;
    c.tier = u.tier;
    c.math = sec === 'math';
    c.rematch = !!(st && st.w > 0 && st.b <= 3);
    if (c.c) {
      let order = shuffle(c.c.map((t, i) => i));
      if (o.two) order = shuffle([0, 1 + rnd(c.c.length - 1)]);
      c.choices = order.map((i) => ({ t: c.c[i], ok: i === 0 }));
      const pos = {};
      order.forEach((orig, at) => (pos[orig + 1] = at));
      const re = /\b[Cc]hoices? \d(?:(?:, and |, | and | or )\d)*/g;
      if (re.test(c.x)) {
        c.letters = true;
        c.x = c.x.replace(re, (m) => m.replace(/\d/g, (d) => (pos[d] !== undefined ? LET[pos[d]] : d)));
      }
    }
    c.kind = c.seg ? 'spot' : o.pad && c.canPad ? 'pad' : 'mcq';
    return c;
  };

  // ---------- scheduler ----------
  // box → [cards to wait, seconds to wait]. A miss drops to box 0 and climbs back one box per correct answer.
  const BOX = [[3, 0], [8, 0], [20, 120], [40, 600], [0, 3600], [0, 21600], [0, 86400], [0, 259200], [0, 691200], [0, 1814400]];
  const recent = [];
  let lastSkill = null,
    lastPre = false;
  const inSec = (skill, sec) => sec === 'both' || Z.SKILLS[skill].sec === sec;
  const hasContent = (k) => bySkill[k].st.length + bySkill[k].g.length > 0;

  function due(sec, focus) {
    const S = Z.S,
      now = Date.now() / 1000,
      out = [];
    for (const id in S.u) {
      const s = S.u[id];
      if (s.w > 0 && s.b <= 5 && s.t <= S.turn && s.d <= now) {
        const d = U[id];
        if (d && inSec(d.skill, sec) && (!focus || focus(d.skill)) && !recent.includes(id)) out.push(id);
      }
    }
    out.sort((a, b) => S.u[a].b - S.u[b].b || S.u[a].t - S.u[b].t);
    return out;
  }
  // everything still on the rematch ladder, due or not
  Z.rematchCount = function (sec) {
    let k = 0;
    for (const id in Z.S.u) {
      const s = Z.S.u[id];
      if (s.w > 0 && s.b <= 3 && U[id] && inSec(U[id].skill, sec)) k++;
    }
    return k;
  };

  function skillW(id) {
    const sk = Z.SKILLS[id],
      st = Z.S.sk[id];
    const need = !st || !st.n ? 2.2 : Math.max(0.05, Math.pow(1 - st.m, 1.4));
    return Z.DOMAINS[sk.d].w * sk.share * [0, 2.4, 1.2, 0.5][sk.tier] * need * (Z.READING.includes(id) ? 0.75 : 1);
  }
  function pickSkill(sec, focus) {
    let s = sec;
    if (s === 'both') s = Math.random() < 0.5 ? 'math' : 'rw';
    let ids = Object.keys(Z.SKILLS).filter((k) => Z.SKILLS[k].sec === s && (!focus || focus(k)) && hasContent(k));
    if (!ids.length) ids = Object.keys(Z.SKILLS).filter((k) => hasContent(k) && (!focus || focus(k)));
    if (!ids.length) ids = Object.keys(Z.SKILLS).filter(hasContent);
    const cand = ids.length > 1 ? ids.filter((k) => k !== lastSkill) : ids;
    return wpick(cand, (k) => skillW(k) * (lastPre && Z.READING.includes(k) ? 0.15 : 1));
  }
  const tierW = (t) => [0, 3, 1.6, 0.8][t] || 1;
  function pickUnit(skill) {
    const pool = bySkill[skill],
      S = Z.S;
    const gens = pool.g.filter((id) => !recent.includes(id));
    const fresh = pool.st.filter((id) => !S.u[id] && !recent.includes(id));
    if (gens.length && (!pool.st.length || Math.random() < (fresh.length ? 0.62 : 0.88)))
      return wpick(gens, (id) => tierW(U[id].tier) * (S.u[id] ? (S.u[id].w && S.u[id].b < 6 ? 1.4 : 0.6) : 2.2));
    if (fresh.length) return wpick(fresh, (id) => tierW(U[id].tier) * (U[id].long ? 0.5 : 1));
    const seen = pool.st.filter((id) => !recent.includes(id));
    if (!seen.length) return pool.g.length ? pool.g[rnd(pool.g.length)] : pool.st[rnd(pool.st.length)];
    seen.sort((a, b) => S.u[a].d - S.u[b].d);
    return seen[rnd(Math.min(4, seen.length))];
  }
  function remember(id, card) {
    recent.push(id);
    if (recent.length > 6) recent.shift();
    lastSkill = card.skill;
    lastPre = !!card.pre;
  }

  Z.next = function (o) {
    o = o || {};
    const sec = o.section || Z.S.section;
    const d = due(sec, o.focus);
    let id = null;
    if (d.length && Math.random() < (d.length >= 6 ? 0.85 : 0.55)) id = d[0];
    if (!id) id = pickUnit(pickSkill(sec, o.focus));
    const card = Z.card(id, { pad: Math.random() < 0.25 });
    remember(id, card);
    return card;
  };

  Z.answer = function (card, ok, ms) {
    const S = Z.S,
      now = Math.floor(Date.now() / 1000);
    S.turn++;
    if (!U[card.id]) return { rematch: false, fast: ms < 6500 };
    const u = S.u[card.id] || (S.u[card.id] = { b: -1, t: 0, d: 0, n: 0, w: 0 });
    const sk = S.sk[card.skill] || (S.sk[card.skill] = { m: 0, n: 0, c: 0 });
    u.n++;
    sk.n++;
    const fast = ms < (card.pre ? 15000 : 6500);
    let rematch = false;
    if (ok) {
      sk.c++;
      sk.m += (1 - sk.m) * (fast ? 0.3 : 0.2);
      if (u.b < 0) u.b = fast ? 7 : 5;
      else {
        if (u.w > 0 && u.b <= 3) rematch = true;
        u.b = Math.min(9, u.b + 1);
        delete u.sd;
      }
    } else {
      sk.m *= 0.6;
      u.w++;
      u.b = 0;
      if (card.seed != null) u.sd = card.seed;
    }
    u.t = S.turn + BOX[u.b][0];
    u.d = now + BOX[u.b][1];
    return { rematch, fast };
  };

  // quick two-choice cards for the timed round
  Z.blitz = function (n) {
    const sec = Z.S.section;
    const all = Object.keys(U).filter((id) => U[id].fast && inSec(U[id].skill, sec));
    const seen = all.filter((id) => Z.S.u[id]);
    const pool = seen.length >= n ? seen.concat(shuffle(all).slice(0, n)) : all;
    const out = [],
      used = {};
    let guard = 0;
    while (out.length < n && guard++ < 600 && pool.length) {
      const id = pool[rnd(pool.length)];
      used[id] = (used[id] || 0) + 1;
      if (used[id] > (U[id].gen ? 2 : 1)) continue;
      const c = Z.card(id, { two: true });
      if (c.choices.every((ch) => vlen(ch.t) <= 26)) out.push(c);
    }
    return out;
  };

  Z.matchBoard = function () {
    let sec = Z.S.section;
    if (sec === 'both') sec = Math.random() < 0.6 ? 'rw' : 'math';
    if (sec === 'math' || !Z.VOCAB.length)
      return { title: 'Match each idea to its formula', pairs: shuffle(Z.MATH_PAIRS).slice(0, 4).map((p) => ({ l: p.l, r: p.r, id: p.id, skill: null })) };
    const score = (v) => {
      const a = Z.S.u[v.id + '#m'],
        b = Z.S.u[v.id + '#s'];
      const missed = (a && a.w > 0 && a.b < 5) || (b && b.w > 0 && b.b < 5);
      return (missed ? 6 : 0) + (!a && !b ? 4 - v.tier : 0) + Math.random() * 2.5;
    };
    const sorted = Z.VOCAB.map((v) => [score(v), v]).sort((p, q) => q[0] - p[0]);
    const out = [],
      gs = new Set();
    for (const [, v] of sorted) {
      if (v.g && gs.has(v.g)) continue;
      if (v.g) gs.add(v.g);
      out.push(v);
      if (out.length === 4) break;
    }
    return { title: 'Match each word to its meaning', pairs: out.map((v) => ({ l: v.w, r: v.m, id: v.id + '#m', skill: 'vocab' })) };
  };

  Z.boss = function () {
    let sec = Z.S.section;
    if (sec === 'both') sec = Math.random() < 0.5 ? 'rw' : 'math';
    let ids = Object.keys(U).filter((id) => (sec === 'rw' ? Z.READING.includes(U[id].skill) : U[id].boss));
    if (!ids.length) ids = Object.keys(U);
    const id = wpick(ids, (k) => {
      const s = Z.S.u[k];
      return (!s ? 3 : s.w > 0 && s.b < 5 ? 4 : 0.4) * (U[k].long ? 1.5 : 1) * (recent.includes(k) ? 0 : 1);
    });
    const card = Z.card(id, {});
    card.boss = true;
    remember(id, card);
    return card;
  };

  // ---------- progress summaries ----------
  Z.domainStats = function () {
    const dom = {};
    for (const d in Z.DOMAINS) dom[d] = { m: 0, seen: 0, n: 0 };
    for (const k in Z.SKILLS) {
      const sk = Z.SKILLS[k],
        st = Z.S.sk[k],
        D = dom[sk.d];
      D.m += sk.share * (st ? st.m : 0);
      D.n++;
      if (st && st.n) D.seen++;
    }
    return dom;
  };
  Z.mustKnow = function (sec) {
    let tot = 0,
      got = 0;
    for (const k in Z.SKILLS) {
      const sk = Z.SKILLS[k];
      if (sk.tier !== 1 || !inSec(k, sec)) continue;
      tot++;
      const st = Z.S.sk[k];
      if (st && st.m >= 0.6 && st.n >= 3) got++;
    }
    return { got, tot };
  };
})();
