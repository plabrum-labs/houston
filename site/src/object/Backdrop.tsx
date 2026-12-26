import { ScreenQuad } from "@react-three/drei/core/ScreenQuad";
import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { Euler, Matrix3, Matrix4, ShaderMaterial, Uniform, Vector2, Vector4, type WebGLRenderer } from "three";
import { $frame } from "../scripts/frame";
import { angles, DISTANCE, FOCAL_LENGTH, PIVOT } from "./pose";
import { shape } from "./shape";
import { weigh } from "./weights";

const CARD_BRIGHTNESS = 0.75;

const vertexShader = `
varying vec2 place;
void main(){ place=position.xy*.5; gl_Position=vec4(position.xy,1.,1.); }`;

// Handed over as linear colour, so the glass can bend it.
const fragmentShader = `
#define PIVOT ${PIVOT}
${shape}
uniform float aspect, card, white, zoom, heat;
uniform vec2 center;
uniform mat3 toObject;
uniform vec4 products; // how much of each backdrop: Kiln, Sema, Gloss, Ouro
varying vec2 place;
float grain(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
// Light that hugs the hot clay: brightest where the line of sight passes closest to it.
vec3 halo(vec2 q){
  float far=length(q), t=3.4, closest=1.;
  if(far>.6) return vec3(0.);
  vec3 eye=toObject*vec3(0.,0.,${DISTANCE}), ray=toObject*normalize(vec3(q,-${FOCAL_LENGTH}));
  eye.x-=PIVOT;
  for(int i=0;i<60;i++){ float d=shape(eye+ray*t); closest=min(closest,d/t); if(d<.002||t>7.4) break; t+=d; }
  return vec3(1.,.22,.03)*.4*exp(-max(closest,0.)*22.)*smoothstep(.6,.35,far);
}
void main(){
  vec2 uv=place*vec2(aspect,1.), q=(uv-center)/zoom;
  // Backdrops blend by multiplying, which keeps the colours between them clean instead of grey.
  vec4 b=products;
  vec3 lo=pow(vec3(.055,.012,.02),vec3(b.x))*pow(vec3(.03,.045,.42),vec3(b.y))*pow(vec3(.60,.61,.70),vec3(b.z))*pow(vec3(.004,.05,.045),vec3(b.w));
  vec3 hi=pow(vec3(.24,.04,.03),vec3(b.x))*pow(vec3(.10,.16,.80),vec3(b.y))*pow(vec3(.90,.90,.95),vec3(b.z))*pow(vec3(.02,.20,.17),vec3(b.w));
  vec3 c=mix(lo,hi,smoothstep(-.62,.55,uv.y+.12*(1.-length(uv))));
  c+=heat*vec3(1.,.25,.04)*.5*exp(-length(q*vec2(1.,1.35))*3.);
  c=pow(clamp(c,0.,1.),vec3(.88));
  if(heat>0.) c+=heat*halo(q);
  // Breaks up banding in the dark backdrops.
  c+=(grain(gl_FragCoord.xy)-.5)/160.*max(max(b.x,b.y),max(b.z,b.w));
  vec3 light=sRGBTransferEOTF(vec4(max(c,0.),1.)).rgb;
  light+=card*(vec3(.15,.52,.38)*smoothstep(.62,.0,length(q*vec2(.7,1.)-vec2(.08,.13)))+vec3(.55,.9,.75)*smoothstep(.07,.0,abs(q.y-.45*q.x+.01)));
  gl_FragColor=vec4(mix(light,vec3(1.),step(uv.y,white)),1.);
  #include <colorspace_fragment>
}`;

function createBackdrop() {
  const uniforms = {
    aspect: new Uniform(1),
    card: new Uniform(0),
    white: new Uniform(-9),
    zoom: new Uniform(1),
    heat: new Uniform(0),
    center: new Uniform(new Vector2()),
    toObject: new Uniform(new Matrix3()),
    products: new Uniform(new Vector4()),
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    depthWrite: false,
    toneMapped: false,
  });
  // A lit card stands behind the glass, as in a photographer's studio, and only the glass sees it.
  // The glass looks at the scene through a render target, while the screen itself has none.
  const showCard = (gl: WebGLRenderer): void => {
    uniforms.card.value = gl.getRenderTarget() ? CARD_BRIGHTNESS : 0;
    material.uniformsNeedUpdate = true;
  };
  return { uniforms, material, showCard };
}

const euler = new Euler();
const turned = new Matrix4();

export function Backdrop() {
  const { uniforms, material, showCard } = useMemo(createBackdrop, []);
  useFrame(({ size }) => {
    const frame = $frame.get();
    const { scene } = frame;
    const { kiln, sema, gloss, ouro } = weigh(scene.backdrop);
    uniforms.aspect.value = size.width / size.height;
    uniforms.white.value = scene.white;
    uniforms.zoom.value = scene.zoom;
    uniforms.center.value.set(...scene.center);
    turned.makeRotationFromEuler(euler.set(...angles(frame), 0));
    uniforms.toObject.value.setFromMatrix4(turned).transpose();
    uniforms.products.value.set(kiln, sema, gloss, ouro);
    uniforms.heat.value = scene.shown * scene.form * weigh(scene.material).kiln;
  }, -2);
  return <ScreenQuad material={material} renderOrder={-1} onBeforeRender={showCard} />;
}
