// Reflection world for the paint: open sky, a bright horizon, dark road and two long soft lights.
import * as THREE from "three";
export function studioScene() {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: "varying vec3 p; void main(){ float h = p.y; vec3 sky = mix(vec3(.95,.96,1.), vec3(.30,.40,.58), smoothstep(.0,.75,h)); vec3 g = mix(vec3(.10,.10,.11), vec3(.05,.05,.055), smoothstep(0.,-.6,h)); vec3 c = h > 0. ? sky : g; float b = step(.0,h)*step(h,.10+.05*sin(p.x*9.)+.04*sin(p.z*23.)); c = mix(c, vec3(.20,.21,.24), b*.85); gl_FragColor = vec4(c,1.); }" })));
  const bar = (w, l, x, y, z, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, l), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); m.rotateX(Math.PI / 2); s.add(m); };
  bar(3, 34, -14, 20, 0, 5); bar(3, 34, 14, 20, 0, 5); bar(16, 3, 0, 16, -24, 3);
  return s;
}
