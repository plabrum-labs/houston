const station = document.querySelector<HTMLDivElement>(".station")!;
const mosaic = station.querySelector("img")!;
const canvas = station.querySelector("canvas")!;
const halo = document.querySelector<HTMLCanvasElement>(".halo")!;
const background = halo.getContext("2d")!;
const context = canvas.getContext("2d")!;
const toggle = document.querySelector<HTMLButtonElement>(".motion")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const colors = [0x111534, 0x34488c, 0x97abe0, 0xfff8e8];

let frame: ImageData;
let tone: Float32Array;
let arrivals: Float32Array;
const revealDuration = 0.5;
let elapsed = reduced.matches ? revealDuration : 0;
let paused = reduced.matches;
let animation = 0;
let visible = false;

let grainSize = 4;
function orderAt(x: number, y: number) {
  return bayer[
    (Math.floor(y / grainSize) % 4) * 4 + (Math.floor(x / grainSize) % 4)
  ];
}

function resize() {
  grainSize = Math.max(4, Math.round((4 * canvas.width) / station.clientWidth));
  const step = station.clientWidth < 550 ? 3 : 4;
  halo.width = Math.round(halo.clientWidth / step);
  halo.height = Math.round(halo.clientHeight / step);
  draw();
}

function drawBackground(progress: number) {
  const { width, height } = halo;
  const left = (width - (station.clientWidth * width) / halo.clientWidth) / 2;
  const top = (station.offsetTop * height) / halo.clientHeight;
  const bottom = top + (station.clientHeight * height) / halo.clientHeight;
  background.clearRect(0, 0, width, height);
  background.fillStyle = "#34488c";
  for (let x = 0; x < width; x++) {
    const dx =
      Math.max(0, left - x, x - width + left) / Math.max(1, Math.min(left, 54));
    const wave = Math.sin(x * 0.05 - elapsed) * 0.12;
    for (let y = 0; y < height; y++) {
      if (x > left + 1 && x < width - left - 2 && y > top + 1 && y < bottom - 2)
        continue;
      const dy = Math.max(
        0,
        (top - y) / (top * 0.7),
        (y - bottom) / (height - bottom),
      );
      const fade = 1 - dx * dx - dy * dy;
      if (fade <= 0) continue;
      const density = fade * (0.55 + wave + 0.1 * Math.sin(y * 0.16 + elapsed));
      const threshold = (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
      const reveal = Math.min(
        1,
        Math.max(0, (progress - Math.abs(x / width - 0.5)) * 2),
      );
      background.globalAlpha =
        reveal *
        fade *
        fade *
        (0.055 + 0.36 * Math.min(1, Math.max(0, (density - threshold) * 8)));
      background.fillRect(x, y, 1, 1);
    }
  }
}

function draw() {
  const { width, height, data } = frame;
  const progress = elapsed / revealDuration;
  drawBackground(progress);
  // The grid stays fixed while a rolling wave changes the density of ink.
  for (let x = 0; x < width; x++) {
    const u = x / width;
    const swell =
      Math.sin(7 * u - elapsed) + 0.43 * Math.sin(14 * u + elapsed * 0.78);
    const glint = 0.18 * Math.sin(13 * u - 1.6 * elapsed);
    for (let y = 0; y < height; y++) {
      const i = y * width + x;
      const threshold = (orderAt(x, y) + 0.5) / 16;
      const ink = tone[i] + glint + 0.14 * swell;
      const color =
        colors[Math.min(3, Math.max(0, Math.floor(3 - ink + threshold)))];
      data[4 * i] = color >>> 16;
      data[4 * i + 1] = (color >>> 8) & 255;
      data[4 * i + 2] = color & 255;
      data[4 * i + 3] =
        elapsed >= revealDuration
          ? 255
          : 255 * Math.min(1, Math.max(0, (progress - arrivals[i]) / 0.112));
    }
  }
  context.putImageData(frame, 0, 0);
}

function sample() {
  const width = (canvas.width = mosaic.naturalWidth);
  const height = (canvas.height = mosaic.naturalHeight);
  context.drawImage(mosaic, 0, 0);
  frame = context.getImageData(0, 0, width, height);
  tone = new Float32Array(width * height);
  arrivals = new Float32Array(width * height);
  // Keep the handmade tile variation stable while the light moves.
  let seed = 42;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const rows: number[] = [];
  const tiles = new Map<number, number>();
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const luminance = (frame.data[4 * i] + frame.data[4 * i + 1]) / 510;
      const row = Math.floor((y + 3) / 6);

      rows[row] ??= random() * 7;
      const tile = row * width + Math.floor((x + rows[row]) / 7);
      const glaze = tiles.get(tile) ?? (random() - 0.5) * 0.58;
      tiles.set(tile, glaze);
      // Reveal clusters from the center, with individual grains arriving in Bayer order.
      const distance = Math.hypot(x - width / 2, y - height / 2) / width;
      const order = orderAt(x, y);
      arrivals[i] = distance + (glaze + 0.29) * 0.4 + order * 0.008;
      const grout = (y + 3) % 6 === 0 || Math.floor((x + rows[row]) % 7) === 0;
      const shade = 2.97 - 2.67 * luminance + glaze + (random() - 0.5) * 0.28;
      tone[i] = grout ? shade * 0.66 + 0.57 : shade;
    }
  }
  resize();
  new ResizeObserver(resize).observe(halo);
  mosaic.hidden = true;
}

function updateMotion() {
  cancelAnimationFrame(animation);
  if (paused && elapsed < revealDuration) {
    elapsed = revealDuration;
    draw();
  }
  toggle.classList.toggle("paused", paused);
  toggle.setAttribute(
    "aria-label",
    paused ? "Play animation" : "Pause animation",
  );
  if (paused || document.hidden || !visible) return;
  let previous = performance.now();
  function tick(now: number) {
    if (now - previous >= (elapsed < revealDuration ? 16 : 48)) {
      elapsed += Math.min(now - previous, 100) / 1000;
      previous = now;
      draw();
    }
    animation = requestAnimationFrame(tick);
  }
  animation = requestAnimationFrame(tick);
}

mosaic.decode().then(() => {
  sample();
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateMotion();
  }).observe(station);
  document.addEventListener("visibilitychange", updateMotion);
  reduced.onchange = () => {
    paused = reduced.matches;
    updateMotion();
  };
  toggle.onclick = () => {
    paused = !paused;
    updateMotion();
  };
  toggle.hidden = false;
});
