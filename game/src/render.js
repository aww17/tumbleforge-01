// Drawing helpers shared by the scene and the HUD: rounded rectangles, the pressure colouring of
// a weld by its health, and the camera transform the effects layer owns.
function roundRect(context, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + w, y, x + w, y + h, radius);
  context.arcTo(x + w, y + h, x, y + h, radius);
  context.arcTo(x, y + h, x, y, radius);
  context.arcTo(x, y, x + w, y, radius);
  context.closePath();
}

function pressureColor(health) {
  const strain = 1 - Math.max(0, Math.min(1, health));
  if (strain < 0.22) return '#7fbf6a';
  if (strain < 0.5) return '#e6c84f';
  if (strain < 0.76) return '#e58a3c';
  return '#d1503c';
}

export { roundRect, pressureColor };
