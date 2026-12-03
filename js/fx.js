/* Zen Mode — haptics and the particle canvas (bursts, confetti, flames). Sound lives in audio.js. */
(function () {
  const Z = window.Z;

  // ---------- haptics ----------
  function iosTick() {
    // iOS has no vibrate(); toggling a native switch gives one light tap (iOS 17.4+)
    try {
      const label = document.createElement('label');
      label.setAttribute('aria-hidden', 'true');
      label.style.display = 'none';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.setAttribute('switch', '');
      label.appendChild(input);
      document.head.appendChild(label);
      label.click();
      document.head.removeChild(label);
    } catch (e) {}
  }
  Z.buzz = function (p) {
    if (!Z.S || !Z.S.haptic) return;
    try {
      if (navigator.vibrate) navigator.vibrate(p);
      else iosTick();
    } catch (e) {}
  };

  // ---------- particles ----------
  const cv = document.getElementById('fx');
  const g = cv.getContext('2d');
  const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0,
    H = 0,
    dpr = 1,
    running = false,
    last = 0,
    flame = 0,
    flameAcc = 0;
  const P = [];
  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = cv.clientWidth || window.innerWidth;
    H = cv.clientHeight || window.innerHeight;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
  }
  window.addEventListener('resize', size);
  size();

  // soft glow sprites for flames, one per colour
  const sprites = {};
  function sprite(color) {
    if (sprites[color]) return sprites[color];
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d'),
      gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, color);
    gr.addColorStop(0.35, color);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    return (sprites[color] = c);
  }
  const FLAMES = [
    null,
    ['#fff3b0', '#ffc233', '#ff7a1f', '#e0301b'],
    ['#ffe3f3', '#ff8ad9', '#ff3d8b', '#a517c9'],
    ['#e6fbff', '#7ce8ff', '#3aa0ff', '#4a4bff'],
  ];
  const CONFETTI = ['#ffbe2e', '#ff5d7d', '#2fe0b5', '#4cc9ff', '#ff8fc0', '#f6f1e7', '#b08cff'];
  const R = (a, b) => a + Math.random() * (b - a);

  function star(x, y, r, rot) {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = rot + (i * Math.PI) / 5,
        rr = i % 2 ? r * 0.45 : r;
      g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    g.closePath();
    g.fill();
  }

  function loop(t) {
    // after a stall (tab in the background, phone locked) drop what was mid-air instead of replaying a frozen pile
    if (t - last > 400) P.length = 0;
    if (P.length > 700) P.splice(0, P.length - 700);
    const dt = Math.min(0.05, Math.max(0, (t - last) / 1000));
    last = t;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    if (flame > 0 && !calm) {
      flameAcc += dt * (W / 9) * (0.7 + flame * 0.35);
      while (flameAcc >= 1) {
        flameAcc--;
        P.push({ k: 'f', x: R(0, W), y: H + 12, vx: R(-14, 14), vy: -R(70, 170) * (1 + flame * 0.2), life: 0, max: R(0.55, 1.05), s: R(20, 46) * (1 + flame * 0.12), pal: FLAMES[flame] });
      }
    }
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.life += dt;
      if (p.life >= p.max) {
        P.splice(i, 1);
        continue;
      }
      const k = p.life / p.max;
      if (p.k === 'f') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy *= 1 - 0.6 * dt;
        const s = p.s * (1 - k * 0.75);
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = 0.5 * (1 - k);
        g.drawImage(sprite(p.pal[Math.min(3, Math.floor(k * 4))]), p.x - s, p.y - s, s * 2, s * 2);
      } else if (p.k === 'r') {
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 1 - k;
        g.strokeStyle = p.c;
        g.lineWidth = 5 * (1 - k) + 1;
        g.beginPath();
        g.arc(p.x, p.y, p.s + (p.e - p.s) * (1 - Math.pow(1 - k, 3)), 0, 6.283);
        g.stroke();
      } else {
        p.vy += p.gr * dt;
        p.vx *= 1 - p.dr * dt;
        p.vy *= 1 - p.dr * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        g.globalCompositeOperation = p.k === 's' ? 'lighter' : 'source-over';
        g.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
        g.fillStyle = p.c;
        if (p.k === 'c') {
          g.save();
          g.translate(p.x, p.y);
          g.rotate(p.rot);
          g.scale(1, Math.cos(p.rot * 1.7));
          g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66);
          g.restore();
        } else if (p.k === 'star') {
          star(p.x, p.y, p.s * (1 - k * 0.4), p.rot);
        } else if (p.k === 'smoke') {
          g.globalAlpha = 0.35 * (1 - k);
          g.beginPath();
          g.arc(p.x, p.y, p.s * (0.6 + k), 0, 6.283);
          g.fill();
        } else {
          g.beginPath();
          g.arc(p.x, p.y, p.s * (1 - k * 0.6), 0, 6.283);
          g.fill();
        }
      }
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    if (P.length || flame > 0) requestAnimationFrame(loop);
    else running = false;
  }
  function kick() {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(loop);
  }
  const center = (el) => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };

  Z.fx = {
    center,
    resize: size,
    // sparkle burst from a point
    burst(x, y, o) {
      o = o || {};
      const n = Math.round((o.n || 18) * (calm ? 0.4 : 1)),
        cols = o.colors || ['#2fe0b5', '#ffbe2e', '#f6f1e7'],
        pw = o.power || 1;
      for (let i = 0; i < n; i++) {
        const a = R(0, 6.283),
          v = R(120, 420) * pw;
        P.push({ k: i % 4 === 0 ? 'star' : 's', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, gr: 500, dr: 2.2, rot: R(0, 6), vr: R(-8, 8), life: 0, max: R(0.4, 0.8), s: R(3, 7) * (i % 4 === 0 ? 1.6 : 1), c: cols[i % cols.length] });
      }
      P.push({ k: 'r', x, y, s: 6, e: 70 * pw, life: 0, max: 0.4, c: cols[0] });
      kick();
    },
    // paper confetti: two cannons from the bottom corners
    confetti(amount) {
      const n = Math.round((amount || 90) * (calm ? 0.35 : 1));
      for (let i = 0; i < n; i++) {
        const left = i % 2 === 0,
          a = left ? R(-1.35, -0.7) : R(-2.44, -1.8),
          v = R(500, 1150);
        P.push({ k: 'c', x: left ? -10 : W + 10, y: H * 0.78, vx: Math.cos(a) * v, vy: Math.sin(a) * v, gr: 900, dr: 1.1, rot: R(0, 6), vr: R(-9, 9), life: 0, max: R(1.4, 2.6), s: R(7, 13), c: CONFETTI[i % CONFETTI.length] });
      }
      kick();
    },
    rain(amount) {
      const n = Math.round((amount || 60) * (calm ? 0.35 : 1));
      for (let i = 0; i < n; i++)
        P.push({ k: i % 5 === 0 ? 'star' : 'c', x: R(0, W), y: R(-H * 0.4, -10), vx: R(-40, 40), vy: R(120, 380), gr: 260, dr: 0.4, rot: R(0, 6), vr: R(-7, 7), life: 0, max: R(1.6, 2.8), s: R(6, 12), c: CONFETTI[i % CONFETTI.length] });
      kick();
    },
    smoke(x, y) {
      for (let i = 0; i < (calm ? 4 : 12); i++) P.push({ k: 'smoke', x: x + R(-20, 20), y: y + R(-8, 8), vx: R(-30, 30), vy: -R(30, 110), gr: -40, dr: 1, rot: 0, vr: 0, life: 0, max: R(0.5, 1), s: R(8, 18), c: '#b9c4e6' });
      kick();
    },
    flame(level) {
      flame = level;
      if (level > 0) kick();
    },
    shake(el) {
      if (calm) return;
      el.classList.remove('shake');
      void el.offsetWidth;
      el.classList.add('shake');
    },
  };
})();
