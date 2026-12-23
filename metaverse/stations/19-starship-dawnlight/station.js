// 第 19 站 · 星艦 曉光號
// 玩法：曉光號停著，九片艙蓋、艙門都關著，駕駛艙罩也蓋著。
//   1. 繞著船走一圈：走進地上的小光圈，那一片就繞著自己的鉸鏈打開（船背艙蓋 3 片、左右舷艙門各 1、檢修蓋各 1、後肩蓋各 1，一共 9 片）。
//   2. 走進船頭左邊那一圈光：駕駛艙罩往上掀開，看得到裡面兩張座椅。
//   3. 十件都做了，引擎的橘環亮起來。
// 來源：3D 建築班〈20_星艦_曉光號〉的 20_星艦_曉光號_v3可開.glb，1:1，零件沒改。
// 原檔的做法：每一片蓋板和艙罩都有「關」「開」兩個姿勢，分別放在 `關_…`、`開_…` 兩組零件裡，沒有動畫。
// 元宇宙班做的：把「開」那一組藏起來，讓「關」那一組繞鉸鏈轉過去（中間的過程是補的）。
//   鉸鏈的位置、方向、角度是拿原檔兩個姿勢的頂點一對一算出來的（轉過去以後跟原檔的「開」差不到 0.001 mm），數字寫在 HATCHES、CANOPY。
//   九片蓋板在原檔是同一個零件：開站時照每個三角形在哪一片的範圍裡拆成九份，零件檔沒有改。
// 元宇宙班補的：船底下兩塊墊座（原檔沒有起落架，來源也沒寫船怎麼停）、地上的小光圈。
// 座標：模型的 x 軸是船身（船頭 x = 0、船尾 x = 30），+z 是左舷、−z 是右舷，船身中線在 y = 0、船底最低 −1.62。
//   整艘繞建地中心轉 ROT 度（船頭朝廣場、偏向左邊），抬高到船底離地台 0.48 m。
//   建地座標 = 轉 ROT 度（模型座標 − ORIGIN）。

export const ORIGIN = { x: 15, y: -2.1, z: 0 };         // 要跟 stations.json 的 origin 一致
export const ROT = 60;                                  // 要跟 stations.json 的 rotY 一致
const RA = (ROT * Math.PI) / 180, CA = Math.cos(RA), SA = Math.sin(RA);
export const toModel = (lx, lz) => [lx * CA - lz * SA + ORIGIN.x, lx * SA + lz * CA + ORIGIN.z];
export const toPlot = (mx, mz) => { const x = mx - ORIGIN.x, z = mz - ORIGIN.z; return [x * CA + z * SA, -x * SA + z * CA]; };

// 九片蓋板（模型座標）：站在哪一圈光裡會打開、鉸鏈的方向和軸上的一點、轉幾度、關著和打開時的外框（原檔量的）
export const HATCHES = [
  { name: '船背前艙蓋', ring: [10.3, 6.4], axis: [-1, 0, 0], hinge: [10.3, 1.510, -0.655], deg: 75, closed: [[9.83, 1.477, -0.714], [10.77, 1.599, 0.631]], open: [[9.83, 1.45, -0.745], [10.77, 2.758, -0.296]] },
  { name: '右舷艙門', ring: [11.4, -3.9], axis: [-1, 0, 0], hinge: [11.4, -0.609, -2.131], deg: 105, closed: [[10.43, -0.664, -2.318], [12.37, -0.171, -2.102]], open: [[10.43, -0.896, -2.536], [12.37, -0.584, -2.058]] },
  { name: '左舷艙門', ring: [11.4, 3.9], axis: [1, 0, 0], hinge: [11.4, -0.609, 2.131], deg: 105, closed: [[10.43, -0.664, 2.102], [12.37, -0.171, 2.318]], open: [[10.43, -0.896, 2.058], [12.37, -0.584, 2.536]] },
  { name: '船背中艙蓋', ring: [13.3, 6.4], axis: [-1, 0, 0], hinge: [13.3, 1.515, -0.810], deg: 75, closed: [[12.23, 1.47, -0.872], [14.37, 1.62, 0.789]], open: [[12.23, 1.449, -0.908], [14.37, 3.072, -0.36]] },
  { name: '船背後艙蓋', ring: [18.8, 6.4], axis: [-1, 0, 0], hinge: [18.8, 1.624, -0.810], deg: 75, closed: [[18.03, 1.574, -0.871], [19.57, 1.734, 0.789]], open: [[18.03, 1.558, -0.91], [19.57, 3.18, -0.356]] },
  { name: '右舷檢修蓋', ring: [19.9, -3.9], axis: [-1, 0, 0], hinge: [19.9, -0.540, -2.154], deg: 95, closed: [[19.23, -0.595, -2.31], [20.57, -0.192, -2.124]], open: [[19.23, -0.723, -2.497], [20.57, -0.513, -2.092]] },
  { name: '左舷檢修蓋', ring: [19.9, 3.9], axis: [1, 0, 0], hinge: [19.9, -0.540, 2.154], deg: 95, closed: [[19.23, -0.595, 2.124], [20.57, -0.192, 2.31]], open: [[19.23, -0.723, 2.092], [20.57, -0.513, 2.497]] },
  { name: '右舷後肩蓋', ring: [23.8, -3.9], axis: [-1, 0, 0], hinge: [23.8, 1.270, -1.556], deg: 70, closed: [[23.23, 1.244, -1.659], [24.37, 1.626, -1.089]], open: [[23.23, 1.165, -1.786], [24.37, 1.802, -1.51]] },
  { name: '左舷後肩蓋', ring: [23.8, 3.9], axis: [1, 0, 0], hinge: [23.8, 1.270, 1.556], deg: 70, closed: [[23.23, 1.244, 1.089], [24.37, 1.626, 1.659]], open: [[23.23, 1.165, 1.51], [24.37, 1.802, 1.786]] },
];
// 駕駛艙罩（框和玻璃一起）：鉸鏈在後緣，往上掀 38 度
export const CANOPY = { name: '駕駛艙罩', ring: [3.5, 3.6], axis: [0, 0, -1], hinge: [6.85, 1.53, 0], deg: 38, closed: [[1.239, 0.813, -1.56], [6.96, 2.142, 1.56]], open: [[1.988, 1.47, -1.56], [6.992, 4.516, 1.56]] };
export const ZONE = 1.1;                                // 離光圈中心多近算走進去
export const OPEN_SEC = { hatch: 1.4, canopy: 2.0 };    // 打開要幾秒
export const CAM = { pitch: 0.5, leave: 7 };            // 掀艙罩的時候鏡頭抬高（才看得到座椅）；走開多遠還原
export const BLOCKS = [{ x: 8, top: -1.57 }, { x: 21, top: -1.63 }];      // 補的墊座：放在船底下哪裡、頂面多高（比那裡的船底低 2 cm）
export const GLOW = { engine: 0.8 };
const AMBER = 0xff9a2e;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (u) => u * u * (3 - 2 * u);
const inBox = (x, y, z, b, e) => x >= b[0][0] - e && x <= b[1][0] + e && y >= b[0][1] - e && y <= b[1][1] + e && z >= b[0][2] - e && z <= b[1][2] + e;

export function setup({ THREE, station, model, plot, pivot, ui, player }) {
  plot.updateWorldMatrix(true, true);
  model.updateWorldMatrix(true, true);
  const base = pivot.position.y;                         // 地台面離地多高
  const padR = station.radius ?? station.data?.plotRadius ?? 20;
  // frame：跟著模型（一起轉、一起放大），裡面用模型座標
  const frame = new THREE.Group();
  frame.name = '補_鉸鏈、光圈和墊座';
  frame.position.copy(model.position);
  frame.scale.copy(model.scale);
  pivot.add(frame);
  frame.updateWorldMatrix(true, true);
  const own = [], geos = [];
  const tmpM = new THREE.Matrix4(), q = new THREE.Vector3();
  // 模型剛載入的時候整棟有一段放大的動畫：要量模型座標，矩陣都當場算
  const invNow = () => { pivot.updateWorldMatrix(true, true); return model.matrixWorld.clone().invert(); };

  // ── 材質 ──
  const matOf = (name) => { let m = null; model.traverse((o) => { if (!m && o.isMesh && o.material && o.material.name === name) m = o.material; }); return m; };
  const toned = [];
  const tone = (name, k, rough) => {
    const m = matOf(name);
    if (m) { toned.push({ m, color: m.color.clone(), roughness: m.roughness }); if (k !== 1) m.color.multiplyScalar(k); if (rough) m.roughness = rough; }
    return m;
  };
  tone('奶油白尾翼', 0.8, 0.7);                           // 船殼、機翼、尾翼、推進艙、蓋板共用這一個材質（匯入時顏色一樣的併成一個）
  const lamps = [];
  const lampOf = (name, color, full) => {
    const m = matOf(name);
    if (!m) return null;
    const l = { m, full, k: 0, emissive: m.emissive.clone(), intensity: m.emissiveIntensity };
    lamps.push(l);
    m.emissive.set(color); m.emissiveIntensity = 0;
    return l;
  };
  const engine = lampOf('橘色引擎環', 0xff6a1a, GLOW.engine);

  // ── 「開」那一組藏起來（留在檔裡當對照：檢查會拿它的外框比） ──
  const hidden = [];
  for (const n of ['開_艙罩框', '開_艙罩玻璃', '開_艙蓋艙門']) {
    const o = model.getObjectByName(n);
    if (o) { hidden.push({ o, v: o.visible }); o.visible = false; }
  }

  // ── 九片蓋板：一個零件拆成九份，各掛在自己的鉸鏈上 ──
  const hinges = HATCHES.map((h) => {
    const g = new THREE.Group();
    g.name = `補_鉸鏈_${h.name}`;
    g.position.set(h.hinge[0], h.hinge[1], h.hinge[2]);
    frame.add(g);
    return g;
  });
  frame.updateWorldMatrix(true, true);
  const hatchTris = HATCHES.map(() => 0);
  let stray = 0;
  const split = [];
  const closedNode = model.getObjectByName('關_艙蓋艙門');
  const closedMeshes = [];
  if (closedNode) closedNode.traverse((o) => { if (o.isMesh) closedMeshes.push(o); });
  {
    const inv = invNow();
    for (const o of closedMeshes) {
      const g = o.geometry, pos = g.getAttribute('position'), idx = g.index;
      tmpM.multiplyMatrices(inv, o.matrixWorld);
      const P = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) { q.fromBufferAttribute(pos, i).applyMatrix4(tmpM); P[i * 3] = q.x; P[i * 3 + 1] = q.y; P[i * 3 + 2] = q.z; }
      const buckets = HATCHES.map(() => []);
      const n = idx ? idx.count : pos.count;
      for (let t = 0; t < n; t += 3) {
        const a = idx ? idx.getX(t) : t, b = idx ? idx.getX(t + 1) : t + 1, c = idx ? idx.getX(t + 2) : t + 2;
        const cx = (P[a * 3] + P[b * 3] + P[c * 3]) / 3, cy = (P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1]) / 3, cz = (P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2]) / 3;
        const k = HATCHES.findIndex((h) => inBox(cx, cy, cz, h.closed, 0.06));
        if (k < 0) { stray++; continue; }
        buckets[k].push(a, b, c);
        hatchTris[k]++;
      }
      const subs = [];
      buckets.forEach((list, k) => {
        if (!list.length) return;
        const sg = new THREE.BufferGeometry();
        for (const name of Object.keys(g.attributes)) sg.setAttribute(name, g.attributes[name]);       // 頂點共用，只換索引
        sg.setIndex(list);
        const sm = new THREE.Mesh(sg, o.material);
        sm.name = `${HATCHES[k].name}_${o.material.name}`;
        sm.position.copy(o.position); sm.quaternion.copy(o.quaternion); sm.scale.copy(o.scale);
        sm.frustumCulled = false;
        o.parent.add(sm);
        sm.updateWorldMatrix(true, false);
        hinges[k].attach(sm);
        subs.push({ sm, hinge: hinges[k] });
        geos.push(sg);
      });
      split.push({ o, v: o.visible, subs });
      o.visible = false;
    }
  }
  const axes = HATCHES.map((h) => new THREE.Vector3(h.axis[0], h.axis[1], h.axis[2]).normalize());

  // ── 駕駛艙罩：框和玻璃掛在同一根鉸鏈上 ──
  const canopyAxis = new THREE.Group();
  canopyAxis.name = '補_鉸鏈_駕駛艙罩';
  canopyAxis.position.set(CANOPY.hinge[0], CANOPY.hinge[1], CANOPY.hinge[2]);
  frame.add(canopyAxis);
  canopyAxis.updateWorldMatrix(true, true);
  const canopyDir = new THREE.Vector3(CANOPY.axis[0], CANOPY.axis[1], CANOPY.axis[2]).normalize();
  const canopyParts = ['關_艙罩框', '關_艙罩玻璃'].map((n) => model.getObjectByName(n)).filter(Boolean).map((o) => ({ o, home: o.parent }));
  for (const c of canopyParts) { canopyAxis.attach(c.o); c.o.traverse((x) => { if (x.isMesh) x.frustumCulled = false; }); }

  // ── 墊座（補的）：兩塊深色的方塊，墊在船底下 ──
  const blockMat = new THREE.MeshStandardMaterial({ color: 0x2b2833, roughness: 0.9, metalness: 0 });
  blockMat.name = '補_墊座';
  own.push(blockMat);
  for (const b of BLOCKS) {
    const h = b.top - ORIGIN.y, g = new THREE.BoxGeometry(1.2, h, 3.2), m = new THREE.Mesh(g, blockMat);
    m.name = '補_墊座';
    m.position.set(b.x, ORIGIN.y + h / 2, 0);
    frame.add(m);
    geos.push(g);
  }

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
    group.position.set(at[0], ORIGIN.y + 0.07, at[1]);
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
  const rings = { hatches: HATCHES.map((h) => ringAt(h.ring, 0.8, 0.06, 0.9)), canopy: ringAt(CANOPY.ring, 0.95, 0.08, 1.4) };

  // ── 狀態 ──
  const open = HATCHES.map(() => false), openK = HATCHES.map(() => 0);
  let canopyOpen = false, canopyK = 0, done = false, told = false, last = null, saved = null, raised = 0;
  const p = new THREE.Vector3();
  const dist = (mx, mz, c) => Math.hypot(mx - c[0], mz - c[1]);
  const count = () => open.filter(Boolean).length + (canopyOpen ? 1 : 0);
  const TOTAL = HATCHES.length + 1;
  const raiseCamera = () => {
    if (player.pitch >= CAM.pitch) return;
    if (!saved) saved = { pitch: player.pitch };
    player.pitch = CAM.pitch; raised++;
  };
  const backCamera = () => { if (saved) { player.pitch = saved.pitch; saved = null; } };
  const finish = () => {
    if (done || count() < TOTAL) return;
    done = true;
    ui.toast('曉光號整艘都打開了：九片艙蓋和艙門、駕駛艙罩。引擎的橘環亮起來了', 6400);
  };
  const paint = (t) => {
    for (let i = 0; i < HATCHES.length; i++) {
      hinges[i].quaternion.setFromAxisAngle(axes[i], THREE.MathUtils.degToRad(HATCHES[i].deg) * ease(openK[i]));
      rings.hatches[i].visible = !open[i];
    }
    canopyAxis.quaternion.setFromAxisAngle(canopyDir, THREE.MathUtils.degToRad(CANOPY.deg) * ease(canopyK));
    rings.canopy.visible = !canopyOpen;
    for (const l of lamps) l.m.emissiveIntensity = l.full * l.k;
    beamMat.opacity = 0.22 + 0.07 * Math.sin(t * 2.6);
  };
  paint(0);

  // 檢查用：一組東西現在的外框（模型座標）。拆出來的蓋板跟別片共用頂點，所以只算索引用到的頂點
  const boxOf = (roots) => {
    const inv = invNow(), m = new THREE.Matrix4();
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    let n = 0;
    for (const root of roots) {
      if (!root) continue;
      root.updateWorldMatrix(true, true);
      root.traverse((o) => {
        if (!o.isMesh) return;
        const a = o.geometry.getAttribute('position'), idx = o.geometry.index;
        m.multiplyMatrices(inv, o.matrixWorld);
        const cnt = idx ? idx.count : a.count;
        for (let i = 0; i < cnt; i++) {
          q.fromBufferAttribute(a, idx ? idx.getX(i) : i).applyMatrix4(m);
          b[0] = Math.min(b[0], q.x); b[1] = Math.min(b[1], q.y); b[2] = Math.min(b[2], q.z); b[3] = Math.max(b[3], q.x); b[4] = Math.max(b[4], q.y); b[5] = Math.max(b[5], q.z);
          n++;
        }
      });
    }
    return n ? b.map((v) => +v.toFixed(3)) : null;
  };

  return {
    total: TOTAL,
    get count() { return count(); },
    get done() { return done; },
    get state() { return `${open.map((b) => (b ? 1 : 0)).join('')}${canopyOpen ? 1 : 0}`; },
    get openLevels() { return [...openK, canopyK].map((k) => +k.toFixed(2)); },
    get lampLevels() { return { engine: engine ? +engine.k.toFixed(2) : -1 }; },
    get ringsShown() { return [...rings.hatches.map((r) => r.visible), rings.canopy.visible]; },
    get camera() { return { saved: !!saved, raised, pitch: +player.pitch.toFixed(2) }; },
    heights: { pad: +base.toFixed(3), belly: +(base - ORIGIN.y - 1.62).toFixed(3) },
    parts: {
      hatchTris, stray, closedMeshes: closedMeshes.length, subs: split.reduce((n, s) => n + s.subs.length, 0),
      canopy: canopyParts.length, hidden: hidden.length, lamps: lamps.length, toned: toned.length, blocks: BLOCKS.length,
    },
    origin: ORIGIN, rot: ROT, hatches: HATCHES, canopy: CANOPY, zone: ZONE, padR,
    // 檢查用：零件現在真的在哪（模型座標）
    measure() {
      const byName = (n) => model.getObjectByName(n);
      return {
        each: hinges.map((g) => boxOf([g])),
        hatchAll: boxOf(hinges),
        openHatchAll: boxOf([byName('開_艙蓋艙門')]),
        canopyFrame: boxOf(canopyParts.filter((c) => c.o.name === '關_艙罩框').map((c) => c.o)),
        canopyGlass: boxOf(canopyParts.filter((c) => c.o.name === '關_艙罩玻璃').map((c) => c.o)),
        openCanopyFrame: boxOf([byName('開_艙罩框')]),
        openCanopyGlass: boxOf([byName('開_艙罩玻璃')]),
        hull: boxOf([byName('船身_船殼')]),
        seats: boxOf([byName('船身_座椅')]),
      };
    },
    // 檢查用：人現在在模型座標的哪裡——用公式算的、和用模型的矩陣算的，兩個要一樣
    where() {
      const l = station.toLocal(player.pos), f = toModel(l.x, l.z);
      q.set(player.pos.x, 0, player.pos.z).applyMatrix4(invNow());
      return { formula: [+f[0].toFixed(2), +f[1].toFixed(2)], matrix: [+q.x.toFixed(2), +q.z.toFixed(2)], scale: +pivot.scale.x.toFixed(3) };
    },

    // 腳下多高：只有地台。船上不能走（來源的艙井只有 0.3 m 深，裡面是空的）
    heightAt(lx, lz) {
      return Math.hypot(lx, lz) <= padR ? +base.toFixed(3) : 0;
    },

    onInteract() {
      if (done) return '曉光號整艘都打開了：九片艙蓋和艙門、駕駛艙罩，引擎的橘環亮著。';
      const todo = [];
      const left = HATCHES.filter((h, i) => !open[i]).map((h) => h.name);
      if (left.length) todo.push(`繞著船走一圈，走進地上的小光圈，那一片就打開（還沒開：${left.join('、')}）`);
      if (!canopyOpen) todo.push('走進船頭左邊那一圈光，掀開駕駛艙罩');
      return `星艦 曉光號：小型探索艦，全長 30 m，九片打得開的艙蓋和艙門、一個掀得開的駕駛艙罩（${count()} / ${TOTAL}）。${todo.join('；')}。`;
    },

    update(dt, t) {
      p.copy(station.toLocal(player.pos));
      const [mx, mz] = toModel(p.x, p.z);
      const jumped = last && Math.hypot(mx - last[0], mz - last[1]) > 7;       // 被搬走了（搭車、站單、換站）
      if (jumped) backCamera();
      last = [mx, mz];
      const near = Math.hypot(p.x, p.z) <= padR + 2;
      if (!told && !done && Math.hypot(p.x, p.z) < 32) {
        told = true;
        ui.toast('曉光號的艙蓋都關著：繞著船走一圈，走進地上的小光圈，那一片就打開；船頭左邊那一圈掀開駕駛艙罩', 6400);
      }
      if (near) {
        for (let i = 0; i < HATCHES.length; i++) {
          if (!open[i] && dist(mx, mz, HATCHES[i].ring) < ZONE) {
            open[i] = true;
            if (count() < TOTAL) ui.toast(`${HATCHES[i].name}打開了（${count()} / ${TOTAL}）`, 3000);
            finish();
          }
        }
        if (!canopyOpen && dist(mx, mz, CANOPY.ring) < ZONE) {
          canopyOpen = true;
          raiseCamera();
          if (count() < TOTAL) ui.toast(`駕駛艙罩掀起來了，裡面有兩張座椅（${count()} / ${TOTAL}）`, 3600);
          finish();
        }
      }
      if (saved && dist(mx, mz, CANOPY.ring) > CAM.leave) backCamera();

      const k = (cur, to, sec) => cur + clamp(to - cur, -dt / sec, dt / sec);
      for (let i = 0; i < HATCHES.length; i++) openK[i] = k(openK[i], open[i] ? 1 : 0, OPEN_SEC.hatch);
      canopyK = k(canopyK, canopyOpen ? 1 : 0, OPEN_SEC.canopy);
      if (engine) engine.k = k(engine.k, done ? 1 : 0, 1.4);
      paint(t);
    },

    dispose() {
      backCamera();
      // 改過的要還回去：艙罩、拆出來的蓋板、藏起來的零件、材質
      canopyAxis.quaternion.identity();
      canopyAxis.updateWorldMatrix(true, true);
      for (const c of canopyParts) if (c.home) c.home.attach(c.o);
      for (const s of split) { for (const x of s.subs) x.hinge.remove(x.sm); s.o.visible = s.v; }
      for (const h of hidden) h.o.visible = h.v;
      for (const l of lamps) { l.m.emissive.copy(l.emissive); l.m.emissiveIntensity = l.intensity; }
      for (const tq of toned) { tq.m.color.copy(tq.color); tq.m.roughness = tq.roughness; }
      pivot.remove(frame);
      for (const g of geos) g.dispose();
      for (const m of own) m.dispose();
    },
  };
}
