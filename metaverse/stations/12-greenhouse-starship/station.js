// 第 12 站 · 溫室星艦花園
// 玩法：玻璃罩裡 18 座水耕塔的燈還沒亮。走上斜坡到碼頭，往裡走到登船航廈旁邊的光圈，光會把你托進玻璃登船廊橋；
//       沿著廊橋走到底就進了玻璃罩裡的花園。走到哪一座水耕塔旁邊，那座塔的燈就亮。
//       18 座都亮了，星艦船身的燈帶從船尾一路亮到船頭，艦橋和船頭的觀景窗也亮起來。
//       要下船，走回廊橋靠航廈那一頭的光圈，就會被放回碼頭。
// 模型來自 3D 建築班〈13_星艦工坊_溫室星艦花園〉：停在港口的溫室星艦（銀白船身、大玻璃罩、罩裡的水耕塔和樹）、
//       玻璃登船廊橋和它的方盒子航廈、碼頭、欄杆、燈柱、花台、雙層環形雨棚。
// 元宇宙班改的：原檔的碼頭是一塊 290 × 152 m 的大板，放不進兩格，照原本的位置、高度和材質切成 98.6 × 42 m 的八邊形
//               （靠船那一側的邊照原樣，連那一段斜的；用 tools/slab-clip.mjs 切的），欄杆和燈柱跟著切掉超出去的兩頭；
//               水耕塔的燈、船身的燈帶、艦橋和船頭的觀景窗原本一直亮，這裡先調暗，玩了才亮；
//               整組轉了 90 度，船頭朝廣場（原圖的鏡頭也是從船頭這一側看的）。
// 元宇宙班補的：船底下的一片水面（原檔沒有水，說明寫水面是互動頁自己鋪的）；從地面上碼頭的斜坡道；
//               登船、下船的兩個光圈和光柱；還沒亮的水耕塔腳下的光環、亮了以後塔頂的光暈。
// 座標：玩法用「模型座標」算（船身沿著 x，船頭在 +x；碼頭在 +z 那一側；水面是 y = 0）。
//       建地座標：lx = ORIGIN.z − mz，lz = mx − ORIGIN.x。
import { terrainHeight } from './terrain.js';

export const ORIGIN = { x: 10, y: -0.05, z: 22 };     // 要跟 stations.json 的 origin 一致（rotY 是 -90）
const RAISE = -ORIGIN.y;                               // 整組抬高幾公尺（水面在世界的地面上 5 cm）
// 切過的碼頭（跟 tools/slab-clip.mjs 的 --poly 一樣）和它的頂面高度
export const PIER = [[-43.3, 17.5], [-7.3, 17.5], [55.3, 32.71], [55.3, 51.5], [46, 50.5], [27, 59], [-24, 59.5], [-43.3, 47]];
export const PIER_Y = 2;
// 補的水面的外框（靠碼頭那一邊往碼頭底下塞 0.6 m）
export const WATER = [[-52, 17.5], [-43.2, 17.5], [-43.2, 18.1], [-7.4, 18.1], [52, 32.5], [52, -10], [30, -16], [10, -21], [-10, -24.5], [-52, -24.5]];
// 補的斜坡道：從地面（a）斜上碼頭（b）
export const RAMP = { a: [61.6, 23.6], b: [54.9, 36.4], half: 1.6 };
// 玻璃登船廊橋：中線的兩頭（s 在航廈裡、e 在船邊）、裡面的地板高度、能走的範圍
export const TUBE = { s: [-32.43, 42.99], e: [12.65, 14.36], floor: 5.91, t0: 5.2, t1: 58, half: 1.0, lift0: 47, lift1: 54.5 };
const TLEN = Math.hypot(TUBE.e[0] - TUBE.s[0], TUBE.e[1] - TUBE.s[1]);
const U = [(TUBE.e[0] - TUBE.s[0]) / TLEN, (TUBE.e[1] - TUBE.s[1]) / TLEN], N = [-U[1], U[0]];
// 廊橋上的一點：沿中線走 t 公尺、往旁邊偏 d 公尺
export const tubePoint = (t, d = 0) => [TUBE.s[0] + U[0] * t + N[0] * d, TUBE.s[1] + U[1] * t + N[1] * d];
const tubeCoord = (mx, mz) => { const x = mx - TUBE.s[0], z = mz - TUBE.s[1]; return [x * U[0] + z * U[1], x * N[0] + z * N[1]]; };
// 登船：碼頭上的光圈、飄進廊橋的落點、廊橋裡下船的光圈、放回碼頭的落點
export const BOARD = { ring: tubePoint(8, 3.5), r: 1.4, into: tubePoint(9.5), exit: tubePoint(6.3), exitR: 1.0, land: tubePoint(8, 6.6) };
const RIDE_T = 1.5;                                    // 飄一趟幾秒
// 18 座水耕塔：中心 x、z 和塔頂的燈多高（從原模型量的）
export const TOWERS = [
  [-24, 0, 18.3], [-18.5, 6.5, 19.0], [-18.5, -6.5, 19.0], [-13, 0, 20.3], [-7.5, 7.5, 20.0], [-7.5, -7.5, 20.0],
  [-2, 0, 20.3], [3.5, 7.5, 19.3], [3.5, -7.5, 19.3], [9, 0, 20.3], [14.5, 6.8, 17.7], [14.5, -6.8, 17.7],
  [20, 0, 17.8], [25, 5, 15.3], [25, -5, 15.3], [30, 0, 14.2], [34.5, 2.4, 11.7], [34.5, -2.4, 11.7],
];
const TOWER_R = 3.4;                                   // 走到離塔心多近算「到塔旁邊」
const GARDEN = [6, 0];                                 // 花園的中心（人走出地板的時候往這裡拉回來）
const DIM = 0.05;                                      // 還沒亮的燈剩幾成
const LAMP_GAIN = 2.6;                                 // 塔燈亮起來的倍數（原檔的發光強度是 3）
const SWEEP_T = 5;                                     // 船身的燈帶從船尾亮到船頭幾秒
const SWEEP = { from: -46, to: 48, soft: 8 };          // 亮的前緣從哪掃到哪、前緣多寬

const inside = (poly, x, z) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
};
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const ease = (k) => k * k * (3 - 2 * k);
const RAMP_D = [RAMP.b[0] - RAMP.a[0], RAMP.b[1] - RAMP.a[1]], RAMP_LEN = Math.hypot(RAMP_D[0], RAMP_D[1]);

// 模型座標 (mx, mz) 的地面高度（世界的地面是 0）：碼頭上是碼頭、水上是水面、斜坡道上是斜坡道
export function groundAt(mx, mz) {
  let y = inside(PIER, mx, mz) ? PIER_Y + RAISE : inside(WATER, mx, mz) ? RAISE : 0;
  const x = mx - RAMP.a[0], z = mz - RAMP.a[1];
  const s = (x * RAMP_D[0] + z * RAMP_D[1]) / (RAMP_LEN * RAMP_LEN), side = Math.abs(x * RAMP_D[1] - z * RAMP_D[0]) / RAMP_LEN;
  if (s >= 0 && s <= 1 && side <= RAMP.half) y = Math.max(y, s * (PIER_Y + RAISE));
  return y;
}
// 廊橋靠船那一頭的地板慢慢接到花園地板的高度
const EDGE_Y = terrainHeight(...tubePoint(57)) ?? 6.6;
const tubeY = (t) => TUBE.floor + (EDGE_Y - TUBE.floor) * ease(clamp((t - TUBE.lift0) / (TUBE.lift1 - TUBE.lift0), 0, 1));
// 上了船以後腳下多高（模型座標的 y）：花園地板查高度圖、廊橋裡是廊橋的地板；兩個都不是就回 null
export function deckAt(mx, mz) {
  const h = terrainHeight(mx, mz);
  if (h !== null) return h;
  const [t, d] = tubeCoord(mx, mz);
  if (t >= TUBE.t0 - 0.3 && t <= TUBE.t1 && Math.abs(d) <= TUBE.half + 0.25) return tubeY(t);
  return null;
}
// 上了船以後走出去了：拉回最近的「廊橋裡」或「花園地板上」
export function backOnDeck(mx, mz) {
  const found = [];
  const [t, d] = tubeCoord(mx, mz);
  if (t > TUBE.t0 - 4 && t < TUBE.t1 + 2) found.push(tubePoint(clamp(t, TUBE.t0, TUBE.t1 - 0.5), clamp(d, -TUBE.half, TUBE.half)));
  let lo = 0, hi = 1;
  for (let i = 0; i < 14; i++) {
    const k = (lo + hi) / 2;
    if (terrainHeight(GARDEN[0] + (mx - GARDEN[0]) * k, GARDEN[1] + (mz - GARDEN[1]) * k) !== null) lo = k; else hi = k;
  }
  found.push([GARDEN[0] + (mx - GARDEN[0]) * lo * 0.985, GARDEN[1] + (mz - GARDEN[1]) * lo * 0.985]);
  return found.sort((a, b) => Math.hypot(a[0] - mx, a[1] - mz) - Math.hypot(b[0] - mx, b[1] - mz))[0];
}

export function setup({ THREE, station, model, plot, pivot, world, ui, player }) {
  plot.updateWorldMatrix(true, true);
  model.updateWorldMatrix(true, true);
  // frame 裡面用的就是模型座標
  const frame = new THREE.Group();
  frame.position.copy(model.position);
  frame.scale.copy(model.scale);
  pivot.add(frame);
  frame.updateWorldMatrix(true, false);
  const toModel = model.matrixWorld.clone().invert();

  const mats = new Map();
  model.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m && !mats.has(m.name)) mats.set(m.name, m); });
  const own = [], geos = [];                         // 這一站自己做的材質和形狀，離站的時候丟掉
  const glowAt = (x, y, z, color, size) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: world.glow, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.position.set(x, y, z);
    s.scale.setScalar(size);
    s.userData.size = size;
    frame.add(s);
    own.push(s.material);
    return s;
  };
  const meshesOf = (name) => { const list = [], node = model.getObjectByName(name); if (node) node.traverse((o) => { if (o.isMesh && o.material) list.push(o); }); return list; };
  // 一個零件每個頂點在模型座標的哪裡
  const modelPoints = (o) => {
    const a = o.geometry.getAttribute('position'), m4 = new THREE.Matrix4().multiplyMatrices(toModel, o.matrixWorld), v = new THREE.Vector3(), out = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m4); out.set([v.x, v.y, v.z], i * 3); }
    return out;
  };

  // ── 補的水面 ──
  const waterMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(0.05, 0.09, 0.22).multiplyScalar(0.85), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  waterMat.name = '補_水面';
  waterMat.emissive = waterMat.color.clone();
  waterMat.emissiveIntensity = 0.12;
  const waterGeo = new THREE.BufferGeometry();
  {
    const faces = THREE.ShapeUtils.triangulateShape(WATER.map(([x, z]) => new THREE.Vector2(x, z)), []);
    const pos = new Float32Array(WATER.length * 3), idx = [];
    WATER.forEach(([x, z], i) => pos.set([x, 0, z], i * 3));
    for (const [a, b, c] of faces) {                 // 每個三角面都排成「正面朝上」
      const ux = WATER[b][0] - WATER[a][0], uz = WATER[b][1] - WATER[a][1], vx = WATER[c][0] - WATER[a][0], vz = WATER[c][1] - WATER[a][1];
      if (uz * vx - ux * vz >= 0) idx.push(a, b, c); else idx.push(a, c, b);
    }
    waterGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    waterGeo.setIndex(idx);
    waterGeo.computeVertexNormals();
  }
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.name = '補_水面';
  frame.add(water);
  own.push(waterMat); geos.push(waterGeo);

  // ── 補的斜坡道：一塊斜板，兩邊各一條矮邊 ──
  const paveSrc = mats.get('碼頭_鋪面'), kerbSrc = mats.get('框_白');
  const paveMat = paveSrc ? paveSrc.clone() : new THREE.MeshStandardMaterial({ color: new THREE.Color(0.56, 0.55, 0.6), roughness: 0.25 });
  paveMat.name = '補_斜坡道';
  const kerbMat = kerbSrc ? kerbSrc.clone() : paveMat;
  kerbMat.name = '補_斜坡道邊';
  own.push(paveMat); if (kerbMat !== paveMat) own.push(kerbMat);
  const rise = PIER_Y + RAISE, slope = Math.hypot(RAMP_LEN, rise);
  const ramp = new THREE.Group();
  ramp.name = '補_斜坡道';
  ramp.position.set((RAMP.a[0] + RAMP.b[0]) / 2, (PIER_Y - RAISE) / 2, (RAMP.a[1] + RAMP.b[1]) / 2);
  ramp.rotation.y = Math.atan2(-RAMP_D[0], -RAMP_D[1]);        // 這一組的 +z 朝下坡（b → a）
  {
    const slabGeo = new THREE.BoxGeometry(RAMP.half * 2, 0.16, slope), kerbGeo = new THREE.BoxGeometry(0.14, 0.14, slope);
    geos.push(slabGeo, kerbGeo);
    const tilt = new THREE.Group();
    tilt.rotation.x = Math.atan2(rise, RAMP_LEN);
    const slab = new THREE.Mesh(slabGeo, paveMat);
    slab.position.y = -0.08;
    tilt.add(slab);
    for (const side of [-1, 1]) { const k = new THREE.Mesh(kerbGeo, kerbMat); k.position.set(side * (RAMP.half - 0.07), 0.07, 0); tilt.add(k); }
    ramp.add(tilt);
  }
  frame.add(ramp);

  // ── 登船、下船的光圈 ──
  // 碼頭和花園地板都接近白色，疊加發亮的光點在上面看不到，所以光圈用琥珀色的實心環，再加一根半透明的光柱
  const AMBER = 0xff9a2e;
  const ringMat = new THREE.MeshBasicMaterial({ color: AMBER });
  ringMat.name = '補_光圈';
  const beamMat = new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false });
  beamMat.name = '補_光柱';
  own.push(ringMat, beamMat);
  const ringAt = (x, y, z, r, tall) => {
    const g = new THREE.TorusGeometry(r, 0.08, 8, 40), ring = new THREE.Mesh(g, ringMat);
    const c = new THREE.CylinderGeometry(r, r, tall, 32, 1, true), beam = new THREE.Mesh(c, beamMat);
    geos.push(g, c);
    ring.rotation.x = Math.PI / 2;
    beam.position.y = tall / 2;
    const group = new THREE.Group();
    group.name = '補_光圈';
    group.position.set(x, y, z);
    group.add(ring, beam);
    frame.add(group);
    return group;
  };
  const boardRing = ringAt(BOARD.ring[0], PIER_Y + 0.16, BOARD.ring[1], BOARD.r, 6);
  const exitRing = ringAt(BOARD.exit[0], TUBE.floor + 0.12, BOARD.exit[1], BOARD.exitR - 0.15, 2.3);

  // ── 水耕塔的燈：整顆燈是一個零件一種材質，所以換成「看頂點顏色」的材質，一座塔一座塔地改顏色 ──
  const lamp = { meshes: [], lists: TOWERS.map(() => []), verts: 0 };
  for (const o of meshesOf('水耕塔_燈')) {
    const pts = modelPoints(o), n = pts.length / 3, g = o.geometry.clone(), col = new Float32Array(n * 3);
    const src = o.material, full = src.emissive.clone().multiplyScalar(src.emissiveIntensity * LAMP_GAIN / 3);
    const at = lamp.meshes.length;
    for (let i = 0; i < n; i++) {
      let best = 0, bd = Infinity;
      TOWERS.forEach(([tx, tz], k) => { const d = Math.hypot(pts[i * 3] - tx, pts[i * 3 + 2] - tz); if (d < bd) { bd = d; best = k; } });
      lamp.lists[best].push([at, i]);
      col.set([full.r * DIM, full.g * DIM, full.b * DIM], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.MeshBasicMaterial({ vertexColors: true });
    m.name = '水耕_燈_星艦花園';
    o.userData.src = o.material; o.userData.srcGeo = o.geometry;
    o.material = m; o.geometry = g;
    lamp.meshes.push({ o, col: g.getAttribute('color'), full });
    lamp.verts += n;
    own.push(m); geos.push(g);
  }
  const lampK = TOWERS.map(() => 0);
  const paintLamp = (k) => {
    const e = DIM + (1 - DIM) * ease(lampK[k]);
    for (const [at, i] of lamp.lists[k]) { const { col, full } = lamp.meshes[at]; col.setXYZ(i, full.r * e, full.g * e, full.b * e); }
    for (const { col } of lamp.meshes) col.needsUpdate = true;
  };
  // 還沒亮的塔：腳下一圈琥珀色的環（走進環裡，那座塔就亮）
  const markMat = new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.8 });
  markMat.name = '補_塔腳下的環';
  const markGeo = new THREE.TorusGeometry(TOWER_R - 0.25, 0.06, 6, 48);
  own.push(markMat); geos.push(markGeo);
  const marks = TOWERS.map(([x, z]) => {
    const m = new THREE.Mesh(markGeo, markMat);
    m.rotation.x = Math.PI / 2;
    m.position.set(x, (terrainHeight(x, z) ?? 7.06) + 0.1, z);
    frame.add(m);
    return m;
  });
  const tops = TOWERS.map(([x, z, y]) => glowAt(x, y + 0.5, z, 0xfff0d0, 6.5)); // 亮了以後塔頂的光暈

  // ── 船身的燈帶：也換成「看頂點顏色」的材質，照 x 從船尾亮到船頭 ──
  const hull = [];
  for (const o of meshesOf('船殼_燈帶')) {
    const pts = modelPoints(o), n = pts.length / 3, g = o.geometry.clone();
    const xs = new Float32Array(n);
    for (let i = 0; i < n; i++) xs[i] = pts[i * 3];
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.MeshBasicMaterial({ vertexColors: true });
    m.name = `${o.material.name}_星艦花園`;
    const full = o.material.emissive.clone().multiplyScalar(o.material.emissiveIntensity);
    o.userData.src = o.material; o.userData.srcGeo = o.geometry;
    o.material = m; o.geometry = g;
    hull.push({ o, xs, col: g.getAttribute('color'), full });
    own.push(m); geos.push(g);
  }
  const paintHull = (power) => {
    const front = SWEEP.from + (SWEEP.to - SWEEP.from) * power;
    for (const { xs, col, full } of hull) {
      for (let i = 0; i < xs.length; i++) {
        const e = DIM + (1 - DIM) * ease(clamp((front - xs[i]) / SWEEP.soft, 0, 1));
        col.setXYZ(i, full.r * e, full.g * e, full.b * e);
      }
      col.needsUpdate = true;
    }
  };
  // ── 艦橋的窗和引擎環、船頭的觀景窗：各用自己的一份材質，調發光強度 ──
  const dimmable = (name, pick) => {
    const list = [];
    for (const o of meshesOf(name)) {
      if (!pick.test(o.material.name)) continue;
      const m = o.material.clone();
      m.name = `${o.material.name}_星艦花園`;
      m.userData.full = o.material.emissiveIntensity;
      o.userData.src = o.material;
      o.material = m;
      list.push({ o, m });
      own.push(m);
    }
    return list;
  };
  const bridge = dimmable('艦橋', /^(觀景窗|燈帶_青)$/), bow = dimmable('觀景窗', /^觀景窗$/);
  const bridgeGlow = glowAt(-35.5, 12.5, 0, 0xffc890, 16), bowGlow = glowAt(36, 5.4, 0, 0xffc890, 12);

  const TOTAL = TOWERS.length;
  const on = TOWERS.map(() => false);
  let lit = 0, done = false, power = 0, painted = -1, aboard = false, ride = null, last = null, deckY = TUBE.floor;
  let told = false, toldTube = false, toldGarden = false, boards = 0, leaves = 0, pulled = 0;
  const p = new THREE.Vector3(), v = new THREE.Vector3();
  const moveTo = (mx, mz) => {                       // 把人放到模型座標的 (mx, mz)
    v.set(ORIGIN.z - mz, 0, mx - ORIGIN.x);
    plot.localToWorld(v);
    player.pos.x = v.x; player.pos.z = v.z;
  };
  const light = (k) => {
    on[k] = true; lit++;
    if (lit === TOTAL) { done = true; ui.toast('18 座水耕塔的燈都亮了。星艦船身的燈帶從船尾一路亮到船頭', 5600); }
    else if (lit === 1) ui.toast(`第一座水耕塔的燈亮了（1 / ${TOTAL}）。腳下有一圈琥珀色光環的塔就是還沒亮的`, 4200);
    else ui.toast(`水耕塔的燈亮了 ${lit} / ${TOTAL}`, 1800);
  };
  const paint = (t) => {
    for (let k = 0; k < TOTAL; k++) {
      marks[k].visible = !on[k];
      tops[k].material.opacity = 0.5 * ease(lampK[k]);
    }
    markMat.opacity = 0.62 + 0.25 * Math.sin(t * 2.2);
    beamMat.opacity = 0.26 + 0.08 * Math.sin(t * 2.6);
    boardRing.visible = !aboard && !ride; exitRing.visible = aboard && !ride;
    if (power !== painted) {
      painted = power;
      paintHull(power);
      const a = DIM + (1 - DIM) * ease(clamp(power / 0.3, 0, 1)), b = DIM + (1 - DIM) * ease(clamp((power - 0.7) / 0.3, 0, 1));
      for (const { m } of bridge) m.emissiveIntensity = m.userData.full * a;
      for (const { m } of bow) m.emissiveIntensity = m.userData.full * b;
      bridgeGlow.material.opacity = 0.32 * (a - DIM); bowGlow.material.opacity = 0.3 * (b - DIM);
    }
  };
  for (let k = 0; k < TOTAL; k++) paintLamp(k);
  paint(0);

  return {
    total: TOTAL,
    get lit() { return lit; },
    get done() { return done; },
    get power() { return +power.toFixed(3); },
    get powered() { return done && power >= 1 && lampK.every((k) => k >= 1); },
    get aboard() { return aboard; },
    get riding() { return !!ride; },
    get boards() { return boards; },
    get leaves() { return leaves; },
    get pulled() { return pulled; },
    get state() { return on.map((b) => (b ? 1 : 0)).join(''); },
    get marksShown() { return marks.filter((m) => m.visible).length; },
    get ringsShown() { return [boardRing.visible, exitRing.visible]; },
    // 檢查用：找到幾樣東西、現在亮成什麼樣
    parts: {
      lampMeshes: lamp.meshes.length, lampVerts: lamp.verts, lampPerTower: lamp.lists.map((l) => l.length),
      hull: hull.length, hullVerts: hull.reduce((s, h) => s + h.xs.length, 0), bridge: bridge.length, bow: bow.length,
      waterTris: waterGeo.index.count / 3, ramp: 3, rings: 2, marks: marks.length, pierMat: paveSrc ? 1 : 0, edgeY: EDGE_Y,
    },
    // 某一座塔的燈現在的顏色（紅色那一格），還有船身燈帶在 x 附近的顏色
    lampLevel(k) { const [at, i] = lamp.lists[k][0] || []; return at === undefined ? -1 : +(lamp.meshes[at].col.getX(i) / lamp.meshes[at].full.r).toFixed(2); },
    hullLevel(x) {
      let best = -1, bd = Infinity;
      for (const { xs, col, full } of hull) for (let i = 0; i < xs.length; i++) { const d = Math.abs(xs[i] - x); if (d < bd) { bd = d; best = col.getX(i) / full.r; } }
      return +best.toFixed(2);
    },
    windows() { return { bridge: bridge.map(({ m }) => +(m.emissiveIntensity / (m.userData.full || 1)).toFixed(2)), bow: bow.map(({ m }) => +(m.emissiveIntensity / (m.userData.full || 1)).toFixed(2)) }; },
    towers: TOWERS, origin: ORIGIN, raise: RAISE, board: BOARD, tube: TUBE,
    local: (mx, mz) => [ORIGIN.z - mz, mx - ORIGIN.x],
    tubePoint, groundAt, deckAt,

    // 腳下多高。花園和廊橋在碼頭、水面的上方，所以要記住「人現在在不在船上」：只有從光圈飄上去才算上船
    heightAt(lx, lz) {
      if (ride) return ride.y + RAISE;
      const mx = lz + ORIGIN.x, mz = ORIGIN.z - lx;
      if (aboard) { const h = deckAt(mx, mz); if (h !== null) deckY = h; return deckY + RAISE; }
      return groundAt(mx, mz);
    },

    onInteract() {
      if (done) return '18 座水耕塔的燈都亮了，星艦的燈帶、艦橋和船頭的觀景窗也亮了。要下船，走回廊橋靠航廈那一頭的光圈。';
      if (lit === 0) return '玻璃罩裡 18 座水耕塔的燈還沒亮。走左前方的斜坡道上碼頭，往裡走到登船航廈（方盒子）旁邊的光圈，光會把你托進玻璃廊橋；沿著廊橋走進花園，走到水耕塔旁邊，那座塔的燈就亮。';
      return `水耕塔的燈亮了 ${lit} / ${TOTAL} 座。腳下有一圈琥珀色光環的塔就是還沒亮的；上船的光圈在登船航廈旁邊。`;
    },

    update(dt, t) {
      p.copy(station.toLocal(player.pos));
      let mx = p.z + ORIGIN.x, mz = ORIGIN.z - p.x;
      const jumped = last && Math.hypot(mx - last[0], mz - last[1]) > 7;       // 被搬走了（搭車、站單、換站）
      if (player.locked || jumped) { ride = null; aboard = false; }
      else if (ride) {
        ride.u = Math.min(1, ride.u + dt / RIDE_T);
        const e = ease(ride.u);
        mx = ride.from[0] + (ride.to[0] - ride.from[0]) * e; mz = ride.from[2] + (ride.to[2] - ride.from[2]) * e;
        ride.y = ride.from[1] + (ride.to[1] - ride.from[1]) * e + Math.sin(Math.PI * ride.u) * 0.35;
        moveTo(mx, mz);
        if (ride.u >= 1) {
          aboard = ride.up; ride = null;
          if (aboard) {
            boards++; deckY = TUBE.floor;
            if (!toldTube) { toldTube = true; ui.toast('你在玻璃登船廊橋裡了。往前走到底，就是玻璃罩裡的花園', 4600); }
          } else leaves++;
        }
      } else if (aboard) {
        if (deckAt(mx, mz) === null) { [mx, mz] = backOnDeck(mx, mz); moveTo(mx, mz); pulled++; }
        if (Math.hypot(mx - BOARD.exit[0], mz - BOARD.exit[1]) < BOARD.exitR) {
          ride = { up: false, u: 0, from: [mx, TUBE.floor, mz], to: [BOARD.land[0], PIER_Y, BOARD.land[1]], y: TUBE.floor };
        } else {
          if (!toldGarden && terrainHeight(mx, mz) !== null) { toldGarden = true; if (!done) ui.toast('這裡是玻璃罩裡的花園。走到水耕塔旁邊，那座塔的燈就會亮；腳下有一圈琥珀色光環的就是還沒亮的', 5200); }
          for (let k = 0; k < TOTAL; k++) if (!on[k] && Math.hypot(mx - TOWERS[k][0], mz - TOWERS[k][1]) <= TOWER_R) light(k);
        }
      } else {
        if (Math.hypot(mx - BOARD.ring[0], mz - BOARD.ring[1]) < BOARD.r) {
          ride = { up: true, u: 0, from: [mx, PIER_Y, mz], to: [BOARD.into[0], TUBE.floor, BOARD.into[1]], y: PIER_Y };
        } else if (!told && !done && Math.abs(p.x) < 44 && p.z < 56 && p.z > -56) {
          told = true;
          ui.toast('玻璃罩裡 18 座水耕塔的燈還沒亮。走斜坡道上碼頭，往裡走到登船航廈旁邊的光圈，就能進廊橋上船', 6400);
        }
      }
      last = [mx, mz];

      for (let k = 0; k < TOTAL; k++) {
        const want = on[k] ? 1 : 0;
        if (lampK[k] !== want) { lampK[k] = Math.min(want, lampK[k] + dt / 0.7); paintLamp(k); }
      }
      if (done && power < 1) power = Math.min(1, power + dt / SWEEP_T);
      paint(t);
    },

    dispose() {
      // 改過的要還回去：塔燈和船身燈帶的材質和形狀、艦橋和船頭的窗
      for (const { o } of [...lamp.meshes, ...hull]) if (o.userData.src) { o.material = o.userData.src; o.geometry = o.userData.srcGeo; delete o.userData.src; delete o.userData.srcGeo; }
      for (const { o } of [...bridge, ...bow]) if (o.userData.src) { o.material = o.userData.src; delete o.userData.src; }
      pivot.remove(frame);
      for (const g of geos) g.dispose();
      for (const m of own) m.dispose();
    },
  };
}
