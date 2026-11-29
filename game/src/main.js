// Boot and the one loop. It reads the URL, builds the editor over the renderer, effects and sound,
// stages the chosen scene (the open forge with its fort, or a deterministic screenshot shot), and
// each animation frame feeds the input, advances the editor and paints the scene, HUD and toasts.
// Sound is unlocked by the first gesture, as browsers ask.
import { SIM, WORLD } from './config.js';
import { createRenderer } from './scene.js';
import { createEffects } from './effects.js';
import { createEditor } from './editor.js';
import { createInput } from './input.js';
import { drawToolbar, drawGoalCard, drawFooter, drawToast, drawBanner, drawCaption } from './hud.js';
import { unlockAudio, playSound, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const CAPTIONS = {
  '1': 'An open forge: welded towers, a scout car and the fort between them.',
  '2': 'The wrecking ball strikes: welds burn amber, then orange, then snap.',
  '3': 'A scout car mid-flight over the canyon, tires and all.',
  '4': 'A ten-beam lattice clears the sky line: 750 px of forge-braced tower.',
};

function paint(editor, effects, overlay) {
  renderer.drawWorld(editor.world, effects, function (context) {
    drawToolbar(context, editor);
    drawGoalCard(context, editor.goals);
    drawFooter(context, editor);
    if (editor.title) drawBanner(context, editor.title, editor.subtitle);
    if (editor.flash) drawToast(context, editor.flash);
    if (overlay) overlay(context);
    if (shot && CAPTIONS[shot]) drawCaption(context, CAPTIONS[shot]);
  });
}

window.addEventListener('resize', renderer.resize);
renderer.resize();

if (shot) {
  const staged = stageShot(shot, params);
  let frames = 0;
  function shotFrame() {
    // Feed the effects the same simulated step the physics took, so dust and debris move.
    staged.advance(staged.api, SIM.step);
    staged.effects.update(SIM.step, { width: WORLD.width, height: WORLD.height });
    paint(staged.editor, staged.effects, null);
    frames += 1;
    if (frames < 18) requestAnimationFrame(shotFrame);
    else window.__shotReady = true;
  }
  paint(staged.editor, staged.effects, null);
  requestAnimationFrame(shotFrame);
} else {
  startGame();
}

function startGame() {
  const effects = createEffects(Math.random);
  const sound = function (name, strength) {
    unlockAudio();
    playSound(name, strength);
  };
  const api = createEditor(effects, sound);
  const editor = api.editor;
  const input = createInput(canvas, renderer.toWorld);
  window.__tumbleforge = api;

  api.stage('fort');
  editor.title = 'TUMBLEFORGE';
  editor.subtitle = 'Drag parts onto the plateau. Space sets the forge loose.';

  let last = performance.now();
  let accumulator = 0;
  let toastClock = 0;

  function handle(actions) {
    for (const action of actions) {
      if (action.type === 'key') {
        unlockAudio();
        api.handleKey(action.code);
        if (action.code === 'KeyN') editor.muted = toggleMute();
        if (action.code === 'KeyR') {
          api.resetWorld();
          toastClock = 0;
        }
      } else if (action.type === 'press') {
        api.handlePress(action.x, action.y, action.shift);
      } else if (action.type === 'erase') {
        api.handleErase(action.x, action.y);
      } else if (action.type === 'wheel') {
        editor.angle = (editor.angle + action.delta * Math.PI / 12) % (Math.PI * 2);
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    handle(input.drain());
    accumulator += dt;
    while (accumulator >= SIM.step) {
      api.update(SIM.step, input);
      accumulator -= SIM.step;
    }
    effects.update(dt, { width: WORLD.width, height: WORLD.height });
    toastClock += dt;
    if (editor.title && toastClock > 3.4) editor.title = null;
    paint(editor, effects, null);
  }

  status.textContent = 'Tumbleforge: a welding physics sandbox. A calm forge stands ready.';
  requestAnimationFrame(frame);
}
