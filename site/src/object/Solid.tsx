import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { Color, Mesh, MeshPhysicalMaterial, Uniform } from "three";
import CustomShaderMaterial from "three-custom-shader-material/vanilla";
import { smoothstep } from "three/src/math/MathUtils.js";
import { $frame } from "../scripts/frame";
import { BODY } from "./body";
import { shape } from "./shape";
import blue from "./surfaces/blue.glsl?raw";
import common from "./surfaces/common.glsl?raw";
import gloss from "./surfaces/gloss.glsl?raw";
import kiln from "./surfaces/kiln.glsl?raw";
import sema from "./surfaces/sema.glsl?raw";
import { weigh } from "./weights";

const LOGO_BLUE = "#363fd0";
const SURFACES = ["blue", "kiln", "sema", "gloss"] as const;

const vertexShader = `
varying vec3 vPoint, vFacing, vSight;
void main(){ vPoint=position; vFacing=normal; vSight=position-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; }`;

const fragmentShader = `
// Which way the viewer looks through this point, as the object sees it.
vec3 sight;
${common}
${shape}
${blue}
${kiln}
${sema}
${gloss}
uniform mat3 normalMatrix;
uniform float ${SURFACES.map((name) => `${name}Weight`).join(", ")}, lit, opacityNow;
uniform vec3 logoColor;
varying vec3 vPoint, vFacing, vSight;

void add(inout Surface sum, Surface s, float weight){
  sum.color+=weight*s.color; sum.roughness+=weight*s.roughness; sum.metalness+=weight*s.metalness;
  sum.emissive+=weight*s.emissive; sum.clearcoat+=weight*s.clearcoat;
  sum.clearcoatRoughness+=weight*s.clearcoatRoughness;
}
void main(){
  sight=normalize(vSight);
  vec3 n=normalize(vFacing), p=vPoint;
  csm_FragNormal=normalize(normalMatrix*n);
  float facing=clamp(dot(csm_FragNormal,normalize(vViewPosition)),0.,1.);
  Surface sum=Surface(vec3(0.),0.,0.,vec3(0.),0.,0.);
  ${SURFACES.map((name) => `if(${name}Weight>0.) add(sum,${name}Surface(p,n,facing),${name}Weight);`).join("\n  ")}
  csm_DiffuseColor=vec4(sum.color,opacityNow);
  csm_Roughness=sum.roughness; csm_Metalness=sum.metalness; csm_Emissive=sum.emissive;
  csm_Clearcoat=sum.clearcoat; csm_ClearcoatRoughness=sum.clearcoatRoughness;
}`;

function createSolid() {
  const uniforms = {
    blueWeight: new Uniform(0),
    kilnWeight: new Uniform(0),
    semaWeight: new Uniform(0),
    glossWeight: new Uniform(0),
    lit: new Uniform(1),
    opacityNow: new Uniform(1),
    // Written to the screen as it is, so it is not converted to linear.
    logoColor: new Uniform(new Color().setStyle(LOGO_BLUE, "srgb-linear")),
  };
  const material = new CustomShaderMaterial({
    baseMaterial: MeshPhysicalMaterial,
    vertexShader,
    fragmentShader,
    uniforms,
    // While the object is flat it is exactly the logo's colour, whatever the light.
    patchMap: {
      "*": {
        "#include <dithering_fragment>":
          "#include <dithering_fragment>\n gl_FragColor.rgb=mix(logoColor,gl_FragColor.rgb,lit);",
      },
    },
    clearcoat: 1,
    transparent: true,
    // The glass has the same outline, and this fades out in front of it.
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new Mesh(BODY, material);
  mesh.updateMorphTargets();
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  return { mesh, uniforms };
}

/** Every version of the object that isn't glass, blended into each other by weight. */
export function Solid() {
  const { mesh, uniforms } = useMemo(createSolid, []);
  useFrame(() => {
    const { scene } = $frame.get();
    const weights = weigh(scene.material);
    const opacity = 1 - weights.ouro;
    mesh.visible = scene.shown > 0 && opacity > 0;
    mesh.morphTargetInfluences![0] = 1 - scene.form; // set by updateMorphTargets
    for (const name of SURFACES) uniforms[`${name}Weight`].value = opacity > 0 ? weights[name] / opacity : 0;
    uniforms.opacityNow.value = opacity;
    uniforms.lit.value = smoothstep(scene.form, 0.05, 0.7);
  }, -2);
  return <primitive object={mesh} />;
}
