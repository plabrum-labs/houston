import type { Frame } from "../scripts/frame";

/** How far the camera is from the middle of the scene. */
export const DISTANCE = 5.2;
/** The camera's focal length, in picture heights. */
export const FOCAL_LENGTH = 1.55;

/** The solid turns about its middle, which is this far to the left of the point the flat triangle is placed by. */
export const PIVOT = 0.28;

/** Turns that show the object mostly from the side, with the tip a little towards the reader. They mirror each other. */
export const FACING_LEFT = 0.45;
export const FACING_RIGHT = Math.PI - FACING_LEFT;

/** How far the object is turned about the level axis and then the upright one, in radians. */
export const angles = ({ scene: { form, spin }, mouse }: Frame): [x: number, y: number] => [
  (0.2 - mouse[1] * 0.18) * form,
  mouse[0] * 0.28 * form + spin,
];
