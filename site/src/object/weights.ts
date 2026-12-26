import { smoothstep } from "three/src/math/MathUtils.js";

export interface Weights {
  blue: number;
  kiln: number;
  sema: number;
  gloss: number;
  ouro: number;
}

/** How much of each look to show. Each product has a whole number, and neighbours blend in between. */
export function weigh(position: number): Weights {
  const near = (product: number): number => 1 - smoothstep(Math.abs(position - product), 0, 1);
  const [kiln, sema, gloss, ouro] = [1, 2, 3, 4].map(near);
  return { blue: Math.max(0, 1 - kiln - sema - gloss - ouro), kiln, sema, gloss, ouro };
}
