// Privacy page: a padlock painted with light, with a ribbon that circles it.
(() => {
  const { sin, cos, min, max, PI } = Math, TAU = PI * 2;
  const canvas = document.getElementById('lock'), c = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let W, H, u, light, hot, body, shackle, time = 0, drawn = 0, visible = true;

  const gradient = (white) => {
    const g = c.createLinearGradient(W * 0.08, 0, W * 0.92, 0);
    [[31, 224, 255], [59, 107, 255], [138, 77, 255], [228, 85, 255], [255, 143, 192], [255, 194, 77]]
      .forEach((rgb, i) => g.addColorStop(i / 5, `rgb(${rgb.map((v) => Math.round(v + (255 - v) * white))})`));
    return g;
  };

  function resize() {
    const b = canvas.getBoundingClientRect(), dpr = min(devicePixelRatio || 1, 2);
    W = canvas.width = max(1, Math.round(b.width * dpr)); H = canvas.height = max(1, Math.round(b.height * dpr));
    u = min(W, H * 5 / 3.4) / 100; light = gradient(0); hot = gradient(0.55);
    const at = (x, y) => [W / 2 + x * u, H / 2 + y * u];
    // Body: a rounded square, sampled evenly enough to be drawn bit by bit
    body = [];
    const r = 4, w = 16, top = -4, bottom = 21, corner = (x, y, from) => { for (let i = 0; i <= 12; i++) { const a = from + i / 12 * PI / 2; body.push(at(x + cos(a) * r, y + sin(a) * r)); } };
    const side = (x1, y1, x2, y2) => { for (let i = 1; i < 14; i++) body.push(at(x1 + (x2 - x1) * i / 14, y1 + (y2 - y1) * i / 14)); };
    corner(w - r, top + r, -PI / 2); side(w, top + r, w, bottom - r);
    corner(w - r, bottom - r, 0); side(w - r, bottom, -w + r, bottom);
    corner(-w + r, bottom - r, PI / 2); side(-w, bottom - r, -w, top + r);
    corner(-w + r, top + r, PI); side(-w + r, top, w - r, top); body.push(body[0]);
    shackle = [at(-10, top), at(-10, -10)];
    for (let i = 0; i <= 30; i++) { const a = PI + i / 30 * PI; shackle.push(at(cos(a) * 10, -12 + sin(a) * 10)); }
    shackle.push(at(10, -10), at(10, top));
  }

  const trace = (pts, part = 1) => {
    const p = new Path2D(), n = Math.floor((pts.length - 1) * part);
    pts.slice(0, n + 1).forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    return p;
  };
  const line = (path, style, alpha, width) => { c.strokeStyle = style; c.globalAlpha = alpha; c.lineWidth = width * u; c.stroke(path); };
  const neon = (path, k = 1) => { line(path, light, 0.09 * k, 3.2); line(path, light, 0.15 * k, 1.7); line(path, light, 0.4 * k, 0.85); line(path, hot, 0.95 * k, 0.32); };
  const spot = ([x, y], r, k = 1) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r * u);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, 'rgba(210,190,255,.55)'); g.addColorStop(1, 'rgba(150,120,255,0)');
    c.globalAlpha = 0.9 * k; c.fillStyle = g; c.beginPath(); c.arc(x, y, r * u, 0, TAU); c.fill();
  };

  // A tilted loop around the lock. The part behind the lock is dimmer.
  const ring = (a, v) => {
    const r = 39 + 2 * sin(2 * a + time * 0.6) + 3.6 * v * cos(a + time * 0.5), y = sin(a) * 11 + 3.4 * v * sin(a + time * 0.5);
    const x = cos(a) * r, tilt = -0.2 + 0.05 * sin(time * 0.4);
    return [W / 2 + (x * cos(tilt) - y * sin(tilt)) * u, H / 2 + (5 + x * sin(tilt) + y * cos(tilt)) * u];
  };
  const arc = (from, to, v) => trace(Array.from({ length: 81 }, (_, i) => ring(from + (to - from) * i / 80, v)));

  function draw() {
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);
    c.lineCap = c.lineJoin = 'round';
    const a = min(1, drawn / 0.45), s = min(1, max(0, (drawn - 0.4) / 0.2)), o = min(1, max(0, (drawn - 0.55) / 0.45));
    const half = (from, k) => {
      if (o <= 0) return;
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 15; i++) line(arc(from, from + PI * o, -cos(PI * i / 14)), light, 0.5 * k, 0.15);
      neon(arc(from, from + PI * o, -1), k); neon(arc(from, from + PI * o, 1), k);
    };
    const go = (time * 0.7) % TAU, behind = go > PI;
    half(PI, 0.4);
    if (o === 1 && behind) spot(ring(go, 1), 4, 0.6);
    // The lock hides what passes behind it
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = a; c.fillStyle = '#080b11'; c.fill(trace(body));
    c.globalCompositeOperation = 'lighter';
    neon(trace(body, a)); if (a < 1) spot(body[Math.floor((body.length - 1) * a)], 5);
    if (s > 0) neon(trace(shackle, s));
    if (o > 0) {
      const hole = new Path2D(); hole.arc(W / 2, H / 2 + 4.2 * u, 2.7 * u, 0, TAU); hole.moveTo(W / 2, H / 2 + 6.9 * u); hole.lineTo(W / 2, H / 2 + 11 * u);
      neon(hole, o * (0.75 + 0.25 * sin(time * 1.6)));
    }
    half(0, 1);
    if (o === 1 && !behind) spot(ring(go, 1), 5.5);
  }

  resize();
  if (still.matches) { drawn = 1; time = 1; draw(); return addEventListener('resize', () => { resize(); draw(); }); }
  addEventListener('resize', () => { resize(); draw(); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  let last = performance.now();
  requestAnimationFrame(function loop(now) {
    const dt = min(0.06, max(0, (now - last) / 1000)); last = now;
    if (visible) { time += dt; drawn = min(1, drawn + dt / 2.6); draw(); }
    requestAnimationFrame(loop);
  });
})();
