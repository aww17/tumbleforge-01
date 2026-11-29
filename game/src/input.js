// Keyboard and pointer handling. It records held keys and the pointer, and turns raw browser events
// into small one-shot actions (place, cut, switch tool, ...) that the main loop drains once a frame.
// Nothing here simulates; it only reports what the player did.

export const TOOL_KEYS = {
  Digit1: 'beam',
  Digit2: 'plank',
  Digit3: 'weight',
  Digit4: 'wheel',
  Digit5: 'tire',
  Digit6: 'crate',
  Digit7: 'ball',
  Digit8: 'bounder',
  Digit9: 'bomb',
  KeyR: 'rope',
  KeyS: 'spring',
  KeyG: 'eraser',
  KeyX: 'weld',
};

export function createInput(canvas, toWorld) {
  const keys = new Set();
  const actions = [];
  const pointer = { x: 0, y: 0, down: false, inside: false, shift: false, alt: false };

  window.addEventListener('keydown', (event) => {
    if (!event.repeat) actions.push({ type: 'key', code: event.code });
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    keys.clear();
    pointer.down = false;
  });

  function track(event) {
    const point = toWorld(event.clientX, event.clientY);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.shift = event.shiftKey;
    pointer.alt = event.altKey;
  }

  canvas.addEventListener('pointermove', (event) => {
    pointer.inside = true;
    track(event);
  });
  canvas.addEventListener('pointerleave', () => {
    pointer.inside = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    pointer.inside = true;
    track(event);
    if (event.button === 0) {
      pointer.down = true;
      canvas.setPointerCapture?.(event.pointerId);
      actions.push({ type: 'press', x: pointer.x, y: pointer.y, shift: event.shiftKey, alt: event.altKey });
    } else if (event.button === 2) {
      actions.push({ type: 'erase', x: pointer.x, y: pointer.y });
    }
  });
  canvas.addEventListener('pointerup', (event) => {
    if (event.button === 0) {
      pointer.down = false;
      canvas.releasePointerCapture?.(event.pointerId);
    }
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      actions.push({ type: 'wheel', delta: Math.sign(event.deltaY) });
    },
    { passive: false },
  );

  return {
    pointer,
    keys,
    held(code) {
      return keys.has(code);
    },
    drain() {
      return actions.splice(0, actions.length);
    },
  };
}
