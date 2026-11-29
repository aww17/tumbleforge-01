// An ES-module view of the vendored matter.js 0.20.0 UMD build. The UMD file is loaded first as a
// classic <script> (it assigns window.Matter), so this shim needs no network and no build step; it
// exposes the subset the game uses as named exports.
const Matter = window.Matter;
if (!Matter) throw new Error('Tumbleforge: matter-js failed to load');
export const Bodies = Matter.Bodies;
export const Body = Matter.Body;
export const Bounds = Matter.Bounds;
export const Composite = Matter.Composite;
export const Constraint = Matter.Constraint;
export const Engine = Matter.Engine;
export const Events = Matter.Events;
export const Query = Matter.Query;
export const Vector = Matter.Vector;
export const Vertices = Matter.Vertices;
export default Matter;
