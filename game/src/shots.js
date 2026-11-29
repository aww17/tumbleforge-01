// Deterministic scenes for the screenshots, behind ?shot=1..4. Each stages its world through the
// editor's own scene builders and its tools, advances a fixed number of steps, then leaves the
// editor for main.js to paint twice before window.__shotReady. Same query, same frame every time.
import { SIM, WORLD } from './config.js';
import { createEffects } from './effects.js';
import { createEditor } from './editor.js';
import { placePart, weldParts, tieRope, mountAxle } from './tools.js';
import { buildRacer } from './levels.js';
import { Body } from './matter.js';

function seededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function random() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function advance(api, seconds) {
  const slices = Math.round(seconds / SIM.step);
  for (let index = 0; index < slices; index += 1) {
    api.update(SIM.step, null);
  }
}

/**
 * Build the world for a shot and return the editor API for main.js to paint. The four scenes:
 * 1 an open forge full of welded structures and machines, 2 a tower giving way to the wrecking ball,
 * 3 a scout car mid-flight over the gap, 4 a tower that reaches the sky line with its score.
 */
export function stageShot(shot, params) {
  const random = seededRandom(Number.parseInt(params.get('seed') ?? '11', 10) || 11);
  const effects = createEffects(random);
  const api = createEditor(effects, null);
  const editor = api.editor;
  window.__tumbleforge = api;
  editor.launched = true;
  editor.title = null;
  editor.subtitle = null;
  editor.flash = null;
  const scene = shot === '4' ? 'sky' : 'fort';
  api.stage(scene);

  const base = WORLD.groundY - 12;

  function put(type, x, y, angle = 0) {
    const result = placePart(api.world, type, { x, y }, angle, false);
    return result ? result.body : null;
  }

  function towers(x, base, levels) {
    let last = null;
    for (let level = 0; level < levels; level += 1) {
      const body = put('beam', x, base - level * 66, -Math.PI / 2);
      if (body && last) weldParts(api.world, last, body);
      last = body;
    }
    return last;
  }

  editor.caption = 'Shot 1  -  the forge: towers, a car and a waiting fort';
  if (shot === '1') {
    towers(330, base, 6);
    const a = put('wheel', 720, base - 30);
    const b = put('wheel', 820, base - 30);
    const ax = put('plank', 770, base - 64, 0);
    if (a && b && ax) {
      mountAxle(api.world, ax, a, { x: -30, y: 32 });
      mountAxle(api.world, ax, b, { x: 30, y: 32 });
      weldParts(api.world, ax, put('crate', 770, base - 110, 0));
    }
    const gantry = put('beam', 1420, 240, 0);
    const ball = put('weight', 1420, 400, 0);
    if (gantry && ball) tieRope(api.world, gantry, ball);
    put('bomb', 610, base - 6);
    put('crate', 1300, base - 24);
    put('crate', 1300, base - 88);
    put('bounder', 1120, base - 20);
    advance(api, 1.2);
    return { api, editor, effects, random, advance };
  }

  if (shot === '2') {
    towers(330, base - 6, 7);
    const gantry = put('beam', 470, 150, 0);
    const ball = put('weight', 470, 330, 0);
    const extra = put('weight', 470, 330, 0);
    if (ball && extra) weldParts(api.world, ball, extra);
    if (gantry && ball) {
      tieRope(api.world, gantry, ball);
      Body.setVelocity(ball, { x: -8.8, y: 1.4 });
    }
    advance(api, 2.1);
    editor.flash = 'The tower is giving way - watch the welds glow amber, then orange, then snap.';
    editor.caption = 'Shot 2  -  the wrecking ball strikes the tower';
    return { api, editor, effects, random, advance };
  }

  if (shot === '3') {
    // A rigid welded cart in flight over the canyon, seen from the side: nose down, wheels turning.
    editor.title = 'CROSS THE GAP';
    editor.subtitle = 'Any vehicle that lands on the far plateau wins. Space launches it.';
    const car = buildRacer(api.world, 1100, WORLD.groundY - 240);
    if (car) {
      Body.setVelocity(car, { x: 2.2, y: 0.6 });
      Body.setAngle(car, -0.22);
      Body.setAngularVelocity(car, 0.03);
    }
    put('crate', 960, WORLD.groundY - 120);
    put('wheel', 1250, WORLD.groundY - 90);
    advance(api, 0.22);
    editor.flash = 'Air. The cart is over the gap, wheels and all.';
    return { api, editor, effects, random, advance };
  }

  advance(api, 4.2);
  editor.title = 'SKY REACHED';
  editor.subtitle = 'A lattice of fifteen beams stands clear above the line.';
  return { api, editor, effects, random, advance };
}

