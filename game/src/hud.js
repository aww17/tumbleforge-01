// The build toolbar, the goal card and the small status overlays: a row of part slots with flat
// icons, the three join tools, and the card that shows tower height, the gap and the score. It reads
// the editor's state only; the editor owns changing it.
import { PALETTE, WORLD } from './config.js';
import { TOOLBAR_ORDER, partType } from './parts.js';
import { roundRect } from './render.js';

const SLOT = 70;
const LEFT = 26;
const TOP = 24;
const LINK_W = 66;
const LINKS = ['weld', 'rope', 'spring'];
const LINK_LABELS = { weld: 'Weld', rope: 'Rope', spring: 'Spring' };

function label(context, text, x, y, size, color, align = 'left', weight = 700) {
  context.font = `${weight} ${size}px "Trebuchet MS", system-ui, sans-serif`;
  context.fillStyle = color;
  context.textAlign = align;
  context.fillText(text, x, y);
}

function iconShape(context, id, cx, cy, scale = 1) {
  const fill = id === 'bomb' ? PALETTE.red : id === 'weight' ? PALETTE.steel : PALETTE.beech;
  context.fillStyle = fill;
  if (id === 'wheel' || id === 'tire' || id === 'ball' || id === 'bounder' || id === 'bomb') {
    const radius = (id === 'wheel' ? 13 : id === 'tire' ? 12 : 11) * scale;
    context.beginPath();
    context.arc(cx, cy, radius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.pineDark;
    context.lineWidth = 1.8;
    context.stroke();
    return;
  }
  const w = (id === 'beam' ? 44 : id === 'plank' ? 38 : 22) * scale;
  const h = (id === 'beam' ? 9 : id === 'plank' ? 12 : 22) * scale;
  roundRect(context, cx - w / 2, cy - h / 2, w, h, 3);
  context.fill();
}

export function drawToolbar(context, editor) {
  const count = TOOLBAR_ORDER.length;
  const width = count * SLOT + 18 + 4 * LINK_W;
  const x = LEFT;
  const y = TOP;

  context.save();
  context.fillStyle = PALETTE.panel;
  roundRect(context, x, y, width, 82, 14);
  context.fill();
  context.strokeStyle = PALETTE.panelLine;
  context.lineWidth = 2;
  context.stroke();

  for (let index = 0; index < count; index += 1) {
    const id = TOOLBAR_ORDER[index];
    const type = partType(id);
    const sx = x + 9 + index * SLOT;
    const chosen = editor.tool === id;
    context.fillStyle = chosen ? 'rgba(242, 193, 78, 0.26)' : 'rgba(246, 239, 221, 0.06)';
    roundRect(context, sx, y + 9, SLOT - 12, SLOT - 12, 9);
    context.fill();
    if (chosen) {
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = 2.5;
      context.stroke();
    }
    iconShape(context, id, sx + (SLOT - 12) / 2, y + 36);
    label(context, type.label, sx + (SLOT - 12) / 2, y + 61, 12, chosen ? PALETTE.goldLight : PALETTE.text, 'center', 600);
    label(context, type.key, sx + 6, y + 25, 11, PALETTE.muted, 'left', 700);
  }

  const tools = [
    { id: 'weld', name: 'Weld', key: 'X', glyph: 'x' },
    { id: 'rope', name: 'Rope', key: 'R', glyph: 'r' },
    { id: 'spring', name: 'Spring', key: 'S', glyph: 's' },
    { id: 'eraser', name: 'Erase', key: 'G', glyph: 'g' },
  ];
  const linkX = x + count * SLOT + 6;
  for (let index = 0; index < tools.length; index += 1) {
    const tool = tools[index];
    const chosen = editor.tool === tool.id;
    const sx = linkX + index * LINK_W;
    context.fillStyle = chosen ? 'rgba(242, 193, 78, 0.26)' : 'rgba(246, 239, 221, 0.06)';
    roundRect(context, sx, y + 9, LINK_W - 10, SLOT - 12, 9);
    context.fill();
    if (chosen) {
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = 2.5;
      context.stroke();
    }
    label(context, tool.name, sx + (LINK_W - 10) / 2, y + 50, 12, chosen ? PALETTE.goldLight : PALETTE.text, 'center', 600);
    label(context, tool.key, sx + 6, y + 25, 11, PALETTE.muted, 'left', 700);
  }
  context.restore();
}

export function drawGoalCard(context, goals) {
  const width = 330;
  const x = WORLD.width - width - 24;
  const y = 22;
  context.save();
  context.fillStyle = 'rgba(30, 38, 46, 0.86)';
  roundRect(context, x, y, width, 156, 12);
  context.fill();
  context.strokeStyle = PALETTE.panelLine;
  context.lineWidth = 1.6;
  context.stroke();

  label(context, 'FORGEWORK', x + 18, y + 30, 13, PALETTE.brass, 'left', 700);
  const score = (goals.tower.score ?? 0) + (goals.vehicle.score ?? 0) + (goals.fort.score ?? 0);
  label(context, String(score), x + width - 18, y + 38, 30, PALETTE.goldLight, 'right', 700);
  label(context, 'SCORE', x + width - 18 - context.measureText(String(score)).width - 41, y + 30, 11, PALETTE.muted, 'left', 700);

  const rows = [
    [goals.tower, 'Tower', goals.tower.height + ' / 748 px'],
    [goals.vehicle, 'Gap', goals.vehicle.crossed ? 'crossed' : 'open'],
    [goals.fort, 'Fort', goals.fort.fallen + ' / ' + goals.fort.total + ' dropped'],
  ];
  rows.forEach(([goal, name, detail], index) => {
    const rowY = y + 68 + index * 30;
    context.fillStyle = goal.done ? PALETTE.gold : 'rgba(246, 239, 221, 0.14)';
    roundRect(context, x + 18, rowY - 13, 16, 16, 4);
    context.fill();
    if (!goal.done) {
      context.strokeStyle = PALETTE.muted;
      context.lineWidth = 1.4;
      context.strokeRect(x + 18, rowY - 13, 16, 16);
    }
    label(context, name, x + 44, rowY, 14, goal.done ? PALETTE.goldLight : PALETTE.text, 'left', 600);
    label(context, detail, x + width - 18, rowY, 12, PALETTE.muted, 'right', 600);
  });
  context.restore();
}

const HINTS = [
  'Drag parts on the canvas. Shift snaps to the grid; F turns the grid off.',
  'X, then click two parts: a weld. Green welds hold, orange weaken, red snap.',
  'R ties a rope: click one part, then another. S ties a spring.',
  '9 places a bomb; click a lit bomb and it counts down. G then click erases.',
  'Space sets the forge loose. P pauses, M is slow motion, L is the wind.',
  'O lays out a fresh fort. Q and E turn the part. Drag the mouse wheel to turn.',
];

export function drawFooter(context, editor) {
  const y = WORLD.height - 20;
  const text = HINTS[editor.hint % HINTS.length];
  label(context, 'TUMBLEFORGE', 26, y, 15, PALETTE.text, 'left', 700);
  label(context, text, 130, y, 13, PALETTE.muted, 'left', 600);
  label(context, editor.windLabel ?? 'calm', WORLD.width - 26, y, 13, PALETTE.text, 'right', 600);
}

export function drawToast(context, text) {
  if (!text) return;
  context.save();
  context.font = '600 16px "Trebuchet MS", system-ui, sans-serif';
  const width = context.measureText(text).width + 34;
  const x = (WORLD.width - width) / 2;
  const y = 124;
  context.fillStyle = 'rgba(30, 38, 46, 0.88)';
  roundRect(context, x, y, width, 34, 10);
  context.fill();
  context.strokeStyle = 'rgba(242, 193, 78, 0.55)';
  context.lineWidth = 1.5;
  context.stroke();
  label(context, text, WORLD.width / 2, y + 22, 16, PALETTE.text, 'center', 600);
  context.restore();
}

export function drawBanner(context, title, subtitle) {
  context.save();
  const width = 560;
  const height = 96;
  const x = (WORLD.width - width) / 2;
  const y = 150;
  context.fillStyle = 'rgba(30, 38, 46, 0.9)';
  roundRect(context, x, y, width, height, 14);
  context.fill();
  context.strokeStyle = PALETTE.brass;
  context.lineWidth = 2;
  context.stroke();
  label(context, title, WORLD.width / 2, y + 40, 28, PALETTE.goldLight, 'center', 700);
  label(context, subtitle, WORLD.width / 2, y + 70, 14, PALETTE.text, 'center', 600);
  context.restore();
}

export function drawCaption(context, text) {
  context.save();
  context.font = '600 15px "Trebuchet MS", system-ui, sans-serif';
  const width = context.measureText(text).width + 30;
  const x = WORLD.width - width - 26;
  const y = WORLD.height - 52;
  context.fillStyle = 'rgba(30, 38, 46, 0.82)';
  roundRect(context, x, y, width, 32, 9);
  context.fill();
  context.strokeStyle = 'rgba(242, 193, 78, 0.45)';
  context.lineWidth = 1.4;
  context.stroke();
  label(context, text, x + 15, y + 21, 15, PALETTE.text, 'left', 600);
  context.restore();
}

export const TOOLBAR_HIT = { left: LEFT, top: TOP, slot: SLOT, link: LINK_W, width: TOOLBAR_ORDER.length * SLOT + 18 + 4 * LINK_W, height: 82 };

/** Which toolbar slot a world point lands on, or null: the editor asks this before placing parts. */
export function toolbarToolAt(x, y) {
  const { left, top, slot, link, width, height } = TOOLBAR_HIT;
  if (y < top || y > top + height || x < left || x > left + width) return null;
  const count = TOOLBAR_ORDER.length;
  if (x < left + 9 + count * slot) {
    const index = Math.floor((x - left - 9) / slot);
    return index >= 0 && index < count ? TOOLBAR_ORDER[index] : null;
  }
  const rest = x - (left + 9 + count * slot);
  const tools = ['weld', 'rope', 'spring', 'eraser'];
  const index = Math.floor(rest / link);
  return index >= 0 && index < tools.length ? tools[index] : null;
}
