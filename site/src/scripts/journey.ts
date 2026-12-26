import { clamp, lerp, smoothstep } from "three/src/math/MathUtils.js";
import { FACING_LEFT, FACING_RIGHT } from "../object/pose";
import type { Point, Scene } from "./frame";

const TURN = Math.PI * 2;
// How far round the object has spun as each product arrives. It always grows, so the object never turns back between them.
const ARRIVE = [FACING_RIGHT, TURN + FACING_LEFT, TURN + FACING_RIGHT, 2 * TURN + FACING_LEFT];
// The nearest whole turn, where the object lies flat in the logo.
const LANDED = 2 * TURN;

/** Where the object sits on screen. */
export interface Seat {
  center: Point;
  zoom: number;
}

/** Everything about the page that the object's path depends on. */
export interface Layout {
  width: number;
  height: number;
  small: boolean;
  /** Reduced motion: the object changes in single steps. */
  calm: boolean;
  /** How far down the page each product comes to rest, and then the footer. */
  stops: number[];
  heroLogo: Seat;
  footerLogo: Seat;
  /** Top edge of the footer on screen, in pixels. */
  footerTop: number;
}

interface Journey {
  material: number;
  /** 0 is seated in the logo, 1 is full size beside the text. */
  grow: number;
  spin: number;
  /** The logo it is leaving or returning to. */
  home: Seat;
  /** How late the object drops to its height, compared with how it grows. */
  drop: number;
}

function travel(y: number, { stops, calm, heroLogo, footerLogo }: Layout): Journey {
  const snap = (k: number): number => (calm ? Number(k > 0.5) : k);
  const last = stops.length - 1;

  if (y < stops[0]) {
    const k = clamp(y / stops[0], 0, 1);
    return {
      material: snap(smoothstep(k, 0.52, 0.95)),
      grow: snap(smoothstep(k, 0, 0.92)),
      spin: ARRIVE[0] * snap(smoothstep(k, 0.12, 1)),
      home: heroLogo,
      drop: 4,
    };
  }
  if (y < stops[last - 1]) {
    const i = stops.findLastIndex((stop) => y >= stop);
    const k = (y - stops[i]) / (stops[i + 1] - stops[i]);
    return {
      material: 1 + i + snap(smoothstep(k, 0.14, 0.86)),
      grow: 1,
      spin: lerp(ARRIVE[i], ARRIVE[i + 1], snap(smoothstep(k, 0.12, 0.88))),
      home: heroLogo,
      drop: 4,
    };
  }
  const k = clamp((y - stops[last - 1]) / (stops[last] - stops[last - 1]), 0, 1);
  return {
    material: last + snap(smoothstep(k, 0.5, 0.82)),
    grow: calm ? Number(k < 0.62) : 1 - smoothstep(k, 0.42, 1),
    spin: lerp(ARRIVE[last - 1], LANDED, snap(smoothstep(k, 0.3, 0.94))),
    home: footerLogo,
    drop: 0.8,
  };
}

/** Works out the object's pose for a scroll position. Only calculates: home.ts reads and changes the page. */
export function pose(y: number, layout: Layout): Scene {
  const { width, height, small, stops, footerTop } = layout;
  const { material, grow, spin, home, drop } = travel(y, layout);
  const wide = width / height;
  const goal: Seat = small
    ? { center: [-0.01 * wide, 0.2], zoom: 1.04 * wide }
    : { center: [wide * 0.19 - 0.08, 0.05], zoom: Math.min(1, wide * 0.72) };
  // It swings out to the right before it drops.
  const swing = Math.sin(Math.PI * grow) * wide * (small ? 0.1 : 0.09);

  return {
    material,
    // The last product's backdrop stays while the object turns blue again.
    backdrop: Math.min(material, stops.length - 1),
    white: (height / 2 - footerTop) / height,
    form: smoothstep(grow, 0, 0.5),
    // Growth is steady to the eye when each step multiplies the size.
    zoom: home.zoom ** (1 - grow) * goal.zoom ** grow,
    spin,
    // At rest the logo's own triangle is shown, because its edges are crisper than the drawn one.
    shown: Number(grow >= 0.002),
    center: [
      lerp(home.center[0], goal.center[0], grow) + swing,
      lerp(home.center[1], goal.center[1], grow ** drop),
    ],
  };
}
