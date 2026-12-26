import { dequal } from "dequal/lite";
import gsap from "gsap";
import { damp, lerp } from "three/src/math/MathUtils.js";
import { find, reducedMotion } from "./dom";
import { $frame, type Frame, type Point, type Scene } from "./frame";

export const stage = find(".stage");
export const isSmall = (): boolean => innerWidth <= 760;

/** Works out the scene for a scroll position. */
type Compose = (y: number) => Scene;

const FOLLOW_SPEED = 9;
const MAX_STEP = 0.05;

// Lands on the target once the rest of the way is too small to see, so an idle page stops drawing.
const settle = (value: number, target: number, near: number): number =>
  Math.abs(target - value) < near ? target : value;

export function runStage(compose: Compose): void {
  let y = scrollY;
  let mouse: Point = [0, 0];
  let aim: Point = [0, 0];

  addEventListener("pointermove", (event) => {
    aim = [(event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2];
  });

  gsap.ticker.add((_, deltaTime) => {
    if (stage.getBoundingClientRect().bottom <= 0) return;
    const dt = Math.min(MAX_STEP, deltaTime / 1000);
    if (reducedMotion.matches) {
      y = scrollY;
    } else {
      y = settle(damp(y, scrollY, FOLLOW_SPEED, dt), scrollY, 0.3);
      const k = damp(0, 0.5, FOLLOW_SPEED, dt);
      mouse = [
        settle(lerp(mouse[0], aim[0], k), aim[0], 0.0005),
        settle(lerp(mouse[1], aim[1], k), aim[1], 0.0005),
      ];
    }
    const scene = compose(y);
    stage.dataset.tone = String(Math.round(scene.backdrop));
    const frame: Frame = { scene, mouse };
    if (!dequal(frame, $frame.get())) $frame.set(frame);
  });
}
