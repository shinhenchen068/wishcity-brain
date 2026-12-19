// 水面上的燈影（元宇宙班補的，第 22 班）
// 水面改成不反光的材質以後（粉紅補光會在會反光的水上燒出一道亮直條），燈的倒影用這個補：
// 每一盞燈在水面上放一片暖光，位置是「從鏡頭看過去，那盞燈在水裡的倒影落在哪」，朝鏡頭的方向拉長，
// 鏡頭一動它就跟著動。只畫在水的範圍裡（一個橢圓），到水邊淡掉，出了水不畫。
// 燈可以加 pull（0–1）：倒影照理落在水外面的時候，沿著「倒影 → 燈」的方向拉回橢圓的這個比例以內
// （很高的燈、很小的水面用：燈塔的主燈離海面 35 m，倒影照理都落在海外面）。拉回來就不是真的倒影位置了，用的站要在 rough 寫明。
//
// 用法（座標都是建地座標）：
//   const glints = makeGlints({ THREE, parent: group, y: 水面高度, ellipse: { cx, cz, rx, rz }, lights: [{ x, y, z, size, k, pull }] });
//   每一格：把每盞燈的 k（0–1，多亮）設好，再 glints.update(camera)。

export const GLINT = {
  lift: 0.035,        // 比水面高多少（不然會跟水面搶深度）
  stretch: 0.6,       // 鏡頭越平著看，拉得越長：長 ＝ 寬 ×（1 ＋ stretch × 鏡頭離倒影的水平距離 ÷ 鏡頭高度）
  maxStretch: 4,      // 最長拉到寬的幾倍
  core: 0.18,         // 中心往淺一點的暖色偏多少（偏太多會跟藍色的水混成灰白）
  edge: 0.86,         // 橢圓的這個比例以外開始淡掉，到 1 淡完
};

// 從鏡頭 (cx, cy, cz) 看，高度 ly 的燈 (lx, lz) 在高度 y 的水面上的倒影落在哪（鏡頭要在水面以上）
export function glintPoint(cx, cy, cz, lx, ly, lz, y) {
  const hc = cy - y, h = Math.max(0.01, ly - y);
  const t = hc / (hc + h);
  return { x: cx + (lx - cx) * t, z: cz + (lz - cz) * t };
}

export function makeGlints({ THREE, parent, y, ellipse, lights, color = 0xffb561 }) {
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);                               // 平躺：寬沿 x、長沿 z
  const shared = {
    uColor: { value: new THREE.Color(color) },
    uEll: { value: new THREE.Vector4(ellipse.cx, ellipse.cz, ellipse.rx, ellipse.rz) },
    uInv: { value: new THREE.Matrix4() },                  // 世界座標 → 建地座標
    uEdge: { value: GLINT.edge },
    uCore: { value: GLINT.core },
  };
  const vertexShader = `
    uniform mat4 uInv;
    varying vec2 vQ;
    varying vec2 vP;
    void main() {
      vQ = (uv - 0.5) * 2.0;
      vec4 w = modelMatrix * vec4(position, 1.0);
      vP = (uInv * w).xz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`;
  const fragmentShader = `
    uniform vec3 uColor;
    uniform vec4 uEll;
    uniform float uEdge;
    uniform float uK;
    uniform float uCore;
    varying vec2 vQ;
    varying vec2 vP;
    void main() {
      float a = max(0.0, exp(-(vQ.x * vQ.x * 4.6 + vQ.y * vQ.y * 3.4)) - 0.035);
      a *= 1.0 - smoothstep(uEdge, 1.0, length((vP - uEll.xy) / uEll.zw));
      gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.62, 0.25), a * a * uCore), min(1.0, a * uK));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const items = lights.map((L) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...shared, uK: { value: 0 } },
      vertexShader, fragmentShader,
      transparent: true, depthWrite: false,                // 一般混色，不用疊加發亮：疊加在藍色的水上會變成灰白的一團，不是暖光
      toneMapped: false,                                   // 不過色調映射：亮的暖色過了會被洗成暖白，再跟藍色的水一混就是灰的
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.renderOrder = 2;
    parent.add(mesh);
    return { L, mesh, mat, at: null };
  });
  const cam = new THREE.Vector3();
  const norm = (x, z) => Math.hypot((x - ellipse.cx) / ellipse.rx, (z - ellipse.cz) / ellipse.rz);   // 在橢圓的幾成（1 是水邊）

  return {
    items,
    // 回報給檢查用：現在畫了幾片、每一片落在哪（建地座標）、多亮
    get shown() { return items.filter((it) => it.mesh.visible).map((it) => ({ x: +it.at.x.toFixed(2), z: +it.at.z.toFixed(2), k: +it.mat.uniforms.uK.value.toFixed(3), wide: +it.mesh.scale.x.toFixed(2), long: +it.mesh.scale.z.toFixed(2) })); },
    update(camera) {
      parent.updateWorldMatrix(true, false);
      shared.uInv.value.copy(parent.matrixWorld).invert();
      cam.copy(camera.position).applyMatrix4(shared.uInv.value);
      const hc = cam.y - y;
      for (const it of items) {
        const L = it.L, k = L.k || 0;
        if (k < 0.01 || hc < 0.2) { it.mesh.visible = false; continue; }
        const P = glintPoint(cam.x, cam.y, cam.z, L.x, L.y, L.z, y);
        let e = norm(P.x, P.z);
        if (L.pull && e > L.pull && norm(L.x, L.z) < L.pull) {       // 拉回水裡：在「倒影 → 燈」這一段上找橢圓比例剛好是 pull 的那一點
          let lo = 0, hi = 1;                                         // 0 在倒影、1 在燈
          for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; (norm(P.x + (L.x - P.x) * m, P.z + (L.z - P.z) * m) > L.pull) ? (lo = m) : (hi = m); }
          P.x += (L.x - P.x) * hi; P.z += (L.z - P.z) * hi;
          e = L.pull;
        }
        if (e > 1.25) { it.mesh.visible = false; continue; }       // 倒影落在水外面很遠：不畫
        const far = Math.hypot(cam.x - P.x, cam.z - P.z);
        const wide = L.size * (1 + far * 0.012);
        const long = wide * Math.min(GLINT.maxStretch, 1 + GLINT.stretch * far / hc);
        it.at = P;
        it.mesh.visible = true;
        it.mesh.position.set(P.x, y + GLINT.lift, P.z);
        it.mesh.rotation.y = Math.atan2(cam.x - L.x, cam.z - L.z);
        it.mesh.scale.set(wide, 1, long);
        it.mat.uniforms.uK.value = k;
      }
    },
    dispose() {
      for (const it of items) { parent.remove(it.mesh); it.mat.dispose(); }
      geo.dispose();
    },
  };
}
