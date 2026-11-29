// What each tool is, in one table: its label and shortcut, the matter.js body it makes (with the
// material's density, friction and bounce from config.js), the local joint anchors a rope or spring
// can use, the size it takes on the build toolbar, and the id of the CanvasPattern the renderer fills
// it with. The simulation asks this table for a body; the toolbar asks it for a preview.
import { MATERIAL, PALETTE } from './config.js';

export const PART_TYPES = [
  { id: 'beam', label: 'Beam', key: '1', model: 'rectangle', width: 140, height: 16, material: 'beam', anchors: [-0.4, 0, 0.4], icon: { w: 46, h: 10 } },
  { id: 'plank', label: 'Plank', key: '2', model: 'rectangle', width: 120, height: 20, material: 'plank', anchors: [-0.35, 0, 0.35], icon: { w: 42, h: 12 } },
  { id: 'weight', label: 'Weight', key: '3', model: 'rectangle', width: 44, height: 44, material: 'weight', anchors: [], icon: { w: 24, h: 24 } },
  { id: 'wheel', label: 'Wheel', key: '4', model: 'circle', radius: 30, material: 'wheel', anchors: [], icon: { w: 28, h: 28 } },
  { id: 'tire', label: 'Tire', key: '5', model: 'circle', radius: 26, material: 'tire', anchors: [], icon: { w: 26, h: 26 } },
  { id: 'crate', label: 'Crate', key: '6', model: 'rectangle', width: 44, height: 44, material: 'crate', anchors: [], icon: { w: 24, h: 24 } },
  { id: 'ball', label: 'Ball', key: '7', model: 'circle', radius: 18, material: 'ball', anchors: [], icon: { w: 22, h: 22 } },
  { id: 'bounder', label: 'Bouncer', key: '8', model: 'circle', radius: 18, material: 'bounder', anchors: [], icon: { w: 22, h: 22 } },
  { id: 'bomb', label: 'Bomb', key: '9', model: 'circle', radius: 23, material: 'bomb', anchors: [], icon: { w: 24, h: 24 } },
];

// How much of the toolbar row a part takes: shapes, then the tools that join or cut
export const TOOLBAR_ORDER = ['beam', 'plank', 'weight', 'crate', 'wheel', 'tire', 'ball', 'bounder', 'bomb'];

export const LINK_TYPES = [
  { id: 'weld', label: 'Weld', key: 'W' },
  { id: 'rope', label: 'Rope', key: 'R' },
  { id: 'spring', label: 'Spring', key: 'S' },
];

const BY_ID = new Map(PART_TYPES.map((type) => [type.id, type]));

export function partType(id) {
  return BY_ID.get(id) ?? PART_TYPES[0];
}

export function optionsFor(type) {
  const material = MATERIAL[type.material];
  const base = {
    density: material.density,
    friction: material.friction,
    frictionStatic: material.frictionStatic,
    frictionAir: 0.008,
    restitution: material.restitution,
    slop: material.slop,
    sleepThreshold: 38,
    label: type.id,
  };
  if (type.model === 'circle') return { ...base, shape: 'circle', radius: type.radius };
  return { ...base, shape: 'rectangle', width: type.width, height: type.height };
}

/** A rope is drawn and simulated as a chain of short segments between its two anchors. */
export function ropeMesh(length) {
  const count = Math.max(6, Math.min(14, Math.round(length / 46)));
  return { count, segment: length / count };
}

/** A spring is a short bar with a stiff elastic gain: it pulls parts back together when stretched. */
export function springMesh(length) {
  return { count: 3, segment: length / 3 };
}

/** How long a part is edge to edge, along the axis a link leaves it from. */
export function partLength(type) {
  return type.model === 'circle' ? type.radius * 2 : Math.max(type.width, type.height);
}
