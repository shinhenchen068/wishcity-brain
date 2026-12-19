// 第 14 站 · 雲上觀測平台
// 玩法：平台用五條纜繩繫著、浮在半空。走進平台前面地上那一圈琥珀色的光，光把人托上甲板（離地 17.8 m）；
//   甲板上、拱窗大廳的正前方還有一圈光，再把人托上最頂的玻璃觀測圓頂（離地 28.4 m）。
//   圓頂裡的望遠鏡四邊各有一圈光：站進去，望遠鏡會轉過來把目鏡對著你，轉好了鏡頭就換成從鏡筒看出去（拉近 2.4 倍），
//   這時候平台的燈會暗下來；走出光圈就回來、燈再亮。四個方向都看過算看完。要下去，走回圓頂裡、甲板上的光圈。
// 來源：3D 建築班〈15_星艦工坊_雲上觀測平台〉cloud_observatory.glb，1:1，零件沒改。
// 元宇宙班改的：整座抬高放（原檔最低的錨座落在地上，甲板離地 17.8 m）；望遠鏡整支會繞著圓頂中心水平轉（仰角照原檔，不動）；
//   看望遠鏡的時候燈帶、球燈、艙室的暖光、船腹的燈籠會暗下來，離開再亮回來；甲板的鋪面在夜裡白成一片，顏色壓到六成、調粗一點。
// 元宇宙班補的：地上、甲板上、圓頂裡的光圈和光柱；四個懸空錨座底下的墊墩（原檔的錨座高低不一）；從鏡筒看出去時畫面四周的黑邊。
// 座標：這一站沒有轉（rotY 0）、origin 的 x、z 都是 0，所以建地座標的 x、z 就是模型座標的 x、z；模型的 y = 0 是甲板、+z 朝廣場。

export const ORIGIN = { x: 0, y: -17.75, z: 0 };       // 要跟 stations.json 的 origin 一致：原檔最低點（錨座底）落在地上
export const DECK = 0.02;                              // 甲板面在模型座標的高度
export const DOME = 10.62;                             // 觀測圓頂的地板在模型座標的高度（量原檔：10.6）
export const DOME_R = { min: 3.1, max: 6.9 };          // 圓頂裡走得到的一圈：望遠鏡的轉盤（半徑 2.8）外面、玻璃（半徑 7.4）裡面
// 四段光圈（模型座標）：地面→甲板、甲板→地面、甲板→圓頂、圓頂→甲板
export const RIDES = {
  up1: { ring: [-2.5, 24.5], r: 1.4, into: [-5.5, 16.6] },
  down1: { ring: [0.2, 18.4], r: 0.9, land: [2.0, 26.0] },
  up2: { ring: [-0.5, 13.1], r: 0.9, into: [4.24, 4.24] },
  down2: { ring: [-4.31, 4.31], r: 0.75, land: [-2.2, 13.9] },
};
// 望遠鏡四邊的光圈：站在哪一邊，鏡筒就朝對面的天空
export const SPOTS = [
  { key: 'plaza', name: '廣場上空', at: [0, -4.6], deg: 270, r: 0.9 },
  { key: 'mast', name: '高桅杆那一側的上空', at: [-4.6, 0], deg: 180, r: 0.9 },
  { key: 'out', name: '平台後面的上空', at: [0, 4.6], deg: 90, r: 0.9 },
  { key: 'sail', name: '藍色大帆那一側的上空', at: [4.6, 0], deg: 0, r: 0.9 },
];
// 望遠鏡（量原檔）：目鏡、物鏡那一頭的中心；鏡筒的方向就是從目鏡到物鏡
export const SCOPE = { eye: [-3.5, 12.5, -1.0], lens: [3.25, 17.0, 0.25], out: 1.6, zoom: 2.4, turn: 60 };
// 懸空的錨座（中心 x、z，底離地多高）
const PADS = [[-33.0, 32.3, 2.15], [-21.5, 31.6, 2.65], [6.1, 5.0, 0.95], [23.6, -5.0, 0.65]];
const RIDE_T = 2.6, AMBER = 0xff9a2e, DARK = 0.12, HOLD = 0.8;
const LAMP = /^(燈_金色燈帶|燈_球燈|艙室_暖光|燈_船腹燈籠)$/;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (u) => u * u * (3 - 2 * u);
const rad = (d) => d * Math.PI / 180;
const EYE_DEG = Math.atan2(SCOPE.eye[2], SCOPE.eye[0]) * 180 / Math.PI;     // 目鏡原本在圓頂中心的哪個方向
// 轉盤轉 a（弧度）以後，模型座標的點會到哪裡（跟 three.js 的 rotation.y 同一個方向）
const turned = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };
// 站在第 k 圈的時候，轉盤要轉到幾度，目鏡才會在那一邊
export const aimOf = (k) => rad(EYE_DEG - SPOTS[k].deg);

export function setup({ THREE, station, model, plot, pivot, world, ui, player, camera, scene }) {
  plot.updateWorldMatrix(true, true);
  model.updateWorldMatrix(true, true);
  const base = pivot.position.y;
  // frame：跟著模型，裡面用模型座標。ground：建地座標（地上的東西）
  const frame = new THREE.Group();
  frame.position.copy(model.position);
  frame.scale.copy(model.scale);
  pivot.add(frame);
  const ground = new THREE.Group();
  ground.name = '補_地上的光圈和墊墩';
  plot.add(ground);
  const toModel = model.matrixWorld.clone().invert();

  const own = [], geos = [];
  const meshesOf = (name) => { const list = [], node = model.getObjectByName(name); if (node) node.traverse((o) => { if (o.isMesh && o.material) list.push(o); }); return list; };
  const modelPoints = (o) => {
    const a = o.geometry.getAttribute('position'), m4 = new THREE.Matrix4().multiplyMatrices(toModel, o.matrixWorld), v = new THREE.Vector3(), out = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m4); out.set([v.x, v.y, v.z], i * 3); }
    return out;
  };

  // ── 走得到的甲板：直接拿原檔甲板面（y = 0 的那一層）的三角形畫成 0.5 m 的格子，再往裡縮 1 m（欄杆、花台）──
  const GRID = { x0: -25, z0: -19, c: 0.5, nx: 110, nz: 88 };
  const deck = (() => {
    const { x0, z0, c, nx, nz } = GRID, raw = new Uint8Array(nx * nz), ok = new Uint8Array(nx * nz);
    let tris = 0;
    for (const o of meshesOf('船體_甲板與船腹')) {
      if (o.material.name !== '甲板_面') continue;
      const pts = modelPoints(o), idx = o.geometry.index, n = idx ? idx.count : pts.length / 3;
      for (let i = 0; i + 2 < n; i += 3) {
        const [a, b, d] = [0, 1, 2].map((k) => (idx ? idx.getX(i + k) : i + k) * 3);
        if (Math.abs(pts[a + 1]) > 0.1 || Math.abs(pts[b + 1]) > 0.1 || Math.abs(pts[d + 1]) > 0.1) continue;
        const ax = pts[a], az = pts[a + 2], bx = pts[b], bz = pts[b + 2], cx = pts[d], cz = pts[d + 2];
        const det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
        if (Math.abs(det) < 1e-9) continue;
        tris++;
        const i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - x0) / c)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx, cx) - x0) / c));
        const j0 = Math.max(0, Math.floor((Math.min(az, bz, cz) - z0) / c)), j1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz, cz) - z0) / c));
        for (let j = j0; j <= j1; j++) for (let ii = i0; ii <= i1; ii++) {
          const x = x0 + (ii + 0.5) * c, z = z0 + (j + 0.5) * c;
          const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det, w = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det;
          if (u >= -1e-6 && w >= -1e-6 && u + w <= 1 + 1e-6) raw[j * nx + ii] = 1;
        }
      }
    }
    let cells = 0;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      if (!raw[j * nx + i]) continue;
      let all = true;
      for (let dj = -2; dj <= 2 && all; dj++) for (let di = -2; di <= 2; di++) {
        if (di * di + dj * dj > 4) continue;
        const a = i + di, b = j + dj;
        if (a < 0 || b < 0 || a >= nx || b >= nz || !raw[b * nx + a]) { all = false; break; }
      }
      if (all) { ok[j * nx + i] = 1; cells++; }
    }
    const at = (mask, x, z) => { const i = Math.floor((x - x0) / c), j = Math.floor((z - z0) / c); return i >= 0 && j >= 0 && i < nx && j < nz && mask[j * nx + i] === 1; };
    return { tris, cells, on: (x, z) => at(ok, x, z), under: (x, z) => at(raw, x, z) };
  })();

  // ── 平台的燈：看望遠鏡的時候調暗（同一份材質整座共用，離站的時候還回去）──
  const lamps = [];
  let deckMat = null;
  model.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    if (LAMP.test(o.material.name) && !lamps.includes(o.material)) { o.material.userData.full = o.material.emissiveIntensity; lamps.push(o.material); }
    if (o.material.name === '甲板_面' && !deckMat) deckMat = o.material;
  });
  // 甲板的鋪面：夜裡白成一片，顏色壓到六成、調粗一點
  const deckSrc = deckMat ? { color: deckMat.color.clone(), roughness: deckMat.roughness } : null;
  if (deckMat) { deckMat.color.multiplyScalar(0.6); deckMat.roughness = 0.85; }

  // ── 望遠鏡：包一層放在模型原點的轉盤（原檔的望遠鏡正好立在圓頂中心 x = z = 0）──
  const scope = model.getObjectByName('望遠鏡');
  const scopeHome = scope ? scope.parent : null;
  const turntable = new THREE.Group();
  turntable.name = '補_望遠鏡的轉盤';
  if (scope) { frame.add(turntable); turntable.attach(scope); }      // attach：換了上一層，望遠鏡在世界裡的位置不變

  // ── 光圈和光柱 ──
  const ringMat = new THREE.MeshBasicMaterial({ color: AMBER });
  ringMat.name = '補_光圈';
  const beamMat = new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });
  beamMat.name = '補_光柱';
  own.push(ringMat, beamMat);
  const ringAt = (parent, x, y, z, r, beamR, tall) => {
    const g = new THREE.TorusGeometry(r, 0.08, 8, 40), ring = new THREE.Mesh(g, ringMat);
    const c = new THREE.CylinderGeometry(beamR, beamR, 1, 28, 1, true), beam = new THREE.Mesh(c, beamMat);
    c.translate(0, 0.5, 0);
    geos.push(g, c);
    ring.rotation.x = Math.PI / 2;
    beam.scale.y = tall;
    const group = new THREE.Group();
    group.name = '補_光圈';
    group.position.set(x, y, z);
    group.add(ring, beam);
    group.userData.beam = beam;
    parent.add(group);
    return group;
  };
  const H = [0, base - ORIGIN.y + DECK, base - ORIGIN.y + DOME];        // 三層離地多高：地面、甲板、圓頂
  const rings = {
    up1: ringAt(ground, RIDES.up1.ring[0], 0.1, RIDES.up1.ring[1], RIDES.up1.r, RIDES.up1.r, H[1] + 1.5),
    down1: ringAt(frame, RIDES.down1.ring[0], DECK + 0.1, RIDES.down1.ring[1], RIDES.down1.r - 0.12, RIDES.down1.r - 0.12, 2.3),
    up2: ringAt(frame, RIDES.up2.ring[0], DECK + 0.1, RIDES.up2.ring[1], RIDES.up2.r - 0.12, RIDES.up2.r - 0.12, DOME + 1.5),
    down2: ringAt(frame, RIDES.down2.ring[0], DOME + 0.1, RIDES.down2.ring[1], RIDES.down2.r - 0.1, RIDES.down2.r - 0.1, 2.3),
  };
  const marks = SPOTS.map((s) => ringAt(frame, s.at[0], DOME + 0.1, s.at[1], s.r - 0.15, 0.22, 2.6));

  // ── 懸空錨座底下的墊墩 ──
  const padMat = new THREE.MeshStandardMaterial({ color: 0x5a5a60, roughness: 0.7, metalness: 0.4 });
  padMat.name = '補_錨座的墊墩';
  own.push(padMat);
  for (const [x, z, h] of PADS) {
    const g = new THREE.BoxGeometry(1.8, h, 1.8), m = new THREE.Mesh(g, padMat);
    m.name = '補_錨座的墊墩';
    m.position.set(x, h / 2, z);
    ground.add(m);
    geos.push(g);
  }

  // ── 從鏡筒看出去的黑邊：一片中間開圓洞的黑板，貼在鏡頭前面 1 m ──
  const maskGeo = new THREE.RingGeometry(1, 9, 72), maskMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide });
  maskMat.name = '補_目鏡的黑邊';
  const mask = new THREE.Mesh(maskGeo, maskMat);
  mask.name = '補_目鏡的黑邊';
  mask.renderOrder = 999; mask.frustumCulled = false; mask.visible = false;
  scene.add(mask);
  geos.push(maskGeo); own.push(maskMat);

  const TOTAL = SPOTS.length;
  const seen = SPOTS.map(() => false);
  let count = 0, done = false;
  let level = 0, ride = null, last = null, lastOk = [...RIDES.up1.into];
  let told = false, toldDeck = false, toldDome = false, ups = 0, downs = 0, pulled = 0;
  let aim = 0, want = -1, view = 0, held = 0, dark = 0, zoomed = false;
  const p = new THREE.Vector3(), v = new THREE.Vector3(), camPos = new THREE.Vector3(), camAim = new THREE.Vector3();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  const moveTo = (mx, mz) => { v.set(mx, 0, mz); plot.localToWorld(v); player.pos.x = v.x; player.pos.z = v.z; };
  const dist = (mx, mz, c) => Math.hypot(mx - c[0], mz - c[1]);
  // 鏡頭從鏡筒看出去的位置和方向（世界座標）
  const scopePose = () => {
    const e = turned(SCOPE.eye, aim), l = turned(SCOPE.lens, aim);
    const d = [l[0] - e[0], l[1] - e[1], l[2] - e[2]], n = Math.hypot(...d);
    camPos.set(l[0] + d[0] / n * SCOPE.out, l[1] + d[1] / n * SCOPE.out, l[2] + d[2] / n * SCOPE.out);
    camAim.set(l[0] + d[0] / n * 80, l[1] + d[1] / n * 80, l[2] + d[2] / n * 80);
    frame.localToWorld(camPos); frame.localToWorld(camAim);
  };
  const resetView = () => { want = -1; view = 0; held = 0; if (zoomed) { camera.zoom = 1; camera.updateProjectionMatrix(); zoomed = false; } mask.visible = false; };
  const startRide = (lo, hi, up, to) => { ride = { lo, hi, up, to, u: 0, y: up ? lo.h : hi.h }; };
  const paint = (t) => {
    const k = 1 - (1 - DARK) * ease(dark);
    for (const m of lamps) m.emissiveIntensity = m.userData.full * k;
    beamMat.opacity = 0.24 + 0.08 * Math.sin(t * 2.6);
    rings.up1.visible = level === 0 && !ride;
    rings.down1.visible = rings.up2.visible = level === 1 && !ride;
    rings.down2.visible = level === 2 && !ride;
    marks.forEach((m, i) => { m.visible = level === 2 && !ride; m.userData.beam.visible = !seen[i]; });
    turntable.rotation.y = aim;
  };
  paint(0);

  return {
    total: TOTAL,
    get count() { return count; },
    get done() { return done; },
    get state() { return seen.map((b) => (b ? 1 : 0)).join(''); },
    get level() { return level; },
    get riding() { return !!ride; },
    get ups() { return ups; },
    get downs() { return downs; },
    get pulled() { return pulled; },
    get viewing() { return want; },
    get view() { return +view.toFixed(3); },
    get aimDeg() { return +(aim * 180 / Math.PI).toFixed(1); },
    get lamp() { return lamps.length ? +(lamps[0].emissiveIntensity / (lamps[0].userData.full || 1)).toFixed(2) : -1; },
    get zoom() { return +camera.zoom.toFixed(2); },
    get maskShown() { return mask.visible; },
    get ringsShown() { return [rings.up1.visible, rings.down1.visible, rings.up2.visible, rings.down2.visible, marks.filter((m) => m.visible).length]; },
    get beams() { return marks.filter((m) => m.userData.beam.visible).length; },
    heights: H.map((h) => +h.toFixed(2)),
    parts: { deckTris: deck.tris, deckCells: deck.cells, lamps: lamps.length, scope: !!scope, deckMat: !!deckMat, pads: PADS.length, marks: marks.length },
    rides: RIDES, spots: SPOTS, scope: SCOPE, domeR: DOME_R, origin: ORIGIN,
    onDeck: deck.on, underDeck: deck.under, aimOf: (k) => +(aimOf(k) * 180 / Math.PI).toFixed(1),
    // 檢查用：望遠鏡現在的外框（模型座標）、鏡頭該在哪裡
    scopeBox() {
      if (!scope) return null;
      // 開站的時候模型還在「長出來」的動畫裡（整組比 1 小一點），所以這裡不用開站時記的 toModel，當場再算一次
      model.updateWorldMatrix(true, true);
      const inv = model.matrixWorld.clone().invert(), m = new THREE.Matrix4(), q3 = new THREE.Vector3();
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      turntable.traverse((o) => {
        if (!o.isMesh) return;
        const a = o.geometry.getAttribute('position');
        m.multiplyMatrices(inv, o.matrixWorld);
        for (let i = 0; i < a.count; i++) { q3.fromBufferAttribute(a, i).applyMatrix4(m); [q3.x, q3.y, q3.z].forEach((n, k) => { if (n < lo[k]) lo[k] = n; if (n > hi[k]) hi[k] = n; }); }
      });
      return { center: lo.map((v, k) => +((v + hi[k]) / 2).toFixed(2)), size: lo.map((v, k) => +(hi[k] - v).toFixed(2)) };
    },
    viewPose() { scopePose(); return { pos: camPos.toArray().map((n) => +n.toFixed(2)), aim: camAim.toArray().map((n) => +n.toFixed(2)) }; },

    // 腳下多高。甲板和圓頂都在地面的正上方，所以要記住人現在在哪一層：只有被光圈托上去才算
    heightAt() {
      if (ride) return ride.y;
      return H[level];
    },

    onInteract() {
      if (done) return '望遠鏡四個方向都看過了。要下去，走回圓頂裡、甲板上的光圈；要再上來，平台前面的地上有一圈光。';
      if (count > 0) return `望遠鏡看過 ${count} / ${TOTAL} 個方向，還沒看的是${SPOTS.filter((s, k) => !seen[k]).map((s) => s.name).join('、')}（圓頂裡還立著光柱的那幾圈）。`;
      return '雲上觀測平台用五條纜繩繫著，浮在半空。走進平台前面地上那一圈琥珀色的光，光會把你托上甲板；甲板上、拱窗大廳的正前方還有一圈光，再把你托上最頂的觀測圓頂。圓頂裡望遠鏡的四邊各有一圈光，站進去，望遠鏡會轉過來，鏡頭換成從鏡筒看出去。';
    },

    update(dt, t) {
      p.copy(station.toLocal(player.pos));
      let mx = p.x, mz = p.z;
      const jumped = last && Math.hypot(mx - last[0], mz - last[1]) > 7;       // 被搬走了（搭車、站單、換站）
      if (player.locked || jumped) { ride = null; level = 0; resetView(); }
      else if (ride) {
        // 往上：先直直升到比目的地高一點，再平移進去；往下是同一條路倒著走
        ride.u = Math.min(1, ride.u + dt / RIDE_T);
        const w = ride.up ? ride.u : 1 - ride.u;
        const e1 = ease(clamp(w / 0.6, 0, 1)), e2 = ease(clamp((w - 0.45) / 0.55, 0, 1));
        mx = ride.lo.at[0] + (ride.hi.at[0] - ride.lo.at[0]) * e2; mz = ride.lo.at[1] + (ride.hi.at[1] - ride.lo.at[1]) * e2;
        ride.y = ride.lo.h + (ride.hi.h - ride.lo.h + 1.3) * e1 - 1.3 * e2;
        moveTo(mx, mz);
        if (ride.u >= 1) {
          level = ride.to;
          if (ride.up) ups++; else downs++;
          ride = null;
          if (level === 1) lastOk = [mx, mz];
          if (level === 1 && !toldDeck) { toldDeck = true; ui.toast('你在觀測平台的甲板上了。拱窗大廳的正前方還有一圈光，會把你托上最頂的觀測圓頂', 5600); }
          if (level === 2 && !toldDome) { toldDome = true; ui.toast('你在觀測圓頂裡了。望遠鏡的四邊各有一圈光，站進去，望遠鏡會轉過來把目鏡對著你', 5600); }
        }
      } else if (level === 2) {
        const r = Math.hypot(mx, mz);
        if (r < DOME_R.min || r > DOME_R.max) { const k = (r < DOME_R.min ? DOME_R.min + 0.05 : DOME_R.max - 0.05) / Math.max(r, 0.001); mx = r < 0.001 ? DOME_R.min + 0.05 : mx * k; mz *= k; moveTo(mx, mz); pulled++; }
        if (dist(mx, mz, RIDES.down2.ring) < RIDES.down2.r) {
          resetView();
          startRide({ at: RIDES.down2.land, h: H[1] }, { at: [mx, mz], h: H[2] }, false, 1);
        } else want = SPOTS.findIndex((s) => dist(mx, mz, s.at) <= s.r);
      } else if (level === 1) {
        if (!deck.on(mx, mz)) { [mx, mz] = lastOk; moveTo(mx, mz); pulled++; } else lastOk = [mx, mz];
        if (dist(mx, mz, RIDES.down1.ring) < RIDES.down1.r) startRide({ at: RIDES.down1.land, h: 0 }, { at: [mx, mz], h: H[1] }, false, 0);
        else if (dist(mx, mz, RIDES.up2.ring) < RIDES.up2.r) startRide({ at: [mx, mz], h: H[1] }, { at: RIDES.up2.into, h: H[2] }, true, 2);
      } else {
        if (dist(mx, mz, RIDES.up1.ring) < RIDES.up1.r) startRide({ at: [mx, mz], h: 0 }, { at: RIDES.up1.into, h: H[1] }, true, 1);
        else if (!told && !done && Math.hypot(mx, mz) < 46) {
          told = true;
          ui.toast('雲上觀測平台浮在半空，用纜繩繫著。走進平台前面地上那一圈琥珀色的光，光會把你托上甲板', 6400);
        }
      }
      last = [mx, mz];

      // 望遠鏡：站在哪一圈，就轉到目鏡對著那一邊；轉好了才換鏡頭
      let aimed = false;
      if (level === 2 && !ride && want >= 0) {
        let d = aimOf(want) - aim;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        const stepMax = rad(SCOPE.turn) * dt;
        aim += clamp(d, -stepMax, stepMax);
        aimed = Math.abs(d) <= stepMax + 1e-6;
      } else if (level !== 2) want = -1;
      view = aimed ? Math.min(1, view + dt / 0.7) : Math.max(0, view - dt / 0.4);
      dark = view;
      if (aimed && view >= 1) {
        held += dt;
        if (held >= HOLD && !seen[want]) {
          seen[want] = true; count++;
          if (count === TOTAL) { done = true; ui.toast('四個方向都看過了。走出光圈，鏡頭就回來、平台的燈再亮起來', 5200); }
          else ui.toast(`從鏡筒看出去：${SPOTS[want].name}（${count} / ${TOTAL}）。走出光圈，鏡頭就回來`, 3600);
        }
      } else held = 0;
      paint(t);

      // 鏡頭：人的鏡頭已經擺好了（主程式先算人、再算站），看望遠鏡的時候把它帶到鏡筒前面
      if (view > 0) {
        const e = ease(view);
        scopePose();
        m4.lookAt(camPos, camAim, UP); q.setFromRotationMatrix(m4);
        camera.position.lerp(camPos, e);
        camera.quaternion.slerp(q, e);
        camera.zoom = 1 + (SCOPE.zoom - 1) * e;
        camera.updateProjectionMatrix();
        zoomed = true;
        // 黑邊：圓洞的大小跟著畫面的短邊
        const half = Math.tan(rad(camera.fov) / 2) / camera.zoom;
        mask.scale.setScalar(0.94 * half * Math.min(1, camera.aspect));
        v.set(0, 0, -1).applyQuaternion(camera.quaternion);
        mask.position.copy(camera.position).add(v);
        mask.quaternion.copy(camera.quaternion);
        maskMat.opacity = e;
        mask.visible = true;
      } else if (zoomed) resetView();
    },

    dispose() {
      // 改過的要還回去：燈、甲板的鋪面、望遠鏡放回原來那一層、鏡頭的倍率
      for (const m of lamps) { m.emissiveIntensity = m.userData.full; delete m.userData.full; }
      if (deckMat) { deckMat.color.copy(deckSrc.color); deckMat.roughness = deckSrc.roughness; }
      if (scope) { turntable.rotation.y = 0; turntable.updateWorldMatrix(true, true); scopeHome.attach(scope); frame.remove(turntable); }
      camera.zoom = 1; camera.updateProjectionMatrix();
      scene.remove(mask);
      pivot.remove(frame);
      plot.remove(ground);
      for (const g of geos) g.dispose();
      for (const m of own) m.dispose();
    },
  };
}
