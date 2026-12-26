// Distance from a point to the full solid, negative inside. The sizes are filled in by shape.ts.
float outline(vec2 p){
  vec2 a=CORNER_A, b=CORNER_B, c=CORNER_C;
  vec2 e0=b-a, e1=c-b, e2=a-c, v0=p-a, v1=p-b, v2=p-c;
  vec2 q0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.), q1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.), q2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.);
  float s=sign(e0.x*e2.y-e0.y*e2.x);
  vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x)));
  return -sqrt(d.x)*sign(d.y);
}
float shape(vec3 p){
  vec2 w=vec2(outline(p.xy)+INSET,abs(p.z)-HALF_DEPTH-DOME+DOME_FALL*dot(p.xy,p.xy));
  return min(max(w.x,w.y),0.)+length(max(w,0.))-ROUNDING;
}
