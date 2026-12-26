import { atom } from "nanostores";

export type Point = readonly [x: number, y: number];

/** One pose of the object. Distances are in stage heights. */
export interface Scene {
  /** 0 is the logo's blue, 1 Kiln, 2 Sema, 3 Gloss, 4 Ouro and 5 blue again. Fractions blend neighbours. */
  material: number;
  /** Numbered like `material`, with white at both ends. */
  backdrop: number;
  /** Below this height the backdrop is plain white. */
  white: number;
  /** 0 is the flat triangle in the logo, 1 the full solid. */
  form: number;
  zoom: number;
  /** Turn around the upright axis, in radians. At 0 the tip points straight left, as in the logo. */
  spin: number;
  /** 0 while the page's own logo stands in for the object, 1 while the object is drawn. */
  shown: number;
  /** From the middle of the stage. */
  center: Point;
}

export interface Frame {
  scene: Scene;
  mouse: Point;
}

/** What the canvas should be showing. The scroll scripts write it and ObjectScene draws it. */
export const $frame = atom<Frame>({
  scene: { material: 0, backdrop: 0, white: -9, form: 0, zoom: 1, spin: 0, shown: 0, center: [0, 0] },
  mouse: [0, 0],
});
