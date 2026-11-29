// The simulation core: owns the matter.js engine and the build world. It makes parts (rigid
// bodies from parts.js), welds parts into one rigid compound a hard hit can crack, ties parts with
// ropes, springs and axles, raises the ground and the canyon, and reports events. It knows nothing
// about drawing or the DOM, so goals and effects listen without the world knowing them.
import { Bodies, Body, Composite, Constraint, Engine, Events, Vector } from './matter.js';
import { JOINT, MATERIAL, PLAYGROUND, ROPE, SIM, WORLD } from './config.js';
import { optionsFor, partType, ropeMesh } from './parts.js';

const KIND = { part: 'part', block: 'block', anchor: 'anchor', bomb: 'bomb' };

function rectVertices(width, height) {
  const w = width / 2;
  const h = height / 2;
  return [{ x: -w, y: -h }, { x: w, y: -h }, { x: w, y: h }, { x: -w, y: h }];
}

function staticRect(x, y, width, height, label, extra = {}) {
  return Body.create({
    isStatic: true,
    label,
    position: { x, y },
    vertices: rectVertices(width, height),
    friction: 1,
    restitution: 0.02,
    plugin: { static: true, ...extra },
  });
}

function terrainForge() {
  const groundY = WORLD.groundY;
  const leftWidth = PLAYGROUND.wallLeft + 400;
  const rightWidth = WORLD.width - PLAYGROUND.wallRight + 400;
  return [
    staticRect(leftWidth / 2 - 200, groundY + 1000, leftWidth, 2000, 'plateau-left'),
    staticRect(PLAYGROUND.wallRight + rightWidth / 2 - 200, groundY + 1000, rightWidth, 2000, 'plateau-right'),
    staticRect(PLAYGROUND.wallLeft + 8, groundY + 1200, 16, 2000, 'canyon-left', { wall: true }),
    staticRect(PLAYGROUND.wallRight - 8, groundY + 1200, 16, 2000, 'canyon-right', { wall: true }),
    staticRect(-26, WORLD.height / 2, 20, WORLD.height * 4, 'world-left'),
    staticRect(WORLD.width + 26, WORLD.height / 2, 20, WORLD.height * 4, 'world-right'),
  ];
}

export function createWorld() {
  const engine = Engine.create({ gravity: { x: 0, y: SIM.gravity } });
  engine.positionIterations = 8;
  engine.velocityIterations = 6;
  engine.constraintIterations = 4;

  const parts = [];
  const joints = [];
  const ropes = [];
  const springs = [];
  const axles = [];
  const events = [];
  const terrain = terrainForge();
  let nextId = 1;
  let nextJointId = 1;

  Composite.add(engine.world, terrain);

  Events.on(engine, 'collisionStart', (event) => {
    for (const pair of event.pairs) {
      const speed = Math.hypot(
        pair.bodyA.velocity.x - pair.bodyB.velocity.x,
        pair.bodyA.velocity.y - pair.bodyB.velocity.y,
      );
      if (speed < 5) continue;
      const point = pair.collision.supports?.[0] ?? pair.bodyA.position;
      const strength = Math.min(1, speed / 26);
      const ids = new Set();
      const jointIds = new Set();
      for (const leaf of [pair.bodyA, pair.bodyB]) {
        if (leaf.plugin?.partId) ids.add(leaf.plugin.partId);
        if (leaf.plugin?.jointIds) for (const id of leaf.plugin.jointIds) jointIds.add(id);
      }
      events.push({ type: 'impact', x: point.x, y: point.y, strength, parts: [...ids] });
      // Hard hits wear the welds that hold the bodies struck; a weld at 0 cracks apart in step().
      if (jointIds.size > 0) {
        for (const joint of joints) {
          if (joint.broken) continue;
          if (jointIds.has(joint.id)) joint.health -= strength * 0.42;
        }
      }
    }
  });

  function makePart(typeId, x, y, angle = 0) {
    const type = partType(typeId);
    const options = optionsFor(type);
    const body = options.shape === 'circle'
      ? Bodies.circle(x, y, options.radius, { ...options, angle }, 24)
      : Bodies.rectangle(x, y, options.width, options.height, { ...options, angle });
    body.plugin = {
      kind: typeId === 'bomb' ? KIND.bomb : KIND.part,
      partId: nextId,
      typeId,
      material: type.material,
      hardness: MATERIAL[type.material].density > 0.004 ? 0.9 : 0.5,
      fuse: 0,
      compound: null,
    };
    nextId += 1;
    Composite.add(engine.world, body);
    parts.push(body);
    return body;
  }

  function makeBlock(x, y, width, height, options = {}) {
    const body = Bodies.rectangle(x, y, width, height, {
      isStatic: Boolean(options.anchored),
      friction: 0.9,
      frictionStatic: 1,
      density: 0.0024,
      restitution: 0.02,
      chamfer: options.chamfer ? { radius: options.chamfer } : undefined,
    });
    body.plugin = {
      kind: KIND.block, partId: nextId, stone: true, hardness: 0.92,
      source: options.source ?? 'stone', w: width, h: height, compound: null,
    };
    nextId += 1;
    Composite.add(engine.world, body);
    parts.push(body);
    return body;
  }

  /**
   * Weld two parts into one rigid compound: from then on they move, turn and fall together, so a
   * tower of welded beams stands, and a car frame is a car. The joint record keeps the two original
   * ids and a little anchor for the stress colours and for cracking apart again.
   */
  function weld(a, b, aLocal, bLocal) {
    if (!a || !b || a === b) return null;
    const rootA = a.plugin.compound ?? a;
    const rootB = b.plugin.compound ?? b;
    if (rootA === rootB) return null;
    const childrenA = rootA.parts ?? [rootA];
    const childrenB = rootB.parts ?? [rootB];
    const children = [...childrenA, ...childrenB];
    const compound = Body.create({ parts: children, friction: 0.6, restitution: 0.02 });
    compound.plugin = { kind: KIND.part, compound: true, partId: rootA.plugin.partId };
    for (const child of children) child.plugin.compound = compound;
    Composite.remove(engine.world, rootA);
    Composite.remove(engine.world, rootB);
    if (a === rootA) parts.splice(parts.indexOf(a), 1);
    if (b === rootB) parts.splice(parts.indexOf(b), 1);
    Composite.add(engine.world, compound);
    parts.push(compound);
    const joint = {
      id: nextJointId, aId: rootA.plugin.partId, bId: rootB.plugin.partId,
      a: rootA, b: rootB, aLocal, bLocal, health: 1, exposure: 1,
    };
    for (const child of children) {
      child.plugin.jointIds = child.plugin.jointIds ?? new Set();
      child.plugin.jointIds.add(joint.id);
    }
    compound.plugin.jointIds = new Set(children.flatMap((child) => [...(child.plugin.jointIds ?? [])]));
    nextJointId += 1;
    joints.push(joint);
    return joint;
  }

  function localToWorld(body, local) {
    return Vector.add(body.position, Vector.rotate(local, body.angle));
  }

  function localAnchor(body, worldPoint) {
    return Vector.rotate(Vector.sub(worldPoint, body.position), -body.angle);
  }

  function removeConstraint(constraint) {
    Composite.remove(engine.world, constraint);
  }

  function removePart(body) {
    const index = parts.indexOf(body);
    if (index !== -1) parts.splice(index, 1);
    Composite.remove(engine.world, body);
    for (let at = joints.length - 1; at >= 0; at -= 1) {
      if (joints[at].a === body || joints[at].b === body) joints.splice(at, 1);
    }
  }

  function rope(a, b) {
    if (!a || !b || a === b) return null;
    const start = { ...a.position };
    const end = { ...b.position };
    const span = Math.max(48, Vector.magnitude(Vector.sub(end, start)));
    const mesh = ropeMesh(span + 26);
    const id = nextJointId;
    nextJointId += 1;
    const segments = [];
    const points = [{ x: start.x, y: start.y }];
    const sag = span * 0.18;
    for (let index = 0; index < mesh.count; index += 1) {
      const t = (index + 0.5) / mesh.count;
      const bead = Bodies.circle(
        start.x + (end.x - start.x) * t,
        start.y + (end.y - start.y) * t + sag * Math.sin(t * Math.PI),
        3.4,
        {
          density: 0.0002, friction: 0.6, frictionAir: 0.01, label: 'rope',
          collisionFilter: { group: 0, category: 0x0002, mask: 0x0002 },
        },
      );
      bead.plugin = { kind: 'rope', jointId: id };
      Composite.add(engine.world, bead);
      segments.push(bead);
      points.push({ x: bead.position.x, y: bead.position.y });
    }
    points.push({ x: end.x, y: end.y });
    const links = [];
    for (let index = 0; index < points.length - 1; index += 1) {
      const from = index === 0 ? a : segments[index - 1];
      const to = index === points.length - 2 ? b : segments[index];
      const length = Math.max(4, Math.hypot(points[index + 1].x - points[index].x, points[index + 1].y - points[index].y));
      const link = Constraint.create({
        bodyA: from, bodyB: to, stiffness: ROPE.stiffness, damping: ROPE.damping, length,
      });
      link.plugin = { kind: 'rope', jointId: id };
      Composite.add(engine.world, link);
      links.push(link);
    }
    const record = { id, a, b, segments, links };
    ropes.push(record);
    return record;
  }

  function spring(a, b) {
    if (!a || !b || a === b) return null;
    const id = nextJointId;
    nextJointId += 1;
    const span = Vector.magnitude(Vector.sub(b.position, a.position));
    const constraint = Constraint.create({
      bodyA: a, bodyB: b, stiffness: 0.0018, damping: 0.4, length: Math.max(30, span - 16),
      render: { visible: false },
    });
    constraint.plugin = { kind: 'spring', jointId: id };
    Composite.add(engine.world, constraint);
    const record = { id, a, b, constraint };
    springs.push(record);
    return record;
  }

  /** An axle: a rigid point weld at the hub that lets the wheel turn under the frame as it rolls. */
  function axle(frame, wheel) {
    if (!frame || !wheel || frame === wheel) return null;
    const id = nextJointId;
    nextJointId += 1;
    const mount = Vector.sub(wheel.position, frame.position);
    const constraint = Constraint.create({
      bodyA: frame, pointA: mount, bodyB: wheel, stiffness: 1, damping: 0.4, length: 0,
      render: { visible: false },
    });
    Composite.add(engine.world, constraint);
    const record = { id, frame, wheel, mount, constraint };
    axles.push(record);
    return record;
  }

  function explode(x, y) {
    const radius = 235;
    const power = 0.055;
    for (const body of parts) {
      const dx = body.position.x - x;
      const dy = body.position.y - y;
      const distance = Math.hypot(dx, dy) || 1;
      if (distance > radius) continue;
      const falloff = 1 - distance / radius;
      const force = power * falloff * falloff * body.mass;
      Body.applyForce(body, body.position, { x: (dx / distance) * force, y: (dy / distance) * force - force * 0.3 });
    }
    for (const joint of joints) {
      if (joint.broken) continue;
      const distance = Math.hypot(joint.a.position.x - x, joint.a.position.y - y);
      if (distance < radius) joint.health -= (1 - distance / radius) * 0.6;
    }
    events.push({ type: 'blast', x, y });
  }

  /** Break a weld in place: free the two sides of the compound where it was joined. */
  function splitCompound(joint) {
    const compound = joint.a.plugin?.compound ?? joint.b.plugin?.compound;
    if (!compound || !Array.isArray(compound.parts)) return;
    // Free every child whose welds no longer reach across, then rebuild the compounds of parts.
    const loose = compound.parts.filter((part) => part.plugin.compound === compound);
    for (const part of loose) part.plugin.compound = null;
    Composite.remove(engine.world, compound);
    const index = parts.indexOf(compound);
    if (index !== -1) parts.splice(index, 1);
    const groups = [];
    const seen = new Set();
    for (const part of loose) {
      if (seen.has(part)) continue;
      const group = [];
      const queue = [part];
      while (queue.length > 0) {
        const current = queue.pop();
        if (seen.has(current)) continue;
        seen.add(current);
        group.push(current);
        for (const other of loose) {
          if (seen.has(other)) continue;
          const joined = joints.some((entry) => !entry.broken
            && ((entry.a === current && entry.b === other) || (entry.b === current && entry.a === other)));
          if (joined) queue.push(other);
        }
      }
      groups.push(group);
    }
    for (const group of groups) {
      if (group.length === 0) continue;
      const rebuilt = group.length === 1 ? group[0] : Body.create({ parts: group });
      if (group.length > 1) rebuilt.plugin = { kind: compound.plugin.kind, compound: true, jointIds: new Set() };
      for (const part of group) part.plugin.compound = group.length > 1 ? rebuilt : null;
      if (group.length > 1) Composite.add(engine.world, rebuilt);
      parts.push(rebuilt);
    }
  }

  function step(dt = SIM.step) {
    for (const body of parts) {
      if (body.isStatic) continue;
      const wind = windValue * 0.00002 * body.mass;
      Body.applyForce(body, body.position, { x: wind, y: 0 });
    }

    for (const joint of joints) {
      if (joint.broken) continue;
      joint.health = Math.min(1, joint.health + 0.00005);
      if (joint.health <= JOINT.breakAt) {
        joint.broken = true;
        joint.health = 0;
        events.push({ type: 'strain', jointId: joint.id, x: joint.a.position.x, y: joint.a.position.y });
      }
    }

    for (const body of parts) {
      const fuse = body.plugin?.fuse;
      if (!fuse || fuse <= 0) continue;
      body.plugin.fuse = fuse - dt;
      if (body.plugin.fuse <= 0) {
        body.plugin.fuse = 0;
        events.push({ type: 'detonate', bomb: body, x: body.position.x, y: body.position.y });
      }
    }

    Engine.update(engine, dt * 1000);
    return events.splice(0, events.length);
  }

  let windValue = 0;

  return {
    engine, parts, joints, ropes, springs, axles, terrain, events,
    makePart, makeBlock, removePart, removeConstraint,
    weld, rope, spring, axle, explode, step, localAnchor, localToWorld,
    light(body, fuse = 2.4) {
      if (body?.plugin) body.plugin.fuse = Math.max(body.plugin.fuse ?? 0, fuse);
    },
    get wind() { return windValue; },
    setWind(next) { windValue = Math.max(-1, Math.min(1, next)); },
  };
}
