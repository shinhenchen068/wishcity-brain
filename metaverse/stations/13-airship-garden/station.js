// 第 13 站 · 飛船花園平台
// 玩法：飛船低低地停在半空，引擎還沒開，甲板上的溫室和觀景廳也暗著。
//   走進船身前面地上那一圈琥珀色的光，光把人托上甲板；甲板上有三個地方立著琥珀色的光柱——
//   玻璃溫室、觀景廳、大風機腳下——走過去，那一處的燈就亮（溫室的暖燈、觀景廳的燈和天花、船身一圈藍色燈帶）。
//   三處都亮了，船底的推進器點火、噴流出來，整艘船帶著人往上升 12.5 m。要下船，走回甲板上那一圈光。
// 來源：3D 建築班〈14_星艦工坊_飛船花園平台〉airship_garden.glb，1:1，零件沒改。
// 元宇宙班改的：原檔的燈（溫室、觀景廳、船身燈帶、推進器噴口）是一直亮的、噴流一直在，改成先調暗、噴流先收起來，玩了才亮；
//   噴流原本是半透明的實心圓柱（夜裡看是灰的），換成會往下淡掉的疊加光。船本來就是飄著的，整艘抬高放（甲板離地 9.5 m，升空後 22 m）。
//   甲板的鋪面在夜裡白成一片，顏色壓到五成五、調粗一點。
// 元宇宙班補的：地上和甲板上的光圈、光柱；亮了以後溫室、觀景廳、推進器的光暈。
// 座標：這一站沒有轉（rotY 0）、origin 的 x、z 都是 0，所以建地座標的 x、z 就是模型座標的 x、z；模型的 y = 0 是甲板。

export const ORIGIN = { x: 0, y: -9.5, z: 0 };        // 要跟 stations.json 的 origin 一致：甲板離地 9.5 m
export const DECK = 0.02;                              // 甲板面在模型座標的高度
export const LIFT = 12.5;                              // 三處都亮了以後，整艘船再往上升多少
export const RISE_T = 9;                               // 升上去花幾秒
export const HULL = { a: 19.3, b: 12.6 };              // 走得到的甲板：欄杆裡面的橢圓（船身 42.4 × 28 m）
// 上船、下船：地上的光圈 → 甲板上的落點；甲板上的光圈 → 地上的落點
export const BOARD = { ring: [-6, 16.5], r: 1.4, into: [1.5, 9.5], exit: [1.5, 6.5], exitR: 1.0, land: [-2.5, 16.5] };
// 要點亮的三處（模型座標；位置是量原檔的零件來的：溫室地板的中心、觀景廳圓廳的中心、大風機的塔腳）
export const SPOTS = [
  { key: 'greenhouse', name: '玻璃溫室', at: [-13.6, 2.5], r: 3.0 },
  { key: 'hall', name: '觀景廳', at: [9.6, -1.6], r: 3.0 },
  { key: 'turbine', name: '大風機', at: [13.9, 4.6], r: 2.2 },
];
const DIM = 0.05, RIDE_T = 2.6, AMBER = 0xff9a2e;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (u) => u * u * (3 - 2 * u);

export const onDeck = (mx, mz) => (mx / HULL.a) ** 2 + (mz / HULL.b) ** 2 <= 1;
// 走出甲板：沿著船中心的方向拉回欄杆裡面
export function backOnDeck(mx, mz) {
  const k = Math.hypot(mx / HULL.a, mz / HULL.b);
  return k <= 1 ? [mx, mz] : [mx / k * 0.985, mz / k * 0.985];
}

export function setup({ THREE, station, model, plot, pivot, world, ui, player }) {
  plot.updateWorldMatrix(true, true);
  model.updateWorldMatrix(true, true);
  const base = pivot.position.y;                     // 升空就是把 pivot 往上搬；離站的時候搬回來
  // frame：跟著船走，裡面用模型座標。ground：留在地上，用建地座標
  const frame = new THREE.Group();
  frame.position.copy(model.position);
  frame.scale.copy(model.scale);
  pivot.add(frame);
  const ground = new THREE.Group();
  ground.name = '補_地上的光圈';
  plot.add(ground);
  const toModel = model.matrixWorld.clone().invert();

  const own = [], geos = [];                         // 這一站自己做的材質和形狀，離站的時候丟掉
  const meshesOf = (name) => { const list = [], node = model.getObjectByName(name); if (node) node.traverse((o) => { if (o.isMesh && o.material) list.push(o); }); return list; };
  const modelPoints = (o) => {
    const a = o.geometry.getAttribute('position'), m4 = new THREE.Matrix4().multiplyMatrices(toModel, o.matrixWorld), v = new THREE.Vector3(), out = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m4); out.set([v.x, v.y, v.z], i * 3); }
    return out;
  };
  const glowAt = (x, y, z, color, size) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: world.glow, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.position.set(x, y, z);
    s.scale.setScalar(size);
    frame.add(s);
    own.push(s.material);
    return s;
  };

  // ── 會亮的零件：各用自己的一份材質，調發光強度 ──
  const dimmable = (name, pick) => {
    const list = [];
    for (const o of meshesOf(name)) {
      if (!pick.test(o.material.name)) continue;
      const m = o.material.clone();
      m.name = `${o.material.name}_飛船花園`;
      m.userData.full = o.material.emissiveIntensity;
      m.emissiveIntensity = m.userData.full * DIM;
      o.userData.src = o.material;
      o.material = m;
      list.push({ o, m });
      own.push(m);
    }
    return list;
  };
  const lights = {
    greenhouse: dimmable('溫室_燈', /^燈_暖$/),
    hall: [...dimmable('觀景廳_室內', /^燈_暖$/), ...dimmable('觀景廳_屋頂', /^觀景廳_天花$/)],
    turbine: dimmable('船殼_燈帶', /^燈帶_藍$/),
  };
  const nozzles = ['推進艙_左_噴口', '推進艙_中_噴口', '推進艙_右_噴口', '推進艙_尾_噴口'].flatMap((n) => dimmable(n, /^(推進艙_噴口|燈帶_藍)$/));
  const setLevel = (list, k) => { const e = DIM + (1 - DIM) * ease(k); for (const { m } of list) m.emissiveIntensity = m.userData.full * e; };
  const levelOf = (list) => (list.length ? +(list[0].m.emissiveIntensity / (list[0].m.userData.full || 1)).toFixed(2) : -1);

  // ── 甲板的鋪面：夜裡白成一片，顏色壓到五成五、調粗一點 ──
  const deckMats = [];
  for (const o of meshesOf('甲板')) {
    if (o.material.name !== '甲板') continue;
    const m = o.material.clone();
    m.name = '甲板_飛船花園';
    m.color.multiplyScalar(0.55); m.roughness = 0.85;
    o.userData.src = o.material; o.material = m;
    deckMats.push({ o, m }); own.push(m);
  }

  // ── 噴流：原檔是半透明的實心圓柱，換成「上面亮、往下淡掉」的疊加光；引擎沒開的時候收起來 ──
  const jetMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  jetMat.name = '噴流_飛船花園';
  own.push(jetMat);
  const jets = [];
  let jetVerts = 0;
  for (let i = 1; i <= 6; i++) for (const o of meshesOf(`噴流_${i}`)) {
    const pts = modelPoints(o), n = pts.length / 3, g = o.geometry.clone(), col = new Float32Array(n * 3);
    let y0 = Infinity, y1 = -Infinity, sx = 0, sz = 0;
    for (let k = 0; k < n; k++) { y0 = Math.min(y0, pts[k * 3 + 1]); y1 = Math.max(y1, pts[k * 3 + 1]); sx += pts[k * 3]; sz += pts[k * 3 + 2]; }
    for (let k = 0; k < n; k++) { const u = ((pts[k * 3 + 1] - y0) / Math.max(0.01, y1 - y0)) ** 1.3; col.set([0.4 * u, 0.74 * u, 1.0 * u], k * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    o.userData.src = o.material; o.userData.srcGeo = o.geometry;
    o.material = jetMat; o.geometry = g; o.visible = false;
    jets.push({ o, glow: glowAt(sx / n, y1 - 0.4, sz / n, 0x7fc8ff, 6) });
    jetVerts += n;
    geos.push(g);
  }

  // ── 光圈和光柱（琥珀色的實心環＋半透明的光柱）──
  const ringMat = new THREE.MeshBasicMaterial({ color: AMBER });
  ringMat.name = '補_光圈';
  const beamMat = new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });
  beamMat.name = '補_光柱';
  own.push(ringMat, beamMat);
  const ringAt = (parent, x, y, z, r, beamR, tall) => {
    const g = new THREE.TorusGeometry(r, 0.08, 8, 40), ring = new THREE.Mesh(g, ringMat);
    const c = new THREE.CylinderGeometry(beamR, beamR, 1, 28, 1, true), beam = new THREE.Mesh(c, beamMat);
    c.translate(0, 0.5, 0);                          // 光柱的底在環上，高度用 scale.y 調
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
  const boardRing = ringAt(ground, BOARD.ring[0], 0.1, BOARD.ring[1], BOARD.r, BOARD.r, 11);
  const exitRing = ringAt(frame, BOARD.exit[0], DECK + 0.1, BOARD.exit[1], BOARD.exitR - 0.15, BOARD.exitR - 0.15, 2.3);
  const marks = SPOTS.map((s) => ringAt(frame, s.at[0], DECK + 0.1, s.at[1], s.r - 0.25, 0.45, 5));
  const glows = {
    greenhouse: glowAt(-13.6, 3.6, 2.5, 0xffc890, 17),
    hall: glowAt(9.6, 2.6, -1.6, 0xffc890, 14),
  };

  const TOTAL = SPOTS.length;
  const on = SPOTS.map(() => false), level = SPOTS.map(() => 0);
  let lit = 0, done = false, thrust = 0, rise = 0, toldUp = false;
  let aboard = false, ride = null, last = null, told = false, toldDeck = false, boards = 0, leaves = 0, pulled = 0;
  const p = new THREE.Vector3(), v = new THREE.Vector3();
  const lift = () => LIFT * ease(rise);
  const deckH = () => base + lift() - ORIGIN.y + DECK;      // 甲板現在離地多高
  const moveTo = (mx, mz) => { v.set(mx, 0, mz); plot.localToWorld(v); player.pos.x = v.x; player.pos.z = v.z; };
  const light = (k) => {
    on[k] = true; lit++;
    if (lit === TOTAL) { done = true; ui.toast('三處都亮了。船底的推進器點火，飛船帶著你往上升', 5200); }
    else ui.toast(`${SPOTS[k].name}亮了（${lit} / ${TOTAL}）。還有琥珀色光柱的地方就是還沒亮的`, 3200);
  };
  const paint = (t) => {
    SPOTS.forEach((s, k) => { setLevel(lights[s.key], level[k]); marks[k].visible = !on[k]; });
    glows.greenhouse.material.opacity = 0.42 * ease(level[0]);
    glows.hall.material.opacity = 0.4 * ease(level[1]);
    setLevel(nozzles, thrust);
    jetMat.opacity = 0.9 * ease(thrust) * (0.9 + 0.1 * Math.sin(t * 9));
    for (const j of jets) { j.o.visible = thrust > 0.01; j.glow.material.opacity = 0.5 * ease(thrust); }
    beamMat.opacity = 0.24 + 0.08 * Math.sin(t * 2.6);
    boardRing.visible = !aboard && !ride; exitRing.visible = aboard && !ride;
    boardRing.userData.beam.scale.y = deckH() + 1.5;
    pivot.position.y = base + lift();
  };
  paint(0);

  return {
    total: TOTAL,
    get lit() { return lit; },
    get done() { return done; },
    get state() { return on.map((b) => (b ? 1 : 0)).join(''); },
    get thrust() { return +thrust.toFixed(3); },
    get rise() { return +rise.toFixed(3); },
    get up() { return done && rise >= 1; },
    get deckY() { return +deckH().toFixed(2); },
    get aboard() { return aboard; },
    get riding() { return !!ride; },
    get boards() { return boards; },
    get leaves() { return leaves; },
    get pulled() { return pulled; },
    get marksShown() { return marks.filter((m) => m.visible).length; },
    get ringsShown() { return [boardRing.visible, exitRing.visible]; },
    get jetsShown() { return jets.filter((j) => j.o.visible).length; },
    // 檢查用：找到幾樣東西、現在亮成什麼樣
    parts: { greenhouse: lights.greenhouse.length, hall: lights.hall.length, strip: lights.turbine.length, nozzles: nozzles.length, jets: jets.length, jetVerts, deck: deckMats.length, marks: marks.length, rings: 2 },
    levels() { return { greenhouse: levelOf(lights.greenhouse), hall: levelOf(lights.hall), strip: levelOf(lights.turbine), nozzle: levelOf(nozzles), jet: +jetMat.opacity.toFixed(2) }; },
    spots: SPOTS, board: BOARD, hull: HULL, origin: ORIGIN, liftBy: LIFT,
    onDeck,

    // 腳下多高。甲板在地面的正上方，所以要記住「人現在在不在船上」：只有從光圈被托上去才算上船
    heightAt() {
      if (ride) return ride.y;
      return aboard ? deckH() : 0;
    },

    onInteract() {
      if (done && rise >= 1) return '溫室、觀景廳、船身的燈都亮了，推進器點了火，飛船升到高處了。要下船，走進甲板上的光圈；要再上來，船身前面的地上有一圈光。';
      if (done) return '三處都亮了，推進器點了火，飛船正在往上升。';
      if (lit === 0) return '飛船花園的引擎還沒開。走進船身前面地上那一圈琥珀色的光，光會把你托上甲板；甲板上有三個地方立著琥珀色的光柱：玻璃溫室、觀景廳、大風機腳下，走過去那一處就亮。三處都亮了，飛船會帶著你升空。';
      return `亮了 ${lit} / ${TOTAL} 處，還沒亮的是${SPOTS.filter((s, k) => !on[k]).map((s) => s.name).join('、')}（有琥珀色光柱的地方）。上船的光圈在船身前面的地上。`;
    },

    update(dt, t) {
      p.copy(station.toLocal(player.pos));
      let mx = p.x, mz = p.z;
      const jumped = last && Math.hypot(mx - last[0], mz - last[1]) > 7;       // 被搬走了（搭車、站單、換站）
      if (player.locked || jumped) { ride = null; aboard = false; }
      else if (ride) {
        // 先直直往上（超過甲板一點），再平移進去；下船是同一條路倒著走
        ride.u = Math.min(1, ride.u + dt / RIDE_T);
        const w = ride.up ? ride.u : 1 - ride.u;
        const e1 = ease(clamp(w / 0.6, 0, 1)), e2 = ease(clamp((w - 0.45) / 0.55, 0, 1));
        mx = ride.g[0] + (ride.d[0] - ride.g[0]) * e2; mz = ride.g[1] + (ride.d[1] - ride.g[1]) * e2;
        ride.y = (deckH() + 1.3) * e1 - 1.3 * e2;
        moveTo(mx, mz);
        if (ride.u >= 1) {
          aboard = ride.up; ride = null;
          if (aboard) {
            boards++;
            if (!toldDeck) { toldDeck = true; if (!done) ui.toast('你在飛船的甲板上了。玻璃溫室、觀景廳、大風機腳下各有一根琥珀色的光柱，走過去那一處就亮', 5600); }
          } else leaves++;
        }
      } else if (aboard) {
        if (!onDeck(mx, mz)) { [mx, mz] = backOnDeck(mx, mz); moveTo(mx, mz); pulled++; }
        if (Math.hypot(mx - BOARD.exit[0], mz - BOARD.exit[1]) < BOARD.exitR) {
          ride = { up: false, u: 0, g: BOARD.land, d: [mx, mz], y: deckH() };
        } else {
          SPOTS.forEach((s, k) => { if (!on[k] && Math.hypot(mx - s.at[0], mz - s.at[1]) <= s.r) light(k); });
        }
      } else {
        if (Math.hypot(mx - BOARD.ring[0], mz - BOARD.ring[1]) < BOARD.r) {
          ride = { up: true, u: 0, g: [mx, mz], d: BOARD.into, y: 0 };
        } else if (!told && !done && Math.hypot(mx, mz) < 30) {
          told = true;
          ui.toast('飛船花園的引擎還沒開，甲板上的溫室和觀景廳也暗著。走進船身前面地上那一圈琥珀色的光，光會把你托上甲板', 6400);
        }
      }
      last = [mx, mz];

      SPOTS.forEach((s, k) => { const want = on[k] ? 1 : 0; if (level[k] !== want) level[k] = Math.min(want, level[k] + dt / 0.9); });
      if (done) {
        if (thrust < 1) thrust = Math.min(1, thrust + dt / 1.6);
        if (thrust > 0.5 && rise < 1) rise = Math.min(1, rise + dt / RISE_T);
        if (rise >= 1 && !toldUp) { toldUp = true; ui.toast('飛船升到高處了。要下船，走回甲板上那一圈光（大樹前面）', 5200); }
      }
      paint(t);
    },

    dispose() {
      // 改過的要還回去：會亮的零件和甲板鋪面的材質、噴流的材質和形狀、船的高度
      for (const { o } of [...lights.greenhouse, ...lights.hall, ...lights.turbine, ...nozzles, ...deckMats]) if (o.userData.src) { o.material = o.userData.src; delete o.userData.src; }
      for (const { o } of jets) if (o.userData.src) { o.material = o.userData.src; o.geometry = o.userData.srcGeo; o.visible = true; delete o.userData.src; delete o.userData.srcGeo; }
      pivot.position.y = base;
      pivot.remove(frame);
      plot.remove(ground);
      for (const g of geos) g.dispose();
      for (const m of own) m.dispose();
    },
  };
}
