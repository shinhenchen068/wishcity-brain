// 軌道溫室環（第 15 站）：一圈繞在城市上空的溫室，外徑 598 m，比整個世界（半徑 250 m）還大，放不進建地。
// 做法：整個環 1:1 掛在天上，圓心對準起點廣場的正上方（origin 把模型的原點從建地中心搬到廣場上空）；
// 這一站的建地（第 18 格）只留一塊地台，地台中央一圈光把人托進環裡。
// 玩法：在環裡沿著園地走。環用八道大鋼箍分成八段，走進哪一段，那一段的燈就亮；八段都亮，中樞和輪輻的燈也亮。
//
// 座標：
//   建地座標 (lx, lz)：+Z 朝廣場。模型座標 (mx, mz) = (lx + ORIGIN.x, lz + ORIGIN.z)，模型的原點就是環的圓心。
//   環上的位置用「半徑 r、方位角 deg」記：deg 跟世界的數法一樣（0 在正北、俯視順時針），
//   模型座標 = (r·cos deg, r·sin deg)，世界座標 = (r·sin deg, −r·cos deg)。這一站在 270°，大鋼箍在 0°、45°、90°…
export const ORIGIN = { x: 0, y: -140, z: -132 };       // 要跟 stations.json 的 origin 一致：環面（模型 y = 0）離建地地面 140 m、圓心在廣場正上方
export const TUBE = { r: 270, radius: 27 };             // 管中心線的半徑、管子的半徑（量原檔）
export const WALK = { min: 253, max: 294 };             // 園地走得到的半徑（草坡是 249.9–296.9，兩邊各留 3 m）
export const SECTIONS = 8;                              // 八道大鋼箍，一段 45°
export const LIFT = { ring: [0, 0], r: 1.6, land: [0, 7] };     // 地台上的光圈、下來的落點（建地座標）
export const LAND = { r: 264, deg: 274 };               // 托上去的落點：這一站正上方那道鋼箍旁邊
export const DOWN = { r: 262, deg: 266, ringR: 1.6 };   // 回地面的光圈：同一道鋼箍的另一側
export const PATH = { ctrlR: 205, ctrlUp: 66, time: 7 };        // 托上去的弧線：先往上拱過管子的內側上緣，再從玻璃罩那一面落進園地
export const DIM = { lamp: 0.06, lampBody: 0.22, garden: 0.24, gardenLit: 0.6, glow: 0.1 };      // 還沒亮的那一段：燈的光剩不到一成、燈面壓到兩成、園地壓到兩成半；亮了的園地是六成再自己加一點光（原色在夜裡的月光下會白成一片）
export const CAM = { clear: 2.5, above: 1.8, dist: 11, pitch: 0.3, inside: 25, near: 4 };      // 人在環裡：鏡頭和人之間的樹不畫（多清 2.5 m）、鏡頭至少比草坡高 1.8 m；剛進環的鏡頭距離和俯角；鏡頭離管中心線最多 25 m（管子半徑 27：試拍 26 m 還看得到，27 m 起鋼箍和玻璃框的白色開始擋，29 m 整個畫面是白的）、拉回來的時候離人至少 4 m
export const HINT = 16;                                 // 走上地台（半徑 16 m）才跳「抬頭看…」的提示。原本是 30 m：隔壁天文台的露台、蛛行機那條引導線（離這裡最近 17.2 m）都在裡面

const rad = (d) => d * Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (u) => u * u * (3 - 2 * u);
export const at = (r, deg) => [r * Math.cos(rad(deg)), r * Math.sin(rad(deg))];      // 環上的位置 → 模型座標 (mx, mz)
export const degOf = (mx, mz) => (Math.atan2(mz, mx) * 180 / Math.PI + 360) % 360;
export const sectionOf = (mx, mz) => Math.floor(degOf(mx, mz) / (360 / SECTIONS)) % SECTIONS;

const kindOf = (name = '') => (/^(生長燈|暖燈帶|信標燈|中樞_窗燈)/.test(name) ? 'lamp' : /^園地_草坡/.test(name) ? 'grass' : /^園地_/.test(name) ? 'tree' : null);

export function setup({ THREE, station, model, plot, pivot, ui, player, camera }) {
  plot.updateWorldMatrix(true, true);
  model.updateWorldMatrix(true, true);
  const base = pivot.position.y;
  const Y0 = base - ORIGIN.y;                 // 模型的 y = 0（環面）離地多高
  // frame：跟著模型，裡面用模型座標。ground：建地座標（地上的東西）
  const frame = new THREE.Group();
  frame.name = '補_環裡的光圈';
  frame.position.copy(model.position);
  frame.scale.copy(model.scale);
  pivot.add(frame);
  const ground = new THREE.Group();
  ground.name = '補_地上的光圈和光的路';
  plot.add(ground);

  // ── 園地的地面高度：把原檔的草坡（零件「園地_草坡」）畫成 1 m 一格的高度表 ──
  const G = 600, HALF = 300;
  const hgt = new Float32Array(G * G).fill(NaN);
  let floorTris = 0, floorCells = 0;
  {
    const inv = model.matrixWorld.clone().invert(), m = new THREE.Matrix4();
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    model.getObjectByName('園地_草坡')?.traverse((o) => {
      if (!o.isMesh) return;
      const pos = o.geometry.getAttribute('position'), idx = o.geometry.index, n = idx ? idx.count : pos.count;
      m.multiplyMatrices(inv, o.matrixWorld);     // 零件座標 → 模型座標（跟整組長出來的動畫無關）
      for (let i = 0; i + 2 < n; i += 3) {
        a.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(m);
        b.fromBufferAttribute(pos, idx ? idx.getX(i + 1) : i + 1).applyMatrix4(m);
        c.fromBufferAttribute(pos, idx ? idx.getX(i + 2) : i + 2).applyMatrix4(m);
        const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
        if (Math.abs(d) < 1e-9) continue;
        floorTris++;
        const x0 = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x) + HALF - 1)), x1 = Math.min(G - 1, Math.ceil(Math.max(a.x, b.x, c.x) + HALF));
        const z0 = Math.max(0, Math.floor(Math.min(a.z, b.z, c.z) + HALF - 1)), z1 = Math.min(G - 1, Math.ceil(Math.max(a.z, b.z, c.z) + HALF));
        for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) {
          const px = ix - HALF + 0.5, pz = iz - HALF + 0.5;
          const w1 = ((b.z - c.z) * (px - c.x) + (c.x - b.x) * (pz - c.z)) / d, w2 = ((c.z - a.z) * (px - c.x) + (a.x - c.x) * (pz - c.z)) / d, w3 = 1 - w1 - w2;
          if (w1 < -0.02 || w2 < -0.02 || w3 < -0.02) continue;
          const y = w1 * a.y + w2 * b.y + w3 * c.y, k = iz * G + ix;
          if (Number.isNaN(hgt[k])) { floorCells++; hgt[k] = y; } else if (y > hgt[k]) hgt[k] = y;
        }
      }
    });
  }
  // 模型座標 (mx, mz) 的草坡高度（模型的 y）；不在草坡上回 null
  const floorAt = (mx, mz) => {
    const fx = mx + HALF - 0.5, fz = mz + HALF - 0.5, ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
    let sum = 0, wsum = 0;
    for (const [dx, dz, w] of [[0, 0, (1 - tx) * (1 - tz)], [1, 0, tx * (1 - tz)], [0, 1, (1 - tx) * tz], [1, 1, tx * tz]]) {
      const x = ix + dx, z = iz + dz;
      if (x < 0 || z < 0 || x >= G || z >= G) continue;
      const h = hgt[z * G + x];
      if (!Number.isNaN(h) && w > 0) { sum += h * w; wsum += w; }
    }
    return wsum > 1e-6 ? sum / wsum : null;
  };

  // ── 一段一段亮：燈和園地的材質照「這個點在環的哪一段」決定亮不亮（輪輻和中樞要八段都亮才亮）──
  const U = { lit: { value: new Array(SECTIONS).fill(0) }, all: { value: 0 }, clear: { value: 0 } };
  const patched = [];
  const HEAD = `
varying vec3 vRingW;
uniform float uRingLit[${SECTIONS}];
uniform float uRingAll;
uniform float uRingClear;
float ringLit() {
  float k = mod(atan(vRingW.x, -vRingW.z) / ${(Math.PI * 2 / SECTIONS).toFixed(8)} + ${SECTIONS}.02, ${SECTIONS}.0);
  int i = int(min(k, ${SECTIONS - 1}.5));
  return length(vRingW.xz) < 240.0 ? uRingAll : uRingLit[i];
}`;
  const patch = (mat, kind) => {
    if (mat.userData.ring15) return;
    mat.userData.ring15 = kind;
    patched.push([mat, { obc: mat.onBeforeCompile, key: mat.customProgramCacheKey, fog: mat.fog }]);
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uRingLit = U.lit;
      sh.uniforms.uRingAll = U.all;
      sh.uniforms.uRingClear = U.clear;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vRingW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRingW = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + HEAD);
      if (kind === 'lamp') {
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <color_fragment>', `#include <color_fragment>\nfloat ringL = ringLit();\ndiffuseColor.rgb *= mix(${DIM.lampBody.toFixed(3)}, 1.0, ringL);`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance *= mix(${DIM.lamp.toFixed(3)}, 1.0, ringL);`);
      } else {
        // 樹：人在環裡的時候，鏡頭附近（到人為止再多一點）的樹不畫，不然鏡頭會埋在樹冠裡
        const cut = kind === 'tree' ? '\nif (uRingClear > 0.0 && distance(vRingW, cameraPosition) < uRingClear) discard;' : '';
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <color_fragment>', `#include <color_fragment>${cut}\nfloat ringL = ringLit();\ndiffuseColor.rgb *= mix(${DIM.garden.toFixed(3)}, ${DIM.gardenLit.toFixed(3)}, ringL);`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (${DIM.glow.toFixed(3)} * ringL);`);
      }
    };
    mat.customProgramCacheKey = () => 'ring15-' + kind;
    if (kind === 'lamp') { mat.fog = false; mat.emissiveIntensity = Math.min(mat.emissiveIntensity, 0.8); }   // 燈不被夜霧吃掉；亮度壓在 0.8 以下，不然綠色的生長燈會洗成白色
    mat.needsUpdate = true;
  };
  const kinds = { lamp: 0, grass: 0, tree: 0 };
  model.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      const k = kindOf(m?.name);
      if (!k) continue;
      if (!m.userData.ring15) { m.userData.full = m.emissiveIntensity; kinds[k]++; }
      patch(m, k);
    }
  });

  // ── 光圈和光的路（都是元宇宙班補的）──
  const own = [], geos = [];
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffb648 });
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffc66a, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const pathMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  own.push(ringMat, beamMat, pathMat);
  const ringAt = (parent, x, y, z, r, tall) => {
    const g = new THREE.TorusGeometry(r, 0.09, 8, 40), ring = new THREE.Mesh(g, ringMat);
    const c = new THREE.CylinderGeometry(r, r, 1, 28, 1, true), beam = new THREE.Mesh(c, beamMat);
    c.translate(0, 0.5, 0);
    geos.push(g, c);
    ring.rotation.x = Math.PI / 2;
    beam.scale.y = tall;
    const group = new THREE.Group();
    group.name = '補_光圈';
    group.position.set(x, y, z);
    group.add(ring, beam);
    parent.add(group);
    return group;
  };
  const landM = at(LAND.r, LAND.deg), downM = at(DOWN.r, DOWN.deg);
  const landY = floorAt(landM[0], landM[1]) ?? 0, downY = floorAt(downM[0], downM[1]) ?? 0;
  const toLocalXZ = (mx, mz) => [mx - ORIGIN.x, mz - ORIGIN.z];
  const liftRing = ringAt(ground, LIFT.ring[0], base + 0.1, LIFT.ring[1], LIFT.r, 9);
  const downRing = ringAt(frame, downM[0], downY + 0.1, downM[1], DOWN.ringR, 3);
  // 托上去走的弧線（建地座標＋離地高度）：a 地上、b 環裡、c 往上拱的控制點
  const curveOf = (a, b) => {
    const [bm0, bm1] = [b[0] + ORIGIN.x, b[1] + ORIGIN.z], k = PATH.ctrlR / Math.max(Math.hypot(bm0, bm1), 1e-3);
    const cl = toLocalXZ(bm0 * k, bm1 * k);
    return { a, b, c: [cl[0], cl[1], b[2] + PATH.ctrlUp] };
  };
  const bez = (cv, e, i) => (1 - e) * (1 - e) * cv.a[i] + 2 * (1 - e) * e * cv.c[i] + e * e * cv.b[i];
  const landL = [...toLocalXZ(landM[0], landM[1]), Y0 + landY];
  {
    const cv = curveOf([LIFT.ring[0], LIFT.ring[1], base], landL);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(cv.a[0], cv.a[2], cv.a[1]), new THREE.Vector3(cv.c[0], cv.c[2], cv.c[1]), new THREE.Vector3(cv.b[0], cv.b[2], cv.b[1]));
    const g = new THREE.TubeGeometry(curve, 64, 0.7, 10, false), tube = new THREE.Mesh(g, pathMat);
    tube.name = '補_光的路';
    geos.push(g);
    ground.add(tube);
  }

  // ── 狀態 ──
  const lit = new Array(SECTIONS).fill(false), glow = new Array(SECTIONS).fill(0);
  let count = 0, done = false, allGlow = 0;
  let aboard = false, ride = null, last = null, lastOk = null, lastY = 0;
  let ups = 0, downs = 0, pulled = 0, carried = 0, told = false, toldIn = false;
  const p = new THREE.Vector3(), v = new THREE.Vector3(), c = new THREE.Vector3();
  const head = new THREE.Vector3(), far = new THREE.Vector3();
  let camLifts = 0, camPulls = 0;
  const moveToModel = (mx, mz) => { v.set(mx - ORIGIN.x, 0, mz - ORIGIN.z); plot.localToWorld(v); player.pos.x = v.x; player.pos.z = v.z; };
  const hold = (on) => { station.carry = on; player.unbound = on; };       // 人在天上的時候：腳下高度交給這一站、世界邊界先不擋
  const release = () => { aboard = false; ride = null; hold(false); };
  const startRide = (cv, up) => { ride = { cv, up, u: 0, y: up ? cv.a[2] : cv.b[2] }; hold(true); };
  const paint = (t, dt) => {
    for (let k = 0; k < SECTIONS; k++) {
      glow[k] = lit[k] ? Math.min(1, glow[k] + dt / 1.4) : 0;
      U.lit.value[k] = ease(glow[k]);
    }
    allGlow = done ? Math.min(1, allGlow + dt / 2.2) : 0;
    U.all.value = ease(allGlow);
    beamMat.opacity = 0.22 + 0.08 * Math.sin(t * 2.6);
    pathMat.opacity = 0.08 + 0.04 * Math.sin(t * 1.7);
    liftRing.visible = !aboard && !ride;
    downRing.visible = aboard && !ride;
    U.clear.value = aboard || ride ? player.dist + CAM.clear : 0;
  };
  // 管子的橫切面上，世界座標的一點離管中心線多遠（管壁在 27 m）
  const tubeOff = (w) => {
    c.copy(station.toLocal(w));
    return Math.hypot(Math.hypot(c.x + ORIGIN.x, c.z + ORIGIN.z) - TUBE.r, w.y - Y0);
  };
  // 人在環裡：鏡頭不要退到管壁外面、不要掉到草坡底下（人的鏡頭已經擺好了，主程式先算人、再算站）
  const liftCamera = () => {
    let moved = false;
    head.set(player.pos.x, player.y + 1.7 + player.dist * 0.06, player.pos.z);       // 鏡頭看的那一點（跟 src/player.js 一樣）
    // 一、滾輪拉遠、鏡頭又在人的內側或外側，就會退到管壁外面：外面是鋼箍和玻璃框，整個畫面一片白。
    //     沿著「人 → 鏡頭」這條線拉回管子裡（順著園地的方向拉遠不受影響：管子彎得很慢）
    if (tubeOff(camera.position) > CAM.inside) {
      far.copy(camera.position);
      let lo = Math.min(1, CAM.near / Math.max(0.01, far.distanceTo(head))), hi = 1;
      for (let i = 0; i < 10; i++) {
        const mid = (lo + hi) / 2;
        camera.position.lerpVectors(head, far, mid);
        if (tubeOff(camera.position) > CAM.inside) hi = mid; else lo = mid;
      }
      camera.position.lerpVectors(head, far, lo);
      moved = true; camPulls++;
    }
    // 二、鏡頭掉到草坡底下：抬上來
    c.copy(station.toLocal(camera.position));
    const f = floorAt(c.x + ORIGIN.x, c.z + ORIGIN.z);
    if (f != null && camera.position.y < Y0 + f + CAM.above) { camera.position.y = Y0 + f + CAM.above; moved = true; camLifts++; }
    if (!moved) return;
    camera.lookAt(head);
    U.clear.value = camera.position.distanceTo(head) + CAM.clear;      // 樹要清到哪裡，照鏡頭真的離人多遠算
  };
  paint(0, 0);

  return {
    keep: true,                 // 掛在天上、整個世界都看得到：手機載入的站超過上限時不要把它收掉
    total: SECTIONS,
    get count() { return count; },
    get done() { return done; },
    get state() { return lit.map((b) => (b ? 1 : 0)).join(''); },
    get aboard() { return aboard; },
    get riding() { return !!ride; },
    get ups() { return ups; },
    get downs() { return downs; },
    get pulled() { return pulled; },
    get carried() { return carried; },
    get holding() { return [station.carry, !!player.unbound]; },
    get glow() { return U.lit.value.map((n) => +n.toFixed(2)); },
    get allGlow() { return +U.all.value.toFixed(2); },
    get ringsShown() { return [liftRing.visible, downRing.visible]; },
    alt: +Y0.toFixed(2),
    get camLifts() { return camLifts; },
    get camPulls() { return camPulls; },
    get told() { return told; },
    hint: HINT,
    // 檢查用：鏡頭現在離管中心線多遠
    camOff() { return +tubeOff(camera.position).toFixed(2); },
    get clear() { return +U.clear.value.toFixed(2); },
    parts: { floorTris, floorCells, lamps: kinds.lamp, grass: kinds.grass, trees: kinds.tree, patched: patched.length },
    lift: LIFT, land: LAND, down: DOWN, walk: WALK, tube: TUBE, origin: ORIGIN, dim: DIM, cam: CAM,
    // 檢查用：鏡頭現在比它腳下的草坡高多少（不在草坡上回 null）
    camAbove() {
      c.copy(station.toLocal(camera.position));
      const f = floorAt(c.x + ORIGIN.x, c.z + ORIGIN.z);
      return f == null ? null : +(camera.position.y - Y0 - f).toFixed(2);
    },
    landY: +landY.toFixed(2), downY: +downY.toFixed(2),
    floorAt: (mx, mz) => { const f = floorAt(mx, mz); return f == null ? null : +f.toFixed(2); },
    // 檢查用：托上去的弧線上的一點（e 從 0 到 1）：[離圓心多遠, 離地多高]
    pathAt(e) {
      const cv = curveOf([LIFT.ring[0], LIFT.ring[1], base], landL);
      return [+Math.hypot(bez(cv, e, 0) + ORIGIN.x, bez(cv, e, 1) + ORIGIN.z).toFixed(2), +bez(cv, e, 2).toFixed(2)];
    },
    // 檢查用：人現在在環上的哪裡 [半徑, 方位角, 第幾段]
    where() {
      const l = station.toLocal(player.pos), mx = l.x + ORIGIN.x, mz = l.z + ORIGIN.z;
      return [+Math.hypot(mx, mz).toFixed(2), +degOf(mx, mz).toFixed(2), sectionOf(mx, mz)];
    },

    // 腳下多高。人在環裡的時候不管走到哪（離建地幾百公尺）都由這一站算：station.carry
    heightAt(lx, lz) {
      if (ride) return ride.y;
      if (!aboard) return 0;
      const f = floorAt(lx + ORIGIN.x, lz + ORIGIN.z);
      if (f != null) lastY = Y0 + f;
      return lastY;
    },

    onInteract() {
      if (done) return '八段都亮了，整圈環和中樞的燈都開著。要下去：回到這一站正上方那道大鋼箍，走進園地裡的光圈；要再上來，地台中央有一圈光。';
      if (count > 0) return `軌道溫室環亮了 ${count} / ${SECTIONS} 段。走進地台中央的光圈上去，沿著園地繼續走，走進還暗著的那一段它就亮。`;
      return '這一圈溫室掛在城市上空 140 m，圓心在起點廣場的正上方。走進地台中央那一圈琥珀色的光，光會把你托進環裡；在環裡沿著園地走，每走進一段（兩道大鋼箍之間），那一段的燈就亮，一圈八段。';
    },

    update(dt, t) {
      p.copy(station.toLocal(player.pos));
      let mx = p.x + ORIGIN.x, mz = p.z + ORIGIN.z;
      const jumped = last && Math.hypot(mx - last[0], mz - last[1]) > 7;       // 被搬走了（搭車、站單、換站）
      if ((aboard || ride) && (player.locked || jumped)) { release(); carried++; }
      else if (ride) {
        ride.u = Math.min(1, ride.u + dt / PATH.time);
        const e = ease(ride.up ? ride.u : 1 - ride.u), cv = ride.cv;
        const lx = bez(cv, e, 0), lz = bez(cv, e, 1);
        ride.y = bez(cv, e, 2);
        mx = lx + ORIGIN.x; mz = lz + ORIGIN.z;
        moveToModel(mx, mz);
        if (ride.u >= 1) {
          if (ride.up) {
            aboard = true; ups++; ride = null;
            lastOk = [mx, mz]; lastY = cv.b[2];
            // 剛進環：鏡頭拉近一點，朝順時針的方向看（沿著園地往前）
            const a = rad(degOf(mx, mz));
            player.yaw = Math.atan2(-Math.cos(a), -Math.sin(a)); player.pitch = CAM.pitch; player.dist = Math.min(player.dist, CAM.dist);
            if (!toldIn) { toldIn = true; ui.toast('你在軌道溫室環裡了。沿著園地往前走，每走進一段（兩道大鋼箍之間），那一段的燈就亮；一圈八段。要下去：鋼箍另一側的光圈', 7000); }
          } else { release(); downs++; }
        }
      } else if (aboard) {
        const r = Math.hypot(mx, mz);
        if (r < WALK.min || r > WALK.max || floorAt(mx, mz) == null) {
          if (r > 1) { const k = clamp(r, WALK.min + 0.1, WALK.max - 0.1) / r; mx *= k; mz *= k; }
          if (floorAt(mx, mz) == null && lastOk) [mx, mz] = lastOk;
          moveToModel(mx, mz); pulled++;
        } else lastOk = [mx, mz];
        const s = sectionOf(mx, mz);
        if (!lit[s]) {
          lit[s] = true; count++;
          if (count === SECTIONS) { done = true; ui.toast('八段都亮了：整圈環、輪輻和中樞的燈都開了。回地面的光圈在這一站正上方那道鋼箍旁邊（再往前一段）', 6400); }
          else if (count > 1) ui.toast(`這一段亮了（${count} / ${SECTIONS}）`, 2600);
        }
        if (Math.hypot(mx - downM[0], mz - downM[1]) < DOWN.ringR) {
          startRide(curveOf([LIFT.land[0], LIFT.land[1], 0], [...toLocalXZ(mx, mz), lastY]), false);
        }
      } else {
        if (Math.hypot(p.x - LIFT.ring[0], p.z - LIFT.ring[1]) < LIFT.r) {
          startRide(curveOf([p.x, p.z, 0], landL), true);
        } else if (!told && !done && Math.hypot(p.x, p.z) < HINT) {
          told = true;
          ui.toast('抬頭看：軌道溫室環繞在城市上空一整圈。走進地台中央那一圈琥珀色的光，光會把你托進環裡', 6400);
        }
      }
      last = [mx, mz];
      paint(t, dt);
      if (aboard && !ride) liftCamera();
    },

    dispose() {
      release();
      for (const [m, old] of patched) {
        m.onBeforeCompile = old.obc; m.customProgramCacheKey = old.key; m.fog = old.fog;
        if (m.userData.full != null) m.emissiveIntensity = m.userData.full;
        delete m.userData.ring15; m.needsUpdate = true;
      }
      pivot.remove(frame); plot.remove(ground);
      geos.forEach((g) => g.dispose()); own.forEach((m) => m.dispose());
    },
  };
}
