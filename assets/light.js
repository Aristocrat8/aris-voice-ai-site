// Light painting: three ribbons of fine lines, each drawn by a moving point of light.
// The same figures as in the ArIS Voice AI app.
(() => {
  const TAU = Math.PI * 2, STROKES = 3, CHUNK = 4, TINTS = 48;
  const STATES = ['idle', 'listening', 'thinking', 'speaking'];
  const COLORS = [[31, 224, 255], [59, 107, 255], [138, 77, 255], [228, 85, 255], [255, 143, 192], [255, 194, 77]];
  const { sin, cos, abs, exp, min, max } = Math;

  const tint = (white) => Array.from({ length: TINTS }, (_, i) => {
    const at = min(i / (TINTS - 1), 0.9999) * (COLORS.length - 1), k = Math.floor(at), f = at - k;
    return 'rgb(' + COLORS[k].map((c, n) => {
      const v = c + (COLORS[k + 1][n] - c) * f;
      return Math.round(v + (255 - v) * white);
    }).join(',') + ')';
  });
  const TINT = tint(0), HOT = tint(0.52);

  class LightPainting {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.state = canvas.dataset.light || 'idle';
      this.w = Object.fromEntries(STATES.map((s) => [s, s === this.state ? 1 : 0]));
      this.time = Number(canvas.dataset.start || 0);
      this.level = this.talk = this.drawn = this.push = this.speed = 0;
      this.head = 0.1;
      this.resize();
    }

    resize() {
      const box = this.canvas.getBoundingClientRect(), dpr = min(devicePixelRatio || 1, 2);
      this.canvas.width = max(1, Math.round(box.width * dpr));
      this.canvas.height = max(1, Math.round(box.height * dpr));
      const small = box.width < 340;
      this.seg = small ? 112 : 160;
      const lines = small ? 9 : 15;
      this.across = Array.from({ length: lines }, (_, i) => 0.5 - 0.5 * cos(Math.PI * i / (lines - 1)));
    }

    set(state) { this.state = state; this.speed += 0.9; }

    step(dt) {
      this.time += dt;
      this.drawn = min(1, this.drawn + dt / 1.6);
      const slow = 1 - exp(-dt * 4), fast = 1 - exp(-dt * 12), t = this.time;
      for (const s of STATES) this.w[s] += ((s === this.state ? 1 : 0) - this.w[s]) * slow;
      // There is no microphone on this page: unequal waves stand in for a voice
      const voice = 0.35 + 0.65 * abs(sin(t * 6.1) * sin(t * 2.7 + 1));
      this.level += ((this.state === 'listening' ? voice * 0.8 : 0) - this.level) * fast;
      this.talk += ((this.state === 'speaking' ? voice : 0) - this.talk) * fast;
      this.head = (this.head + dt * (0.13 + 0.42 * this.w.thinking + 0.1 * this.w.listening + 0.12 * this.w.speaking)) % 1;
      this.speed += (-90 * this.push - 8 * this.speed) * dt;
      this.push += this.speed * dt;
    }

    place(s, u, v) {
      const a = u * TAU, third = s * TAU / 3, t = this.time, w = this.w;
      let X = 0, Y = 0, Z = 0;
      const turned = (k, x, y, z, lean, turn, view) => {
        const y1 = y * cos(lean) - x * sin(lean), x1 = x * cos(lean) + y * sin(lean);
        const x2 = x1 * cos(turn) + z * sin(turn), z2 = z * cos(turn) - x1 * sin(turn);
        X += k * x2; Y += k * (y1 * cos(view) - z2 * sin(view)); Z += k * (z2 * cos(view) + y1 * sin(view));
      };
      if (w.idle > 0.004) {
        const twist = a + t * 0.35 + third, wide = 0.27 * v;
        const r = 0.98 + 0.07 * sin(2 * a + t * 0.5 + third) + wide * cos(twist);
        turned(w.idle, cos(a) * r, wide * sin(twist), sin(a) * r, 0.5, t * 0.24 + third, 0.95 + 0.12 * sin(t * 0.3));
      }
      if (w.listening > 0.004) {
        const wave = 0.65 * sin(4 * a + t * 2.6 + third) + 0.35 * sin(7 * a - t * 3.7 + third * 2);
        const r = 0.86 + (0.035 + 0.3 * this.level) * wave + v * (0.05 + 0.2 * this.level) * sin(2 * a - t * 1.3 + third);
        X += w.listening * cos(a) * r; Y += w.listening * sin(a) * r; Z += w.listening * 0.25 * sin(3 * a + t + third);
      }
      if (w.thinking > 0.004) {
        const b = a + third / 3, r = 0.74 + 0.3 * cos(3 * b) + 0.07 * v;
        turned(w.thinking, cos(2 * b) * r, sin(2 * b) * r, 0.28 * sin(3 * b) + 0.07 * v, 0, 0.75 * sin(t * 0.9), 0.4);
      }
      if (w.speaking > 0.004) {
        const x = cos(a), wave = sin(x * (4.2 + s) - t * (6.5 - s) + third) * (0.1 + 0.62 * this.talk);
        const wide = v * (0.03 + 0.2 * this.talk) * sin(x * 3 + t * 2.1 + third);
        X += w.speaking * x * 1.22; Y += w.speaking * (1 - x * x) * (wave * (sin(a) < 0 ? 0.72 : 1) + wide); Z += w.speaking * 0.4 * sin(a);
      }
      const k = (1 + this.push * 0.8) / (w.idle + w.listening + w.thinking + w.speaking);
      const near = 3.4 / (3.4 - Z * k);
      return [this.cx + X * k * near * this.scale, this.cy + Y * k * near * this.scale, Z * k];
    }

    tintAt(x) { return Math.floor(min(1, max(0, (x - this.cx) / (this.scale * 2.2) + 0.5)) * (TINTS - 1)); }

    draw() {
      const { ctx: c, canvas, seg, across, w } = this;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, canvas.width, canvas.height);
      this.cx = canvas.width / 2; this.cy = canvas.height / 2;
      this.scale = min(canvas.width, canvas.height) * 0.335;
      c.globalCompositeOperation = 'lighter'; // light adds up where strokes cross
      c.lineCap = 'butt';
      const fine = this.scale * 0.0052;
      const rest = 0.42 - 0.3 * w.thinking + 0.3 * w.speaking + 0.18 * w.listening;

      for (let s = 0; s < STROKES; s++) {
        const A = [], B = [];
        for (let i = 0; i <= seg; i++) { A.push(this.place(s, i / seg, -1)); B.push(this.place(s, i / seg, 1)); }
        const tip = (this.head + s / 3) % 1;
        for (let from = 0; from < seg; from += CHUNK) {
          const mid = from + CHUNK / 2, age = (tip - mid / seg + 1) % 1;
          if (age > this.drawn) continue; // not painted yet
          const fresh = (1 - age) ** 2;
          const front = min(1, max(0, ((A[mid][2] + B[mid][2]) / 2 + 1.1) / 2.2));
          const bright = (rest + (1 - rest) * fresh) * (0.35 + 0.65 * front);
          const k = this.tintAt((A[mid][0] + B[mid][0]) / 2);
          const stroke = (path, color, alpha, width) => {
            c.strokeStyle = color; c.globalAlpha = min(1, alpha); c.lineWidth = width; c.stroke(path);
          };
          const silk = new Path2D(), edge = new Path2D();
          for (const f of across) {
            for (let i = from; i <= from + CHUNK; i++) {
              const x = A[i][0] + (B[i][0] - A[i][0]) * f, y = A[i][1] + (B[i][1] - A[i][1]) * f;
              i === from ? silk.moveTo(x, y) : silk.lineTo(x, y);
            }
          }
          for (const E of [A, B]) for (let i = from; i <= from + CHUNK; i++) i === from ? edge.moveTo(E[i][0], E[i][1]) : edge.lineTo(E[i][0], E[i][1]);
          stroke(silk, TINT[k], 0.5 * bright, fine * 1.15);
          stroke(edge, TINT[k], 0.09 * bright, fine * 17);
          stroke(edge, TINT[k], 0.14 * bright, fine * 9);
          stroke(edge, TINT[k], 0.36 * bright, fine * 4.4);
          stroke(edge, HOT[k], 0.92 * bright, fine * (1.4 + 1.5 * fresh));
        }
        const at = Math.floor(tip * seg) % seg;
        for (const E of [A, B]) this.spot(E[at][0], E[at][1], this.scale * 0.24 * (0.8 + 0.3 * E[at][2]));
        for (let i = 0; i < 14; i++) { // specks that come off the light
          const n = abs(sin((i + s * 31) * 78.233) * 43758.547) % 1, age = (this.time * (0.22 + 0.16 * n) + n * 13) % 1;
          const p = Math.floor(((tip - age * 0.33 + 1) % 1) * seg), away = this.scale * (0.05 + 0.3 * age);
          const x = A[p][0] + (B[p][0] - A[p][0]) * n + away * sin(i * 2.4 + s);
          const y = A[p][1] + (B[p][1] - A[p][1]) * n + away * cos(i * 2.4 + s) + this.scale * 0.12 * age * age;
          c.globalAlpha = 0.9 * (1 - age) * this.drawn; c.fillStyle = HOT[this.tintAt(x)];
          c.beginPath(); c.arc(x, y, this.scale * (0.005 + 0.006 * n), 0, TAU); c.fill();
        }
      }
    }

    spot(x, y, r) {
      const c = this.ctx, k = this.tintAt(x), g = c.createRadialGradient(x, y, 0, x, y, r);
      const faint = (a) => TINT[k].replace('rgb', 'rgba').replace(')', `,${a})`);
      g.addColorStop(0, '#fff'); g.addColorStop(0.1, faint(0.5)); g.addColorStop(0.45, faint(0.12)); g.addColorStop(1, faint(0));
      c.globalAlpha = 0.8; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    }
  }

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const pictures = [...document.querySelectorAll('canvas[data-light]')].map((el) => (el.light = new LightPainting(el)));
  const settle = (p) => { p.drawn = 1; for (let i = 0; i < 60; i++) p.step(0.05); p.push = 0; p.draw(); };
  const seen = new IntersectionObserver((list) => list.forEach((e) => { e.target.light.visible = e.isIntersecting; }), { rootMargin: '80px' });
  pictures.forEach((p) => { seen.observe(p.canvas); if (still.matches || p.canvas.id !== 'light') settle(p); });
  addEventListener('resize', () => pictures.forEach((p) => { p.resize(); p.draw(); }));

  let last = performance.now();
  const loop = (now) => {
    const dt = min(0.06, max(0, (now - last) / 1000));
    last = now;
    if (!still.matches) pictures.forEach((p) => { if (p.visible) { p.step(dt); p.draw(); } });
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  // Example conversations: listen, think, answer
  const main = document.getElementById('light'), said = document.getElementById('said'), reply = document.getElementById('reply');
  if (!main) return;
  let timers = [];
  document.querySelectorAll('[data-reply]').forEach((button) => button.addEventListener('click', () => {
    timers.forEach(clearTimeout);
    const show = (state) => { main.light.set(state); if (still.matches) settle(main.light); };
    said.textContent = button.textContent;
    reply.textContent = 'Listening…';
    show('listening');
    timers = [
      setTimeout(() => { reply.textContent = 'Thinking…'; show('thinking'); }, 1500),
      setTimeout(() => { reply.textContent = button.dataset.reply; show('speaking'); }, 3300),
      setTimeout(() => show('idle'), 7300),
    ];
  }));
})();
