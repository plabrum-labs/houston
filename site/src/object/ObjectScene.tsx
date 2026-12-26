import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { NeutralToneMapping, type Group, type PerspectiveCamera } from "three";
import { $frame } from "../scripts/frame";
import { Backdrop } from "./Backdrop";
import { Glass } from "./Glass";
import { angles, DISTANCE, FOCAL_LENGTH, PIVOT } from "./pose";
import { Solid } from "./Solid";
import { Studio } from "./Studio";

const FIELD_OF_VIEW = 2 * Math.atan(0.5 / FOCAL_LENGTH) * (180 / Math.PI);
const SHARPEST = 1.5;
const MOST_PIXELS = 4_000_000;
// The studio's reflections and the shadow take a few frames to fill in.
const WARM_UP_FRAMES = 4;

// Whole pixels, because three.js drops the fraction and would stretch the picture to fit.
const FILL = { position: "absolute", top: 0, left: 0, width: "100%", height: "round(100%, 1px)" } as const;

/** The stylesheets hide the logo's own triangle only while the drawn one can take its place. */
const setLive = (live: boolean): void => void document.documentElement.classList.toggle("live", live);

/** Draws straight away whenever the frame changes, so the object never trails the text by a frame. */
function useDrawOnChange(): void {
  const { gl, scene, camera, size, advance } = useThree();

  useEffect(() => {
    let mounted = true;
    let compiled = false;
    let unsubscribe = (): void => {};
    const canvas = gl.domElement;
    const draw = (): void => advance(performance.now());
    const warmUp = (frames: number): void => {
      if (!mounted || frames === 0) return;
      draw();
      requestAnimationFrame(() => warmUp(frames - 1));
    };
    const start = (): void => {
      setLive(true);
      unsubscribe = $frame.subscribe(draw);
      warmUp(WARM_UP_FRAMES);
    };
    const stop = (): void => {
      unsubscribe();
      setLive(false);
    };
    const restart = (): void => {
      if (compiled) start();
    };
    // The reflections are set up by the first draw, and the shaders can't be built without them.
    draw();
    void gl.compileAsync(scene, camera).then(() => {
      if (!mounted) return;
      compiled = true;
      start();
    });
    // Phones take the context away from background tabs. three.js rebuilds everything when it comes back.
    canvas.addEventListener("webglcontextlost", stop);
    canvas.addEventListener("webglcontextrestored", restart);
    return () => {
      mounted = false;
      stop();
      canvas.removeEventListener("webglcontextlost", stop);
      canvas.removeEventListener("webglcontextrestored", restart);
    };
  }, [gl, scene, camera, advance]);

  useEffect(() => advance(performance.now()), [size, advance]);
}

function HoustonObject() {
  const turn = useRef<Group>(null!);
  const pivot = useRef<Group>(null!);
  useDrawOnChange();

  useFrame(({ camera, size }) => {
    const frame = $frame.get();
    const { form, zoom, center } = frame.scene;
    turn.current.rotation.set(...angles(frame), 0);
    pivot.current.position.x = PIVOT * form;
    const { width, height } = size;
    const view = camera as PerspectiveCamera; // the Canvas below asks for one
    view.zoom = zoom;
    view.setViewOffset(width, height, -center[0] * height, center[1] * height, width, height);
  }, -2);

  return (
    <group ref={turn}>
      <group ref={pivot}>
        <Solid />
        <Glass />
      </group>
    </group>
  );
}

/** How finely to draw. Very large windows are drawn a little coarser, because the glass can't keep up otherwise. */
const pickDensity = (): number =>
  Math.min(devicePixelRatio, SHARPEST, Math.max(1, Math.sqrt(MOST_PIXELS / (innerWidth * innerHeight))));

function onResize(notify: () => void): () => void {
  addEventListener("resize", notify);
  return () => removeEventListener("resize", notify);
}

export function ObjectScene() {
  const density = useSyncExternalStore(onResize, pickDensity);
  return (
    <Canvas
      aria-hidden="true"
      dpr={density}
      frameloop="never"
      camera={{ fov: FIELD_OF_VIEW, position: [0, 0, DISTANCE], near: 1, far: 20 }}
      gl={{ antialias: true, toneMapping: NeutralToneMapping }}
      resize={{ debounce: 0, scroll: false }}
      style={FILL}
    >
      <Backdrop />
      <Studio />
      <HoustonObject />
    </Canvas>
  );
}
