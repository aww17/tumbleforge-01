// The editor: the state between the world and the input. It stages each scene, holds the chosen
// tool, angle, grid, pause, slow motion, wind and the goals, turns input actions into world
// changes, applies events to goals and effects, and advances the simulation when asked.
import { SIM, WORLD } from './config.js';
import { partType } from './parts.js';
import { createWorld } from './world.js';
import { buildFort, buildScout, buildTowerStart, buildSkyTower } from './levels.js';
import { createGoals } from './goals.js';
import { placePart, weldParts, tieRope, tieSpring, mountAxle, lightBomb, erasePart, hitAnchor } from './tools.js';
import { toolbarToolAt } from './hud.js';

const TOOL_FOR_KEY = {
  Digit1: 'beam', Digit2: 'plank', Digit3: 'weight', Digit4: 'wheel', Digit5: 'tire',
  Digit6: 'crate', Digit7: 'ball', Digit8: 'bounder', Digit9: 'bomb',
  KeyX: 'weld', KeyR: 'rope', KeyS: 'spring', KeyG: 'eraser',
};

function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function createEditor(effects, sound) {
  let world = createWorld();
  const goalsApi = createGoals();
  const editor = {
    world,
    goals: goalsApi.goals,
    effects,
    sound,
    tool: 'beam',
    angle: 0,
    grid: true,
    paused: false,
    slow: false,
    wind: 0,
    windTarget: 0,
    windPhase: 0,
    armed: null,
    launched: false,
    time: 0,
  };
  let random = createRandom(1);

  function stage(scene) {
    world = createWorld();
    editor.world = world;
    goalsApi.reset();
    editor.armed = null;
    editor.launched = scene !== 'build';
    editor.time = 0;
    editor.paused = false;
    editor.slow = false;
    editor.wind = 0;
    editor.windTarget = 0;
    editor.windPhase = 0;
    editor.tool = 'beam';
    editor.angle = 0;

    if (scene === 'fort') {
      goalsApi.setFort(buildFort(world));
      buildTowerStart(world, 790, WORLD.groundY);
      return;
    }
    if (scene === 'sky') {
      goalsApi.setFort(buildFort(world));
      buildSkyTower(world, 470, WORLD.groundY, 6);
      return;
    }
    if (scene === 'vehicle') {
      editor.vehicle = buildScout(world, 700, WORLD.groundY);
      return;
    }
    editor.launched = scene !== 'build';
  }

  function resetWorld() {
    stage('fort');
    editor.launched = true;
  }

  function pick(tool) {
    editor.tool = tool;
    editor.armed = null;
  }

  function placeShape(x, y, shift) {
    if (!editor.launched) return;
    const snapped = editor.grid && !shift;
    const result = placePart(world, editor.tool, { x, y }, editor.angle, snapped);
    if (!result) return;
    if (sound) sound('place', 0.5);
    if (effects) effects.dust(result.body.position.x, result.body.position.y, 0.4, 4);
  }

  function handlePress(x, y, shift) {
    const tool = editor.tool;
    if (!editor.launched) return;
    if (tool === 'eraser') {
      const hit = hitAnchor(world, x, y);
      if (hit && erasePart(world, hit.body)) {
        if (sound) sound('cut', 0.5);
        editor.armed = null;
      }
      return;
    }
    if (tool !== 'weld' && tool !== 'rope' && tool !== 'spring') {
      const struck = hitAnchor(world, x, y);
      if (struck && struck.body.plugin?.kind === 'bomb') {
        lightBomb(world, struck.body);
        if (sound) sound('weld', 0.8);
        return;
      }
      placeShape(x, y, shift);
      return;
    }
    const hit = hitAnchor(world, x, y);
    if (!hit) return;
    if (editor.armed === null) {
      editor.armed = { body: hit.body, tool };
      return;
    }
    if (editor.armed.body === hit.body) {
      editor.armed = null;
      return;
    }
    const first = editor.armed.body;
    const second = hit.body;
    let joined = null;
    if (tool === 'weld') joined = weldParts(world, first, second);
    else if (tool === 'rope') joined = tieRope(world, first, second);
    else joined = tieSpring(world, first, second);
    editor.armed = null;
    if (joined && sound) sound('weld', 0.6);
  }

  function handleErase(x, y) {
    const hit = hitAnchor(world, x, y);
    if (hit && erasePart(world, hit.body)) {
      if (sound) sound('cut', 0.5);
      editor.armed = null;
    }
  }

  function handleKey(code) {
    if (code === 'KeyO' || code === 'Backspace') { stage('fort'); return true; }
    if (code === 'KeyP') { editor.paused = !editor.paused; return true; }
    if (TOOL_FOR_KEY[code]) {
      pick(TOOL_FOR_KEY[code]);
      return true;
    }
    if (code === 'KeyQ') editor.angle = (editor.angle + Math.PI / 4) % (Math.PI * 2);
    else if (code === 'KeyE') editor.angle = (editor.angle + Math.PI * 1.5) % (Math.PI * 2);
    else if (code === 'KeyF') editor.grid = !editor.grid;
    else if (code === 'Space') {
      editor.paused = !editor.paused;
      editor.launched = !editor.paused;
    } else if (code === 'KeyM') editor.slow = !editor.slow;
    else if (code === 'KeyL') editor.windTarget = editor.windTarget === 0 ? 1 : editor.windTarget > 0 ? -1 : 0;
    else return;
    return false;
  }

  function launch() {
    editor.launched = true;
    editor.paused = false;
  }

  function update(dt, input) {
    if (editor.paused) {
      return;
    }
    const rate = editor.slow ? SIM.slowMotion : 1;
    const steps = Math.max(1, Math.round((dt / SIM.step) * rate));
    const slice = (dt * rate) / steps;
    let events = [];
    for (let index = 0; index < steps; index += 1) {
      editor.wind += (editor.windTarget - editor.wind) * 0.03;
      editor.windPhase += slice;
      world.setWind(editor.wind);
      events = events.concat(world.step(slice));
    }
    applyEvents(events);
    goalsApi.update(editor.towerStack ? editor.towerStack() : world.parts.filter((body) => body.plugin?.kind === 'part'), editor.vehicle, dt);
    editor.time += dt * rate;
  }


  function applyEvents(events) {
    for (const event of events) {
      if (event.type === 'impact') {
        if (effects) effects.burst(event.x, event.y, event.strength);
        if (sound) sound('thud', event.strength);
      } else if (event.type === 'snap') {
        if (effects) effects.sparks(event.x, event.y, 10, '#c99a4a');
        if (effects) effects.debris(event.x, event.y, 5);
        if (effects) effects.addShake(2.2);
        if (sound) sound('snap', 0.5);
      } else if (event.type === 'detonate') {
        detonate(event.bomb, event.x, event.y);
      }
    }
  }

  function detonate(bomb, x, y) {
    world.explode(x, y);
    if (effects) effects.blast(x, y);
    if (effects) effects.addShake(7);
    if (sound) sound('boom', 1);
    const index = world.parts.indexOf(bomb);
    if (index !== -1) world.removePart(bomb);
  }

  return { editor, goalsApi, stage, resetWorld, pick, handlePress, handleErase, handleKey, launch, update, get world() { return world; }, get random() { return random; }, setRandom(next) { random = next; } };
}
