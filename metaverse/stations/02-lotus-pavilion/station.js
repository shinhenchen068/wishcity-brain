// 第 2 站 · 蓮花太陽能亭
// 玩法：過石拱橋走上甲板，靠近的花瓣會一片一片打開；八片全開，亭子的燈環和太陽能板亮起來。
// 模型來自 3D 建築班〈03_蓮花太陽能亭〉。原模型的花瓣是固定打開的；
// 「合起來」的樣子是元宇宙班把每片花瓣繞著根部往上轉出來的，不是 3D 建築班做的。
// 這裡的座標都用「建地座標」：+Z 朝起點廣場；模型原點（石平台圓心、甲板面）對到建地的 (0, 0.77, -5)。

import { makeGlints } from '../_shared/glints.js';

const ORIGIN = { x: 0, y: -0.77, z: 5 };      // 要跟 stations.json 的 origin 一致
const DECK_Y = -ORIGIN.y;                      // 甲板面在世界裡的高度
const WATER_Y = 0.12;                          // 水面（模型裡的 y = -0.65，剛好在睡蓮葉下面一點）
const mx = (lx) => lx + ORIGIN.x;              // 建地座標 → 模型座標
const mz = (lz) => lz + ORIGIN.z;

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const REFLECT = 0.5;                           // 八片全開時，亭子的燈映在水上那片暖光多亮
const WATER_DIM = 0.3;                         // 水的底色壓到幾成（不反光的材質會被月光照亮，不壓會是一片亮藍）
// 水池：橢圓，圓心在模型 (0.5, 5)
const POND = { cx: 0.5, cz: 5, rx: 14, rz: 18 };
// 石拱橋（量原模型得到的）：中心、主軸（岸 → 平台）、半長、半寬；橋面中間比兩端高 0.93
const BRIDGE = { cx: -9.02, cz: 5.61, ax: 0.45, az: -0.893, half: 4.15, width: 1.25, rise: 0.93 };
// 橋頭的岸：原模型沒有岸，這裡補一塊土丘讓橋有地方落腳
const BANK = { cx: -12.4, cz: 11.2, rx: 4.4, rz: 3.8 };

// 八片花瓣（量原模型得到的，模型座標）：根部、尖端在地面上的投影、尖端高度
const PETALS = [
  ['前左', -3.13, 2.63, -6.61, 5.54, 4.62], ['側左', -4.37, -0.61, -10.77, -1.51, 4.73],
  ['後左', -2.97, -2.08, -7.05, -4.94, 9.04], ['背左', -1.65, -4.07, -3.9, -9.66, 4.57],
  ['背右', 1.65, -4.07, 3.9, -9.66, 4.57], ['後右', 2.97, -2.08, 7.05, -4.94, 9.04],
  ['側右', 4.37, -0.61, 10.77, -1.51, 4.73], ['前右', 3.13, 2.63, 6.61, 5.54, 4.62],
];
const CLOSED_ELEVATION = 74 * Math.PI / 180;   // 合起來時，花瓣尖端抬到離地面幾度

function bridgeTop(x, z) {
  const dx = x - BRIDGE.cx, dz = z - BRIDGE.cz;
  const t = dx * BRIDGE.ax + dz * BRIDGE.az, w = -dx * BRIDGE.az + dz * BRIDGE.ax;
  if (Math.abs(w) > BRIDGE.width || Math.abs(t) > BRIDGE.half + 0.3) return null;
  return DECK_Y + BRIDGE.rise * Math.max(0, 1 - (t / BRIDGE.half) ** 2);
}
const bankHeight = (x, z) => {
  const e = ((x - BANK.cx) / BANK.rx) ** 2 + ((z - BANK.cz) / BANK.rz) ** 2;
  return e < 1.35 ? DECK_Y * (1 - smooth(0.72, 1.35, e)) : 0;
};

function heightAt(lx, lz) {
  const x = mx(lx), z = mz(lz);
  const r = Math.hypot(x, z);
  if (r <= 6.3) return DECK_Y;                 // 木甲板
  let h = r <= 7.5 ? DECK_Y - 0.2 : 0;         // 石座外緣比甲板低一階
  h = Math.max(h, bankHeight(x, z));
  const b = bridgeTop(x, z);
  if (b !== null) h = Math.max(h, b);
  return h;
}

export function setup({ THREE, station, model, plot, world, ui, player, camera }) {
  plot.updateWorldMatrix(true, true);
  const group = new THREE.Group();
  plot.add(group);

  // ── 水池 ──
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(1, 72),
    new THREE.MeshLambertMaterial({ color: new THREE.Color(0x0a1a2e).multiplyScalar(WATER_DIM), emissive: 0x12264a, emissiveIntensity: 0.35 })   // 不用會反光的材質（第 22 班改的）：世界的粉紅補光和光子自己的燈會在水上燒出一道亮直條。橋上圖書館的運河是同一個做法
  );
  water.rotation.x = -Math.PI / 2;
  water.scale.set(POND.rx, POND.rz, 1);
  water.position.set(POND.cx - ORIGIN.x, WATER_Y, POND.cz - ORIGIN.z);
  const rim = new THREE.Mesh(
    new THREE.RingGeometry(0.992, 1, 96),
    new THREE.MeshBasicMaterial({ color: 0xec4899, transparent: true, opacity: 0.7 })
  );
  rim.rotation.x = -Math.PI / 2;
  rim.scale.copy(water.scale);
  rim.position.copy(water.position).setY(WATER_Y + 0.02);
  group.add(water, rim);
  // 亭子的燈映在水上：一片暖光，跟著鏡頭走，花瓣開得越多越亮（水面不反光以後補的）
  const glintLights = [{ x: 0 - ORIGIN.x, y: DECK_Y + 2.9, z: 0 - ORIGIN.z, size: 4.2, k: 0 }];
  const glints = makeGlints({ THREE, parent: group, y: WATER_Y, ellipse: { cx: POND.cx - ORIGIN.x, cz: POND.cz - ORIGIN.z, rx: POND.rx, rz: POND.rz }, lights: glintLights, color: 0xffb561 });

  // ── 橋頭的岸 ──
  const bank = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1.22, DECK_Y, 40),
    new THREE.MeshStandardMaterial({ color: 0x1c2a1a, roughness: 0.9 })
  );
  bank.scale.set(BANK.rx, 1, BANK.rz);
  bank.position.set(BANK.cx - ORIGIN.x, DECK_Y / 2, BANK.cz - ORIGIN.z);
  group.add(bank);

  // ── 從金色光圈到橋頭的腳印：沿著池邊繞過去 ──
  const dots = [];
  const P0 = [0, station.radius + 1.5], C = [-13.5, 17], P1 = [BANK.cx - ORIGIN.x, BANK.cz - ORIGIN.z];
  const dotGeo = new THREE.CircleGeometry(0.27, 16);
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xffe2b4, transparent: true, opacity: 0.9, depthWrite: false });
  for (let i = 1; i <= 11; i++) {
    const u = i / 12, a = (1 - u) ** 2, b = 2 * u * (1 - u), c = u * u;
    const lx = a * P0[0] + b * C[0] + c * P1[0], lz = a * P0[1] + b * C[1] + c * P1[1];
    const d = new THREE.Mesh(dotGeo, dotMat);
    d.rotation.x = -Math.PI / 2;
    d.position.set(lx, heightAt(lx, lz) + 0.06, lz);
    group.add(d);
    dots.push(d);
  }

  // ── 花瓣：每片的框、玻璃、太陽能板掛到同一個轉軸上，轉軸在花瓣根部 ──
  model.updateWorldMatrix(true, true);
  const petals = [];
  for (const [name, bx, bz, tx, tz, ty] of PETALS) {
    const parts = ['框_花瓣_', '玻璃_花瓣_', '太陽能板_花瓣_'].map((p) => model.getObjectByName(p + name)).filter(Boolean);
    if (!parts.length) continue;
    const reach = Math.hypot(tx - bx, tz - bz);
    const dx = (tx - bx) / reach, dz = (tz - bz) / reach;
    const pivot = new THREE.Group();
    pivot.position.set(bx, 0.1, bz);
    model.add(pivot);
    pivot.updateWorldMatrix(true, false);
    parts.forEach((o) => pivot.attach(o));
    petals.push({
      name, pivot,
      axis: new THREE.Vector3(-dz, 0, dx),                                      // 繞這條軸轉，尖端往上
      fold: Math.max(0.12, CLOSED_ELEVATION - Math.atan2(ty - 0.1, reach)),     // 合起來要抬幾度
      near: { x: bx + dx * 1.2, z: bz + dz * 1.2 },                             // 走到這附近就打開
      open: false, k: 0,
    });
  }
  const total = petals.length;
  const applyPetal = (P) => {
    const e = P.k * P.k * (3 - 2 * P.k);
    P.pivot.quaternion.setFromAxisAngle(P.axis, P.fold * (1 - e));
  };
  petals.forEach(applyPetal);

  // ── 亭子裡的燈環、太陽能板：花瓣開得越多越亮 ──
  let ringMat = null;
  const panelMats = new Set();
  model.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (m?.name === '天花_燈環') ringMat = m;
      if (m?.name === '太陽能板') panelMats.add(m);
    }
  });
  const ringFull = ringMat ? ringMat.emissiveIntensity || 3 : 3;
  panelMats.forEach((m) => { m.emissive = new THREE.Color(0x2f6bff); m.emissiveIntensity = 0; });
  const lamp = new THREE.PointLight(0xffc98a, 0, 26, 1.6);
  lamp.position.set(0 - ORIGIN.x, DECK_Y + 2.9, 0 - ORIGIN.z);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: world.glow, color: 0xffc27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.position.set(0 - ORIGIN.x, DECK_Y + 2.6, 0 - ORIGIN.z);
  glow.scale.setScalar(11);
  group.add(lamp, glow);

  // ── 錦鯉：整群慢慢游（原模型是一片不會動的） ──
  const koi = model.getObjectByName('錦鯉');
  let koiRig = null;
  if (koi) {
    koiRig = new THREE.Group();
    koiRig.position.set(1.55, 0, 18.1);
    model.add(koiRig);
    koiRig.updateWorldMatrix(true, false);
    koiRig.attach(koi);
  }

  let opened = 0, done = false, celebrate = 0, shine = 0;
  const p = new THREE.Vector3();

  return {
    petals,
    get opened() { return opened; },
    get water() { return { type: water.material.type, reflect: +glintLights[0].k.toFixed(3), glints: glints.shown }; },
    get settled() { return petals.every((P) => (P.open ? P.k > 0.995 : P.k < 0.005)); },
    heightAt,

    onInteract() {
      return done
        ? `${total} 片花瓣都開了。`
        : `已經打開 ${opened} / ${total} 片。從左邊的石拱橋走上甲板，靠近的花瓣會打開。`;
    },

    update(dt, t) {
      p.copy(station.toLocal(player.pos));
      const x = mx(p.x), z = mz(p.z);
      const onPlatform = Math.hypot(x, z) < 7.6 && !player.locked;
      for (const P of petals) {
        if (!P.open && onPlatform && Math.hypot(x - P.near.x, z - P.near.z) < 3.6) {
          P.open = true;
          opened++;
          if (opened === total && !done) {
            done = true;
            celebrate = 1;
            ui.toast(`${total} 片花瓣都開了，蓮花太陽能亭亮燈`, 4200);
          } else if (opened === 1) ui.toast('花瓣開了。繞著亭子走一圈，一片一片打開');
        }
        const target = P.open ? 1 : 0;
        if (P.k !== target) {
          P.k = Math.min(1, Math.max(0, P.k + Math.sign(target - P.k) * dt * 0.6));
          applyPetal(P);
        }
      }
      const k = total ? opened / total : 0;
      shine += (k - shine) * Math.min(1, dt * 1.5);
      const breathe = 0.94 + Math.sin(t * 1.3) * 0.06;
      if (ringMat) ringMat.emissiveIntensity = ringFull * (0.12 + 0.88 * shine) * breathe;
      lamp.intensity = 34 * shine;
      glow.material.opacity = (0.1 + 0.3 * shine + celebrate * 0.2) * breathe;
      panelMats.forEach((m) => { m.emissiveIntensity = 0.5 * shine * (0.85 + Math.sin(t * 0.9) * 0.15); });
      water.material.emissiveIntensity = 0.35 + shine * 0.45 + celebrate * 0.7;
      glintLights[0].k = (REFLECT * shine + celebrate * 0.2) * breathe;
      glints.update(camera);
      if (celebrate > 0) celebrate = Math.max(0, celebrate - dt * 0.25);
      dotMat.opacity = done ? 0.3 : 0.78 + Math.sin(t * 2.2) * 0.2;
      if (koiRig) {
        koiRig.position.x = 1.55 + Math.sin(t * 0.21) * 1.4;
        koiRig.position.z = 18.1 + Math.cos(t * 0.16) * 0.9;
        koiRig.rotation.y = Math.sin(t * 0.13) * 0.6;
      }
    },

    dispose() { glints.dispose(); plot.remove(group); },
  };
}
