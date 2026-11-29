// Scenes Tumbleforge stages: the stone fort you wreck, the tower tracks and the vehicle tracks.
// Everything is placed through the same world API the player's tools use, so any scene is yours to
// take apart and rebuild.
import { WORLD } from './config.js';

/** The fort: two stout gate towers joined by a bridge with a boulder waiting on it. Returns its stones. */
export function buildFort(world) {
  const stones = [];
  const add = (x, y, w, h, options = {}) => {
    const body = world.makeBlock(x, y, w, h, { source: 'fort', ...options });
    body.plugin.homeX = x;
    body.plugin.homeY = y;
    stones.push(body);
    return body;
  };
  const baseY = WORLD.groundY - 22;

  add(505, baseY, 300, 44, { chamfer: 4 });

  for (const side of [-1, 1]) {
    const x = 505 + side * 108;
    add(x, baseY - 98, 72, 148, { chamfer: 3 });
    add(x, baseY - 262, 72, 140, { chamfer: 3 });
    add(x, baseY - 350, 84, 32, { chamfer: 3 });
    add(x + side * 70, baseY - 165, 26, 30, { chamfer: 12 });
  }
  add(505, baseY - 190, 240, 22, { chamfer: 2 });
  add(505, baseY - 324, 52, 52, { chamfer: 9 });
  add(505, baseY - 474, 52, 136, { chamfer: 30 });
  add(640, baseY - 130, 20, 190, { chamfer: 0 });
  return stones;
}

/** A ready-made vehicle over the left plateau's edge: a plank chassis, four bolts, two wheels, a cargo crate. */
export function buildScout(world, x, baseY) {
  // A little wheeled cart: a plank chassis with two tires bolted under it and a crate riding on top.
  const chassis = world.makePart('plank', x, baseY - 52);
  for (const side of [-1, 1]) {
    const wheel = world.makePart('tire', x + side * 44, baseY - 30);
    world.axle(chassis, wheel, { x: side * 44, y: 22 });
  }
  const crate = world.makePart('crate', x, baseY - 84);
  if (crate) world.weld(chassis, crate, { x: 0, y: -11 }, { x: 0, y: 23 });
  return chassis;
}

/** The ramshackle tower the sky goal starts from: a wide footing and a few leaning beams. */
export function buildTowerStart(schedulerFlagWorld, x, baseY) {
  const world = schedulerFlagWorld;
  const foot = world.makeBlock(x, baseY - 10, 120, 22, { source: 'tower' });
  const uprights = [
    world.makePart('beam', x - 34, baseY - 82, -Math.PI / 2),
    world.makePart('beam', x + 34, baseY - 82, -Math.PI / 2),
  ];
  for (const upright of uprights) world.weld(foot, upright, world.localAnchor(foot, { x: upright.position.x - x, y: -10 }), { x: 0, y: -64 });
  const brace = world.makePart('plank', x, baseY - 162);
  for (const upright of uprights) world.weld(upright, brace, world.localAnchor(upright, upright.position), world.localAnchor(brace, upright.position));
  world.makePart('crate', x + 70, baseY - 22);
  world.makePart('wheel', x - 96, baseY - 30);
  return { foot, uprights, brace };
}

/** A wrecking ball: a heavy stone globe on a rope, hung off a little gantry of beams. */
export function buildWrecker(world, x, baseY) {
  const leg = world.makePart('beam', x - 8, baseY - 150, -Math.PI / 2 + 0.12);
  const foot = world.makePart('weight', x - 22, baseY - 12);
  const ball = world.makePart('weight', x + 6, baseY - 330);
  world.weld(foot, leg, { x: 0, y: 0 }, { x: 0, y: 0 });
  const ropeRecord = world.rope(leg, ball);
  return { leg, ball, rope: ropeRecord };
}

/**
 * A slim tower: beams stacked end to end, welded, and welded down to an anchored footing so it
 * stands. Twelve beams clear the sky line; the renderer draws every weld's stress.
 */
export function buildSkyTower(world, x, baseY, levels) {
  const beamHeight = 140;
  const step = beamHeight - 10;
  const footing = world.makeBlock(x, baseY - 6, 116, 14, { anchored: true, source: 'tower' });
  let below = footing;
  const beams = [];
  for (let level = 0; level < levels; level += 1) {
    const beam = world.makePart('beam', x, baseY - 22 - level * step, -Math.PI / 2);
    if (below === footing) world.weld(footing, beam, { x: 0, y: -7 }, { x: 0, y: -70 });
    else world.weld(below, beam, { x: 0, y: 70 }, { x: 0, y: -70 });
    beams.push(beam);
    below = beam;
  }
  const crown = world.makePart('weight', x, baseY - 22 - (levels - 1) * step - 38);
  world.weld(beams[beams.length - 1], crown, { x: 0, y: -38 }, { x: 0, y: 22 });
  return { beams, footing, crown };
}

/**
 * A rigid little rocket-cart, all welded: two planks for the frame, a crate for the body, two tires
 * at the back wheels. Because every piece is welded it stays one body in flight.
 */
export function buildRacer(world, x, baseYGiven) {
  const baseY = baseYGiven ?? WORLD.groundY;
  const body = world.makePart('crate', x, baseY - 44);
  const frameLeft = world.makePart('plank', x - 50, baseY - 22, 0);
  const frameRight = world.makePart('plank', x + 50, baseY - 22, 0);
  const rearWheel = world.makePart('wheel', x - 66, baseY - 8);
  const frontWheel = world.makePart('wheel', x + 66, baseY - 8);
  if (body) {
    world.weld(body, frameLeft, { x: -22, y: 0 }, { x: 0, y: -6 });
    world.weld(body, frameRight, { x: 22, y: 0 }, { x: 0, y: -6 });
    world.weld(body, rearWheel, { x: -22, y: -20 }, { x: 0, y: 16 });
    world.weld(body, frontWheel, { x: 22, y: -20 }, { x: 0, y: 16 });
  }
  return body;
}
