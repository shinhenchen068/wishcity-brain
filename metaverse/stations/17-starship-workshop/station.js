// 第 17 站 · 星艦設計科技工坊
// 玩法：屋頂上的吊車把人吊上去。
//   1. 人走近，左側翼屋頂上的吊車轉到正面、把吊鉤放到地面。走進吊鉤底下那一圈光，吊鉤把人吊起來、
//      從建築左邊繞一圈、放到左側翼的屋頂上。
//   2. 屋頂都能走：兩邊側翼的屋頂、拱頂（走得到屋脊，離地 17.2 m）、後面架高的起降坪。
//      起降坪上畫著三個圓，各走進去一次，那個圓的標線就亮、上面立起一道淡淡的光。
//   3. 三個圓都亮了，整座工坊的窗和大門兩邊的燈槽亮。要下去：回到屋頂上吊鉤底下那一圈光，吊車照原路把人放回地面。
// 來源：3D 建築班〈18_星艦設計科技工坊〉18_星艦設計科技工坊.glb，1:1，零件沒改。
// 元宇宙班改的：吊車會動（原檔是固定的：吊臂水平、朝棚廠）。吊車塔是一整個零件，開站的時候照高度分成「塔身」和「駕駛艙＋吊臂」兩份，
//   上面那一份連同駕駛艙的窗、吊索、吊鉤繞塔的中軸轉；吊索會拉長。白牆、拱頂、起降坪、通風箱、燈槽的顏色在夜裡壓暗。
// 元宇宙班補的：地上和屋頂上的光圈、起降圓中心的小光圈、亮了以後圓上面那道光。
// 座標：這一站沒有轉（rotY 0）、沒有地台（pad false）。模型座標 = 建地座標 + ORIGIN（x、z）；模型的 y = 0 是地面、+z 是正面（朝廣場）。

export const ORIGIN = { x: 0, y: 0, z: -9.5 };          // 要跟 stations.json 的 origin 一致
// 以下的數字都是來源建模腳本 build_workshop.py 裡的（換成 glTF 座標：y 朝上、z = −腳本的 y）
export const HX = 20, HZ = 18, WX = 28;                 // 棚廠半寬、半深；含側翼的半寬
export const ROOF = { wing: 10.95, pad: 11.2, eave: 11.2, crest: 17.2 };
const R_ROOF = (HX * HX + (ROOF.crest - ROOF.eave) ** 2) / (2 * (ROOF.crest - ROOF.eave)), ZC_ROOF = ROOF.crest - R_ROOF;
export const vaultY = (x) => ZC_ROOF + Math.sqrt(Math.max(R_ROOF * R_ROOF - x * x, 0));      // 拱頂的高度（只跟 x 有關）
export const PAD = { x: 24, z0: -42, z1: -18.3, cz: -30.3, circles: [-13.5, 0, 13.5], r: 4.5, near: 3.0 };
export const CRANE = { axis: [-24, 14], reach: 8.9, split: 20.58, hook0: 17.4, cableTop: 21.1, cable0: 2.6, hang: 1.75 };
// 吊車的姿勢：theta 是上半部繞塔轉幾度（0 = 原檔，吊臂朝 +x；−90 = 朝正面；−180 = 朝建築左邊外面；−270 = 朝後，在側翼屋頂上方）
// drop 是吊索比原檔多放幾公尺
export const POSE = {
  rest: { theta: 0, drop: 0 },
  ground: { theta: -90, drop: +(CRANE.hook0 - CRANE.hang).toFixed(3) },
  roof: { theta: -270, drop: +(CRANE.hook0 - CRANE.hang - ROOF.wing).toFixed(3) },
  carry: 3.0,                                           // 轉的時候吊索放多長：人的底離地 12.65 m，比屋頂的欄杆（12.2 m）高
};
const D2R = Math.PI / 180;
export const hookXZ = (theta) => [+(CRANE.axis[0] + Math.cos(theta * D2R) * CRANE.reach).toFixed(3), +(CRANE.axis[1] - Math.sin(theta * D2R) * CRANE.reach).toFixed(3)];
export const SPOT = { ground: hookXZ(POSE.ground.theta), roof: hookXZ(POSE.roof.theta), r: 1.3, call: 32 };
export const SPEED = { slew: 36, hoist: 5 };            // 沒載人的時候：每秒轉幾度、吊索每秒收放幾公尺
export const RIDE = { hoist: 2.6, slew: 5.2, set: 0.7 };  // 載人的時候三段各幾秒：吊起來、轉半圈、放下
export const CAM = { dist: 16, pitch: 0.3, deg: -20 };
const AMBER = 0xff9a2e, WINDOW = 0xffc98a;
const TONE = [['白牆', 0.6, 0.85], ['屋頂通風箱', 0.6, 0], ['門框燈槽', 0.45, 0], ['拱頂金屬板', 0.7, 0.8], ['起降坪', 0.6, 0]];
export const GLOW = { windows: 0.85, grooves: 0.9 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (u) => u * u * (3 - 2 * u);
const toward = (cur, to, step) => cur + clamp(to - cur, -step, step);

// 屋頂上走得到的範圍（模型座標）：兩邊側翼的屋頂＋拱頂（往裡縮 0.4 m，不貼欄杆）、後面的起降坪
export function onRoof(x, z) {
  const ax = Math.abs(x);
  return (ax <= WX - 0.4 && Math.abs(z) <= HZ - 0.4) || (ax < HX && Math.abs(z) <= HZ + 0.2) || (ax <= PAD.x - 0.4 && z >= PAD.z0 + 0.4 && z <= -(HZ - 0.4));
}
export function roofY(x, z) {
  if (Math.abs(x) < HX && z > PAD.z1) return vaultY(x);
  if (z <= -(HZ + 0.15)) return ROOF.pad;
  return ROOF.wing;
}

export function setup({ THREE, station, model, plot, pivot, ui, player }) {
  plot.updateWorldMatrix(true, true);
  model.updateWorldMatrix(true, true);
  const base = pivot.position.y;
  const Y = (my) => +(base - ORIGIN.y + my).toFixed(3);          // 模型的高度 → 人腳下的高度
  // frame：跟著模型，裡面用模型座標
  const frame = new THREE.Group();
  frame.name = '補_吊車的轉軸和光圈';
  frame.position.copy(model.position);
  frame.scale.copy(model.scale);
  pivot.add(frame);
  frame.updateWorldMatrix(true, true);
  const own = [], geos = [];
  const tmpM = new THREE.Matrix4(), q = new THREE.Vector3();
  // 模型剛載入的時候整棟有一段放大的動畫（0.86 → 1）：要量模型座標，矩陣都當場算，不要存開站那一刻的
  const invNow = () => { model.updateWorldMatrix(true, true); frame.updateWorldMatrix(true, true); return model.matrixWorld.clone().invert(); };

  // ── 吊車：把吊車塔分成塔身（不動）和上半部（駕駛艙、天線、吊臂；會轉）──
  const slew = new THREE.Group();
  slew.name = '補_吊車的轉軸';
  slew.position.set(CRANE.axis[0], 0, CRANE.axis[1]);
  frame.add(slew);
  const moved = [];
  const tower = model.getObjectByName('吊_吊車塔');
  let towerMesh = null, upper = null, oldIndex = null, upperTris = 0, mastTris = 0;
  if (tower) tower.traverse((o) => { if (!towerMesh && o.isMesh) towerMesh = o; });
  if (towerMesh && towerMesh.geometry.index) {
    const g = towerMesh.geometry, pos = g.getAttribute('position'), idx = g.index;
    tmpM.multiplyMatrices(invNow(), towerMesh.matrixWorld);
    const ys = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) ys[i] = q.fromBufferAttribute(pos, i).applyMatrix4(tmpM).y;
    const up = [], down = [];
    for (let i = 0; i < idx.count; i += 3) {
      const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2);
      (Math.min(ys[a], ys[b], ys[c]) >= CRANE.split ? up : down).push(a, b, c);      // 整個三角形都在塔身頂（20.6 m）以上的算上半部
    }
    upperTris = up.length / 3; mastTris = down.length / 3;
    if (upperTris && mastTris) {
      oldIndex = idx;
      g.setIndex(down);
      const g2 = new THREE.BufferGeometry();
      for (const name of Object.keys(g.attributes)) g2.setAttribute(name, g.getAttribute(name));
      g2.setIndex(up);
      geos.push(g2);
      upper = new THREE.Mesh(g2, towerMesh.material);
      upper.name = '補_吊車上半部';
      upper.position.copy(towerMesh.position); upper.quaternion.copy(towerMesh.quaternion); upper.scale.copy(towerMesh.scale);
      upper.frustumCulled = false;
      towerMesh.parent.add(upper);
      upper.updateWorldMatrix(true, true);
      slew.attach(upper);
    }
  }
  const cabGlass = model.getObjectByName('吊_駕駛艙窗'), cable = model.getObjectByName('吊_吊索'), hook = model.getObjectByName('吊_吊鉤');
  const cableG = new THREE.Group(), hookG = new THREE.Group();
  cableG.name = '補_吊索的上端'; hookG.name = '補_吊鉤';
  cableG.position.set(CRANE.reach, CRANE.cableTop, 0);
  slew.add(cableG, hookG);
  slew.updateWorldMatrix(true, true);
  if (cabGlass) { moved.push([cabGlass, cabGlass.parent]); slew.attach(cabGlass); }
  if (cable) { moved.push([cable, cable.parent]); cableG.attach(cable); }
  if (hook) { moved.push([hook, hook.parent]); hookG.attach(hook); }
  for (const g of [slew]) g.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });

  // ── 材質 ──
  const matOf = (name) => { let m = null; model.traverse((o) => { if (!m && o.isMesh && o.material && o.material.name === name) m = o.material; }); return m; };
  const toned = [];
  for (const [name, k, rough] of TONE) {
    const m = matOf(name);
    if (m) { toned.push({ m, color: m.color.clone(), roughness: m.roughness }); m.color.multiplyScalar(k); if (rough) m.roughness = rough; }
  }
  // 窗、門框燈槽：做完才亮
  const lamps = [];
  const lampOf = (name, color, full) => {
    const m = matOf(name);
    if (m) { lamps.push({ m, full, emissive: m.emissive.clone(), intensity: m.emissiveIntensity }); m.emissive.set(color); m.emissiveIntensity = 0; }
    return m;
  };
  const glass = lampOf('窗玻璃', WINDOW, GLOW.windows), grooves = lampOf('門框燈槽', 0xeaf6ff, GLOW.grooves);
  // 起降坪的標線：三個圓各自亮（照世界座標離哪個圓心近），三個都亮外框線才亮
  const U = { lit: { value: [0, 0, 0] }, all: { value: 0 }, c: { value: PAD.circles.map((cx) => frame.localToWorld(new THREE.Vector3(cx, ROOF.pad, PAD.cz))) } };
  const mark = matOf('起降坪標線');
  let markOld = null;
  if (mark) {
    markOld = { obc: mark.onBeforeCompile, key: mark.customProgramCacheKey };
    mark.onBeforeCompile = (sh) => {
      sh.uniforms.uPadLit = U.lit; sh.uniforms.uPadAll = U.all; sh.uniforms.uPadC = U.c;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPadW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPadW = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPadW;\nuniform float uPadLit[3];\nuniform float uPadAll;\nuniform vec3 uPadC[3];')
        .replace('#include <color_fragment>', `#include <color_fragment>
          float padK = uPadAll;
          for (int i = 0; i < 3; i++) { if (distance(vPadW.xz, uPadC[i].xz) < ${(PAD.r + 0.4).toFixed(1)}) padK = uPadLit[i]; }
          diffuseColor.rgb *= mix(0.42, 1.0, padK);`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.86, 0.95, 1.0) * 0.85 * padK;');
    };
    mark.customProgramCacheKey = () => 'workshop17-pad';
    mark.needsUpdate = true;
  }

  // ── 光圈、光柱 ──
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
  const rings = {
    ground: ringAt(SPOT.ground, 0.1, SPOT.r - 0.15, 0.09, 1.5),
    roof: ringAt(SPOT.roof, ROOF.wing + 0.08, SPOT.r - 0.15, 0.08, 1.2),
    pads: PAD.circles.map((cx) => ringAt([cx, PAD.cz], ROOF.pad + 0.08, 1.0, 0.07, 2.2)),
  };
  // 亮了的圓上面那道光：開口的圓柱，下面亮、上面淡掉
  const glowGeo = new THREE.CylinderGeometry(PAD.r - 0.25, PAD.r - 0.25, 1, 48, 1, true);
  glowGeo.translate(0, 0.5, 0);
  {
    const pos = glowGeo.getAttribute('position'), col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { const k = (1 - pos.getY(i)) ** 2; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k; }
    glowGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  geos.push(glowGeo);
  const glows = PAD.circles.map((cx) => {
    const m = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, vertexColors: true, fog: false });
    m.name = '補_起降圓的光';
    own.push(m);
    const mesh = new THREE.Mesh(glowGeo, m);
    mesh.position.set(cx, ROOF.pad + 0.05, PAD.cz);
    mesh.scale.y = 9;
    mesh.visible = false;
    frame.add(mesh);
    return mesh;
  });

  // ── 狀態 ──
  let level = 0, lifted = false, done = false, called = false, armed = true;
  const pads = [false, false, false], padGlow = [0, 0, 0];
  let theta = POSE.rest.theta, drop = POSE.rest.drop, ride = null, last = null, saved = null;
  let lampK = 0, told = false, toldRoof = false, ups = 0, downs = 0, carried = 0, pulled = 0;
  const p = new THREE.Vector3(), v = new THREE.Vector3();
  const moveTo = (mx, mz) => { v.set(mx - ORIGIN.x, 0, mz - ORIGIN.z); plot.localToWorld(v); player.pos.x = v.x; player.pos.z = v.z; };
  const dist = (mx, mz, c) => Math.hypot(mx - c[0], mz - c[1]);
  const count = () => (lifted ? 1 : 0) + pads.filter(Boolean).length;
  const yawOf = (deg) => {
    const a = plot.localToWorld(v.set(0, 0, 0)).clone(), b = plot.localToWorld(v.set(Math.sin(deg * D2R), 0, Math.cos(deg * D2R)));
    return Math.atan2(b.x - a.x, b.z - a.z);
  };
  const rideCamera = () => {
    if (!saved) saved = { dist: player.dist, pitch: player.pitch };
    player.dist = Math.max(player.dist, CAM.dist); player.pitch = CAM.pitch; player.yaw = yawOf(CAM.deg);   // 鏡頭在建築的正面偏左，看得到吊車和被吊著的人
  };
  const backCamera = () => { if (saved) { player.dist = saved.dist; player.pitch = saved.pitch; saved = null; } };
  const release = () => { ride = null; level = 0; armed = false; backCamera(); };
  const hangY = () => Y(CRANE.hook0 - drop - CRANE.hang);          // 被吊著的時候，人腳下算多高
  const want = () => (level === 1 ? POSE.roof : POSE.ground);
  const at = (pose) => Math.abs(theta - pose.theta) < 0.01 && Math.abs(drop - pose.drop) < 0.01;
  const finish = () => {
    if (done || count() < 4) return;
    done = true;
    ui.toast('三個起降圓都亮了：工坊的窗、大門兩邊的燈槽也亮了。要下去，回到屋頂上吊鉤底下那一圈光', 6000);
  };
  const paint = (t) => {
    slew.rotation.y = theta * D2R;
    hookG.position.y = -drop;
    cableG.scale.y = (CRANE.cable0 + drop) / CRANE.cable0;
    for (let i = 0; i < 3; i++) {
      U.lit.value[i] = padGlow[i];
      glows[i].visible = padGlow[i] > 0.01;
      glows[i].material.opacity = 0.085 * padGlow[i] * (0.85 + 0.15 * Math.sin(t * 1.7 + i * 2.1));
      rings.pads[i].visible = !pads[i] && level === 1;
    }
    U.all.value = lampK;
    for (let i = 0; i < 3; i++) frame.localToWorld(U.c.value[i].set(PAD.circles[i], ROOF.pad, PAD.cz));      // 圓心的世界座標（載入動畫那一段整棟在放大，所以每一格重算）
    for (const l of lamps) l.m.emissiveIntensity = l.full * lampK;
    beamMat.opacity = 0.22 + 0.07 * Math.sin(t * 2.6);
    rings.ground.visible = level === 0 && !ride;
    rings.roof.visible = level === 1 && !ride;
  };
  paint(0);

  return {
    total: 4,
    get count() { return count(); },
    get done() { return done; },
    get state() { return `${lifted ? 1 : 0}${pads.map((b) => (b ? 1 : 0)).join('')}`; },
    get level() { return level; },
    get riding() { return !!ride; },
    get phase() { return ride ? ride.phase : -1; },
    get rideUp() { return ride ? ride.up : null; },
    get theta() { return +theta.toFixed(2); },
    get drop() { return +drop.toFixed(3); },
    get ready() { return !ride && at(want()); },
    get called() { return called; },
    get armed() { return armed; },
    get ups() { return ups; },
    get downs() { return downs; },
    get carried() { return carried; },
    get pulled() { return pulled; },
    get padGlow() { return padGlow.map((k) => +k.toFixed(2)); },
    get lampLevels() { return { windows: glass ? +(glass.emissiveIntensity / GLOW.windows).toFixed(2) : -1, grooves: grooves ? +(grooves.emissiveIntensity / GLOW.grooves).toFixed(2) : -1, border: +U.all.value.toFixed(2) }; },
    get ringsShown() { return [rings.ground.visible, rings.roof.visible, ...rings.pads.map((r) => r.visible), ...glows.map((g) => g.visible)]; },
    heights: { ground: Y(0), wing: Y(ROOF.wing), pad: Y(ROOF.pad), crest: Y(ROOF.crest), carry: Y(CRANE.hook0 - POSE.carry - CRANE.hang) },
    parts: { tower: !!towerMesh, upperTris, mastTris, cab: !!cabGlass, cable: !!cable, hook: !!hook, moved: moved.length + (upper ? 1 : 0), toned: toned.length, lamps: lamps.length, mark: !!mark },
    origin: ORIGIN, crane: CRANE, pose: POSE, spot: SPOT, pad: PAD, roof: ROOF, cam: CAM, speed: SPEED, rideTimes: RIDE,
    onRoof, roofY, vaultY, hookXZ,
    // 檢查用：吊鉤現在真的在哪（模型座標：x、最低點的高度、z），直接量零件
    hookAt() {
      if (!hook) return null;
      const inv = invNow(), m = new THREE.Matrix4();
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, y0 = Infinity;
      hook.traverse((o) => {
        if (!o.isMesh) return;
        const a = o.geometry.getAttribute('position');
        m.multiplyMatrices(inv, o.matrixWorld);
        for (let i = 0; i < a.count; i++) {
          q.fromBufferAttribute(a, i).applyMatrix4(m);
          if (q.x < x0) x0 = q.x; if (q.x > x1) x1 = q.x; if (q.z < z0) z0 = q.z; if (q.z > z1) z1 = q.z; if (q.y < y0) y0 = q.y;
        }
      });
      return [+((x0 + x1) / 2).toFixed(2), +y0.toFixed(2), +((z0 + z1) / 2).toFixed(2)];
    },
    // 檢查用：吊索現在的上下兩端（模型座標的高度）、吊車上半部離塔的中軸最遠的那一點在哪個方向
    craneInfo() {
      const inv = invNow(), m = new THREE.Matrix4(), r = { cable: null, jib: null };
      if (cable) {
        let y0 = Infinity, y1 = -Infinity;
        cable.traverse((o) => { if (!o.isMesh) return; const a = o.geometry.getAttribute('position'); m.multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < a.count; i++) { q.fromBufferAttribute(a, i).applyMatrix4(m); if (q.y < y0) y0 = q.y; if (q.y > y1) y1 = q.y; } });
        r.cable = [+y0.toFixed(2), +y1.toFixed(2)];
      }
      if (upper) {
        const a = upper.geometry.getAttribute('position'), idx = upper.geometry.index;
        m.multiplyMatrices(inv, upper.matrixWorld);
        let far = 0, fx = 0, fz = 0;
        for (let i = 0; i < idx.count; i++) { q.fromBufferAttribute(a, idx.getX(i)).applyMatrix4(m); const d = Math.hypot(q.x - CRANE.axis[0], q.z - CRANE.axis[1]); if (d > far) { far = d; fx = q.x; fz = q.z; } }
        r.jib = { far: +far.toFixed(2), at: [+fx.toFixed(2), +fz.toFixed(2)] };
      }
      return r;
    },

    // 腳下多高：屋頂在地面的正上方，所以要記住人在不在屋頂上——只有被吊車吊上去才算
    heightAt(lx, lz) {
      if (ride) return hangY();
      if (level === 1) return Y(roofY(lx + ORIGIN.x, lz + ORIGIN.z));
      return Y(0);
    },

    onInteract() {
      if (done) return '星艦設計科技工坊：三個起降圓都亮了，窗和大門兩邊的燈槽也亮了。還想上屋頂，走到正面左邊、吊鉤底下那一圈光。';
      const todo = [];
      if (!lifted) todo.push('走到正面左邊、吊鉤底下那一圈琥珀色的光，吊車會把你吊上屋頂');
      const left = pads.filter((b) => !b).length;
      if (left) todo.push(`屋頂後面是架高的起降坪，畫著三個圓，各走進去一次（還有 ${left} 個沒亮）`);
      return `星艦設計科技工坊：拱頂大棚廠、正面一扇大拉門，左側翼的屋頂上一座吊車，後面是架高的起降坪（${count()} / 4）。${todo.join('；')}。屋頂、拱頂都走得上去。`;
    },

    update(dt, t) {
      p.copy(station.toLocal(player.pos));
      let mx = p.x + ORIGIN.x, mz = p.z + ORIGIN.z;
      const jumped = last && Math.hypot(mx - last[0], mz - last[1]) > 7;       // 被搬走了（搭車、站單、換站）
      if ((ride || level === 1) && jumped) { release(); carried++; }

      if (ride) {
        // 三段：吊起來（或從屋頂提起來）→ 轉半圈（走建築左邊的外面）→ 放下
        const from = ride.up ? POSE.ground : POSE.roof, to = ride.up ? POSE.roof : POSE.ground;
        const T = [Math.max(0.6, Math.abs(from.drop - POSE.carry) / 12.65 * RIDE.hoist), RIDE.slew, Math.max(RIDE.set, Math.abs(to.drop - POSE.carry) / 12.65 * RIDE.hoist)];
        ride.u = Math.min(1, ride.u + dt / T[ride.phase]);
        const e = ease(ride.u);
        if (ride.phase === 0) drop = from.drop + (POSE.carry - from.drop) * e;
        else if (ride.phase === 1) theta = from.theta + (to.theta - from.theta) * e;
        else drop = POSE.carry + (to.drop - POSE.carry) * e;
        if (ride.u >= 1) { ride.phase++; ride.u = 0; }
        [mx, mz] = hookXZ(theta);
        moveTo(mx, mz);
        player.y = hangY();                                  // 直接貼著吊鉤（不等光子自己慢慢貼上去）
        player.group.position.set(player.pos.x, player.y, player.pos.z);      // 光子的球這一格就擺過去（主程式是先擺球、再算站，不補這一行球會慢吊鉤一格）
        if (ride.phase > 2) {
          const up = ride.up;
          ride = null; armed = false;
          theta = to.theta; drop = to.drop;
          if (up) {
            level = 1; ups++;
            if (!lifted) { lifted = true; finish(); }
            if (!toldRoof) { toldRoof = true; ui.toast('到屋頂了。往後走是架高的起降坪，三個圓各走進去一次；拱頂也走得上去。要下去，回到吊鉤底下這一圈光', 7000); }
          } else { level = 0; downs++; backCamera(); }
        }
      } else {
        // 沒載人：吊車自己到該等的地方（要轉之前先把吊鉤收到高處，不然會掃到屋頂）
        if (level === 0 && !called && dist(mx, mz, SPOT.ground) < SPOT.call) {
          called = true;
          if (!told && !done) { told = true; ui.toast('星艦設計科技工坊：左邊屋頂上的吊車轉過來、把吊鉤放到地面了。走進吊鉤底下那一圈光', 6400); }
        }
        if (called || level === 1) {
          const w = want();
          if (Math.abs(theta - w.theta) > 0.01) {
            if (drop > POSE.carry + 0.01) drop = toward(drop, POSE.carry, SPEED.hoist * dt);
            else theta = toward(theta, w.theta, SPEED.slew * dt);
          } else drop = toward(drop, w.drop, SPEED.hoist * dt);
        }
        if (level === 1) {
          // 屋頂上：走不出去（沿著邊滑）
          if (last && !onRoof(mx, mz)) {
            if (onRoof(mx, last[1])) mz = last[1];
            else if (onRoof(last[0], mz)) mx = last[0];
            else { mx = last[0]; mz = last[1]; }
            pulled++;
            moveTo(mx, mz);
          }
          for (let i = 0; i < 3; i++) {
            if (!pads[i] && dist(mx, mz, [PAD.circles[i], PAD.cz]) < PAD.near) {
              pads[i] = true;
              const left = pads.filter((b) => !b).length;
              if (left) ui.toast(`這個起降圓亮了（還有 ${left} 個）`, 3200);
              finish();
            }
          }
        }
        const spot = level === 1 ? SPOT.roof : SPOT.ground, d = dist(mx, mz, spot);
        if (!armed && d > SPOT.r + 0.8) armed = true;        // 剛被放下來：要先走出光圈，再走進來才算
        if (armed && d < SPOT.r && at(want())) {
          ride = { up: level === 0, phase: 0, u: 0 };
          if (level === 0) rideCamera();
          [mx, mz] = hookXZ(theta); moveTo(mx, mz); player.y = hangY();
          player.group.position.set(player.pos.x, player.y, player.pos.z);
        }
      }
      last = [mx, mz];

      const k = (cur, to, sec) => cur + clamp(to - cur, -dt / sec, dt / sec);
      for (let i = 0; i < 3; i++) padGlow[i] = k(padGlow[i], pads[i] ? 1 : 0, 0.8);
      lampK = k(lampK, done ? 1 : 0, 1.4);
      paint(t);
    },

    dispose() {
      ride = null; level = 0; backCamera();
      // 改過的要還回去：吊車轉回原位、零件放回原來那一層、塔身的三角形、材質
      slew.rotation.y = 0; hookG.position.y = 0; cableG.scale.y = 1;
      slew.updateWorldMatrix(true, true);
      for (const [o, home] of moved) home.attach(o);
      if (upper) { slew.remove(upper); towerMesh.geometry.setIndex(oldIndex); }
      for (const l of lamps) { l.m.emissive.copy(l.emissive); l.m.emissiveIntensity = l.intensity; }
      for (const tq of toned) { tq.m.color.copy(tq.color); tq.m.roughness = tq.roughness; }
      if (mark) { mark.onBeforeCompile = markOld.obc; mark.customProgramCacheKey = markOld.key; mark.needsUpdate = true; }
      pivot.remove(frame);
      for (const g of geos) g.dispose();
      for (const m of own) m.dispose();
    },
  };
}
