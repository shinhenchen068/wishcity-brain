// 第 8 站 · 願城日誌圖書館
// 玩法：六本發光的書散在圖書館四周（大門前、尖拱窗前、屋子左邊、屋後、凸窗外、斜牆的拱窗前）。
//       走過去就撿起來，書會繞著光子轉；帶回左前方的戶外書桌，書一本一本飛回桌上。
//       每放回一本，小路上從門口往外亮一盞提燈、窗裡的光亮一點；六本都放回去，門邊兩盞壁燈和每扇窗全亮。
// 模型來自 3D 建築班〈09_願城日誌圖書館〉。
// 元宇宙班改的：戶外書桌那一組（名字是「戶外書桌_」開頭的九個零件）以圓形鋪地的中心為準縮成 0.4 倍——
//               原模型是照圖面畫的大小做的（桌面高 1.86 m），〈00_說明〉自己建議縮到約 0.4 倍才是真實比例。
//               路邊提燈、壁燈、窗裡的暖光原本一直亮著，這裡改成書放回去才亮。
// 元宇宙班補的：六本發光的書、光暈、書桌旁的光圈；石板小路和書桌底下的圓形鋪地
//               （原圖有，但不在模型檔裡；位置照那一班 garden.py 的數字換算，誤差約半公尺）。
// 座標：玩法用「模型座標」算（門朝 +Z）。整棟轉了 -45° 放：小路朝廣場，從廣場走過去看到的是原圖的鏡位。

const ROT = -45 * Math.PI / 180;                   // 要跟 stations.json 的 rotY 一致
const COS = Math.cos(ROT), SIN = Math.sin(ROT);
const ORIGIN = { x: 5.8, y: 0, z: 8.0 };           // 要跟 stations.json 的 origin 一致
const toModel = (lx, lz) => [lx * COS - lz * SIN + ORIGIN.x, lx * SIN + lz * COS + ORIGIN.z];
const toLocal = (mx, mz) => { const x = mx - ORIGIN.x, z = mz - ORIGIN.z; return [x * COS + z * SIN, -x * SIN + z * COS]; };

// 戶外書桌那一角：圓形鋪地的中心（garden.py 的 NOOK_C）、縮幾倍、鋪地原本的半徑
const NOOK = { x: 3.4, z: 15.7, k: 0.4, r: 6.15, kerb: 6.7 };
const nk = (x, y, z) => [NOOK.x + (x - NOOK.x) * NOOK.k, y * NOOK.k, NOOK.z + (z - NOOK.z) * NOOK.k];   // 原模型的點 → 縮過之後
const DESK = nk(1.12, 1.86, 12.92);                // 桌面中心
const LAMP = nk(0.05, 3.4, 13.64);                 // 檯燈燈罩
const STACK = nk(-0.4, 1.86, 10.6);                // 書放回桌上疊在哪
// 八盞燈的燈芯中心（模型座標）：門邊兩盞壁燈、小路上六盞提燈（從門口往外）
const LANTERNS = [[-1.93, 1.89, 0.42], [2.03, 1.89, 0.42], [0.46, 1.03, 4.91], [5.10, 1.11, 5.47], [10.68, 1.15, 5.66], [12.93, 1.39, 12.64], [14.69, 1.50, 19.44], [20.44, 1.59, 16.22]];
// 六本書：顏色跟戶外書桌上那幾疊書的六種顏色一樣
const BOOKS = [
  { where: '大門前的平台上', x: 0.25, z: 0.7, y: 0.5, color: 0xff5a48 },
  { where: '左前小間的尖拱窗前', x: -4.25, z: 2.3, y: 0, color: 0x5fd870 },
  { where: '屋子左邊', x: -7.8, z: -1.4, y: 0, color: 0x5aa2ff },
  { where: '屋後', x: 0.0, z: -8.4, y: 0, color: 0xd9925a },
  { where: '凸窗外', x: 8.5, z: -6.2, y: 0, color: 0xffcf5a },
  { where: '斜牆的拱窗前', x: 5.74, z: -0.55, y: 0, color: 0x4fd8d0 },
];
const PLATFORM = { x0: -2.45, x1: 2.95, z0: -0.3, z1: 1.3, y: 0.5 };   // 門前平台
const STEPS = { x0: -1.95, x1: 2.35, z1: 2.06 };                       // 三級踏步（從平台邊到 z1）
const PICK = 1.7, NEAR_DESK = 2.6, FLY = 0.7;

// 小路兩邊的線：garden.py 裡是定稿圖上的像素位置，這裡換算回地面。
// 換算：正投影、俯角 21°、相機在正面往右 42°、每公尺 54 像素；
// 圖上的原點是用「小路起點的中點 = 踏步最下面一階的中點」對出來的（對完之後六盞提燈有四盞剛好落在路邊，差半公尺內）。
const PATH_L = [[715, 520], [700, 575], [760, 610], [850, 640], [930, 675], [975, 730], [985, 795], [965, 855], [940, 910], [920, 965], [900, 1030], [890, 1090]];
const PATH_R = [[900, 560], [960, 570], [1010, 590], [1060, 630], [1110, 680], [1140, 740], [1150, 810], [1140, 880], [1115, 940], [1085, 1000], [1060, 1060], [1050, 1100]];
const px2m = ([px, py]) => { const u = (px - 875.3) / 54, w = (507.2 - py) / 19.35; return [0.7431 * u - 0.6691 * w, -(0.6691 * u + 0.7431 * w)]; };

function groundAt(mx, mz) {
  if (mx >= PLATFORM.x0 && mx <= PLATFORM.x1 && mz >= PLATFORM.z0 && mz <= PLATFORM.z1) return PLATFORM.y;
  if (mx >= STEPS.x0 && mx <= STEPS.x1 && mz > PLATFORM.z1 && mz <= STEPS.z1) return PLATFORM.y * (STEPS.z1 - mz) / (STEPS.z1 - PLATFORM.z1);
  if (Math.hypot(mx - NOOK.x, mz - NOOK.z) <= NOOK.r * NOOK.k) return 0.26 * NOOK.k;   // 圓形鋪地
  return 0;
}

export function setup({ THREE, station, model, plot, pivot, world, ui, player }) {
  plot.updateWorldMatrix(true, true);
  model.updateWorldMatrix(true, true);
  // frame 裡面用的就是模型座標（跟著整棟一起轉）
  const frame = new THREE.Group();
  frame.position.copy(model.position);
  frame.scale.copy(model.scale);
  pivot.add(frame);

  // ── 戶外書桌那一組縮成 0.4 倍（以圓形鋪地的中心為準） ──
  const nook = new THREE.Group();
  nook.position.set(NOOK.x * (1 - NOOK.k), 0, NOOK.z * (1 - NOOK.k));
  nook.scale.setScalar(NOOK.k);
  const tops = [];
  model.traverse((o) => { if (o !== model && o.name.startsWith('戶外書桌_') && !(o.parent && o.parent.name.startsWith('戶外書桌_'))) tops.push(o); });
  for (const o of tops) {
    const m = new THREE.Matrix4();
    for (let n = o; n && n !== model; n = n.parent) { n.updateMatrix(); m.premultiply(n.matrix); }
    nook.add(o);
    m.decompose(o.position, o.quaternion, o.scale);
  }
  model.add(nook);
  model.updateWorldMatrix(true, true);

  // ── 把材質依名字收起來 ──
  const mats = new Map();
  model.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!mats.has(m.name)) mats.set(m.name, new Set());
      mats.get(m.name).add(m);
    }
  });
  const pick = (re) => [...mats].filter(([name]) => re.test(name)).flatMap(([, set]) => [...set]);
  const glowOf = (re) => {
    const list = pick(re);
    for (const m of list) { m.userData.phBase = m.emissiveIntensity; m.userData.phColor = m.color.clone(); }
    return (k, dim = 1) => { for (const m of list) { m.emissiveIntensity = m.userData.phBase * k; m.color.copy(m.userData.phColor).multiplyScalar(dim); } };
  };
  const windows = glowOf(/^窗_暖光與書架$/), shade = glowOf(/^戶外書桌_檯燈燈罩$/);
  // 淺色的石頭（窗框、轉角石、燈的石墩、門前平台）在夜裡會白成一片：顏色壓暗、表面調粗
  for (const m of pick(/^石牆_窗框與轉角石$/)) { m.color.multiplyScalar(0.62); m.roughness = 0.9; }
  for (const m of pick(/^平台_石階$/)) { m.color.multiplyScalar(0.55); m.roughness = 0.9; }

  // ── 八盞燈：燈芯和燈罩各是一個零件，在著色器裡照位置一盞一盞開 ──
  const uOn = { value: LANTERNS.map(() => 0) }, uPos = { value: LANTERNS.map(([x, y, z]) => new THREE.Vector3(x, y, z)) };
  const uToModel = { value: model.matrixWorld.clone().invert() };
  const N = LANTERNS.length;
  for (const [re, key, off, onK, dim] of [[/^燈_燈芯$/, 'wick', 0.02, 0.3, 0.3], [/^燈_燈罩玻璃$/, 'glass', 0.05, 0.5, 0.5]]) {
    for (const m of pick(re)) {
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uPhOn = uOn; sh.uniforms.uPhPos = uPos; sh.uniforms.uPhToModel = uToModel;
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nuniform mat4 uPhToModel;\nvarying vec3 vPhP;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPhP = (uPhToModel * modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', `#include <common>\nvarying vec3 vPhP;\nuniform float uPhOn[${N}];\nuniform vec3 uPhPos[${N}];`)
          .replace('#include <color_fragment>', `#include <color_fragment>\nfloat phOn = 0.0;\nfor (int i = 0; i < ${N}; i++) phOn = max(phOn, uPhOn[i] * step(distance(vPhP, uPhPos[i]), 1.0));\ndiffuseColor.rgb *= mix(${dim.toFixed(2)}, 1.0, phOn);`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance *= mix(${off.toFixed(2)}, ${onK.toFixed(2)}, phOn);`);
      };
      m.customProgramCacheKey = () => 'journal-library-' + key;
      m.needsUpdate = true;
    }
  }

  const spriteOf = (color, size, opacity = 0) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: world.glow, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.scale.setScalar(size);
    frame.add(s);
    return s;
  };

  // ── 補的地：石板小路（一片深色的底＋一塊一塊的石板）、書桌底下的圓形鋪地 ──
  let seed = 809;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const resample = (pts, n) => {
    const P = pts.map(px2m), d = [0];
    for (let i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = d[d.length - 1] * i / n;
      let k = 0;
      while (k < P.length - 2 && d[k + 1] < t) k++;
      const s = (t - d[k]) / Math.max(1e-6, d[k + 1] - d[k]);
      out.push([P[k][0] + (P[k + 1][0] - P[k][0]) * s, P[k][1] + (P[k + 1][1] - P[k][1]) * s]);
    }
    return out;
  };
  const ROWS = 58, A = resample(PATH_L, ROWS), B = resample(PATH_R, ROWS);
  {
    const pos = [], idx = [];
    for (let i = 0; i <= ROWS; i++) pos.push(A[i][0], 0.03, A[i][1], B[i][0], 0.03, B[i][1]);
    for (let i = 0; i < ROWS; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    frame.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x241a12, roughness: 0.95, side: THREE.DoubleSide })));
    const slabs = [];
    for (let i = 0; i < ROWS; i++) {
      const ax = (A[i][0] + A[i + 1][0]) / 2, az = (A[i][1] + A[i + 1][1]) / 2, bx = (B[i][0] + B[i + 1][0]) / 2, bz = (B[i][1] + B[i + 1][1]) / 2;
      const w = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.round(w / 0.66));
      const depth = Math.hypot(A[i + 1][0] - A[i][0], A[i + 1][1] - A[i][1]) * 0.5 + Math.hypot(B[i + 1][0] - B[i][0], B[i + 1][1] - B[i][1]) * 0.5;
      const ang = Math.atan2(bz - az, bx - ax);
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5 + (i % 2 ? 0.22 : -0.22) * (j > 0 && j < n - 1 ? 1 : 0)) / n + (rnd() - 0.5) * 0.04;
        slabs.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, w: w / n * (0.8 + rnd() * 0.14), d: depth * (0.78 + rnd() * 0.16), a: -ang + (rnd() - 0.5) * 0.22, c: 0.15 + rnd() * 0.12 });
      }
    }
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), slabs.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    slabs.forEach((s, i) => {
      m4.compose(new THREE.Vector3(s.x, 0.045, s.z), q.setFromAxisAngle(up, s.a), new THREE.Vector3(s.w, 0.05, s.d));
      inst.setMatrixAt(i, m4);
      inst.setColorAt(i, col.setRGB(0.8 * s.c, 0.53 * s.c, 0.3 * s.c));
    });
    frame.add(inst);
    // 圓形鋪地（縮過的半徑）和一圈邊石
    const r = NOOK.r * NOOK.k, h = 0.26 * NOOK.k;
    const pave = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48), new THREE.MeshStandardMaterial({ color: 0x4a3220, roughness: 0.9 }));
    pave.position.set(NOOK.x, h / 2, NOOK.z);
    const kerb = new THREE.Mesh(new THREE.CylinderGeometry(NOOK.kerb * NOOK.k, NOOK.kerb * NOOK.k, 0.12 * NOOK.k, 48), new THREE.MeshStandardMaterial({ color: 0x2c2218, roughness: 0.9 }));
    kerb.position.set(NOOK.x, 0.06 * NOOK.k, NOOK.z);
    frame.add(pave, kerb);
  }

  // ── 六本書 ──
  const bookGeo = new THREE.BoxGeometry(0.3, 0.08, 0.4);
  const books = BOOKS.map((b, i) => {
    const mesh = new THREE.Mesh(bookGeo, new THREE.MeshStandardMaterial({ color: new THREE.Color(b.color).multiplyScalar(0.45), emissive: b.color, emissiveIntensity: 0.5, roughness: 0.6 }));
    frame.add(mesh);
    return { ...b, i, mesh, halo: spriteOf(b.color, 2.2, 0.5), st: 0, t: 0, slot: 0, from: new THREE.Vector3(), phase: i * 1.7 };
  });
  // 每盞燈亮起來的光暈、檯燈的光、書桌旁的光圈、全亮之後的暖暈
  const halos = LANTERNS.map(([x, y, z], i) => { const s = spriteOf(0xffa040, i < 2 ? 1.5 : 2.4); s.position.set(x, y, z); return s; });
  const lampHalo = spriteOf(0xffb060, 2.4, 0.5);
  lampHalo.position.set(LAMP[0], LAMP[1], LAMP[2]);
  const lampLight = new THREE.PointLight(0xffb468, 1.5, 9, 1.6);
  lampLight.position.set(LAMP[0], LAMP[1] + 0.2, LAMP[2]);
  frame.add(lampLight);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const ring = new THREE.Mesh(new THREE.RingGeometry(NOOK.r * NOOK.k + 0.02, NOOK.kerb * NOOK.k, 48), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(NOOK.x, 0.07, NOOK.z);
  frame.add(ring);
  const aura = spriteOf(0xffb070, 1);
  aura.position.set(0.5, 4.5, -3);
  aura.scale.set(30, 22, 1);
  const tip = spriteOf(0xffe0a0, 2.2);
  tip.position.set(0, 10.1, -1.83);

  const on = LANTERNS.map(() => false), glowK = new Float32Array(N);
  let carried = 0, returned = 0, launched = 0, done = false, power = 0, celebrate = 0, told = false;
  const p = new THREE.Vector3(), target = new THREE.Vector3();
  const land = () => {
    returned++;
    on[1 + returned] = true;                       // 小路上的提燈，從門口往外
    if (returned === BOOKS.length) {
      done = true; celebrate = 1; on[0] = on[1] = true;
      ui.toast('六本書都放回書桌了，圖書館的燈全亮', 4200);
    } else ui.toast(`書放回桌上 ${returned} / 6，小路上多亮一盞提燈`);
  };

  return {
    get returned() { return returned; },
    get carried() { return carried; },
    get lit() { return on.filter(Boolean).length; },
    get done() { return done; },
    get powered() { return power > 0.9; },
    get busy() { return books.some((b) => b.st === 2); },
    get settled() { return on.every((b, i) => Math.abs(glowK[i] - (b ? 1 : 0)) < 0.05) && (!done || power > 0.9); },
    get state() { return books.map((b) => b.st); },
    total: BOOKS.length, nookParts: tops.length,
    books: BOOKS, desk: DESK, lanterns: LANTERNS, origin: ORIGIN, nook: NOOK,
    local: toLocal,

    heightAt(lx, lz) { const [mx, mz] = toModel(lx, lz); return groundAt(mx, mz); },

    onInteract() {
      if (done) return '六本書都在書桌上，圖書館的燈全亮著。';
      const left = books.filter((b) => b.st === 0).map((b) => b.where);
      if (carried > 0) return `身上帶著 ${carried} 本書，放回了 ${returned} / 6。帶到左前方亮著檯燈的戶外書桌。`;
      return `放回了 ${returned} / 6。還沒撿的書在：${left.join('、')}。`;
    },

    update(dt, t) {
      p.copy(station.toLocal(player.pos));
      const [mx, mz] = toModel(p.x, p.z), py = player.y;
      if (!player.locked && !done) {
        for (const b of books) {
          if (b.st !== 0 || Math.hypot(mx - b.x, mz - b.z) > PICK) continue;
          b.st = 1; carried++;
          if (!told) { told = true; ui.toast('撿到一本書，它會跟著光子。六本散在圖書館四周；帶回左前方亮著檯燈的戶外書桌', 5200); }
          else ui.toast(`撿到一本書（身上 ${carried} 本，已放回 ${returned} / 6）`);
        }
        if (carried > 0 && Math.hypot(mx - DESK[0], mz - DESK[2]) < NEAR_DESK) {
          let k = 0;
          for (const b of books) {
            if (b.st !== 1) continue;
            b.st = 2; b.t = -0.3 * k++; b.slot = launched++; b.from.copy(b.mesh.position);
          }
          carried = 0;
        }
      }
      let n = 0;
      for (const b of books) {
        const m = b.mesh;
        if (b.st === 0) {                            // 等人來撿：浮在半空慢慢轉
          m.position.set(b.x, b.y + 1.0 + Math.sin(t * 1.6 + b.phase) * 0.12, b.z);
          m.rotation.set(0.5, t * 0.9 + b.phase, 0.2);
          m.scale.setScalar(1.5);
          b.halo.material.opacity = 0.5 + Math.sin(t * 2.2 + b.phase) * 0.15;
        } else if (b.st === 1) {                     // 帶著走：繞著光子轉
          const a = t * 1.7 + (n++) * (Math.PI * 2 / Math.max(3, carried));
          m.position.set(mx + Math.cos(a) * 1.3, py + 1.2 + Math.sin(t * 2.4 + b.phase) * 0.12, mz + Math.sin(a) * 1.3);
          m.rotation.set(0.35, -a, 0.15);
          m.scale.setScalar(1.25);
          b.halo.material.opacity = 0.34;
        } else if (b.st === 2) {                     // 飛回書桌
          b.t += dt / FLY;
          const u = Math.min(1, Math.max(0, b.t)), e = u * u * (3 - 2 * u);
          target.set(STACK[0], STACK[1] + 0.045 + b.slot * 0.085, STACK[2]);
          m.position.lerpVectors(b.from, target, e);
          m.position.y += Math.sin(u * Math.PI) * 0.8;
          m.rotation.set(0.35 * (1 - e), b.slot * 0.5 + (1 - e) * 3, 0.15 * (1 - e));
          b.halo.material.opacity = 0.34;
          if (u >= 1) { b.st = 3; land(); }
        } else {                                     // 疊在桌上
          m.position.set(STACK[0], STACK[1] + 0.045 + b.slot * 0.085, STACK[2]);
          m.rotation.set(0, b.slot * 0.5, 0);
          m.scale.setScalar(1);
          b.halo.material.opacity = 0.1;
        }
        b.halo.position.copy(m.position);
      }

      const breathe = 0.95 + Math.sin(t * 1.2) * 0.05, part = returned / BOOKS.length;
      power += ((done ? 1 : 0) - power) * Math.min(1, dt * 1.1);
      for (let i = 0; i < N; i++) {
        glowK[i] += ((on[i] ? 1 : 0) - glowK[i]) * Math.min(1, dt * 3);
        uOn.value[i] = glowK[i] * (done ? breathe : 1);
        halos[i].material.opacity = 0.3 * glowK[i] * breathe;
      }
      const w = 0.4 * part + 0.6 * power;
      windows(0.05 + 0.5 * w, 0.16 + 0.4 * w);
      shade(0.8 + Math.sin(t * 1.3) * 0.06);
      lampHalo.material.opacity = (done ? 0.4 : 0.48 + Math.sin(t * 2.4) * 0.12);
      ring.visible = !done;
      ringMat.opacity = carried > 0 ? 0.6 + Math.sin(t * 4.2) * 0.3 : 0.16;
      aura.material.opacity = (0.012 * returned + 0.06 * power + 0.07 * celebrate) * breathe;
      tip.material.opacity = 0.55 * power * breathe;
      if (celebrate > 0) celebrate = Math.max(0, celebrate - dt * 0.25);
    },

    dispose() {
      pivot.remove(frame);
    },
  };
}
