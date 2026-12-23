// PC setup page: the light painting of a phone linked to a PC, the option switch and the copy buttons.
(() => {
  const { sin, cos, min, max, abs, PI } = Math;
  const canvas = document.getElementById('link'), c = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let W, H, u, light, hot, phone, screen, stand, time = 0, drawn = 0, visible = true;

  const gradient = (white) => {
    const g = c.createLinearGradient(0, 0, W, 0);
    [[31, 224, 255], [59, 107, 255], [138, 77, 255], [228, 85, 255], [255, 143, 192], [255, 194, 77]]
      .forEach((rgb, i) => g.addColorStop(i / 5, `rgb(${rgb.map((v) => Math.round(v + (255 - v) * white))})`));
    return g;
  };
  // Points along a rounded rectangle, so that it can be drawn bit by bit
  const box = (x, y, w, h, r) => {
    const pts = [], arc = (cx, cy, from) => { for (let i = 0; i <= 10; i++) { const a = from + i / 10 * PI / 2; pts.push([cx + cos(a) * r, cy + sin(a) * r]); } };
    arc(x + w - r, y + r, -PI / 2); arc(x + w - r, y + h - r, 0); arc(x + r, y + h - r, PI / 2); arc(x + r, y + r, PI);
    pts.push(pts[0]);
    const full = [];
    for (let i = 1; i < pts.length; i++) for (let k = 0; k < 6; k++) full.push([0, 1].map((n) => pts[i - 1][n] + (pts[i][n] - pts[i - 1][n]) * k / 6));
    return full.concat([pts[0]]);
  };

  function resize() {
    const b = canvas.getBoundingClientRect(), dpr = min(devicePixelRatio || 1, 2);
    W = canvas.width = max(1, Math.round(b.width * dpr)); H = canvas.height = max(1, Math.round(b.height * dpr));
    u = W / 100;
    light = gradient(0); hot = gradient(0.55);
    phone = box(5 * u, H / 2 - 17 * u, 17 * u, 34 * u, 3.2 * u);
    screen = box(57 * u, H / 2 - 16 * u, 39 * u, 25 * u, 2 * u);
    stand = [[76.5, 9], [76.5, 15], [68, 15], [85, 15]].map(([x, y]) => [x * u, H / 2 + y * u]);
  }

  const trace = (pts, part = 1) => {
    const p = new Path2D(), n = Math.floor((pts.length - 1) * part);
    pts.slice(0, n + 1).forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    return p;
  };
  const line = (path, style, alpha, width) => { c.strokeStyle = style; c.globalAlpha = alpha; c.lineWidth = width; c.stroke(path); };
  const neon = (path, k = 1) => {
    line(path, light, 0.09 * k, 3.4 * u); line(path, light, 0.15 * k, 1.8 * u);
    line(path, light, 0.4 * k, 0.9 * u); line(path, hot, 0.95 * k, 0.34 * u);
  };
  const spot = (x, y, r) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, 'rgba(210,190,255,.55)'); g.addColorStop(1, 'rgba(150,120,255,0)');
    c.globalAlpha = 0.9; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  };

  // The ribbon leaves the phone and ends at the PC
  const at = (t, v) => {
    const calm = sin(PI * t), x = (22 + 35 * t) * u;
    const y = sin(t * 5.4 - time * 1.7) * 5.5 + v * 5.5 * sin(t * 4 + time * 0.9);
    return [x, H / 2 - 3 * u + calm * y * u];
  };

  function draw() {
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
    c.globalCompositeOperation = 'lighter'; c.lineCap = c.lineJoin = 'round';
    const a = min(1, drawn / 0.4), b = min(1, max(0, (drawn - 0.35) / 0.3)), d = min(1, max(0, (drawn - 0.6) / 0.4));
    neon(trace(phone, a)); if (a < 1) spot(...phone[Math.floor((phone.length - 1) * a)], 5 * u);
    if (b > 0) {
      const curve = (v) => trace(Array.from({ length: 61 }, (_, i) => at(i / 60 * b, v)));
      for (let i = 0; i < 15; i++) line(curve(-cos(PI * i / 14)), light, 0.5, 0.16 * u);
      neon(curve(-1)); neon(curve(1));
      if (b < 1) spot(...at(b, 1), 5 * u);
      else { // questions travel out, answers come back
        const go = (time * 0.34) % 1, back = 1 - (time * 0.34 + 0.5) % 1;
        spot(...at(go, 1), 4.6 * u); spot(...at(back, -1), 4.6 * u);
      }
    }
    if (d > 0) {
      neon(trace(screen, d)); if (d < 1) spot(...screen[Math.floor((screen.length - 1) * d)], 5 * u);
      const p = new Path2D(); p.moveTo(...stand[0]); p.lineTo(...stand[1]); p.moveTo(...stand[2]); p.lineTo(...stand[3]); neon(p, d * d);
      const wave = Array.from({ length: 41 }, (_, i) => { // the model at work
        const t = i / 40; return [(63 + 27 * t) * u, H / 2 - 3.5 * u + sin(PI * t) * sin(t * 15 - time * 4) * 5 * u * (0.45 + 0.55 * abs(sin(time * 1.3)))];
      });
      neon(trace(wave), 0.85 * d * d);
      const dots = new Path2D(); dots.moveTo(11.5 * u, H / 2 + 13.2 * u); dots.lineTo(15.5 * u, H / 2 + 13.2 * u); neon(dots, 0.8 * d);
    }
  }

  resize();
  if (still.matches) { drawn = 1; time = 2; draw(); }
  addEventListener('resize', () => { resize(); draw(); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  let last = performance.now();
  if (!still.matches) requestAnimationFrame(function loop(now) {
    const dt = min(0.06, max(0, (now - last) / 1000)); last = now;
    if (visible) { time += dt; drawn = min(1, drawn + dt / 2.6); draw(); }
    requestAnimationFrame(loop);
  });

  // Option switch. Without JavaScript both options are shown, one under the other.
  const tabs = [...document.querySelectorAll('[role=tab]')];
  const pick = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') pick(tabs[(i + 1) % tabs.length], true); });
  });
  document.querySelector('.tabs').hidden = false;
  pick(tabs[0]);

  // Copy buttons. The clipboard API needs HTTPS, so plain HTTP uses the older way.
  document.querySelectorAll('pre').forEach((pre) => {
    const wrap = document.createElement('div'), button = document.createElement('button');
    wrap.className = 'command'; button.type = 'button'; button.textContent = 'Copy';
    pre.replaceWith(wrap); wrap.append(pre, button);
    button.addEventListener('click', async () => {
      let ok = false;
      try { await navigator.clipboard.writeText(pre.textContent); ok = true; } catch {
        const area = document.createElement('textarea');
        area.value = pre.textContent; area.style.cssText = 'position:fixed;opacity:0';
        document.body.append(area); area.select(); ok = document.execCommand('copy'); area.remove(); button.focus();
      }
      button.textContent = ok ? 'Copied' : 'Select the text to copy';
      setTimeout(() => { button.textContent = 'Copy'; }, 1800);
    });
  });
})();
