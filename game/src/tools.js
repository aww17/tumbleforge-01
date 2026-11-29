// The build actions between the UI and the world: it turns a pointer point into the nearest
// part and anchor, knows which two parts a join would connect opposite edges of (a beam
// bridging two blocks), and performs each tool - place a part, weld, tie a rope, hang a
// spring, mount an axle, light a bomb, erase. It owns no physics and draws nothing.
import { Body, Bounds, Composite, Query } from './matter.js';
import { WORLD } from './config.js';
import { partType } from './parts.js';

const ANCHOR_MARGIN = 42;

export function snapPoint(x, y) {
  const g = WORLD.grid;
  return { x: Math.round(x / g) * g, y: Math.round(y / g) * g };
}

export function worldParts(world) {
  return world.parts.filter((body) => !body.plugin?.static);
}

export function partBounds(body) {
  return Bounds.create(body.vertices);
}

/** Distance from a world point to the nearest edge of a body, and the point on that edge. */
export function nearestEdge(body, x, y) {
  const bounds = partBounds(body);
  if (x < bounds.min.x || x > bounds.max.x || y < bounds.min.y || y > bounds.max.y) {
    return { distance: Math.hypot(x - body.position.x, y - body.position.y), x: body.position.x, y: body.position.y, outside: true };
  }
  const left = Math.abs(x - bounds.min.x);
  const right = Math.abs(bounds.max.x - x);
  const top = Math.abs(y - bounds.min.y);
  const bottom = Math.abs(bounds.max.y - y);
  const edges = [
    { distance: left, x: bounds.min.x, y },
    { distance: right, x: bounds.max.x, y },
    { distance: top, x, y: bounds.min.y },
    { distance: bottom, x, y: bounds.max.y },
  ];
  edges.sort((a, b) => a.distance - b.distance);
  return edges[0];
}

/** The two parts under a pointer, or the one under it; for welding to a point in space use `near` at length 0. */
export function partsAt(world, x, y, radius = 3) {
  const hits = Query.point(worldParts(world), { x, y });
  if (hits.length > 0) return hits;
  const probe = { min: { x: x - radius, y: y - radius }, max: { x: x + radius, y: y + radius } };
  return Query.region(worldParts(world), probe);
}

/** Where the pointer sits on a body's outline: on a hit, nearest edge; otherwise null. */
export function hitAnchor(world, x, y) {
  const hits = partsAt(world, x, y, 2);
  if (hits.length === 0) return null;
  let best = null;
  for (const body of hits) {
    const edge = nearestEdge(body, x, y);
    if (best === null || edge.distance < best.distance) best = { body, edge };
  }
  if (!best || best.edge.distance > ANCHOR_MARGIN) return null;
  const local = world.localAnchor(best.body, { x: best.edge.x, y: best.edge.y });
  return { body: best.body, local, world: { x: best.edge.x, y: best.edge.y }, distance: best.edge.distance };
}

/** Whether a pointer point is free of any part: clear ground to place something. */
export function isClear(world, x, y) {
  // The ground and walls are solid; other parts are not, so a build can stack and weld freely.
  for (const body of world.terrain) {
    if (!body.vertices) continue;
    const bounds = Bounds.create(body.vertices);
    if (x > bounds.min.x && x < bounds.max.x && y > bounds.min.y && y < bounds.max.y) return false;
  }
  return true;
}


/** How far to push a beam so that one of its ends meets the point (x, y). */
function endAt(body, x, y, width) {
  const half = width / 2 - Math.min(30, width / 3);
  return {
    x: x - Math.cos(body.angle) * (x > body.position.x ? -half : half),
    y: y - Math.sin(body.angle) * (x > body.position.x ? -half : half),
  };
}

/** Place a part; a beam or plank near another part is set end to its edge and welded at once. */
export function placePart(world, typeId, point, angle, snapped) {
  const position = snapped ? snapPoint(point.x, point.y) : point;
  if (!isClear(world, position.x, position.y, 10)) return null;
  const body = world.makePart(typeId, position.x, position.y, angle);
  const type = partType(typeId);
  let joined = false;
  if (type.id === 'beam' || type.id === 'plank') {
    const hits = partsAt(world, position.x, position.y, type.width * 0.7);
    const other = hits.find((hit) => hit !== body);
    if (other) {
      const edge = nearestEdge(other, position.x, position.y);
      const place = endAt(body, edge.x, edge.y, type.width);
      Body.setPosition(body, place);
      const local = world.localAnchor(body, edge);
      const joint = world.weld(other, body, world.localAnchor(other, edge), local);
      if (joint) joined = true;
    }
  }
  return { body, joined };
}

/** Weld two parts at their nearest edges (or their centres, when they overlap). */
export function weldParts(world, first, second) {
  if (!first || !second || first === second) return null;
  const a = nearestEdge(first, second.position.x, second.position.y);
  const b = nearestEdge(second, first.position.x, first.position.y);
  const localA = world.localAnchor(first, a);
  const localB = world.localAnchor(second, b);
  return world.weld(first, second, localA, localB);
}

export function tieRope(world, first, second) {
  return world.rope(first, second);
}

export function tieSpring(world, first, second) {
  return world.spring(first, second);
}

export function mountAxle(world, frame, wheel, point) {
  // `point` is already in the frame's own frame of reference: where the wheel's centre sits on it.
  return world.axle(frame, wheel, point);
}

export function lightBomb(world, body, fuse = 2.4) {
  world.light(body, fuse);
}

/** Erase a part. In a welded structure the eraser breaks the welds, dropping the parts loose. */
export function erasePart(world, body) {
  if (!body || body.isStatic || body.plugin?.static) return false;
  const compound = body.plugin?.compound;
  const welded = compound && (body.parts?.length ?? 0) > 1;
  if (welded) {
    const children = body.parts.filter((part) => part !== body);
    for (const part of children) {
      part.plugin.compound = null;
      part.plugin.ownCompound = part;
    }
    Composite.remove(world.engine.world, body);
    const index = world.parts.indexOf(body);
    if (index !== -1) world.parts.splice(index, 1, ...children);
    for (const joint of world.joints) {
      if (joint.a === body || joint.b === body) joint.broken = true;
    }
    return true;
  }
  for (const joint of world.joints.filter((entry) => entry.a === body || entry.b === body)) {
    for (const constraint of joint.constraints) world.removeConstraint(constraint);
  }
  for (const rope of world.ropes.filter((entry) => entry.a === body || entry.b === body)) {
    for (const piece of rope.segments) world.removePart(piece);
    for (const link of rope.links) world.removeConstraint(link);
  }
  world.removePart(body);
  return true;
}
