// Drawing only: the world's bodies and the editor state in, pixels out. It paints a soft sky with
// hills, a textured plateau and canyon, the sky line, then the parts, stones, ropes, springs rolling,
// axles and welds (each weld in a stress colour), then the build toolbar and the goal card. It never
// changes the world; it only reads it.
import { PALETTE, WORLD } from './config.js';
import { roundRect, pressureColor } from './render.js';
import { partType } from './parts.js';

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  let skyGradient = null;
  let sunGradient = null;
  let soilGradient = null;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / WORLD.width, height / WORLD.height);
    view.x = (width - WORLD.width * view.scale) / 2;
    view.y = (height - WORLD.height * view.scale) / 2;
    skyGradient = null;
    soilGradient = null;
  }

  function toWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: ((clientX - rect.left) * scaleX - view.x) / view.scale,
      y: ((clientY - rect.top) * scaleY - view.y) / view.scale,
    };
  }

  function sky() {
    if (!skyGradient) {
      skyGradient = context.createLinearGradient(0, 0, 0, WORLD.height);
      skyGradient.addColorStop(0, PALETTE.skyTop);
      skyGradient.addColorStop(0.55, PALETTE.skyMid);
      skyGradient.addColorStop(1, PALETTE.skyLow);
    }
    context.fillStyle = skyGradient;
    context.fillRect(0, 0, WORLD.width, WORLD.height);
    if (!sunGradient) {
      sunGradient = context.createRadialGradient(1180, 210, 10, 1180, 210, 230);
      sunGradient.addColorStop(0, 'rgba(255, 247, 216, 0.95)');
      sunGradient.addColorStop(0.25, 'rgba(255, 241, 199, 0.5)');
      sunGradient.addColorStop(1, 'rgba(255, 240, 200, 0)');
    }
    context.fillStyle = sunGradient;
    context.beginPath();
    context.arc(1180, 210, 230, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255, 255, 255, 0.68)';
    cloud(390, 180, 58);
    cloud(690, 120, 44);
    cloud(1010, 252, 34);
    cloud(150, 300, 40);
    cloud(1330, 140, 50);
  }

  function cloud(x, y, size) {
    context.beginPath();
    context.arc(x, y, size, 0, Math.PI * 2);
    context.arc(x + size, y + size * 0.2, size * 0.8, 0, Math.PI * 2);
    context.arc(x - size, y + size * 0.22, size * 0.7, 0, Math.PI * 2);
    context.arc(x + size * 0.3, y - size * 0.35, size * 0.6, 0, Math.PI * 2);
    context.fill();
  }

  function hills() {
    context.fillStyle = PALETTE.hillFar;
    context.beginPath();
    context.moveTo(0, 640);
    for (let x = 0; x <= WORLD.width + 40; x += 40) {
      const y = 560 + Math.sin(x * 0.0041) * 52 + Math.sin(x * 0.011 + 2.2) * 26;
      context.lineTo(x, y);
    }
    context.lineTo(WORLD.width, WORLD.height);
    context.lineTo(0, WORLD.height);
    context.closePath();
    context.fill();

    context.fillStyle = PALETTE.hillNear;
    context.beginPath();
    context.moveTo(0, 700);
    for (let x = 0; x <= WORLD.width + 40; x += 30) {
      const y = 654 + Math.sin(x * 0.0068 + 1) * 34 + Math.cos(x * 0.017) * 13;
      context.lineTo(x, y);
    }
    context.lineTo(WORLD.width, WORLD.height);
    context.lineTo(0, WORLD.height);
    context.closePath();
    context.fill();
  }

  function terrain() {
    const gy = WORLD.groundY;
    if (!soilGradient) {
      soilGradient = context.createLinearGradient(0, gy, 0, WORLD.height);
      soilGradient.addColorStop(0, PALETTE.ground);
      soilGradient.addColorStop(0.5, PALETTE.groundDark);
      soilGradient.addColorStop(1, '#38281b');
    }

    context.fillStyle = soilGradient;
    context.fillRect(0, gy, WORLD.wallLeft, WORLD.height - gy);
    context.fillRect(WORLD.wallRight, gy, WORLD.width - WORLD.wallRight, WORLD.height - gy);

    context.fillStyle = '#1b2329';
    context.fillRect(WORLD.wallLeft, gy, WORLD.wallRight - WORLD.wallLeft, WORLD.height - gy);
    const drop = context.createLinearGradient(0, gy, 0, WORLD.height);
    drop.addColorStop(0, 'rgba(27, 35, 41, 0.0)');
    drop.addColorStop(1, 'rgba(27, 35, 41, 0.95)');
    context.fillStyle = drop;
    context.fillRect(WORLD.wallLeft, gy, WORLD.wallRight - WORLD.wallLeft, WORLD.height - gy);
    context.strokeStyle = 'rgba(200, 226, 230, 0.18)';
    context.lineWidth = 2;
    for (let depth = 28; depth < 200; depth += 32) {
      context.beginPath();
      context.moveTo(WORLD.wallLeft, gy + depth);
      context.lineTo(WORLD.wallRight, gy + depth + 4);
      context.stroke();
    }

    // Soil strata, pebbles and the grass rim over each plateau.
    for (let layer = 0; layer < 4; layer += 1) {
      const y = gy + 24 + layer * 22;
      context.fillStyle = layer % 2 === 0 ? 'rgba(255, 236, 196, 0.06)' : 'rgba(24, 18, 12, 0.1)';
      context.fillRect(0, y, WORLD.wallLeft, 7);
      context.fillRect(WORLD.wallRight, y, WORLD.width - WORLD.wallRight, 7);
    }
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, gy - 10, WORLD.wallLeft, 11);
    context.fillRect(WORLD.wallRight, gy - 10, WORLD.width - WORLD.wallRight, 11);
    context.fillStyle = PALETTE.grassLight;
    for (let x = 6; x < WORLD.wallLeft; x += 17) {
      const tuft = 3 + ((x * 7) % 5);
      context.fillRect(x, gy - 10 - tuft, 2, tuft + 2);
    }
    for (let x = WORLD.wallRight + 6; x < WORLD.width; x += 17) {
      const tuft = 3 + ((x * 7) % 5);
      context.fillRect(x, gy - 10 - tuft, 2, tuft + 2);
    }

    // Timbers and rivets up each canyon wall.
    context.fillStyle = '#34261b';
    context.fillRect(WORLD.wallLeft, gy, 14, WORLD.height - gy);
    context.fillRect(WORLD.wallRight - 14, gy, 14, WORLD.height - gy);
    for (let y = gy + 6; y < WORLD.height; y += 26) {
      context.fillStyle = '#6a4a31';
      context.fillRect(WORLD.wallLeft + 3, y, 8, 18);
      context.fillRect(WORLD.wallRight - 11, y, 8, 18);
      context.fillStyle = 'rgba(255, 236, 196, 0.18)';
      context.fillRect(WORLD.wallLeft + 4, y + 2, 2, 6);
      context.fillRect(WORLD.wallRight - 10, y + 2, 2, 6);
    }

    // The gap marker.
    context.save();
    context.setLineDash([8, 8]);
    context.strokeStyle = 'rgba(32, 38, 44, 0.4)';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(WORLD.wallLeft, gy + 6);
    context.lineTo(WORLD.wallLeft, gy - 84);
    context.moveTo(WORLD.wallRight, gy + 6);
    context.lineTo(WORLD.wallRight, gy - 84);
    context.stroke();
    context.restore();
    context.fillStyle = 'rgba(32, 38, 44, 0.6)';
    context.font = '700 15px "Trebuchet MS", system-ui, sans-serif';
    context.textAlign = 'center';
    context.fillText('THE GAP', (WORLD.wallLeft + WORLD.wallRight) / 2, gy - 92);
  }

  function horizonMarks() {
    context.save();
    context.setLineDash([12, 10]);
    context.strokeStyle = 'rgba(32, 38, 44, 0.36)';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, WORLD.skylineY);
    context.lineTo(WORLD.width, WORLD.skylineY);
    context.stroke();
    context.restore();
    context.fillStyle = 'rgba(32, 38, 44, 0.62)';
    context.font = '700 15px "Trebuchet MS", system-ui, sans-serif';
    context.textAlign = 'right';
    context.fillText('SKY LINE', WORLD.width - 26, WORLD.skylineY - 10);
  }

  function woodGrain(width, height, tint) {
    context.save();
    context.lineWidth = 1;
    context.strokeStyle = tint;
    for (let line = 1; line < 4; line += 1) {
      const y = -height / 2 + (height * line) / 4;
      context.beginPath();
      context.moveTo(-width / 2 + 4, y);
      context.bezierCurveTo(-width / 4, y - 1.6, width / 4, y + 1.6, width / 2 - 4, y);
      context.stroke();
    }
    context.restore();
  }

  function drawShape(type) {
    if (type.id === 'crate') {
      context.fillStyle = PALETTE.beech;
      roundRect(context, -type.width / 2, -type.height / 2, type.width, type.height, 3);
      context.fill();
      context.strokeStyle = PALETTE.pineDark;
      context.lineWidth = 2;
      context.stroke();
      context.beginPath();
      context.moveTo(-type.width / 2, -type.height / 2);
      context.lineTo(type.width / 2, type.height / 2);
      context.moveTo(type.width / 2, -type.height / 2);
      context.lineTo(-type.width / 2, type.height / 2);
      context.stroke();
      return;
    }
    if (type.id === 'weight') {
      context.fillStyle = PALETTE.steel;
      roundRect(context, -type.width / 2, -type.height / 2, type.width, type.height, 5);
      context.fill();
      context.strokeStyle = PALETTE.steelDark;
      context.lineWidth = 2;
      context.stroke();
      context.fillStyle = 'rgba(255, 255, 255, 0.22)';
      context.fillRect(-type.width / 2 + 5, -type.height / 2 + 4, type.width - 10, 4);
      context.strokeStyle = PALETTE.steelDark;
      context.beginPath();
      context.arc(0, 0, 10, 0, Math.PI * 2);
      context.stroke();
      return;
    }
    context.fillStyle = type.id === 'plank' ? PALETTE.pine : PALETTE.beech;
    roundRect(context, -type.width / 2, -type.height / 2, type.width, type.height, Math.min(4, type.height / 3));
    context.fill();
    context.strokeStyle = PALETTE.pineDark;
    context.lineWidth = 1.6;
    context.stroke();
    woodGrain(type.width, type.height, 'rgba(116, 75, 38, 0.33)');
  }

  function drawWheel(type) {
    const radius = type.radius;
    const tire = type.id === 'tire';
    context.fillStyle = tire ? PALETTE.rubber : PALETTE.rubberLight;
    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = tire ? PALETTE.rubberLight : PALETTE.rubber;
    context.lineWidth = 3;
    context.stroke();
    context.strokeStyle = tire ? 'rgba(206, 216, 222, 0.24)' : 'rgba(255, 255, 255, 0.16)';
    context.lineWidth = 2;
    for (let index = 0; index < 6; index += 1) {
      const angle = (index / 6) * Math.PI * 2;
      context.beginPath();
      context.moveTo(Math.cos(angle) * radius * 0.4, Math.sin(angle) * radius * 0.4);
      context.lineTo(Math.cos(angle) * radius * 0.9, Math.sin(angle) * radius * 0.9);
      context.stroke();
    }
    context.fillStyle = PALETTE.steelLight;
    context.beginPath();
    context.arc(0, 0, radius * 0.26, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.steelDark;
    context.beginPath();
    context.arc(0, 0, radius * 0.1, 0, Math.PI * 2);
    context.fill();
  }

  function drawBall(type) {
    context.fillStyle = PALETTE.steelLight;
    context.beginPath();
    context.arc(0, 0, type.radius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.steelDark;
    context.lineWidth = 1.6;
    context.beginPath();
    context.arc(0, 0, type.radius * 0.62, 0.5, Math.PI * 2 - 0.4);
    context.stroke();
    context.fillStyle = 'rgba(255, 255, 255, 0.65)';
    context.beginPath();
    context.arc(-type.radius * 0.32, -type.radius * 0.38, type.radius * 0.26, 0, Math.PI * 2);
    context.fill();
  }

  function drawBounder(type) {
    context.fillStyle = '#f29c4a';
    context.beginPath();
    context.arc(0, 0, type.radius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#b8621f';
    context.lineWidth = 2;
    context.stroke();
    context.fillStyle = 'rgba(255, 255, 255, 0.55)';
    context.beginPath();
    context.arc(-type.radius * 0.34, -type.radius * 0.38, type.radius * 0.3, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(184, 98, 31, 0.7)';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(0, 0, type.radius * 0.6, 0, Math.PI * 2);
    context.stroke();
  }

  function drawBomb(type, fuse) {
    context.fillStyle = fuse > 0 ? '#d9532f' : PALETTE.rubber;
    context.beginPath();
    context.arc(0, 0, type.radius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#1a1b1e';
    context.lineWidth = 2;
    context.stroke();
    context.fillStyle = 'rgba(255, 255, 255, 0.2)';
    context.beginPath();
    context.arc(-type.radius * 0.32, -type.radius * 0.34, type.radius * 0.26, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = fuse > 0 ? PALETTE.goldLight : '#5a5348';
    context.lineWidth = 2.4;
    context.beginPath();
    context.moveTo(type.radius * 0.2, -type.radius * 0.9);
    context.quadraticCurveTo(type.radius * 0.7, -type.radius * 1.6, type.radius * 1.2, -type.radius * 1.2);
    context.stroke();
    if (fuse > 0) {
      context.fillStyle = Math.sin(fuse * 42) > 0 ? '#ffe27a' : '#ff8b3d';
      context.beginPath();
      context.arc(type.radius * 1.2, -type.radius * 1.2, 3.4 + Math.sin(fuse * 30) * 1.2, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawPart(body, typeId) {
    const type = partType(typeId ?? body.plugin?.typeId);
    context.save();
    context.translate(body.position.x, body.position.y);
    context.rotate(body.angle);
    if (type.id === 'wheel' || type.id === 'tire') drawWheel(type);
    else if (type.id === 'ball') drawBall(type);
    else if (type.id === 'bounder') drawBounder(type);
    else if (type.id === 'bomb') drawBomb(type, body.plugin?.fuse ?? 0);
    else drawShape(type);
    context.restore();
  }

  function drawStone(body) {
    const width = body.plugin?.w ?? 60;
    const height = body.plugin?.h ?? 30;
    context.save();
    context.translate(body.position.x, body.position.y);
    context.rotate(body.angle);
    context.fillStyle = '#9a8f80';
    roundRect(context, -width / 2, -height / 2, width, height, 5);
    context.fill();
    context.strokeStyle = '#6d6355';
    context.lineWidth = 2;
    context.stroke();
    context.strokeStyle = 'rgba(109, 99, 85, 0.5)';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(-width / 2 + 6, 0);
    context.lineTo(width / 2 - 6, -2);
    context.moveTo(-width / 2 + 6, -height / 4);
    context.lineTo(width / 2 - 10, -height / 4 + 3);
    context.stroke();
    context.restore();
  }

  function drawWeld(joint) {
    if (joint.broken) return;
    const a = joint.a;
    const b = joint.b;
    const pa = joint.aLocal ?? { x: 0, y: 0 };
    const pb = joint.bLocal ?? { x: 0, y: 0 };
    const ax = a.position.x + Math.cos(a.angle) * pa.x - Math.sin(a.angle) * pa.y;
    const ay = a.position.y + Math.sin(a.angle) * pa.x + Math.cos(a.angle) * pa.y;
    const bx = b.position.x + Math.cos(b.angle) * pb.x - Math.sin(b.angle) * pb.y;
    const by = b.position.y + Math.sin(b.angle) * pb.x + Math.cos(b.angle) * pb.y;
    const color = pressureColor(joint.health);
    context.strokeStyle = color;
    context.lineWidth = 2.6;
    context.beginPath();
    context.moveTo(ax, ay);
    context.lineTo(bx, by);
    context.stroke();
    context.fillStyle = color;
    context.beginPath();
    context.arc((ax + bx) / 2, (ay + by) / 2, 2.4, 0, Math.PI * 2);
    context.fill();
  }

  function drawRope(record) {
    context.strokeStyle = PALETTE.ropeDark;
    context.lineWidth = 7;
    context.lineCap = 'round';
    context.beginPath();
    const points = [record.a.position, ...record.segments.map((piece) => piece.position), record.b.position];
    for (let index = 0; index < points.length; index += 1) {
      const point = points[index];
      if (index === 0) context.moveTo(point.x, point.y);
      else context.lineTo(point.x, point.y);
    }
    context.stroke();
    context.strokeStyle = PALETTE.rope;
    context.lineWidth = 4;
    context.stroke();
    context.lineCap = 'butt';
  }

  function drawSpring(record) {
    const a = record.a.position;
    const b = record.b.position;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = Math.hypot(dx, dy) || 1;
    const ux = -dy / length;
    const uy = dx / length;
    const coils = 6;
    context.strokeStyle = PALETTE.steelLight;
    context.lineWidth = 3.2;
    context.beginPath();
    context.moveTo(a.x, a.y);
    for (let index = 1; index < coils * 2; index += 1) {
      const t = index / (coils * 2);
      const side = index % 2 === 0 ? 1 : -1;
      context.lineTo(a.x + dx * t + ux * side * 7, a.y + dy * t + uy * side * 7);
    }
    context.lineTo(b.x, b.y);
    context.stroke();
    context.fillStyle = PALETTE.steelDark;
    context.beginPath();
    context.arc(a.x, a.y, 4, 0, Math.PI * 2);
    context.arc(b.x, b.y, 4, 0, Math.PI * 2);
    context.fill();
  }

  function drawAxle(record) {
    const frame = record.frame;
    const hub = {
      x: frame.position.x + Math.cos(frame.angle) * record.mount.x - Math.sin(frame.angle) * record.mount.y,
      y: frame.position.y + Math.sin(frame.angle) * record.mount.x + Math.cos(frame.angle) * record.mount.y,
    };
    context.strokeStyle = '#3a4148';
    context.lineWidth = 7;
    context.beginPath();
    context.arc(hub.x, hub.y, 6, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = 'rgba(246, 239, 221, 0.55)';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(hub.x, hub.y, 3.5, 0, Math.PI * 2);
    context.stroke();
  }

  function drawWorld(world, effects, overlay) {
    const shake = effects.camera();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.ink;
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.save();
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shake.x, view.y + shake.y);
    sky();
    hills();
    terrain();
    horizonMarks();

    const leaves = [];
    for (const body of world.parts) {
      if (body.parts) {
        for (const leaf of body.parts) leaves.push({ body: leaf, type: leaf.plugin?.typeId ?? null });
      } else {
        leaves.push({ body, type: body.plugin?.typeId ?? null });
      }
    }
    for (const pair of leaves) {
      if (pair.type === null && pair.body.plugin?.stone) drawStone(pair.body);
    }
    for (const record of world.ropes) drawRope(record);
    for (const record of world.springs) drawSpring(record);
    for (const record of world.axles) drawAxle(record);
    for (const pair of leaves) {
      if (pair.type !== null) drawPart(pair.body, pair.type);
    }
    for (const joint of world.joints) drawWeld(joint);

    effects.draw(context, shake);
    if (overlay) overlay(context);
    context.restore();
  }

  return { resize, toWorld, drawWorld };
}
