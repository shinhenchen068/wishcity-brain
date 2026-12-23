// 第 20 站 · 新形態機械科技工坊
// 玩法：工坊的捲門關著，裡面沒開燈。
//   1. 走進捲門前面那一圈光：23 片門片一片一片往上捲，捲到門楣後面，最後只留最下面 4 片掛在門楣下（跟原檔「開」的姿勢一樣）。
//   2. 門開了才進得去（大廳的牆會擋人，只有門洞能過）。大廳是空心的：走到哪一道鋸齒天窗底下，那一道就亮，一共五道。
//   3. 右邊的圓形測試場：走上去，沿著地上的白圈走一圈，白圈一段一段亮（8 段）；走完，圓牆外的 10 支紫色短柱亮。
//   4. 左前屋角的吊臂：走進吊鉤正下方那一圈光，吊鉤放下來。
//   5. 八件都做了（捲門、五道天窗、白圈、吊鉤），18 扇窗透出光。
// 來源：3D 建築班〈21_新形態機械科技工坊〉的 21_mechlab.glb，1:1，零件沒改。
// 原檔的做法：捲門是獨立零件，有「關」「開」兩個姿勢（`關_捲門`、`開_捲門`），沒有動畫。
// 元宇宙班做的：把「開」藏起來，讓「關」那一片往上移 4.75 m，移過門楣的門片不畫（中間的過程是補的；移到底跟原檔的「開」一樣）。
//   天窗玻璃（一個零件）照 x 拆成五道、白圈（一個零件）照角度拆成 8 段，才能各自亮；零件檔沒有改。
//   牆（一個零件）拆出朝大廳裡面的四面，另外給一個材質：沒開燈的時候內牆和地板是暗的，亮一道天窗亮一分。
//   吊鉤放下來（吊索拉長）、大廳裡一盞燈、牆擋人、窗和短柱會亮、地上的光圈，都是元宇宙班補的。
// 座標：模型座標就是原檔的——大廳中心在 (0, 0)、正面（捲門）朝 +z、測試場在右邊 (23.5, 1)、吊臂在左前屋角。
//   建地座標 = 模型座標 − ORIGIN（沒有轉），+z 朝起點廣場。

export const ORIGIN = { x: 6, y: 0, z: 0 };               // 要跟 stations.json 的 origin 一致
export const toModel = (lx, lz) => [lx + ORIGIN.x, lz + ORIGIN.z];
export const toPlot = (mx, mz) => [mx - ORIGIN.x, mz - ORIGIN.z];

// 大廳（原檔量的）：外牆半寬 15 × 10、牆厚 0.35、地板頂 0.08
export const HALL = { x: 15, z: 10, wall: 0.35, floorTop: 0.08, top: 12.35 };
// 捲門：門洞半寬 4（導軌內 3.88）、高 5.75；門片 23 片、每片 0.25 m；開到底往上移 4.75 m，留 4 片
export const DOOR = { half: 4, clear: 3.88, top: 5.75, slat: 0.25, slats: 23, lift: 4.75, keep: 4, ring: [0, 12.6], sec: 3.2, passAt: 2.4 };
// 五道鋸齒天窗：每道 6 m 寬，從左到右
export const BAYS = [0, 1, 2, 3, 4].map((k) => ({ name: `第 ${k + 1} 道天窗`, x0: -15 + 6 * k, x1: -9 + 6 * k }));
// 測試場：圓心、地面半徑 7.1（高 1.51）、圓牆外半徑 7.5（頂 2.2）、白圈半徑 4.5–4.8；接台 x 15–23.5、z −4–6、頂 1.5
export const FIELD = { c: [23.5, 1], floorR: 7.1, floorY: 1.51, wallR: 7.5, wallTop: 2.2, lineR: 4.65, band: [3.4, 6.0], arcs: 8, deck: { x0: 15, x1: 23.5, z0: -4, z1: 6, top: 1.5 } };
// 吊臂：吊索頂 15.18、吊鉤底 12.7；放下來以後吊鉤底離地台 2.6 m
export const HOOK = { at: [-18.6, 9], ropeTop: 15.18, ropeLen: 1.28, hookBottom: 12.7, drop: 10.1, ring: [-18.6, 9], sec: 3.0 };
export const ZONE = 1.25;                                 // 離光圈中心多近算走進去
export const BODY = 0.35;                                 // 光子離牆面至少多遠
const AMBER = 0xff9a2e;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (u) => u * u * (3 - 2 * u);

// 人在大廳裡面還是外面（以牆的中線算）
export const zoneOf = (x, z) => (Math.abs(x) < HALL.x - HALL.wall / 2 && Math.abs(z) < HALL.z - HALL.wall / 2 ? 'in' : 'out');
// 人卡在牆的厚度裡（含光子自己的半徑）
const inWall = (x, z) => Math.abs(x) < HALL.x + BODY && Math.abs(z) < HALL.z + BODY
  && !(Math.abs(x) <= HALL.x - HALL.wall - BODY && Math.abs(z) <= HALL.z - HALL.wall - BODY);
const inDoorway = (x, z) => Math.abs(x) <= DOOR.clear - BODY && z > 0;
// 從 a 走到 b 行不行（pass：捲門開得夠高了沒）
export const canMove = (a, b, pass) => {
  if (inWall(b[0], b[1]) && !(pass && inDoorway(b[0], b[1]))) return false;
  if (zoneOf(a[0], a[1]) !== zoneOf(b[0], b[1])) {
    if (!pass) return false;
    const zc = HALL.z - HALL.wall / 2, dz = b[1] - a[1];
    if (Math.abs(dz) < 1e-6) return false;
    const u = (zc - a[1]) / dz, xc = a[0] + (b[0] - a[0]) * u;         // 穿過正面牆的那一點要在門洞裡
    if (!(u >= 0 && u <= 1) || Math.abs(xc) > DOOR.clear - BODY) return false;
  }
  return true;
};

export function setup({ THREE, station, model, plot, pivot, ui, player, camera }) {
  plot.updateWorldMatrix(true, true);
  model.updateWorldMatrix(true, true);
  const base = pivot.position.y;                           // 地台面離地多高
  const padR = station.radius ?? station.data?.plotRadius ?? 28;
  // frame：跟著模型（一起放大），裡面用模型座標
  const frame = new THREE.Group();
  frame.name = '補_光圈、燈和會動的零件';
  frame.position.copy(model.position);
  frame.scale.copy(model.scale);
  pivot.add(frame);
  frame.updateWorldMatrix(true, true);
  const own = [], geos = [];
  const tmpM = new THREE.Matrix4(), q = new THREE.Vector3(), v = new THREE.Vector3();
  const invNow = () => { pivot.updateWorldMatrix(true, true); return model.matrixWorld.clone().invert(); };
  const byName = (n) => model.getObjectByName(n);
  const meshOf = (n) => { const o = byName(n); let m = null; if (o) o.traverse((x) => { if (!m && x.isMesh) m = x; }); return m; };

  // ── 材質：夜裡太白的壓暗 ──
  const matOf = (name) => { let m = null; model.traverse((o) => { if (!m && o.isMesh && o.material && o.material.name === name) m = o.material; }); return m; };
  const toned = [];
  const tone = (name, k, rough) => {
    const m = matOf(name);
    if (m) { toned.push({ m, color: m.color.clone(), roughness: m.roughness }); if (k !== 1) m.color.multiplyScalar(k); if (rough) m.roughness = rough; }
    return m;
  };
  tone('淺色混凝土', 0.6, 0.85);
  tone('大廳地板', 0.4, 0.85);                           // 光子自己帶的燈照在淺色地板上會白成一片
  tone('測試場地面', 0.8, 0.85);
  tone('測試場標線', 0.7, 0.6);

  // ── 人或鏡頭在大廳裡：鏡頭和人之間的牆、屋頂挖一個洞（一個圓錐），不然只看得到牆的背面 ──
  const U = { on: { value: 0 }, head: { value: new THREE.Vector3() } };
  const patched = [];
  const cut = (mat) => {
    if (!mat || mat.userData.cut20) return;
    mat.userData.cut20 = true;
    patched.push([mat, { obc: mat.onBeforeCompile, key: mat.customProgramCacheKey }]);
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uCutOn = U.on; sh.uniforms.uCutHead = U.head;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCutW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCutW = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCutW;\nuniform float uCutOn;\nuniform vec3 uCutHead;')
        .replace('#include <color_fragment>', `#include <color_fragment>
if (uCutOn > 0.5) {
  vec3 cutAx = uCutHead - cameraPosition; float cutL = length(cutAx); vec3 cutD = cutAx / max(cutL, 0.001);
  vec3 cutR = vCutW - cameraPosition; float cutT = dot(cutR, cutD);
  if (cutT < cutL - 0.9 && length(cutR - cutD * cutT) < min(1.0 + 0.3 * max(cutT, 0.0), 4.2)) discard;
}`);
    };
    mat.customProgramCacheKey = () => 'mech20-cut';
    mat.needsUpdate = true;
  };
  for (const n of ['淺色混凝土', '窗框', '窗玻璃', '紫色吊臂', '深灰基座', '捲門軌與捲筒', '捲門片']) cut(matOf(n));

  // 另外給一份材質（複製的時候 userData 也會跟過來，要清掉才能再接挖洞的那一段）
  const cloneMat = (m, name) => { const c = m.clone(); c.userData = {}; c.name = name; own.push(c); return c; };

  // ── 一個零件拆成幾份（頂點共用，只換索引）──
  const hidden = [], subsAll = [];
  const splitMesh = (o, pick, groups, makeMat) => {
    const g = o.geometry, pos = g.getAttribute('position'), idx = g.index;
    tmpM.multiplyMatrices(invNow(), o.matrixWorld);
    const P = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { q.fromBufferAttribute(pos, i).applyMatrix4(tmpM); P[i * 3] = q.x; P[i * 3 + 1] = q.y; P[i * 3 + 2] = q.z; }
    const buckets = Array.from({ length: groups }, () => []);
    const n = idx ? idx.count : pos.count;
    let stray = 0;
    for (let t = 0; t < n; t += 3) {
      const a = idx ? idx.getX(t) : t, b = idx ? idx.getX(t + 1) : t + 1, c = idx ? idx.getX(t + 2) : t + 2;
      const k = pick((P[a * 3] + P[b * 3] + P[c * 3]) / 3, (P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1]) / 3, (P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2]) / 3);
      if (k < 0 || k >= groups) { stray++; continue; }
      buckets[k].push(a, b, c);
    }
    const share = (list, mat, name) => {
      const sg = new THREE.BufferGeometry();
      for (const an of Object.keys(g.attributes)) sg.setAttribute(an, g.attributes[an]);
      sg.setIndex(list);
      const sm = new THREE.Mesh(sg, mat);
      sm.name = name;
      sm.position.copy(o.position); sm.quaternion.copy(o.quaternion); sm.scale.copy(o.scale);
      sm.frustumCulled = false;
      o.parent.add(sm);
      sm.updateWorldMatrix(true, false);
      geos.push(sg);
      subsAll.push(sm);
      return sm;
    };
    hidden.push({ o, v: o.visible });
    o.visible = false;
    return { buckets, stray, share, tris: buckets.map((b) => b.length / 3) };
  };

  // ── 捲門：「開」藏起來當對照；「關」照門片排好索引，往上移、移過門楣的不畫 ──
  const openRef = byName('開_捲門');
  if (openRef) { hidden.push({ o: openRef, v: openRef.visible }); openRef.visible = false; }
  const doorG = new THREE.Group();
  doorG.name = '補_捲門升降';
  frame.add(doorG);
  let doorMesh = null, doorCum = [0], doorParts = { tris: [], stray: -1 };
  {
    const o = meshOf('關_捲門');
    if (o) {
      const s = splitMesh(o, (cx, cy) => clamp(Math.floor((cy - 0.005) / DOOR.slat), 0, DOOR.slats - 1), DOOR.slats);
      const list = [];
      for (const b of s.buckets) { list.push(...b); doorCum.push(list.length); }     // 由下往上排：畫前面 N 片就是留下面 N 片
      doorMesh = s.share(list, o.material, '補_捲門（照門片排過索引）');
      doorG.attach(doorMesh);
      doorParts = { tris: s.tris, stray: s.stray };
    }
  }

  // ── 天窗玻璃：拆成五道，各有自己的材質才能各自亮 ──
  const bayMats = [];
  let bayOpacity = 0.45;
  let bayParts = { tris: [], stray: -1 };
  {
    const o = meshOf('頂_天窗玻璃');
    if (o) {
      bayOpacity = o.material.opacity;
      const s = splitMesh(o, (cx) => Math.floor((cx + HALL.x) / 6), BAYS.length);
      s.buckets.forEach((b, k) => {
        const m = cloneMat(o.material, `補_天窗玻璃_${k + 1}`);
        m.emissive.set(0xffd9a0); m.emissiveIntensity = 0;
        bayMats.push(m); cut(m);
        s.share(b, m, `補_天窗玻璃_${k + 1}`);
      });
      bayParts = { tris: s.tris, stray: s.stray };
    }
  }
  for (const n of ['頂_天窗框']) { const m = meshOf(n); if (m) cut(m.material); }

  // ── 白圈：拆成 8 段 ──
  const arcMats = [];
  let arcParts = { tris: [], stray: -1 };
  const arcOf = (x, z) => { let a = Math.atan2(z - FIELD.c[1], x - FIELD.c[0]); if (a < 0) a += Math.PI * 2; return Math.min(FIELD.arcs - 1, Math.floor(a / (Math.PI * 2 / FIELD.arcs))); };
  {
    const o = meshOf('場_白圈');
    if (o) {
      const s = splitMesh(o, (cx, cy, cz) => arcOf(cx, cz), FIELD.arcs);
      s.buckets.forEach((b, k) => {
        const m = cloneMat(o.material, `補_白圈_${k + 1}`);
        m.emissive.set(0xbfe6ff); m.emissiveIntensity = 0;
        arcMats.push(m);
        s.share(b, m, `補_白圈_${k + 1}`);
      });
      arcParts = { tris: s.tris, stray: s.stray };
    }
  }

  // ── 大廳的內牆：從牆（一個零件）裡拆出朝裡面的那四面，給自己的材質——沒開燈是暗的，亮一道天窗就亮一分 ──
  let innerMat = null, innerBase = null, wallParts = { tris: [], stray: -1 };
  {
    const o = meshOf('牆_混凝土牆');
    if (o) {
      const ix = HALL.x - HALL.wall, iz = HALL.z - HALL.wall;
      const onInner = (cx, cz) => (Math.abs(Math.abs(cx) - ix) < 0.02 && Math.abs(cz) < iz + 0.02) || (Math.abs(Math.abs(cz) - iz) < 0.02 && Math.abs(cx) < ix + 0.02);
      const s = splitMesh(o, (cx, cy, cz) => (onInner(cx, cz) ? 0 : 1), 2);
      innerMat = cloneMat(o.material, '補_大廳內牆');
      innerBase = innerMat.color.clone();
      cut(innerMat);
      s.share(s.buckets[0], innerMat, '補_大廳內牆');
      s.share(s.buckets[1], o.material, '補_大廳外牆');
      wallParts = { tris: s.tris, stray: s.stray };
    }
  }
  const floorMat = matOf('大廳地板'), floorBase = floorMat ? floorMat.color.clone() : null;
  const DARK = 0.26;                                       // 沒開燈的時候，內牆和地板的顏色剩幾成

  // ── 會亮的：短柱（另外給一個材質，不然鋼構、吊臂會一起亮）、窗 ──
  const swapped = [];
  let postMat = null;
  {
    const o = meshOf('場_紫色短柱');
    if (o) {
      postMat = cloneMat(o.material, '補_紫色短柱');
      postMat.emissive.set(0x8f5cff); postMat.emissiveIntensity = 0;
      swapped.push({ o, m: o.material });
      o.material = postMat;
    }
  }
  const winMat = matOf('窗玻璃');
  const winHome = winMat ? { emissive: winMat.emissive.clone(), intensity: winMat.emissiveIntensity } : null;
  if (winMat) { winMat.emissive.set(0xffc27a); winMat.emissiveIntensity = 0; }

  // ── 大廳裡一盞燈（補的）：亮幾道天窗就多亮幾分 ──
  const hallLight = new THREE.PointLight(0xffe2b8, 0, 48, 1.4);
  hallLight.name = '補_大廳的燈';
  hallLight.position.set(0, 9.5, 0);
  frame.add(hallLight);

  // ── 吊鉤：吊索掛在頂端的群組上（拉長），吊鉤跟著往下 ──
  const ropeG = new THREE.Group(), hookG = new THREE.Group();
  ropeG.name = '補_吊索頂'; hookG.name = '補_吊鉤升降';
  ropeG.position.set(HOOK.at[0], HOOK.ropeTop, HOOK.at[1]);
  frame.add(ropeG, hookG);
  frame.updateWorldMatrix(true, true);
  const moved = [];
  const hookMat = matOf('吊鉤黃');                           // 先找材質再搬零件（搬走以後 model 底下就找不到了）
  const rope = byName('吊_吊索'), hook = byName('吊_吊鉤');
  if (rope) { moved.push({ o: rope, home: rope.parent }); ropeG.attach(rope); rope.traverse((x) => { if (x.isMesh) x.frustumCulled = false; }); }
  if (hook) { moved.push({ o: hook, home: hook.parent }); hookG.attach(hook); hook.traverse((x) => { if (x.isMesh) x.frustumCulled = false; }); }
  const hookHome = hookMat ? { emissive: hookMat.emissive.clone(), intensity: hookMat.emissiveIntensity } : null;
  if (hookMat) { hookMat.emissive.set(0xffb21f); hookMat.emissiveIntensity = 0; }

  // ── 光圈 ──
  const ringMat = new THREE.MeshBasicMaterial({ color: AMBER });
  ringMat.name = '補_光圈';
  const beamMat = new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
  beamMat.name = '補_光柱';
  own.push(ringMat, beamMat);
  const ringAt = (at, r, tube, tall) => {
    const g = new THREE.TorusGeometry(r, tube, 8, 48), ring = new THREE.Mesh(g, ringMat);
    ring.rotation.x = Math.PI / 2;
    const group = new THREE.Group();
    group.name = '補_光圈';
    group.position.set(at[0], 0.07, at[1]);
    group.add(ring);
    geos.push(g);
    const c = new THREE.CylinderGeometry(r, r, 1, 28, 1, true), beam = new THREE.Mesh(c, beamMat);
    c.translate(0, 0.5, 0);
    beam.scale.y = tall;
    group.add(beam);
    geos.push(c);
    frame.add(group);
    return group;
  };
  const rings = { door: ringAt(DOOR.ring, 1.0, 0.08, 1.4), hook: ringAt(HOOK.ring, 0.95, 0.07, 1.2) };

  // ── 狀態 ──
  let doorOn = false, doorK = 0, hookOn = false, hookK = 0, circle = false, done = false, told = false, toldIn = false, toldField = false;
  const bays = BAYS.map(() => false), bayK = BAYS.map(() => 0);
  const arcs = Array.from({ length: FIELD.arcs }, () => false), arcK = arcs.map(() => 0);
  let postK = 0, winK = 0, last = null, blocked = 0, cutOn = false;
  const count = () => (doorOn ? 1 : 0) + bays.filter(Boolean).length + (circle ? 1 : 0) + (hookOn ? 1 : 0);
  const TOTAL = 1 + BAYS.length + 1 + 1;
  const lift = () => DOOR.lift * ease(doorK);
  const slatsShown = () => { const d = lift(); let n = 0; for (let i = 0; i < DOOR.slats; i++) if (0.01 + DOOR.slat * i + d < DOOR.top) n++; return n; };
  const passable = () => lift() >= DOOR.passAt;
  const finish = () => {
    if (done || count() < TOTAL) return;
    done = true;
    ui.toast('工坊整個醒了：捲門開著、五道天窗亮著、測試場的白圈走完了、吊鉤放下來了。18 扇窗透出光', 6400);
  };
  const paint = (t) => {
    doorG.position.y = lift();
    if (doorMesh) doorMesh.geometry.setDrawRange(0, doorCum[slatsShown()]);
    rings.door.visible = !doorOn;
    rings.hook.visible = !hookOn;
    bayMats.forEach((m, k) => { m.emissiveIntensity = 1.0 * bayK[k]; m.opacity = bayOpacity + (0.9 - bayOpacity) * bayK[k]; });
    const lit = bayK.reduce((a, b) => a + b, 0) / BAYS.length, inner = DARK + (1 - DARK) * lit;
    if (innerMat) innerMat.color.copy(innerBase).multiplyScalar(inner);
    if (floorMat) floorMat.color.copy(floorBase).multiplyScalar(inner);
    arcMats.forEach((m, k) => { m.emissiveIntensity = 0.9 * arcK[k]; });
    if (postMat) postMat.emissiveIntensity = 1.3 * postK;
    if (winMat) winMat.emissiveIntensity = 0.85 * winK;
    hallLight.intensity = 8 * lit;
    const drop = HOOK.drop * ease(hookK);
    ropeG.scale.y = (HOOK.ropeLen + drop) / HOOK.ropeLen;
    hookG.position.y = -drop;
    if (hookMat) hookMat.emissiveIntensity = 0.7 * hookK;
    beamMat.opacity = 0.22 + 0.07 * Math.sin(t * 2.6);
  };
  paint(0);

  // 檢查用：一組東西現在的外框（模型座標）；有設 drawRange 的只算畫出來的那一段
  const boxOf = (roots) => {
    const inv = invNow(), m = new THREE.Matrix4();
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    let n = 0;
    for (const root of roots) {
      if (!root) continue;
      root.updateWorldMatrix(true, true);
      root.traverse((o) => {
        if (!o.isMesh) return;
        const a = o.geometry.getAttribute('position'), idx = o.geometry.index, dr = o.geometry.drawRange;
        m.multiplyMatrices(inv, o.matrixWorld);
        const cnt = Math.min(idx ? idx.count : a.count, dr.start + (Number.isFinite(dr.count) ? dr.count : Infinity));
        for (let i = dr.start; i < cnt; i++) {
          q.fromBufferAttribute(a, idx ? idx.getX(i) : i).applyMatrix4(m);
          b[0] = Math.min(b[0], q.x); b[1] = Math.min(b[1], q.y); b[2] = Math.min(b[2], q.z); b[3] = Math.max(b[3], q.x); b[4] = Math.max(b[4], q.y); b[5] = Math.max(b[5], q.z);
          n++;
        }
      });
    }
    return n ? b.map((x) => +x.toFixed(3)) : null;
  };
  const putPlayer = (mx, mz) => {
    v.set(mx - ORIGIN.x, 0, mz - ORIGIN.z); plot.localToWorld(v);
    player.pos.x = v.x; player.pos.z = v.z;
    player.group.position.x = v.x; player.group.position.z = v.z;         // 主程式是先擺球、再算站：球這一格就擺回去
  };

  return {
    total: TOTAL,
    get count() { return count(); },
    get done() { return done; },
    get state() { return `${doorOn ? 1 : 0}${bays.map((b) => (b ? 1 : 0)).join('')}${circle ? 1 : 0}${hookOn ? 1 : 0}`; },
    get arcState() { return arcs.map((b) => (b ? 1 : 0)).join(''); },
    get levels() {
      return {
        door: +doorK.toFixed(2), lift: +lift().toFixed(3), slats: slatsShown(), pass: passable(), hook: +hookK.toFixed(2),
        bays: bayK.map((k) => +k.toFixed(2)), arcs: arcK.map((k) => +k.toFixed(2)), posts: +postK.toFixed(2), windows: +winK.toFixed(2),
        light: +hallLight.intensity.toFixed(1), inner: innerMat ? +(innerMat.color.r / innerBase.r).toFixed(2) : -1,
      };
    },
    get ringsShown() { return { door: rings.door.visible, hook: rings.hook.visible }; },
    get blocked() { return blocked; },
    get cut() { return { on: cutOn, patched: patched.length }; },
    heights: { pad: +base.toFixed(3), hall: +(base + HALL.floorTop).toFixed(3), field: +(base + FIELD.floorY).toFixed(3), wall: +(base + FIELD.wallTop).toFixed(3), deck: +(base + FIELD.deck.top).toFixed(3) },
    parts: {
      door: doorParts, bays: bayParts, arcs: arcParts, wall: wallParts, hidden: hidden.length, subs: subsAll.length, moved: moved.length,
      post: !!postMat, windows: !!winMat, hookMat: !!hookMat, toned: toned.length,
    },
    origin: ORIGIN, padR,
    // 檢查用：零件現在真的在哪（模型座標）
    measure() {
      return {
        door: boxOf([doorG]), openRef: boxOf([openRef]),
        rope: boxOf([ropeG]), hook: boxOf([hookG]),
        wall: boxOf([byName('牆_混凝土牆')]), floor: boxOf([byName('基_大廳地板')]), field: boxOf([byName('場_地面')]),
      };
    },
    where() {
      const l = station.toLocal(player.pos), f = toModel(l.x, l.z);
      q.set(player.pos.x, 0, player.pos.z).applyMatrix4(invNow());
      return { formula: [+f[0].toFixed(2), +f[1].toFixed(2)], matrix: [+q.x.toFixed(2), +q.z.toFixed(2)], scale: +pivot.scale.x.toFixed(3) };
    },

    // 腳下多高：地台、大廳地板、接台、測試場（圓牆頂比地面高 0.7，光子是飄過去的）
    heightAt(lx, lz) {
      const [x, z] = toModel(lx, lz);
      const r = Math.hypot(x - FIELD.c[0], z - FIELD.c[1]);
      if (r <= FIELD.floorR) return +(base + FIELD.floorY).toFixed(3);
      if (r <= FIELD.wallR) return +(base + FIELD.wallTop).toFixed(3);
      const d = FIELD.deck;
      if (x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1) return +(base + d.top).toFixed(3);
      if (Math.abs(x) < HALL.x && Math.abs(z) < HALL.z) return +(base + HALL.floorTop).toFixed(3);
      return Math.hypot(lx, lz) <= padR ? +base.toFixed(3) : 0;
    },

    onInteract() {
      if (done) return '新形態機械科技工坊整個醒了：捲門開著、五道天窗和 18 扇窗亮著、測試場的白圈走完了、吊鉤放下來了。';
      const todo = [];
      if (!doorOn) todo.push('走進捲門前面那一圈光，把捲門捲上去');
      const left = BAYS.filter((b, k) => !bays[k]).length;
      if (left) todo.push(`${doorOn ? '' : '門開了以後'}走進大廳，走到每一道天窗底下（還有 ${left} 道沒亮）`);
      if (!circle) todo.push(`上右邊的圓形測試場，沿著白圈走一圈（${arcs.filter(Boolean).length} / ${FIELD.arcs} 段）`);
      if (!hookOn) todo.push('走進左前屋角吊鉤底下那一圈光，把吊鉤放下來');
      return `新形態機械科技工坊：30×20 m 的空心大廳、8 m 寬的捲門、五道鋸齒天窗、圓形測試場、屋角一支短吊臂（${count()} / ${TOTAL}）。${todo.join('；')}。`;
    },

    update(dt, t) {
      const l = station.toLocal(player.pos);
      let [mx, mz] = toModel(l.x, l.z);
      const jumped = last && Math.hypot(mx - last[0], mz - last[1]) > 7;       // 被搬走了（搭車、站單、換站）
      // 牆擋人：只有捲門開了、從門洞才進得去、出得來
      if (last && !jumped) {
        const pass = passable();
        const lastOk = !(inWall(last[0], last[1]) && !(pass && inDoorway(last[0], last[1])));
        if (lastOk && !canMove(last, [mx, mz], pass)) {
          const slideX = [mx, last[1]], slideZ = [last[0], mz];
          const to = canMove(last, slideX, pass) ? slideX : canMove(last, slideZ, pass) ? slideZ : last;
          [mx, mz] = to;
          putPlayer(mx, mz);
          blocked++;
        }
      }
      last = [mx, mz];
      const inHall = zoneOf(mx, mz) === 'in';
      const far = Math.hypot(l.x, l.z);
      if (!told && !done && far < 36) {
        told = true;
        ui.toast('工坊的捲門關著：走進門前那一圈光，把捲門捲上去；門開了才進得去', 6000);
      }
      if (far <= padR + 3) {
        if (!doorOn && Math.hypot(mx - DOOR.ring[0], mz - DOOR.ring[1]) < ZONE) {
          doorOn = true;
          ui.toast(`捲門往上捲了，等它開到頭上就能走進去（${count()} / ${TOTAL}）`, 3600);
          finish();
        }
        if (!hookOn && Math.hypot(mx - HOOK.ring[0], mz - HOOK.ring[1]) < ZONE) {
          hookOn = true;
          if (count() < TOTAL) ui.toast(`吊鉤放下來了（${count()} / ${TOTAL}）`, 3200);
          finish();
        }
        if (inHall && doorOn) {
          if (!toldIn) { toldIn = true; ui.toast('大廳是空的。走到哪一道天窗底下，那一道就亮：左右各走到底，一共五道', 5200); }
          const k = clamp(Math.floor((mx + HALL.x) / 6), 0, BAYS.length - 1);
          if (!bays[k]) {
            bays[k] = true;
            if (count() < TOTAL) ui.toast(`${BAYS[k].name}亮了（${count()} / ${TOTAL}）`, 2800);
            finish();
          }
        }
        const r = Math.hypot(mx - FIELD.c[0], mz - FIELD.c[1]);
        if (!circle && r <= FIELD.floorR) {
          if (!toldField) { toldField = true; ui.toast('圓形測試場：沿著地上的白圈走一圈，白圈一段一段亮', 4600); }
          if (r >= FIELD.band[0] && r <= FIELD.band[1]) {
            const k = arcOf(mx, mz);
            if (!arcs[k]) {
              arcs[k] = true;
              if (arcs.every(Boolean)) {
                circle = true;
                if (count() < TOTAL) ui.toast(`白圈走完一圈，圓牆外的紫色短柱亮了（${count()} / ${TOTAL}）`, 3600);
                finish();
              }
            }
          }
        }
      }

      // 鏡頭和人之間的牆要不要挖洞：人在大廳裡，或鏡頭鑽進大廳裡
      plot.worldToLocal(v.copy(camera.position));
      const camIn = zoneOf(v.x + ORIGIN.x, v.z + ORIGIN.z) === 'in' && v.y < base + HALL.top;
      cutOn = (inHall || camIn) && far <= padR + 8;
      U.on.value = cutOn ? 1 : 0;
      U.head.value.set(player.pos.x, player.y + 1.2, player.pos.z);

      const k = (cur, to, sec) => cur + clamp(to - cur, -dt / sec, dt / sec);
      doorK = k(doorK, doorOn ? 1 : 0, DOOR.sec);
      hookK = k(hookK, hookOn ? 1 : 0, HOOK.sec);
      for (let i = 0; i < BAYS.length; i++) bayK[i] = k(bayK[i], bays[i] ? 1 : 0, 0.9);
      for (let i = 0; i < FIELD.arcs; i++) arcK[i] = k(arcK[i], arcs[i] ? 1 : 0, 0.5);
      postK = k(postK, circle ? 1 : 0, 1.2);
      winK = k(winK, done ? 1 : 0, 1.6);
      paint(t);
    },

    dispose() {
      U.on.value = 0;
      // 改過的要還回去：會動的零件、拆出來的、藏起來的、材質
      doorG.position.y = 0; ropeG.scale.y = 1; hookG.position.y = 0;
      frame.updateWorldMatrix(true, true);
      for (const m of moved) if (m.home) m.home.attach(m.o);
      for (const sm of subsAll) sm.parent?.remove(sm);
      for (const h of hidden) h.o.visible = h.v;
      for (const s of swapped) s.o.material = s.m;
      if (winMat && winHome) { winMat.emissive.copy(winHome.emissive); winMat.emissiveIntensity = winHome.intensity; }
      if (hookMat && hookHome) { hookMat.emissive.copy(hookHome.emissive); hookMat.emissiveIntensity = hookHome.intensity; }
      for (const tq of toned) { tq.m.color.copy(tq.color); tq.m.roughness = tq.roughness; }
      for (const [mat, old] of patched) { mat.onBeforeCompile = old.obc; mat.customProgramCacheKey = old.key; delete mat.userData.cut20; mat.needsUpdate = true; }
      pivot.remove(frame);
      for (const g of geos) g.dispose();
      for (const m of own) m.dispose();
    },
  };
}
