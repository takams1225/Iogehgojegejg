(() => {
  'use strict';

  const target = new Date('2026-08-08T14:40:00+09:00').getTime();
  const el = {
    days: document.getElementById('days'),
    hours: document.getElementById('hours'),
    minutes: document.getElementById('minutes'),
    seconds: document.getElementById('seconds')
  };
  const last = { days: null, hours: null, minutes: null, seconds: null };
  const pad2 = n => String(n).padStart(2, '0');

  function setValue(key, value) {
    if (last[key] === value) return;
    last[key] = value;
    el[key].textContent = value;
    el[key].classList.remove('pulse');
    void el[key].offsetWidth;
    el[key].classList.add('pulse');
    window.setTimeout(() => el[key].classList.remove('pulse'), 360);
  }

  function updateCountdown() {
    const now = Date.now();
    let diff = Math.max(0, target - now);
    const days = Math.floor(diff / 86400000); diff -= days * 86400000;
    const hours = Math.floor(diff / 3600000); diff -= hours * 3600000;
    const minutes = Math.floor(diff / 60000); diff -= minutes * 60000;
    const seconds = Math.floor(diff / 1000);
    setValue('days', String(days));
    setValue('hours', pad2(hours));
    setValue('minutes', pad2(minutes));
    setValue('seconds', pad2(seconds));
  }
  updateCountdown();
  window.setInterval(updateCountdown, 1000);

  const canvas = document.getElementById('fx');
  const ctx = canvas.getContext('2d', { alpha: true });
  let W = 0, H = 0, DPR = 1;
  const particles = [];
  const glints = [];
  let t = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, Math.floor(rect.width));
    H = Math.max(1, Math.floor(rect.height));
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  window.addEventListener('resize', resize, { passive: true });
  resize();

  function lineY(x, time) {
    const base = H * 0.745;
    return base + Math.sin((x / W) * Math.PI * 2.0 + time * 1.0) * H * 0.012
                + Math.sin((x / W) * Math.PI * 4.0 - time * 0.65) * H * 0.004;
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  function addParticle() {
    const x = rand(W * 0.02, W * 0.98);
    const y = lineY(x, t) + rand(-4, 8);
    particles.push({
      x, y,
      vx: rand(-0.10, 0.10),
      vy: rand(-0.42, -0.92),
      r: rand(0.75, 2.1),
      life: rand(95, 185),
      max: 0,
      tw: rand(0, Math.PI * 2),
      type: Math.random() < 0.20 ? 'star' : 'dot'
    });
    particles[particles.length - 1].max = particles[particles.length - 1].life;
  }

  function addGlint() {
    glints.push({
      x: rand(W * 0.04, W * 0.96),
      speed: rand(0.0012, 0.0022),
      phase: rand(0, Math.PI * 2),
      size: rand(12, 24),
      alpha: rand(0.28, 0.60)
    });
    if (glints.length > 7) glints.shift();
  }

  function drawStar(x, y, size, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = 'rgba(255,231,170,1)';
    ctx.lineWidth = 0.8;
    ctx.shadowColor = 'rgba(255,188,50,.9)';
    ctx.shadowBlur = size * 1.2;
    ctx.beginPath();
    ctx.moveTo(-size, 0); ctx.lineTo(size, 0);
    ctx.moveTo(0, -size); ctx.lineTo(0, size);
    ctx.stroke();
    ctx.restore();
  }

  function drawLine(time) {
    const points = [];
    for (let i = 0; i <= 140; i++) {
      const x = (i / 140) * W;
      points.push([x, lineY(x, time)]);
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let pass = 0; pass < 3; pass++) {
      ctx.beginPath();
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y + pass * 1.7) : ctx.moveTo(x, y + pass * 1.7));
      ctx.strokeStyle = pass === 0 ? 'rgba(255,221,126,.88)' : 'rgba(255,177,35,.22)';
      ctx.lineWidth = pass === 0 ? 2.0 : 1.1;
      ctx.shadowColor = 'rgba(255,185,48,.95)';
      ctx.shadowBlur = pass === 0 ? 17 : 9;
      ctx.stroke();
    }

    const sweepX = ((time * 0.085) % 1) * W;
    const grad = ctx.createLinearGradient(sweepX - W * .18, 0, sweepX + W * .18, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(.45, 'rgba(255,242,185,.0)');
    grad.addColorStop(.5, 'rgba(255,250,210,.95)');
    grad.addColorStop(.55, 'rgba(255,213,96,.20)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.strokeStyle = grad;
    ctx.lineWidth = 5.2;
    ctx.shadowColor = 'rgba(255,221,125,1)';
    ctx.shadowBlur = 22;
    ctx.stroke();

    ctx.restore();
  }

  function render() {
    t += 1;
    ctx.clearRect(0, 0, W, H);

    // Maintain a dense but controlled sparkle field, born only from the light line.
    const desired = W < 430 ? 115 : 155;
    for (let i = 0; i < 5 && particles.length < desired; i++) addParticle();
    if (Math.random() < 0.035) addGlint();

    drawLine(t);

    // particles
    ctx.save();
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= 1;
      p.x += p.vx + Math.sin((t + p.tw) * 0.025) * 0.05;
      p.y += p.vy;
      const age = 1 - p.life / p.max;
      const fade = Math.sin(Math.PI * Math.max(0, Math.min(1, 1 - age)));
      const alpha = Math.max(0, fade) * (0.22 + 0.78 * Math.abs(Math.sin(t * .05 + p.tw)));
      // Do not let particles climb too high over faces/title.
      if (p.life <= 0 || p.y < H * 0.50 || p.x < -20 || p.x > W + 20) {
        particles.splice(i, 1);
        continue;
      }
      if (p.type === 'star' && p.r > 1.25) {
        drawStar(p.x, p.y, p.r * 2.6, alpha * .72);
      } else {
        const grd = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5.2);
        grd.addColorStop(0, `rgba(255,252,220,${alpha})`);
        grd.addColorStop(.26, `rgba(255,210,94,${alpha * .75})`);
        grd.addColorStop(1, 'rgba(255,176,45,0)');
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 5.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // occasional larger line glints distributed across full width
    for (const g of glints) {
      const x = (g.x + Math.sin(t * g.speed + g.phase) * W * .06);
      const y = lineY(x, t);
      drawStar(x, y, g.size * .45, g.alpha);
    }

    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
})();
