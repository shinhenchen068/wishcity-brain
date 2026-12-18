// 第 11 站 · 願城案源港
// 玩法：三艘貨船的貨還在船上。走到船邊（棧橋上有一團暖光的地方），那艘船的貨就捆成一捆飛到你身邊跟著你；
//       把它帶到紅木板倉庫敞開的門口，貨就進倉。一次只能帶一捆。每進倉一船，燈塔的燈室就亮一點；
//       三艘都卸完，燈塔全亮，光束開始繞著掃過海面。
// 模型來自 3D 建築班〈12_願城案源港〉：一整座黃昏的小港（石板碼頭、兩座木棧橋、紅藍綠三艘載滿貨包的木貨船、
//       紅木板倉庫和吊桿、右邊岩石岬角上的紅白條紋燈塔和看守小屋、左邊山坡上的小村）。
// 元宇宙班改的：原檔的海面是一片 92 × 76 m 的大平面，這裡收起來，換成一片貼著港灣的小海面（不反光，夜裡才不會白成一片）；
//               燈塔的燈室原本一直亮、光束原本一直在而且不會動，這裡先熄掉，三艘船卸完才亮、才開始轉；
//               光束原本是一根半透明的實心圓錐（夜裡看是灰的），換成會發亮、離燈室越遠越淡的；轉到陸地那一側（會穿過倉庫屋頂）的時候淡掉。
// 元宇宙班補的：前景棧橋尖端到岸邊的一塊木跳板（從入口的光圈走上棧橋用）；船邊、倉庫門口和燈室上的光點。
//               跟著你的那一捆貨，是照原檔吊桿底下那一捆貨包（三包加繩子）複製的，沒有另外做形狀。
// 座標：玩法用「模型座標」算（正面／海在 +Z，燈塔在 +X）。這一站沒有轉，建地座標 = 模型座標 − ORIGIN。
import { terrainHeight } from './terrain.js';

export const ORIGIN = { x: 3.5, y: -0.05, z: -6 };    // 要跟 stations.json 的 origin 一致
const RAISE = -ORIGIN.y;                               // 整座抬高幾公尺（海面在世界的地面上 5 cm）
// 補的海面的外框（靠陸地的那幾點藏在陸地底下）
export const SEA = [[-6.9, 31.6], [16.5, 31.6], [30.5, 17], [30.5, -31], [25, -37], [-2.5, -37], [-3, -34], [-3, -6], [-14, 6], [-14, 12], [-9.5, 22], [-8, 30.2], [-6.9, 30.2]];
// 補的跳板：從前景棧橋尖端（橋面高 1.0）斜到岸邊的地面
export const RAMP = { x: 3.4, half: 0.85, z0: 28.2, z1: 32.5, y0: 1.0, y1: -RAISE };
// 三艘船：貨的零件名、貨堆中心（x、頂高、z）、船身中線（頭尾兩點）和半寬、船邊站的地方和那裡的橋面高（都是從原模型量的）
export const BOATS = [
  { key: '紅', name: '紅船', node: '船_紅船_貨物', cargo: [3.96, 2.38, 16.1], line: [-1.07, 13.0, 10.0, 20.2], half: 1.9, spot: [-3.4, 18.6], deck: 1.0, r: 3.0, where: '前景那座棧橋的中段' },
  { key: '藍', name: '藍船', node: '船_藍船_貨物', cargo: [-5.07, 2.17, 4.28], line: [-10.8, 7.6, -2.5, 2.3], half: 1.5, spot: [-8.1, -0.3], deck: 1.64, r: 3.0, where: '石板碼頭的岸邊' },
  { key: '綠', name: '綠船', node: '船_綠船_貨物', cargo: [13.4, 1.58, -0.92], line: [9.3, -2.9, 15.87, 0.44], half: 1.05, spot: [9.2, -6.2], deck: 1.55, r: 2.8, where: '往燈塔的小平台' },
];
// 紅木板倉庫的門：門的中心、門朝哪邊、送貨要站到哪、貨飛進去的地方
export const DOOR = { at: [-3.37, -11.3], out: [-0.593, 0.805], spot: [-4.55, -9.7], r: 2.6, inside: [-3.0, 2.6, -11.8] };
// 燈塔：燈室的中心
export const TOWER = { x: 13.7, y: 10.08, z: -18.46 };
const LAMP_STEP = [0, 0.22, 0.45, 1];                  // 進倉 0／1／2／3 船的時候，燈室亮幾成
const BEAM_TURN = 20;                                  // 光束轉一圈幾秒
const BEAM_HIDE = { mid: 195, off: 45, full: 70 };     // 光束朝陸地（195 度上下 45 度以內）的時候看不到，差到 70 度才全亮
const FLY = 0.75;                                      // 貨飛一趟幾秒
const BEAM_GLOW = 0.6;                                 // 光束最亮的地方（靠燈室那一頭）亮幾成
const CARRY = 0.55;                                    // 跟著人的時候縮成幾成大

const inside = (poly, x, z) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
};
const segDist = (x, z, [ax, az, bx, bz]) => {
  const dx = bx - ax, dz = bz - az;
  const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * u, z - az - dz * u);
};
// 光束轉到 deg 度的時候看得到幾成（0 度朝 +X，照 three.js 的 rotation.y 轉）
export const beamFade = (deg) => {
  const d = Math.abs((((deg - BEAM_HIDE.mid) % 360) + 540) % 360 - 180);
  const k = Math.max(0, Math.min(1, (d - BEAM_HIDE.off) / (BEAM_HIDE.full - BEAM_HIDE.off)));
  return k * k * (3 - 2 * k);
};

// 模型座標 (mx, mz) 的腳下高度（世界的地面是 0）：陸地、棧橋、岬角查高度圖；海上是海面；跳板上是跳板
export function groundAt(mx, mz) {
  const h = terrainHeight(mx, mz);
  let y = h === null ? (inside(SEA, mx, mz) ? RAISE : 0) : Math.max(0, h) + RAISE;
  if (Math.abs(mx - RAMP.x) <= RAMP.half && mz >= RAMP.z0 && mz <= RAMP.z1) {
    y = Math.max(y, RAMP.y0 + (RAMP.y1 - RAMP.y0) * (mz - RAMP.z0) / (RAMP.z1 - RAMP.z0) + RAISE);
  }
  return y;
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
  const own = [];                                    // 這一站自己做的材質和形狀，離站的時候丟掉
  const glowAt = (x, y, z, color, size) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: world.glow, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.position.set(x, y, z);
    s.scale.setScalar(size);
    s.userData.size = size;
    frame.add(s);
    own.push(s.material);
    return s;
  };

  // ── 海：原檔的大海面收起來，補一片貼著港灣的 ──
  const bigSea = model.getObjectByName('海_海面');
  if (bigSea) bigSea.visible = false;
  const seaSrc = mats.get('海水');
  const seaMat = new THREE.MeshLambertMaterial({ color: seaSrc ? seaSrc.color.clone() : new THREE.Color(0.05, 0.09, 0.22), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  seaMat.name = '補_海面';
  seaMat.color.multiplyScalar(0.85);
  seaMat.emissive = seaMat.color.clone();
  seaMat.emissiveIntensity = 0.12;
  const seaGeo = new THREE.BufferGeometry();
  {
    const ring = SEA.map(([x, z]) => new THREE.Vector2(x, z));
    const faces = THREE.ShapeUtils.triangulateShape(ring, []);
    const pos = new Float32Array(SEA.length * 3), idx = [];
    SEA.forEach(([x, z], i) => pos.set([x, 0, z], i * 3));
    // 每個三角面都排成「正面朝上」
    for (const [a, b, c] of faces) {
      const ux = SEA[b][0] - SEA[a][0], uz = SEA[b][1] - SEA[a][1], vx = SEA[c][0] - SEA[a][0], vz = SEA[c][1] - SEA[a][1];
      if (uz * vx - ux * vz >= 0) idx.push(a, b, c); else idx.push(a, c, b);
    }
    seaGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    seaGeo.setIndex(idx);
    seaGeo.computeVertexNormals();
  }
  const sea = new THREE.Mesh(seaGeo, seaMat);
  sea.name = '補_海面';
  frame.add(sea);

  // ── 補的跳板：一塊斜的木板，上面幾條防滑的橫木 ──
  const plankSrc = mats.get('棧橋木板_2') || mats.get('棧橋木板_1');
  const plankMat = plankSrc ? plankSrc.clone() : new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.9 });
  plankMat.name = '補_跳板';
  const cleatSrc = mats.get('棧橋橫梁');
  const cleatMat = cleatSrc ? cleatSrc.clone() : plankMat;
  cleatMat.name = '補_跳板橫木';
  const run = RAMP.z1 - RAMP.z0, rise = RAMP.y0 - RAMP.y1, len = Math.hypot(run, rise);
  const plankGeo = new THREE.BoxGeometry(RAMP.half * 2, 0.1, len), cleatGeo = new THREE.BoxGeometry(RAMP.half * 2, 0.045, 0.08);
  const ramp = new THREE.Mesh(plankGeo, plankMat);
  ramp.name = '補_跳板';
  ramp.rotation.x = Math.atan2(rise, run);
  ramp.position.set(RAMP.x, (RAMP.y0 + RAMP.y1) / 2 - 0.05, (RAMP.z0 + RAMP.z1) / 2);
  for (let i = 0; i < 7; i++) {
    const c = new THREE.Mesh(cleatGeo, cleatMat);
    c.position.set(0, 0.07, -len / 2 + (i + 0.5) * len / 7);
    ramp.add(c);
  }
  frame.add(ramp);

  // ── 三艘船的貨 ──
  const boats = BOATS.map((d) => {
    const node = model.getObjectByName(d.node);
    let meshes = 0;
    if (node) node.traverse((o) => { if (o.isMesh) meshes++; });
    return {
      ...d, node, meshes, taken: false, stored: false,
      mark: glowAt(d.spot[0], d.deck + 0.75, d.spot[1], 0xffc27a, 3.0),
      over: glowAt(d.cargo[0], d.cargo[1] + 0.7, d.cargo[2], 0xffd9a0, 3.8),
    };
  });

  // ── 跟著人的那一捆貨：把吊桿底下那一捆（三包貨包加繩子）複製一份，中心移到原點、底貼在 0 ──
  const bundle = new THREE.Group();
  bundle.name = '補_手上的貨';
  bundle.visible = false;
  const bundleGeos = [];
  {
    const src = model.getObjectByName('物_吊桿與網兜');
    const parts = [], box = new THREE.Box3(), v = new THREE.Vector3();
    if (src) src.traverse((o) => {
      if (!o.isMesh || !o.material || !/^貨包/.test(o.material.name)) return;
      const a = o.geometry.getAttribute('position'), m = new THREE.Matrix4().multiplyMatrices(toModel, o.matrixWorld);
      const pos = new Float32Array(a.count * 3);
      for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); pos.set([v.x, v.y, v.z], i * 3); box.expandByPoint(v); }
      parts.push({ pos, index: o.geometry.index, material: o.material });
    });
    const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
    for (const p of parts) {
      for (let i = 0; i < p.pos.length; i += 3) { p.pos[i] -= cx; p.pos[i + 1] -= box.min.y; p.pos[i + 2] -= cz; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3));
      if (p.index) g.setIndex(p.index.clone());
      g.computeVertexNormals();
      bundle.add(new THREE.Mesh(g, p.material));
      bundleGeos.push(g);
    }
  }
  frame.add(bundle);

  // ── 倉庫門口 ──
  const doorMark = glowAt(DOOR.spot[0], 1.64 + 1.0, DOOR.spot[1], 0xffb060, 3.2);
  const doorLight = mats.get('倉庫門裡的光'), doorFull = doorLight ? doorLight.emissiveIntensity : 1;

  // ── 燈塔：燈室和光束各用自己的一份材質；光束掛到燈室正上方的轉軸底下 ──
  const lamp = { mats: [], n: 0 };
  {
    const node = model.getObjectByName('燈塔_燈室玻璃');
    if (node) node.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const m = o.material.clone();
      m.name = `${o.material.name}_案源港`;
      m.userData.base = o.material.color.clone();
      m.userData.full = o.material.emissiveIntensity;
      o.userData.src = o.material;
      o.material = m;
      lamp.mats.push({ m, mesh: o });
      own.push(m);
      lamp.n++;
    });
  }
  const lampGlow = glowAt(TOWER.x, TOWER.y, TOWER.z, 0xffd08a, 7);
  const axis = new THREE.Group();
  axis.name = '補_光束轉軸';
  axis.position.set(TOWER.x, 0, TOWER.z);
  frame.add(axis);
  axis.updateWorldMatrix(true, false);
  const beam = { node: model.getObjectByName('燈塔_光束'), home: null, mats: [], geos: [] };
  if (beam.node) {
    beam.home = beam.node.parent;
    axis.attach(beam.node);                          // 換到轉軸底下，位置不變
    beam.node.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      // 原檔的光束是一根半透明的實心圓錐，夜裡看起來是灰的。這裡換成「疊加發亮」的材質，離燈室越遠越淡
      const src = o.geometry.getAttribute('position'), g = o.geometry.clone(), v = new THREE.Vector3();
      const m4 = new THREE.Matrix4().multiplyMatrices(toModel, o.matrixWorld), col = new Float32Array(src.count * 3);
      for (let i = 0; i < src.count; i++) {
        v.fromBufferAttribute(src, i).applyMatrix4(m4);
        const k = 1 - Math.max(0, Math.min(1, (Math.hypot(v.x - TOWER.x, v.z - TOWER.z) - 0.5) / 15.1));
        col.fill(Math.pow(k, 1.3), i * 3, i * 3 + 3);          // 最遠那一圈是 0，光束的尾巴就沒有硬邊
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.8, 0.5), vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      m.name = '補_光束';
      m.userData.full = BEAM_GLOW;
      o.userData.src = o.material; o.userData.srcGeo = o.geometry;
      o.material = m; o.geometry = g;
      beam.mats.push(m); beam.geos.push(g);
      own.push(m);
    });
    beam.node.visible = false;
  }

  const TOTAL = boats.length;
  let stored = 0, taken = 0, done = false, told = false, lampK = 0, beamK = 0, angle = 0, pulse = 0, nagged = 0;
  // 手上的貨：null（沒有）或 { boat, mode: 'in' 飛過來／'held' 跟著／'out' 飛進倉, u, from }
  let load = null;
  const p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const ease = (k) => k * k * (3 - 2 * k);
  const nearBoat = (d, mx, mz) => Math.hypot(mx - d.spot[0], mz - d.spot[1]) <= d.r || segDist(mx, mz, d.line) <= d.half + 0.8;
  // 貨跟著人的時候在哪（模型座標）：繞著人慢慢轉、上下微微晃
  const held = (out, mx, my, mz, t) => out.set(mx + Math.sin(t * 1.1) * 0.95, my + 1.55 + Math.sin(t * 3) * 0.07, mz + Math.cos(t * 1.1) * 0.95);

  const take = (d) => {
    d.taken = true; taken++;
    if (d.node) d.node.visible = false;
    load = { boat: d, mode: 'in', u: 0, from: new THREE.Vector3(d.cargo[0], d.cargo[1] - 0.6, d.cargo[2]) };
    ui.toast(`${d.name}的貨捆好了，跟在你身邊。帶到紅木板倉庫敞開的門口`, 4200);
  };
  const store = () => {
    load.mode = 'out'; load.u = 0; load.from = bundle.position.clone();
  };
  const landed = () => {
    const d = load.boat;
    d.stored = true; stored++; pulse = 1; load = null;
    bundle.visible = false;
    if (stored === TOTAL) { done = true; ui.toast('三艘船的貨都進倉了。燈塔亮了，光束開始掃過海面', 5600); }
    else ui.toast(`${d.name}的貨進倉了（${stored} / ${TOTAL}），燈塔的燈室亮了一點`, 4200);
  };

  const paint = (t) => {
    for (const d of boats) {
      const free = !d.taken, wait = free && !load;
      const k = free ? (wait ? 0.46 + 0.2 * Math.sin(t * 2.4 + d.spot[0]) : 0.12) : 0;
      d.mark.material.opacity = k;
      d.over.material.opacity = k * 0.8;
    }
    doorMark.material.opacity = load && load.mode !== 'out' ? 0.42 + 0.2 * Math.sin(t * 3.2) : 0;
    if (doorLight) doorLight.emissiveIntensity = doorFull * (1 + 1.8 * pulse);
    const k = ease(lampK);
    for (const { m } of lamp.mats) { m.color.copy(m.userData.base).multiplyScalar(0.3 + 0.7 * k); m.emissiveIntensity = m.userData.full * k; }
    lampGlow.material.opacity = 0.6 * k;
    lampGlow.scale.setScalar(lampGlow.userData.size * (0.6 + 0.4 * k));
    const f = ease(beamK) * beamFade(angle);
    if (beam.node) beam.node.visible = f > 0.01;
    for (const m of beam.mats) m.opacity = m.userData.full * f;
  };
  paint(0);

  return {
    total: TOTAL,
    get stored() { return stored; },
    get taken() { return taken; },
    get done() { return done; },
    get carrying() { return load ? load.boat.key : null; },
    get mode() { return load ? load.mode : null; },
    get busy() { return !!load && load.mode !== 'held'; },
    get lamp() { return +lampK.toFixed(2); },
    get beam() { return +beamK.toFixed(2); },
    get angle() { return +angle.toFixed(1); },
    get powered() { return done && lampK > 0.98 && beamK > 0.98; },
    get beamShown() { return !!(beam.node && beam.node.visible); },
    get beamOpacity() { return beam.mats.length ? +beam.mats[0].opacity.toFixed(3) : 0; },
    get bundleShown() { return bundle.visible; },
    get state() { return { taken: boats.map((d) => (d.taken ? 1 : 0)).join(''), stored: boats.map((d) => (d.stored ? 1 : 0)).join(''), cargo: boats.map((d) => (d.node && d.node.visible ? 1 : 0)).join('') }; },
    // 檢查用：找到幾樣東西
    parts: {
      cargo: boats.map((d) => d.meshes), bundle: bundle.children.length, lamp: lamp.n, beam: beam.mats.length,
      door: doorLight ? 1 : 0, bigSeaHidden: !!bigSea && !bigSea.visible, seaTris: seaGeo.index.count / 3, ramp: 1 + ramp.children.length,
    },
    boats, origin: ORIGIN, raise: RAISE,
    local: (mx, mz) => [mx - ORIGIN.x, mz - ORIGIN.z],
    beamFade,
    heightAt: (lx, lz) => groundAt(lx + ORIGIN.x, lz + ORIGIN.z),

    onInteract() {
      if (done) return '三艘船的貨都進倉了，燈塔亮著，光束在掃海面。右邊小平台後面的石階可以走上岬角，到燈塔腳下看看。';
      const left = boats.filter((d) => !d.taken);
      if (load) return `你帶著${load.boat.name}的貨。送到紅木板倉庫敞開的門口（碼頭正中間、吊桿後面那間紅色的大屋）。已經進倉 ${stored} / ${TOTAL}。`;
      if (stored === 0 && taken === 0) return '三艘貨船的貨還在船上。從木跳板走上棧橋，走到船邊有暖光的地方，貨就會跟著你；帶到紅木板倉庫的門口就進倉。三艘都卸完，燈塔會亮起來。';
      return `進倉 ${stored} / ${TOTAL}。還沒卸的：${left.map((d) => `${d.name}（${d.where}）`).join('、')}。`;
    },

    update(dt, t) {
      p.copy(station.toLocal(player.pos));
      const mx = p.x + ORIGIN.x, mz = p.z + ORIGIN.z, my = player.y + ORIGIN.y;
      if (!player.locked && !done) {
        if (!told && taken === 0 && Math.abs(p.x) < 36 && p.z < 41 && p.z > -34) {
          told = true;
          ui.toast('三艘貨船的貨還在船上。走到船邊有暖光的地方接一捆貨，帶到紅木板倉庫的門口；三艘都卸完，燈塔就會亮起來', 6400);
        }
        if (!load) {
          for (const d of boats) if (!d.taken && nearBoat(d, mx, mz)) { take(d); break; }
        } else if (load.mode === 'held') {
          if (Math.hypot(mx - DOOR.spot[0], mz - DOOR.spot[1]) <= DOOR.r) store();
          else if (t - nagged > 12 && boats.some((d) => !d.taken && nearBoat(d, mx, mz))) { nagged = t; ui.toast('手上已經有一捆了，先送進倉庫再回來接這一船', 3200); }
        }
      }
      if (load) {
        if (load.mode === 'in') {
          load.u = Math.min(1, load.u + dt / FLY);
          const u = ease(load.u);
          held(b, mx, my, mz, t);
          bundle.position.lerpVectors(load.from, b, u);
          bundle.position.y += Math.sin(Math.PI * load.u) * 1.6;
          bundle.scale.setScalar(1 + (CARRY - 1) * u);
          bundle.visible = true;
          if (load.u >= 1) load.mode = 'held';
        } else if (load.mode === 'held') {
          held(bundle.position, mx, my, mz, t);
          bundle.scale.setScalar(CARRY);
        } else {
          load.u = Math.min(1, load.u + dt / FLY);
          const u = ease(load.u);
          a.set(DOOR.inside[0], DOOR.inside[1], DOOR.inside[2]);
          bundle.position.lerpVectors(load.from, a, u);
          bundle.position.y += Math.sin(Math.PI * load.u) * 0.9;
          bundle.scale.setScalar(CARRY + (0.8 - CARRY) * u);
          if (load.u >= 1) landed();
        }
        bundle.rotation.y = t * 0.6;
      }
      pulse = Math.max(0, pulse - dt / 1.4);
      const want = LAMP_STEP[stored];
      lampK += Math.sign(want - lampK) * Math.min(Math.abs(want - lampK), dt / 2.2);
      if (done && lampK > 0.9) beamK = Math.min(1, beamK + dt / 2.5);
      if (done) { angle = (angle + dt * 360 / BEAM_TURN) % 360; axis.rotation.y = angle * Math.PI / 180; }
      paint(t);
    },

    dispose() {
      // 改過的要還回去：大海面、光束的位置和材質、燈室的材質、門裡的光
      if (bigSea) bigSea.visible = true;
      if (beam.node) {
        axis.rotation.y = 0;
        axis.updateWorldMatrix(true, false);
        if (beam.home) beam.home.attach(beam.node);
        beam.node.visible = true;
        beam.node.traverse((o) => { if (o.isMesh && o.userData.src) { o.material = o.userData.src; o.geometry = o.userData.srcGeo; delete o.userData.src; delete o.userData.srcGeo; } });
      }
      for (const { mesh } of lamp.mats) if (mesh.userData.src) { mesh.material = mesh.userData.src; delete mesh.userData.src; }
      for (const d of boats) if (d.node) d.node.visible = true;
      if (doorLight) doorLight.emissiveIntensity = doorFull;
      pivot.remove(frame);
      seaGeo.dispose(); seaMat.dispose(); plankGeo.dispose(); cleatGeo.dispose(); plankMat.dispose();
      if (cleatMat !== plankMat) cleatMat.dispose();
      for (const g of bundleGeos) g.dispose();
      for (const g of beam.geos) g.dispose();
      for (const m of own) m.dispose();
    },
  };
}
