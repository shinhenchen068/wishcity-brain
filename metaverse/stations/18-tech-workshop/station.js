// 第 18 站 · 科技工坊
// 玩法：工坊還沒開燈。
//   1. 繞著工坊走一圈：L 形的房子有六面牆，走到哪一面牆前面，那一面的窗就亮（六面：左翼正面、左翼內側、主棟正面、右端、背面、左側）。
//      六面都亮了，屋頂的六個天窗也透出光。
//   2. 走進門口那一圈琥珀色的光，光把人托上綠屋頂。屋頂都能走（走不出屋簷）；走進屋角的玻璃圓頂，圓頂的燈亮、望遠鏡慢慢轉。
//   3. 七件都做了（六面牆＋圓頂），四片太陽能板也亮。要下去：回到屋頂上那一圈光。
// 來源：3D 建築班〈19_科技工坊〉19_科技工坊.glb，1:1，零件沒改。
// 元宇宙班改的：白牆、綠屋頂、圓頂地板、天窗玻璃的顏色在夜裡壓暗；窗玻璃、入口玻璃的反光調低；望遠鏡會繞圓頂的中心慢慢轉（原檔是固定的）。
// 元宇宙班補的：地上的小光圈（六面牆各一個）、門口和屋頂上的光圈。窗照「在哪一面牆上」分開亮是在著色器裡做的，零件沒有拆。
// 座標：這一站沒有轉（rotY 0）、有預設的圓形地台（模型的 y = 0 在地台面上，離地 0.24 m）。
//   模型座標 = 建地座標 + ORIGIN（x、z）；+z 是正面（朝廣場）。

export const ORIGIN = { x: 0, y: 0, z: -0.5 };          // 要跟 stations.json 的 origin 一致
// 以下的數字是來源〈00_說明〉寫的尺寸和量出來的零件範圍（glTF 座標：y 朝上、+z 是正面）
export const MAIN = { x0: -13.8, x1: 13.8, z0: -9, z1: 0 };       // 主棟 27.6 × 9 m
export const WING = { x0: -13.8, x1: -5, z0: 0, z1: 8 };          // 左翼：寬 8.8 m，比主棟正面多伸出 8 m
export const ROOF_Y = 11.2;                             // 綠屋頂的頂面
export const DOME = { c: [-9.4, 3.9], floor: 11.5, r: 3.1, near: 2.0 };      // 玻璃圓頂：中心、裡面地板的高度和半徑；走到離中心多近算走進去
// 六面牆：名字、站在哪個範圍算「走到這面牆前面」（[x0, x1, z0, z1]）、這面牆有幾扇窗（來源說明寫的）
export const FACES = [
  { name: '左翼正面', zone: [-12.4, -6.4, 9.2, 14.5], windows: 9 },
  { name: '左翼內側', zone: [-4.2, -1.8, 3.5, 8], windows: 9 },
  { name: '主棟正面', zone: [4.5, 12.5, 1.2, 6.5], windows: 12 },
  { name: '右端', zone: [15, 20, -7.5, -1.5], windows: 5 },
  { name: '背面', zone: [-9, 9, -15.5, -10.2], windows: 24 },
  { name: '左側', zone: [-20, -15, -5, 4.5], windows: 15 },
];
// 一扇窗（或一片門玻璃）的頂點在哪一面牆上：窗比牆面凸出 0.1 m 左右
export function faceOf(x, z) {
  if (x > 13.3) return 3;
  if (x < -13.3) return 5;
  if (z < -8.5) return 4;
  if (z > 7.5) return 0;
  if (z > 0.6) return 1;
  return 2;
}
export const LIFT = { ground: [0, 2.4], roof: [0, -5.2], top: 12.6, r: 1.3 };     // 門口的光圈、屋頂的落點；托到多高才平移（要高過屋簷和天窗）
export const RIDE = { rise: 2.0, move: 1.4, set: 0.6 };                          // 三段各幾秒：往上、平移、放下
export const CAM = { dist: 13, pitch: 0.38 };
export const GLOW = { windows: 0.75, skylight: 0.6, dome: 0.4, floor: 0.14, solar: 0.32 };     // 圓頂玻璃是四分之一透明的，自發光也只透出四分之一
const AMBER = 0xff9a2e, WINDOW = 0xffc98a;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (u) => u * u * (3 - 2 * u);
const inZone = (x, z, q) => x >= q[0] && x <= q[1] && z >= q[2] && z <= q[3];

// 屋頂上走得到的範圍（模型座標，往裡縮 0.4 m 不貼屋簷）
export function onRoof(x, z) {
  return (x >= MAIN.x0 + 0.4 && x <= MAIN.x1 - 0.4 && z >= MAIN.z0 + 0.4 && z <= MAIN.z1 - 0.4)
    || (x >= WING.x0 + 0.4 && x <= WING.x1 - 0.4 && z >= MAIN.z1 - 0.5 && z <= WING.z1 - 0.4);
}
export const inDome = (x, z) => Math.hypot(x - DOME.c[0], z - DOME.c[1]) <= DOME.r;
export const roofY = (x, z) => (inDome(x, z) ? DOME.floor : ROOF_Y);

export function setup({ THREE, station, model, plot, pivot, ui, player }) {
  plot.updateWorldMatrix(true, true);
  model.updateWorldMatrix(true, true);
  const base = pivot.position.y;
  const Y = (my) => +(base - ORIGIN.y + my).toFixed(3);          // 模型的高度 → 人腳下的高度
  const padR = station.radius ?? station.data?.plotRadius ?? 20;
  // frame：跟著模型，裡面用模型座標
  const frame = new THREE.Group();
  frame.name = '補_光圈和望遠鏡的轉軸';
  frame.position.copy(model.position);
  frame.scale.copy(model.scale);
  pivot.add(frame);
  frame.updateWorldMatrix(true, true);
  const own = [], geos = [];
  const tmpM = new THREE.Matrix4(), q = new THREE.Vector3();
  // 模型剛載入的時候整棟有一段放大的動畫：要量模型座標，矩陣都當場算
  const invNow = () => { model.updateWorldMatrix(true, true); frame.updateWorldMatrix(true, true); return model.matrixWorld.clone().invert(); };

  // ── 材質 ──
  const matOf = (name) => { let m = null; model.traverse((o) => { if (!m && o.isMesh && o.material && o.material.name === name) m = o.material; }); return m; };
  const toned = [];
  const tone = (name, k, rough) => {
    const m = matOf(name);
    if (m) { toned.push({ m, color: m.color.clone(), roughness: m.roughness }); if (k !== 1) m.color.multiplyScalar(k); if (rough) m.roughness = rough; }
    return m;
  };
  tone('白牆板', 0.62, 0.85);
  tone('綠屋頂', 0.75);
  tone('圓頂地板', 0.6);          // 沒亮的時候暗一點，亮了才看得出來
  tone('天窗玻璃', 0.5);
  // 窗、入口玻璃：每個頂點記它在哪一面牆上（aFace），著色器照 uFace[6] 一面一面亮
  const U = { face: { value: [0, 0, 0, 0, 0, 0] } };
  const faceTris = [0, 0, 0, 0, 0, 0], doorTris = [0, 0, 0, 0, 0, 0];
  const tagged = [], patched = [];
  const tag = (nodeName, tally) => {
    const node = model.getObjectByName(nodeName);
    if (!node) return 0;
    const inv = invNow();
    let n = 0;
    node.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry, pos = g.getAttribute('position'), a = new Float32Array(pos.count);
      tmpM.multiplyMatrices(inv, o.matrixWorld);
      for (let i = 0; i < pos.count; i++) { q.fromBufferAttribute(pos, i).applyMatrix4(tmpM); a[i] = faceOf(q.x, q.z); }
      g.setAttribute('aFace', new THREE.BufferAttribute(a, 1));
      tagged.push(g);
      const idx = g.index, tris = idx ? idx.count / 3 : pos.count / 3;
      for (let t = 0; t < tris; t++) tally[a[idx ? idx.getX(t * 3) : t * 3]]++;
      n += tris;
    });
    return n;
  };
  const windowTris = tag('窗_玻璃', faceTris), entryTris = tag('門_入口玻璃', doorTris);
  const patch = (name, key) => {
    const m = tone(name, 1, 0.4);
    if (!m) return null;
    patched.push({ m, obc: m.onBeforeCompile, key: m.customProgramCacheKey });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uFace = U.face;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aFace;\nvarying float vFace;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFace = aFace;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vFace;\nuniform float uFace[6];')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float faceK = 0.0;
          for (int i = 0; i < 6; i++) { if (abs(vFace - float(i)) < 0.5) faceK = uFace[i]; }
          totalEmissiveRadiance += vec3(1.0, 0.72, 0.42) * ${GLOW.windows.toFixed(2)} * faceK;`);
    };
    m.customProgramCacheKey = () => key;
    m.needsUpdate = true;
    return m;
  };
  const glass = patch('窗玻璃', 'techlab18-window'), entry = patch('入口玻璃', 'techlab18-entry');
  // 做了才亮的：天窗（六面都亮）、圓頂的玻璃和地板（走進圓頂）、太陽能板（七件都做完）
  const lamps = [];
  const lampOf = (name, color, full) => {
    const m = matOf(name);
    if (!m) return null;
    const l = { m, full, k: 0, emissive: m.emissive.clone(), intensity: m.emissiveIntensity };
    lamps.push(l);
    m.emissive.set(color); m.emissiveIntensity = 0;
    return l;
  };
  const skylight = lampOf('天窗玻璃', 0xffb261, GLOW.skylight);
  const domeGlass = lampOf('圓頂玻璃', 0xffd9a6, GLOW.dome), domeFloor = lampOf('圓頂地板', 0xffc27a, GLOW.floor);
  const solar = lampOf('太陽能板', 0x3f78ff, GLOW.solar);

  // ── 望遠鏡：繞圓頂的中心轉 ──
  const scopeAxis = new THREE.Group();
  scopeAxis.name = '補_望遠鏡的轉軸';
  scopeAxis.position.set(DOME.c[0], 0, DOME.c[1]);
  frame.add(scopeAxis);
  scopeAxis.updateWorldMatrix(true, true);
  const scope = model.getObjectByName('圓頂_望遠鏡');
  const scopeHome = scope ? scope.parent : null;
  if (scope) { scopeAxis.attach(scope); scope.traverse((o) => { if (o.isMesh) o.frustumCulled = false; }); }

  // ── 光圈 ──
  const ringMat = new THREE.MeshBasicMaterial({ color: AMBER });
  ringMat.name = '補_光圈';
  const beamMat = new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
  beamMat.name = '補_光柱';
  own.push(ringMat, beamMat);
  const ringAt = (at, y, r, tube, tall) => {
    const g = new THREE.TorusGeometry(r, tube, 8, 48), ring = new THREE.Mesh(g, ringMat);
    ring.rotation.x = Math.PI / 2;
    const group = new THREE.Group();
    group.name = '補_光圈';
    group.position.set(at[0], y, at[1]);
    group.add(ring);
    geos.push(g);
    if (tall) {
      const c = new THREE.CylinderGeometry(r, r, 1, 28, 1, true), beam = new THREE.Mesh(c, beamMat);
      c.translate(0, 0.5, 0);
      beam.scale.y = tall;
      group.add(beam);
      geos.push(c);
    }
    frame.add(group);
    return group;
  };
  const centerOf = (zq) => [(zq[0] + zq[1]) / 2, (zq[2] + zq[3]) / 2];
  const rings = {
    ground: ringAt(LIFT.ground, 0.08, LIFT.r - 0.15, 0.09, 1.5),
    roof: ringAt(LIFT.roof, ROOF_Y + 0.08, LIFT.r - 0.15, 0.08, 1.2),
    faces: FACES.map((f) => ringAt(centerOf(f.zone), 0.07, 0.8, 0.06, 0.9)),
  };

  // ── 狀態 ──
  const lit = FACES.map(() => false), faceK = FACES.map(() => 0);
  let level = 0, domeLit = false, done = false, armed = true, ride = null, last = null, saved = null;
  let told = false, toldRoof = false, toldSky = false, ups = 0, downs = 0, carried = 0, pulled = 0, scopeTurn = 0;
  const p = new THREE.Vector3(), v = new THREE.Vector3();
  const moveTo = (mx, mz) => { v.set(mx - ORIGIN.x, 0, mz - ORIGIN.z); plot.localToWorld(v); player.pos.x = v.x; player.pos.z = v.z; };
  const dist = (mx, mz, c) => Math.hypot(mx - c[0], mz - c[1]);
  const facesLit = () => lit.filter(Boolean).length;
  const count = () => facesLit() + (domeLit ? 1 : 0);
  const rideCamera = () => {
    if (!saved) saved = { dist: player.dist, pitch: player.pitch };
    player.dist = Math.max(player.dist, CAM.dist); player.pitch = CAM.pitch;
  };
  const backCamera = () => { if (saved) { player.dist = saved.dist; player.pitch = saved.pitch; saved = null; } };
  const release = () => { ride = null; level = 0; armed = false; backCamera(); };
  // 被托著的時候在哪：u 從 0（門口地上）到 1（屋頂落點），三段
  const rideAt = (phase, u) => {
    const e = ease(u), G = LIFT.ground, R = LIFT.roof;
    if (phase === 0) return [G[0], e * LIFT.top, G[1]];
    if (phase === 1) return [G[0] + (R[0] - G[0]) * e, LIFT.top, G[1] + (R[1] - G[1]) * e];
    return [R[0], LIFT.top + (ROOF_Y - LIFT.top) * e, R[1]];
  };
  const ridePoint = () => (ride.up ? rideAt(ride.phase, ride.u) : rideAt(2 - ride.phase, 1 - ride.u));
  const carry = () => {
    const [mx, h, mz] = ridePoint();
    moveTo(mx, mz);
    player.y = Y(h);
    player.group.position.set(player.pos.x, player.y, player.pos.z);      // 球這一格就擺過去（主程式是先擺球、再算站）
    return [mx, mz];
  };
  const finish = () => {
    if (done || count() < FACES.length + 1) return;
    done = true;
    ui.toast('科技工坊整座都亮了：六面牆的窗、天窗、玻璃圓頂，四片太陽能板也亮了。要下去，回到屋頂上那一圈光', 6400);
  };
  const paint = (t) => {
    for (let i = 0; i < FACES.length; i++) { U.face.value[i] = faceK[i]; rings.faces[i].visible = !lit[i] && level === 0 && !ride; }
    for (const l of lamps) l.m.emissiveIntensity = l.full * l.k;
    beamMat.opacity = 0.22 + 0.07 * Math.sin(t * 2.6);
    rings.ground.visible = level === 0 && !ride;
    rings.roof.visible = level === 1 && !ride;
    scopeAxis.rotation.y = scopeTurn;
  };
  paint(0);

  return {
    total: FACES.length + 1,
    get count() { return count(); },
    get done() { return done; },
    get state() { return `${lit.map((b) => (b ? 1 : 0)).join('')}${domeLit ? 1 : 0}`; },
    get level() { return level; },
    get riding() { return !!ride; },
    get phase() { return ride ? ride.phase : -1; },
    get rideUp() { return ride ? ride.up : null; },
    get armed() { return armed; },
    get ups() { return ups; },
    get downs() { return downs; },
    get carried() { return carried; },
    get pulled() { return pulled; },
    get faceLevels() { return U.face.value.map((k) => +k.toFixed(2)); },
    get lampLevels() { const f = (l) => (l ? +l.k.toFixed(2) : -1); return { skylight: f(skylight), dome: f(domeGlass), floor: f(domeFloor), solar: f(solar) }; },
    get ringsShown() { return [rings.ground.visible, rings.roof.visible, ...rings.faces.map((r) => r.visible)]; },
    get scopeTurn() { return +scopeTurn.toFixed(3); },
    heights: { pad: Y(0), roof: Y(ROOF_Y), dome: Y(DOME.floor), top: Y(LIFT.top) },
    parts: { windowTris, entryTris, faceTris, doorTris, glass: !!glass, entry: !!entry, lamps: lamps.length, toned: toned.length, scope: !!scope },
    origin: ORIGIN, faces: FACES, lift: LIFT, dome: DOME, cam: CAM, rideTimes: RIDE, roofTop: ROOF_Y, padR,
    onRoof, roofY, inDome, faceOf,
    // 檢查用：量零件現在真的在哪（模型座標）
    measure() {
      const inv = invNow(), m = new THREE.Matrix4();
      const box = (name) => {
        const node = name === '望遠鏡' ? scope : model.getObjectByName(name);
        if (!node) return null;
        const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
        node.traverse((o) => {
          if (!o.isMesh) return;
          const a = o.geometry.getAttribute('position');
          m.multiplyMatrices(inv, o.matrixWorld);
          for (let i = 0; i < a.count; i++) {
            q.fromBufferAttribute(a, i).applyMatrix4(m);
            b[0] = Math.min(b[0], q.x); b[1] = Math.min(b[1], q.y); b[2] = Math.min(b[2], q.z); b[3] = Math.max(b[3], q.x); b[4] = Math.max(b[4], q.y); b[5] = Math.max(b[5], q.z);
          }
        });
        return b.map((n) => +n.toFixed(2));
      };
      return { roof: box('頂_綠屋頂'), domeFloor: box('圓頂_地板'), scope: box('望遠鏡'), steps: box('基_入口台階'), skylight: box('頂_天窗玻璃') };
    },

    // 腳下多高：屋頂在地面的正上方，所以要記住人在不在屋頂上——只有被門口的光圈托上去才算
    heightAt(lx, lz) {
      if (ride) return Y(ridePoint()[1]);
      if (level === 1) return Y(roofY(lx + ORIGIN.x, lz + ORIGIN.z));
      return Math.hypot(lx, lz) <= padR ? Y(0) : 0;
    },

    onInteract() {
      if (done) return '科技工坊整座都亮了：六面牆的窗、天窗、玻璃圓頂、太陽能板。還想上綠屋頂，走進門口那一圈光。';
      const todo = [];
      const left = FACES.filter((f, i) => !lit[i]).map((f) => f.name);
      if (left.length) todo.push(`繞著工坊走一圈，走到哪一面牆前面（地上有小光圈），那一面的窗就亮（還沒亮：${left.join('、')}）`);
      if (!domeLit) todo.push('走進門口那一圈琥珀色的光上綠屋頂，再走進屋角的玻璃圓頂');
      return `科技工坊：L 形的三層樓，綠屋頂上六個天窗、四片太陽能板，屋角一個玻璃觀測圓頂（${count()} / ${FACES.length + 1}）。${todo.join('；')}。`;
    },

    update(dt, t) {
      p.copy(station.toLocal(player.pos));
      let mx = p.x + ORIGIN.x, mz = p.z + ORIGIN.z;
      const jumped = last && Math.hypot(mx - last[0], mz - last[1]) > 7;       // 被搬走了（搭車、站單、換站）
      if ((ride || level === 1) && jumped) { release(); carried++; }

      if (ride) {
        const T = [RIDE.rise, RIDE.move, RIDE.set];
        ride.u = Math.min(1, ride.u + dt / T[ride.up ? ride.phase : 2 - ride.phase]);
        if (ride.u >= 1 && ride.phase < 2) { ride.phase++; ride.u = 0; }
        [mx, mz] = carry();
        if (ride.u >= 1 && ride.phase === 2) {
          const up = ride.up;
          ride = null; armed = false;
          if (up) {
            level = 1; ups++;
            if (!toldRoof) { toldRoof = true; ui.toast('到綠屋頂了。往左前方走，走進屋角的玻璃圓頂；要下去，回到這一圈光', 6400); }
          } else { level = 0; downs++; backCamera(); }
        }
      } else {
        if (level === 0) {
          if (!told && !done && Math.hypot(p.x, p.z) < 34) {
            told = true;
            ui.toast('科技工坊還沒開燈：繞著工坊走一圈，走到哪一面牆前面，那一面的窗就亮。門口那一圈光可以上綠屋頂', 6400);
          }
          for (let i = 0; i < FACES.length; i++) {
            if (!lit[i] && inZone(mx, mz, FACES[i].zone)) {
              lit[i] = true;
              const n = facesLit();
              if (n < FACES.length) ui.toast(`${FACES[i].name}的窗亮了（${n} / ${FACES.length} 面）`, 3000);
              else if (!toldSky) { toldSky = true; if (!domeLit) ui.toast('六面牆的窗都亮了，屋頂的天窗也透出光。走進門口那一圈光上綠屋頂，再走進玻璃圓頂', 6400); }
              finish();
            }
          }
        } else {
          // 屋頂上：走不出去（沿著屋簷滑）
          if (last && !onRoof(mx, mz)) {
            if (onRoof(mx, last[1])) mz = last[1];
            else if (onRoof(last[0], mz)) mx = last[0];
            else { mx = last[0]; mz = last[1]; }
            pulled++;
            moveTo(mx, mz);
          }
          if (!domeLit && dist(mx, mz, DOME.c) < DOME.near) {
            domeLit = true;
            if (count() < FACES.length + 1) ui.toast('玻璃圓頂的燈亮了，望遠鏡慢慢轉起來', 3600);
            finish();
          }
        }
        const spot = level === 1 ? LIFT.roof : LIFT.ground, d = dist(mx, mz, spot);
        if (!armed && d > LIFT.r + 0.8) armed = true;        // 剛被放下來：要先走出光圈，再走進來才算
        if (armed && d < LIFT.r) {
          ride = { up: level === 0, phase: 0, u: 0 };
          if (level === 0) rideCamera();
          [mx, mz] = carry();
        }
      }
      last = [mx, mz];

      const k = (cur, to, sec) => cur + clamp(to - cur, -dt / sec, dt / sec);
      for (let i = 0; i < FACES.length; i++) faceK[i] = k(faceK[i], lit[i] ? 1 : 0, 0.9);
      if (skylight) skylight.k = k(skylight.k, facesLit() === FACES.length ? 1 : 0, 1.2);
      if (domeGlass) domeGlass.k = k(domeGlass.k, domeLit ? 1 : 0, 1.0);
      if (domeFloor) domeFloor.k = k(domeFloor.k, domeLit ? 1 : 0, 1.0);
      if (solar) solar.k = k(solar.k, done ? 1 : 0, 1.4);
      if (domeLit) scopeTurn = (scopeTurn + dt * 0.35) % (Math.PI * 2);
      paint(t);
    },

    dispose() {
      ride = null; level = 0; backCamera();
      // 改過的要還回去：望遠鏡、材質、窗的頂點記號
      scopeAxis.rotation.y = 0;
      scopeAxis.updateWorldMatrix(true, true);
      if (scope && scopeHome) scopeHome.attach(scope);
      for (const l of lamps) { l.m.emissive.copy(l.emissive); l.m.emissiveIntensity = l.intensity; }
      for (const x of patched) { x.m.onBeforeCompile = x.obc; x.m.customProgramCacheKey = x.key; x.m.needsUpdate = true; }
      for (const tq of toned) { tq.m.color.copy(tq.color); tq.m.roughness = tq.roughness; }
      for (const g of tagged) g.deleteAttribute('aFace');
      pivot.remove(frame);
      for (const g of geos) g.dispose();
      for (const m of own) m.dispose();
    },
  };
}
