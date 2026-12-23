// 第 7 站 · 太陽能瓦寶塔會館
// 玩法：到右邊廣場的充電柱充電（光子旁邊多三顆藍色小光，一次最多帶三格），帶著電走到紅燈籠下面，
//       一顆電光飛上去，那盞燈籠就亮。七盞一次帶不完，要回充電柱補電（站在充電柱旁邊點的不扣電）。七盞都亮，會館開燈：
//       格扇窗紙、二樓的暖光帶、天花燈、背牆的發光樹一起亮，屋頂的太陽能板也亮一點。
// 模型來自 3D 建築班〈08_太陽能瓦寶塔會館〉，沒有改零件。
// 元宇宙班補的：電光、飛上去的那一顆光、燈籠亮起來的光暈、充電柱腳下的光圈、腳印；
//               還沒開燈時把室內壓暗、把窗紙和發光樹調到很暗（原模型是一直亮著的）；
//               石台基、柱礎、儲能櫃的白色在夜裡會白成一片，顏色壓到五六成。
// 座標：玩法用「建地座標」（+Z 朝起點廣場）。模型的 (0, 0, -4.5) 對到建地中心，沒有轉。

const ORIGIN = { x: 0, y: 0, z: -4.5 };            // 要跟 stations.json 的 origin 一致
const toModel = (lx, lz) => [lx + ORIGIN.x, lz + ORIGIN.z];
// 七盞紅燈籠的中心（模型座標，量紅紗的頂點分群）：正面下簷三盞、上簷兩盞、背面兩個角各一盞
const LANTERNS = [[7.16, 2.85, 1.3], [-1.95, 2.98, 1.25], [-6.16, 3.12, 1.25], [5.47, 5.25, -0.27], [-5.05, 5.39, -0.27], [7.15, 3.04, -10.15], [-7.15, 3.04, -10.15]];
const POST = [7.47, 2.32];                           // 充電柱（模型 x、z）
const BASE_Y = 0.7;                                  // 石台基頂面
const STEPS = { x0: -2.15, x1: 4.3, z0: 0.75, z1: 1.93 };   // 正面四級石階（模型座標）
const CAP = 3;                                       // 一次最多帶幾格電
const NEAR_POST = 2.3, NEAR_LANTERN = 2.4;           // 多近算走到（只看水平距離）
const FLY = 0.55;                                    // 電光飛到燈籠要幾秒

function groundAt(mx, mz) {
  if (Math.abs(mx) <= 7.1 && mz >= -10.05 && mz <= STEPS.z0) return BASE_Y;
  if (mx >= -7.1 && mx <= -2.1 && mz > STEPS.z0 && mz <= 2.65) return BASE_Y;   // 左邊放儲能櫃的那一塊
  if (mx >= STEPS.x0 && mx <= STEPS.x1 && mz > STEPS.z0 && mz <= STEPS.z1) return BASE_Y - 0.6 * (mz - STEPS.z0) / (STEPS.z1 - STEPS.z0);
  return 0;
}

export function setup({ THREE, station, model, plot, world, ui, player }) {
  plot.updateWorldMatrix(true, true);
  model.updateWorldMatrix(true, true);
  const group = new THREE.Group();
  plot.add(group);
  const at = (mx, y, mz) => new THREE.Vector3(mx - ORIGIN.x, y, mz - ORIGIN.z);   // 模型的 x、z ＋離地高度 → 建地座標

  // ── 把材質依名字收起來（同名的可能有好幾份） ──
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
    for (const m of list) m.userData.phBase = m.emissiveIntensity;
    return (k) => { for (const m of list) m.emissiveIntensity = m.userData.phBase * k; };
  };
  const paper = glowOf(/^格扇_窗紙透光$/), tree = glowOf(/^室內_發光樹_/), ceiling = glowOf(/^室內_天花燈$/);
  const upstairs = glowOf(/^室內_二樓暖光帶$/), gable = glowOf(/^上屋頂_山花板$/), panels = glowOf(/^太陽能_板_/), blue = glowOf(/^儲能_藍色燈條$/);
  // 室內不發光的材質：還沒開燈時壓暗（世界的環境光很亮，不壓暗看起來像一直開著燈）
  const rooms = pick(/^室內_(石地板|背牆木板|白牆|天花木板|桌椅木|二樓書架|掛軸|掛軸墨跡)$/);
  for (const m of rooms) m.userData.phColor = m.color.clone();
  // 白色的石頭和機殼在夜裡太亮：顏色壓暗、表面調粗
  for (const m of pick(/^台基_/)) { m.color.multiplyScalar(0.55); m.roughness = 0.8; }
  for (const m of pick(/^(柱_石柱礎|儲能_白色機殼|充電_底座)$/)) m.color.multiplyScalar(0.6);

  // ── 紅燈籠：七盞是同一個零件、同一個材質，在著色器裡照位置一盞一盞開 ──
  const uOn = { value: [0, 0, 0, 0, 0, 0, 0] }, uPos = { value: LANTERNS.map(([x, y, z]) => new THREE.Vector3(x, y, z)) };
  const uToModel = { value: model.matrixWorld.clone().invert() };
  for (const m of pick(/^燈籠_紅紗$/)) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uPhOn = uOn; sh.uniforms.uPhPos = uPos; sh.uniforms.uPhToModel = uToModel;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform mat4 uPhToModel;\nvarying vec3 vPhP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPhP = (uPhToModel * modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPhP;\nuniform float uPhOn[7];\nuniform vec3 uPhPos[7];')
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat phOn = 0.0;\nfor (int i = 0; i < 7; i++) phOn = max(phOn, uPhOn[i] * step(distance(vPhP, uPhPos[i]), 1.0));\ndiffuseColor.rgb *= mix(0.4, 1.0, phOn);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= mix(0.03, 0.55, phOn);');
    };
    m.customProgramCacheKey = () => 'pagoda-hall-lantern';
    m.needsUpdate = true;
  }

  const spriteOf = (color, size, opacity = 0) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: world.glow, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.scale.setScalar(size);
    group.add(s);
    return s;
  };
  // 每盞燈籠亮起來的光暈
  const halos = LANTERNS.map(([x, y, z]) => { const s = spriteOf(0xff4d22, 2.6); s.position.copy(at(x, y, z)); return s; });
  // 光子帶著的電光（最多三顆）、飛向燈籠的電光
  const orbs = Array.from({ length: CAP }, () => spriteOf(0x3f9dff, 0.85));
  const sparks = Array.from({ length: CAP }, () => ({ s: spriteOf(0x6fbaff, 1), i: -1, t: 0, from: new THREE.Vector3() }));
  // 會館開燈後室內的一盞暖光、整棟外面一圈暖暈
  const hall = new THREE.PointLight(0xffc98a, 0, 16, 1.6);
  hall.position.copy(at(0.6, 3.4, -4.6));
  group.add(hall);
  const aura = spriteOf(0xffb070, 1);
  aura.position.copy(at(0, 4.2, -4.5));
  aura.scale.set(34, 20, 1);

  // 充電柱腳下的光圈、從金色光圈走到充電柱的腳印
  const markMat = new THREE.MeshBasicMaterial({ color: 0x4aa8ff, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.3, 36), markMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.copy(at(POST[0], 0.06, POST[1]));
  group.add(ring);
  const postGlow = spriteOf(0x4aa8ff, 2.6);
  postGlow.position.copy(at(POST[0], 1.2, POST[1]));
  const dotGeo = new THREE.CircleGeometry(0.28, 16);
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xffe2b4, transparent: true, opacity: 0.9, depthWrite: false });
  for (const [lx, lz] of [[1.1, 15.9], [2.2, 14.4], [3.3, 12.9], [4.4, 11.4], [5.4, 9.9], [6.3, 8.6]]) {
    const d = new THREE.Mesh(dotGeo, dotMat);
    d.rotation.x = -Math.PI / 2;
    d.position.set(lx, 0.07, lz);
    group.add(d);
  }

  const on = LANTERNS.map(() => false), flying = LANTERNS.map(() => false), glowK = new Float32Array(LANTERNS.length);
  let lit = 0, charges = 0, done = false, power = 0, celebrate = 0, everCharged = false, emptyTold = false;
  const p = new THREE.Vector3();
  const arrive = (i) => {
    on[i] = true; flying[i] = false; lit++;
    if (lit === LANTERNS.length) { done = true; celebrate = 1; ui.toast('七盞紅燈籠都亮了，會館開燈', 4200); }
    else if (charges === 0 && !sparks.some((k) => k.i >= 0)) { emptyTold = true; ui.toast(`紅燈籠亮了 ${lit} / 7。電用完了，回充電柱再充`); }
    else ui.toast(`紅燈籠亮了 ${lit} / 7`);
  };

  return {
    get lit() { return lit; },
    get done() { return done; },
    get charges() { return charges; },
    get powered() { return power > 0.9; },
    get busy() { return sparks.some((k) => k.i >= 0); },
    get settled() { return on.every((b, i) => Math.abs(glowK[i] - (b ? 1 : 0)) < 0.05) && (!done || power > 0.9); },
    total: LANTERNS.length, cap: CAP,
    lanterns: LANTERNS, post: POST, origin: ORIGIN,

    heightAt(lx, lz) { const [mx, mz] = toModel(lx, lz); return groundAt(mx, mz); },

    onInteract() {
      if (done) return '七盞紅燈籠都亮了，會館開著燈。';
      const next = charges > 0 ? `身上有 ${charges} 格電，走到還沒亮的紅燈籠下面` : '到右邊廣場的充電柱（腳下有藍色光圈）充電，再走到紅燈籠下面';
      return `紅燈籠亮了 ${lit} / 7。${next}。`;
    },

    update(dt, t) {
      p.copy(station.toLocal(player.pos));
      const [mx, mz] = toModel(p.x, p.z);
      if (!player.locked && !done) {
        // 充電：走到充電柱旁邊就充滿
        const fill = Math.min(CAP, LANTERNS.length - lit - sparks.filter((k) => k.i >= 0).length);   // 剩幾盞就最多充幾格
        if (charges < fill && Math.hypot(mx - POST[0], mz - POST[1]) < NEAR_POST) {
          const first = !everCharged, was = charges;
          charges = fill; everCharged = true; emptyTold = false;
          if (first) ui.toast('充了三格電（光子旁邊三顆藍色小光）。走到紅燈籠下面，電會自己飛上去點燈', 4600);
          else if (was === 0) ui.toast(`充了 ${fill} 格電`, 2400);
        }
        // 點燈：帶著電走到沒亮的燈籠下面
        for (let i = 0; i < LANTERNS.length && charges > 0; i++) {
          if (on[i] || flying[i] || Math.hypot(mx - LANTERNS[i][0], mz - LANTERNS[i][2]) > NEAR_LANTERN) continue;
          const k = sparks.find((s) => s.i < 0);
          if (!k) break;
          charges--; flying[i] = true;
          k.i = i; k.t = 0; k.from.set(p.x, player.y + 1.3, p.z);
        }
        // 沒電還走到沒亮的燈籠下面：提醒一次
        if (charges === 0 && !emptyTold && !sparks.some((k) => k.i >= 0) && LANTERNS.some(([x, , z], i) => !on[i] && Math.hypot(mx - x, mz - z) < NEAR_LANTERN)) {
          emptyTold = true;
          ui.toast(everCharged ? '電用完了，回充電柱再充' : '要先充電：充電柱在右邊廣場上，腳下有藍色光圈');
        }
      }
      // 飛向燈籠的電光
      for (const k of sparks) {
        if (k.i < 0) { k.s.material.opacity = 0; continue; }
        k.t += dt / FLY;
        const u = Math.min(1, k.t), e = u * u * (3 - 2 * u), [x, y, z] = LANTERNS[k.i];
        k.s.position.lerpVectors(k.from, at(x, y, z), e);
        k.s.position.y += Math.sin(u * Math.PI) * 0.9;
        k.s.material.opacity = 0.95;
        if (u >= 1) { const i = k.i; k.i = -1; arrive(i); }
      }
      // 光子帶著的電光：繞著光子轉
      for (let i = 0; i < CAP; i++) {
        const a = t * 2.4 + i * (Math.PI * 2 / CAP);
        orbs[i].position.set(p.x + Math.cos(a) * 1.1, player.y + 1.25 + Math.sin(t * 3 + i) * 0.14, p.z + Math.sin(a) * 1.1);
        orbs[i].material.opacity += ((i < charges ? 0.95 : 0) - orbs[i].material.opacity) * Math.min(1, dt * 8);
      }

      const breathe = 0.95 + Math.sin(t * 1.2) * 0.05, warm = lit / LANTERNS.length;
      power += ((done ? 1 : 0) - power) * Math.min(1, dt * 1.1);
      for (let i = 0; i < LANTERNS.length; i++) {
        glowK[i] += ((on[i] ? 1 : 0) - glowK[i]) * Math.min(1, dt * 3);
        uOn.value[i] = glowK[i] * (done ? breathe : 1);
        halos[i].material.opacity = 0.28 * glowK[i] * breathe;
      }
      paper(0.1 + 0.22 * warm + 0.68 * power);
      tree(0.05 + 0.15 * warm + 0.8 * power);
      ceiling(0.02 + 0.3 * power);
      upstairs(0.04 + 0.1 * warm + 0.36 * power);
      gable(0.2 + 0.8 * power);
      panels(0.6 + (0.9 + Math.sin(t * 0.9) * 0.25) * power);
      blue((done ? 0.3 : charges === 0 ? 0.42 + Math.sin(t * 4.2) * 0.2 : 0.4) );
      const k = 0.32 + 0.68 * power;
      for (const m of rooms) m.color.copy(m.userData.phColor).multiplyScalar(k);
      hall.intensity = 2.2 * power;
      aura.material.opacity = (0.015 * lit + 0.07 * power + 0.07 * celebrate) * breathe;
      if (celebrate > 0) celebrate = Math.max(0, celebrate - dt * 0.25);
      ring.visible = !done;
      markMat.opacity = charges === 0 ? 0.72 + Math.sin(t * 4.2) * 0.26 : 0.35;
      postGlow.material.opacity = done ? 0 : charges === 0 ? 0.5 + Math.sin(t * 4.2) * 0.25 : 0.22;
      dotMat.opacity = everCharged ? 0.25 : 0.75 + Math.sin(t * 2.2) * 0.2;
    },

    dispose() {
      for (const m of rooms) m.color.copy(m.userData.phColor);
      plot.remove(group);
    },
  };
}
