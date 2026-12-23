// 第 5 站 · 零碳車站
// 玩法：走上月台，從樓梯上天橋，跨過軌道走到盡頭。經過的樹狀柱一根一根亮（六根），
//       天橋底下的燈線跟著人亮過去；走到盡頭整座車站通電：列車開燈、電梯開始上下、太陽能板帶亮起來。
// 模型來自 3D 建築班〈06_零碳車站〉。原模型的月台和軌道長 268 m、列車 150 m，
// 用 tools/trim-glb.mjs 截成 106 m、列車留前 3 節（指令寫在第 5 班的班檔裡）。
// 元宇宙班補的：整座抬高 0.9 m（不然軌道會埋在地面下）、靠廣場那一頭的坡道、左邊兩塊跟月台一樣高的地、
//               樹狀柱分叉處的暖光、太陽能板和車窗的光、電梯上下、腳印。
// 座標：玩法用「建地座標」（+Z 朝起點廣場）。模型的 (-8, -0.9, -47) 對到建地中心，沒有轉。

const ORIGIN = { x: -8, y: -0.9, z: -47 };       // 要跟 stations.json 的 origin 一致
const RAISE = -ORIGIN.y;                           // 整座抬高多少
const Z0 = -104, Z1 = 2;                           // 月台、軌道截短後的範圍（模型 z）
const RAMP = 6;                                    // 靠廣場那一頭的坡道長
const DECK_Y = 4.6, DECK_HALF = 1.65;              // 天橋橋面高（模型座標）、半寬
// 天橋中線（量原模型橋面兩側頂點的中點，模型座標 [x, z]）：左端 → 樓梯口附近（第 18 點）→ 對面月台上方
const DECK = [[-46, -41], [-44.34, -39.91], [-41.97, -38.32], [-39.23, -36.53], [-36.46, -34.83], [-34, -33.5], [-31.84, -32.58], [-29.76, -31.88], [-27.76, -31.35], [-25.84, -30.94], [-24, -30.6], [-22.23, -30.33], [-20.54, -30.15], [-18.93, -30.08], [-17.41, -30.13], [-16, -30.3], [-14.71, -30.6], [-13.53, -31.02], [-12.44, -31.57], [-11.4, -32.23], [-10.4, -33], [-9.44, -33.91], [-8.53, -34.94], [-7.67, -36.09], [-6.84, -37.32], [-6, -38.6], [-5.21, -39.99], [-4.47, -41.5], [-3.72, -43.05], [-2.92, -44.58], [-2, -46], [-0.93, -47.32], [0.26, -48.6], [1.5, -49.81], [2.77, -50.95], [4, -52], [5.19, -52.95], [6.38, -53.82], [7.56, -54.6], [8.77, -55.33], [10, -56], [11.37, -56.64], [12.88, -57.23], [14.34, -57.75], [15.61, -58.18], [16.5, -58.5]];
const STAIR = { bx: -13.24, bz: -23.44, tx: -11.66, tz: -30.4, half: 1.15 };   // 樓梯：最下一階中點 → 最上一階中點
const COLS = [[-10.35, -29.45], [-6.35, -34.95], [-3.75, -43.7], [13.9, -53.2], [-26.15, -21.95], [-36, -17.5]];   // 六根樹狀柱的腳
const FILL = [[-48, -30, -104, -29], [-41, -30, -29, -10]];   // 左邊補的地 [x0, x1, z0, z1]
const END_X = 15.2;                                // 走到天橋這裡算走到盡頭

const toModel = (lx, lz) => [lx + ORIGIN.x, lz + ORIGIN.z];

// 下層（月台、軌道、補的地）：回傳離地多高；不在站裡回 0
function lowerAt(mx, mz) {
  let h = null;
  if (mz >= Z0 && mz <= Z1 + RAMP) {
    if (mx >= -30 && mx <= 3) h = RAISE;                 // 本側月台
    else if (mx > 3 && mx < 11.3) h = RAISE - 0.3;       // 軌道（道碴面）
    else if (mx >= 11.3 && mx <= 19.5) h = RAISE + 0.4;  // 對面月台（照圖比這邊高）
    if (h !== null && mz > Z1) h *= 1 - (mz - Z1) / RAMP;
  }
  if (h === null) for (const [x0, x1, z0, z1] of FILL) if (mx >= x0 && mx <= x1 && mz >= z0 && mz <= z1) h = RAISE;
  return h ?? 0;
}

// 上層（樓梯、天橋）：回傳離地多高；不在上面回 null
function upperAt(mx, mz) {
  const dx = STAIR.tx - STAIR.bx, dz = STAIR.tz - STAIR.bz, len2 = dx * dx + dz * dz;
  const t = ((mx - STAIR.bx) * dx + (mz - STAIR.bz) * dz) / len2;
  const side = Math.abs((mx - STAIR.bx) * dz - (mz - STAIR.bz) * dx) / Math.sqrt(len2);
  if (t >= -0.03 && t <= 1 && side <= STAIR.half) return RAISE + DECK_Y * Math.max(0, t);
  for (let i = 0; i + 1 < DECK.length; i++) {
    const [ax, az] = DECK[i], [bx, bz] = DECK[i + 1];
    const ex = bx - ax, ez = bz - az;
    const u = Math.min(1, Math.max(0, ((mx - ax) * ex + (mz - az) * ez) / (ex * ex + ez * ez)));
    if (Math.hypot(mx - ax - ex * u, mz - az - ez * u) <= DECK_HALF) return RAISE + DECK_Y;
  }
  return null;
}

export function setup({ THREE, station, model, plot, world, ui, player }) {
  plot.updateWorldMatrix(true, true);
  model.updateWorldMatrix(true, true);
  const group = new THREE.Group();
  plot.add(group);
  const at = (mx, y, mz) => new THREE.Vector3(mx - ORIGIN.x, y, mz - ORIGIN.z);   // 模型的 x、z ＋離地高度 → 建地座標

  // ── 月台地磚在夜裡會白成一大片（還會把粉紅補光反成一塊亮斑）：顏色壓暗、表面調粗 ──
  const DIM = { 月台_地磚: 0.4, 月台_導盲磚: 0.5 };
  const tile = new THREE.Color(0x55575c);
  model.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!DIM[m.name] || m.userData.zcDim) continue;
      m.userData.zcDim = true;
      m.color.multiplyScalar(DIM[m.name]);
      m.roughness = 0.8;
      if (m.name === '月台_地磚') tile.copy(m.color);
    }
  });

  // ── 補的地：左邊兩塊跟月台一樣高的地（樹狀柱 6、橋墩、站房有一部分落在月台外面） ──
  const slabMat = new THREE.MeshStandardMaterial({ color: tile, roughness: 0.8 });
  for (const [x0, x1, z0, z1] of FILL) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, RAISE, z1 - z0), slabMat);
    m.position.copy(at((x0 + x1) / 2, RAISE / 2 - 0.005, (z0 + z1) / 2));
    group.add(m);
  }
  // ── 靠廣場那一頭的坡道：本側月台、軌道、對面月台各一條 ──
  const rampMat = new THREE.MeshStandardMaterial({ color: tile, roughness: 0.8, side: THREE.DoubleSide });
  const bedMat = new THREE.MeshStandardMaterial({ color: 0x2c2d31, roughness: 0.9, side: THREE.DoubleSide });
  for (const [x0, x1, h, mat] of [[-30, 3, RAISE, rampMat], [3, 11.3, RAISE - 0.3, bedMat], [11.3, 19.5, RAISE + 0.4, rampMat]]) {
    const a = at(x0, h, Z1), b = at(x1, h, Z1), c = at(x0, 0.02, Z1 + RAMP), d = at(x1, 0.02, Z1 + RAMP), a0 = at(x0, 0, Z1), b0 = at(x1, 0, Z1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, d, a0, b0].flatMap((v) => [v.x, v.y, v.z]), 3));
    g.setIndex([0, 2, 1, 1, 2, 3, 0, 4, 2, 1, 3, 5]);
    g.computeVertexNormals();
    group.add(new THREE.Mesh(g, mat));
  }

  // ── 燈：把同一組零件的發光材質各自複製一份，才能一組一組調亮度 ──
  const lamps = (re) => {
    const mats = new Map();
    model.traverse((o) => {
      if (!o.isMesh || !(re.test(o.name) || (o.parent && re.test(o.parent.name)))) return;
      const swap = (m) => {
        if (!mats.has(m)) { const c = m.clone(); c.userData.base = m.emissiveIntensity; mats.set(m, c); }
        return mats.get(m);
      };
      o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
    });
    const list = [...mats.values()];
    return { list, set(k) { for (const m of list) m.emissiveIntensity = m.userData.base * k; } };
  };
  const colLamps = COLS.map((_, i) => lamps(new RegExp(`^燈線_樹柱(腳燈)?_${i + 1}(_|$)`)));
  const floorLamps = lamps(/^燈線_(月台地燈|座椅底光)/);                       // 一開始就亮四成
  const powerLamps = lamps(/^(燈線_(列車頭燈|門廳藍白燈箱|雨棚邊緣與板帶內緣)|電梯_車廂|站房_玻璃量體)/);   // 通電才亮
  const bridgeLamps = lamps(/^燈線_天橋底緣/);
  const uLitX = { value: -60 }, uToModel = { value: model.matrixWorld.clone().invert() };
  for (const m of bridgeLamps.list) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uZcLitX = uLitX; sh.uniforms.uZcToModel = uToModel;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform mat4 uZcToModel;\nvarying float vZcX;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvZcX = (uZcToModel * modelMatrix * vec4(transformed, 1.0)).x;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vZcX;\nuniform float uZcLitX;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= mix(0.06, 1.0, smoothstep(0.0, 1.5, uZcLitX - vZcX));');
    };
    m.customProgramCacheKey = () => 'zero-carbon-bridge-line';
    m.needsUpdate = true;
  }
  // 太陽能板帶、車窗：原模型不發光，通電後給一點光
  let panelMat = null, windowMat = null;
  model.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (m.name === '太陽能板' && !panelMat) { panelMat = m; m.emissive = m.color.clone(); m.emissiveIntensity = 0.12; }
      if (m.name === '列車_車窗' && !windowMat) { windowMat = m; m.emissive = new THREE.Color(1, 0.82, 0.55); m.emissiveIntensity = 0; }
    }
  });
  // 樹狀柱分叉處的暖光（〈00_說明〉寫原圖在這裡各放了一盞看不到的暖色小燈；模型檔裡沒有燈）
  const lights = [[[-8.3, -32.2], 6.2, [0, 1]], [[-3.75, -43.7], 5.9, [2]], [[13.9, -53.2], 5.6, [3]], [[-31, -19.7], 6.8, [4, 5]]].map(([[mx, mz], y, cols]) => {
    const L = new THREE.PointLight(0xffc98a, 0, 30, 1.5);
    L.position.copy(at(mx, y, mz));
    group.add(L);
    return { L, cols };
  });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: world.glow, color: 0xffc98a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.position.copy(at(-9, 5.5, -34));
  glow.scale.set(64, 22, 1);
  group.add(glow);

  // ── 電梯車廂：通電後上下跑（原模型停在天橋那一層） ──
  const car = model.getObjectByName('電梯_車廂');
  const carTop = car ? car.position.y : 0;

  // ── 從金色光圈到樓梯口的腳印 ──
  const dotGeo = new THREE.CircleGeometry(0.3, 16);
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xffe2b4, transparent: true, opacity: 0.9, depthWrite: false });
  for (const [lx, lz] of [[0, 55.6], [-0.8, 52.4], [-1.6, 48.4], [-2.4, 44.8], [-3.2, 41.2], [-3.9, 37.6], [-4.4, 34], [-4.8, 30.4], [-5.1, 26.8]]) {
    const d = new THREE.Mesh(dotGeo, dotMat);
    d.rotation.x = -Math.PI / 2;
    const [mx, mz] = toModel(lx, lz);
    d.position.set(lx, lowerAt(mx, mz) + 0.08, lz);
    if (mz > Z1) d.rotation.x += Math.atan2(RAISE, RAMP);   // 貼著坡道
    group.add(d);
  }

  const colOn = COLS.map(() => false), colGlow = new Float32Array(COLS.length);
  let lit = 0, done = false, power = 0, celebrate = 0, onUp = false, litX = -60, last = null, ride = 0;
  const p = new THREE.Vector3();
  const lightCol = (i) => { if (!colOn[i]) { colOn[i] = true; lit++; } };

  return {
    get lit() { return lit; },
    get done() { return done; },
    get powered() { return power > 0.9; },
    get onBridge() { return onUp; },
    get settled() { return colOn.every((v, i) => Math.abs(colGlow[i] - (v ? 1 : 0)) < 0.05) && (!done || power > 0.9); },
    total: COLS.length,
    deck: DECK, stair: STAIR, origin: ORIGIN,

    // 腳下多高。樓梯和天橋在月台上面：人本來不在上面，就只有從樓梯最下面那幾階才上得去；
    // 從橋下、樓梯旁邊走過不會被彈上去。走出橋面邊緣會落回下層。
    heightAt(lx, lz) {
      if (last && Math.hypot(lx - last[0], lz - last[1]) > 4) onUp = false;   // 被搬走了（搭車、站單）
      last = [lx, lz];
      const [mx, mz] = toModel(lx, lz);
      const lo = lowerAt(mx, mz), up = upperAt(mx, mz);
      if (up === null) { onUp = false; return lo; }
      if (!onUp && up - lo > 0.6) return lo;
      onUp = true;
      return up;
    },

    onInteract() {
      return done
        ? '整座車站通電了。'
        : `樹狀柱亮了 ${lit} / ${COLS.length} 根。走上月台，從樓梯上天橋，跨過軌道走到盡頭。`;
    },

    update(dt, t) {
      p.copy(station.toLocal(player.pos));
      const [mx, mz] = toModel(p.x, p.z);
      if (!player.locked && !done) {
        for (let i = 0; i < COLS.length; i++) {
          if (!colOn[i] && Math.hypot(mx - COLS[i][0], mz - COLS[i][1]) < 7) {
            lightCol(i);
            if (lit === 1) ui.toast('樹狀柱亮了。從樓梯上天橋，跨過軌道走到盡頭');
          }
        }
        if (onUp && upperAt(mx, mz) > RAISE + DECK_Y - 0.1) {
          litX = Math.max(litX, mx + 1.2);
          if (mx >= END_X) {
            done = true; celebrate = 1; litX = 40;
            for (let i = 0; i < COLS.length; i++) lightCol(i);
            ui.toast('走到盡頭了，整座車站通電', 4200);
          }
        }
      }
      const ease = Math.min(1, dt * 2.5);
      uLitX.value += (litX - uLitX.value) * Math.min(1, dt * 1.6);
      power += ((done ? 1 : 0) - power) * Math.min(1, dt * 1.1);
      const breathe = 0.96 + Math.sin(t * 1.3) * 0.04;
      for (let i = 0; i < COLS.length; i++) {
        colGlow[i] += ((colOn[i] ? 1 : 0) - colGlow[i]) * ease;
        colLamps[i].set(0.07 + 0.93 * colGlow[i] * breathe);
      }
      for (const { L, cols } of lights) {
        let s = 0;
        for (const i of cols) s += colGlow[i];
        L.intensity = (s / cols.length) * (13 + 7 * power) * breathe;
      }
      floorLamps.set(0.4 + 0.6 * power);
      powerLamps.set(0.08 + 0.92 * power);
      if (panelMat) panelMat.emissiveIntensity = 0.12 + 0.75 * power;
      if (windowMat) windowMat.emissiveIntensity = 0.85 * power;
      glow.material.opacity = (0.05 * (lit / COLS.length) + 0.13 * power + 0.1 * celebrate) * breathe;
      if (celebrate > 0) celebrate = Math.max(0, celebrate - dt * 0.25);
      dotMat.opacity = done ? 0.3 : 0.78 + Math.sin(t * 2.2) * 0.2;
      if (car && power > 0.5) {
        ride += dt;
        const c = ride % 16;   // 上面停 3 秒、下 5 秒、下面停 3 秒、上 5 秒
        const u = c < 3 ? 0 : c < 8 ? (c - 3) / 5 : c < 11 ? 1 : 1 - (c - 11) / 5;
        car.position.y = carTop - DECK_Y * (u * u * (3 - 2 * u));
      }
    },

    dispose() { if (car) car.position.y = carTop; plot.remove(group); },
  };
}
