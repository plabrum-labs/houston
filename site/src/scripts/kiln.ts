import gsap from "gsap";
import { find, findAll, reducedMotion } from "./dom";

// Seconds.
const READING = 3.2;
const STRIKING = 0.65;
const BETWEEN = 0.45;
const BEFORE_POSTGRES = 0.9;
const WIPING = 0.27;

// Reaches past the top and bottom of the box, where the tails of the letters hang out.
const WHOLE = "inset(-20% 0% -20% 0%)";
const WIPED = "inset(-20% 100% -20% 0%)";

const clauses = findAll<HTMLButtonElement>(".cut");

const [cache, postgres, pipeline, clickhouse] = clauses;
const restore = find("#restore");
const cutting = new Set<HTMLButtonElement>();
const animations = gsap.context(() => {});

function hide(clause: HTMLButtonElement): void {
  clause.hidden = true;
  restore.classList.toggle(
    "invisible",
    clauses.some((other) => !other.hidden),
  );
}

function cut(clause: HTMLButtonElement, onComplete = (): void => {}): void {
  if (cutting.has(clause)) return onComplete();
  cutting.add(clause);
  if (reducedMotion.matches) {
    hide(clause);
    return onComplete();
  }
  clause.classList.add("struck");
  // Wiped instead of shortened, because a shorter clause can jump up to the end of the line above.
  animations.add(() => {
    gsap
      .timeline({ onComplete })
      .fromTo(clause, { clipPath: WHOLE }, { clipPath: WIPED, duration: WIPING, ease: "none" }, STRIKING)
      .call(() => hide(clause));
  });
}

function putBack(): void {
  animations.revert();
  cutting.clear();
  for (const clause of clauses) {
    clause.hidden = false;
    clause.classList.remove("struck");
  }
  restore.classList.add("invisible");
}

/** Takes the clauses out one at a time, waiting for each to finish. Postgres goes last, after a longer pause. */
function play(): void {
  if (reducedMotion.matches) return clauses.forEach((clause) => cut(clause));
  animations.add(() => {
    const show = gsap.timeline();
    const cutAt = (clause: HTMLButtonElement, time: number) => show.addPause(time, () => cut(clause, () => void show.play()));
    cutAt(pipeline, READING);
    cutAt(clickhouse, READING + BETWEEN);
    cutAt(cache, READING + 2 * BETWEEN);
    cutAt(postgres, READING + 3 * BETWEEN + BEFORE_POSTGRES);
  });
}

for (const clause of clauses) clause.addEventListener("click", () => cut(clause));
// After this the reader takes the clauses out by clicking them.
restore.addEventListener("click", putBack);
void document.fonts.ready.then(play);
