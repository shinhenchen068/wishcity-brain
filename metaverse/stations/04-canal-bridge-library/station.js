// 第 4 站 · 橋上圖書館
// 玩法：從堤岸走進長廊，經過的燈一盞一盞亮（八盞）；八盞全亮，整條長廊暖起來，外面下起雨。
// 模型來自 3D 建築班〈05_橋上圖書館〉：只有長廊本體（磚拱、鋼構、樓板、玻璃、書架、家具、燈、四位讀者、植栽）。
// 運河、兩邊的堤岸和坡道、雨，是元宇宙班補的（〈00_說明〉寫明原圖是雨天黃昏的運河，但陪襯沒放進模型）。
// 兩端的磚牆原本是接進左右兩棟樓的牆；這裡沒有樓，把牆收起來當入口。
// 座標：玩法用「建地座標」（+Z 朝起點廣場）。磚拱跟長廊斜了 32.9°，所以整棟轉 32.9° 放，
//       讓運河直直朝廣場流、長廊斜跨在上面。模型的 (6.07, -1.9, -1.15) 對到建地中心。

const ORIGIN = { x: 6.07, y: -1.9, z: -1.15 };  // 要跟 stations.json 的 origin 一致
const ROT = 32.9 * Math.PI / 180;               // 要跟 stations.json 的 rotY 一致
const COS = Math.cos(ROT), SIN = Math.sin(ROT);
const FLOOR = -ORIGIN.y;                         // 長廊樓板離地多高
const WATER_Y = 0.15;                            // 運河水面（模型裡在樓板下 1.75 m）
const CANAL = 3.84;                              // 運河半寬：磚拱跨度 9.15 m，斜 32.9°，正著量是 7.68 m
const BANK = { out: 12.5, backFoot: -14, backTop: -9.5, frontTop: 7, frontFoot: 17 };   // 兩邊的堤岸
const CANAL_Z = [-14, 18];
const DIM = 0.5;                                  // 燈全暗時，長廊的顏色剩幾成
// 八盞燈（量原模型得到的，模型座標 [x, y]）：左到右
const LAMPS = [[1.45, 2.26], [1.5, 1.54], [3.74, 1.12], [4.92, 2.32], [7.15, 2.14], [7.34, 0.94], [10.73, 2.34], [11.13, 1.4]];

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// 建地座標 → 模型座標
const toModel = (lx, lz) => [lx * COS - lz * SIN + ORIGIN.x, lx * SIN + lz * COS + ORIGIN.z];

// 堤岸多高：靠長廊那一段是平的（跟樓板一樣高），往廣場和往後各有一段坡
function bankAt(lx, lz) {
  const ax = Math.abs(lx);
  if (ax < CANAL || ax > BANK.out) return 0;
  const along = lz < BANK.backTop ? smooth(BANK.backFoot, BANK.backTop, lz) : 1 - smooth(BANK.frontTop, BANK.frontFoot, lz);
  return FLOOR * along * (1 - smooth(10.5, BANK.out, ax));
}
const onFloor = (mx, mz) => mx >= -1.95 && mx <= 14.95 && mz >= -2.5 && mz <= 0.2;   // 樓板加兩端的磚墩
const inGallery = (mx, mz) => mx >= -0.2 && mx <= 13.2 && mz >= -2.35 && mz <= 0.05;

// 腳下多高。onDeck：人原本是不是在樓板上。在運河裡（橋下）走的人不會被彈到樓板上。
function groundAt(lx, lz, onDeck) {
  const [mx, mz] = toModel(lx, lz);
  const bank = bankAt(lx, lz);
  if (onFloor(mx, mz)) return Math.abs(lx) < CANAL - 0.15 && !onDeck ? 0 : FLOOR;
  return bank;
}

export function setup({ THREE, station, model, plot, world, ui, player }) {
  plot.updateWorldMatrix(true, true);
  model.updateWorldMatrix(true, true);
  const group = new THREE.Group();
  plot.add(group);

  // ── 兩端的磚牆收起來當入口 ──
  const endWalls = model.getObjectByName('端牆_兩端的樓牆');
  if (endWalls) endWalls.visible = false;

  // ── 運河 ──
  const canalLen = CANAL_Z[1] - CANAL_Z[0], canalMid = (CANAL_Z[0] + CANAL_Z[1]) / 2;
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(CANAL * 2, canalLen),
    new THREE.MeshLambertMaterial({ color: 0x0a1826, emissive: 0x10223c, emissiveIntensity: 0.35 })   // 不用會反光的材質：粉紅補光會在水上燒出一道白（調粗糙度、金屬感都只會更糊更大片）
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, WATER_Y, canalMid);
  group.add(water);
  // 長廊的燈映在水上：一片貼著水面的暖光，跟著亮了幾盞燈變亮
  const reflectMat = new THREE.MeshBasicMaterial({ map: world.glow, color: 0xffb561, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const reflect = new THREE.Mesh(new THREE.PlaneGeometry(CANAL * 2 - 0.5, 13), reflectMat);
  reflect.rotation.x = -Math.PI / 2;
  reflect.position.set(0, WATER_Y + 0.03, 4.5);
  group.add(reflect);
  const rimMat = new THREE.MeshBasicMaterial({ color: 0xfbbf77, transparent: true, opacity: 0.55 });
  for (const [w, l, x, z] of [[0.08, canalLen, -CANAL, canalMid], [0.08, canalLen, CANAL, canalMid], [CANAL * 2, 0.08, 0, CANAL_Z[0]], [CANAL * 2, 0.08, 0, CANAL_Z[1]]]) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(w, l), rimMat);
    r.rotation.x = -Math.PI / 2;
    r.position.set(x, WATER_Y + 0.02, z);
    group.add(r);
  }

  // ── 堤岸：頂面照 bankAt 捏出來（走的高度和看到的是同一個函式），靠運河那一側是直的磚牆 ──
  const topMat = new THREE.MeshStandardMaterial({ color: 0x1d1a25, roughness: 0.95, metalness: 0 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x5a2a1a, roughness: 0.85, side: THREE.DoubleSide });
  const Z0 = BANK.backFoot - 0.5, Z1 = BANK.frontFoot + 0.5, NZ = 64, NX = 14;
  for (const side of [-1, 1]) {
    const pos = [], idx = [];
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const lx = side * (CANAL + (BANK.out + 0.3 - CANAL) * i / NX), lz = Z0 + (Z1 - Z0) * j / NZ;
      pos.push(lx, bankAt(lx, lz) + 0.03, lz);
    }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
      if (side > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    group.add(new THREE.Mesh(g, topMat));
    // 靠運河的牆
    const wp = [], wi = [];
    for (let j = 0; j <= NZ; j++) {
      const lz = Z0 + (Z1 - Z0) * j / NZ, lx = side * CANAL;
      wp.push(lx, 0, lz, lx, bankAt(side * (CANAL + 0.01), lz) + 0.03, lz);
    }
    for (let j = 0; j < NZ; j++) { const a = j * 2; wi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3));
    wg.setIndex(wi);
    wg.computeVertexNormals();
    group.add(new THREE.Mesh(wg, wallMat));
  }

  // ── 燈：三種燈罩材質改成可以一盞一盞亮 ──
  const lampOn = new Float32Array(LAMPS.length);           // 每盞現在多亮（0–1，會慢慢追上）
  const uOn = { value: lampOn };
  const uPos = { value: LAMPS.map(([x, y]) => new THREE.Vector2(x, y)) };
  const uToModel = { value: model.matrixWorld.clone().invert() };
  model.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || m.userData.libDone || !/^燈_/.test(m.name)) continue;
      m.userData.libDone = true;
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uLibOn = uOn; sh.uniforms.uLibPos = uPos; sh.uniforms.uLibToModel = uToModel;
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nuniform mat4 uLibToModel;\nvarying vec2 vLibXY;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLibXY = (uLibToModel * modelMatrix * vec4(transformed, 1.0)).xy;');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', `#include <common>\nvarying vec2 vLibXY;\nuniform float uLibOn[${LAMPS.length}];\nuniform vec2 uLibPos[${LAMPS.length}];`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float libBest = 1e9; float libOn = 0.0;
for (int i = 0; i < ${LAMPS.length}; i++) { float d = distance(vLibXY, uLibPos[i]); if (d < libBest) { libBest = d; libOn = uLibOn[i]; } }
totalEmissiveRadiance *= mix(0.05, 1.7, libOn);`);
      };
      m.customProgramCacheKey = () => 'library-lamp';
      m.needsUpdate = true;
    }
  });

  // ── 燈還沒亮的時候整條長廊暗一點；每亮一盞，亮一點 ──
  const tints = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || !m.color || m.userData.libBase || /^燈_/.test(m.name)) continue;
      m.userData.libBase = m.color.clone();
      tints.push(m);
    }
  });
  let tintNow = -1;
  const setTint = (k) => {
    if (Math.abs(k - tintNow) < 0.004) return;
    tintNow = k;
    for (const m of tints) m.color.copy(m.userData.libBase).multiplyScalar(k);
  };
  setTint(DIM);

  // ── 長廊裡的暖光（左半、右半各一盞，跟著那一半亮了幾盞燈變亮） ──
  const inside = (mx, my, mz) => model.localToWorld(new THREE.Vector3(mx, my, mz));
  const lights = [[3.0, 0, 4], [9.6, 4, 8]].map(([mx, from, to]) => {
    const L = new THREE.PointLight(0xffb561, 0, 17, 1.4);
    L.position.copy(plot.worldToLocal(inside(mx, 2.0, -1.0)));
    group.add(L);
    return { L, from, to };
  });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: world.glow, color: 0xffb561, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.position.copy(plot.worldToLocal(inside(6.5, 1.4, -1.15)));
  glow.scale.set(22, 9, 1);
  group.add(glow);

  // ── 雨：八盞燈全亮才下。只下在長廊外面（玻璃頂底下不下） ──
  const RAIN = 520, RAIN_TOP = 15;
  const rainPos = new Float32Array(RAIN * 6), rainSpeed = new Float32Array(RAIN);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < RAIN; i++) {
    let lx = 0, lz = 0;
    for (let k = 0; k < 20; k++) {
      lx = (rnd() * 2 - 1) * 15; lz = -13 + rnd() * 32;
      const [mx, mz] = toModel(lx, lz);
      if (!(mx > -0.6 && mx < 13.6 && mz > -2.7 && mz < 0.4)) break;
    }
    const y = rnd() * RAIN_TOP;
    rainPos.set([lx, y, lz, lx, y + 0.55, lz], i * 6);
    rainSpeed[i] = 13 + rnd() * 7;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: 0xb9ccff, transparent: true, opacity: 0, depthWrite: false });
  const rain = new THREE.LineSegments(rainGeo, rainMat);
  rain.frustumCulled = false;
  rain.visible = false;
  group.add(rain);

  // ── 從金色光圈到左邊堤岸坡道的腳印 ──
  const dotGeo = new THREE.CircleGeometry(0.28, 16);
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xffe2b4, transparent: true, opacity: 0.9, depthWrite: false });
  for (const [lx, lz] of [[-2.6, 20.6], [-5, 19.2], [-6.8, 17.2], [-7.4, 14.8], [-7.5, 12.4], [-7.4, 10], [-7.1, 7.8], [-6.6, 5.8]]) {
    const d = new THREE.Mesh(dotGeo, dotMat);
    d.rotation.x = -Math.PI / 2;
    d.position.set(lx, bankAt(lx, lz) + 0.1, lz);
    group.add(d);
  }

  const on = LAMPS.map(() => false);
  let lit = 0, done = false, celebrate = 0, shine = 0, onDeck = false, indoor = 0;
  const p = new THREE.Vector3();

  return {
    get lit() { return lit; },
    get done() { return done; },
    get raining() { return rain.visible; },
    get settled() { return on.every((v, i) => Math.abs(lampOn[i] - (v ? 1 : 0)) < 0.05) && (!done || shine > 0.9); },
    total: LAMPS.length,

    heightAt(lx, lz) {
      const h = groundAt(lx, lz, onDeck);
      onDeck = h > 1;
      return h;
    },

    onInteract() {
      return done
        ? '八盞燈都亮了，外面在下雨。'
        : `燈亮了 ${lit} / ${LAMPS.length} 盞。從左邊的堤岸走上去，進長廊從這一頭走到那一頭。`;
    },

    update(dt, t) {
      p.copy(station.toLocal(player.pos));
      const [mx, mz] = toModel(p.x, p.z);
      if (!player.locked && !done && onDeck && inGallery(mx, mz)) {
        for (let i = 0; i < LAMPS.length; i++) {
          if (!on[i] && Math.abs(mx - LAMPS[i][0]) < 1.3) {
            on[i] = true; lit++;
            if (lit === 1) ui.toast('燈亮了。沿著長廊往前走，一盞一盞亮');
          }
        }
        if (lit === LAMPS.length) {
          done = true; celebrate = 1; rain.visible = true;
          ui.toast('八盞燈都亮了，外面下起雨', 4200);
        }
      }
      for (let i = 0; i < LAMPS.length; i++) lampOn[i] += ((on[i] ? 1 : 0) - lampOn[i]) * Math.min(1, dt * 3);
      shine += ((done ? 1 : 0) - shine) * Math.min(1, dt * 1.2);
      const breathe = 0.95 + Math.sin(t * 1.4) * 0.05;
      for (const { L, from, to } of lights) {
        let s = 0;
        for (let i = from; i < to; i++) s += lampOn[i];
        L.intensity = (s / (to - from)) * (4.2 + 1.6 * shine) * breathe;
      }
      let sum = 0;
      for (let i = 0; i < LAMPS.length; i++) sum += lampOn[i];
      setTint(DIM + (1 - DIM) * sum / LAMPS.length);
      // 人在長廊裡的時候，外面看的那團暖暈收起來（不然貼在臉上一大片白）
      indoor += ((onDeck && inGallery(mx, mz) ? 1 : 0) - indoor) * Math.min(1, dt * 4);
      glow.material.opacity = (0.16 * (sum / LAMPS.length) + 0.14 * shine + celebrate * 0.12) * breathe * (1 - indoor);
      water.material.emissiveIntensity = 0.35 + 0.25 * shine + celebrate * 0.5;
      reflectMat.opacity = (0.52 * (sum / LAMPS.length) + 0.2 * shine) * breathe;
      if (celebrate > 0) celebrate = Math.max(0, celebrate - dt * 0.25);
      dotMat.opacity = done ? 0.3 : 0.78 + Math.sin(t * 2.2) * 0.2;
      if (rain.visible) {
        rainMat.opacity = 0.42 * shine;
        for (let i = 0; i < RAIN; i++) {
          let y = rainPos[i * 6 + 1] - rainSpeed[i] * dt;
          if (y < 0) y += RAIN_TOP;
          rainPos[i * 6 + 1] = y; rainPos[i * 6 + 4] = y + 0.55;
        }
        rainGeo.attributes.position.needsUpdate = true;
      }
    },

    dispose() { for (const m of tints) m.color.copy(m.userData.libBase); plot.remove(group); },
  };
}
