/* Zen Mode — screens and game loop. */
(function () {
  const Z = window.Z;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const now = () => performance.now();
  const M = '−';

  // ---------- text markup → HTML ----------
  function fmt(s) {
    let h = esc(s);
    h = h.replace(/\{\{([\s\S]*?)\}\}/g, (m, a) => `<span class="eq">${a.replace(/\n/g, '<br>')}</span>`);
    h = h.replace(/\[\[([^|\]]*)\|([^\]]*)\]\]/g, '<span class="fr"><span>$1</span><span>$2</span></span>');
    h = h.replace(/([√∛])\(([^()]*)\)/g, '$1<span class="rad">$2</span>');
    h = h.replace(/\^\(([^()]*)\)/g, '<sup>$1</sup>').replace(/\^(−?\d+|[a-z])/g, '<sup>$1</sup>');
    h = h.replace(/___/g, '<span class="blank"></span>');
    return h.replace(/\n/g, '<br>');
  }
  Z.fmt = fmt;
  const num = (v) => (v < 0 ? M : '') + String(Math.round(Math.abs(v) * 1e6) / 1e6);

  const I = {
    flame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.4 1.8c.7 3.9 5.6 6 5.6 11.6a6 6 0 0 1-12 0c0-2.3 1-3.9 2.3-5 .1 2 .9 3.2 2.1 3.5-.5-4 .1-6.9 2-10.1z" fill="currentColor"/></svg>',
    gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle cx="15" cy="7" r="2.6" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="9" cy="17" r="2.6" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>',
    shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z" fill="currentColor"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L4 14h6l-1 8 9-12h-6z" fill="currentColor"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="3" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>',
    chest:
      '<svg class="chest" viewBox="0 0 120 100" aria-hidden="true"><g class="lid"><path d="M12 46 q0 -34 48 -34 q48 0 48 34z" fill="#e08a00"/><path d="M12 46 q0 -34 48 -34 q48 0 48 34" fill="none" stroke="#7a4300" stroke-width="5"/><path d="M52 14 h16 v32 h-16z" fill="#ffd45e"/></g>' +
      '<rect x="12" y="46" width="96" height="44" rx="6" fill="#c97400" stroke="#7a4300" stroke-width="5"/><rect x="52" y="46" width="16" height="44" fill="#ffd45e"/><rect x="50" y="52" width="20" height="18" rx="4" fill="#fff3c4" stroke="#7a4300" stroke-width="4"/></svg>',
  };

  const PRAISE = ['Nice', 'Clean', 'Yes', 'Sharp', 'Easy', 'Boom', 'Smooth', 'Locked in', 'Too good', 'Got it'];
  const TIER = ['', 'On fire', 'Inferno', 'Supernova'];
  const MULT = [1, 2, 3, 4];
  const tierOf = (c) => (c >= 20 ? 3 : c >= 10 ? 2 : c >= 5 ? 1 : 0);
  let R = null; // the current run

  // ---------- small UI helpers ----------
  function toast(html, cls) {
    const t = document.createElement('div');
    t.className = 'toast ' + (cls || '');
    t.innerHTML = html;
    $('#toasts').appendChild(t);
    setTimeout(() => t.classList.add('bye'), 2300);
    setTimeout(() => t.remove(), 2800);
  }
  function banner(title, sub, cls) {
    const b = document.createElement('div');
    b.className = 'banner ' + (cls || '');
    b.innerHTML = `<b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`;
    document.body.appendChild(b);
    setTimeout(() => b.remove(), 1500);
  }
  function fly(text, el, cls) {
    const [x, y] = el ? Z.fx.center(el) : [window.innerWidth / 2, window.innerHeight / 2];
    const f = document.createElement('div');
    f.className = 'fly ' + (cls || '');
    f.textContent = text;
    f.style.left = x + 'px';
    f.style.top = y + 'px';
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 900);
  }
  function praise(text, cls) {
    const p = document.createElement('div');
    p.className = 'praise ' + (cls || '');
    p.textContent = text;
    $('#scene').appendChild(p);
    setTimeout(() => p.remove(), 800);
  }
  function countTo(el, to, ms) {
    const from = Number(el.dataset.v || 0);
    el.dataset.v = to;
    if (from === to) return void (el.textContent = to);
    const t0 = now();
    (function step() {
      const k = Math.min(1, (now() - t0) / (ms || 400));
      el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    })();
  }
  function bump(el) {
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
  }
  // waits that end early when the run is quit
  function sleep(run, ms) {
    return new Promise((res) => {
      const done = () => {
        clearTimeout(id);
        run.wake.delete(done);
        res();
      };
      const id = setTimeout(done, ms);
      run.wake.add(done);
    });
  }
  function overlay(run, html, o) {
    o = o || {};
    return new Promise((res) => {
      const ov = $('#overlay');
      ov.innerHTML = html;
      ov.className = 'on ' + (o.cls || '');
      let t = 0,
        closed = false;
      const armAt = now() + (o.arm || 350);
      const close = () => {
        if (closed) return;
        closed = true;
        clearTimeout(t);
        if (run) run.wake.delete(close);
        ov.onclick = null;
        ov.className = '';
        ov.innerHTML = '';
        res();
      };
      if (o.auto) t = setTimeout(close, o.auto);
      if (run) run.wake.add(close);
      ov.onclick = () => {
        if (now() < armAt) return;
        if (o.onTap && o.onTap(ov, close) === false) return;
        close();
      };
    });
  }

  // ---------- home ----------
  function bar(p, cls) {
    return `<div class="bar ${cls || ''}"><i style="width:${Math.max(0, Math.min(100, p * 100)).toFixed(1)}%"></i></div>`;
  }
  function home() {
    const S = Z.S;
    Z.rollDay();
    const li = Z.levelInfo(S.xp),
      days = S.testDate ? Z.dayDiff(Z.today(), S.testDate) : null,
      dom = Z.domainStats(),
      rem = Z.rematchCount(S.section),
      mk = Z.mustKnow(S.section);
    const acc = S.day.ans ? Math.round((S.day.ok / S.day.ans) * 100) : 0,
      mins = Math.round(S.day.ms / 60000);
    const secs = S.section === 'both' ? ['math', 'rw'] : [S.section];
    const domRow = (d) =>
      `<button class="dom" data-dom="${d}"><span class="dn">${esc(Z.DOMAINS[d].name)}</span><span class="ds">${dom[d].seen}/${dom[d].n} skills seen</span>${bar(dom[d].m, Z.DOMAINS[d].sec)}<b>${Math.round(dom[d].m * 100)}%</b></button>`;
    $('#home').innerHTML = `
<header class="h-top">
  <div class="brand">Zen Mode<span>SAT</span></div>
  <div class="chip streak${S.streak.n ? ' lit' : ''}" aria-label="${S.streak.n} day streak">${I.flame}<b>${S.streak.n}</b><span>day${S.streak.n === 1 ? '' : 's'}</span></div>
  <button class="icon" id="bSet" aria-label="Settings">${I.gear}</button>
</header>
<section class="hero">
  <div class="hero-l">
    <div class="lv"><small>${esc(S.name || 'Zen')} · level</small><b>${li.L}</b></div>
    <div class="lv-t">${esc(Z.title(li.L))}</div>
    ${bar(li.into / li.need, 'xp')}
    <div class="lv-x"><b>${li.into}</b> / ${li.need} XP to level ${li.L + 1}</div>
  </div>
  <button class="hero-r" id="hBud" aria-label="Say hi to Yuzu"><span class="steam"><i></i><i></i><i></i></span>${Z.buddy(S.hat, 'idle')}<span class="tub"></span></button>
</section>
${
  days != null && days >= 0
    ? `<section class="count"><div class="cd"><b>${days === 0 ? 'Today' : days}</b><span>${days === 0 ? 'is test day' : days === 1 ? 'day until the SAT' : 'days until the SAT'}</span></div>
  <div class="mk"><span>Must-know skills locked in</span>${bar(mk.tot ? mk.got / mk.tot : 0, 'mint')}<b>${mk.got} of ${mk.tot}</b></div></section>`
    : ''
}
<div class="seg3" role="group" aria-label="What to practice">${[['math', 'Math'], ['both', 'Both'], ['rw', 'Reading & Writing']]
      .map(([k, n]) => `<button data-sec="${k}" class="${S.section === k ? 'on' : ''}" aria-pressed="${S.section === k}">${n}</button>`)
      .join('')}</div>
<button class="play" id="bPlay"><b>${S.day.ans ? 'Keep going' : 'Start'}</b><span>${rem ? rem + ' rematch' + (rem > 1 ? 'es' : '') + ' waiting for revenge' : 'Endless mix. A few seconds each.'}</span></button>
<section class="today" aria-label="Today">
  <div class="t-ring" style="--p:${Math.min(1, S.day.xp / S.goal)}"><div><b>${S.day.xp}</b><span>of ${S.goal} XP today</span></div></div>
  <div class="t-n"><b>${S.day.ans}</b><span>answered</span></div>
  <div class="t-n"><b>${acc}%</b><span>correct</span></div>
  <div class="t-n"><b>${mins}</b><span>minutes</span></div>
</section>
<section class="quests"><h2>Today's quests</h2>${Z.QUESTS.map((q) => {
      const s = Z.quest(q, S),
        v = Math.min(s.goal, s.v);
      return `<div class="quest${s.max ? ' done' : ''}"><span>${esc(s.name)}</span>${bar(v / s.goal, 'yuzu')}<b>${s.max ? 'Maxed' : v + '/' + s.goal}</b></div>`;
    }).join('')}</section>
<section class="doms"><h2>Skill map</h2><p class="hint">Tap an area to see its skills or drill just that.</p>
  ${secs.map((s) => `<h3>${s === 'math' ? 'Math' : 'Reading & Writing'}</h3>` + Object.keys(Z.DOMAINS).filter((d) => Z.DOMAINS[d].sec === s).map(domRow).join('')).join('')}
</section>
<section class="locker"><h2>Yuzu's looks</h2><div class="hats">${Z.HATS.map((h) => {
      const own = S.hats.includes(h.id);
      return `<button class="hat${own ? '' : ' locked'}${S.hat === h.id ? ' on' : ''}" data-hat="${h.id}" ${own ? '' : 'disabled'}><span class="hp">${own ? Z.buddy(h.id, 'open') : I.lock}</span><span>${esc(h.n)}</span><small>${own ? (S.hat === h.id ? 'Wearing' : 'Wear') : h.lvl ? 'Level ' + h.lvl : 'Mystery box'}</small></button>`;
    }).join('')}</div></section>
<section class="totals"><h2>All time</h2><div class="tt"><div><b>${S.tot.ans}</b><span>answered</span></div><div><b>${S.tot.best}</b><span>best combo</span></div><div><b>${S.tot.rem}</b><span>rematches won</span></div><div><b>${Math.round(S.tot.ms / 60000)}</b><span>minutes</span></div></div></section>
<footer class="foot">
  ${Z.storageOK ? '' : '<p class="warn">This browser is blocking saved data, so progress will reset when the page closes. Open the link in Safari or Chrome instead.</p>'}
  <p id="installTip"></p>
  <p>Questions here are original practice written for the Digital SAT skill list. For full timed tests, use the official <a href="https://bluebook.collegeboard.org/" target="_blank" rel="noopener">Bluebook practice tests</a> and <a href="https://www.khanacademy.org/test-prep/v2-sat-math" target="_blank" rel="noopener">Khan Academy</a>.</p>
</footer>`;
    installTip();
  }

  function installTip() {
    const el = $('#installTip');
    if (!el) return;
    const standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone;
    const framed = window.self !== window.top;
    if (standalone || framed) return;
    const ua = navigator.userAgent || '';
    if (Z.installEvt) el.innerHTML = '<button class="mini" id="bInstall">Install as an app</button>';
    else if (/iPhone|iPad|iPod/.test(ua)) el.textContent = 'Make it an app: tap Share, then “Add to Home Screen”. It works offline after that.';
    else if (/Android/.test(ua)) el.textContent = 'Make it an app: open the browser menu, then “Add to Home screen”.';
  }

  // ---------- sheets ----------
  function sheet(html) {
    const s = $('#sheet');
    s.innerHTML = `<div class="sh-bg" data-close="1"></div><div class="sh" role="dialog" aria-modal="true"><button class="icon sh-x" data-close="1" aria-label="Close">${I.x}</button>${html}</div>`;
    s.className = 'on';
  }
  function closeSheet() {
    const s = $('#sheet');
    s.className = '';
    s.innerHTML = '';
  }
  function settings() {
    const S = Z.S;
    sheet(`<h2>Settings</h2>
<label class="row" for="setName"><span>Name</span><input id="setName" type="text" maxlength="16" value="${esc(S.name)}" autocomplete="off"></label>
<label class="row" for="setDate"><span>Test date</span><input id="setDate" type="date" value="${esc(S.testDate || '')}"></label>
<div class="row"><span>Daily XP goal</span><div class="pick" id="setGoal">${[500, 1000, 2000, 4000].map((g) => `<button data-goal="${g}" class="${S.goal === g ? 'on' : ''}">${g}</button>`).join('')}</div></div>
<div class="row"><span>Sound effects</span><button class="tog${S.sound ? ' on' : ''}" id="setSound" role="switch" aria-checked="${S.sound}"><i></i></button></div>
<div class="row"><span>Music</span><button class="tog${S.music ? ' on' : ''}" id="setMusic" role="switch" aria-checked="${S.music}"><i></i></button></div>
<div class="row"><span>Vibration</span><button class="tog${S.haptic ? ' on' : ''}" id="setHaptic" role="switch" aria-checked="${S.haptic}"><i></i></button></div>
<div class="row col"><span>Start over</span><p class="hint">Erases levels, streak and the skill map on this device.</p><button class="mini danger" id="setReset">Erase my progress</button></div>
<p class="hint">Progress is saved on this device only. Add the page to your Home Screen so the phone keeps it.</p>`);
  }
  function skillSheet(d) {
    const D = Z.DOMAINS[d];
    const rows = Object.keys(Z.SKILLS)
      .filter((k) => Z.SKILLS[k].d === d)
      .map((k) => {
        const sk = Z.SKILLS[k],
          st = Z.S.sk[k] || { m: 0, n: 0, c: 0 };
        return `<div class="sk"><div class="sk-n"><b>${esc(sk.n)}</b><small>${st.n ? st.c + ' of ' + st.n + ' right' : 'Not seen yet'}${sk.tier === 1 ? ' · must-know' : ''}</small></div>${bar(st.m, D.sec)}<button class="mini" data-drill="${k}">Drill</button></div>`;
      })
      .join('');
    sheet(`<h2>${esc(D.name)}</h2><p class="hint">About ${Math.round(D.w * 100)}% of the ${D.sec === 'math' ? 'Math' : 'Reading and Writing'} section.</p><button class="btn wide" data-drilldom="${d}">Drill this whole area</button><div class="sks">${rows}</div>`);
  }

  // ---------- run / HUD ----------
  function show(id) {
    $$('.screen').forEach((s) => s.classList.toggle('on', s.id === id));
  }
  function roomy() {
    $('#stage').classList.remove('long');
    $('#play').classList.remove('tight');
  }
  function fireClass(t) {
    document.body.classList.remove('t1', 't2', 't3');
    if (t) document.body.classList.add('t' + t);
  }
  function hud(first) {
    if (!R) return; // the run was quit while something was still finishing
    const S = Z.S,
      li = Z.levelInfo(S.xp),
      t = tierOf(R.combo);
    const cb = $('#combo');
    $('b', cb).textContent = R.combo;
    cb.className = 'combo' + (R.combo >= 3 ? ' warm' : '') + (t ? ' hot' : '');
    if (first) $('#xp b').dataset.v = S.xp;
    countTo($('#xp b'), S.xp, 450);
    $('#lvlN').textContent = 'Lv ' + li.L;
    $('#lvlBar').style.width = (li.into / li.need) * 100 + '%';
    const m = MULT[t] * (S.boost > 0 ? 2 : 1);
    const mu = $('#mult');
    mu.innerHTML = (m > 1 ? `<span class="mx">×${m} XP</span>` : '') + (S.shield ? `<span class="sh-n">${I.shield}${S.shield}</span>` : '');
  }
  function segs(n, arr, label) {
    $('#segs').innerHTML = label
      ? `<span class="seg-l">${esc(label)}</span>`
      : Array.from({ length: n }, (v, i) => `<i class="${arr[i] === true ? 'ok' : arr[i] === false ? 'no' : i === arr.length ? 'cur' : ''}"></i>`).join('');
  }

  function start(focus, label) {
    Z.sfx.unlock();
    closeSheet();
    R = { on: true, wake: new Set(), combo: 0, best: 0, ok: 0, miss: 0, xp: 0, stage: 0, seg: [], levelUps: [], focus: focus || null, label: label || '' };
    show('play');
    $('#bud').innerHTML = Z.buddy(Z.S.hat, 'idle');
    $('#bud').dataset.rest = 'idle';
    $('#stage').innerHTML = '';
    roomy();
    hideFb();
    hud(true);
    Z.fx.resize();
    loop(R);
  }
  function quit() {
    if (!R) return;
    const run = R;
    run.on = false;
    Array.from(run.wake).forEach((f) => f());
    R = null;
    Z.fx.flame(0);
    fireClass(0);
    hideFb();
    $('#overlay').className = '';
    $('#overlay').innerHTML = '';
    $$('.fly, .banner, .praise').forEach((e) => e.remove());
    Z.saveNow();
    home();
    show('home');
    window.scrollTo(0, 0);
  }

  async function loop(run) {
    while (run.on) {
      run.stage++;
      await stageCards(run, 8);
      if (!run.on) return;
      await stageClear(run);
      if (!run.on) return;
      const k = run.stage % 3;
      if (k === 1) await matchStage(run);
      else if (k === 2) await blitzStage(run);
      else await bossStage(run);
      if (!run.on) return;
      await levels(run);
      if (!run.on) return;
      if (run.stage % 2 === 0) await chest(run);
    }
  }

  // ---------- scoring ----------
  function score(run, ok, info, o) {
    o = o || {};
    const S = Z.S;
    Z.rollDay();
    const t = Math.min(o.ms || 0, 45000);
    S.day.ans++;
    S.tot.ans++;
    S.day.ms += t;
    S.tot.ms += t;
    const td = Z.today();
    let streakUp = false;
    if (S.streak.last !== td) {
      S.streak.n = S.streak.last && Z.dayDiff(S.streak.last, td) === 1 ? S.streak.n + 1 : 1;
      S.streak.last = td;
      streakUp = S.streak.n > 1;
    }
    const before = tierOf(run.combo);
    let xp = 0,
      lost = false,
      shield = false;
    if (ok) {
      S.day.ok++;
      S.tot.ok++;
      run.combo++;
      run.ok++;
      if (run.combo > run.best) run.best = run.combo;
      if (run.combo > S.day.best) S.day.best = run.combo;
      if (run.combo > S.tot.best) S.tot.best = run.combo;
      xp = (o.base || 10) * MULT[tierOf(run.combo)] * (S.boost > 0 ? 2 : 1) + (info.fast && !o.noSpeed ? 3 : 0) + (info.rematch ? 10 : 0);
      if (info.rematch) {
        S.day.rem++;
        S.tot.rem++;
      }
    } else {
      run.miss++;
      if (S.shield > 0 && run.combo >= 3) {
        S.shield--;
        shield = true;
      } else {
        lost = run.combo >= 5;
        run.combo = 0;
      }
    }
    if (S.boost > 0) S.boost--;
    const after = tierOf(run.combo);
    give(run, xp);
    return { xp, tierUp: after > before ? after : 0, lost, shield, streakUp, rematch: ok && info.rematch, fast: ok && info.fast && !o.noSpeed };
  }
  function give(run, xp) {
    const S = Z.S;
    if (!xp) return void Z.save();
    const a = Z.levelInfo(S.xp).L;
    S.xp += xp;
    S.day.xp += xp;
    run.xp += xp;
    const b = Z.levelInfo(S.xp).L;
    for (let L = a + 1; L <= b; L++) run.levelUps.push(L);
    Z.save();
  }
  function goals(run) {
    const S = Z.S;
    for (const q of Z.QUESTS) {
      const s = Z.quest(q, S);
      if (!s.max && s.v >= s.goal) {
        S.day.done[q.id] = s.tier + 1;
        give(run, s.xp);
        toast(`<b>Quest done</b> ${esc(s.name)} <em>+${s.xp} XP</em>`, 'gold');
        Z.sfx.coin();
      }
    }
    if (S.day.xp >= S.goal * (S.day.goalHit + 1)) {
      S.day.goalHit++;
      toast(`<b>Daily goal${S.day.goalHit > 1 ? ' ×' + S.day.goalHit : ''}</b> ${S.day.xp} XP today`, 'gold');
      Z.fx.confetti(70);
      Z.sfx.level();
    }
    Z.save();
  }
  function react(run, r, ok, el, quiet) {
    const bud = $('#bud'),
      t = tierOf(run.combo);
    if (ok) {
      Z.sfx.ok(run.combo);
      if (r.rematch) Z.sfx.power();
      Z.buzz(12);
      const [x, y] = el ? Z.fx.center(el) : [window.innerWidth / 2, window.innerHeight * 0.6];
      Z.fx.burst(x, y, { n: 14 + Math.min(run.combo, 16) * 2, power: 1 + t * 0.2, colors: t ? ['#ffbe2e', '#ff7a1f', '#fff3b0'] : ['#2fe0b5', '#ffbe2e', '#f6f1e7'] });
      fly('+' + r.xp, el, 'xp');
      if (!quiet) praise(r.rematch ? 'Revenge' : r.fast && Math.random() < 0.4 ? 'Fast' : PRAISE[Math.floor(Math.random() * PRAISE.length)], r.rematch ? 're' : '');
      Z.mood(bud, 'joy', 700);
      bump($('#combo'));
      if (r.tierUp) {
        banner(TIER[r.tierUp], '×' + MULT[r.tierUp] + ' XP', 't' + r.tierUp);
        Z.sfx.fire();
        Z.buzz([20, 30, 60]);
        Z.fx.flame(r.tierUp);
        fireClass(r.tierUp);
        Z.fx.confetti(40);
        bud.dataset.rest = 'fire';
      }
    } else {
      Z.sfx.bad();
      Z.buzz([30, 40, 30]);
      Z.fx.shake($('#stage'));
      Z.mood(bud, 'sad', 1400);
      if (r.shield) toast(`${I.shield} <b>Shield used</b> combo saved`, 'blue');
      else if (r.lost) {
        Z.sfx.out();
        const [x, y] = Z.fx.center($('#combo'));
        Z.fx.smoke(x, y);
      }
      if (!r.shield) {
        Z.fx.flame(0);
        fireClass(0);
        bud.dataset.rest = 'idle';
      }
    }
    if (r.streakUp) toast(`${I.flame} <b>${Z.S.streak.n} day streak</b>`, 'gold');
    hud();
    goals(run);
  }
  async function levels(run) {
    while (run.on && run.levelUps.length) await levelUp(run, run.levelUps.shift());
  }
  async function levelUp(run, L) {
    const S = Z.S;
    const got = Z.HATS.filter((h) => h.lvl && h.lvl <= L && !S.hats.includes(h.id));
    got.forEach((h) => S.hats.push(h.id));
    if (got.length) {
      S.hat = got[got.length - 1].id;
      $('#bud').innerHTML = Z.buddy(S.hat, $('#bud').dataset.rest || 'idle');
    }
    Z.save();
    Z.sfx.level();
    Z.buzz([20, 40, 20, 40, 80]);
    Z.fx.confetti(130);
    await overlay(
      run,
      `<div class="ov lvup"><small>Level up</small><b class="huge">${L}</b><h2>${esc(Z.title(L))}</h2><div class="ov-bud">${Z.buddy(S.hat, 'joy')}</div>${
        got.length ? `<p class="unl">New look unlocked: <b>${esc(got.map((h) => h.n).join(', '))}</b></p>` : ''
      }<p class="tapc">Tap to keep going</p></div>`,
      { auto: 2600, cls: 'gold' }
    );
    hud();
  }

  // ---------- feedback sheet ----------
  function hideFb() {
    const fb = $('#fb');
    fb.className = 'fb';
    fb.innerHTML = '';
    fb.onclick = null;
  }
  function fbOk(run, text, why, ms) {
    return new Promise((res) => {
      const fb = $('#fb');
      fb.innerHTML = `<div class="fb-in"><div class="fb-h">${esc(text)}</div><div class="fb-x">${fmt(why)}</div></div>`;
      fb.className = 'fb ok on';
      const done = () => {
        clearTimeout(t);
        run.wake.delete(done);
        hideFb();
        res();
      };
      const t = setTimeout(done, ms);
      run.wake.add(done);
      fb.onclick = done;
    });
  }
  function fbNo(run, answerHtml, why) {
    return new Promise((res) => {
      const fb = $('#fb');
      fb.innerHTML = `<div class="fb-in"><div class="fb-h">Not quite</div><div class="fb-a"><span>Answer</span><b>${answerHtml}</b></div><div class="fb-x">${fmt(why)}</div><div class="fb-r">It comes back soon for a rematch.</div><button class="btn wide go" disabled>Got it</button></div>`;
      fb.className = 'fb no on';
      const btn = $('.go', fb);
      const done = () => {
        clearTimeout(t);
        run.wake.delete(done);
        hideFb();
        res();
      };
      const t = setTimeout(() => (btn.disabled = false), 450);
      run.wake.add(done);
      run.cont = () => {
        if (!btn.disabled) done();
      };
      btn.onclick = done;
    });
  }

  // ---------- one question ----------
  function tableHTML(t) {
    return `<div class="tbl"><table><thead><tr>${t.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows
      .map((r) => `<tr>${r.map((c, i) => (i === 0 ? `<th>${esc(c)}</th>` : `<td>${esc(c)}</td>`)).join('')}</tr>`)
      .join('')}</tbody></table></div>`;
  }
  function ask(run, card, o) {
    o = o || {};
    return new Promise((resolve) => {
      const st = $('#stage');
      const sk = Z.SKILLS[card.skill];
      run.pick = run.padKey = run.cont = null;
      const quitNow = () => {
        run.wake.delete(quitNow);
        if (!run.on) resolve({ ok: false, quit: true });
      };
      run.wake.add(quitNow);
      let h = `<div class="qa"><article class="card${card.boss ? ' boss' : ''}${card.rematch ? ' rematch' : ''}"><div class="tags"><span class="tag ${card.math ? 'm' : 'r'}">${esc(sk.n)}</span>${
        card.rematch ? '<span class="tag re">Rematch</span>' : ''
      }${card.boss ? '<span class="tag bo">Boss ×3</span>' : ''}</div>`;
      if (card.pre) h += `<div class="pre">${fmt(card.pre)}</div>`;
      if (card.table) h += tableHTML(card.table);
      if (card.fig) h += `<div class="figbox">${card.fig}</div>`;
      if (card.kind === 'spot') h += `<div class="q">Tap the part with the mistake.</div><div class="spot">${card.seg.map((s, i) => `<button class="seg" data-i="${i}">${esc(s)}</button>`).join(' ')}</div>`;
      else h += `<div class="q${Z.vlen(card.q) < 60 && !card.pre ? ' big' : ''}">${fmt(card.q)}</div>`;
      h += '</article></div>';
      let correctHtml = '';
      if (card.kind === 'mcq') {
        const mx = Math.max(...card.choices.map((c) => Z.vlen(c.t))),
          n = card.choices.length;
        const layout = n === 2 && mx <= 24 ? 'bin' : n === 4 && mx <= 13 ? 'grid' : 'list';
        const letters = card.letters || (layout === 'list' && card.pre);
        h += `<div class="ans ${layout}">${card.choices.map((c, i) => `<button class="opt" data-i="${i}">${letters ? `<span class="k">${'ABCD'[i]}</span>` : ''}<span class="t">${fmt(c.t)}</span></button>`).join('')}</div>`;
        const ci = card.choices.findIndex((c) => c.ok);
        correctHtml = (letters ? 'ABCD'[ci] + '. ' : '') + fmt(card.choices[ci].t);
      } else if (card.kind === 'pad') {
        const u = card.u || ['', ''];
        h += `<div class="pad"><div class="pad-d"><span class="pu">${esc(u[0])}</span><b id="padV"></b><span class="pu">${esc(u[1])}</span></div><div class="keys">${['7', '8', '9', 'del', '4', '5', '6', M, '1', '2', '3', '.', '0', 'ok']
          .map((k) => `<button class="key${k === 'ok' ? ' ok' : k === '0' ? ' zero' : ''}" data-k="${k}">${k === 'del' ? '⌫' : k === 'ok' ? 'Check' : k}</button>`)
          .join('')}</div></div>`;
        correctHtml = esc(u[0]) + num(card.ans) + esc(u[1]);
      } else {
        correctHtml = `<s>${esc(card.seg[card.bad])}</s> → ${esc(card.fix)}`;
      }
      st.classList.toggle('long', !!card.pre);
      st.innerHTML = h;
      st.scrollTop = 0;
      const qa = $('.qa', st);
      const play = $('#play');
      play.classList.remove('tight');
      if (qa) {
        // a passage that does not fit: tuck Yuzu into the corner for more room, and if it still has to scroll,
        // pin the question itself to the bottom of the card so it is always in view
        qa.scrollTop = 0;
        const over = () => qa.scrollHeight - qa.clientHeight > 22;
        if (over()) play.classList.add('tight');
        qa.classList.toggle('pin', over());
      }
      const t0 = now();
      let locked = false;

      async function finish(ok, el) {
        if (locked) return;
        locked = true;
        run.pick = null;
        const ms = now() - t0;
        const blank = $('.blank', st);
        if (blank && card.kind === 'mcq') {
          blank.innerHTML = fmt(card.choices.find((c) => c.ok).t);
          blank.classList.add(ok ? 'ok' : 'fix');
        }
        const info = Z.answer(card, ok, ms);
        const r = score(run, ok, info, { base: o.base || 10, ms });
        react(run, r, ok, el);
        if (ok) {
          if (card.boss) {
            Z.S.tot.boss++;
            Z.fx.confetti(90);
          }
          if (card.boss || card.rematch || card.pre || ms > 9000) await fbOk(run, r.rematch ? 'Revenge. +10 bonus' : card.boss ? 'Boss down' : 'Correct', card.x, card.pre ? 2200 : 1500);
          else await sleep(run, 520);
        } else {
          await fbNo(run, correctHtml, card.x);
        }
        run.cont = null;
        run.wake.delete(quitNow);
        resolve({ ok });
      }

      if (card.kind === 'mcq') {
        const btns = $$('.opt', st);
        const pick = (i) => {
          if (locked || !btns[i]) return;
          const ok = card.choices[i].ok;
          btns.forEach((b, j) => {
            b.disabled = true;
            if (card.choices[j].ok) b.classList.add('ok');
            else if (j === i) b.classList.add('no');
            else b.classList.add('dim');
          });
          finish(ok, btns[i]);
        };
        btns.forEach((b, i) => (b.onclick = () => pick(i)));
        run.pick = pick;
      } else if (card.kind === 'spot') {
        const btns = $$('.seg', st);
        const pick = (i) => {
          if (locked || !btns[i]) return;
          const ok = i === card.bad;
          btns.forEach((b, j) => {
            b.disabled = true;
            if (j === card.bad) {
              b.classList.add('ok');
              b.innerHTML = `<s>${esc(card.seg[j])}</s> ${esc(card.fix)}`;
            } else if (j === i) b.classList.add('no');
          });
          finish(ok, btns[i]);
        };
        btns.forEach((b, i) => (b.onclick = () => pick(i)));
        run.pick = pick;
      } else {
        let v = '';
        const out = $('#padV', st);
        const key = (k) => {
          if (locked) return;
          if (k === 'del') v = v.slice(0, -1);
          else if (k === 'ok') {
            if (!/\d/.test(v)) return;
            const val = parseFloat(v.replace(M, '-'));
            const ok = Math.abs(val - card.ans) < 1e-6;
            $('.pad-d', st).classList.add(ok ? 'ok' : 'no');
            $$('.key', st).forEach((b) => (b.disabled = true));
            return finish(ok, $('.pad-d', st));
          } else if (k === M) v = v.startsWith(M) ? v.slice(1) : M + v;
          else if (k === '.') {
            if (!v.includes('.')) v += v === '' || v === M ? '0.' : '.';
          } else if (v.replace(/\D/g, '').length < 7) v += k;
          out.textContent = v;
          Z.sfx.tap();
        };
        $$('.key', st).forEach((b) => (b.onclick = () => key(b.dataset.k)));
        run.padKey = key;
      }
    });
  }

  // ---------- stages ----------
  async function stageCards(run, n) {
    run.seg = [];
    for (let i = 0; i < n && run.on; i++) {
      segs(n, run.seg, run.label);
      const r = await ask(run, Z.next({ focus: run.focus }));
      if (!run.on) return;
      run.seg.push(r.ok);
      segs(n, run.seg, run.label);
      await levels(run);
    }
  }
  async function stageClear(run) {
    const S = Z.S,
      okN = run.seg.filter(Boolean).length,
      n = run.seg.length,
      perfect = okN === n,
      bonus = perfect ? 40 : 15;
    S.tot.stages++;
    give(run, bonus);
    Z.sfx.stage();
    Z.fx.rain(perfect ? 70 : 30);
    const nxt = ['a boss question', 'match round', 'blitz round'][run.stage % 3];
    await overlay(
      run,
      `<div class="ov clear"><small>Stage ${run.stage}</small><h2>${perfect ? 'Perfect' : 'Clear'}</h2><p class="st">${okN} of ${n} right · best combo ${run.best}</p><b class="plus">+${bonus} XP</b><p class="tapc">Next up: ${nxt}</p></div>`,
      { auto: 1700 }
    );
    hud();
    goals(run);
  }

  function miss(run) {
    // a wrong tap inside a mini-game: breaks the combo but is not a full question
    const S = Z.S;
    let shield = false,
      lost = false;
    if (S.shield > 0 && run.combo >= 3) {
      S.shield--;
      shield = true;
    } else {
      lost = run.combo >= 5;
      run.combo = 0;
    }
    run.miss++;
    react(run, { xp: 0, shield, lost }, false, null, true);
  }

  function matchStage(run) {
    return new Promise((res) => {
      const b = Z.matchBoard();
      const L = b.pairs.map((p, i) => ({ i, t: p.l })),
        Rt = Z.shuffle(b.pairs.map((p, i) => ({ i, t: p.r })));
      segs(0, [], 'Match round');
      const st = $('#stage');
      roomy();
      st.innerHTML = `<div class="mini-h"><span class="tag ma">Match</span><h3>${esc(b.title)}</h3></div><div class="match"><div class="mcol">${L.map((x) => `<button class="tile" data-s="l" data-i="${x.i}">${fmt(x.t)}</button>`).join('')}</div><div class="mcol">${Rt.map(
        (x) => `<button class="tile r" data-s="r" data-i="${x.i}">${fmt(x.t)}</button>`
      ).join('')}</div></div>`;
      let sel = null,
        done = 0,
        t0 = now();
      const wrong = {};
      const end = () => {
        run.wake.delete(end);
        res();
      };
      run.wake.add(end);
      $$('.tile', st).forEach((tile) => {
        tile.onclick = () => {
          if (tile.classList.contains('done') || !run.on) return;
          Z.sfx.tap();
          if (!sel || sel.dataset.s === tile.dataset.s) {
            if (sel) sel.classList.remove('sel');
            sel = sel === tile ? null : tile;
            if (sel) sel.classList.add('sel');
            return;
          }
          const a = sel,
            i = tile.dataset.i;
          sel = null;
          a.classList.remove('sel');
          if (a.dataset.i === i) {
            const p = b.pairs[i],
              ms = now() - t0;
            t0 = now();
            [a, tile].forEach((x) => x.classList.add('done'));
            done++;
            if (p.skill) Z.answer({ id: p.id, skill: p.skill }, !wrong[i], ms);
            const r = score(run, true, { fast: false, rematch: false }, { base: 5, noSpeed: true, ms });
            Z.sfx.pair(done);
            react(run, r, true, tile, true);
            if (done === b.pairs.length) {
              const clean = !Object.keys(wrong).length;
              if (clean) {
                give(run, 15);
                fly('Flawless +15', st, 'xp');
              }
              hud();
              setTimeout(end, 650);
            }
          } else {
            wrong[i] = wrong[a.dataset.i] = 1;
            [a, tile].forEach((x) => {
              x.classList.remove('bad');
              void x.offsetWidth;
              x.classList.add('bad');
            });
            miss(run);
          }
        };
      });
    });
  }

  async function blitzStage(run) {
    const cards = Z.blitz(45);
    if (cards.length < 8) return;
    Z.sfx.go();
    await overlay(run, `<div class="ov blz"><small>Bonus round</small><h2>Blitz</h2><p class="st">30 seconds. Two choices each. Go.</p></div>`, { auto: 1500, cls: 'blue' });
    if (!run.on) return;
    await new Promise((res) => {
      const T = 30000,
        st = $('#stage');
      segs(0, [], 'Blitz');
      roomy();
      st.innerHTML = `<div class="blitz"><div class="bz-top"><span class="tag bl">Blitz</span><div class="bar time"><i id="bzBar" style="width:100%"></i></div><b id="bzN">0</b></div><div id="bzQ" class="bz-q"></div></div>`;
      let i = 0,
        okN = 0,
        t0 = 0,
        busy = false,
        over = false,
        lastTick = 6;
      const tEnd = now() + T;
      const stop = () => {
        if (over) return;
        over = true;
        run.wake.delete(stop);
        run.pick = null;
        res(okN);
      };
      run.wake.add(stop);
      const showQ = () => {
        if (over) return;
        const c = cards[i % cards.length];
        i++;
        busy = false;
        $('#bzQ').innerHTML = `<article class="card"><div class="q big">${fmt(c.q)}</div></article><div class="ans bin">${c.choices.map((ch, j) => `<button class="opt" data-i="${j}"><span class="t">${fmt(ch.t)}</span></button>`).join('')}</div>`;
        t0 = now();
        const btns = $$('.opt', st);
        const pick = (j) => {
          if (busy || over || !btns[j]) return;
          busy = true;
          const ok = c.choices[j].ok,
            ms = now() - t0;
          btns.forEach((bn, k) => {
            bn.disabled = true;
            if (c.choices[k].ok) bn.classList.add('ok');
            else if (k === j) bn.classList.add('no');
          });
          const blank = $('.blank', st);
          if (blank) {
            blank.innerHTML = fmt(c.choices.find((x) => x.ok).t);
            blank.classList.add(ok ? 'ok' : 'fix');
          }
          const info = Z.answer(c, ok, ms);
          const r = score(run, ok, { fast: false, rematch: info.rematch }, { base: 5, noSpeed: true, ms });
          react(run, r, ok, btns[j], true);
          if (ok) {
            okN++;
            $('#bzN').textContent = okN;
          }
          setTimeout(showQ, ok ? 170 : 750);
        };
        btns.forEach((bn, j) => (bn.onclick = () => pick(j)));
        run.pick = pick;
      };
      (function tick() {
        if (over) return;
        const left = tEnd - now();
        const barEl = $('#bzBar');
        if (barEl) barEl.style.width = Math.max(0, (left / T) * 100) + '%';
        const s = Math.ceil(left / 1000);
        if (s < lastTick && s > 0) {
          lastTick = s;
          Z.sfx.tick();
        }
        if (left <= 0) return stop();
        requestAnimationFrame(tick);
      })();
      showQ();
    }).then(async (okN) => {
      if (!run.on) return;
      const bonus = okN * 2;
      give(run, bonus);
      Z.sfx.stage();
      Z.fx.rain(40);
      $('#stage').innerHTML = '';
      await overlay(run, `<div class="ov blz"><small>Blitz over</small><b class="huge">${okN}</b><h2>right in 30 seconds</h2><b class="plus">+${bonus} bonus XP</b></div>`, { auto: 1900, cls: 'blue' });
      hud();
    });
  }

  async function bossStage(run) {
    Z.sfx.boss();
    Z.buzz([60, 40, 60]);
    await overlay(run, `<div class="ov boss"><small>Stage ${run.stage} boss</small><h2>Boss question</h2><p class="st">A full-size one. Take your time. Triple XP.</p></div>`, { auto: 1700, cls: 'red' });
    if (!run.on) return;
    segs(0, [], 'Boss');
    await ask(run, Z.boss(), { base: 30 });
  }

  function rollReward() {
    const S = Z.S,
      r = Math.random();
    const loot = Z.HATS.filter((h) => !h.lvl && !S.hats.includes(h.id));
    if (r < 0.12 && loot.length) return { k: 'hat', hat: loot[Math.floor(Math.random() * loot.length)] };
    if (r < 0.32 && S.shield < 3) return { k: 'shield' };
    if (r < 0.47) return { k: 'boost' };
    const xp = [40, 50, 60, 80, 100, 150][Math.floor(Math.pow(Math.random(), 1.6) * 6)];
    return { k: 'xp', xp };
  }
  async function chest(run) {
    const S = Z.S,
      rw = rollReward();
    S.tot.chests++;
    let opened = false;
    Z.sfx.coin();
    await overlay(run, `<div class="ov box"><small>Mystery box</small><div class="chest-w">${I.chest}</div><h2 id="boxT">Tap to open</h2><p class="st" id="boxS">You earned it.</p></div>`, {
      cls: 'gold',
      arm: 250,
      onTap(ov, close) {
        if (opened) return true;
        opened = true;
        ov.classList.add('open');
        Z.sfx.chest();
        Z.buzz([20, 30, 20, 30, 60]);
        Z.fx.confetti(90);
        let t = '',
          s = '';
        if (rw.k === 'xp') {
          give(run, rw.xp);
          t = '+' + rw.xp + ' XP';
          s = 'Straight into your level bar.';
        } else if (rw.k === 'shield') {
          S.shield++;
          t = 'Combo shield';
          s = 'Your next miss will not break your combo.';
        } else if (rw.k === 'boost') {
          S.boost = 15;
          t = 'Double XP';
          s = 'Your next 15 answers pay double.';
        } else {
          S.hats.push(rw.hat.id);
          S.hat = rw.hat.id;
          $('#bud').innerHTML = Z.buddy(S.hat, $('#bud').dataset.rest || 'idle');
          t = rw.hat.n;
          s = 'A new look for Yuzu. Already on.';
        }
        Z.save();
        $('#boxT').textContent = t;
        $('#boxS').textContent = s;
        setTimeout(close, 2300);
        return false;
      },
    });
    hud();
    await levels(run);
  }

  // ---------- events ----------
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button, [data-close], a');
    if (!t) return;
    if (t.dataset.close) return closeSheet();
    if (t.id === 'bPlay') return start();
    if (t.id === 'quit') return quit();
    if (t.id === 'bSet') return settings();
    if (t.id === 'hBud') {
      Z.sfx.unlock();
      Z.sfx.ok(Math.floor(Math.random() * 6));
      Z.mood(t, 'joy', 700);
      const [x, y] = Z.fx.center(t);
      return Z.fx.burst(x, y, { n: 12 });
    }
    if (t.id === 'bInstall' && Z.installEvt) {
      Z.installEvt.prompt();
      Z.installEvt = null;
      return installTip();
    }
    if (t.dataset.sec) {
      Z.S.section = t.dataset.sec;
      Z.saveNow();
      Z.sfx.tap();
      return home();
    }
    if (t.dataset.dom) return skillSheet(t.dataset.dom);
    if (t.dataset.drill) {
      const k = t.dataset.drill;
      return start((s) => s === k, Z.SKILLS[k].n);
    }
    if (t.dataset.drilldom) {
      const d = t.dataset.drilldom;
      return start((s) => Z.SKILLS[s].d === d, Z.DOMAINS[d].name);
    }
    if (t.dataset.hat && !t.disabled) {
      Z.S.hat = t.dataset.hat;
      Z.saveNow();
      Z.sfx.tap();
      return home();
    }
    if (t.dataset.goal) {
      Z.S.goal = Number(t.dataset.goal);
      Z.saveNow();
      $$('#setGoal button').forEach((b) => b.classList.toggle('on', b === t));
      return home();
    }
    if (t.id === 'setSound' || t.id === 'setMusic' || t.id === 'setHaptic') {
      const k = { setSound: 'sound', setMusic: 'music', setHaptic: 'haptic' }[t.id];
      Z.S[k] = !Z.S[k];
      t.classList.toggle('on', Z.S[k]);
      t.setAttribute('aria-checked', Z.S[k]);
      Z.saveNow();
      if (k === 'haptic') Z.buzz(20);
      else Z.audio.sync();
      if (k === 'sound') Z.sfx.ok(3);
      return;
    }
    if (t.id === 'setReset') {
      if (t.dataset.sure) {
        Z.reset();
        closeSheet();
        home();
        return toast('<b>Progress erased</b> Fresh start.');
      }
      t.dataset.sure = 1;
      t.textContent = 'Tap again to erase everything';
    }
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'setName') {
      Z.S.name = e.target.value.trim().slice(0, 16) || 'Zen';
      Z.saveNow();
      home();
    }
    if (e.target.id === 'setDate') {
      Z.S.testDate = e.target.value || '';
      Z.saveNow();
      home();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === 'Escape') {
      if ($('#sheet').className) return closeSheet();
      if (R) return quit();
    }
    if (!R) {
      if (e.key === 'Enter' && $('#home').classList.contains('on') && !$('#sheet').className) start();
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if ($('#overlay').className) return $('#overlay').click();
      if (R.cont) return R.cont();
      if (R.padKey) return R.padKey('ok');
    }
    if (R.padKey && $('#padV')) {
      if (/^\d$/.test(e.key)) return R.padKey(e.key);
      if (e.key === 'Backspace') return R.padKey('del');
      if (e.key === '-') return R.padKey(M);
      if (e.key === '.') return R.padKey('.');
    }
    if (/^[1-4]$/.test(e.key) && R.pick) R.pick(Number(e.key) - 1);
  });
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    Z.installEvt = e;
    installTip();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) Z.saveNow();
    else if (!R) home();
  });
  window.addEventListener('pagehide', () => Z.saveNow());

  // ---------- boot ----------
  Z.init();
  Z.load();
  Z.audio.preload();
  home();
  show('home');
  let framed = true;
  try {
    framed = window.self !== window.top;
  } catch (e) {}
  if (!framed && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    try {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    } catch (e) {}
  }
})();
