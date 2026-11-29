// Goals and scoring. Read-only over the world: the tower goal finds the tallest welded stack of
// parts that has settled on the ground and whether it reaches the sky line; the vehicle goal
// asks whether one chassis has settled on the far plateau; the fort goal how much of the preset
// stone fort has been moved from where it stood. Each score is paid once.
import { GOALS, PLAYGROUND, WORLD } from './config.js';

const SETTLED_SPEED = 0.9;
const FORT_SHIFT = 24;
const FORT_TILT = 0.45;

export function createGoals() {
  const goals = {
    tower: { done: false, score: 0, line: GOALS.towerScore, title: 'Tower to the sky', height: 0, progress: 0 },
    vehicle: { done: false, score: 0, line: GOALS.vehicleScore, title: 'Cross the gap', progress: 0 },
    fort: { done: false, score: 0, line: GOALS.fortScore, title: 'Fort demolition', fallen: 0, total: 0 },
  };
  const clocks = { tower: 0, vehicle: 0 };
  let fortBodies = [];
  const fortStart = new WeakMap();

  function setFort(bodies) {
    fortBodies = bodies;
    goals.fort.total = bodies.length;
    for (const body of bodies) {
      fortStart.set(body, { x: body.position.x, y: body.position.y, angle: body.angle });
    }
  }

  function reset() {
    for (const key of Object.keys(goals)) {
      goals[key].done = false;
      goals[key].score = 0;
    }
    goals.tower.height = 0;
    goals.tower.progress = 0;
    goals.vehicle.progress = 0;
    goals.fort.fallen = 0;
    clocks.tower = 0;
    clocks.vehicle = 0;
    for (const body of fortBodies) {
      const start = fortStart.get(body);
      if (!start) continue;
      fortStart.set(body, { x: body.position.x, y: body.position.y, angle: body.angle });
    }
  }

  function settle(goal, ready, dt) {
    clocks[goal] = ready ? clocks[goal] + dt : 0;
    return clocks[goal] > 0.75;
  }

  function paid(key, score) {
    goals[key].done = true;
    goals[key].score = score;
  }

  function update(tower, body, dt) {
    if (!goals.tower.done && tower.length >= 3) {
      let top = Infinity;
      let steady = true;
      for (const part of tower) {
        for (const leaf of part.parts ?? [part]) {
          for (const vertex of leaf.vertices) if (vertex.y < top) top = vertex.y;
        }
        if (part.speed > SETTLED_SPEED || part.angularSpeed > 0.05) steady = false;
      }
      goals.tower.height = Math.max(0, Math.round(WORLD.groundY - top));
      goals.tower.progress = Math.min(1, goals.tower.height / (WORLD.groundY - WORLD.skylineY));
      const reached = goals.tower.height >= WORLD.groundY - WORLD.skylineY + 10;
      if (settle('tower', reached && steady, dt)) paid('tower', GOALS.towerScore);
    }
    if (!goals.vehicle.done && body?.plugin?.kind === 'part') {
      const crossed = body.position.x > PLAYGROUND.wallRight + 42
        && body.position.y < WORLD.groundY - 40
        && body.speed < 1.4;
      if (settle('vehicle', crossed, dt)) paid('vehicle', GOALS.vehicleScore);
    }
    let fallen = 0;
    for (const stone of fortBodies) {
      const start = fortStart.get(stone);
      const shifted = Math.hypot(stone.position.x - start.x, stone.position.y - start.y) > FORT_SHIFT
        || Math.abs(stone.angle - start.angle) > FORT_TILT
        || stone.position.y > WORLD.groundY + 280;
      if (shifted) fallen += 1;
    }
    goals.fort.fallen = fallen;
    if (!goals.fort.done && goals.fort.total > 0 && fallen >= Math.ceil(goals.fort.total * 0.45)) paid('fort', GOALS.fortScore);
  }

  return { goals, update, reset, setFort };
}
