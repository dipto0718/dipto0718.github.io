// GPU instancing: one shape is sent to the graphics chip once and drawn thousands of times in a single call.
// The chip also moves every copy along the road, bends the road and sways the crops, so the processor stays free.
import * as THREE from "three";

export function makeScatter({ bend, FAR }) {
  const U = { uTravel: { value: 0 }, uTime: { value: 0 }, uBend: bend }, all = [];
  /** items: [x, z, { y, ry, s, sx, sy, sz, color }]; len = how long the strip is before it repeats, far = how far ahead it starts */
  function field(parent, geo, mat, items, { len = 320, far = FAR, sway = 0, fade = 0, clear = 0, windows = false, glow = 0, mirror = true, upright = false } = {}) {
    const m = mat.clone(); m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U, { uLen: { value: len }, uFar: { value: far } });
      sh.vertexShader = "uniform float uTravel, uTime, uBend, uLen, uFar;\n" + sh.vertexShader
        .replace("#include <project_vertex>", `
          vec4 at = instanceMatrix[3]; float zz = mod(at.z + uTravel, uLen) - uFar; float grow = 1.0;
          ${fade ? `grow *= 1.0 - smoothstep(${(far - fade).toFixed(1)}, ${far.toFixed(1)}, -zz);` : ""}
          vec4 mvPosition = vec4(transformed * grow, 1.0);
          ${sway ? `float w = transformed.y * transformed.y * ${sway.toFixed(3)}; mvPosition.x += w * (sin(uTime * 1.7 + at.x * 0.35 + at.z * 0.22) + 0.4 * sin(uTime * 4.1 + at.z * 1.9)); mvPosition.z += w * 0.5 * sin(uTime * 1.3 + at.z * 0.3);` : ""}
          mvPosition = instanceMatrix * mvPosition; mvPosition.z += zz - at.z;
          ${clear ? `{ vec4 c = modelMatrix * vec4(at.x, 0.0, zz, 1.0); if (distance(c.xz, cameraPosition.xz) < ${clear.toFixed(1)}) mvPosition.xyz = vec3(at.x, -50.0, zz); }` : ""}
          mvPosition = modelMatrix * mvPosition; mvPosition.x += uBend * mvPosition.z * mvPosition.z; mvPosition = viewMatrix * mvPosition;
          ${glow ? `{ vec4 c = modelMatrix * vec4(at.x, at.y, zz, 1.0); if (distance(c.xz, cameraPosition.xz) < 8.0) c.y = -50.0; c.x += uBend * c.z * c.z; mvPosition = viewMatrix * c; mvPosition.xy += position.xy * ${glow.toFixed(1)}; }` : ""}
          gl_Position = projectionMatrix * mvPosition;`)
        .replace("#include <uv_vertex>", windows ? `#include <uv_vertex>
          { vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vec2 k = abs(normal.x) > 0.5 ? sc.zy : abs(normal.y) > 0.5 ? vec2(0.0) : sc.xy; vEmissiveMapUv = floor(k / 4.0 + 0.5) * uv + instanceMatrix[3].z * 0.25; }` : "#include <uv_vertex>");
      if (upright) sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n normal = normalize(vNormal);"); // both faces of a blade catch the sky
    };
    m.customProgramCacheKey = () => ["scatter", len, far, sway, fade, clear, windows, glow, upright].join();
    const mesh = new THREE.InstancedMesh(geo, m, items.length), o = new THREE.Object3D(), c = new THREE.Color();
    items.forEach(([x, z, q = {}], i) => { o.position.set(x, q.y || 0, z); o.rotation.set(0, q.ry || 0, 0); o.scale.set(q.sx || q.s || 1, q.sy || q.s || 1, q.sz || q.s || 1); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); if (q.color) mesh.setColorAt(i, c.set(q.color)); });
    mesh.frustumCulled = false; mesh.userData.full = items.length; if (!mirror) mesh.layers.set(1); parent.add(mesh); all.push(mesh); return mesh;
  }
  return { field, all, move(travel, t) { U.uTravel.value = travel; U.uTime.value = t; } };
}
