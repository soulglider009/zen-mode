// Zen Mode — turns the raw ElevenLabs takes in audio-src/ into the small files the app ships in app/audio/.
// Run: node tools/audio.mjs            (needs ffmpeg on the PATH or in /opt/homebrew/bin)
// To swap a sound for another take, change its `src` below (the "#2" part is the take number) and run this again.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RAW = join(ROOT, 'audio-src', 'raw');
const MUSIC = join(ROOT, 'audio-src', 'music');
const OUT = join(ROOT, 'app', 'audio');
const TMP = join(ROOT, 'audio-src', '.tmp');
const FFMPEG = existsSync('/opt/homebrew/bin/ffmpeg') ? '/opt/homebrew/bin/ffmpeg' : 'ffmpeg';

// src: start of the raw file name + take number.  len: seconds kept (the tail is faded out).
// rate: play faster and higher (1.5 = a fifth up) so low sounds still come through a phone speaker.
// mean: loudness to aim for, in dB (average level); peak: ceiling. Short clicks are set by peak only.
const SFX = {
  tap: { src: 'Soft,_short_UI_tap_f_#1', len: 0.12, peak: -6 },
  ok: { src: 'Correct_answer_chime_#4', len: 0.74, mean: -17 },
  bad: { src: 'Wrong_answer_bonk_fo_#3', len: 0.62, rate: 1.5, mean: -17 },
  pair: { src: 'Bubble_pop_for_match_#3', len: 0.14, peak: -3 },
  level: { src: 'Level_up_fanfare_for_#2', len: 1.25, mean: -18 },
  fire: { src: 'Fire_ignition_whoosh_#1', len: 1.3, mean: -19 },
  out: { src: 'Flame_fizzling_out,__#2', len: 0.8, mean: -24 },
  chest: { src: 'Treasure_chest_openi_#1', len: 1.45, mean: -19 },
  stage: { src: 'Stage_clear_victory__#3', len: 1.85, mean: -18 },
  tick: { src: 'Countdown_timer_tick_#3', len: 0.12, peak: -6 },
  boss: { src: 'Boss_battle_stinger__#3', len: 1.5, rate: 1.26, mean: -18 },
  coin: { src: 'Shiny_coin_reward_pi_#1', len: 1.0, mean: -19 },
  power: { src: 'Power-up_zing_for_an_#3', len: 0.5, mean: -19 },
  go: { src: 'Round_start_whoosh_f_#1', len: 0.72, mean: -19 },
};
// Background music: quiet on purpose (it sits under the sound effects), each track fades out and the next one starts.
const BGM = {
  'bgm-a': { src: 'bgm-a.wav', fade: 3.5, lufs: -27 },
  'bgm-b': { src: 'bgm-b.wav', fade: 0.6, lufs: -27 },
};

const ff = (args) => execFileSync(FFMPEG, ['-hide_banner', '-nostats', '-y', ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
// ffmpeg prints what it measures on stderr, so run it and read that back
const read = (args) => String(spawnSync(FFMPEG, ['-hide_banner', '-nostats', ...args], { encoding: 'utf8' }).stderr || '');
function levels(file, pre) {
  const text = read(['-i', file, '-af', (pre ? pre + ',' : '') + 'volumedetect', '-f', 'null', '-']);
  const num = (k) => Number((text.match(new RegExp(k + ':\\s*(-?[\\d.]+) dB')) || [])[1]);
  return { mean: num('mean_volume'), peak: num('max_volume') };
}
function loudness(file) {
  const m = read(['-i', file, '-af', 'ebur128', '-f', 'null', '-']).match(/Integrated loudness:\s*I:\s*(-?[\d.]+) LUFS/);
  return m ? Number(m[1]) : NaN;
}
function dur(file) {
  const m = read(['-i', file]).match(/Duration: (\d+):(\d+):([\d.]+)/);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : NaN;
}

rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
mkdirSync(OUT, { recursive: true });
const raws = readdirSync(RAW);
const report = [];

for (const [name, c] of Object.entries(SFX)) {
  const file = raws.find((f) => f.startsWith(c.src + '-') && f.endsWith('.wav'));
  if (!file) throw new Error('No raw take for ' + name + ': ' + c.src);
  const rate = c.rate || 1;
  const fade = Math.min(0.12, c.len * 0.3);
  const shape = [
    'silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.003',
    rate !== 1 ? `asetrate=${Math.round(48000 * rate)},aresample=48000` : null,
    'highpass=f=70',
    `atrim=0:${c.len}`,
    `afade=t=in:d=0.002`,
    `afade=t=out:st=${(c.len - fade).toFixed(3)}:d=${fade.toFixed(3)}`,
  ]
    .filter(Boolean)
    .join(',');
  const mid = join(TMP, name + '.wav');
  ff(['-i', join(RAW, file), '-af', shape, '-ar', '48000', '-ac', '2', mid]);
  const a = levels(mid);
  const ceil = c.peak !== undefined ? c.peak : -1.5;
  // lift to the target average, letting the limiter shave at most 6 dB off the loudest instant
  const gain = c.mean !== undefined ? Math.min(c.mean - a.mean, ceil - a.peak + 6) : ceil - a.peak;
  const lim = Math.pow(10, ceil / 20).toFixed(3);
  const out = join(OUT, name + '.mp3');
  ff(['-i', mid, '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=${lim}:attack=1:release=40:level=false`, '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-q:a', '4', '-map_metadata', '-1', out]);
  const b = levels(out);
  const hi = levels(out, 'highpass=f=350');
  report.push({ name, take: c.src.slice(-2), sec: dur(out).toFixed(2), kb: (statSync(out).size / 1024).toFixed(1), mean: b.mean, peak: b.peak, phone: (hi.mean - b.mean).toFixed(1) });
}

for (const [name, c] of Object.entries(BGM)) {
  const src = join(MUSIC, c.src);
  const d = dur(src);
  const gain = c.lufs - loudness(src);
  const out = join(OUT, name + '.mp3');
  ff(['-i', src, '-af', `afade=t=in:d=0.03,afade=t=out:st=${(d - c.fade).toFixed(2)}:d=${c.fade},volume=${gain.toFixed(2)}dB`, '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '96k', '-map_metadata', '-1', out]);
  const b = levels(out);
  report.push({ name, take: '', sec: dur(out).toFixed(2), kb: (statSync(out).size / 1024).toFixed(1), mean: b.mean, peak: b.peak, phone: 'LUFS ' + loudness(out).toFixed(1) });
}
rmSync(TMP, { recursive: true, force: true });
console.table(report);
console.log('total KB', report.reduce((s, r) => s + Number(r.kb), 0).toFixed(0));
