/** The triangle in the logo, in the logo's own units: across, then down. Counterclockwise from the tip. */
export const LOGO_TRIANGLE = [
  [611, 61],
  [652, 57],
  [646, 42],
] as const;
/** The point in the logo that becomes the middle of the 3D scene. */
export const LOGO_ORIGIN = [636.27, 53.02] as const;
/** How many logo units make one unit of the 3D scene. */
export const LOGO_SCALE = 17.1;

/** The triangle in the 3D scene: across, then up. */
export const TRIANGLE = LOGO_TRIANGLE.map(
  ([x, y]) => [(x - LOGO_ORIGIN[0]) / LOGO_SCALE, (LOGO_ORIGIN[1] - y) / LOGO_SCALE] as const,
);
/** The flat faces stop this far inside the triangle, and the rounding carries on past it. */
export const INSET = 0.07;
export const HALF_DEPTH = 0.3;
export const ROUNDING = 0.16;
/** How far the middle of the front and back faces bulges out, and how fast that falls away towards the corners. */
export const DOME = 0.03;
export const DOME_FALL = 0.05;
