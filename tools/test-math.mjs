// Runs every math generator many times and checks the output is well formed.
// usage: node tools/test-math.mjs [samples-per-generator-to-print]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { window: {}, console };
ctx.window.window = ctx.window;
vm.createContext(ctx);
for (const f of ['skills.js', 'math.js']) vm.runInContext(fs.readFileSync(path.join(root, 'app/js', f), 'utf8'), ctx, { filename: f });
const Z = ctx.window.Z;
const show = Number(process.argv[2] || 0);
const only = process.argv[3];

const num = (s) => {
  const t = String(s).replace(/−/g, '-').replace(/[$%°,]/g, '').trim();
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
};
let bad = 0;
const fail = (id, seed, msg, o) => {
  bad++;
  if (bad < 40) console.log(`FAIL ${id} seed=${seed}: ${msg}\n   ${JSON.stringify(o).slice(0, 300)}`);
};
const counts = {};
for (const g of Z.GENS) {
  if (only && !g.id.includes(only)) continue;
  if (!Z.SKILLS[g.skill]) fail(g.id, 0, 'unknown skill ' + g.skill, {});
  counts[g.skill] = (counts[g.skill] || 0) + 1;
  const sizes = new Set();
  for (let seed = 1; seed <= 1500; seed++) {
    for (const L of [1, 2, 3]) {
      let o;
      try {
        o = g.gen(Z.rng(seed * 7919 + L), L);
      } catch (e) {
        fail(g.id, seed, 'threw ' + e.message, {});
        continue;
      }
      const text = JSON.stringify(o);
      if (/undefined|NaN|Infinity|null/.test(text)) fail(g.id, seed, 'bad token', o);
      if (!o.q || !o.x || !Array.isArray(o.c)) fail(g.id, seed, 'missing field', o);
      if (o.c.length < 2 || o.c.length > 4) fail(g.id, seed, 'choice count ' + o.c.length, o);
      if (new Set(o.c.map(String)).size !== o.c.length) fail(g.id, seed, 'duplicate choices', o);
      const nums = o.c.map(num);
      if (nums.every((v) => !Number.isNaN(v)) && new Set(nums).size !== nums.length) fail(g.id, seed, 'numerically equal choices', o);
      if (o.ans !== undefined) {
        if (!Number.isFinite(o.ans)) fail(g.id, seed, 'ans not finite', o);
        const c0 = num(o.c[0]);
        if (!Number.isNaN(c0) && Math.abs(c0 - o.ans) > 1e-9) fail(g.id, seed, `ans ${o.ans} != first choice ${o.c[0]}`, o);
      }
      if (g.pad && o.ans === undefined && !o.padOff) sizes.add('noans');
      sizes.add(o.c.length);
      if (/--|\+ −|− −|\+ -/.test(o.q + o.c.join(' '))) fail(g.id, seed, 'double sign', o);
    }
  }
  if (show) {
    for (let i = 0; i < show; i++) {
      const o = g.gen(Z.rng(1000 + i * 31), 1 + (i % 3));
      console.log(`\n[${g.id}] ${o.q.replace(/\n/g, ' / ')}\n   ✔ ${o.c[0]}   ✘ ${o.c.slice(1).join('  |  ')}\n   → ${o.x}${o.table ? '\n   table ' + JSON.stringify(o.table.rows) : ''}`);
    }
  }
}
// static cards
const ids = new Set();
for (const c of Z.MATH_CARDS) {
  if (ids.has(c.id)) fail(c.id, 0, 'dup id', c);
  ids.add(c.id);
  if (!Z.SKILLS[c.skill]) fail(c.id, 0, 'unknown skill', c);
  if (new Set(c.c).size !== c.c.length || c.c.length < 2 || c.c.length > 4) fail(c.id, 0, 'choices', c);
  counts[c.skill] = (counts[c.skill] || 0) + 1;
}
const missing = Object.keys(Z.SKILLS).filter((k) => Z.SKILLS[k].sec === 'math' && !counts[k]);
console.log(`\n${Z.GENS.length} generators, ${Z.MATH_CARDS.length} concept cards, ${Z.MATH_PAIRS.length} pairs. Failures: ${bad}. Math skills with no content: ${missing.join(', ') || 'none'}`);
console.log(Object.entries(counts).map(([k, v]) => `${k}:${v}`).join(' '));
process.exit(bad ? 1 : 0);
