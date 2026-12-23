// 第 16 站 · 綠屋頂天文台
// 玩法：天文台還沒開——圓頂室的燈暗著、圓頂的滑門關著、露台的串燈沒亮。
//   1. 走到圓頂左前方、鼓座門口那一圈琥珀色的光，光把人帶進門、托上圓頂室（地板離露台 1.5 m）：圓頂室的燈亮（壁燈、一圈高窗、圓頂內面）。
//   2. 圓頂室的地板上有兩圈光：站在立著光柱的那一圈，滑門沿著軌道滑開（約 2.4 秒，要一直站著）；站在另一圈會關回去。
//   3. 走回門口那一圈光回到露台，走到三個小花台前面那一排串燈旁邊，串燈亮（27 顆）。
//   三件都做了，前景那支折射望遠鏡的物鏡也亮。順序可以換（串燈可以先點）。
// 來源：3D 建築班〈17_星艦工坊_綠屋頂天文台〉rooftop_observatory.glb，1:1，零件沒改（匯入時自動減了一點面）。
// 元宇宙班改的：滑門一開始是關著的（原檔是推開在右邊的樣子；關上＝繞圓頂的中軸往回轉 28.4°）；燈一開始是壓暗的；
//   露台的地磚在夜裡白成一片，顏色壓到五成半；圓頂室的木地板、內牆也壓暗（光子自己的光在小房間裡太亮）；
//   人在圓頂室裡的時候，鏡頭和人之間的圓頂、鼓座不畫（不然鏡頭在圓頂外面什麼都看不到），在裡面走路放慢。
// 元宇宙班補的：露台上、圓頂室地板上的光圈和光柱。
// 座標：這一站沒有轉（rotY 0）。模型座標 = 建地座標 + ORIGIN（x、z）；模型的 y = 0 是露台地面、+z 朝廣場。

export const ORIGIN = { x: -1, y: -0.35, z: -6.25 };   // 要跟 stations.json 的 origin 一致：露台的中心對到建地中心，整塊樓板（厚 0.35）露在地台上
export const TERRACE = [[-9, 2], [7, 2], [7, -6.25], [6.5, -7], [1.5, -14.5], [-9, -14.5]];   // 露台地面的外框（量原檔）
export const AXIS = [-1.61, -10.5];                    // 圓頂的中軸（量原檔：頂蓋、環梁的中心）
export const ROOM = { floor: 1.5, walk: 1.85, pier: [-0.66, -9.95], pierR: 0.55, slow: 0.35 };   // 圓頂室：地板高、走得到的半徑、墩柱
export const SLIDE = 28.4;                             // 滑門從關到開，繞中軸轉幾度（量原檔：開口 5.3°–32.8°、門 33.2°–61.8°）
const D2R = Math.PI / 180;
// 中軸旁邊的一點：方位角（從 +z 往 +x 量，跟量滑門用的一樣）、離中軸多遠
export const polar = (deg, r) => [+(AXIS[0] + Math.sin(deg * D2R) * r).toFixed(3), +(AXIS[1] + Math.cos(deg * D2R) * r).toFixed(3)];
const DOOR_DEG = -49.4;                                // 鼓座的門在中軸的哪個方向（量原檔）
export const ENTER = { ring: polar(DOOR_DEG, 3.6), r: 0.8, into: polar(-110, 1.0) };     // 露台上的光圈 → 圓頂室裡的落點
export const LEAVE = { ring: polar(DOOR_DEG, 1.5), r: 0.45, land: polar(DOOR_DEG, 4.9) };  // 圓頂室門口的光圈 → 露台上的落點
export const SPOTS = { open: { at: polar(38, 1.55), r: 0.5 }, close: { at: polar(0, 1.55), r: 0.5 } };
export const DOOR = { time: 2.4, dwell: 0.35 };        // 滑門全開要幾秒；站進光圈多久才開始動
export const STRING = { x0: -2.9, x1: 0.95, z: -4.42, near: 1.2, bulbs: 27 };   // 串燈那一排（量原檔）
export const CAM = { dist: 5.2, pitch: 0.62, keep: 0.9 };
const RIDE_T = 1.7, AMBER = 0xff9a2e, DIM = 0.05, CAP = 1.0;
export const WARM = { dome: 0.34, wall: 0.15 };         // 開燈以後圓頂內面、內牆自己帶多少暖光
const TONE = [['露台_地磚', 0.55, 0.85], ['露台_樓板側面', 0.7, 0], ['圓頂室_木地板', 0.55, 0], ['圓頂室_內牆', 0.7, 0]];
const CUT = /^(圓頂_|骨架_|鼓座_|圓頂室_內牆)/;       // 人在圓頂室裡的時候，鏡頭和人之間不畫的零件
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (u) => u * u * (3 - 2 * u);

export function inTerrace(mx, mz) {
  let inside = false;
  for (let i = 0, j = TERRACE.length - 1; i < TERRACE.length; j = i++) {
    const [xi, zi] = TERRACE[i], [xj, zj] = TERRACE[j];
    if ((zi > mz) !== (zj > mz) && mx < (xj - xi) * (mz - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export function setup({ THREE, station, model, plot, pivot, ui, player, camera }) {
  plot.updateWorldMatrix(true, true);
  model.updateWorldMatrix(true, true);
  const base = pivot.position.y;
  const H = { terrace: +(base - ORIGIN.y).toFixed(3), room: +(base - ORIGIN.y + ROOM.floor).toFixed(3) };
  // frame：跟著模型，裡面用模型座標
  const frame = new THREE.Group();
  frame.name = '補_光圈';
  frame.position.copy(model.position);
  frame.scale.copy(model.scale);
  pivot.add(frame);
  const own = [], geos = [];

  // ── 滑門：門板和門上的肋包一層放在圓頂中軸上的空群組，轉那個群組 ──
  const slider = new THREE.Group();
  slider.name = '補_滑門的轉軸';
  slider.position.set(AXIS[0], 0, AXIS[1]);
  frame.add(slider);
  const moved = [];
  const doorNode = model.getObjectByName('圓頂_滑門');
  if (doorNode) moved.push([doorNode, doorNode.parent]);
  let ribs = 0;
  const frameNode = model.getObjectByName('骨架_開口框與滑軌');
  if (frameNode) frameNode.traverse((o) => { if (o.isMesh && o.material && o.material.name === '骨架_外肋與接縫') { moved.push([o, o.parent]); ribs++; } });
  for (const [o] of moved) slider.attach(o);            // attach：換了上一層，零件在世界裡的位置不變

  // ── 燈：一開始壓暗 ──
  const lampOf = (name) => { let m = null; model.traverse((o) => { if (!m && o.isMesh && o.material && o.material.name === name) m = o.material; }); if (m) { m.userData.full16 = m.emissiveIntensity; } return m; };
  const lamps = { wall: lampOf('圓頂室_壁燈'), windows: lampOf('鼓座_亮窗'), string: lampOf('露台_串燈'), lens: lampOf('望遠鏡_物鏡') };
  // 圓頂內面、圓頂室內牆：開燈的時候自己帶一點暖光（原檔靠算圖的燈，這裡沒有那盞燈）
  const warm = [];
  const matOf = (name) => { let m = null; model.traverse((o) => { if (!m && o.isMesh && o.material && o.material.name === name) m = o.material; }); return m; };
  for (const [name, k] of [['圓頂_內面', WARM.dome], ['圓頂室_內牆', WARM.wall]]) {
    const m = matOf(name);
    if (m) { warm.push({ m, k, emissive: m.emissive.clone(), intensity: m.emissiveIntensity }); m.emissive.copy(m.color); m.emissiveIntensity = 0; }
  }
  // 夜裡會白成一片的大平面：顏色壓暗、調粗（露台的地磚和樓板側面；圓頂室的木地板和內牆被光子自己的光照得過亮）
  const toned = [];
  for (const [name, k, rough] of TONE) {
    const m = matOf(name);
    if (m) { toned.push({ m, color: m.color.clone(), roughness: m.roughness }); m.color.multiplyScalar(k); if (rough) m.roughness = rough; }
  }

  // ── 人在圓頂室裡：鏡頭和人之間的圓頂、鼓座不畫 ──
  const U = { clear: { value: 0 } };
  const patched = [];
  const cutMesh = (o) => {
    const mat = o.material;
    if (mat.userData.cut16) return;
    mat.userData.cut16 = true;
    patched.push([mat, { obc: mat.onBeforeCompile, key: mat.customProgramCacheKey }]);
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uRoofClear = U.clear;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vRoofW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoofW = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vRoofW;\nuniform float uRoofClear;')
        .replace('#include <color_fragment>', '#include <color_fragment>\nif (uRoofClear > 0.0 && distance(vRoofW, cameraPosition) < uRoofClear) discard;');
    };
    mat.customProgramCacheKey = () => 'roof16-cut';
    mat.needsUpdate = true;
  };
  model.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    for (let n = o; n && n !== model.parent; n = n.parent) if (CUT.test(n.name || '')) { cutMesh(o); return; }
  });
  slider.traverse((o) => { if (o.isMesh && o.material) cutMesh(o); });      // 滑門和門上的肋已經搬到轉軸底下，另外補

  // ── 光圈和光柱 ──
  const ringMat = new THREE.MeshBasicMaterial({ color: AMBER });
  ringMat.name = '補_光圈';
  const beamMat = new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });
  beamMat.name = '補_光柱';
  own.push(ringMat, beamMat);
  const ringAt = (at, y, r, tube, beamR, tall) => {
    const g = new THREE.TorusGeometry(r, tube, 8, 40), ring = new THREE.Mesh(g, ringMat);
    ring.rotation.x = Math.PI / 2;
    const group = new THREE.Group();
    group.name = '補_光圈';
    group.position.set(at[0], y, at[1]);
    group.add(ring);
    geos.push(g);
    if (tall) {
      const c = new THREE.CylinderGeometry(beamR, beamR, 1, 24, 1, true), beam = new THREE.Mesh(c, beamMat);
      c.translate(0, 0.5, 0);
      beam.scale.y = tall;
      group.add(beam);
      group.userData.beam = beam;
      geos.push(c);
    }
    frame.add(group);
    return group;
  };
  const rings = {
    enter: ringAt(ENTER.ring, 0.08, ENTER.r - 0.12, 0.07, ENTER.r - 0.12, 2.4),
    leave: ringAt(LEAVE.ring, ROOM.floor + 0.06, LEAVE.r - 0.09, 0.045, 0, 0),
    open: ringAt(SPOTS.open.at, ROOM.floor + 0.06, SPOTS.open.r - 0.1, 0.045, 0.12, 1.5),
    close: ringAt(SPOTS.close.at, ROOM.floor + 0.06, SPOTS.close.r - 0.1, 0.045, 0, 0),
  };

  let lit = false, opened = false, strung = false, done = false;
  let inside = false, ride = null, last = null, saved = null;
  let open = 0, glow = 0, sglow = 0, lens = 0, dwell = 0, standing = '';
  let told = false, toldIn = false, ins = 0, outs = 0, pulled = 0, carried = 0;
  const p = new THREE.Vector3(), v = new THREE.Vector3(), orb = new THREE.Vector3();
  const moveTo = (mx, mz) => { v.set(mx - ORIGIN.x, 0, mz - ORIGIN.z); plot.localToWorld(v); player.pos.x = v.x; player.pos.z = v.z; };
  const dist = (mx, mz, c) => Math.hypot(mx - c[0], mz - c[1]);
  const count = () => (lit ? 1 : 0) + (opened ? 1 : 0) + (strung ? 1 : 0);
  // 鏡頭擺到人的哪一邊：模型座標的方位角（從 +z 往 +x）換成世界裡的 yaw
  const yawOf = (deg) => {
    const a = plot.localToWorld(v.set(0, 0, 0)).clone(), b = plot.localToWorld(v.set(Math.sin(deg * D2R), 0, Math.cos(deg * D2R)));
    return Math.atan2(b.x - a.x, b.z - a.z);
  };
  const enterCamera = () => {
    if (!saved) saved = { dist: player.dist, pitch: player.pitch };
    player.dist = CAM.dist; player.pitch = CAM.pitch; player.yaw = yawOf(200);      // 鏡頭在左後上方，隔著人看向滑門
  };
  const leaveCamera = () => { if (saved) { player.dist = saved.dist; player.pitch = saved.pitch; saved = null; } U.clear.value = 0; };
  const release = () => { inside = false; ride = null; dwell = 0; standing = ''; leaveCamera(); };
  const finish = () => {
    if (done || count() < 3) return;
    done = true;
    ui.toast('天文台的燈都亮了：圓頂室、推開的滑門、露台的串燈，前景那支望遠鏡的物鏡也亮了', 5600);
  };
  const paint = (t) => {
    slider.rotation.y = -SLIDE * D2R * (1 - ease(open));
    const set = (m, k) => { if (m) m.emissiveIntensity = Math.min(m.userData.full16, CAP) * (DIM + (1 - DIM) * k); };
    set(lamps.wall, glow); set(lamps.windows, glow); set(lamps.string, sglow); set(lamps.lens, lens);
    for (const w of warm) w.m.emissiveIntensity = w.k * glow;
    beamMat.opacity = 0.24 + 0.08 * Math.sin(t * 2.6);
    rings.enter.visible = !inside && !ride;
    rings.leave.visible = rings.open.visible = rings.close.visible = inside && !ride;
    rings.open.userData.beam.visible = open < 0.999;
  };
  paint(0);

  return {
    total: 3,
    get count() { return count(); },
    get done() { return done; },
    get state() { return `${lit ? 1 : 0}${opened ? 1 : 0}${strung ? 1 : 0}`; },
    get inside() { return inside; },
    get riding() { return !!ride; },
    get open() { return +open.toFixed(3); },
    get slideDeg() { return +(slider.rotation.y / D2R).toFixed(2); },
    get standing() { return standing; },
    get ins() { return ins; },
    get outs() { return outs; },
    get pulled() { return pulled; },
    get carried() { return carried; },
    get clear() { return +U.clear.value.toFixed(2); },
    get lampLevels() {
      const f = (m) => (m ? +(m.emissiveIntensity / Math.min(m.userData.full16, CAP)).toFixed(2) : -1);
      return { wall: f(lamps.wall), windows: f(lamps.windows), string: f(lamps.string), lens: f(lamps.lens), warm: warm.length ? +warm[0].m.emissiveIntensity.toFixed(2) : -1 };
    },
    get ringsShown() { return [rings.enter.visible, rings.leave.visible, rings.open.visible, rings.close.visible, rings.open.userData.beam.visible]; },
    heights: H,
    parts: { door: !!doorNode, ribs, movedParts: moved.length, lamps: Object.values(lamps).filter(Boolean).length, warm: warm.length, toned: toned.length, cut: patched.length },
    origin: ORIGIN, axis: AXIS, room: ROOM, slide: SLIDE, enter: ENTER, leave: LEAVE, spots: SPOTS, string: STRING, cam: CAM, terrace: TERRACE,
    inTerrace,
    // 檢查用：滑門門板最下面那一圈現在在中軸的哪幾度（模型座標，當場算）
    doorAz() {
      if (!doorNode) return null;
      model.updateWorldMatrix(true, true);
      const inv = model.matrixWorld.clone().invert(), m = new THREE.Matrix4(), q = new THREE.Vector3();
      let a0 = Infinity, a1 = -Infinity;
      doorNode.traverse((o) => {
        if (!o.isMesh) return;
        const a = o.geometry.getAttribute('position');
        m.multiplyMatrices(inv, o.matrixWorld);
        for (let i = 0; i < a.count; i++) {
          q.fromBufferAttribute(a, i).applyMatrix4(m);
          if (q.y > 2.9) continue;
          const d = Math.atan2(q.x - AXIS[0], q.z - AXIS[1]) / D2R;
          if (d < a0) a0 = d; if (d > a1) a1 = d;
        }
      });
      return [+a0.toFixed(1), +a1.toFixed(1)];
    },
    // 檢查用：鏡頭現在離人多遠、在圓頂外面還是裡面（離中軸多遠）
    camInfo() {
      const c = station.toLocal(camera.position).clone();
      return { toOrb: +camera.position.distanceTo(orb.set(player.pos.x, player.y + 1.25, player.pos.z)).toFixed(2), fromAxis: +Math.hypot(c.x + ORIGIN.x - AXIS[0], c.z + ORIGIN.z - AXIS[1]).toFixed(2), y: +camera.position.y.toFixed(2) };
    },

    // 腳下多高：圓頂室在露台的正上方（鼓座裡面），所以要記住人在不在圓頂室裡——只有被門口的光圈帶進去才算
    heightAt(lx, lz) {
      if (ride) return ride.y;
      if (inside) return H.room;
      return inTerrace(lx + ORIGIN.x, lz + ORIGIN.z) ? H.terrace : 0;
    },

    onInteract() {
      if (done) return '天文台的燈都亮了。圓頂室裡站在兩圈光上可以把滑門再關上、再推開；要進去，走圓頂左前方門口那一圈光。';
      const todo = [];
      if (!lit) todo.push('走進圓頂左前方、門口那一圈琥珀色的光，進圓頂室開燈');
      if (!opened) todo.push('圓頂室的地板上，站在立著光柱的那一圈，滑門會沿著軌道滑開');
      if (!strung) todo.push('露台上三個小花台前面那一排串燈，走到旁邊就亮');
      return `綠屋頂天文台：銀色的圓頂、圓頂裡一支銅望遠鏡，露台上五個人圍著一支三腳架上的望遠鏡看星星。現在還沒開（${count()} / 3）：${todo.join('；')}。`;
    },

    update(dt, t) {
      p.copy(station.toLocal(player.pos));
      let mx = p.x + ORIGIN.x, mz = p.z + ORIGIN.z;
      const jumped = last && Math.hypot(mx - last[0], mz - last[1]) > 7;       // 被搬走了（搭車、站單、換站）
      if ((inside || ride) && (player.locked || jumped)) { release(); carried++; }
      else if (ride) {
        // 進去：先平平地穿過門，再升上地板；出來是同一條路倒著走
        ride.u = Math.min(1, ride.u + dt / RIDE_T);
        const w = ride.up ? ride.u : 1 - ride.u;
        const eh = ease(clamp(w / 0.6, 0, 1)), ev = ease(clamp((w - 0.35) / 0.65, 0, 1));
        mx = ride.lo[0] + (ride.hi[0] - ride.lo[0]) * eh; mz = ride.lo[1] + (ride.hi[1] - ride.lo[1]) * eh;
        ride.y = H.terrace + (H.room - H.terrace) * ev;
        moveTo(mx, mz);
        if (ride.u >= 1) {
          const up = ride.up;
          ride = null;
          if (up) {
            inside = true; ins++;
            if (!lit) { lit = true; finish(); }
            if (!toldIn) { toldIn = true; ui.toast('圓頂室的燈亮了。地板上有兩圈光：站在立著光柱的那一圈，滑門會沿著軌道滑開；站在另一圈會關回去', 6400); }
          } else { inside = false; outs++; leaveCamera(); }
        }
      } else if (inside) {
        // 圓頂室很小（半徑 2.3 m），人的腳步放慢；走不出牆、走不進墩柱
        if (last) { mx = last[0] + (mx - last[0]) * ROOM.slow; mz = last[1] + (mz - last[1]) * ROOM.slow; }
        let fixed = false;
        const r = dist(mx, mz, AXIS);
        if (r > ROOM.walk) { const k = (ROOM.walk - 0.02) / r; mx = AXIS[0] + (mx - AXIS[0]) * k; mz = AXIS[1] + (mz - AXIS[1]) * k; fixed = true; }
        const pr = dist(mx, mz, ROOM.pier);
        if (pr < ROOM.pierR) { const k = (ROOM.pierR + 0.02) / Math.max(pr, 0.001); mx = ROOM.pier[0] + (pr < 0.001 ? ROOM.pierR : (mx - ROOM.pier[0]) * k); mz = ROOM.pier[1] + (mz - ROOM.pier[1]) * k; fixed = true; }
        if (fixed) pulled++;
        moveTo(mx, mz);
        if (dist(mx, mz, LEAVE.ring) < LEAVE.r) { ride = { lo: LEAVE.land, hi: [mx, mz], up: false, u: 0, y: H.room }; dwell = 0; standing = ''; }
        else {
          const on = dist(mx, mz, SPOTS.open.at) < SPOTS.open.r ? 'open' : dist(mx, mz, SPOTS.close.at) < SPOTS.close.r ? 'close' : '';
          dwell = on && on === standing ? dwell + dt : 0;
          standing = on;
          if (on && dwell >= DOOR.dwell) {
            open = clamp(open + (on === 'open' ? 1 : -1) * dt / DOOR.time, 0, 1);
            if (open >= 1 && !opened) {
              opened = true;
              ui.toast(strung ? '滑門推開了，圓頂裡的暖光照出來' : '滑門推開了，圓頂裡的暖光照出來。露台上花台前面那一排串燈還沒亮：走回門口那一圈光出去', 5600);
              finish();
            }
          }
        }
      } else {
        if (dist(mx, mz, ENTER.ring) < ENTER.r) { ride = { lo: [mx, mz], hi: ENTER.into, up: true, u: 0, y: H.terrace }; enterCamera(); }
        else {
          if (!strung && mx > STRING.x0 - STRING.near && mx < STRING.x1 + STRING.near && Math.abs(mz - STRING.z) < STRING.near
            && Math.hypot(mx - clamp(mx, STRING.x0, STRING.x1), mz - STRING.z) < STRING.near) {
            strung = true;
            ui.toast(`串燈亮了（${STRING.bulbs} 顆）`, 3200);
            finish();
          }
          if (!told && !done && Math.hypot(p.x, p.z) < 22) {
            told = true;
            ui.toast('綠屋頂天文台還沒開：圓頂的滑門關著、燈暗著。圓頂左前方的門口有一圈琥珀色的光，走進去', 6400);
          }
        }
      }
      last = [mx, mz];

      const k = (cur, to, sec) => cur + clamp(to - cur, -dt / sec, dt / sec);
      glow = k(glow, lit ? 1 : 0, 0.9);
      sglow = k(sglow, strung ? 1 : 0, 0.9);
      lens = k(lens, done ? 1 : 0, 1.2);
      // 鏡頭和人之間的圓頂不畫：進門以後才開（還在露台上那一段不用）
      const within = inside || (ride && (ride.up ? ride.u : 1 - ride.u) > 0.3);
      U.clear.value = within ? Math.max(0, camera.position.distanceTo(orb.set(player.pos.x, player.y + 1.25, player.pos.z)) - CAM.keep) : 0;
      paint(t);
    },

    dispose() {
      release();
      // 改過的要還回去：滑門放回原來那一層、燈、材質
      slider.rotation.y = 0; slider.updateWorldMatrix(true, true);
      for (const [o, home] of moved) home.attach(o);
      for (const m of Object.values(lamps)) if (m) { m.emissiveIntensity = m.userData.full16; delete m.userData.full16; }
      for (const w of warm) { w.m.emissive.copy(w.emissive); w.m.emissiveIntensity = w.intensity; }
      for (const q of toned) { q.m.color.copy(q.color); q.m.roughness = q.roughness; }
      for (const [m, old] of patched) { m.onBeforeCompile = old.obc; m.customProgramCacheKey = old.key; delete m.userData.cut16; m.needsUpdate = true; }
      pivot.remove(frame);
      for (const g of geos) g.dispose();
      for (const m of own) m.dispose();
    },
  };
}
