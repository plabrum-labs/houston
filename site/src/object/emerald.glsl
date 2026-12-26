// Follows light through the real solid. It bends on the way in, bounces off the far walls and turns greener as it goes,
// so every flash inside lines up with an edge that can be seen from outside.
uniform mat4 modelMatrix, projectionMatrix;
uniform sampler2D behind;
varying vec3 vPoint, vFacing;

const float BEND=1.58;
const int BOUNCES=3;
// How much of each colour is lost for each unit travelled.
const vec3 LOSS=vec3(5.,.75,1.35);
// The last of the light that is still inside, which keeps the darkest parts green.
const vec3 DEEP=vec3(.0,.075,.04);

// Sampled wide apart, which softens the rounded edges. Seen through the stone they would be thin scratches.
vec3 wall(vec3 p){ const vec2 e=vec2(.04,-.04); return normalize(e.xyy*shape(p+e.xyy)+e.yyx*shape(p+e.yyx)+e.yxy*shape(p+e.yxy)+e.xxx*shape(p+e.xxx)); }
vec3 studio(vec3 way, float blur){ return textureLod(envMap,envMapRotation*way,roughnessToMip(blur)).rgb; }
float reflectance(float inside){
  float through=1.-BEND*BEND*(1.-inside*inside);
  if(through<=0.) return 1.;
  float o=sqrt(through), a=(BEND*inside-o)/(BEND*inside+o), b=(inside-BEND*o)/(inside+BEND*o);
  return .5*(a*a+b*b);
}
// What a ray sees once it is out: the backdrop if it carries on away from the camera, and otherwise the studio.
vec3 surroundings(vec3 p, vec3 ray, float blur){
  vec3 way=mat3(modelMatrix)*ray;
  vec4 spot=projectionMatrix*viewMatrix*vec4((modelMatrix*vec4(p,1.)).xyz+way*.8,1.);
  vec3 lamps=studio(way,blur);
  // Raises the contrast, so lamps flash and the gaps between them stay dark.
  lamps*=.25+.35*min(lamps.g,2.5);
  return mix(lamps,texture2D(behind,spot.xy/spot.w*.5+.5).rgb,smoothstep(.1,.7,-way.z));
}
vec3 lightInside(vec3 p, vec3 ray){
  vec3 light=vec3(0.), left=vec3(1.);
  for(int i=0;i<BOUNCES;i++){
    // Each bounce blurs what is seen a little more. Sharp ones would break up into bright dots.
    float far=.03;
    for(int k=0;k<9;k++) far+=max(-shape(p+ray*far),.002);
    p+=ray*far; left*=exp(-LOSS*far);
    vec3 n=wall(p), bent=refract(ray,-n,BEND);
    float kept=reflectance(max(0.,dot(n,ray)));
    if(kept<1.) light+=left*(1.-kept)*surroundings(p,bent,.1+.22*float(i));
    left*=kept; ray=reflect(ray,n);
    p-=n*.01;
  }
  return light+left*studio(mat3(modelMatrix)*ray,.3)*.35+DEEP;
}
vec3 look(vec3 eye, vec3 p, vec3 n){
  vec3 ray=normalize(p-eye), seen=studio(mat3(modelMatrix)*reflect(ray,n),.16);
  float edge=1.-max(0.,-dot(ray,n));
  // Held back, because the lamps would lay a white film over the green.
  seen*=mix(.08,.6,edge*edge);
  return mix(lightInside(p,refract(ray,n,1./BEND)),seen,.05+.95*pow(edge,5.));
}
void main(){
  vec3 eye=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz), n=normalize(vFacing);
  // Two looks for each pixel, because the browser only smooths the outline and not the edges seen inside.
  vec3 aside=.25*(dFdx(vPoint)+dFdy(vPoint)), turned=.25*(dFdx(n)+dFdy(n));
  csm_DiffuseColor=vec4(0.,0.,0.,1.);
  csm_Emissive=.5*(look(eye,vPoint+aside,normalize(n+turned))+look(eye,vPoint-aside,normalize(n-turned)));
}
