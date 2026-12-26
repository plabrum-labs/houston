import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

// Seconds, except where noted.
const GLIDE = 0.75;
// Without another wheel event for this long, the hand has stopped.
const STILL = 0.09;
// Pixels in one wheel event. Slower than this is careful scrolling and not a flick.
const FLICK = 30;
// A flick is over once its events shrink to this share of the largest one.
const FADED = 0.75;
// Closer to a stop than this many pixels counts as being there.
const ARRIVED = 2;

/**
 * Carries the page on to the next of `findStops` in the direction it was scrolled, so it never rests between two.
 * A trackpad keeps sending ever smaller events for up to a second after a flick. Waiting for them to end feels slow,
 * so the glide starts as soon as they shrink and the rest are ignored.
 */
export function glideBetween(findStops: () => number[]): () => void {
  let previous = 0;
  let peak = 0;
  let direction = 1;
  let gliding = false;
  let ignoring = false;

  const glide = (): void => {
    const ahead = findStops()
      .filter((stop) => (stop - scrollY) * direction > ARRIVED)
      .toSorted((a, b) => (a - b) * direction);
    peak = 0;
    if (ahead.length === 0 || findStops().some((stop) => Math.abs(stop - scrollY) <= ARRIVED)) return;
    gliding = ignoring = true;
    lenis.scrollTo(ahead[0], {
      duration: GLIDE,
      easing: (k) => 1 - (1 - k) ** 3,
      lock: true,
      onComplete: () => (gliding = false),
    });
  };
  const settle = gsap.delayedCall(STILL, () => {
    ignoring = false;
    previous = 0;
    if (!gliding) glide();
  });
  settle.pause();

  // Lenis leaves the events it is told to skip to the browser, which would scroll the page against the glide.
  const swallow = (event: Event): false => {
    event.preventDefault();
    return false;
  };

  const lenis = new Lenis({
    lerp: 0.25,
    virtualScroll: ({ deltaY, event }) => {
      // Pinching to zoom also arrives as a wheel event, with ctrl held.
      if (!(event instanceof WheelEvent) || event.ctrlKey || deltaY === 0) return true;
      const size = Math.abs(deltaY);
      const pushed = size > previous * 1.5 + 4;
      previous = size;
      settle.restart(true);
      if (gliding || (ignoring && !pushed)) return swallow(event);
      ignoring = false;
      direction = Math.sign(deltaY);
      peak = Math.max(peak, size);
      if (peak < FLICK || size > peak * FADED) return true;
      glide();
      return swallow(event);
    },
  });
  const tick = (time: number): void => lenis.raf(time * 1000);
  gsap.ticker.add(tick);

  // Touch and the keyboard scroll natively, so these wait for the page to stop.
  gsap.registerPlugin(ScrollTrigger);
  const trigger = ScrollTrigger.create({
    start: 0,
    end: "max",
    snap: {
      snapTo: (progress, self) => {
        const places = findStops().map((stop) => stop / ScrollTrigger.maxScroll(window));
        return ScrollTrigger.snapDirectional(places)(progress, self?.direction);
      },
      delay: 0,
      duration: { min: 0.25, max: 0.6 },
      ease: "power2.out",
    },
  });

  return () => {
    trigger.kill();
    settle.kill();
    gsap.ticker.remove(tick);
    lenis.destroy();
  };
}
