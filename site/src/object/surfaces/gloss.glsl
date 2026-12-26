// Pearl: pastel colours that slide around the solid with the viewing angle, under a clear polished coat.
vec3 glossFilm(float x){ return .5+.5*cos(6.2831*(x+vec3(0.,.33,.67))); }

Surface glossSurface(vec3 p, vec3 n, float facing){
  vec3 film=glossFilm(facing*.95+noise(p*2.6)*.4+p.x*.16);
  // Seen edge-on it comes out deeper, which keeps its outline clear on the pale backdrop.
  float rim=1.-smoothstep(.05,.7,facing);
  vec3 body=vec3(.80,.79,.82)*mix(vec3(1.),film*1.2+.25,.42+.06*rim);
  return Surface(body,.3,.18,vec3(0.),1.,.03);
}
