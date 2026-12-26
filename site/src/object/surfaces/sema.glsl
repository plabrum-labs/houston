// Smooth matte white with contour lines painted on it.
Surface semaSurface(vec3 p, vec3 n, float facing){
  vec3 q=p+vec3(.28,0.,0.);
  float level=(noise(q*1.7+3.)*1.5+q.y*1.1+q.z*.55)*8.;
  float line=smoothstep(.18,.09,abs(fract(level)-.5));
  vec3 paint=vec3(.62,.585,.60)*mix(vec3(1.),vec3(.032,.05,.38),line*.9);
  // The studio's reflections light the underside evenly. Only the deep blue floor should reach it.
  paint*=mix(vec3(.13,.05,.21),vec3(1.),smoothstep(-.95,-.05,n.y))*(1.-.28*smoothstep(.1,.9,n.y));
  return Surface(paint,1.,0.,vec3(0.),0.,0.);
}
