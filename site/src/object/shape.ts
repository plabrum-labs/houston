import { DOME, DOME_FALL, HALF_DEPTH, INSET, ROUNDING, TRIANGLE } from "./model";
import source from "./surfaces/shape.glsl?raw";

const corners = TRIANGLE.map(([x, y]) => `vec2(${x.toFixed(5)},${y.toFixed(5)})`);

/** GLSL for `shape`, the distance from a point to the solid that body.ts builds. */
export const shape = `
const vec2 CORNER_A=${corners[0]}, CORNER_B=${corners[1]}, CORNER_C=${corners[2]};
const float INSET=${INSET}, HALF_DEPTH=${HALF_DEPTH}, ROUNDING=${ROUNDING}, DOME=${DOME}, DOME_FALL=${DOME_FALL};
${source}`;
