// 第 21 站 · 機械 蛛行機
// 玩法：蛛行機停在地台上，背上兩片翼板關著、燈沒亮。
//   1. 人走上地台，頂上鏡頭罩裡的鏡頭轉過來跟著人（不算一件事）。
//   2. 繞著它走一圈：走進每個輪子旁邊地上的小光圈，那一個輪子輪圈上的橘線就亮（六個輪子）。
//   3. 走進車尾後面的兩圈光：背上的翼板繞著鉸鏈翻起來（左、右各一片），看得到底下的凹艙。
//   4. 八件都做了，車身的橘色燈條亮、鏡片全亮。
// 來源：3D 建築班〈22_機械_蛛行機〉的 22_機械_蛛行機.glb，1:1，零件沒改。
// 原檔的做法：翼板有「關」「開」兩個姿勢，分別放在 `關_…`、`開_…` 兩組零件裡，沒有動畫；來源寫明沒有給任何動作的數字。
// 元宇宙班做的：
//   翼板打開的過程——把「關」那一組繞鉸鏈轉到「開」的位置。鉸鏈的方向、軸上的一點、角度是拿原檔兩個姿勢的頂點一對一算出來的
//   （轉過去以後跟原檔的「開」差不到 0.001 mm），數字寫在 WINGS。鉸鏈臂和撐桿原檔只有打開的樣子：轉的時候用「關」的那一份，開到底才換成「開」的那一份。
//   鏡頭跟著人轉（繞鏡頭罩的中軸）、輪圈和燈條和鏡片會亮、地上的小光圈：來源都沒有說，是玩法。
//   鏡頭醒著的時候把鏡頭罩調淡（不透明度 0.62 → 0.28）：原檔的罩子夜裡幾乎全黑，看不到裡面的鏡頭在轉。
// 座標：模型的原點在機身底下的地面，+z 是車頭（夾爪那一頭）、+x 是它自己的左邊；單位公尺。沒有轉、沒有位移，建地座標就是模型座標。

export const ORIGIN = { x: 0, y: 0, z: 0 };            // 要跟 stations.json 的 origin 一致
export const toModel = (lx, lz) => [lx + ORIGIN.x, lz + ORIGIN.z];
export const toPlot = (mx, mz) => [mx - ORIGIN.x, mz - ORIGIN.z];

// 六個輪子：輪心（原檔量的，離地 0.29 m）、站在哪裡會亮（輪心往外 1.3 m）
export const WHEELS = [
  { name: '左前輪', c: [1.6, 1.9], spot: [2.44, 2.89] },
  { name: '左中輪', c: [1.95, -0.2], spot: [3.24, -0.33] },
  { name: '左後輪', c: [1.6, -2.0], spot: [2.41, -3.02] },
  { name: '右後輪', c: [-1.6, -2.0], spot: [-2.41, -3.02] },
  { name: '右中輪', c: [-1.95, -0.2], spot: [-3.24, -0.33] },
  { name: '右前輪', c: [-1.6, 1.9], spot: [-2.44, 2.89] },
];
// 兩片翼板：站在哪一圈光裡會打開、鉸鏈的方向和軸上的一點、轉幾度、關著和打開時翼板的外框（都是原檔量的）
export const WINGS = [
  { name: '左翼板', ring: [1.25, -5.0], axis: [0.66792, -0.22998, 0.70781], hinge: [0.54713, 1.75255, 0.05315], deg: 51.8829, closed: [[0.084, 1.495, -1.585], [0.824, 1.924, -0.415]], open: [[0.114, 1.892, -1.534], [0.791, 2.579, -0.205]] },
  { name: '右翼板', ring: [-1.25, -5.0], axis: [0.66792, 0.22998, -0.70781], hinge: [-0.54713, 1.75255, 0.05315], deg: 51.8829, closed: [[-0.824, 1.495, -1.585], [-0.084, 1.924, -0.415]], open: [[-0.791, 1.892, -1.534], [-0.114, 2.579, -0.205]] },
];
// 鏡頭：繞鏡頭罩的中軸轉。人走上地台就醒（跟著人轉），走遠就轉回正前方
export const EYE = { pivot: [0, 0.4], y: 2.13, sleep: 15, rate: 2.6, lens: [0, 0.6075] };
export const ZONE = { wheel: 0.9, wing: 1.0 };          // 離光圈中心多近算走進去
export const OPEN_SEC = 1.8;                            // 翼板打開要幾秒
export const GLOW = { rim: 1.0, strip: 0.9, lens: [1.2, 2.4], dome: 0.28 };   // lens：醒著／八件做完；dome：鏡頭醒著的時候鏡頭罩的不透明度（原檔 0.62，夜裡幾乎全黑，看不到裡面的鏡頭）
const AMBER = 0xff9a2e;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (u) => u * u * (3 - 2 * u);
// 點 c 離線段 a→b 最近多遠（慢的機器一格走得遠：用「這一格從哪裡走到哪裡」判斷，才不會直接跨過光圈）
export const segDist = (a, b, c) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
  const u = l2 > 1e-9 ? clamp(((c[0] - a[0]) * dx + (c[1] - a[1]) * dz) / l2, 0, 1) : 0;
  return Math.hypot(a[0] + dx * u - c[0], a[1] + dz * u - c[1]);
};

export function setup({ THREE, station, model, plot, pivot, ui, player }) {
  plot.updateWorldMatrix(true, true);
  model.updateWorldMatrix(true, true);
  const base = pivot.position.y;                         // 地台面離地多高
  const padR = station.radius ?? station.data?.plotRadius ?? 7;
  // frame：跟著模型（一起放大），裡面用模型座標
  const frame = new THREE.Group();
  frame.name = '補_鉸鏈、轉軸和光圈';
  frame.position.copy(model.position);
  frame.scale.copy(model.scale);
  pivot.add(frame);
  frame.updateWorldMatrix(true, true);
  const own = [], geos = [];
  const tmpM = new THREE.Matrix4(), q = new THREE.Vector3();
  // 模型剛載入的時候整個有一段放大的動畫：要量模型座標，矩陣都當場算
  const invNow = () => { pivot.updateWorldMatrix(true, true); return model.matrixWorld.clone().invert(); };
  const meshesOf = (name) => { const o = model.getObjectByName(name), list = []; if (o) o.traverse((x) => { if (x.isMesh) list.push(x); }); return list; };

  // 一個網格照每個三角形的重心分成幾份（頂點共用，只換索引）；原來的網格藏起來，dispose 再放出來
  const splits = [];
  const splitMesh = (o, labels, classify) => {
    const g = o.geometry, pos = g.getAttribute('position'), idx = g.index;
    tmpM.multiplyMatrices(invNow(), o.matrixWorld);
    const P = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { q.fromBufferAttribute(pos, i).applyMatrix4(tmpM); P[i * 3] = q.x; P[i * 3 + 1] = q.y; P[i * 3 + 2] = q.z; }
    const buckets = labels.map(() => []);
    let stray = 0;
    const n = idx ? idx.count : pos.count;
    for (let t = 0; t < n; t += 3) {
      const a = idx ? idx.getX(t) : t, b = idx ? idx.getX(t + 1) : t + 1, c = idx ? idx.getX(t + 2) : t + 2;
      const k = classify((P[a * 3] + P[b * 3] + P[c * 3]) / 3, (P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1]) / 3, (P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2]) / 3);
      if (k < 0 || k >= labels.length) { stray++; continue; }
      buckets[k].push(a, b, c);
    }
    const subs = buckets.map((list, k) => {
      const sg = new THREE.BufferGeometry();
      for (const name of Object.keys(g.attributes)) sg.setAttribute(name, g.attributes[name]);
      sg.setIndex(list);
      const sm = new THREE.Mesh(sg, o.material);
      sm.name = labels[k];
      sm.position.copy(o.position); sm.quaternion.copy(o.quaternion); sm.scale.copy(o.scale);
      sm.frustumCulled = false;                          // 包圍球還是整個零件的
      o.parent.add(sm);
      sm.updateWorldMatrix(true, false);
      geos.push(sg);
      return sm;
    });
    splits.push({ o, v: o.visible, subs });
    o.visible = false;
    return { subs, tris: buckets.map((l) => l.length / 3), stray };
  };

  // ── 六個輪圈：一個零件照「離哪一個輪心最近」拆成六份，各有自己的材質 ──
  const rimMesh = meshesOf('腳_輪圈橘線')[0] || null;
  const nearestWheel = (x, z) => { let k = -1, best = 0.6; WHEELS.forEach((w, i) => { const d = Math.hypot(x - w.c[0], z - w.c[1]); if (d < best) { best = d; k = i; } }); return k; };
  const rim = rimMesh ? splitMesh(rimMesh, WHEELS.map((w) => `${w.name}_輪圈橘線`), (x, y, z) => nearestWheel(x, z)) : { subs: [], tris: [], stray: -1 };
  const rimMats = rim.subs.map((sm, i) => {
    const m = sm.material.clone();
    m.name = `補_${WHEELS[i].name}輪圈`;
    m.emissive.set(0xff6a1a); m.emissiveIntensity = 0;
    sm.material = m;
    own.push(m);
    return m;
  });

  // ── 車身的橘色燈條、鏡片：自己的材質 ──
  const stripMesh = meshesOf('身_橘色燈條')[0] || null;
  let stripMat = null, stripHome = null;
  if (stripMesh) {
    stripHome = stripMesh.material;
    stripMat = stripHome.clone();
    stripMat.name = '補_燈條';
    stripMat.emissive.set(0xff6a1a); stripMat.emissiveIntensity = 0;
    stripMesh.material = stripMat;
    own.push(stripMat);
  }
  const lensMesh = meshesOf('鏡_鏡片')[0] || null;
  let lensMat = null, lensHome = null;
  if (lensMesh) {
    lensHome = lensMesh.material;
    lensMat = lensHome.clone();
    lensMat.name = '補_鏡片';
    lensMat.emissive.set(0x7fc8ff); lensMat.emissiveIntensity = 0;
    lensMesh.material = lensMat;
    own.push(lensMat);
  }

  // 鏡頭罩：原檔是很深的半透明（不透明度 0.62），夜裡看不到裡面。鏡頭醒著的時候調淡，才看得到鏡頭轉過來
  const domeMesh = meshesOf('罩_鏡頭罩')[0] || null;
  let domeMat = null, domeHome = null;
  if (domeMesh) {
    domeHome = domeMesh.material;
    domeMat = domeHome.clone();
    domeMat.name = '補_鏡頭罩';
    domeMesh.material = domeMat;
    own.push(domeMat);
  }
  const domeFull = domeHome ? domeHome.opacity : 0.62;

  // ── 兩片翼板：「關」那一組照左右拆開，各掛在自己的鉸鏈上；「開」那一組藏起來當對照 ──
  const hinges = WINGS.map((w) => {
    const g = new THREE.Group();
    g.name = `補_鉸鏈_${w.name}`;
    g.position.set(w.hinge[0], w.hinge[1], w.hinge[2]);
    frame.add(g);
    return g;
  });
  frame.updateWorldMatrix(true, true);
  const axes = WINGS.map((w) => new THREE.Vector3(w.axis[0], w.axis[1], w.axis[2]).normalize());
  const sideOf = (x) => (x > 0 ? 0 : 1);                 // 0 左（+x）、1 右（−x）
  const wing = { panel: [null, null], mark: [null, null], inner: [null, null], openPanel: [null, null], openMark: [null, null], openInner: [null, null] };
  const wingTris = {};
  let wingStray = 0;
  for (const [node, key] of [['關_翼板', 'panel'], ['關_翼板橘標', 'mark'], ['關_翼板內面與鉸鏈', 'inner']]) {
    const o = meshesOf(node)[0];
    if (!o) continue;
    const s = splitMesh(o, WINGS.map((w) => `${w.name}_${node}`), (x) => sideOf(x));
    s.subs.forEach((sm, i) => { hinges[i].attach(sm); wing[key][i] = sm; });
    wingTris[key] = s.tris; wingStray += s.stray;
  }
  for (const [node, key] of [['開_翼板', 'openPanel'], ['開_翼板橘標', 'openMark'], ['開_翼板內面與鉸鏈', 'openInner']]) {
    const o = meshesOf(node)[0];
    if (!o) continue;
    const s = splitMesh(o, WINGS.map((w) => `${w.name}_${node}`), (x) => sideOf(x));
    s.subs.forEach((sm, i) => { sm.visible = false; wing[key][i] = sm; });
    wingTris[key] = s.tris; wingStray += s.stray;
  }

  // ── 鏡頭：鏡筒和鏡片掛在鏡頭罩中軸上的一個空群組，轉群組就是鏡頭在轉（要用的零件、材質上面都先找好了才搬） ──
  const eye = new THREE.Group();
  eye.name = '補_鏡頭轉軸';
  eye.position.set(EYE.pivot[0], EYE.y, EYE.pivot[1]);
  frame.add(eye);
  eye.updateWorldMatrix(true, true);
  const eyeParts = ['鏡_鏡筒', '鏡_鏡片'].map((n) => model.getObjectByName(n)).filter(Boolean).map((o) => ({ o, home: o.parent }));
  for (const c of eyeParts) { eye.attach(c.o); c.o.traverse((x) => { if (x.isMesh) x.frustumCulled = false; }); }

  // ── 光圈 ──
  const ringMat = new THREE.MeshBasicMaterial({ color: AMBER });
  ringMat.name = '補_光圈';
  const beamMat = new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
  beamMat.name = '補_光柱';
  own.push(ringMat, beamMat);
  const ringAt = (at, r, tube, tall) => {
    const g = new THREE.TorusGeometry(r, tube, 8, 40), ring = new THREE.Mesh(g, ringMat);
    ring.rotation.x = Math.PI / 2;
    const group = new THREE.Group();
    group.name = '補_光圈';
    group.position.set(at[0], 0.06, at[1]);
    group.add(ring);
    geos.push(g);
    const c = new THREE.CylinderGeometry(r, r, 1, 24, 1, true), beam = new THREE.Mesh(c, beamMat);
    c.translate(0, 0.5, 0);
    beam.scale.y = tall;
    group.add(beam);
    geos.push(c);
    frame.add(group);
    return group;
  };
  const rings = { wheels: WHEELS.map((w) => ringAt(w.spot, 0.5, 0.045, 0.4)), wings: WINGS.map((w) => ringAt(w.ring, 0.85, 0.06, 1.0)) };

  // ── 狀態 ──
  const lit = WHEELS.map(() => false), litK = WHEELS.map(() => 0);
  const open = WINGS.map(() => false), openK = WINGS.map(() => 0);
  let done = false, told = false, last = null, awake = false, woke = 0, yaw = 0, lensK = 0, stripK = 0, eyeK = 0;
  const p = new THREE.Vector3();
  const count = () => lit.filter(Boolean).length + open.filter(Boolean).length;
  const TOTAL = WHEELS.length + WINGS.length;
  const finish = () => {
    if (done || count() < TOTAL) return;
    done = true;
    ui.toast('蛛行機六個輪圈都亮了、兩片翼板都打開了。車身的橘色燈條亮起來了', 6000);
  };
  const paint = (t) => {
    WINGS.forEach((w, i) => {
      hinges[i].quaternion.setFromAxisAngle(axes[i], THREE.MathUtils.degToRad(w.deg) * ease(openK[i]));
      const full = openK[i] >= 1 && !!wing.openInner[i];
      if (wing.inner[i]) wing.inner[i].visible = !full;           // 鉸鏈臂和撐桿：開到底才換成原檔「開」的那一份
      if (wing.openInner[i]) wing.openInner[i].visible = full;
      rings.wings[i].visible = !open[i];
    });
    WHEELS.forEach((w, i) => {
      if (rimMats[i]) rimMats[i].emissiveIntensity = GLOW.rim * litK[i];
      rings.wheels[i].visible = !lit[i];
    });
    if (stripMat) stripMat.emissiveIntensity = GLOW.strip * stripK;
    if (lensMat) lensMat.emissiveIntensity = lensK;
    if (domeMat) domeMat.opacity = domeFull + (GLOW.dome - domeFull) * eyeK;
    eye.rotation.y = yaw;
    beamMat.opacity = 0.2 + 0.07 * Math.sin(t * 2.6);
  };
  paint(0);

  // 檢查用：一組東西現在的外框（模型座標）。拆出來的零件跟別份共用頂點，所以只算索引用到的頂點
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
  const norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  return {
    total: TOTAL,
    get count() { return count(); },
    get done() { return done; },
    get state() { return `${lit.map((b) => (b ? 1 : 0)).join('')}${open.map((b) => (b ? 1 : 0)).join('')}`; },
    get levels() {
      return {
        rims: litK.map((k) => +k.toFixed(2)), wings: openK.map((k) => +k.toFixed(3)), strip: +stripK.toFixed(2), lens: +lensK.toFixed(2),
        yawDeg: +((norm(yaw) * 180) / Math.PI).toFixed(1), awake, woke, dome: domeMat ? +domeMat.opacity.toFixed(2) : -1,
        inner: WINGS.map((w, i) => [!!(wing.inner[i] && wing.inner[i].visible), !!(wing.openInner[i] && wing.openInner[i].visible)]),
      };
    },
    get ringsShown() { return [...rings.wheels.map((r) => r.visible), ...rings.wings.map((r) => r.visible)]; },
    heights: { pad: +base.toFixed(3) },
    parts: {
      rimTris: rim.tris, rimStray: rim.stray, rimMats: rimMats.length, wingTris, wingStray,
      strip: !!stripMat, lens: !!lensMat, dome: !!domeMat, domeFull: +domeFull.toFixed(2), eye: eyeParts.length, splits: splits.length,
    },
    origin: ORIGIN, wheels: WHEELS, wings: WINGS, zone: ZONE, padR,
    // 檢查用：零件現在真的在哪（模型座標）
    measure() {
      const byName = (n) => model.getObjectByName(n);
      return {
        panel: WINGS.map((w, i) => boxOf([wing.panel[i]])),
        mark: WINGS.map((w, i) => boxOf([wing.mark[i]])),
        openPanel: WINGS.map((w, i) => boxOf([wing.openPanel[i]])),
        openMark: WINGS.map((w, i) => boxOf([wing.openMark[i]])),
        rims: rim.subs.map((sm) => boxOf([sm])),
        lens: boxOf([lensMesh]),
        barrel: boxOf(eyeParts.filter((c) => c.o.name === '鏡_鏡筒').map((c) => c.o)),
        dome: boxOf([byName('罩_鏡頭罩')]),
        body: boxOf([byName('身_上殼'), byName('身_下殼')]),
        tyres: boxOf([byName('腳_輪胎')]),
        claws: boxOf([byName('爪_橘色夾爪')]),
      };
    },
    // 檢查用：人現在在模型座標的哪裡——用公式算的、和用模型的矩陣算的，兩個要一樣
    where() {
      const l = station.toLocal(player.pos), f = toModel(l.x, l.z);
      q.set(player.pos.x, 0, player.pos.z).applyMatrix4(invNow());
      return { formula: [+f[0].toFixed(2), +f[1].toFixed(2)], matrix: [+q.x.toFixed(2), +q.z.toFixed(2)], scale: +pivot.scale.x.toFixed(3) };
    },

    // 腳下多高：只有地台。機器上不能走
    heightAt(lx, lz) {
      return Math.hypot(lx, lz) <= padR ? +base.toFixed(3) : 0;
    },

    onInteract() {
      if (done) return '蛛行機：六個輪圈都亮了、兩片翼板都打開了，車身的橘色燈條亮著。鏡頭還是會跟著你轉。';
      const todo = [];
      const dark = WHEELS.filter((w, i) => !lit[i]).map((w) => w.name);
      if (dark.length) todo.push(`繞著它走一圈，走進輪子旁邊地上的小光圈，那一個輪圈就亮（還沒亮：${dark.join('、')}）`);
      const shut = WINGS.filter((w, i) => !open[i]).map((w) => w.name);
      if (shut.length) todo.push(`走進車尾後面的光圈，背上的翼板翻起來（還沒開：${shut.join('、')}）`);
      return `機械 蛛行機：六支腳、腳底有輪子的機器，頂上一個鏡頭罩、車頭兩支夾爪手臂、背上兩片打得開的翼板（${count()} / ${TOTAL}）。${todo.join('；')}。`;
    },

    update(dt, t) {
      p.copy(station.toLocal(player.pos));
      const [mx, mz] = toModel(p.x, p.z);
      const jumped = !last || Math.hypot(mx - last[0], mz - last[1]) > 7;       // 被搬走了（搭車、站單、換站）：這一格不算「走過」
      const from = jumped ? [mx, mz] : last;
      last = [mx, mz];
      const r = Math.hypot(p.x, p.z);
      if (!told && !done && r < 18) {
        told = true;
        ui.toast('蛛行機停在這裡：繞著它走一圈，走進輪子旁邊的小光圈點亮輪圈（六個）；車尾後面兩圈光，打開背上的翼板', 6400);
      }
      if (r <= padR + 2) {
        WHEELS.forEach((w, i) => {
          if (!lit[i] && segDist(from, [mx, mz], w.spot) < ZONE.wheel) {
            lit[i] = true;
            if (count() < TOTAL) ui.toast(`${w.name}的輪圈亮了（${count()} / ${TOTAL}）`, 2600);
            finish();
          }
        });
        WINGS.forEach((w, i) => {
          if (!open[i] && segDist(from, [mx, mz], w.ring) < ZONE.wing) {
            open[i] = true;
            if (count() < TOTAL) ui.toast(`${w.name}翻起來了，底下是凹進去的艙（${count()} / ${TOTAL}）`, 3200);
            finish();
          }
        });
      }

      // 鏡頭：人在地台上就醒、跟著人轉；走遠（或被搬走）就睡、轉回正前方
      const de = Math.hypot(mx - EYE.pivot[0], mz - EYE.pivot[1]);
      if (!awake && r <= padR) { awake = true; woke++; }
      else if (awake && de > EYE.sleep) awake = false;
      const want = awake && de > 0.6 ? Math.atan2(mx - EYE.pivot[0], mz - EYE.pivot[1]) : awake ? yaw : 0;
      yaw += clamp(norm(want - yaw), -EYE.rate * dt, EYE.rate * dt);

      const k = (cur, to, sec) => cur + clamp(to - cur, -dt / sec, dt / sec);
      for (let i = 0; i < WHEELS.length; i++) litK[i] = k(litK[i], lit[i] ? 1 : 0, 0.5);
      for (let i = 0; i < WINGS.length; i++) openK[i] = k(openK[i], open[i] ? 1 : 0, OPEN_SEC);
      stripK = k(stripK, done ? 1 : 0, 1.2);
      const lensTo = done ? GLOW.lens[1] : awake ? GLOW.lens[0] : 0;
      lensK += clamp(lensTo - lensK, -dt * 2.4, dt * 2.4);
      eyeK = k(eyeK, awake || done ? 1 : 0, 0.8);
      paint(t);
    },

    dispose() {
      // 改過的要還回去：鏡頭、鉸鏈、拆出來的零件、材質
      eye.rotation.y = 0;
      eye.updateWorldMatrix(true, true);
      for (const c of eyeParts) if (c.home) c.home.attach(c.o);
      for (const h of hinges) h.quaternion.identity();
      for (const s of splits) { for (const sm of s.subs) if (sm.parent) sm.parent.remove(sm); s.o.visible = s.v; }
      if (stripMesh && stripHome) stripMesh.material = stripHome;
      if (lensMesh && lensHome) lensMesh.material = lensHome;
      if (domeMesh && domeHome) domeMesh.material = domeHome;
      pivot.remove(frame);
      for (const g of geos) g.dispose();
      for (const m of own) m.dispose();
    },
  };
}
