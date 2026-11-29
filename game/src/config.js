// Every tuning number, colour and physical constant in Tumbleforge lives here, so the
// simulation, the renderer, the input and the scoring all agree on one place. Shapes of
// individual parts live with the part definitions in parts.js; the fort layout in levels.js.

export const WORLD = {
  width: 1600, // logical canvas, scaled to the window
  height: 900,
  grid: 20, // snapping grid for the build canvas
  groundY: 858, // top of the ground in world units
  skylineY: 104, // the goal line for a tall tower
  wallLeft: 1010, // the gap's left edge, a canyon wall
  wallRight: 1210, // the gap's right edge
};

// The gap a vehicle must cross: a canyon cut in the ground, flanked by two plateaus.
export const PLAYGROUND = {
  wallLeft: 1010, // left canyon wall, the plateau edge
  wallRight: 1210, // right canyon wall
  wallDepth: 240, // how far the canyon walls drop below the ground
  supportLeft: 250,
  supportRight: 1160,
};

export const SIM = {
  step: 1 / 60, // fixed physics step
  gravity: 1, // matter's y gravity: 1 on a 1600 px canvas feels weighty
  slowMotion: 0.3, // physics speed while slow motion is on
  maxCatchUp: 5, // never simulate more than this many steps in a frame
};

// Matter.js body options by material family. Matter's density is mass per square pixel.
export const MATERIAL = {
  beam: { density: 0.0012, friction: 0.6, frictionStatic: 0.8, restitution: 0.02, slop: 0.02 },
  plank: { density: 0.0009, friction: 0.75, frictionStatic: 0.9, restitution: 0.05, slop: 0.02 },
  weight: { density: 0.0024, friction: 0.9, frictionStatic: 1, restitution: 0.01, slop: 0.01 },
  wheel: { density: 0.0018, friction: 1, frictionStatic: 1, restitution: 0.05, slop: 0.02 },
  tire: { density: 0.0016, friction: 1.2, frictionStatic: 1, restitution: 0.2, slop: 0.02 },
  crate: { density: 0.0008, friction: 0.4, frictionStatic: 0.6, restitution: 0.04, slop: 0.02 },
  ball: { density: 0.0009, friction: 0.05, frictionStatic: 0.1, restitution: 0.62, slop: 0.02 },
  bounder: { density: 0.0009, friction: 0.1, frictionStatic: 0.2, restitution: 0.86, slop: 0.02 },
  bomb: { density: 0.002, friction: 0.4, frictionStatic: 0.6, restitution: 0.1, slop: 0.02 },
};

export const JOINT = {
  weldImpulse: 27,
  weldStiffness: 0.9,
  breakAt: 0,
  shockRadius: 190,
};

export const ROPE = {
  stiffness: 0.004,
  damping: 0.5,
};

export const GOALS = {
  towerScore: 220,
  vehicleScore: 190,
  fortScore: 150,
};

export const PALETTE = {
  skyTop: '#3c7f9e',
  skyMid: '#8fc4c9',
  skyLow: '#f4e0c2',
  hillFar: '#7ba8a3',
  hillNear: '#5b8a80',
  ground: '#6a4f37',
  groundDark: '#523b29',
  grass: '#6e9b4b',
  grassLight: '#9dc46e',
  ink: '#20262c',
  paper: '#f6efdd',
  panel: '#1e262e',
  panelLine: 'rgba(246, 239, 221, 0.16)',
  text: '#f6efdd',
  muted: '#a9b3bb',
  brass: '#e3b04b',
  gold: '#f2c14e',
  goldLight: '#ffe08a',
  beech: '#c99a5b',
  pine: '#b07a46',
  pineDark: '#764b26',
  steel: '#8b98a4',
  steelLight: '#c9d3db',
  steelDark: '#5a6771',
  rope: '#c9a963',
  ropeDark: '#96773c',
  rubber: '#333a40',
  rubberLight: '#5a646c',
  red: '#cf4b38',
};
