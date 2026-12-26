import { ContactShadows } from "@react-three/drei/core/ContactShadows";
import { Environment } from "@react-three/drei/core/Environment";
import { Lightformer } from "@react-three/drei/core/Lightformer";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { type Group, type HemisphereLight, type Mesh, type MeshBasicMaterial } from "three";
import { smoothstep } from "three/src/math/MathUtils.js";
import { $frame } from "../scripts/frame";
import { weigh, type Weights } from "./weights";

const FLOOR = -1.12;
const SHADOW = 0.55;
// Narrower and brighter panels in front of wider and dimmer ones, which gives the sheen soft sides.
const SHEEN = Array.from({ length: 10 }, (_, i) => ({ width: 3.6 - 0.32 * i, intensity: 0.3 + 3.2 * smoothstep(i, -1, 9) }));

// The light a backdrop throws on the object, from above and from below.
const FROM_ABOVE: Record<keyof Weights, readonly [number, number, number]> = {
  blue: [0.78, 0.78, 0.78],
  kiln: [0.31, 0.28, 0.28],
  sema: [0.28, 0.29, 0.6],
  gloss: [0.68, 0.68, 0.73],
  ouro: [0.28, 0.3, 0.29],
};
const FROM_BELOW: Record<keyof Weights, readonly [number, number, number]> = {
  blue: [0.35, 0.35, 0.35],
  kiln: [0.01, 0.002, 0.002],
  sema: [0.002, 0.003, 0.06],
  gloss: [0.13, 0.13, 0.17],
  ouro: [0, 0.002, 0.002],
};
const PRODUCTS = ["blue", "kiln", "sema", "gloss", "ouro"] as const;

const blend = (light: typeof FROM_ABOVE, weights: Weights, channel: number): number =>
  PRODUCTS.reduce((sum, product) => sum + weights[product] * light[product][channel], 0);

/** Counts how often the browser has taken the graphics context away and given it back. */
function useRestores(): number {
  const { gl, advance } = useThree();
  const [restores, setRestores] = useState(0);
  useEffect(() => {
    const canvas = gl.domElement;
    const count = (): void => setRestores((n) => n + 1);
    canvas.addEventListener("webglcontextrestored", count);
    return () => canvas.removeEventListener("webglcontextrestored", count);
  }, [gl]);
  useEffect(() => {
    if (restores > 0) advance(performance.now());
  }, [restores, advance]);
  return restores;
}

/** Lights and shadow. The panels are only ever seen as reflections. */
export function Studio() {
  const surroundings = useRef<HemisphereLight>(null!);
  const shadow = useRef<Group>(null!);
  const restores = useRestores();

  useFrame(() => {
    const { scene } = $frame.get();
    const around = weigh(scene.backdrop);
    surroundings.current.color.setRGB(blend(FROM_ABOVE, around, 0), blend(FROM_ABOVE, around, 1), blend(FROM_ABOVE, around, 2));
    surroundings.current.groundColor.setRGB(blend(FROM_BELOW, around, 0), blend(FROM_BELOW, around, 1), blend(FROM_BELOW, around, 2));
    const { kiln, ouro } = weigh(scene.material);
    const plane = shadow.current.children[0] as Mesh; // ContactShadows puts its one plane first
    (plane.material as MeshBasicMaterial).opacity =
      SHADOW * scene.shown * scene.form * (1 - 0.7 * kiln - 0.4 * ouro);
  }, -2);

  return (
    <>
      {/* Drawn once and kept, so it has to be drawn again when the context it was kept in is lost. */}
      <Environment key={restores} resolution={256} frames={1}>
        <color attach="background" args={["#2f4a44"]} />
        <Lightformer form="rect" intensity={8} color="#fffbf5" position={[-0.4, 4.4, 1.2]} scale={[5.2, 2.2, 1]} />
        <Lightformer form="rect" intensity={5} color="#edf5ff" position={[-4.8, 1, 1.8]} scale={[1.2, 4.6, 1]} />
        <Lightformer form="rect" intensity={2} color="#fff2e6" position={[5.6, 0.8, 2.4]} scale={[2.6, 3.2, 1]} />
        <Lightformer form="rect" intensity={1.3} color="#ffffff" position={[-1.6, 3.8, 8]} scale={[6, 3, 1]} />
        {/* The big front face looks this way, so this crosses it as a sheen that moves with the mouse. */}
        {SHEEN.map(({ width, intensity }, i) => (
          <Lightformer
            key={width}
            form="rect"
            intensity={intensity}
            color="#f4fff9"
            position={[-6.6 + 0.02 * i, -2.2, 4.2 - 0.012 * i]}
            scale={[width, 9, 1]}
          />
        ))}
      </Environment>
      <hemisphereLight ref={surroundings} intensity={0.6 * Math.PI} />
      <directionalLight position={[-0.3, 0.85, 0.5]} intensity={0.7 * Math.PI} color="#fffaf2" />
      <ContactShadows ref={shadow} position-y={FLOOR} scale={7} far={2.4} blur={2.4} resolution={256} color="#000000" />
    </>
  );
}
