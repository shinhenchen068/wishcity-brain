// 第 10 站 · 願城市集廣場
// 玩法：市集的燈還沒點。走到四個攤子的棚子底下，那一攤的棚布就亮起來；繞著噴水池走，走到花盆前面，花盆上亮一顆小光（六處）。
//       十盞都亮了，噴水池開始噴水，路燈的燈籠和屋子的窗也亮起來。
// 模型來自 3D 建築班〈11_願城市集廣場〉：一整座市集廣場（石板廣場、三層石砌噴水池、四個條紋棚攤子、四周的木骨架屋、小河和石拱橋、十二個小精靈）。
// 元宇宙班改的：整座抬高 0.6 m（河面比廣場低 0.55 m，抬高以後河面才在世界的地面上 5 cm）；
//               噴水池的水柱和水花原本一直在，這裡改成燈都點亮了才出來；燈籠原本一直亮、棚布原本是全亮的顏色，這裡先壓暗；
//               河水夜裡會反光成一片白，改成不反光（粗糙度 0.2 → 0.95）、顏色壓到八成。
// 元宇宙班補的：石板底板外緣一圈草坡（抬高以後底板懸空 0.6 m；每高 1 m 往外 1.5 m，人走得上去）；
//               最前面兩間屋和右下紅瓦屋伸出底板的那一段牆，往下補 0.65 m 的牆腳；棚子底下、花盆上、燈籠和噴水池上的光點。
// 座標：玩法用「模型座標」算（噴水池在 0,0；正面在 +Z）。這一站沒有轉，建地座標 = 模型座標 − ORIGIN。
import { terrainHeight } from './terrain.js';

export const ORIGIN = { x: 2.2, y: -0.6, z: -1.5 };   // 要跟 stations.json 的 origin 一致
const RAISE = -ORIGIN.y;                               // 整座抬高幾公尺
const BANK = 1.5;                                      // 草坡：每高 1 m 往外幾公尺
const FOOT = RAISE + 0.05;                             // 補的牆腳往下多長
const STALL_R = 2.6;                                   // 離棚子中心多近算走到棚子底下
const POT_R = [1.8, 4.2];                              // 離噴水池中心多遠算在池邊
const POT_DEG = 16;                                    // 跟花盆的方向差幾度以內算走到它前面
// 石板底板的外框、河水的外框（從原模型量的）
const SLAB = [[-13.8, 12.2], [-13.8, -17.2], [8.24, -17.2], [8.24, -16.09], [7.63, -11.83], [7.87, -10.05], [7.99, -7.87], [8.22, -6.24], [9.1, -5.28], [13.2, -5.28], [13.2, 12.2]];
const RIVER = [[8.24, -16.09], [15.5, -18.09], [15.5, -4.28], [9.1, -5.28], [8.22, -6.24], [7.99, -7.87], [7.87, -10.05], [7.63, -11.83]];
// 要補草坡的那幾段外緣（靠河的那一段不補）；順著走的時候外面在右手邊
const RIM = [[8.24, -16.09], [8.24, -17.2], [-13.8, -17.2], [-13.8, 12.2], [13.2, 12.2], [13.2, -4.64]];
// 四個攤子：棚布的零件名、棚子中心、棚簷多高（從原模型量的）
export const STALLS = [
  { key: '花', name: '黃白棚的花攤', node: '攤_黃白棚_花攤_棚布', at: [4.39, 5.04], eave: 1.75 },
  { key: '蔬果', name: '綠白棚的蔬果攤', node: '攤_綠白棚_蔬果攤_棚布', at: [-4.86, 4.36], eave: 1.38 },
  { key: '麵包', name: '紅白棚的麵包攤', node: '攤_紅白棚_麵包攤_棚布', at: [-4.72, -4.05], eave: 1.63 },
  { key: '陶器', name: '藍白棚的陶器攤', node: '攤_藍白棚_陶器攤_棚布', at: [4.0, -5.58], eave: 1.57 },
];
// 噴水池邊的六處花盆：位置和花頂多高（從原模型的木桶一堆一堆量的）
export const POTS = [[-2.24, 0.33, 0.94], [-1.32, 1.97, 0.87], [0.03, 2.39, 0.94], [2.27, 0.33, 0.88], [1.29, -2.61, 0.73], [-1.37, -2.25, 0.84]]
  .map(([x, z, top]) => ({ x, z, top, deg: Math.atan2(x, z) * 180 / Math.PI }));
// 四盞燈籠的中心（從原模型量的）
const LANTERNS = [[6.41, 1.36, -2.95], [7.3, 1.41, -3.18], [6.0, 1.11, 0.81], [3.05, 1.26, -10.81]];

const inside = (poly, x, z) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
};
const rimDist = (x, z) => {
  let best = 1e9;
  for (let i = 0; i + 1 < RIM.length; i++) {
    const [ax, az] = RIM[i], [bx, bz] = RIM[i + 1], dx = bx - ax, dz = bz - az;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u));
  }
  return best;
};

// 模型座標 (mx, mz) 的腳下高度（世界的地面是 0）：底板和河上查高度圖；外面是草坡，離外緣越遠越低
export function groundAt(mx, mz) {
  if (inside(SLAB, mx, mz) || inside(RIVER, mx, mz)) {
    const h = terrainHeight(mx, mz);
    return Math.max(0, (h === null ? 0 : h) + RAISE);
  }
  return Math.max(0, RAISE - rimDist(mx, mz) / BANK);
}

export function setup({ THREE, station, model, plot, pivot, world, ui, player }) {
  plot.updateWorldMatrix(true, true);
  model.updateWorldMatrix(true, true);
  // frame 裡面用的就是模型座標
  const frame = new THREE.Group();
  frame.position.copy(model.position);
  frame.scale.copy(model.scale);
  pivot.add(frame);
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

  // ── 補的草坡：沿著底板外緣，往外斜到地面 ──
  const grass = mats.get('草地');
  const bankMat = grass ? grass.clone() : new THREE.MeshStandardMaterial({ color: 0x6f8f3a, roughness: 0.9 });
  bankMat.name = '補_草坡';
  bankMat.side = THREE.DoubleSide;
  bankMat.vertexColors = false;
  bankMat.color.multiplyScalar(0.9);
  const bankGeo = new THREE.BufferGeometry();
  {
    // 外緣上一點一點的「上緣位置 + 往外的方向」：直的一段頭尾各一點，轉角多插兩點把坡繞過去
    const rim = [];
    const out = (i) => { const dx = RIM[i + 1][0] - RIM[i][0], dz = RIM[i + 1][1] - RIM[i][1], l = Math.hypot(dx, dz); return [-dz / l, dx / l]; };
    for (let i = 0; i + 1 < RIM.length; i++) {
      const n = out(i);
      rim.push([RIM[i][0], RIM[i][1], n[0], n[1]], [RIM[i + 1][0], RIM[i + 1][1], n[0], n[1]]);
      if (i + 2 < RIM.length) {
        const m = out(i + 1);
        for (const u of [1 / 3, 2 / 3]) { const x = n[0] + (m[0] - n[0]) * u, z = n[1] + (m[1] - n[1]) * u, l = Math.hypot(x, z); rim.push([RIM[i + 1][0], RIM[i + 1][1], x / l, z / l]); }
      }
    }
    const N = rim.length, low = -RAISE - 0.25, run = (RAISE + 0.25) * BANK;
    const pos = new Float32Array((N * 2 + 2) * 3), idx = [];
    rim.forEach(([x, z, nx, nz], i) => pos.set([x, 0, z, x + nx * run, low, z + nz * run], i * 6));
    // 每個三角面都排成「正面朝上」，算出來的法線才會朝上
    const tri = (a, b, c) => {
      const ux = pos[b * 3] - pos[a * 3], uz = pos[b * 3 + 2] - pos[a * 3 + 2], vx = pos[c * 3] - pos[a * 3], vz = pos[c * 3 + 2] - pos[a * 3 + 2];
      if (uz * vx - ux * vz >= 0) idx.push(a, b, c); else idx.push(a, c, b);
    };
    for (let i = 0; i + 1 < N; i++) { tri(i * 2, i * 2 + 1, i * 2 + 2); tri(i * 2 + 2, i * 2 + 1, i * 2 + 3); }
    // 頭尾兩端各封一片直的三角形，不然從旁邊看得到坡是空心的
    [0, N - 1].forEach((i, k) => { const f = N * 2 + k; pos.set([rim[i][0], low, rim[i][1]], f * 3); idx.push(i * 2, i * 2 + 1, f); });
    bankGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    bankGeo.setIndex(idx);
    bankGeo.computeVertexNormals();
  }
  const bank = new THREE.Mesh(bankGeo, bankMat);
  bank.name = '補_草坡';
  frame.add(bank);

  // ── 補的牆腳：伸出底板的那兩面牆往下接到地面（把原本的牆上下翻過來、壓扁成 FOOT 高） ──
  const wall = mats.get('牆_米白灰泥');
  const footMat = wall ? wall.clone() : new THREE.MeshStandardMaterial({ color: 0xe6ab66, roughness: 0.9 });
  footMat.name = '補_牆腳';
  footMat.side = THREE.DoubleSide;
  const feet = [];
  for (const name of ['屋_前景_兩屋_牆', '屋_右下_紅瓦屋_牆']) {
    const node = model.getObjectByName(name);
    if (!node) continue;
    node.traverse((o) => {
      if (!o.isMesh || !o.material || o.material.name !== '牆_米白灰泥') return;
      const src = o.geometry.getAttribute('position'), m = new THREE.Matrix4().multiplyMatrices(toModel, o.matrixWorld), v = new THREE.Vector3();
      const pos = new Float32Array(src.count * 3);
      let top = 0.001;
      for (let i = 0; i < src.count; i++) { v.fromBufferAttribute(src, i).applyMatrix4(m); pos.set([v.x, v.y, v.z], i * 3); top = Math.max(top, v.y); }
      for (let i = 0; i < src.count; i++) pos[i * 3 + 1] = -pos[i * 3 + 1] / top * FOOT;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      if (o.geometry.index) g.setIndex(o.geometry.index.clone());
      g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, footMat);
      mesh.name = `補_牆腳_${name}`;
      frame.add(mesh);
      feet.push(mesh);
    });
  }

  // ── 攤子：每一攤的棚布各一份材質，沒點亮的時候壓暗 ──
  const DIM = 0.45;
  const stalls = STALLS.map((d) => {
    const node = model.getObjectByName(d.node), cloths = [];
    if (node) node.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const m = o.material.clone();
      m.name = `${o.material.name}_${d.key}`;
      m.userData.base = o.material.color.clone();
      m.emissive = o.material.color.clone();
      m.emissiveIntensity = 0;
      o.material = m;
      cloths.push(m);
      own.push(m);
    });
    return { ...d, cloths, mark: glowAt(d.at[0], d.eave - 0.45, d.at[1], 0xffc27a, 3.4), lit: false, k: 0 };
  });

  // ── 花盆上的小光 ──
  const pots = POTS.map((d) => ({ ...d, mark: glowAt(d.x, d.top + 0.2, d.z, 0xffc980, 1.05), lit: false, k: 0 }));

  // ── 噴水池：水柱和水花各一份自己的材質（先收起來），池水會微微發亮 ──
  const uTime = { value: 0 };
  const water = { jets: [], pool: [], n: 0 };
  {
    const node = model.getObjectByName('噴水池_水');
    if (node) node.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const src = o.material, m = src.clone();
      m.name = `${src.name}_市集`;
      if (src.name === '噴水池_池水') {
        m.emissive = new THREE.Color(0.2, 0.55, 0.75);
        m.emissiveIntensity = 0;
        water.pool.push(m);
      } else {
        m.userData.full = src.opacity;
        m.transparent = true;
        m.depthWrite = false;
        m.opacity = 0;
        if (src.name === '噴水池_水柱') {
          // 水柱上一截一截往下流的亮暗
          m.onBeforeCompile = (sh) => {
            sh.uniforms.uMkTime = uTime;
            sh.vertexShader = sh.vertexShader
              .replace('#include <common>', '#include <common>\nvarying float vMkY;')
              .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMkY = (modelMatrix * vec4(transformed, 1.0)).y;');
            sh.fragmentShader = sh.fragmentShader
              .replace('#include <common>', '#include <common>\nvarying float vMkY;\nuniform float uMkTime;')
              .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= 0.72 + 0.28 * sin(vMkY * 18.0 + uMkTime * 11.0);');
          };
          m.customProgramCacheKey = () => 'market-plaza-jet';
        }
        water.jets.push({ m, mesh: o });
        o.visible = false;
      }
      o.material = m;
      own.push(m);
      water.n++;
    });
  }
  const mist = glowAt(0, 1.9, 0, 0xbfe6ff, 3.6);

  // ── 燈籠和窗：整座共用一份材質，燈都點亮了才亮 ──
  const lamp = mats.get('燈籠_亮'), glass = mats.get('窗玻璃');
  // 河水很光滑（粗糙度 0.2），夜裡從正面高處看會反光成一片白：改成不反光，顏色壓到八成
  const river = mats.get('河水'), riverBase = river ? { color: river.color.clone(), rough: river.roughness } : null;
  if (river) { river.color.multiplyScalar(0.8); river.roughness = 0.95; }
  const lampBase = lamp ? { color: lamp.color.clone(), full: lamp.emissiveIntensity, power: Math.min(1, lamp.emissiveIntensity || 1) } : null;
  const GLASS_OFF = glass ? glass.color.clone() : null, GLASS_ON = new THREE.Color(0.56, 0.42, 0.2);
  if (glass) glass.emissive = new THREE.Color(1, 0.72, 0.38);
  const lanterns = LANTERNS.map(([x, y, z]) => glowAt(x, y, z, 0xffb45a, 1.7));
  const count = (name) => { let n = 0; model.traverse((o) => { if (o.isMesh && o.material && o.material.name === name) n++; }); return n; };
  const lampParts = count('燈籠_亮'), glassParts = count('窗玻璃');

  const TOTAL = stalls.length + pots.length;
  let lit = 0, done = false, told = false, flow = 0;
  const p = new THREE.Vector3();
  const ease = (k) => k * k * (3 - 2 * k);
  const turnOn = (what, text) => {
    what.lit = true; lit++;
    if (lit === TOTAL) { done = true; ui.toast('市集的燈都亮了。噴水池開始噴水，路燈的燈籠和屋子的窗也亮起來', 5200); }
    else ui.toast(`${text}（${lit} / ${TOTAL}）`);
  };
  const paint = (t) => {
    for (const s of stalls) {
      const k = ease(s.k);
      for (const m of s.cloths) { m.color.copy(m.userData.base).multiplyScalar(DIM + (1 - DIM) * k); m.emissiveIntensity = 0.3 * k; }
      s.mark.material.opacity = (1 - k) * (0.3 + 0.14 * Math.sin(t * 2.4 + s.at[0])) + k * 0.38;
    }
    for (const q of pots) {
      const k = ease(q.k);
      q.mark.material.opacity = (1 - k) * (0.2 + 0.1 * Math.sin(t * 2.8 + q.deg)) + k * 0.6;
      q.mark.scale.setScalar(q.mark.userData.size * (0.6 + 0.4 * k));
    }
    const f = ease(flow);
    for (const j of water.jets) { j.mesh.visible = f > 0.01; j.m.opacity = j.m.userData.full * f; }
    for (const m of water.pool) m.emissiveIntensity = 0.4 * f;
    mist.material.opacity = 0.16 * f;
    if (lamp) { lamp.color.copy(lampBase.color).multiplyScalar(0.3 + 0.7 * f); lamp.emissiveIntensity = lampBase.power * f; }
    if (glass) { glass.color.copy(GLASS_OFF).lerp(GLASS_ON, f); glass.emissiveIntensity = 0.55 * f; }
    for (const l of lanterns) l.material.opacity = 0.55 * f;
  };
  paint(0);

  return {
    total: TOTAL,
    get lit() { return lit; },
    get done() { return done; },
    get flow() { return +flow.toFixed(2); },
    get powered() { return done && flow > 0.98; },
    get busy() { return stalls.some((s) => s.lit && s.k < 1) || pots.some((q) => q.lit && q.k < 1); },
    get jetsShown() { return water.jets.filter((j) => j.mesh.visible).length; },
    get state() { return { stalls: stalls.map((s) => (s.lit ? 1 : 0)).join(''), pots: pots.map((q) => (q.lit ? 1 : 0)).join('') }; },
    // 檢查用：找到幾樣東西
    parts: { cloths: stalls.map((s) => s.cloths.length), water: water.n, jets: water.jets.length, lamp: lampParts, glass: glassParts, feet: feet.length, bankTris: bankGeo.index.count / 3 },
    stalls, pots, bank, origin: ORIGIN, raise: RAISE,
    local: (mx, mz) => [mx - ORIGIN.x, mz - ORIGIN.z],
    // 檢查用：某一攤棚布現在的亮度（顏色最大的那一色）
    clothLevel: (i) => +Math.max(...stalls[i].cloths.map((m) => Math.max(m.color.r, m.color.g, m.color.b))).toFixed(3),
    heightAt: (lx, lz) => groundAt(lx + ORIGIN.x, lz + ORIGIN.z),

    onInteract() {
      if (done) return '市集的燈都亮著，噴水池在噴水。';
      const s = stalls.filter((x) => !x.lit).map((x) => x.name), q = pots.filter((x) => !x.lit).length;
      if (lit === 0) return '市集的燈還沒點。走到四個攤子的棚子底下把棚子點亮，再繞著噴水池走一圈，把六處花盆上的小光點亮。前面兩間屋中間的巷子可以走進去。';
      return `點亮了 ${lit} / ${TOTAL}。還沒亮的：${s.length ? s.join('、') : '攤子都亮了'}${q ? `；噴水池邊的花盆還有 ${q} 處` : ''}。`;
    },

    update(dt, t) {
      p.copy(station.toLocal(player.pos));
      const mx = p.x + ORIGIN.x, mz = p.z + ORIGIN.z;
      if (!player.locked && !done) {
        if (!told && lit === 0 && Math.abs(p.x) < 22 && p.z < 26 && p.z > -22) {
          told = true;
          ui.toast('市集的燈還沒點。走到四個攤子的棚子底下，再繞噴水池走一圈（六處花盆），把燈一盞一盞點亮', 6000);
        }
        for (const s of stalls) if (!s.lit && Math.hypot(mx - s.at[0], mz - s.at[1]) <= STALL_R) turnOn(s, `${s.name}亮了`);
        const r = Math.hypot(mx, mz);
        if (r >= POT_R[0] && r <= POT_R[1]) {
          const a = Math.atan2(mx, mz) * 180 / Math.PI;
          for (const q of pots) if (!q.lit && Math.abs(((a - q.deg + 540) % 360) - 180) <= POT_DEG) turnOn(q, '花盆上的小光亮了');
        }
      }
      for (const s of stalls) if (s.lit) s.k = Math.min(1, s.k + dt / 1.2);
      for (const q of pots) if (q.lit) q.k = Math.min(1, q.k + dt / 0.8);
      if (done) flow = Math.min(1, flow + dt / 3);
      uTime.value = t;
      paint(t);
    },

    dispose() {
      pivot.remove(frame);
      bankGeo.dispose(); bankMat.dispose(); footMat.dispose();
      for (const f of feet) f.geometry.dispose();
      for (const m of own) m.dispose();
      // 整座共用的材質改過的要還回去
      if (river) { river.color.copy(riverBase.color); river.roughness = riverBase.rough; }
      if (lamp) { lamp.color.copy(lampBase.color); lamp.emissiveIntensity = lampBase.full; }
      if (glass) { glass.color.copy(GLASS_OFF); glass.emissiveIntensity = 0; }
    },
  };
}
