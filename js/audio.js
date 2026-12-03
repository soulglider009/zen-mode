/* Zen Mode — sound effects (short recorded clips in audio/) and background music.
   Effects are decoded once and played through Web Audio so they fire instantly and can overlap.
   Music is two quiet tracks that take turns on one <audio> element. Each has its own switch in Settings. */
(function () {
  const Z = window.Z;
  const DIR = 'audio/';
  // how loud each effect sits in the mix (the files themselves are levelled by tools/audio.mjs)
  const MIX = { tap: 0.5, ok: 0.85, bad: 0.7, pair: 0.7, level: 0.9, fire: 0.6, out: 0.5, chest: 0.9, stage: 0.9, tick: 0.5, boss: 0.85, coin: 0.75, power: 0.5, go: 0.8 };
  const NAMES = Object.keys(MIX);
  const TRACKS = ['bgm-a', 'bgm-b'];
  const now = () => (window.performance && performance.now ? performance.now() : Date.now());
  const sfxOn = () => !!(Z.S && Z.S.sound);
  const musicOn = () => !!(Z.S && Z.S.music);

  // ---------- sound effects ----------
  let ac = null,
    master = null,
    touched = false, // the page has had a tap or key press, so the browser will let it make sound
    stalled = 0, // when we started waiting for the browser's audio engine to run (0 = it is running)
    triedAt = -1e9, // when the files were last requested
    loading = null;
  const raw = {}; // name -> promise of the file's bytes
  const clip = {}; // name -> { b: decoded audio, off: seconds of silence to skip at the start }

  function fetchClips() {
    if (now() - triedAt < 8000) return; // offline with nothing saved: do not hammer the network on every sound
    triedAt = now();
    NAMES.forEach((n) => {
      if (raw[n] || clip[n]) return;
      raw[n] = fetch(DIR + n + '.mp3')
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .catch(() => null)
        .then((d) => {
          if (!d) delete raw[n]; // try again next time
          return d;
        });
    });
  }
  function decode(a, data) {
    return new Promise((res) => {
      try {
        const p = a.decodeAudioData(data, res, () => res(null));
        if (p && p.catch) p.catch(() => res(null));
      } catch (e) {
        res(null);
      }
    });
  }
  // MP3 files begin with a few milliseconds of nothing; skipping it keeps taps feeling instant
  function lead(b) {
    const d = b.getChannelData(0),
      n = Math.min(d.length, Math.floor(b.sampleRate * 0.12));
    for (let i = 0; i < n; i++) if (d[i] > 0.004 || d[i] < -0.004) return Math.max(0, i / b.sampleRate - 0.002);
    return 0;
  }
  function load() {
    if (loading) return loading;
    const a = ac;
    if (!a) return Promise.resolve();
    fetchClips();
    const jobs = NAMES.filter((n) => !clip[n] && raw[n]).map((n) => {
      const p = raw[n];
      return p
        .then((d) => (d ? decode(a, d) : null))
        .then((b) => {
          if (b) clip[n] = { b, off: lead(b) };
          if (raw[n] === p) delete raw[n]; // decoding uses the bytes up
        });
    });
    loading = Promise.all(jobs).then(() => {
      loading = null;
    });
    return loading;
  }
  function ctx() {
    if (!sfxOn()) return null;
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ac = new AC();
        master = ac.createGain();
        master.gain.value = 0.9;
        master.connect(ac.destination);
        ac.onstatechange = () => {
          if (ac.state === 'running') stalled = 0;
        };
      } catch (e) {
        ac = null;
        return null;
      }
      load();
    }
    return ac;
  }
  function resume(fresh) {
    if (!ac || ac.state === 'running' || !touched || document.hidden) return;
    if (fresh || !stalled) stalled = now();
    try {
      const p = ac.resume();
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
  }
  function play(n, o) {
    const a = ctx();
    if (!a) return;
    o = o || {};
    if (a.state !== 'running') {
      resume();
      // a sound queued on a stalled engine would burst out late, all at once: only queue while it is starting up
      if (!stalled || now() - stalled > 500) return;
    } else stalled = 0;
    const c = clip[n];
    if (!c) {
      // still loading (first tap, or sound was just switched on): play it if it is ready within a moment
      const t0 = now();
      load().then(() => {
        if (clip[n] && now() - t0 < 900) play(n, o);
      });
      return;
    }
    try {
      const s = a.createBufferSource(),
        g = a.createGain();
      s.buffer = c.b;
      s.playbackRate.value = o.rate || 1;
      g.gain.value = MIX[n] * (o.gain || 1);
      s.connect(g);
      g.connect(master);
      s.start(a.currentTime + (o.delay || 0), c.off);
    } catch (e) {}
  }

  // ---------- music ----------
  let el = null,
    ti = Math.random() < 0.5 ? 0 : 1,
    rampT = 0,
    duckT = 0,
    blobOK = true;
  const blobs = {}; // track -> object URL of the downloaded file (plays offline, no streaming hiccups)
  const fetching = {};
  function fetchTrack(i) {
    const t = TRACKS[i];
    if (blobs[t] || fetching[t] || !blobOK) return;
    fetching[t] = fetch(DIR + t + '.mp3')
      .then((r) => (r.ok ? r.blob() : null))
      .then((b) => {
        if (b) blobs[t] = URL.createObjectURL(b);
      })
      .catch(() => {})
      .then(() => {
        delete fetching[t];
      });
  }
  const trackSrc = (i) => (blobOK && blobs[TRACKS[i]]) || DIR + TRACKS[i] + '.mp3';
  function ramp(to, ms) {
    if (!el) return;
    clearInterval(rampT);
    const from = el.volume,
      t0 = now();
    rampT = setInterval(() => {
      const k = Math.min(1, (now() - t0) / ms);
      try {
        el.volume = from + (to - from) * k; // iPhones ignore this (the music file is already quiet), others fade
      } catch (e) {}
      if (k >= 1) clearInterval(rampT);
    }, 40);
  }
  function start() {
    try {
      const p = el.play();
      if (p && p.catch) p.catch(() => {}); // not allowed yet: the next tap tries again
    } catch (e) {}
  }
  function cue(i) {
    ti = i;
    el.src = trackSrc(i);
    fetchTrack((i + 1) % TRACKS.length);
  }
  function music() {
    const want = musicOn() && touched && !document.hidden;
    if (!want) {
      if (el && !el.paused) el.pause();
      return;
    }
    if (!el) {
      el = new Audio();
      el.preload = 'auto';
      el.addEventListener('ended', () => {
        cue((ti + 1) % TRACKS.length);
        if (musicOn() && !document.hidden) start();
      });
      el.addEventListener('error', () => {
        // a downloaded copy that will not play (some embedded viewers block them): stream the file instead
        if (!blobOK || !/^blob:/.test(el.src)) return;
        blobOK = false;
        cue(ti);
        if (musicOn() && !document.hidden) start();
      });
      cue(ti);
      el.volume = 0;
      ramp(1, 1500);
    }
    if (el.error) cue(ti); // the file did not load last time (offline?): ask for it again
    if (el.paused) start();
  }
  // dip the music under a jingle so the two do not fight
  function duck(ms) {
    if (!el || el.paused) return;
    ramp(0.3, 150);
    clearTimeout(duckT);
    duckT = setTimeout(() => ramp(1, 600), ms);
  }

  // ---------- switching on ----------
  // iPhones: keep sound audible when the ringer switch is on silent, the way video and music apps do
  function session() {
    try {
      if (navigator.audioSession) navigator.audioSession.type = sfxOn() || musicOn() ? 'playback' : 'auto';
    } catch (e) {}
  }
  // browsers only allow sound after a tap or key press; every one of them re-checks that sound and music are running
  function wake() {
    touched = true;
    if (sfxOn()) {
      ctx();
      resume(true);
    }
    music();
  }
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach((ev) => document.addEventListener(ev, wake, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      try {
        if (ac && ac.state === 'running') ac.suspend();
      } catch (e) {}
    } else resume();
    music();
  });

  Z.audio = {
    // called once the saved settings are loaded: download early so the first tap already has its sound
    preload() {
      session();
      if (sfxOn()) fetchClips();
      if (musicOn()) fetchTrack(ti);
    },
    // called when a switch in Settings changes
    sync() {
      session();
      if (sfxOn()) {
        ctx();
        resume(true);
      }
      if (musicOn()) fetchTrack(ti);
      music();
    },
  };

  // each right answer in a combo plays the chime one note higher (a major scale, up to a ninth)
  const STEP = [0, 2, 4, 5, 7, 9, 11, 12, 14];
  const POP = [0, 2, 4, 7, 9, 12];
  const semi = (n) => Math.pow(2, n / 12);
  Z.sfx = {
    unlock: wake,
    tap() { play('tap'); },
    ok(combo) { play('ok', { rate: semi(STEP[Math.max(0, Math.min((combo || 1) - 1, STEP.length - 1))]) }); },
    bad() { play('bad'); },
    pair(i) { play('pair', { rate: semi(POP[(i || 0) % POP.length]) }); },
    level() { play('level'); duck(1300); },
    fire() { play('fire'); },
    out() { play('out', { delay: 0.12 }); },
    chest() { play('chest'); duck(1500); },
    stage() { play('stage'); duck(1900); },
    tick() { play('tick'); },
    boss() { play('boss'); duck(1500); },
    coin() { play('coin'); },
    power() { play('power', { delay: 0.05 }); },
    go() { play('go'); },
  };
})();
