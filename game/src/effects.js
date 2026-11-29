// Particles, debris, dust, confetti, floating labels and screen shake, plus the camera transform.
// Purely visual: the simulation never reads it. A pool of particles keeps the game allocation-free
// after start, and the seeded random keeps the screenshot scenes identical each run.
import { PALETTE } from './config.js';

const CAPACITY = 1500;

export function createEffects(random) {
  const pool = [];
  for (let index = 0; index < CAPACITY; index += 1) {
    pool.push({ active: false, kind: '', x: 0, y: 0, vx: 0, vy: 0, size: 0, life: 0, max: 1, color: '#fff', angle: 0, spin: 0, drag: 0.98, shape: 'round' });
  }
  const labels = [];
  let cursor = 0;
  let shakeRoom = 0;
  let shakePower = 0;
  let shakeClock = 0;
  let flash = 0;

  function take() {
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const particle = pool[cursor];
      cursor = (cursor + 1) % CAPACITY;
      if (!particle.active) return particle;
    }
    return pool[cursor];
  }

  function spawn(kind, x, y, options = {}) {
    const particle = take();
    particle.active = true;
    particle.kind = kind;
    particle.x = x;
    particle.y = y;
    particle.vx = options.vx ?? (random() - 0.5) * 2;
    particle.vy = options.vy ?? -random() * 1.4;
    particle.size = options.size ?? 3;
    particle.life = options.life ?? 0.6;
    particle.max = particle.life;
    particle.color = options.color ?? PALETTE.paper;
    particle.spin = options.spin ?? (random() - 0.5) * 0.3;
    particle.angle = random() * Math.PI * 2;
    particle.drag = options.drag ?? 0.98;
    particle.shape = options.shape ?? 'round';
    return particle;
  }

  function addShake(amount) {
    shakeRoom = Math.max(shakeRoom, amount);
    shakePower = Math.max(shakePower, amount);
    shakeClock = Math.max(shakeClock, 0.32);
  }

  function dust(x, y, strength, count = 8) {
    for (let index = 0; index < count; index += 1) {
      spawn('dust', x + (random() - 0.5) * 26, y, {
        vx: (random() - 0.5) * 2.8 * strength,
        vy: -random() * 1.4 * strength,
        size: 2 + random() * (4 + strength * 8),
        life: 0.4 + random() * 0.7,
        color: random() > 0.5 ? '#e6dcc4' : '#cbb99a',
        drag: 0.965,
      });
    }
    addShake(0.6 + strength * 1.8);
  }

  function sparks(x, y, count = 12, color = '#ffd88a') {
    for (let index = 0; index < count; index += 1) {
      const angle = random() * Math.PI * 2;
      const speed = 1 + random() * 4;
      spawn('spark', x, y, {
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 1.5 + random() * 2.5,
        life: 0.14 + random() * 0.24,
        color,
        shape: 'spark',
        drag: 0.94,
      });
    }
  }

  function debris(x, y, count = 9, colorList = ['#a3781a', '#d4b155', '#6e5230']) {
    for (let index = 0; index < count; index += 1) {
      spawn('debris', x, y, {
        vx: (random() - 0.5) * 8,
        vy: -random() * 5,
        size: 2 + random() * 5,
        life: 0.7 + random() * 0.7,
        color: colorList[Math.floor(random() * colorList.length)],
        shape: 'chunk',
        drag: 0.995,
      });
    }
  }

  function burst(x, y, strength) {
    dust(x, y, strength, Math.round(6 + strength * 22));
    debris(x, y, Math.round(2 + strength * 10));
    addShake(0.6 + strength * 5);
  }

  function blast(x, y) {
    for (let index = 0; index < 120; index += 1) {
      const angle = random() * Math.PI * 2;
      const speed = 0.6 + random() * 5.4;
      spawn(index < 36 ? 'spark' : 'dust', x, y, {
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.6,
        size: 2 + random() * (index < 36 ? 5 : 13),
        life: 0.4 + random() * 0.9,
        color: index < 36 ? (random() > 0.5 ? '#ffd88a' : '#f6b03c') : '#e6dcc4',
        shape: index < 36 ? 'spark' : 'round',
        drag: index < 36 ? 0.94 : 0.97,
      });
    }
    debris(x, y, 22, ['#c94f2a', '#efe2cf', '#95806b']);
    addShake(6.5);
    flash = Math.max(flash, 0.9);
  }

  function confetti(x, y) {
    const colors = ['#f2c14e', '#e9894e', '#5aa469', '#f6efe0'];
    for (let index = 0; index < 18; index += 1) {
      spawn('confetti', x + (random() - 0.5) * 46, y + (random() - 0.5) * 24, {
        vx: (random() - 0.5) * 1.4,
        vy: -0.8 - random(),
        size: 2 + random() * 3,
        life: 0.6 + random() * 0.6,
        color: colors[index % colors.length],
        shape: 'slip',
        spin: (random() - 0.5) * 0.4,
        drag: 0.985,
      });
    }
    addShake(1.6);
  }

  function label(text, x, y) {
    labels.push({ text, x, y: yTrend, life: 1.6, max: 1.6 });
  }

  function update(dt, bound) {
    for (const particle of pool) {
      if (!particle.active) continue;
      particle.life -= dt;
      if (particle.life <= 0) {
        particle.active = false;
        continue;
      }
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.vx *= particle.drag;
      particle.vy = particle.vy * particle.drag + (particle.kind === 'dust' ? 0.004 : 0.16);
      particle.angle += particle.spin;
      if (particle.x < -40 || particle.x > bound.width + 40 || particle.y > bound.height + 80) {
        particle.active = false;
      }
    }
    for (let index = labels.length - 1; index >= 0; index -= 1) {
      labels[index].life -= dt;
      labels[index].y -= dt * 34;
      if (labels[index].life <= 0) labels.splice(index, 1);
    }
    if (shakeClock > 0) {
      shakeClock -= dt;
      shakeRoom *= 0.93;
      if (shakeClock <= 0) {
        shakeRoom = 0;
        shakePower = 0;
      }
    }
    if (flash > 0) flash = Math.max(0, flash - dt * 3.2);
  }

  function camera() {
    return {
      x: (random() - 0.5) * 2 * shakeRoom,
      y: (random() - 0.5) * 2 * shakeRoom,
      rotate: (random() - 0.5) * shakeRoom * 0.0009,
    };
  }

  function draw(context, cameraState) {
    context.save();
    context.translate(cameraState.x, cameraState.y);
    context.rotate(cameraState.rotate);
    for (const particle of pool) {
      if (!particle.active) continue;
      const alpha = Math.min(1, particle.life / Math.max(0.001, particle.max * 0.7));
      context.globalAlpha = alpha;
      context.fillStyle = particle.color;
      if (particle.kind === 'spark') {
        context.strokeStyle = particle.color;
        context.lineWidth = particle.size;
        context.beginPath();
        context.moveTo(particle.x, particle.y);
        context.lineTo(particle.x - particle.vx * 2.4, particle.y - particle.vy * 2.4);
        context.stroke();
      } else if (particle.shape === 'chunk' || particle.shape === 'slip') {
        context.save();
        context.translate(particle.x, particle.y);
        context.rotate(particle.angle);
        context.fillRect(-particle.size / 2, -particle.size * 0.32, particle.size, particle.size * 0.64);
        context.restore();
      } else {
        context.beginPath();
        context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.globalAlpha = 1;
    context.textAlign = 'center';
    context.font = '700 18px "Trebuchet MS", system-ui, sans-serif';
    for (const entry of labels) {
      context.globalAlpha = Math.max(0, Math.min(1, entry.life / entry.max));
      context.fillStyle = '#20262c';
      context.fillText(entry.text, entry.x + 1.5, entry.y + 1.5);
      context.fillStyle = PALETTE.goldLight;
      context.fillText(entry.text, entry.x, entry.y);
    }
    context.globalAlpha = 1;
    context.restore();
  }

  function flashAmount() {
    return flash;
  }

  return { blast, burst, dust, sparks, debris, confetti, label, addShake, update, camera, draw, flashAmount };
}
