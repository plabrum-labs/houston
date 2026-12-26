import gsap from "gsap";
import { clamp, smoothstep } from "three/src/math/MathUtils.js";
import { HALF_DEPTH, LOGO_ORIGIN, LOGO_SCALE, LOGO_TRIANGLE } from "../object/model";
import { DISTANCE, FOCAL_LENGTH } from "../object/pose";
import { find, findAll, reducedMotion } from "./dom";
import type { Scene } from "./frame";
import { glideBetween } from "./glide";
import { pose, type Layout, type Seat } from "./journey";
import { isSmall, runStage, stage } from "./stage";

const hero = find(".hero");
const letters = find(".wordmark", hero);
const intro = find(".intro", hero);
const header = find("header", stage);
const end = find(".end");
const products = findAll(".product").map((section) => ({ section, text: find("div", section) }));
const heroTriangles = findAll<SVGElement>(".tri", hero);
const endTriangles = findAll<SVGElement>(".tri", end);

const across = LOGO_TRIANGLE.map(([x]) => x);
const down = LOGO_TRIANGLE.map(([, y]) => y);
const LEFT = Math.min(...across);
const TOP = Math.min(...down);
const WIDTH = Math.max(...across) - LEFT;
// How large one logo unit is drawn at zoom 1, in stage heights. The flat triangle is the front face of the solid.
const UNIT_SIZE = FOCAL_LENGTH / (DISTANCE - HALF_DEPTH) / LOGO_SCALE;

/** Where to draw the object so that it covers the logo's triangle. `lift` is how far the logo has been moved, in pixels. */
function seat(triangles: SVGElement[], lift: number): Seat {
  // The hero has a wide and a stacked logo, and the hidden one has no size.
  const box = triangles.map((triangle) => triangle.getBoundingClientRect()).find(({ width }) => width > 0)!;
  const unit = box.width / WIDTH;
  const height = stage.clientHeight;
  return {
    center: [
      (box.left + (LOGO_ORIGIN[0] - LEFT) * unit - innerWidth / 2) / height,
      (height / 2 - (box.top - lift + (LOGO_ORIGIN[1] - TOP) * unit)) / height,
    ],
    zoom: unit / height / UNIT_SIZE,
  };
}

const findStops = (): number[] => [
  ...products.map(({ section }) => section.offsetTop),
  end.offsetTop + end.offsetHeight - innerHeight,
];

function measure(): Layout {
  // The letters start at the top of the hero, so any gap between the two is how far they have been moved.
  const lift = letters.getBoundingClientRect().top - hero.getBoundingClientRect().top;
  return {
    width: innerWidth,
    height: innerHeight,
    small: isSmall(),
    calm: reducedMotion.matches,
    stops: findStops(),
    heroLogo: seat(heroTriangles, lift),
    footerLogo: seat(endTriangles, 0),
    footerTop: end.getBoundingClientRect().top,
  };
}

/** Moves the letters and the nav out of the way, and brings the nav back once the letters have gone. */
function clearHero(y: number, firstStop: number): void {
  const leaving = clamp(y / (firstStop * 0.62), 0, 1.4);
  const lift = `translateY(${-(letters.offsetHeight + 24) * leaving ** 3}px)`;
  const attached = y < firstStop && leaving < 1;
  letters.style.transform = lift;
  hero.style.visibility = leaving >= 1.2 ? "hidden" : "visible";
  intro.style.opacity = String(1 - smoothstep(y / firstStop, 0.12, 0.45));
  header.style.transform = attached ? lift : "";
  header.style.opacity = String(attached ? 1 : smoothstep(leaving, 1, 1.25));
}

/** Shows each product's text while its backdrop is up, and fades it before it reaches the nav. */
function fadeTexts(backdrop: number): void {
  const tops = products.map(({ text }) => text.getBoundingClientRect().top);
  products.forEach(({ text }, i) => {
    const near = clamp((0.5 - Math.abs(backdrop - i - 1)) * 5, 0, 1);
    const opacity = Math.min(near, clamp((tops[i] - 25) / 35, 0, 1));
    text.style.opacity = String(opacity);
    text.classList.toggle("off", opacity === 0);
  });
}

function compose(y: number): Scene {
  const layout = measure();
  const scene = pose(y, layout);
  fadeTexts(scene.backdrop);
  clearHero(y, layout.stops[0]);
  document.documentElement.classList.toggle("docked", scene.shown === 0);
  document.body.classList.toggle("away", scene.material > 0.5);
  return scene;
}

runStage(compose);

gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => glideBetween(() => [0, ...findStops()]));
