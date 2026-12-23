// 第 6 站 · 靜心塔
// 玩法：走石階進佛堂，走到佛前，一樓亮。亮了的那一層，螺旋梯口會出現光圈：走進光圈，光子自己沿著螺旋梯飄上一層。
//       每上一層，走到發光的那棵樹下，那一層就亮。五層都亮，整座塔亮起來：天井有光點往上升，屋頂透出一道光。
//       踩進天井會飄回二樓；走出樓板邊緣會落回地面。
// 模型來自 3D 建築班〈07_靜心塔〉，沒有改零件。
// 元宇宙班補的：整座抬高 1.05 m（原模型的水面在 −1.05 m，抬高後石階最下面一階剛好接地面）、
//               「一層一層亮」的光（材質著色器裡照高度分層）、樓梯口和樹下的光圈、天井的光點、屋頂的光。
// 座標：玩法用「建地座標」（+Z 朝起點廣場）。模型沒有轉、塔心就在建地中心，所以建地的 x、z 就是模型的 x、z。

const DEG = Math.PI / 180;
const ORIGIN = { x: 0, y: -1.05, z: 0 };            // 要跟 stations.json 的 origin 一致
const RAISE = -ORIGIN.y;
const FLOOR_Y = [0.37, 4.45, 8.01, 12.04, 15.89];   // 一到五樓的樓板面（模型座標，量木環朝上的面）
const F = FLOOR_Y.map((y) => y + RAISE);            // 離地多高
const R_OUT = [9.1, 8.5, 8.4, 8.1, 7.5];            // 每一層走得到多外面（一樓是石基座邊緣，樓上是木環外緣）
const HOLE = [0, 0, 3.25, 2.85, 3.0];               // 天井半徑（一樓的天花、也就是二樓的地板沒有開洞）
const BAND = [4.25, 7.81, 11.84, 15.69];            // 分層的高度（模型座標）：每一圈木環頂面往下 0.2 m
// 四座螺旋梯：梯心、第一階的方位角（從 +Z 往 +X 量）、一共轉幾度、光子走的半徑。量每一階踏面中心得來的。
const STAIRS = [
  { c: [5.88, 1.55], a0: -85, turn: -371, r: 0.85 },
  { c: [2.57, -4.93], a0: -9, turn: -358, r: 0.7 },
  { c: [-1.61, -5.32], a0: 37, turn: -361, r: 0.7 },
  { c: [2.57, -4.93], a0: -8, turn: -360, r: 0.7 },
];
const LEAD = 20;                                     // 光圈放在第一階前面一點（角度）
const RIDE_T = 4.6;                                  // 飄上一層要幾秒
const stairAt = (i, deg) => { const s = STAIRS[i]; return [s.c[0] + Math.sin(deg * DEG) * s.r, s.c[1] + Math.cos(deg * DEG) * s.r]; };
const FOOT = STAIRS.map((s, i) => stairAt(i, s.a0 + LEAD));
// 每一層要走到的地方 [x, z, 多近算到]：一樓是佛前，二到五樓各挑一棵靠廣場那一側的樹（量樹幹腳的位置）
const TARGETS = [[0.2, 3.2, 2.2], [-2.06, 4.41, 2], [3.42, 3.66, 2], [-3.98, 2.89, 2], [2.55, 3.79, 2]];
// 正面的石階：上段是平的，下段一階一階下到地面（量石階每 0.5 m 的最高點）
const STEPS = { x0: -2.63, x1: 2.77, zTop: 10.5, zFoot: 13, z1: 14.16, yTop: 0.15 + RAISE, yFoot: -0.97 + RAISE };
const NUM = ['一', '二', '三', '四', '五'];

function groundAt(lx, lz) {
  if (Math.hypot(lx, lz) <= R_OUT[0]) return F[0];
  if (lx >= STEPS.x0 && lx <= STEPS.x1 && lz > 0 && lz <= STEPS.z1) {
    if (lz <= STEPS.zTop) return STEPS.yTop;
    return STEPS.yTop + (STEPS.yFoot - STEPS.yTop) * Math.min(1, (lz - STEPS.zTop) / (STEPS.zFoot - STEPS.zTop));
  }
  return 0;
}

// 材質分幾類：[還沒亮時顏色剩幾成, 亮了以後自己發多少暖光, 原本的發光留幾成, 亮了以後多不透明多少]
const KIND = {
  lamp: [1, 0, 0.4, 0],
  glass: [1, 0.9, 1, 0.05],
  leaf: [0.22, 0.2, 1, 0],
  shell: [0.38, 0.06, 1, 0],   // 塔的外皮：石基座、木環外緣、屋頂
  room: [0.16, 0.2, 1, 0],
};
const kindOf = (name) => /^燈_/.test(name) ? 'lamp' : /玻璃/.test(name) ? 'glass' : /^樹_葉/.test(name) ? 'leaf'
  : /^(基座_|屋頂_草|屋頂_集成材|木環_集成材)/.test(name) ? 'shell' : 'room';

export function setup({ THREE, station, model, plot, world, ui, player }) {
  plot.updateWorldMatrix(true, true);
  model.updateWorldMatrix(true, true);
  const group = new THREE.Group();
  plot.add(group);

  // ── 一層一層亮：每個材質的著色器裡照「模型座標的高度」分五層，哪一層亮了就把那一層調亮、加一點暖光 ──
  const uLit = { value: [0, 0, 0, 0, 0] }, uToModel = { value: model.matrixWorld.clone().invert() };
  const fx = (v) => v.toFixed(3);
  const seen = new Set();
  model.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (seen.has(m)) continue;
      seen.add(m);
      const kind = kindOf(m.name), [dim, gain, keep, solid] = KIND[kind];
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uMtLit = uLit; sh.uniforms.uMtToModel = uToModel;
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nuniform mat4 uMtToModel;\nvarying float vMtY;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 mtP = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nmtP = instanceMatrix * mtP;\n#endif\nvMtY = (uMtToModel * modelMatrix * mtP).y;');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', `#include <common>\nvarying float vMtY;\nuniform float uMtLit[5];\nfloat mtLit() { float k = step(${fx(BAND[0])}, vMtY) + step(${fx(BAND[1])}, vMtY) + step(${fx(BAND[2])}, vMtY) + step(${fx(BAND[3])}, vMtY); return k < 0.5 ? uMtLit[0] : k < 1.5 ? uMtLit[1] : k < 2.5 ? uMtLit[2] : k < 3.5 ? uMtLit[3] : uMtLit[4]; }`)
          .replace('#include <color_fragment>', `#include <color_fragment>\nfloat mtL = mtLit();\ndiffuseColor.rgb *= mix(${fx(dim)}, 1.0, mtL);\ndiffuseColor.a = min(1.0, diffuseColor.a + ${fx(solid)} * mtL);`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance = totalEmissiveRadiance * mix(0.04, ${fx(keep)}, mtL) + diffuseColor.rgb * vec3(1.0, 0.74, 0.46) * (${fx(gain)} * mtL);`);
      };
      m.customProgramCacheKey = () => `meditation-tower-${kind}`;
      m.needsUpdate = true;
    }
  });

  // 佛前一盞暖光，讓佛像有明暗（其餘樓層不放真的燈，算起來太慢）
  const hall = new THREE.PointLight(0xffc98a, 0, 15, 1.6);
  hall.position.set(0.4, F[0] + 2.9, 3.6);
  group.add(hall);

  // ── 光圈：每層要走到的地方（還沒亮才看得到）、樓梯口（那一層亮了才出現） ──
  const spriteOf = (color, opacity = 0) => new THREE.Sprite(new THREE.SpriteMaterial({ map: world.glow, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  const targetMarks = TARGETS.map(([x, z], k) => {
    const s = spriteOf(k === 0 ? 0xffd9a0 : 0xd8ffb0);
    s.position.set(x, F[k] + (k === 0 ? 0.9 : 1.5), z);
    s.scale.setScalar(k === 0 ? 3.2 : 3.6);
    group.add(s);
    return s;
  });
  const ringGeo = new THREE.RingGeometry(0.42, 0.62, 28), dotGeo = new THREE.CircleGeometry(0.3, 16);
  const markMat = new THREE.MeshBasicMaterial({ color: 0xffe2b4, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide });
  const stairMarks = FOOT.map(([x, z], k) => {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(ringGeo, markMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.07;
    const s = spriteOf(0xffe2b4, 0.55);
    s.position.y = 0.9;
    s.scale.setScalar(1.6);
    g.add(ring, s);
    g.position.set(x, F[k], z);
    g.visible = false;
    group.add(g);
    return g;
  });
  // 從金色光圈到門口的腳印（石階上不放，圓點會陷進踏階裡）
  for (const [lx, lz] of [[0.1, 17.6], [0.1, 16.2], [0.1, 14.9], [0.2, 9.7], [0.4, 8.75]]) {
    const d = new THREE.Mesh(dotGeo, markMat);
    d.rotation.x = -Math.PI / 2;
    d.position.set(lx, groundAt(lx, lz) + 0.07, lz);
    group.add(d);
  }

  // ── 全亮以後：天井裡往上升的光點、屋頂天窗透出來的光、塔外面一圈暖暈 ──
  const MOTES = 70, MOTE_LO = F[1] + 0.4, MOTE_HI = F[4] + 14;
  const motePos = new Float32Array(MOTES * 3), moteSeed = new Float32Array(MOTES);
  for (let i = 0; i < MOTES; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 2.3;
    motePos[i * 3] = Math.cos(a) * r; motePos[i * 3 + 2] = Math.sin(a) * r;
    motePos[i * 3 + 1] = MOTE_LO + Math.random() * (MOTE_HI - MOTE_LO);
    moteSeed[i] = Math.random();
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({ map: world.glow, color: 0xffd9a0, size: 0.55, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.frustumCulled = false;
  motes.visible = false;
  group.add(motes);
  const beam = spriteOf(0xffd9a0);
  beam.position.set(0, F[4] + 4.2 + 15, 0);
  beam.scale.set(8, 44, 1);
  group.add(beam);
  const halo = spriteOf(0xffc98a);
  halo.position.set(0, F[2] + 1, 0);
  halo.scale.set(40, 44, 1);
  group.add(halo);

  const on = [false, false, false, false, false], glowK = new Float32Array(5);
  let lit = 0, done = false, power = 0, celebrate = 0, level = 0, ride = null, last = null, fell = false;
  const p = new THREE.Vector3(), v = new THREE.Vector3();
  const light = (k) => {
    on[k] = true; lit++;
    if (lit === 5) { done = true; celebrate = 1; ui.toast('五層都亮了，整座靜心塔亮起來', 4200); }
    else if (k === 0) ui.toast('一樓的佛堂亮了。右手邊螺旋梯口有光圈，走進去就會飄上樓', 4200);
    else if (k === 4) ui.toast('五樓亮了。還有沒亮的樓層：踩進天井可以飄回二樓');
    else ui.toast(`${NUM[k]}樓亮了。後面螺旋梯口的光圈，走進去再上一層`);
  };

  return {
    get lit() { return lit; },
    get done() { return done; },
    get level() { return level; },
    get riding() { return !!ride; },
    get settled() { return on.every((b, k) => Math.abs(glowK[k] - (b ? 1 : 0)) < 0.05) && (!done || power > 0.9); },
    total: 5,
    floors: F, foot: FOOT, targets: TARGETS, holes: HOLE, outer: R_OUT, steps: STEPS, origin: ORIGIN,

    // 腳下多高。樓上幾層在一樓的正上方，所以要記住「人現在在第幾層」：只有搭螺旋梯才上得去，
    // 從樓下走過不會被彈上樓。踩進天井落到二樓（二樓的地板沒有開洞），走出木環邊緣落回地面。
    heightAt(lx, lz) {
      if (ride) return ride.y;
      if (last && Math.hypot(lx - last[0], lz - last[1]) > 4) level = 0;   // 被搬走了（搭車、站單）
      last = [lx, lz];
      const r = Math.hypot(lx, lz);
      if (level >= 1) {
        if (r > R_OUT[level]) level = 0;
        else if (r < HOLE[level]) { level = 1; fell = true; return F[1]; }
        else return F[level];
      }
      return groundAt(lx, lz);
    },

    onInteract() {
      if (done) return '整座靜心塔亮了。踩進天井可以飄回二樓，走出樓板邊緣會落回地面。';
      const next = !on[0] ? '走石階進佛堂，走到佛前' : '走進螺旋梯口的光圈飄上樓，再走到發光的那棵樹下';
      return `亮了 ${lit} / 5 層。${next}。`;
    },

    update(dt, t) {
      p.copy(station.toLocal(player.pos));
      if (player.locked || Math.hypot(p.x, p.z) > 13) { if (ride || level) { ride = null; level = 0; } }
      else {
        if (fell) { fell = false; ui.toast('從天井飄回二樓了。螺旋梯在塔的後面'); }
        if (!ride) {
          const k = level;
          if (!on[k] && Math.hypot(p.x - TARGETS[k][0], p.z - TARGETS[k][1]) < TARGETS[k][2]) light(k);
          if (k < 4 && on[k] && Math.hypot(p.x - FOOT[k][0], p.z - FOOT[k][1]) < 0.9) ride = { i: k, u: 0, y: F[k] };
        }
        if (ride) {
          const s = STAIRS[ride.i];
          ride.u = Math.min(1, ride.u + dt / RIDE_T);
          const e = ride.u * ride.u * (3 - 2 * ride.u);
          const [lx, lz] = stairAt(ride.i, s.a0 + LEAD * (1 - e) + s.turn * e);
          ride.y = F[ride.i] + (F[ride.i + 1] - F[ride.i]) * e;
          v.set(lx, 0, lz);
          plot.localToWorld(v);
          player.pos.x = v.x; player.pos.z = v.z;
          last = [lx, lz];
          if (ride.u >= 1) {
            level = ride.i + 1; ride = null;
            if (!on[level]) ui.toast(`${NUM[level]}樓。走到發光的那棵樹下，這一層就會亮`);
          }
        }
      }

      const breathe = 0.95 + Math.sin(t * 1.1) * 0.05;
      power += ((done ? 1 : 0) - power) * Math.min(1, dt * 1.1);
      for (let k = 0; k < 5; k++) {
        glowK[k] += ((on[k] ? 1 : 0) - glowK[k]) * Math.min(1, dt * 1.8);
        uLit.value[k] = glowK[k] * (done ? breathe : 1);
        targetMarks[k].visible = !on[k];
        targetMarks[k].material.opacity = 0.42 + Math.sin(t * 2.2 + k) * 0.14;
        if (k < 4) stairMarks[k].visible = on[k];
      }
      hall.intensity = glowK[0] * 1.6;
      markMat.opacity = 0.75 + Math.sin(t * 2.6) * 0.2;
      const inside = Math.hypot(p.x, p.z) < 10;   // 人在塔裡時把外面那圈暖暈收掉，不然整個畫面會蒙一層光
      halo.material.opacity = inside ? 0 : (0.03 * lit + 0.07 * power + 0.08 * celebrate) * breathe;
      beam.material.opacity = 0.5 * power * breathe;
      if (celebrate > 0) celebrate = Math.max(0, celebrate - dt * 0.25);
      motes.visible = power > 0.02;
      if (motes.visible) {
        moteMat.opacity = 0.85 * power;
        for (let i = 0; i < MOTES; i++) {
          let y = motePos[i * 3 + 1] + dt * (0.7 + moteSeed[i] * 0.9);
          if (y > MOTE_HI) y = MOTE_LO;
          motePos[i * 3 + 1] = y;
        }
        moteGeo.attributes.position.needsUpdate = true;
      }
    },

    dispose() { plot.remove(group); },
  };
}
