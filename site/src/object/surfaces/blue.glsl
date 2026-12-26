// The logo's blue, seen as the object leaves the wordmark and again as it returns.
Surface blueSurface(vec3 p, vec3 n, float facing){
  vec3 color=mix(vec3(.022,.034,.52),vec3(.036,.06,.72),noise(p*2.6));
  return Surface(color,.45,0.,vec3(0.),1.,.06);
}
