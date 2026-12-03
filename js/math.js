/* Zen Mode — math: endless question generators, concept cards, formula pairs.
   Text markup (rendered by Z.fmt): {{display math}}  [[top|bottom]] fraction  x^2  x^(1/2)  √(x)  ∛(x)  \n */
(function () {
  const Z = (window.Z = window.Z || {});
  const M = '−';

  // ---------- seeded random ----------
  Z.rng = function (seed) {
    let a = seed >>> 0;
    a = Math.imul(a ^ (a >>> 16), 0x45d9f3b);
    a = Math.imul(a ^ (a >>> 13), 0x45d9f3b) ^ 0x9e3779b9;
    const f = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const R = {
      f,
      i: (lo, hi) => lo + Math.floor(f() * (hi - lo + 1)),
      pick: (arr) => arr[Math.floor(f() * arr.length)],
      bool: (p = 0.5) => f() < p,
      nz: (lo, hi) => {
        let v;
        do v = R.i(lo, hi);
        while (v === 0);
        return v;
      },
      shuffle: (arr) => {
        const b = arr.slice();
        for (let i = b.length - 1; i > 0; i--) {
          const j = Math.floor(f() * (i + 1));
          [b[i], b[j]] = [b[j], b[i]];
        }
        return b;
      },
    };
    return R;
  };

  // ---------- formatting helpers ----------
  const dec = (v) => String(Math.round(v * 1e6) / 1e6);
  const n = (v) => (v < 0 ? M + dec(-v) : dec(v));
  const gcd = (a, b) => {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) [a, b] = [b, a % b];
    return a || 1;
  };
  function red(p, q) {
    if (q < 0) {
      p = -p;
      q = -q;
    }
    const g = gcd(p, q);
    return [p / g, q / g];
  }
  function fr(p, q) {
    [p, q] = red(p, q);
    return q === 1 ? n(p) : (p < 0 ? M : '') + '[[' + Math.abs(p) + '|' + q + ']]';
  }
  function fi(p, q) {
    [p, q] = red(p, q);
    return q === 1 ? n(p) : (p < 0 ? M : '') + Math.abs(p) + '/' + q;
  }
  function term(c, v, first) {
    if (c === 0) return '';
    const a = Math.abs(c);
    const body = (v && a === 1 ? '' : dec(a)) + v;
    return first ? (c < 0 ? M : '') + body : ' ' + (c < 0 ? M : '+') + ' ' + body;
  }
  function poly(cs, v = 'x') {
    let out = '';
    const d = cs.length - 1;
    cs.forEach((c, i) => {
      const p = d - i;
      out += term(c, p === 0 ? '' : p === 1 ? v : v + '^' + p, out === '');
    });
    return out || '0';
  }
  const lin = (a, b, v = 'x') => poly([a, b], v);
  const bn = (a, v = 'x') => (a === 0 ? v : `(${v} ${a < 0 ? M : '+'} ${Math.abs(a)})`); // (x + a)
  const pm = (v) => `${v < 0 ? M : '+'} ${dec(Math.abs(v))}`; // "+ 3" or "− 3"
  const par = (v) => (v < 0 ? `(${n(v)})` : dec(v));
  const fp = (a, b) => {
    if (a > b) [a, b] = [b, a];
    return bn(a) + bn(b);
  };
  const coef = (a) => (a === 1 ? '' : a === -1 ? M : n(a));
  function opts(correct, cands) {
    const out = [String(correct)];
    for (const c of cands) {
      const s = String(c);
      if (out.length < 4 && !out.includes(s)) out.push(s);
    }
    return out;
  }
  function nopts(ans, cands, fmt = n) {
    const seen = [ans];
    const has = (c) => seen.some((s) => Math.abs(s - c) < 1e-9);
    for (const c of cands) if (Number.isFinite(c) && seen.length < 4 && !has(c) && !(ans > 0 && c <= 0)) seen.push(c);
    let k = 1;
    while (seen.length < 4) {
      const c = ans + (k % 2 ? 1 : -1) * Math.ceil(k / 2);
      if (!has(c) && !(ans > 0 && c <= 0)) seen.push(c);
      k++;
    }
    return seen.map(fmt);
  }
  const sum = (a) => a.reduce((s, v) => s + v, 0);
  const isInt = Number.isInteger;

  // ---------- figures ----------
  function figRight(adj, opp, hyp, showA) {
    return (
      '<svg class="fig" viewBox="0 0 190 122" role="img" aria-label="right triangle">' +
      '<path d="M22 96 H150 V22 Z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M138 96 V84 H150" fill="none" stroke="currentColor" stroke-width="1.5"/>' +
      (showA
        ? '<path d="M48 96 A26 26 0 0 0 44.5 83" fill="none" stroke="currentColor" stroke-width="1.5"/><text x="55" y="91" font-size="12">A</text>'
        : '') +
      `<text x="88" y="115" text-anchor="middle">${adj}</text><text x="158" y="64">${opp}</text><text x="78" y="50" text-anchor="end">${hyp}</text></svg>`
    );
  }
  function figParallel(a, same) {
    const rad = (a * Math.PI) / 180;
    const dx = 55 / Math.tan(rad);
    const x2 = 95 - dx / 2,
      x1 = 95 + dx / 2;
    const xa = x2 + (85 - 108) / Math.tan(rad),
      xb = x2 + (85 - 8) / Math.tan(rad);
    const h = rad / 2;
    const g = [x2 + 24 * Math.cos(h), 85 - 24 * Math.sin(h) + 5];
    const q = same ? [x1 + 22 * Math.sin(h), 30 + 22 * Math.cos(h) + 5] : [x1 - 24 * Math.cos(h), 30 + 24 * Math.sin(h) + 5];
    const r = (v) => Math.round(v * 10) / 10;
    return (
      '<svg class="fig" viewBox="0 0 190 116" role="img" aria-label="parallel lines cut by a transversal">' +
      '<path d="M8 30 H182 M8 85 H182" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>' +
      `<path d="M${r(xa)} 108 L${r(xb)} 8" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".75"/>` +
      `<text x="${r(g[0])}" y="${r(g[1])}" text-anchor="middle" font-size="12">${a}°</text>` +
      `<text x="${r(q[0])}" y="${r(q[1])}" text-anchor="middle" class="ask">?</text></svg>`
    );
  }

  // ---------- generators ----------
  const GENS = [];
  const G = (id, skill, tier, gen, o) => GENS.push(Object.assign({ id: 'g-' + id, skill, tier, gen }, o || {}));
  const SOL = ['No solutions', 'Infinitely many', 'Exactly one'];

  /* ===== Algebra: linear equations ===== */
  G('lin-basic', 'lin1', 1, (R, L) => {
    const a = R.pick(L > 1 ? [2, 3, 4, 5, 6, 7, 8, -2, -3, -4] : [2, 3, 4, 5, 6]),
      x = R.i(-6, 9),
      b = R.nz(-9, 12),
      c = a * x + b;
    return {
      q: `Solve for x:{{${lin(a, b)} = ${n(c)}}}`,
      c: nopts(x, [-x, (c + b) / a, c - b].filter(isInt)),
      ans: x,
      x: `${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)}: ${n(a)}x = ${n(c - b)}. Divide by ${n(a)}: x = ${n(x)}.`,
    };
  }, { pad: 1 });

  G('lin-both', 'lin1', 1, (R) => {
    const a = R.i(3, 9),
      c = R.i(1, a - 1),
      x = R.i(-5, 8),
      b = R.nz(-9, 9),
      d = (a - c) * x + b;
    return {
      q: `Solve for x:{{${lin(a, b)} = ${lin(c, d)}}}`,
      c: nopts(x, [-x, (d + b) / (a - c), (d - b) / (a + c)].filter(isInt)),
      ans: x,
      x: `Move the x's to one side and the numbers to the other: ${coef(a - c)}x = ${n(d - b)}, so x = ${n(x)}.`,
    };
  }, { pad: 1 });

  G('lin-paren', 'lin1', 2, (R) => {
    const a = R.i(2, 6),
      x = R.i(-5, 9),
      b = R.nz(-6, 6),
      c = a * (x + b);
    return {
      q: `Solve for x:{{${a}${bn(b)} = ${n(c)}}}`,
      c: nopts(x, [c / a + b, c - b, (c - b) / a].filter(isInt)),
      ans: x,
      x: `Divide both sides by ${a} first: ${lin(1, b)} = ${n(c / a)}, so x = ${n(x)}.`,
    };
  }, { pad: 1 });

  G('lin-frac', 'lin1', 2, (R) => {
    const a = R.i(2, 6),
      b = R.nz(-6, 8),
      k = R.i(-4, 7),
      c = k + b,
      x = a * k;
    return {
      q: `Solve for x:{{[[x|${a}]] ${pm(b)} = ${n(c)}}}`,
      c: nopts(x, [a * c, k, a * (c + b)]),
      ans: x,
      x: `${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)} first: x/${a} = ${n(k)}. Then multiply by ${a}.`,
    };
  }, { pad: 1 });

  G('lin-count', 'lin1', 2, (R) => {
    const a = R.i(2, 6),
      k = R.nz(-5, 5),
      t = R.i(0, 2);
    const rhs = t === 0 ? lin(a, a * k + R.pick([-3, -2, -1, 1, 2, 3])) : t === 1 ? lin(a, a * k) : lin(a + R.pick([1, 2, 3]), a * k);
    return {
      q: `How many solutions?{{${a}${bn(k)} = ${rhs}}}`,
      c: [SOL[t], ...SOL.filter((s) => s !== SOL[t])],
      x:
        t === 0
          ? 'Same x-terms, different constants: the x cancels and leaves a false statement.'
          : t === 1
          ? 'Distribute and both sides are identical, so every x works.'
          : 'Different x-coefficients means exactly one solution.',
    };
  });

  /* ===== Algebra: linear functions ===== */
  G('slope-pts', 'linfn', 1, (R) => {
    const x1 = R.i(-4, 4),
      y1 = R.i(-5, 5),
      dx = R.pick([1, 2, 3, 4]),
      dy = R.pick([-6, -4, -3, -2, -1, 1, 2, 3, 4, 6]);
    const x2 = x1 + dx,
      y2 = y1 + dy;
    return {
      q: `Slope of the line through\n(${n(x1)}, ${n(y1)}) and (${n(x2)}, ${n(y2)})?`,
      c: opts(fr(dy, dx), [fr(-dy, dx), fr(dx, dy), fr(-dx, dy), fr(dy + 1, dx), fr(dy, dx + 1)]),
      x: `Rise over run: (${n(y2)} ${M} ${par(y1)}) / (${n(x2)} ${M} ${par(x1)}) = ${fi(dy, dx)}.`,
    };
  });

  G('slope-int', 'linfn', 1, (R) => {
    const m = R.nz(-6, 7),
      b = R.nz(-9, 9),
      ask = R.bool();
    return {
      q: `${ask ? 'Slope' : 'y-intercept'} of the line?{{y = ${lin(m, b)}}}`,
      c: nopts(ask ? m : b, [ask ? b : m, -(ask ? m : b), -(ask ? b : m)]),
      x: `In y = mx + b, m is the slope and b is the y-intercept. Here m = ${n(m)} and b = ${n(b)}.`,
    };
  }, { fast: 1 });

  G('slope-std', 'linfn', 2, (R) => {
    const a = R.pick([1, 2, 3, 4, 5, 6]),
      b = R.pick([-5, -4, -3, -2, 2, 3, 4, 5].filter((z) => Math.abs(z) !== a)),
      c = R.i(1, 12);
    return {
      q: `Slope of the line?{{${term(a, 'x', 1)}${term(b, 'y')} = ${c}}}`,
      c: opts(fr(-a, b), [fr(a, b), fr(-b, a), fr(b, a)]),
      x: `Solve for y and the x-coefficient is the slope. Shortcut for Ax + By = C: slope = ${M}A/B = ${fi(-a, b)}.`,
    };
  });

  G('lin-eval', 'linfn', 1, (R) => {
    const m = R.nz(-5, 6),
      b = R.nz(-9, 9),
      k = R.i(-4, 6),
      v = m * k + b;
    return {
      q: `{{f(x) = ${lin(m, b)}}}What is f(${n(k)})?`,
      c: nopts(v, [m * k - b, m + k + b, m * k, -v]),
      ans: v,
      x: `Plug in: ${n(m)}(${n(k)}) ${pm(b)} = ${n(v)}.`,
    };
  }, { pad: 1 });

  G('slope-perp', 'linfn', 2, (R) => {
    const p = R.pick([1, 2, 3, 4, 5]),
      q = R.pick([1, 2, 3, 5].filter((z) => z !== p)),
      s = R.pick([1, -1]),
      par2 = R.bool(0.35),
      b = R.nz(-6, 6);
    const m = fr(s * p, q);
    return {
      q: `A line is ${par2 ? 'parallel' : 'perpendicular'} to{{y = ${m === '1' ? '' : m === M + '1' ? M : m}x ${pm(b)}}}Its slope is:`,
      c: opts(par2 ? m : fr(-q, s * p), [m, fr(-s * p, q), fr(q, s * p), fr(-q, s * p)]),
      x: par2 ? 'Parallel lines have the same slope.' : 'Perpendicular slopes are negative reciprocals: flip the fraction and switch the sign.',
    };
  });

  G('intercepts', 'linfn', 2, (R) => {
    const m = R.pick([-4, -3, -2, 2, 3, 4, 5]),
      k = R.nz(-5, 6),
      b = -m * k,
      askX = R.bool();
    return {
      q: `${askX ? 'x' : 'y'}-intercept of the line?{{y = ${lin(m, b)}}}`,
      c: askX
        ? [`(${n(k)}, 0)`, `(0, ${n(b)})`, `(${n(-k)}, 0)`, `(${n(b)}, 0)`]
        : [`(0, ${n(b)})`, `(${n(k)}, 0)`, `(0, ${n(-b)})`, `(${n(b)}, 0)`],
      x: askX ? `Set y = 0: ${lin(m, b)} = 0 gives x = ${n(k)}.` : `Set x = 0: y = ${n(b)}.`,
    };
  });

  G('lin-from-two', 'linfn', 2, (R) => {
    const m = R.nz(-4, 5),
      b = R.nz(-6, 8),
      k = R.i(3, 6),
      v = m * k + b;
    return {
      q: `A linear function has f(0) = ${n(b)} and a slope of ${n(m)}.\nWhat is f(${k})?`,
      c: nopts(v, [m * k, m + b + k, b * k + m, m * k - b]),
      ans: v,
      x: `f(x) = ${lin(m, b)}, so f(${k}) = ${n(v)}.`,
    };
  }, { pad: 1 });

  /* ===== Algebra: linear word problems ===== */
  const CTX = [
    { s: 'A plumber charges{{C = %mh + %b}}dollars for a job that takes h hours.', m: 'The charge per hour', b: 'The flat fee before any hours', w: ['The total cost of the job', 'The number of hours worked'] },
    { s: 'A phone plan costs{{C = %mg + %b}}dollars for g gigabytes of data.', m: 'The cost per gigabyte', b: 'The base fee with no data used', w: ['The total bill', 'The gigabytes used'] },
    { s: "A candle's height in cm after t hours is{{h = %b − %mt}}", m: 'How many cm it burns down each hour', b: 'Its height before it is lit', w: ['The hours until it burns out', 'Its height after t hours'] },
    { s: 'A tank holds{{W = %b − %mt}}liters of water after draining for t minutes.', m: 'The liters drained each minute', b: 'The liters in the tank at the start', w: ['The minutes until the tank is empty', 'The liters left after t minutes'] },
    { s: 'A gym charges{{C = %mn + %b}}dollars for n months.', m: 'The monthly fee', b: 'The one-time sign-up fee', w: ['The total cost for n months', 'The number of months'] },
    { s: 'A plant is{{h = %mw + %b}}cm tall after w weeks.', m: 'How many cm it grows each week', b: 'Its height at week 0', w: ['Its height after w weeks', 'The number of weeks it has grown'] },
    { s: 'Maya has{{S = %mw + %b}}dollars saved after w weeks.', m: 'The dollars she saves each week', b: 'The dollars she started with', w: ['Her total savings after w weeks', 'The number of weeks she has saved'] },
    { s: 'A taxi ride of d miles costs{{C = %md + %b}}dollars.', m: 'The cost per mile', b: 'The starting fee', w: ['The total fare', 'The number of miles driven'] },
  ];
  G('lin-meaning', 'linword', 1, (R) => {
    const T = R.pick(CTX),
      m = R.i(2, 9),
      b = R.pick([20, 25, 30, 40, 50, 60, 75, 90]),
      askM = R.bool();
    return {
      q: `${T.s.replace('%m', m).replace('%b', b)}\nWhat does the ${askM ? m : b} represent?`,
      c: [askM ? T.m : T.b, askM ? T.b : T.m, ...T.w],
      x: 'The number multiplied by the variable is the rate of change. The number standing alone is the starting value.',
    };
  });

  G('lin-build', 'linword', 1, (R) => {
    const T = R.pick([
      ['A streaming service charges a $%b sign-up fee plus $%m per month.', 'Total cost after m months?', 'm'],
      ['A climber starts at %b meters and climbs %m meters each hour.', 'Height after h hours?', 'h'],
      ['A bike rental costs $%b plus $%m per hour.', 'Cost for h hours?', 'h'],
      ['Jay has %b trading cards and buys %m more each week.', 'Cards after w weeks?', 'w'],
      ['A pool holds %b gallons and gains %m gallons per minute.', 'Gallons after t minutes?', 't'],
    ]);
    const m = R.i(2, 9),
      b = R.pick([10, 12, 15, 20, 25, 30, 40, 50]),
      v = T[2];
    return {
      q: `${T[0].replace('%b', b).replace('%m', m)}\n${T[1]}`,
      c: [`${m}${v} + ${b}`, `${b}${v} + ${m}`, `${m + b}${v}`, `${m}(${v} + ${b})`],
      x: `The repeating amount (${m}) multiplies the variable. The one-time amount (${b}) is added once.`,
    };
  });

  G('lin-wsolve', 'linword', 1, (R) => {
    const m = R.i(2, 6),
      b = R.i(2, 9),
      k = R.i(3, 9),
      tot = m * k + b;
    const T = R.pick([
      [`A taxi charges $${b} plus $${m} per mile. A ride costs $${tot}.`, 'How many miles was the ride?'],
      [`A game costs $${b} plus $${m} per level pack. Sam paid $${tot} in all.`, 'How many level packs did Sam buy?'],
      [`A print shop charges $${b} for setup plus $${m} per poster. The bill was $${tot}.`, 'How many posters were printed?'],
    ]);
    return {
      q: `${T[0]}\n${T[1]}`,
      c: nopts(k, [tot / m, (tot + b) / m, tot - b].filter(isInt)),
      ans: k,
      x: `${m}x + ${b} = ${tot}. Subtract ${b}, then divide by ${m}: x = ${k}.`,
    };
  }, { pad: 1, boss: 1 });

  /* ===== Algebra: systems ===== */
  G('sys-elim', 'sys', 1, (R) => {
    const x = R.i(-3, 9),
      y = R.i(-4, 8),
      s = x + y,
      d = x - y,
      askX = R.bool(0.6);
    return {
      q: `{{x + y = ${n(s)}\nx ${M} y = ${n(d)}}}What is ${askX ? 'x' : 'y'}?`,
      c: nopts(askX ? x : y, [askX ? y : x, s, d, s - d]),
      ans: askX ? x : y,
      x: `Add the equations: 2x = ${n(s + d)}, so x = ${n(x)}. Then y = ${n(y)}.`,
    };
  }, { pad: 1 });

  G('sys-sub', 'sys', 1, (R) => {
    const a = R.i(2, 5),
      x = R.i(1, 8),
      k = x + a * x;
    return {
      q: `{{y = ${a}x\nx + y = ${k}}}What is x?`,
      c: nopts(x, [a * x, k / a, k - a].filter(isInt)),
      ans: x,
      x: `Substitute: x + ${a}x = ${k}, so ${a + 1}x = ${k} and x = ${x}.`,
    };
  }, { pad: 1 });

  G('sys-count', 'sys', 1, (R) => {
    const m = R.nz(-4, 5),
      b = R.i(-6, 6),
      t = R.i(0, 2);
    const m2 = t === 2 ? m + R.pick([-2, -1, 1, 2].filter((d) => m + d !== 0)) : m;
    const b2 = b + R.pick([-4, -3, -2, 2, 3, 4]);
    const e2 = t === 1 ? `2y = ${lin(2 * m, 2 * b)}` : `y = ${lin(m2, b2)}`;
    return {
      q: `How many solutions does the system have?{{y = ${lin(m, b)}\n${e2}}}`,
      c: [SOL[t], ...SOL.filter((s) => s !== SOL[t])],
      x:
        t === 0
          ? 'Same slope, different y-intercepts: parallel lines never meet.'
          : t === 1
          ? 'The second equation is the first one doubled. Same line, so every point works.'
          : 'Different slopes: the lines cross exactly once.',
    };
  });

  G('sys-word', 'sys', 2, (R) => {
    const p = R.i(3, 8),
      f = R.i(1, 4),
      a = 2 * p + f,
      b = p + f;
    const T = R.pick([
      ['burgers', 'fries', 'burger'],
      ['tacos', 'drink', 'taco'],
      ['shirts', 'hat', 'shirt'],
      ['tickets', 'snack', 'ticket'],
    ]);
    return {
      q: `2 ${T[0]} and 1 ${T[1]} cost $${a}.\n1 ${T[2]} and 1 ${T[1]} cost $${b}.\nHow much is one ${T[2]}?`,
      c: nopts(p, [f, b, a / 2].filter(isInt), (v) => '$' + v),
      ans: p,
      u: ['$', ''],
      x: `Subtract the second line from the first: one ${T[2]} = $${a} ${M} $${b} = $${p}.`,
    };
  }, { pad: 1, boss: 1 });

  /* ===== Algebra: inequalities ===== */
  G('ineq-solve', 'ineq', 1, (R) => {
    const a = R.i(2, 6),
      v = R.nz(-5, 6),
      b = R.nz(-8, 8),
      neg = R.bool(0.6),
      op = R.pick(['<', '>']);
    const A = neg ? -a : a,
      c = A * v + b;
    const flip = (o) => (o === '<' ? '>' : '<');
    const res = neg ? flip(op) : op;
    return {
      q: `Solve:{{${lin(A, b)} ${op} ${n(c)}}}`,
      c: [`x ${res} ${n(v)}`, `x ${flip(res)} ${n(v)}`, `x ${res} ${n(-v)}`, `x ${flip(res)} ${n(-v)}`],
      x: neg
        ? `Dividing by a negative (${n(A)}) flips the sign: x ${res} ${n(v)}.`
        : `${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)}, then divide by ${a}. Positive divisor, so the sign stays: x ${res} ${n(v)}.`,
    };
  });

  G('ineq-words', 'ineq', 1, (R) => {
    const k = R.pick([5, 10, 12, 18, 30, 50, 100]);
    const T = R.pick([
      ['is at most', '≤'], ['is at least', '≥'], ['is no more than', '≤'], ['is no fewer than', '≥'], ['is fewer than', '<'],
      ['is more than', '>'], ['has a minimum of', '≥'], ['has a maximum of', '≤'], ['exceeds', '>'], ['is below', '<'],
    ]);
    const why = { '≤': 'The number itself is allowed, and nothing bigger: ≤.', '≥': 'The number itself is allowed, and nothing smaller: ≥.', '<': 'Strictly smaller, so the number itself is not allowed: <.', '>': 'Strictly bigger, so the number itself is not allowed: >.' };
    return {
      q: `"x ${T[0]} ${k}" means:`,
      c: [`x ${T[1]} ${k}`, ...['≤', '≥', '<', '>'].filter((o) => o !== T[1]).map((o) => `x ${o} ${k}`)],
      x: why[T[1]],
    };
  }, { fast: 1 });

  G('ineq-point', 'ineq', 2, (R) => {
    const m = R.pick([1, 2, 3, -1, -2]),
      b = R.nz(-3, 4),
      up = R.bool(),
      op = up ? '>' : '<';
    const xs = R.shuffle([-2, -1, 0, 1, 2, 3]).slice(0, 4);
    const s = up ? 1 : -1;
    const pts = [
      [xs[0], m * xs[0] + b + s * R.i(1, 3)],
      [xs[1], m * xs[1] + b],
      [xs[2], m * xs[2] + b - s * R.i(1, 3)],
      [xs[3], m * xs[3] + b - s * R.i(2, 4)],
    ];
    const line = m * pts[0][0] + b;
    return {
      q: `Which point is a solution?{{y ${op} ${lin(m, b)}}}`,
      c: pts.map((p) => `(${n(p[0])}, ${n(p[1])})`),
      x: `At x = ${n(pts[0][0])} the line gives ${n(line)}, and ${n(pts[0][1])} ${op} ${n(line)} is true. A point exactly on the line doesn't count for ${op}.`,
    };
  });

  /* ===== Advanced: exponents & radicals ===== */
  G('exp-rules', 'exp', 1, (R) => {
    let a = R.i(2, 7);
    const b = R.i(2, 5),
      t = R.i(0, 2);
    if (a * b === a + b) a++;
    if (t === 0)
      return { q: `Simplify:{{x^${a} · x^${b}}}`, c: [`x^${a + b}`, `x^${a * b}`, `2x^${a + b}`, `2x^${a * b}`], x: 'Multiplying with the same base: add the exponents.' };
    if (t === 1)
      return { q: `Simplify:{{(x^${a})^${b}}}`, c: [`x^${a * b}`, `x^${a + b}`, `${b}x^${a}`, `${b}x^${a + b}`], x: 'A power raised to a power: multiply the exponents.' };
    return {
      q: `Simplify:{{[[x^${a + b}|x^${b}]]}}`,
      c: opts(`x^${a}`, [`x^${a + 2 * b}`, `[[1|x^${a}]]`, `x^${(a + b) * b}`, `x^${a + 1}`]),
      x: 'Dividing with the same base: subtract the exponents.',
    };
  }, { fast: 1 });

  G('exp-neg', 'exp', 1, (R) => {
    const t = R.i(0, 2);
    if (t === 0) {
      const b = R.pick([2, 3, 4, 5, 10]),
        e = R.pick(b > 4 ? [1, 2] : [1, 2, 3]),
        v = b ** e;
      return { q: `{{${b}^${M}${e}}}equals:`, c: [`[[1|${v}]]`, `${M}${v}`, `${M}[[1|${v}]]`, `${v}`], x: `A negative exponent means "one over": 1 / ${b}^${e} = 1/${v}. It does not make the number negative.` };
    }
    if (t === 1) {
      const k = R.i(2, 6);
      return { q: `Which is equal to{{x^${M}${k}}}`, c: [`[[1|x^${k}]]`, `${M}x^${k}`, `x^(1/${k})`, `${M}${k}x`], x: 'A negative exponent flips the term to the bottom of a fraction.' };
    }
    const b = R.i(2, 9);
    return { q: `{{(${b}x)^0}}equals (for x ≠ 0):`, c: ['1', '0', `${b}x`, `${b}`], x: 'Anything nonzero raised to the 0 power is 1.' };
  }, { fast: 1 });

  G('exp-frac', 'exp', 2, (R) => {
    const [b, p, q, v] = R.pick([
      [27, 1, 3, 3], [16, 3, 4, 8], [25, 1, 2, 5], [4, 3, 2, 8], [9, 3, 2, 27], [8, 2, 3, 4], [16, 1, 4, 2], [32, 2, 5, 4], [64, 1, 2, 8], [64, 1, 3, 4],
      [64, 2, 3, 16], [81, 1, 2, 9], [81, 3, 4, 27], [125, 2, 3, 25], [1000, 2, 3, 100], [8, 1, 3, 2], [16, 1, 2, 4], [36, 1, 2, 6], [100, 3, 2, 1000], [49, 1, 2, 7],
    ]);
    const root = Math.round(b ** (1 / q));
    return {
      q: `{{${b}^(${p}/${q})}}equals:`,
      c: nopts(v, [(b * p) / q, b / q, v * q, root * p].filter((z) => isInt(z) && z !== v)),
      ans: v,
      x: `Bottom number = root, top number = power. The ${q === 2 ? 'square' : q === 3 ? 'cube' : q + 'th'} root of ${b} is ${root}${p > 1 ? `, and ${root}^${p} = ${v}` : ''}.`,
    };
  }, { pad: 1 });

  G('exp-rootform', 'exp', 2, (R) => {
    const T = R.pick([
      ['x^(1/2)', ['√(x)', '[[x|2]]', '[[1|x^2]]', 'x^2']],
      ['x^(1/3)', ['∛(x)', '[[x|3]]', '[[1|x^3]]', '3x']],
      ['x^(2/3)', ['∛(x^2)', '√(x^3)', '[[2x|3]]', '[[1|x^6]]']],
      ['x^(3/2)', ['√(x^3)', '∛(x^2)', '[[3x|2]]', 'x^6']],
      ['√(x^5)', ['x^(5/2)', 'x^(2/5)', 'x^10', '5x^2']],
      ['∛(x^4)', ['x^(4/3)', 'x^(3/4)', 'x^12', 'x^7']],
      ['[[1|√(x)]]', [`x^(${M}1/2)`, 'x^(1/2)', `${M}x^2`, `x^${M}2`]],
    ]);
    return { q: `Which is equal to{{${T[0]}}}`, c: T[1], x: 'x^(a/b) is the b-th root of x^a. Bottom of the fraction = root, top = power.' };
  });

  G('exp-simplify', 'exp', 2, (R) => {
    const k = R.pick([2, 3, 4, 5, 6]),
      m = R.pick([2, 3, 5, 6, 7].filter((z) => z !== k)),
      N = k * k * m;
    return {
      q: `Simplify:{{√(${N})}}`,
      c: opts(`${k}√(${m})`, [`${k * k}√(${m})`, `${m}√(${k})`, `${k}√(${m * k})`, `${k * m}`]),
      x: `${N} = ${k * k} × ${m}, and √${k * k} = ${k}. So √${N} = ${k}√${m}.`,
    };
  });

  /* ===== Advanced: equivalent expressions ===== */
  G('expand', 'factor', 1, (R) => {
    const a = R.nz(-7, 8),
      b = R.nz(-7, 8);
    return {
      q: `Expand:{{${bn(a)}${bn(b)}}}`,
      c: opts(poly([1, a + b, a * b]), [poly([1, a + b, -a * b]), poly([1, a * b, a + b]), poly([1, -(a + b), a * b]), poly([1, 0, a * b]), poly([1, a - b, a * b]), poly([1, a + b + 1, a * b])]),
      x: `FOIL: x^2, then ${n(a)}x and ${n(b)}x combine to ${n(a + b)}x, then ${par(a)} × ${par(b)} = ${n(a * b)}.`,
    };
  });

  G('factor-tri', 'factor', 1, (R) => {
    const p = R.nz(-7, 8),
      q = R.nz(-7, 8);
    return {
      q: `Factor:{{${poly([1, p + q, p * q])}}}`,
      c: opts(fp(p, q), [fp(-p, -q), fp(p, -q), fp(-p, q), fp(p + 1, q), fp(p, q - 1), fp(p * q, 1)]),
      x: `You need two numbers that multiply to ${n(p * q)} and add to ${n(p + q)}: ${n(p)} and ${n(q)}.`,
    };
  });

  G('dos', 'factor', 1, (R) => {
    const a = R.pick([1, 1, 2, 3]);
    let k = R.i(2, 9);
    if (a > 1 && k % a === 0) k++;
    const ax = (a > 1 ? a : '') + 'x';
    return {
      q: `Factor:{{${a > 1 ? a * a : ''}x^2 ${M} ${k * k}}}`,
      c: [`(${ax} ${M} ${k})(${ax} + ${k})`, `(${ax} ${M} ${k})^2`, `(${ax} + ${k})^2`, `(${ax} ${M} ${k * k})(${ax} + 1)`],
      x: `Difference of squares: a^2 ${M} b^2 = (a ${M} b)(a + b).`,
    };
  });

  G('square-binomial', 'factor', 1, (R) => {
    const a = R.nz(-7, 8);
    return {
      q: `Expand:{{${bn(a)}^2}}`,
      c: [poly([1, 2 * a, a * a]), poly([1, 0, a * a]), poly([1, a, a * a]), poly([1, 2 * a, -a * a])],
      x: `${bn(a)}^2 = x^2 ${pm(2 * a)}x + ${a * a}. Don't drop the middle term.`,
    };
  });

  G('combine', 'factor', 1, (R) => {
    const a = R.i(2, 6),
      b = R.i(1, 5),
      c = R.nz(-6, 6),
      e = R.nz(-5, 6);
    let d = R.i(2, 5);
    if (a * b - d === 0) d++;
    const A = a * b - d,
      B = a * c - d * e;
    return {
      q: `Simplify:{{${a}(${lin(b, c)}) ${M} ${d}${bn(e)}}}`,
      c: opts(lin(A, B), [lin(A, a * c + d * e), lin(a * b + d, B), lin(A, a * c - e), lin(A + 1, B)]),
      x: `Distribute both, and the minus sign hits everything in the second group: ${a * b}x ${pm(a * c)} ${M} ${d}x ${pm(-d * e)}.`,
    };
  });

  G('gcf', 'factor', 2, (R) => {
    const g = R.pick([2, 3, 4, 5, 6]),
      a = R.pick([2, 3, 5, 7]),
      b = R.pick([1, 3, 5, 7].filter((z) => z !== a));
    return {
      q: `Factor completely:{{${g * a}x^2 + ${g * b}x}}`,
      c: [`${g}x(${a}x + ${b})`, `${g}(${a}x^2 + ${b})`, `${g}x(${a}x + ${g * b})`, `x(${g * a}x + ${b})`],
      x: `Both terms share ${g}x. Pull it out: ${g}x(${a}x + ${b}).`,
    };
  });

  /* ===== Advanced: quadratics ===== */
  G('quad-roots', 'quad', 1, (R) => {
    const p = R.nz(-8, 9);
    let q;
    do q = R.nz(-8, 9);
    while (Math.abs(q) === Math.abs(p));
    return {
      q: `Solutions of{{${bn(-p)}${bn(-q)} = 0}}`,
      c: [`${n(p)} and ${n(q)}`, `${n(-p)} and ${n(-q)}`, `${n(p)} and ${n(-q)}`, `${n(-p)} and ${n(q)}`],
      x: `Each factor can equal zero: ${bn(-p)} = 0 gives x = ${n(p)}, and ${bn(-q)} = 0 gives x = ${n(q)}. The signs flip.`,
    };
  });

  G('quad-solve', 'quad', 1, (R) => {
    if (R.bool(0.4)) {
      const k = R.i(2, 12);
      return { q: `Solve:{{x^2 = ${k * k}}}`, c: [`${k} and ${M}${k}`, `${k} only`, `${M}${k} only`, `${k * k} and ${M}${k * k}`], x: `Both ${k} and ${M}${k} square to ${k * k}. Square roots come in pairs.` };
    }
    let p, q;
    do {
      p = R.nz(-6, 7);
      q = R.nz(-6, 7);
    } while (p + q === 0 || p * q === p + q || p * q === -(p + q));
    return {
      q: `What is the sum of the solutions?{{${poly([1, -(p + q), p * q])} = 0}}`,
      c: nopts(p + q, [-(p + q), p * q, -p * q]),
      ans: p + q,
      x: `It factors to ${fp(-p, -q)} = 0, so x = ${n(p)} or ${n(q)}. Shortcut: sum of solutions = ${M}b/a.`,
    };
  });

  const vform = (a, h, k) => `y = ${coef(a)}${bn(-h)}^2 ${pm(k)}`;
  G('vertex-form', 'quad', 1, (R) => {
    const a = R.pick([1, 2, 3, -1, -2]),
      h = R.nz(-6, 7);
    let k;
    do k = R.nz(-8, 9);
    while (Math.abs(k) === Math.abs(h));
    return {
      q: `Vertex of the parabola?{{${vform(a, h, k)}}}`,
      c: [`(${n(h)}, ${n(k)})`, `(${n(-h)}, ${n(k)})`, `(${n(h)}, ${n(-k)})`, `(${n(k)}, ${n(h)})`],
      x: `y = a(x ${M} h)^2 + k has vertex (h, k). The sign inside flips: ${bn(-h)} means h = ${n(h)}.`,
    };
  });

  G('vertex-x', 'quad', 2, (R) => {
    const a = R.pick([1, 1, 2, -1]),
      h = R.nz(-5, 6),
      b = -2 * a * h,
      c = R.i(-6, 9);
    return {
      q: `x-coordinate of the vertex?{{y = ${poly([a, b, c])}}}`,
      c: nopts(h, [-h, -b, 2 * h, b]),
      ans: h,
      x: `x = ${M}b / (2a) = ${n(-b)} / ${n(2 * a)} = ${n(h)}.`,
    };
  }, { pad: 1, boss: 1 });

  G('discriminant', 'quad', 1, (R) => {
    const t = R.i(0, 2);
    let a, b, c;
    if (t === 1) {
      const r = R.nz(-5, 5);
      a = 1;
      b = -2 * r;
      c = r * r;
    } else if (t === 2) {
      const p = R.nz(-5, 5);
      let q = R.nz(-5, 5);
      if (q === p) q = -p;
      a = 1;
      b = -(p + q);
      c = p * q;
    } else {
      a = R.i(1, 3);
      b = R.i(-3, 3);
      c = R.i(3, 7);
    }
    const D = b * b - 4 * a * c;
    return {
      q: `How many real solutions?{{${poly([a, b, c])} = 0}}`,
      c: [['0', '1', '2'][t], ...['0', '1', '2'].filter((s) => s !== String(t))],
      x: `b^2 ${M} 4ac = ${b * b} ${M} ${par(4 * a * c)} = ${n(D)}. ${t === 0 ? 'Negative: no real solutions.' : t === 1 ? 'Zero: exactly one.' : 'Positive: two.'}`,
    };
  });

  G('quad-minmax', 'quad', 2, (R) => {
    const a = R.pick([-3, -2, -1, 1, 2, 3]),
      h = R.nz(-5, 6);
    let k;
    do k = R.nz(-8, 9);
    while (k === h);
    const hi = a < 0 ? 'maximum' : 'minimum',
      lo = a < 0 ? 'minimum' : 'maximum';
    return {
      q: `The function{{${vform(a, h, k)}}}has a:`,
      c: [`${hi} value of ${n(k)}`, `${lo} value of ${n(k)}`, `${hi} value of ${n(h)}`, `${lo} value of ${n(h)}`],
      x: `${a < 0 ? 'Negative' : 'Positive'} number in front: opens ${a < 0 ? 'down, so the vertex is the highest point' : 'up, so the vertex is the lowest point'}. Its y-value is ${n(k)}.`,
    };
  });

  G('quad-yint', 'quad', 2, (R) => {
    if (R.bool()) {
      let p, q;
      do {
        p = R.nz(-6, 6);
        q = R.nz(-6, 6);
      } while (p + q === 0 || p * q === p + q || p * q === -(p + q));
      return { q: `y-intercept of{{y = ${bn(-p)}${bn(-q)}}}`, c: nopts(p * q, [-p * q, p + q, -(p + q)]), ans: p * q, x: `Plug in x = 0: (${n(-p)})(${n(-q)}) = ${n(p * q)}.` };
    }
    const a = R.pick([1, 2, 3, -1, -2]),
      b = R.nz(-7, 7),
      c = R.nz(-9, 9);
    return { q: `y-intercept of{{y = ${poly([a, b, c])}}}`, c: nopts(c, [b, a, -c, a + b + c]), ans: c, x: `Plug in x = 0 and everything with an x disappears: y = ${n(c)}.` };
  }, { pad: 1 });

  /* ===== Advanced: functions ===== */
  G('func-eval', 'func', 1, (R) => {
    const a = R.pick([1, 1, 2, -1]),
      b = R.nz(-5, 5),
      c = R.i(-6, 6),
      k = R.pick([-3, -2, -1, 2, 3, 4]),
      v = a * k * k + b * k + c;
    return {
      q: `{{f(x) = ${poly([a, b, c])}}}What is f(${n(k)})?`,
      c: nopts(v, [a * k * k - b * k + c, -a * k * k + b * k + c, a * k * 2 + b * k + c]),
      ans: v,
      x: `(${n(k)})^2 = ${k * k}. So f = ${n(a * k * k)} ${pm(b * k)}${c ? ' ' + pm(c) : ''} = ${n(v)}.`,
    };
  }, { pad: 1 });

  G('compose', 'func', 2, (R) => {
    const a = R.i(2, 4),
      b = R.nz(-4, 5),
      k = R.pick([-2, 2, 3, 4]),
      order = R.bool();
    const fg = a * k * k + b,
      gf = (a * k + b) ** 2;
    return {
      q: `{{f(x) = ${lin(a, b)}\ng(x) = x^2}}What is ${order ? `f(g(${n(k)}))` : `g(f(${n(k)}))`}?`,
      c: nopts(order ? fg : gf, [order ? gf : fg, a * k + b, k * k]),
      ans: order ? fg : gf,
      x: order ? `Inside first: g(${n(k)}) = ${k * k}. Then f(${k * k}) = ${n(fg)}.` : `Inside first: f(${n(k)}) = ${n(a * k + b)}. Then square it: ${gf}.`,
    };
  }, { pad: 1, boss: 1 });

  G('shift', 'func', 2, (R) => {
    const k = R.i(2, 7),
      t = R.i(0, 3);
    const forms = [`f(x ${M} ${k})`, `f(x + ${k})`, `f(x) + ${k}`, `f(x) ${M} ${k}`];
    const dirs = [`right ${k}`, `left ${k}`, `up ${k}`, `down ${k}`];
    return {
      q: `The graph of{{y = ${forms[t]}}}is the graph of y = f(x) shifted:`,
      c: [dirs[t], ...dirs.filter((d, i) => i !== t)],
      x: t < 2 ? 'A change inside the parentheses moves the graph sideways, and opposite to the sign.' : 'A change outside the function moves the graph up or down, exactly as the sign says.',
    };
  }, { fast: 1 });

  /* ===== Advanced: exponentials ===== */
  G('expo-parts', 'expo', 1, (R) => {
    const a = R.pick([50, 120, 200, 300, 500, 800, 1500]),
      r = R.pick([2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25]),
      down = R.bool(0.4);
    const base = dec((down ? 100 - r : 100 + r) / 100);
    if (R.bool())
      return { q: `{{P(t) = ${a}(${base})^t}}What is the starting value?`, c: opts(String(a), [base, String(r), dec(a * Number(base)), String(a + r)]), x: 'In a(b)^t, the a out front is the value when t = 0.' };
    const w = down ? 'shrinks' : 'grows',
      o = down ? 'grows' : 'shrinks';
    return {
      q: `{{P(t) = ${a}(${base})^t}}Each time t goes up by 1, P:`,
      c: [`${w} by ${r}%`, `${o} by ${r}%`, `${w} by ${down ? 100 - r : 100 + r}%`, `${w} by ${base}%`],
      x: `${base} = 1 ${down ? M : '+'} ${dec(r / 100)}, so it ${down ? 'loses' : 'gains'} ${r}% each step.`,
    };
  });

  G('expo-eval', 'expo', 1, (R) => {
    const a = R.pick([2, 3, 5, 10]),
      b = R.pick([2, 3]),
      k = R.i(2, b === 2 ? 5 : 3),
      v = a * b ** k;
    return {
      q: `{{f(x) = ${a} · ${b}^x}}What is f(${k})?`,
      c: nopts(v, [a * b * k, a * b ** (k - 1), (a * b) ** 2, a + b ** k]),
      ans: v,
      x: `Exponent first: ${b}^${k} = ${b ** k}. Then multiply by ${a}.`,
    };
  }, { pad: 1 });

  G('expo-build', 'expo', 1, (R) => {
    const a = R.pick([40, 100, 200, 500, 1200]),
      t = R.i(0, 3),
      r = R.pick([5, 10, 20, 25]);
    const g = dec((100 + r) / 100),
      d = dec((100 - r) / 100),
      f = dec(r / 100);
    const who = R.pick([`A colony starts with ${a} bacteria`, `A town starts with ${a} people`, `A video starts with ${a} views`]);
    if (t === 0) return { q: `${who}, and the number doubles every day.\nWhich models it after t days?`, c: [`${a}(2)^t`, `${a} + 2t`, `2(${a})^t`, `${a}t^2`], x: 'Doubling means multiply by 2 each step: start × 2^t.' };
    if (t === 1) return { q: `${who}, and the number triples every week.\nWhich models it after t weeks?`, c: [`${a}(3)^t`, `${a} + 3t`, `3(${a})^t`, `${a}t^3`], x: 'Tripling means multiply by 3 each step: start × 3^t.' };
    if (t === 2) return { q: `${who}, and the number grows ${r}% every year.\nWhich models it after t years?`, c: [`${a}(${g})^t`, `${a}(${f})^t`, `${a} + ${g}t`, `${a}(${r})^t`], x: `Growing ${r}% means keeping 100% and adding ${r}%: multiply by ${g} each year.` };
    return { q: `A $${a} phone loses ${r}% of its value every year.\nWhich models its value after t years?`, c: [`${a}(${d})^t`, `${a}(${f})^t`, `${a}(${g})^t`, `${a} ${M} ${f}t`], x: `Losing ${r}% leaves ${100 - r}%: multiply by ${d} each year.` };
  });

  /* ===== Advanced: other nonlinear equations ===== */
  G('abs-eq', 'nonlin', 1, (R) => {
    const a = R.nz(-6, 7),
      b = R.i(1, 8);
    return {
      q: `Solve:{{|${lin(1, -a)}| = ${b}}}`,
      c: [`${n(a - b)} and ${n(a + b)}`, `${n(a + b)} only`, `${n(-a - b)} and ${n(-a + b)}`, `${n(-b)} and ${n(b)}`],
      x: `Two cases: ${lin(1, -a)} = ${b} or ${lin(1, -a)} = ${M}${b}. So x = ${n(a + b)} or x = ${n(a - b)}.`,
    };
  });

  G('radical-eq', 'nonlin', 2, (R) => {
    const b = R.i(2, 7),
      a = R.nz(-9, 12),
      x = b * b - a;
    return { q: `Solve:{{√(${lin(1, a)}) = ${b}}}`, c: nopts(x, [b - a, b * b + a, 2 * b - a]), ans: x, x: `Square both sides: ${lin(1, a)} = ${b * b}, so x = ${n(x)}.` };
  }, { pad: 1 });

  G('rational-eq', 'nonlin', 2, (R) => {
    const c = R.i(2, 6),
      b = R.pick([1, 2, 3, 4, 5, 7].filter((z) => z !== c)),
      k = R.i(2, 6),
      a = b * k,
      x = c * k;
    return { q: `Solve:{{[[${a}|x]] = [[${b}|${c}]]}}`, c: nopts(x, [k, a * b, a - b + c, (a * b) / c].filter(isInt)), ans: x, x: `Cross-multiply: ${b}x = ${a} × ${c} = ${a * c}, so x = ${x}.` };
  }, { pad: 1 });

  G('quad-line', 'nonlin', 2, (R) => {
    const h = R.nz(-4, 4),
      k = R.nz(-5, 5),
      t = R.i(0, 2),
      up = R.bool();
    const s = up ? 1 : -1;
    const c = t === 0 ? k - s * R.i(1, 4) : t === 1 ? k : k + s * R.i(1, 4);
    return {
      q: `How many points do these graphs share?{{y = ${up ? '' : M}${bn(-h)}^2 ${pm(k)}\ny = ${n(c)}}}`,
      c: [['0', '1', '2'][t], ...['0', '1', '2'].filter((v) => v !== String(t))],
      x:
        t === 0
          ? `The parabola opens ${up ? 'up' : 'down'} from y = ${n(k)}, so it never reaches y = ${n(c)}.`
          : t === 1
          ? 'The flat line touches the parabola only at its vertex.'
          : 'The flat line cuts through both arms of the parabola.',
    };
  });

  /* ===== Advanced: polynomials ===== */
  G('factor-theorem', 'poly', 2, (R) => {
    const r = R.nz(-6, 7),
      A = Math.abs(r);
    if (R.bool()) return { q: `If ${bn(-r)} is a factor of p(x), then:`, c: [`p(${n(r)}) = 0`, `p(${n(-r)}) = 0`, `p(0) = ${n(r)}`, `p(${n(r)}) = 1`], x: `If (x ${M} r) is a factor, then p(r) = 0. Here r = ${n(r)}.` };
    return { q: `p(${n(r)}) = 0.\nWhich must be a factor of p(x)?`, c: [bn(-r), bn(r), `${A === 1 ? 2 : A}x`, `(x^2 + ${A})`], x: `A zero at r means (x ${M} r) is a factor. Here that's ${bn(-r)}.` };
  });

  G('poly-zeros', 'poly', 2, (R) => {
    const a = R.nz(-5, 5);
    let b;
    do b = R.nz(-6, 6);
    while (Math.abs(b) === Math.abs(a));
    return {
      q: `Zeros of{{p(x) = x${bn(-a)}${bn(-b)}}}`,
      c: [`0, ${n(a)}, ${n(b)}`, `${n(a)}, ${n(b)}`, `0, ${n(-a)}, ${n(-b)}`, `${n(-a)}, ${n(-b)}`],
      x: `Set each factor to zero: x = 0, x = ${n(a)}, x = ${n(b)}. The lone x counts too.`,
    };
  });

  /* ===== Data: percentages ===== */
  G('pct-of', 'pct', 1, (R) => {
    const p = R.pick([5, 10, 15, 20, 25, 30, 40, 50, 60, 75]);
    const base = R.pick(p % 25 === 0 ? [40, 60, 80, 120, 200, 240] : p % 10 === 0 ? [30, 50, 70, 90, 120, 150, 250] : [20, 40, 60, 80, 120, 200]);
    const v = (p * base) / 100;
    return { q: `What is ${p}% of ${base}?`, c: nopts(v, [v * 10, base - v, v / 10, v * 2].filter(isInt)), ans: v, x: `${p}% = ${dec(p / 100)}, and ${dec(p / 100)} × ${base} = ${v}.` };
  }, { pad: 1, fast: 1 });

  G('pct-change', 'pct', 1, (R) => {
    const old = R.pick([20, 40, 50, 80, 200, 250]),
      p = R.pick([10, 20, 25, 30, 40, 50].filter((v) => isInt((old * v) / 100))),
      up = R.bool();
    const diff = (old * p) / 100,
      nw = old + (up ? diff : -diff);
    return {
      q: `A price goes from $${old} to $${nw}.\nPercent ${up ? 'increase' : 'decrease'}?`,
      c: nopts(p, [diff, Math.round((diff / nw) * 100), 100 - p], (v) => v + '%'),
      ans: p,
      u: ['', '%'],
      x: `Change ÷ original: ${diff} ÷ ${old} = ${dec(p / 100)} = ${p}%. Always divide by the starting value.`,
    };
  }, { pad: 1 });

  G('pct-mult', 'pct', 1, (R) => {
    const p = R.pick([5, 8, 10, 12, 15, 20, 25, 30, 40]),
      up = R.bool();
    const m = dec((up ? 100 + p : 100 - p) / 100);
    return {
      q: `To ${up ? 'increase' : 'decrease'} a number by ${p}%, multiply it by:`,
      c: opts(m, [dec(p / 100), dec((up ? 100 - p : 100 + p) / 100), String(p), dec(1 + p / 1000)]),
      x: `${up ? 'Keep the original 100% and add' : 'Start at 100% and take away'} ${p}%: that's ${up ? 100 + p : 100 - p}% = ${m}.`,
    };
  }, { fast: 1 });

  G('pct-reverse', 'pct', 2, (R) => {
    const p = R.pick([10, 20, 25, 50]),
      orig = R.pick([40, 60, 80, 120, 200]),
      sale = (orig * (100 - p)) / 100;
    return {
      q: `After a ${p}% discount, a jacket costs $${sale}.\nWhat was the original price?`,
      c: nopts(orig, [Math.round((sale * (100 + p)) / 100), sale + p, sale * 2], (v) => '$' + v),
      ans: orig,
      u: ['$', ''],
      x: `The sale price is ${100 - p}% of the original: ${sale} ÷ ${dec((100 - p) / 100)} = ${orig}. Don't just add ${p}% back.`,
    };
  }, { pad: 1, boss: 1 });

  G('pct-what', 'pct', 1, (R) => {
    const [a, b, p] = R.pick([
      [12, 48, 25], [9, 36, 25], [15, 60, 25], [6, 30, 20], [8, 40, 20], [18, 90, 20], [7, 70, 10], [3, 30, 10], [30, 60, 50],
      [45, 90, 50], [30, 40, 75], [60, 80, 75], [12, 30, 40], [24, 40, 60], [21, 70, 30], [6, 120, 5], [36, 120, 30],
    ]);
    return { q: `${a} is what percent of ${b}?`, c: nopts(p, [b - a, 100 - p, a, p * 2], (v) => v + '%'), ans: p, u: ['', '%'], x: `${a} ÷ ${b} = ${dec(a / b)}, which is ${p}%.` };
  }, { pad: 1, fast: 1 });

  /* ===== Data: ratios, rates, units ===== */
  G('proportion', 'ratio', 1, (R) => {
    const a = R.i(2, 6),
      b = R.pick([2, 3, 4, 5, 6, 8].filter((z) => z !== a)),
      k = R.i(2, 6),
      t = R.i(0, 2);
    const why = `The scale factor is ${k} (${b} → ${b * k}). Multiply the other part by ${k} too.`;
    if (t === 0) return { q: `Solve for x:{{[[${a}|${b}]] = [[x|${b * k}]]}}`, c: nopts(a * k, [a + b * k - b, (b * k) / a, a * b].filter(isInt)), ans: a * k, x: why };
    if (t === 1)
      return { q: `${b} notebooks cost $${a}.\nAt that rate, how much do ${b * k} notebooks cost?`, c: nopts(a * k, [a + b * k - b, b * k, a * b], (v) => '$' + v), ans: a * k, u: ['$', ''], x: why };
    return { q: `A recipe uses ${a} cups of flour for every ${b} cups of milk.\nHow much flour goes with ${b * k} cups of milk?`, c: nopts(a * k, [a + b * k - b, b * k, a * b]), ans: a * k, x: why };
  }, { pad: 1 });

  G('rate', 'ratio', 1, (R) => {
    const r = R.pick([12, 15, 20, 25, 30, 40, 45, 50, 60]),
      t1 = R.i(2, 4),
      t2 = R.i(5, 8);
    const T = R.pick([
      [`A train travels ${r * t1} miles in ${t1} hours.`, `At that speed, how many miles in ${t2} hours?`, 'hour'],
      [`A printer prints ${r * t1} pages in ${t1} minutes.`, `How many pages in ${t2} minutes?`, 'minute'],
      [`Lena earns $${r * t1} in ${t1} hours.`, `How many dollars does she earn in ${t2} hours?`, 'hour'],
    ]);
    return {
      q: `${T[0]}\n${T[1]}`,
      c: nopts(r * t2, [r * t1 + (t2 - t1), r * (t2 - t1), r * t1 + r, r * t1 * 2]),
      ans: r * t2,
      x: `Unit rate first: ${r * t1} ÷ ${t1} = ${r} per ${T[2]}. Then ${r} × ${t2} = ${r * t2}.`,
    };
  }, { pad: 1 });

  G('convert', 'ratio', 2, (R) => {
    const [big, bigs, small, f] = R.pick([
      ['hour', 'hours', 'minutes', 60], ['foot', 'feet', 'inches', 12], ['yard', 'yards', 'feet', 3], ['kilometer', 'kilometers', 'meters', 1000], ['minute', 'minutes', 'seconds', 60], ['gallon', 'gallons', 'quarts', 4],
    ]);
    const v = R.pick([1.5, 2, 2.5, 3, 4, 4.5]),
      toSmall = R.bool(0.6);
    if (toSmall)
      return { q: `${dec(v)} ${bigs} = how many ${small}?\n(1 ${big} = ${f} ${small})`, c: nopts(v * f, [v * 10, v * 100, f + v, (v * f) / 2].filter((z) => z !== v * f)), ans: v * f, x: `Going to the smaller unit, multiply: ${dec(v)} × ${f} = ${dec(v * f)}.` };
    return { q: `${dec(v * f)} ${small} = how many ${bigs}?\n(1 ${big} = ${f} ${small})`, c: nopts(v, [v * f * f, v * 2, v + 1, v / 2]), ans: v, x: `Going to the bigger unit, divide: ${dec(v * f)} ÷ ${f} = ${dec(v)}.` };
  }, { pad: 1 });

  G('ratio-part', 'ratio', 2, (R) => {
    const a = R.i(1, 5),
      b = R.pick([1, 2, 3, 4, 5, 7].filter((z) => z !== a)),
      k = R.i(2, 8),
      tot = (a + b) * k;
    const T = R.pick([
      ['cats', 'dogs', 'animals', 'cats'], ['red marbles', 'blue marbles', 'marbles', 'red marbles'], ['juniors', 'seniors', 'students', 'juniors'], ['wins', 'losses', 'games', 'wins'],
    ]);
    return {
      q: `The ratio of ${T[0]} to ${T[1]} is ${a} : ${b}.\nThere are ${tot} ${T[2]} in all. How many ${T[3]}?`,
      c: nopts(a * k, [b * k, tot - a, Math.round((tot * a) / b), tot / 2].filter(isInt)),
      ans: a * k,
      x: `${a} + ${b} = ${a + b} parts. Each part is ${tot} ÷ ${a + b} = ${k}. So ${a} × ${k} = ${a * k}.`,
    };
  }, { pad: 1, boss: 1 });

  /* ===== Data: statistics ===== */
  G('mean', 'stats', 1, (R) => {
    const N = R.pick([4, 5]),
      mean = R.i(5, 20);
    let arr;
    do {
      arr = Array.from({ length: N - 1 }, () => mean + R.i(-4, 4));
      arr.push(mean * N - sum(arr));
    } while (arr.some((v) => v < 1) || new Set(arr).size < 3);
    arr = R.shuffle(arr);
    const s = arr.slice().sort((p, q) => p - q);
    const med = N % 2 ? s[(N - 1) / 2] : (s[N / 2 - 1] + s[N / 2]) / 2;
    return { q: `Mean of the data set?{{${arr.join(', ')}}}`, c: nopts(mean, [med, s[N - 1] - s[0], mean + 1, mean - 1]), ans: mean, x: `Add them up: ${sum(arr)}. Divide by ${N}: ${mean}.` };
  }, { pad: 1 });

  G('median', 'stats', 1, (R) => {
    const N = R.pick([5, 5, 6, 7]);
    const set = new Set();
    while (set.size < N) set.add(R.i(2, 30));
    const s = [...set].sort((p, q) => p - q);
    let arr = R.shuffle(s);
    if (arr.join() === s.join()) arr = arr.slice().reverse();
    const srt = s;
    const med = N % 2 ? srt[(N - 1) / 2] : (srt[N / 2 - 1] + srt[N / 2]) / 2;
    const mid = N % 2 ? arr[(N - 1) / 2] : (arr[N / 2 - 1] + arr[N / 2]) / 2;
    return {
      q: `Median of the data set?{{${arr.join(', ')}}}`,
      c: nopts(med, [mid, Math.round(sum(arr) / N), srt[N - 1] - srt[0]]),
      ans: med,
      x: `Sort first: ${srt.join(', ')}. The middle ${N % 2 ? 'value is' : 'two average to'} ${dec(med)}.`,
    };
  }, { pad: 1 });

  G('range-mode', 'stats', 2, (R) => {
    const lo = R.i(2, 12),
      hi = lo + R.i(8, 20),
      mid = [lo + R.i(1, 3), lo + R.i(4, 6)];
    if (R.bool()) {
      const arr = R.shuffle([lo, hi, mid[0], mid[1], lo + 7]);
      return { q: `Range of the data set?{{${arr.join(', ')}}}`, c: nopts(hi - lo, [hi, lo, mid[1], hi + lo]), ans: hi - lo, x: `Range = biggest ${M} smallest = ${hi} ${M} ${lo} = ${hi - lo}.` };
    }
    const arr = R.shuffle([lo, hi, mid[0], mid[1], mid[1], lo + 7]);
    return { q: `Mode of the data set?{{${arr.join(', ')}}}`, c: nopts(mid[1], [hi, lo, hi - lo, mid[0]]), ans: mid[1], x: `The mode is the value that shows up most often: ${mid[1]} appears twice.` };
  }, { pad: 1 });

  G('outlier', 'stats', 1, (R) => {
    const t = R.i(0, 2);
    const why = 'An outlier drags the mean toward it. The median only cares about the middle position, so it barely moves.';
    if (t === 0) {
      const arr = [R.i(10, 13), R.i(14, 17), R.i(18, 21), R.i(22, 25)],
        big = R.pick([90, 120, 300]);
      return { q: `Data set: ${arr.join(', ')}.\nThe value ${big} is added. Which changes more?`, c: ['The mean', 'The median', 'They change equally', 'Neither changes'], x: why };
    }
    if (t === 1) return { q: 'A data set has one value far larger than the rest.\nThat value is removed. What happens?', c: ['The mean drops a lot; the median barely moves', 'The median drops a lot; the mean barely moves', 'Both drop by the same amount', 'The mean rises'], x: why };
    return { q: 'Most homes in a town cost about $300,000, but a few mansions cost $5 million.\nWhich best describes a typical home price?', c: ['The median', 'The mean', 'The range', 'The maximum'], x: 'A few huge values inflate the mean. The median stays near the typical value.' };
  });

  G('missing-mean', 'stats', 2, (R) => {
    const mean = R.i(8, 20),
      a = [mean + R.i(-3, 3), mean + R.i(-3, 3), mean + R.i(-3, 3)],
      last = mean * 4 - sum(a);
    return {
      q: `The mean of 4 numbers is ${mean}.\nThree of them are ${a.join(', ')}. What is the fourth?`,
      c: nopts(last, [mean, Math.round(sum(a) / 3), mean * 4 - sum(a) + 4, last + 2]),
      ans: last,
      x: `The total must be ${mean} × 4 = ${mean * 4}. The three add to ${sum(a)}, so the fourth is ${last}.`,
    };
  }, { pad: 1, boss: 1 });

  G('spread', 'stats', 2, (R) => {
    const c = R.i(8, 20),
      tight = [c - 1, c, c, c + 1],
      wide = [c - 6, c - 2, c + 2, c + 6];
    return {
      q: 'Which set has the larger standard deviation?',
      c: [`{${wide.join(', ')}}`, `{${tight.join(', ')}}`, 'They are equal'],
      x: 'Standard deviation measures spread. Values far from the mean give a bigger one. No calculation needed.',
    };
  });

  /* ===== Data: probability ===== */
  G('prob-simple', 'prob', 1, (R) => {
    const r = R.i(2, 7),
      b = R.i(2, 7),
      g = R.i(1, 5),
      tot = r + b + g,
      not = R.bool(0.3);
    const fav = not ? tot - r : r;
    return {
      q: `A bag has ${r} red, ${b} blue, and ${g} green marbles. One is picked at random.\nP(${not ? 'not red' : 'red'})?`,
      c: opts(fr(fav, tot), [fr(not ? r : tot - r, tot), fr(r, b + g), fr(1, 3), fr(fav + 1, tot), fr(1, tot), fr(1, 2)]),
      x: `Favorable ÷ total: ${fav} out of ${tot}${gcd(fav, tot) > 1 ? ', which reduces to ' + fi(fav, tot) : ''}.`,
    };
  });

  G('two-way', 'prob', 1, (R) => {
    const a = R.i(8, 30),
      b = R.i(8, 30),
      d = R.i(8, 30);
    let c;
    do c = R.i(8, 30);
    while (c === b);
    const T = R.pick([
      { r: ['Juniors', 'Seniors'], c: ['Bus', 'Car'], one: 'junior', col: 'takes the bus', cols: 'students who take the bus', rows: 'juniors', all: 'student' },
      { r: ['Cats', 'Dogs'], c: ['Adopted', 'Waiting'], one: 'cat', col: 'was adopted', cols: 'adopted animals', rows: 'cats', all: 'animal' },
      { r: ['Day shift', 'Night shift'], c: ['Tea', 'Coffee'], one: 'day-shift worker', col: 'chose tea', cols: 'workers who chose tea', rows: 'on the day shift', all: 'worker' },
    ]);
    const tot = a + b + c + d;
    const table = { head: ['', T.c[0], T.c[1], 'Total'], rows: [[T.r[0], a, b, a + b], [T.r[1], c, d, c + d], ['Total', a + c, b + d, tot]].map((r) => r.map(String)) };
    const F = (p, q) => `[[${p}|${q}]]`;
    const t = R.i(0, 2);
    if (t === 0)
      return { table, q: `A ${T.one} is chosen at random.\nProbability that this ${T.one} ${T.col}?`, c: [F(a, a + b), F(a, tot), F(a, a + c), F(a + b, tot)], x: `"A ${T.one}" shrinks the group to that row only: ${a} out of ${a + b}.` };
    if (t === 1)
      return { table, q: `Of the ${T.cols}, what fraction are ${T.rows}?`, c: [F(a, a + c), F(a, tot), F(a, a + b), F(a + c, tot)], x: `"Of the ${T.cols}" shrinks the group to that column only: ${a} out of ${a + c}.` };
    return { table, q: `One ${T.all} is chosen at random from the whole table.\nProbability: ${T.r[0].toLowerCase()} AND ${T.c[0].toLowerCase()}?`, c: [F(a, tot), F(a, a + b), F(a, a + c), F(a + b, tot)], x: `No condition, so the whole table is the group: ${a} out of ${tot}.` };
  }, { boss: 1 });

  G('complement', 'prob', 2, (R) => {
    const p = R.pick([0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.6, 0.7, 0.85]);
    return { q: `The probability of rain tomorrow is ${p}.\nProbability it does NOT rain?`, c: opts(dec(1 - p), [String(p), dec(1 + p), dec(p / 2), dec(1 - p + 0.1), dec(1 - p - 0.05)]), x: `P(not A) = 1 ${M} P(A) = 1 ${M} ${p} = ${dec(1 - p)}.` };
  }, { fast: 1 });

  /* ===== Data: scatterplots & models ===== */
  G('fit-predict', 'data', 1, (R) => {
    const m = R.pick([0.5, 1.5, 2, 2.5, 3, 4]),
      b = R.pick([5, 10, 12, 20, 30]),
      x = R.pick([4, 6, 8, 10, 12]),
      v = m * x + b;
    const T = R.pick([['hours studied', 'the predicted quiz score'], ['weeks', "a plant's predicted height in cm"], ['the temperature in °C', 'predicted ice creams sold'], ['years on the job', 'predicted hourly pay in dollars']]);
    return {
      q: `A line of best fit is{{y = ${dec(m)}x + ${b}}}where x is ${T[0]} and y is ${T[1]}.\nPredicted y when x = ${x}?`,
      c: nopts(v, [m * x, m + x + b, (m + b) * x, v + m]),
      ans: v,
      x: `Plug in: ${dec(m)}(${x}) + ${b} = ${dec(v)}.`,
    };
  }, { pad: 1 });

  G('fit-meaning', 'data', 1, (R) => {
    const m = R.pick([1.5, 2.4, 3.2, 0.8, 4]),
      b = R.pick([8, 20, 35, 50]),
      askM = R.bool(0.65);
    const T = R.pick([
      { e: `s = ${m}h + ${b}`, d: 's is the predicted test score and h is hours studied', m: `Each extra hour predicts ${m} more points`, b: 'The predicted score with zero hours of study', w: [`Every student gains exactly ${m} points per hour`, 'The highest possible score'] },
      { e: `w = ${m}t + ${b}`, d: "w is a puppy's predicted weight in pounds and t is its age in weeks", m: `Each extra week predicts ${m} more pounds`, b: 'The predicted weight at week 0', w: [`Every puppy gains exactly ${m} pounds weekly`, 'The weight of the heaviest puppy'] },
      { e: `c = ${m}d + ${b}`, d: 'c is predicted cups of cocoa sold and d is degrees below 60°F', m: `Each degree colder predicts ${m} more cups sold`, b: 'The predicted cups sold at exactly 60°F', w: [`Exactly ${m} cups are sold every day`, 'The most cups sold in one day'] },
    ]);
    return {
      q: `A scatterplot's line of best fit is{{${T.e}}}where ${T.d}.\nWhat does the ${askM ? m : b} mean?`,
      c: [askM ? T.m : T.b, askM ? T.b : T.m, ...T.w],
      x: 'In a best-fit line, the slope is the predicted change per 1 unit of x. It is a prediction, not a guarantee for every data point.',
    };
  });

  G('lin-vs-exp', 'data', 1, (R) => {
    const k = R.pick([3, 4, 5, 8, 12]),
      isLin = R.bool();
    const s = R.pick([2, 3, 5]),
      r = R.pick([2, 3]);
    const text = isLin
      ? R.pick([`A plant grows ${k} cm every week.`, `A savings account gains $${k * 10} each month.`, `A tank loses ${k} liters every minute.`, `The sequence ${s}, ${s + k}, ${s + 2 * k}, ${s + 3 * k}, ...`])
      : R.pick([`A population grows ${k}% every year.`, `A car loses ${k}% of its value each year.`, 'The number of views doubles every day.', `The sequence ${s}, ${s * r}, ${s * r * r}, ${s * r * r * r}, ...`]);
    return {
      q: `${text}\nLinear or exponential?`,
      c: isLin ? ['Linear', 'Exponential'] : ['Exponential', 'Linear'],
      x: isLin ? 'Adding or subtracting the same amount each step is linear.' : 'Multiplying by the same factor (or changing by the same percent) each step is exponential.',
    };
  }, { fast: 1 });

  G('moe', 'study', 2, (R) => {
    const p = R.i(30, 70),
      m = R.i(2, 5);
    return {
      q: `A poll estimates that ${p}% of voters support a measure, with a margin of error of ${m}%.\nWhich is a plausible value for the true percentage?`,
      c: [p + R.i(-m + 1, m - 1), p + m + R.i(2, 4), p - m - R.i(2, 4), p + 2 * m + R.i(5, 8)].map((v) => v + '%'),
      x: `Plausible range: ${p - m}% to ${p + m}%. Only one choice lands inside it.`,
    };
  });

  /* ===== Geometry: area & volume ===== */
  G('area-basic', 'area', 1, (R) => {
    const b = R.pick([4, 6, 8, 10, 12, 14]),
      h = R.pick([3, 5, 7, 9]),
      t = R.i(0, 2);
    if (t === 0) return { q: `A triangle has base ${b} and height ${h}.\nArea?`, c: nopts((b * h) / 2, [b * h, b + h, 2 * (b + h)]), ans: (b * h) / 2, x: `Area = ½ × base × height = ½ × ${b} × ${h} = ${(b * h) / 2}.` };
    if (t === 1) return { q: `A rectangle is ${b} by ${h}.\nPerimeter?`, c: nopts(2 * (b + h), [b * h, b + h, (b * h) / 2]), ans: 2 * (b + h), x: `Perimeter = 2(${b} + ${h}) = ${2 * (b + h)}. Area would be ${b * h}.` };
    return { q: `A rectangle has area ${b * h} and width ${h}.\nLength?`, c: nopts(b, [b * h - h, b * h * h, b + h]), ans: b, x: `Area = length × width, so length = ${b * h} ÷ ${h} = ${b}.` };
  }, { pad: 1 });

  G('volume', 'area', 2, (R) => {
    const t = R.i(0, 2);
    if (t === 0) {
      const l = R.i(2, 6),
        w = R.i(2, 5),
        h = R.i(2, 6);
      return { q: `A box is ${l} by ${w} by ${h}.\nVolume?`, c: nopts(l * w * h, [l + w + h, 2 * (l * w + l * h + w * h), l * w]), ans: l * w * h, x: `Volume = length × width × height = ${l * w * h}.` };
    }
    if (t === 1) {
      const r = R.i(2, 5),
        h = R.i(3, 9);
      return { q: `A cylinder has radius ${r} and height ${h}.\nVolume?`, c: opts(`${r * r * h}π`, [`${2 * r * h}π`, `${r * h}π`, `${r * r * h * 2}π`, `${r * r}π`]), x: `V = πr^2h = π × ${r * r} × ${h} = ${r * r * h}π.` };
    }
    const s = R.i(2, 6);
    return { q: `A cube has edges of length ${s}.\nVolume?`, c: nopts(s ** 3, [3 * s, s * s, 6 * s * s]), ans: s ** 3, x: `Volume = s^3 = ${s} × ${s} × ${s} = ${s ** 3}.` };
  });

  G('scale', 'area', 2, (R) => {
    const k = R.pick([2, 3, 4, 5]);
    if (R.bool()) return { q: `Every side of a rectangle is multiplied by ${k}.\nIts area is multiplied by:`, c: nopts(k * k, [k, 2 * k, k ** 3]), ans: k * k, x: `Area uses two dimensions, so it scales by ${k}^2 = ${k * k}.` };
    return { q: `Every edge of a box is multiplied by ${k}.\nIts volume is multiplied by:`, c: nopts(k ** 3, [k, 3 * k, k * k]), ans: k ** 3, x: `Volume uses three dimensions, so it scales by ${k}^3 = ${k ** 3}.` };
  }, { fast: 1 });

  /* ===== Geometry: angles & triangles ===== */
  const deg = (v) => dec(v) + '°';
  G('tri-angle', 'angle', 1, (R) => {
    const a = R.i(25, 80),
      b = R.i(25, 75),
      c = 180 - a - b;
    return { q: `Two angles of a triangle are ${a}° and ${b}°.\nThe third angle?`, c: nopts(c, [a + b, 360 - a - b, c + 10, 90 - a].filter((v) => v > 0), deg), ans: c, u: ['', '°'], x: `Angles in a triangle add to 180°: 180 ${M} ${a} ${M} ${b} = ${c}.` };
  }, { pad: 1 });

  G('line-angles', 'angle', 1, (R) => {
    const t = R.i(0, 2);
    if (t === 2) {
      const a = R.i(15, 75);
      return { q: `Two angles add up to a right angle. One is ${a}°.\nThe other?`, c: nopts(90 - a, [180 - a, a, 100 - a].filter((v) => v !== 90 - a), deg), ans: 90 - a, u: ['', '°'], x: `A right angle is 90°: 90 ${M} ${a} = ${90 - a}.` };
    }
    let a;
    do a = R.i(25, 155);
    while (a === 90);
    if (t === 0) return { q: `Two angles form a straight line. One is ${a}°.\nThe other?`, c: nopts(180 - a, [a, 360 - a, Math.abs(90 - a)], deg), ans: 180 - a, u: ['', '°'], x: `A straight line is 180°: 180 ${M} ${a} = ${180 - a}.` };
    return { q: `Two lines cross. One angle is ${a}°.\nThe angle directly across from it?`, c: nopts(a, [180 - a, 360 - a, Math.abs(90 - a)], deg), ans: a, u: ['', '°'], x: 'Vertical angles (straight across from each other) are always equal.' };
  }, { pad: 1, fast: 1 });

  G('parallel', 'angle', 2, (R) => {
    const a = R.pick([40, 50, 55, 60, 65, 70, 75, 105, 110, 115, 120, 125, 130, 140]),
      same = R.bool(0.45);
    return {
      fig: figParallel(a, same),
      q: 'The two horizontal lines are parallel.\nWhat is the angle marked "?"',
      c: nopts(same ? 180 - a : a, [same ? a : 180 - a, 90, 360 - a], deg),
      ans: same ? 180 - a : a,
      u: ['', '°'],
      x: same ? `Interior angles on the same side of the transversal add to 180°: 180 ${M} ${a} = ${180 - a}.` : 'Alternate interior angles (the Z shape) are equal.',
    };
  }, { pad: 1 });

  G('similar', 'angle', 1, (R) => {
    const k = R.pick([2, 3, 4, 1.5]),
      a = k === 1.5 ? R.pick([2, 4, 6]) : R.i(2, 6),
      b = k === 1.5 ? a + R.pick([2, 4]) : R.i(a + 1, 9);
    return {
      q: `Two triangles are similar. Sides ${a} and ${b} of the small one match sides ${dec(a * k)} and x of the big one.\nx = ?`,
      c: nopts(b * k, [b + (a * k - a), a * k + b, b * k + a]),
      ans: b * k,
      x: `Scale factor: ${dec(a * k)} ÷ ${a} = ${k}. So x = ${b} × ${k} = ${dec(b * k)}.`,
    };
  }, { pad: 1 });

  G('isosceles', 'angle', 2, (R) => {
    if (R.bool()) {
      const v = R.pick([20, 30, 40, 50, 70, 80, 100, 110, 120]),
        base = (180 - v) / 2;
      return { q: `An isosceles triangle has a vertex angle of ${v}°.\nEach base angle?`, c: nopts(base, [180 - v, v, 90 - v].filter((z) => z > 0), deg), ans: base, u: ['', '°'], x: `The two base angles are equal and share what's left: (180 ${M} ${v}) ÷ 2 = ${base}.` };
    }
    const a = R.i(30, 70),
      b = R.i(35, 75);
    return { q: `Two interior angles of a triangle are ${a}° and ${b}°.\nThe exterior angle at the third corner?`, c: nopts(a + b, [180 - a - b, 360 - a - b, 180 - a], deg), ans: a + b, u: ['', '°'], x: `An exterior angle equals the sum of the two far interior angles: ${a} + ${b} = ${a + b}.` };
  }, { pad: 1 });

  G('polygon', 'angle', 3, (R) => {
    const [s, name] = R.pick([[5, 'pentagon'], [6, 'hexagon'], [8, 'octagon'], [10, 'decagon']]);
    return { q: `Sum of the interior angles of a ${name} (${s} sides)?`, c: nopts((s - 2) * 180, [s * 180, 360, (s - 1) * 180], deg), ans: (s - 2) * 180, u: ['', '°'], x: `(n ${M} 2) × 180 = ${s - 2} × 180 = ${(s - 2) * 180}.` };
  });

  /* ===== Geometry: right triangles & trig ===== */
  const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10], [9, 12, 15], [7, 24, 25], [12, 16, 20], [10, 24, 26], [15, 20, 25]];
  G('pythag', 'right', 1, (R) => {
    const [a, b, c] = R.pick(TRIPLES);
    if (R.bool(0.6))
      return { fig: figRight(b, a, '?'), q: 'Find the hypotenuse.', c: nopts(c, [a + b, c + 1, b + 1, Math.round(Math.sqrt(Math.abs(b * b - a * a)))]), ans: c, x: `a^2 + b^2 = c^2: ${a * a} + ${b * b} = ${c * c}, and √${c * c} = ${c}.` };
    return { fig: figRight('?', a, c), q: 'Find the missing side.', c: nopts(b, [c - a, c + a, Math.round(Math.sqrt(c * c + a * a)), b + 1]), ans: b, x: `${c}^2 ${M} ${a}^2 = ${c * c} ${M} ${a * a} = ${b * b}, and √${b * b} = ${b}. Subtract, because the hypotenuse is the longest side.` };
  }, { pad: 1 });

  G('special-right', 'right', 1, (R) => {
    const s = R.pick([2, 3, 4, 5, 6, 7, 8, 10]),
      t = R.i(0, 3);
    const a = '45-45-90 sides are x, x, x√2.',
      b = '30-60-90 sides are x, x√3, 2x. The shortest side faces the 30° angle.';
    if (t === 0) return { q: `A 45°-45°-90° triangle has legs of length ${s}.\nHypotenuse?`, c: opts(`${s}√(2)`, [`${2 * s}`, `${s}√(3)`, `${s * s}`, `${3 * s}`]), x: a };
    if (t === 1) return { q: `In a 30°-60°-90° triangle, the shortest side is ${s}.\nHypotenuse?`, c: opts(`${2 * s}`, [`${s}√(2)`, `${s}√(3)`, `${3 * s}`]), x: b };
    if (t === 2) return { q: `In a 30°-60°-90° triangle, the shortest side is ${s}.\nThe longer leg?`, c: opts(`${s}√(3)`, [`${2 * s}`, `${s}√(2)`, `${3 * s}`]), x: b };
    return { q: `In a 30°-60°-90° triangle, the hypotenuse is ${2 * s}.\nThe shortest side?`, c: opts(`${s}`, [`${s}√(3)`, `${s}√(2)`, `${4 * s}`]), x: b };
  });

  G('sohcahtoa', 'right', 1, (R) => {
    const [a, b, c] = R.pick(TRIPLES.slice(0, 5)),
      f = R.pick(['sin', 'cos', 'tan']);
    const F = (p, q) => `[[${p}|${q}]]`;
    const v = { sin: F(a, c), cos: F(b, c), tan: F(a, b) };
    const inv = { sin: F(c, a), cos: F(c, b), tan: F(b, a) };
    const words = { sin: 'opposite / hypotenuse', cos: 'adjacent / hypotenuse', tan: 'opposite / adjacent' };
    return {
      fig: figRight(b, a, c, true),
      q: `${f} A = ?`,
      c: [v[f], ...['sin', 'cos', 'tan'].filter((k) => k !== f).map((k) => v[k]), inv[f]],
      x: `SOH-CAH-TOA: ${f} = ${words[f]}. From angle A, opposite is ${a}, adjacent is ${b}, hypotenuse is ${c}.`,
    };
  });

  G('cofunction', 'right', 2, (R) => {
    let a;
    do a = R.i(10, 80);
    while (a === 45);
    return { q: `sin(${a}°) is equal to:`, c: [`cos(${90 - a}°)`, `cos(${a}°)`, `sin(${90 - a}°)`, `tan(${a}°)`], x: `sin(x) = cos(90° ${M} x): the sine of an angle equals the cosine of its complement.` };
  }, { fast: 1 });

  /* ===== Geometry: circles ===== */
  G('circle-eq', 'circle', 1, (R) => {
    const h = R.nz(-6, 6),
      r = R.i(2, 9);
    let k;
    do k = R.nz(-6, 6);
    while (Math.abs(k) === Math.abs(h));
    const eq = `${bn(-h)}^2 + ${bn(-k, 'y')}^2 = ${r * r}`;
    if (R.bool())
      return { q: `Center of the circle?{{${eq}}}`, c: [`(${n(h)}, ${n(k)})`, `(${n(-h)}, ${n(-k)})`, `(${n(h)}, ${n(-k)})`, `(${n(k)}, ${n(h)})`], x: `(x ${M} h)^2 + (y ${M} k)^2 = r^2 has center (h, k). Both signs flip.` };
    return { q: `Radius of the circle?{{${eq}}}`, c: nopts(r, [r * r, 2 * r, (r * r) / 2].filter(isInt)), ans: r, x: `The right side is r^2, not r: √${r * r} = ${r}.` };
  });

  G('circle-measure', 'circle', 1, (R) => {
    const r = R.i(2, 9),
      useD = R.bool(0.4),
      given = useD ? `a diameter of ${2 * r}` : `a radius of ${r}`,
      halve = useD ? ` Halve the diameter first: r = ${r}.` : '';
    if (R.bool()) return { q: `A circle has ${given}.\nArea?`, c: opts(`${r * r}π`, [`${2 * r}π`, `${4 * r * r}π`, `${r}π`, `${2 * r * r}π`]), x: `Area = πr^2 = π × ${r}^2 = ${r * r}π.${halve}` };
    return { q: `A circle has ${given}.\nCircumference?`, c: opts(`${2 * r}π`, [`${r * r}π`, `${r}π`, `${4 * r}π`, `${2 * r * r}π`]), x: `Circumference = 2πr = ${2 * r}π.${halve}` };
  });

  G('arc', 'circle', 2, (R) => {
    const ang = R.pick([30, 45, 60, 90, 120, 180]),
      f = 360 / ang;
    if (R.bool(0.4)) return { q: `What fraction of a circle is a ${ang}° sector?`, c: opts(fr(ang, 360), [fr(ang, 180), fr(ang, 100), fr(1, f + 1), fr(1, f + 2), fr(1, 5)]), x: `${ang} out of 360 degrees: ${fi(ang, 360)}.` };
    const k = R.i(2, 6),
      C = f * k;
    return {
      q: `A circle has circumference ${C}π.\nLength of a ${ang}° arc?`,
      c: opts(`${k}π`, [`${2 * k}π`, `${C}π`, `${k * k}π`, `${k + 1}π`, `${3 * k}π`]),
      x: `A ${ang}° arc is ${fi(ang, 360)} of the circle: ${fi(ang, 360)} × ${C}π = ${k}π.`,
    };
  });

  G('radians', 'circle', 2, (R) => {
    const T = [[30, '[[π|6]]'], [45, '[[π|4]]'], [60, '[[π|3]]'], [90, '[[π|2]]'], [120, '[[2π|3]]'], [180, 'π'], [270, '[[3π|2]]'], [360, '2π'], [135, '[[3π|4]]'], [150, '[[5π|6]]']];
    const pick = R.shuffle(T).slice(0, 4);
    const why = '180° = π radians. Multiply degrees by π/180, or radians by 180/π.';
    if (R.bool()) return { q: `${pick[0][0]}° in radians?`, c: pick.map((p) => p[1]), x: why };
    return { q: `{{${pick[0][1]}}}radians in degrees?`, c: pick.map((p) => p[0] + '°'), x: why };
  }, { fast: 1 });

  // ---------- concept cards (first choice is correct; the app shuffles) ----------
  const C = (id, skill, tier, q, c, x) => ({ id: 'mc-' + id, skill, tier, q, c, x });
  Z.MATH_CARDS = [
    C('hline', 'linfn', 2, 'A horizontal line has a slope of:', ['0', 'Undefined', '1', `${M}1`], 'Flat line: zero rise, so the slope is 0.'),
    C('vline', 'linfn', 2, 'A vertical line has a slope that is:', ['Undefined', '0', '1', 'Infinite and positive'], 'Vertical line: zero run, and you cannot divide by zero.'),
    C('par', 'linfn', 1, 'Two different lines with the same slope are:', ['Parallel', 'Perpendicular', 'The same line', 'Intersecting once'], 'Same slope, different intercepts: they never meet.'),
    C('perp', 'linfn', 2, 'The slopes of two perpendicular lines multiply to:', [`${M}1`, '1', '0', '2'], `Negative reciprocals, like 2 and ${M}1/2, multiply to ${M}1.`),
    C('pt', 'func', 1, 'f(3) = 7 means the graph of f passes through:', ['(3, 7)', '(7, 3)', '(3, 0)', '(0, 7)'], 'Input is x, output is y: the point (3, 7).'),
    C('zeros', 'func', 1, 'The zeros of a function are where its graph crosses the:', ['x-axis', 'y-axis', 'origin', 'line y = x'], 'A zero is an x-value where f(x) = 0, so the point sits on the x-axis.'),
    C('yint', 'func', 2, 'To find a y-intercept, plug in:', ['x = 0', 'y = 0', 'x = 1', 'x = y'], 'The y-axis is where x = 0.'),
    C('sys0', 'sys', 1, 'A system of two parallel lines has how many solutions?', ['None', 'One', 'Two', 'Infinitely many'], 'Parallel lines never cross, so no point works for both.'),
    C('sys1', 'sys', 2, 'The solution to a system of two lines is the point where they:', ['Intersect', 'Have the same slope', 'Cross the x-axis', 'Cross the y-axis'], 'A solution must satisfy both equations, so it lies on both lines.'),
    C('flip', 'ineq', 1, 'When do you flip an inequality sign?', ['When multiplying or dividing by a negative', 'When adding a negative', 'When subtracting from both sides', 'Whenever x is negative'], 'Only multiplying or dividing both sides by a negative number flips it.'),
    C('qf', 'quad', 2, 'The quadratic formula is x =', [`[[${M}b ± √(b^2 ${M} 4ac)|2a]]`, `[[b ± √(b^2 ${M} 4ac)|2a]]`, `[[${M}b ± √(b^2 + 4ac)|2a]]`, `[[${M}b ± √(b^2 ${M} 4ac)|a]]`], `Opposite of b, plus or minus the root of b^2 ${M} 4ac, all over 2a.`),
    C('opens', 'quad', 1, 'The parabola y = ax^2 + bx + c opens downward when:', ['a < 0', 'a > 0', 'c < 0', 'b < 0'], 'The sign of a controls the direction: negative a opens down.'),
    C('disc', 'quad', 1, `If b^2 ${M} 4ac is negative, the quadratic has:`, ['No real solutions', 'One real solution', 'Two real solutions', 'Infinitely many'], 'You cannot take the square root of a negative, so the graph never touches the x-axis.'),
    C('roots', 'quad', 2, 'The solutions of a quadratic equation are also the graph\'s:', ['x-intercepts', 'y-intercept', 'vertex', 'axis of symmetry'], 'Solutions, roots, zeros, and x-intercepts all name the same x-values.'),
    C('sumr', 'quad', 3, 'For ax^2 + bx + c = 0, the sum of the solutions is:', [`${M}[[b|a]]`, '[[b|a]]', '[[c|a]]', `${M}[[c|a]]`], `Sum = ${M}b/a and product = c/a. Handy when a question asks for the sum without the roots.`),
    C('grow', 'expo', 1, 'y = a(b)^x shows growth when:', ['b > 1', '0 < b < 1', 'b < 0', 'a < 1'], 'A base above 1 makes it bigger each step; a base between 0 and 1 shrinks it.'),
    C('decay', 'expo', 1, 'y = 80(0.5)^x describes:', ['Decay: it halves each step', 'Growth: it doubles each step', 'A line with slope 0.5', 'Growth of 50% each step'], 'Multiplying by 0.5 each step cuts the value in half.'),
    C('ci', 'expo', 2, '$P earns 5% interest once a year. Value after t years?', ['P(1.05)^t', 'P(0.05)^t', 'P + 0.05t', 'P(1.5)^t'], 'Each year keeps 100% and adds 5%: multiply by 1.05.'),
    C('sq', 'exp', 1, '√(x) · √(x) =', ['x', 'x^2', '2√(x)', '√(2x)'], 'A square root times itself undoes the root.'),
    C('addexp', 'exp', 1, 'x^3 + x^3 =', ['2x^3', 'x^6', 'x^9', '2x^6'], 'Adding like terms only changes the coefficient. Exponents add when you multiply.'),
    C('psq', 'factor', 2, 'x^2 + 2xy + y^2 =', ['(x + y)^2', `(x ${M} y)^2`, `(x + y)(x ${M} y)`, 'x^2 + y^2'], 'Perfect-square pattern: (x + y)^2 = x^2 + 2xy + y^2.'),
    C('deg', 'poly', 3, 'A polynomial of degree 3 can have at most how many real zeros?', ['3', '2', '4', '1'], 'The degree caps the number of zeros.'),
    C('mult', 'poly', 3, 'A graph touches the x-axis at x = 2 and bounces back. The factor (x − 2) appears:', ['An even number of times', 'Exactly once', 'An odd number of times', 'Zero times'], 'Bounce = even power, like (x − 2)^2. Crossing straight through = odd power.'),
    C('aff', 'stats', 1, 'Which is pulled most by one extreme value?', ['Mean', 'Median', 'Mode', 'None of them'], 'The mean uses every value, so one huge number drags it.'),
    C('sd', 'stats', 2, 'Standard deviation measures:', ['How spread out the data are', 'The middle value', 'The most common value', 'The biggest value'], 'Small standard deviation = values bunched near the mean.'),
    C('addk', 'stats', 3, 'Every value in a data set goes up by 5. The standard deviation:', ['Stays the same', 'Goes up by 5', 'Goes up by 25', 'Doubles'], 'Sliding every value by the same amount moves the mean but not the spread.'),
    C('neg', 'data', 1, 'In a scatterplot, y tends to fall as x rises. The association is:', ['Negative', 'Positive', 'Zero', 'Exponential'], 'Up and to the right is positive; down and to the right is negative.'),
    C('resid', 'data', 3, 'A data point sits above the line of best fit. The line\'s prediction for it was:', ['Too low', 'Too high', 'Exactly right', 'Impossible to tell'], 'The actual value is higher than the line, so the line under-predicted.'),
    C('gen1', 'study', 1, 'Researchers randomly pick 200 students from one high school and survey them. The results apply to:', ['Students at that high school', 'All high school students', 'All teenagers', 'Only those 200 students'], 'A random sample speaks for the group it was drawn from, and no wider.'),
    C('gen2', 'study', 1, 'A study surveys 500 randomly chosen adults in Ohio. Its conclusions apply to:', ['Adults in Ohio', 'All Americans', 'Adults worldwide', 'Only those 500 adults'], 'Generalize to the population sampled: Ohio adults.'),
    C('cause1', 'study', 1, 'Volunteers are randomly assigned to drink coffee or water, then take a memory test. This design can show:', ['Cause and effect', 'Only an association', 'Nothing useful', 'What all people prefer'], 'Random assignment to treatments is what lets you claim cause and effect.'),
    C('cause2', 'study', 1, 'A survey finds that dog owners exercise more. No one was assigned anything. Can we say dogs cause more exercise?', ['No, only that the two are linked', 'Yes, the data prove it'], 'Without random assignment you can claim an association, not a cause.'),
    C('moe1', 'study', 2, 'To shrink a poll\'s margin of error, the pollster should:', ['Survey more people', 'Survey fewer people', 'Ask more questions', 'Round the results'], 'Bigger random samples give more precise estimates.'),
    C('moe2', 'study', 2, 'Sample mean: 72. Margin of error: 3. The best conclusion:', ['The true mean is plausibly between 69 and 75', 'The true mean is exactly 72', 'Every value is between 69 and 75', 'The true mean is above 75'], 'The margin of error gives a range for the true mean, not for individual values.'),
    C('bias', 'study', 2, 'A website poll lets anyone click to vote. The sample is:', ['Likely biased: people chose themselves', 'Random', 'Sure to match the whole population'], 'Self-selected samples over-represent people with strong opinions.'),
    C('samp', 'study', 1, 'Random SAMPLING lets you:', ['Generalize to the population', 'Prove cause and effect'], 'Sampling is about who you can speak for. Assignment is about cause.'),
    C('asg', 'study', 1, 'Random ASSIGNMENT to groups lets you:', ['Claim cause and effect', 'Generalize to everyone'], 'Assignment balances the groups, so the treatment is the only difference.'),
    C('tan', 'circle', 3, 'A tangent line meets the radius drawn to the point of tangency at:', ['90°', '45°', '180°', '60°'], 'A tangent is always perpendicular to the radius at that point.'),
    C('insc', 'circle', 3, 'An inscribed angle is what fraction of the central angle on the same arc?', ['Half', 'Double', 'Equal', 'A third'], 'Inscribed angle = half the central angle (and half the arc).'),
    C('full', 'circle', 2, 'A full circle in radians is:', ['2π', 'π', '360', '[[π|2]]'], '360° = 2π radians, so 180° = π.'),
    C('tanr', 'right', 2, 'tan x equals:', ['[[sin x|cos x]]', '[[cos x|sin x]]', 'sin x · cos x', '[[1|sin x]]'], 'Opposite/adjacent is the same as (opp/hyp) ÷ (adj/hyp).'),
    C('hyp', 'right', 1, 'In a right triangle, the hypotenuse is always:', ['Across from the 90° angle', 'The shortest side', 'Next to the 90° angle', 'Equal to a leg'], 'The longest side sits opposite the biggest angle, the right angle.'),
    C('simang', 'angle', 1, 'Similar triangles always have:', ['Equal angles, proportional sides', 'Equal sides', 'Equal areas', 'Equal perimeters'], 'Same shape, different size: angles match and sides share one scale factor.'),
    C('trisum', 'angle', 1, 'The angles of any triangle add up to:', ['180°', '360°', '90°', '270°'], 'Always 180°. A quadrilateral\'s angles add to 360°.'),
    C('cyl', 'area', 2, 'Volume of a cylinder:', ['πr^2h', '2πrh', '[[1|3]]πr^2h', 'πrh^2'], 'Area of the circular base (πr^2) times the height.'),
    C('drt', 'ratio', 1, 'Distance equals:', ['rate × time', 'rate ÷ time', 'time ÷ rate', 'rate + time'], 'd = rt. So time = d ÷ r and rate = d ÷ t.'),
    C('dens', 'ratio', 2, 'Density is 4 g per cm^3 and the volume is 5 cm^3. Mass?', ['20 g', '1.25 g', '9 g', '0.8 g'], 'Mass = density × volume = 4 × 5.'),
    C('twice', 'pct', 2, 'A price rises 10%, then falls 10%. Compared with the start, it is now:', ['Slightly lower', 'Exactly the same', 'Slightly higher', '20% lower'], '1.10 × 0.90 = 0.99. The 10% drop is taken from a bigger number.'),
    C('abs0', 'nonlin', 2, `How many solutions does |x + 3| = ${M}2 have?`, ['None', 'One', 'Two', 'Infinitely many'], 'An absolute value can never be negative.'),
    C('extr', 'nonlin', 3, 'After squaring both sides of a radical equation, you should always:', ['Check your answers in the original', 'Take the negative answer', 'Double the answers', 'Flip the sign'], 'Squaring can create extra answers that fail in the original equation.'),
    C('nosol', 'lin1', 2, 'Solving an equation leads to 5 = 5. The equation has:', ['Infinitely many solutions', 'No solutions', 'Exactly one solution', 'The solution x = 5'], 'A statement that is always true means every x works.'),
    C('false', 'lin1', 2, 'Solving an equation leads to 0 = 4. The equation has:', ['No solutions', 'Infinitely many solutions', 'The solution x = 4', 'The solution x = 0'], 'A statement that is never true means no x works.'),
    C('rate', 'linword', 1, 'In a real-world linear model, the slope is the:', ['Rate of change', 'Starting amount', 'Final total', 'Number of items'], 'Slope = how much y changes for each 1 unit of x. The intercept is the starting amount.'),
  ];

  // ---------- formula pairs for the match game ----------
  Z.MATH_PAIRS = [
    ['Slope', '[[y₂ − y₁|x₂ − x₁]]'], ['Slope-intercept form', 'y = mx + b'], ['Area of a circle', 'πr^2'], ['Circumference', '2πr'], ['Vertex x-value', `${M}[[b|2a]]`],
    ['Discriminant', `b^2 ${M} 4ac`], ['Pythagorean theorem', 'a^2 + b^2 = c^2'], ['sin', '[[opp|hyp]]'], ['cos', '[[adj|hyp]]'], ['tan', '[[opp|adj]]'],
    ['Area of a triangle', '½ · b · h'], ['Volume of a cylinder', 'πr^2h'], ['Circle equation', `(x ${M} h)^2 + (y ${M} k)^2 = r^2`], ['Exponential growth', 'a(1 + r)^t'], ['Mean', 'sum ÷ count'],
    ['Percent change', '[[new − old|old]]'], ['180°', 'π radians'], ['45-45-90 sides', 'x, x, x√2'], ['30-60-90 sides', 'x, x√3, 2x'], ['Difference of squares', `(a ${M} b)(a + b)`],
    ['x^a · x^b', 'x^(a+b)'], ['(x^a)^b', 'x^(ab)'], [`x^${M}a`, '[[1|x^a]]'], ['x^(1/2)', '√(x)'], ['Perpendicular slopes', 'negative reciprocals'],
    ['Parallel lines', 'same slope'], ['Distance', 'rate × time'], ['Median', 'middle value'], ['Range', `max ${M} min`], ['Vertex form', `a(x ${M} h)^2 + k`],
    ['Increase by 20%', '× 1.2'], ['Decrease by 20%', '× 0.8'], ['Triangle angle sum', '180°'], ['Probability', '[[favorable|total]]'],
  ].map((p, i) => ({ id: 'mp-' + i, l: p[0], r: p[1], sec: 'math' }));

  Z.GENS = GENS;
})();
