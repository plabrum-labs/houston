// Fired clay, still hot inside.

// Squeezes brightness into what a screen can show, letting the hottest parts drift from orange to yellow.
vec3 kilnTone(vec3 x){ return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.); }

Surface kilnSurface(vec3 p, vec3 n, float facing){
  // Light from inside grows with the amount of clay behind the surface, so the core is hottest.
  float clay=.05;
  for(int i=0;i<12;i++) clay+=max(-shape(p+sight*clay),.012);
  float rim=clamp((shape(p-n*.13)+.13)*11.,0.,1.);
  float heat=.36+.62*smoothstep(.1,1.15,min(clay,1.4))+.08*(noise(p*2.6)-.5)-.10*rim;
  vec3 glow=kilnTone(vec3(1.,.085,.006)*1.43*heat*heat+vec3(.92,.33,.046)*pow(heat,5.));
  // Reflections from a part metal take its colour. White ones would turn the hot edges pink.
  return Surface(vec3(.11,.036,.022),.7,.7,glow*vec3(.93,.96,1.05),0.,0.);
}
