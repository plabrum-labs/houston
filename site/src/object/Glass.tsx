import { useFBO } from "@react-three/drei/core/Fbo";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { HalfFloatType, Mesh, MeshPhysicalMaterial, Uniform, type Object3D, type Texture } from "three";
import CustomShaderMaterial from "three-custom-shader-material/vanilla";
import { $frame } from "../scripts/frame";
import { BODY } from "./body";
import emerald from "./emerald.glsl?raw";
import { shape } from "./shape";
import { weigh } from "./weights";

// The glass bends the picture of what is behind it, so half the pixels are enough.
const PICTURE_SCALE = 0.5;
const PICTURE = { type: HalfFloatType };

const vertexShader = `
varying vec3 vPoint, vFacing;
void main(){ vPoint=position; vFacing=normal; }`;

const fragmentShader = `
${shape}
${emerald}`;

function createEmerald(behind: Texture): Mesh {
  const material = new CustomShaderMaterial({
    baseMaterial: MeshPhysicalMaterial,
    vertexShader,
    fragmentShader,
    uniforms: { behind: new Uniform(behind) },
    // The shader adds its own reflections.
    specularIntensity: 0,
  });
  const mesh = new Mesh(BODY, material);
  mesh.updateMorphTargets();
  return mesh;
}

/**
 * Draws the solid, and then the glass, so that nothing is left to set up while scrolling.
 * It ends on the real frame, and the browser only ever shows the last one.
 */
function rehearse(draw: () => void): void {
  const now = $frame.get();
  for (const material of [1, 4]) {
    $frame.set({ ...now, scene: { ...now.scene, material, shown: 1, form: 1 } });
    draw();
  }
  $frame.set(now);
  draw();
}

/** Ouro: one solid piece of emerald glass. */
export function Glass() {
  const { gl, scene: stage, camera, size, viewport, advance } = useThree();
  const width = Math.round(size.width * viewport.dpr * PICTURE_SCALE);
  const height = Math.round(size.height * viewport.dpr * PICTURE_SCALE);
  const behind = useFBO(width, height, PICTURE);
  const glass = useMemo(() => createEmerald(behind.texture), [behind]);

  // Building the shaders now avoids a stutter when the glass first shows.
  // Drawing into a picture needs different ones from drawing to the screen.
  useEffect(() => {
    const draw = (): void => advance(performance.now());
    // The reflections are set up by the first draw, and the shaders can't be built without them.
    draw();
    gl.setRenderTarget(behind);
    const forPicture = gl.compileAsync(stage, camera);
    gl.setRenderTarget(null);
    void Promise.all([forPicture, gl.compileAsync(stage, camera)]).then(() => rehearse(draw));
  }, [gl, camera, stage, behind, advance]);

  useFrame(({ gl, scene: world, camera }) => {
    const { scene } = $frame.get();
    const shown = scene.shown > 0 && weigh(scene.material).ouro > 0;
    glass.visible = shown;
    if (!shown) return;
    // Flattens along with the solid, which would otherwise sink into it on the way into the footer.
    glass.morphTargetInfluences![0] = 1 - scene.form; // set by updateMorphTargets

    // The solid is fading out in front of the glass, so the glass doesn't look at that at all.
    const parts: Object3D[] = glass.parent!.children.filter(({ visible }) => visible);
    parts.forEach((part) => (part.visible = false));
    gl.setRenderTarget(behind);
    gl.render(world, camera);
    gl.setRenderTarget(null);
    parts.forEach((part) => (part.visible = true));
  });

  return <primitive object={glass} />;
}
