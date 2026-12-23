// 科技工坊的玩法檢查：窗有沒有照六面牆分好（每面幾扇對不對）、從正面直直走到門口不會亮任何一面、
// 繞一圈六面一面一面亮（走到範圍外面不亮）、六面都亮天窗才亮、走進門口的光圈被托上綠屋頂（往上 → 平移 → 放下）、
// 屋頂上走不出屋簷、走進玻璃圓頂（地板高 0.3 m）圓頂亮、望遠鏡會轉、七件都做完太陽能板亮、
// 回屋頂的光圈被放回地面；再上去一次以後被搬走就回到地面。
// 這裡的座標都用模型座標（跟 station.js 一樣）；L() 換成建地座標：建地 = 模型 − ORIGIN。
import { join } from 'node:path';

const ORIGIN = { x: 0, z: -0.5 };
const L = (m) => [m[0] - ORIGIN.x, m[1] - ORIGIN.z];

export async function check({ page, shots, problems, id }) {
  const view = (from, to, pitch, dist) => page.evaluate(({ id, from, to, pitch, dist }) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    const a = s.plot.localToWorld(new V(from[0], 0, from[1])), b = s.plot.localToWorld(new V(to[0], 0, to[1]));
    w.player.place({ x: a.x, z: a.z }, b);
    w.player.pitch = pitch; w.player.dist = dist; w.player.snapCamera();
    if (window.__ph) window.__ph.here = null;
  }, { id, from: L(from), to: L(to), pitch, dist });
  // 人不動，只轉鏡頭（人在屋頂上的時候用這個：用 place 搬人會被當成「被搬走」）
  const look = (to, pitch, dist) => page.evaluate(({ id, to, pitch, dist }) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    const b = s.plot.localToWorld(new V(to[0], 0, to[1]));
    w.player.yaw = Math.atan2(w.player.pos.x - b.x, w.player.pos.z - b.z);
    if (pitch != null) w.player.pitch = pitch;
    if (dist != null) w.player.dist = dist;
    w.player.snapCamera();
  }, { id, to: L(to), pitch, dist });
  const shot = async (name, wait = 1100) => {
    await page.waitForTimeout(wait);
    await page.evaluate(() => window.__world.player.snapCamera());
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(shots, `${id}_玩法_${name}.jpg`), type: 'jpeg', quality: 80 });
  };
  // 自由鏡頭（玩的人走不到的位置）：pos、target 是模型座標 [x, 離地多高, z]
  const free = async (name, pos, target, wait = 900) => {
    await page.evaluate(({ id, pos, target }) => {
      const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
      const a = s.plot.localToWorld(new V(pos[0], 0, pos[2])), b = s.plot.localToWorld(new V(target[0], 0, target[2]));
      w.player.locked = true;
      window.__free = () => { w.camera.position.set(a.x, pos[1], a.z); w.camera.lookAt(b.x, target[1], b.z); };
      window.__free();
    }, { id, pos: [L([pos[0], pos[2]])[0], pos[1], L([pos[0], pos[2]])[1]], target: [L([target[0], target[2]])[0], target[1], L([target[0], target[2]])[1]] });
    await page.waitForTimeout(wait);
    await page.evaluate(() => window.__free());
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(shots, `${id}_玩法_${name}.jpg`), type: 'jpeg', quality: 80 });
    await page.evaluate(() => { const w = window.__world; w.player.locked = false; w.player.snapCamera(); });
  };
  const waitFor = (fn, ms = 40000) => page.waitForFunction(fn, id, { timeout: ms }).then(() => true, () => false);

  // 一開始：還沒開燈
  await view([0, 26], [0, 0], 0.12, 11);            // 再退鏡頭會進到月台的雨棚裡
  await shot('還沒開燈_正面', 900);
  await free('還沒開燈_從左前方高處看', [-30, 22, 30], [-3, 7, 0]);

  await page.evaluate(({ id, O }) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, V = w.camera.position.constructor;
    const T = window.__ph = { here: null, seen: [m.state], ride: [] };
    T.watch = setInterval(() => {
      if (T.seen[T.seen.length - 1] !== m.state) T.seen.push(m.state);
      if (m.riding) {
        const l = s.toLocal(w.player.pos);
        T.ride.push({ up: m.rideUp, phase: m.phase, x: +(l.x + O.x).toFixed(2), z: +(l.z + O.z).toFixed(2), y: +w.player.y.toFixed(2), ball: +w.player.group.position.y.toFixed(2) });
      }
    }, 60);
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    // 這裡的 x、z 都是模型座標
    T.step = async (x, z) => {
      const p = s.plot.localToWorld(new V(x - O.x, 0, z - O.z));
      w.player.pos.set(p.x, 0, p.z);
      await frame();
    };
    T.pos = () => { const l = s.toLocal(w.player.pos); return [+(l.x + O.x).toFixed(2), +(l.z + O.z).toFixed(2)]; };
    T.go = async (x, z, each = 1.5) => {
      const a = T.here || [x, z], n = Math.max(1, Math.round(Math.hypot(x - a[0], z - a[1]) / each));
      for (let i = 1; i <= n; i++) { const u = i / n; await T.step(a[0] + (x - a[0]) * u, a[1] + (z - a[1]) * u); if (m.riding) break; }
      T.here = T.pos();
    };
    T.wait = (ms) => new Promise((r) => setTimeout(r, ms));
    T.landed = async () => { for (let i = 0; i < 1200 && m.riding; i++) await T.wait(50); await T.wait(250); T.here = T.pos(); };
    T.y = async () => {
      let last = w.player.y;
      for (let i = 0; i < 30; i++) { await T.wait(100); const now = w.player.y; if (Math.abs(now - last) < 0.004) break; last = now; }
      return +w.player.y.toFixed(2);
    };
    T.hereId = () => w.stations.here?.id || null;
    T.snap = () => ({ pos: T.pos(), level: m.level, riding: m.riding, state: m.state, count: m.count, done: m.done, armed: m.armed, ups: m.ups, downs: m.downs, carried: m.carried, faces: m.faceLevels, lamps: m.lampLevels, rings: m.ringsShown, dist: +w.player.dist.toFixed(2), pitch: +w.player.pitch.toFixed(2), here: T.hereId() });
    T.rideSum = (up) => {
      const a = T.ride.filter((q) => q.up === up);
      const ph = (k) => a.filter((q) => q.phase === k);
      const mm = (list, key) => (list.length ? [Math.min(...list.map((q) => q[key])), Math.max(...list.map((q) => q[key]))] : null);
      return { samples: a.length, phases: [ph(0).length, ph(1).length, ph(2).length], y: mm(a, 'y'), moveY: mm(ph(1), 'y'), x: mm(a, 'x'), z: mm(a, 'z'), lag: a.length ? +Math.max(...a.map((q) => Math.abs(q.y - q.ball))).toFixed(2) : null };
    };
  }, { id, O: ORIGIN });

  const full = page.viewportSize();
  const small = () => page.setViewportSize({ width: 400, height: 225 });
  await small();

  // ── 一：零件、一開始的樣子、地面；從正面直直走到門口附近，什麼都不該亮 ──
  const first = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = { total: m.total, parts: m.parts, heights: m.heights, measure: m.measure(), state0: m.state, level0: m.level, faces0: m.faceLevels, lamps0: m.lampLevels, rings0: m.ringsShown, padR: m.padR };
    r.spots = {
      liftOnRoof: m.onRoof(...m.lift.ground), landOnRoof: m.onRoof(...m.lift.roof), landY: m.roofY(...m.lift.roof), domeIn: m.inDome(...m.dome.c), domeOnRoof: m.onRoof(...m.dome.c), domeY: m.roofY(...m.dome.c),
      zonesOnRoof: m.faces.map((f) => m.onRoof((f.zone[0] + f.zone[1]) / 2, (f.zone[2] + f.zone[3]) / 2)),
      liftInZone: m.faces.map((f) => Math.hypot(Math.max(f.zone[0] - m.lift.ground[0], 0, m.lift.ground[0] - f.zone[1]), Math.max(f.zone[2] - m.lift.ground[1], 0, m.lift.ground[1] - f.zone[3])) < m.lift.r + 0.3),
    };
    await T.step(0, 21); T.here = T.pos();
    r.entry = { y: await T.y(), here: T.hereId() };
    await T.go(0, 7.2); await T.wait(300);
    r.straight = { state: m.state, y: await T.y(), riding: m.riding, pos: T.pos() };
    // 地台外面：本來走到 (24, 0)，第 19 班在隔壁第 22 格放了曉光號以後，那裡變成它的地台（高 0.24、算它的站）。
    // 改走到 (10, 23)：離自己的中心 25.1 m（地台外面、還算這一站），離曉光號的中心 30.4 m（它管到 28 m，不算它的站）。
    await T.go(10, 23); r.offPad = { y: await T.y(), here: T.hereId(), state: m.state };
    await T.go(8.5, 9); await T.wait(200);
    r.before = T.snap();
    return r;
  }, id);

  // ── 二：繞一圈，六面一面一面亮 ──
  const second = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = { steps: [] };
    const mark = (name) => r.steps.push({ name, state: m.state, count: m.count });
    await T.go(8.5, 7.2); mark('主棟正面_範圍外');                 // 離範圍還有 0.7 m：不該亮
    await T.go(8.5, 4); mark('主棟正面');
    await T.wait(1300); r.one = { faces: m.faceLevels, lamps: m.lampLevels, rings: m.ringsShown };
    await T.go(17.5, 4); mark('右端_範圍外');
    await T.go(17.5, -4.5); mark('右端');
    await T.wait(1200);
    return r;
  }, id);
  await page.setViewportSize(full);
  await free('亮了兩面_主棟正面和右端_從右前方看', [30, 12, 22], [4, 6, -3]);
  await small();
  Object.assign(second, await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = { steps2: [] };
    const mark = (name) => r.steps2.push({ name, state: m.state, count: m.count });
    await T.go(17.5, -12.8); mark('背面_範圍外');
    await T.go(0, -12.8); mark('背面');
    await T.go(-17.5, -12.8); mark('左側_範圍外');
    await T.go(-17.5, -0.2); mark('左側');
    await T.go(-17.5, 11.8); mark('左翼正面_範圍外');
    await T.go(-9.4, 11.8); mark('左翼正面');
    await T.wait(600); r.five = { lamps: m.lampLevels, state: m.state };
    await T.go(-3, 11.8); mark('左翼內側_範圍外');
    await T.go(-3, 5.8); mark('左翼內側');
    await T.wait(1700);
    r.six = T.snap(); r.seen = T.seen.slice(); r.y = await T.y();
    return r;
  }, id));
  await page.setViewportSize(full);
  await free('六面都亮了_正面', [3, 9, 38], [0, 6, 0]);
  await free('六面都亮了_從後面高處看', [14, 26, -34], [0, 6, -4]);

  // ── 三：走進門口的光圈，被托上綠屋頂（這一段用大畫面，半路拍一張）──
  await look([0, -3], 0.25, 14);
  const third = {};
  third.start = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    await T.go(...m.lift.ground, 0.5);
    return { riding: m.riding, up: m.rideUp, dist: +w.player.dist.toFixed(2), pitch: +w.player.pitch.toFixed(2), level: m.level };
  }, id);
  third.sawRise = await waitFor((id) => { const w = window.__world, m = w.stations.byId.get(id).module; return m.riding && (m.phase > 0 || w.player.y > 5); }, 20000);
  await page.screenshot({ path: join(shots, `${id}_玩法_被托上去_半路.jpg`), type: 'jpeg', quality: 80 });
  Object.assign(third, await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = {};
    await T.landed();
    r.after = { ...T.snap(), y: await T.y() };
    r.sum = T.rideSum(true);
    await T.wait(1500);
    r.stay = { riding: m.riding, level: m.level, armed: m.armed };
    return r;
  }, id));
  await look([-9.4, 3.9], 0.38, 13);
  await shot('到綠屋頂了_往玻璃圓頂看', 500);
  await small();

  // ── 四：屋頂上——走不出屋簷、走進玻璃圓頂 ──
  const fourth = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = {};
    let p0 = m.pulled;
    await T.go(10, -5.2); await T.go(16, -5.2, 1.0); r.east = { pos: T.pos(), y: await T.y(), level: m.level, pulled: m.pulled - p0, here: T.hereId() };
    await T.go(5, -5.2); p0 = m.pulled; await T.go(5, 3, 1.0); r.front = { pos: T.pos(), level: m.level, pulled: m.pulled - p0 };
    await T.go(5, -4); await T.go(-9.4, -4); await T.go(-9.4, 0.2); r.wing = { pos: T.pos(), y: await T.y(), state: m.state, level: m.level };   // 離圓頂中心 3.7 m：還在綠屋頂上
    await T.go(-9.4, 1.5); r.domeEdge = { y: await T.y(), state: m.state };            // 離中心 2.4 m：踩上圓頂的地板了，還沒亮
    await T.go(-9.4, 3.0); r.dome = { state: m.state, count: m.count, done: m.done, y: await T.y() };
    const t0 = m.scopeTurn;
    await T.wait(2800);
    r.lit = T.snap(); r.turn = [t0, m.scopeTurn]; r.scope = m.measure().scope;
    return r;
  }, id);
  await page.setViewportSize(full);
  await look([-9.4, 12], 0.3, 9);
  await shot('走進玻璃圓頂_燈亮了', 600);
  await small();
  Object.assign(fourth, await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = {};
    let p0 = m.pulled;
    await T.go(-9.4, 7.4); await T.go(-9.4, 10, 1.0); r.wingFront = { pos: T.pos(), level: m.level, pulled: m.pulled - p0, y: await T.y() };
    p0 = m.pulled; await T.go(-3, 7.2, 1.0); r.wingInner = { pos: T.pos(), level: m.level, pulled: m.pulled - p0 };
    await T.go(-6, -3); await T.go(-3.5, -5.2);
    r.beforeDown = T.snap(); r.seen = T.seen.slice();
    return r;
  }, id));
  await page.setViewportSize(full);
  await free('都亮了_正面', [3, 9, 38], [0, 6, 0]);
  await free('都亮了_定稿圖那個方向', [-34, 20, 30], [-2, 7, 0]);
  await free('都亮了_從屋頂上方看', [6, 30, 14], [-1, 11, -1]);
  await small();

  // ── 五：走回屋頂的光圈，被放回地面 ──
  const fifth = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = {};
    await T.go(...m.lift.roof, 0.5);
    r.ridingDown = { riding: m.riding, up: m.rideUp };
    await T.landed();
    r.down = { ...T.snap(), y: await T.y() };
    r.sum = T.rideSum(false);
    await T.wait(1500);
    r.stay = { riding: m.riding, level: m.level };
    return r;
  }, id);

  // ── 六：再上去一次，在屋頂上被搬走（站單、搭車）就回到地面 ──
  const sixth = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph, V = w.camera.position.constructor;
    const r = {};
    await T.go(0, 6.2); await T.go(...m.lift.ground, 0.5);
    r.ridingUp = m.riding && m.rideUp;
    await T.landed();
    await T.go(4, -6);
    r.again = { ...T.snap(), y: await T.y() };
    const far = s.plot.localToWorld(new V(0, 0, 70));
    w.player.place({ x: far.x, z: far.z }, s.plot.localToWorld(new V(0, 0, 0)));
    await T.wait(700);
    r.moved = { ...T.snap(), y: await T.y() };
    clearInterval(T.watch);
    return r;
  }, id);
  await page.setViewportSize(full);

  // ── 判斷 ──
  const r = { first, second, third, fourth, fifth, sixth };
  const P = (ok, msg) => { if (!ok) problems.push(`[${id}] ${msg}`); };
  const near = (a, b, e) => typeof a === 'number' && Math.abs(a - b) <= e;
  const at = (p, c, e) => Array.isArray(p) && Math.hypot(p[0] - c[0], p[1] - c[1]) <= e;
  const PADY = 0.24, ROOF = 11.44, DOMEF = 11.74, TOP = 12.84, G = [0, 2.4], RF = [0, -5.2];
  const WANT = [108, 108, 144, 60, 288, 180];          // 每面牆的窗 × 12 個三角形（9、9、12、5、24、15 扇）

  P(first.total === 7, `一共幾件事不對：${first.total}`);
  P(first.parts.windowTris === 888 && JSON.stringify(first.parts.faceTris) === JSON.stringify(WANT), `窗沒有照六面牆分好：${JSON.stringify(first.parts)}`);
  P(first.parts.entryTris > 0 && first.parts.doorTris[2] > 0 && first.parts.doorTris[3] > 0 && first.parts.doorTris[2] + first.parts.doorTris[3] === first.parts.entryTris, `入口玻璃沒有分到主棟正面和右端：${JSON.stringify(first.parts.doorTris)}`);
  P(first.parts.glass && first.parts.entry && first.parts.lamps === 4 && first.parts.toned === 6 && first.parts.scope, `零件或材質沒接上：${JSON.stringify(first.parts)}`);
  P(near(first.heights.pad, PADY, 0.01) && near(first.heights.roof, ROOF, 0.01) && near(first.heights.dome, DOMEF, 0.01) && near(first.heights.top, TOP, 0.01), `高度不對：${JSON.stringify(first.heights)}`);
  const ms = first.measure;
  P(ms.roof && near(ms.roof[4], 11.2, 0.06), `綠屋頂的頂面不在 11.2 m：${JSON.stringify(ms.roof)}`);
  P(ms.domeFloor && near((ms.domeFloor[0] + ms.domeFloor[3]) / 2, -9.4, 0.15) && near((ms.domeFloor[2] + ms.domeFloor[5]) / 2, 3.9, 0.15) && near((ms.domeFloor[3] - ms.domeFloor[0]) / 2, 3.1, 0.15) && near(ms.domeFloor[4], 11.5, 0.06), `圓頂地板的位置跟寫的不一樣：${JSON.stringify(ms.domeFloor)}`);
  P(ms.skylight && ms.skylight[4] < 12.0 && ms.steps && ms.steps[5] < G[1] - 1.0, `天窗比托的高度高、或門口光圈壓在台階上：${JSON.stringify({ sky: ms.skylight, steps: ms.steps })}`);
  P(first.state0 === '0000000' && first.level0 === 0 && first.faces0.every((k) => k === 0) && Object.values(first.lamps0).every((k) => k === 0), `一開始不是全暗：${JSON.stringify({ s: first.state0, f: first.faces0, l: first.lamps0 })}`);
  P(JSON.stringify(first.rings0) === JSON.stringify([true, false, true, true, true, true, true, true]), `一開始光圈顯示不對：${JSON.stringify(first.rings0)}`);
  const sp = first.spots;
  P(!sp.liftOnRoof && sp.landOnRoof && near(sp.landY, 11.2, 0.001) && sp.domeIn && sp.domeOnRoof && near(sp.domeY, 11.5, 0.001) && sp.zonesOnRoof.every((b) => !b) && sp.liftInZone.every((b) => !b), `光圈、落點、圓頂、六面的範圍擺的位置不對：${JSON.stringify(sp)}`);
  P(near(first.entry.y, 0, 0.03) && first.entry.here === id, `站前的地面不對：${JSON.stringify(first.entry)}`);
  P(first.straight.state === '0000000' && !first.straight.riding && near(first.straight.y, PADY, 0.03), `從正面直直走到門口附近就亮了、或被托走了：${JSON.stringify(first.straight)}`);
  P(near(first.offPad.y, 0, 0.03) && first.offPad.here === id && first.offPad.state === '0000000', `地台外面的地面不對：${JSON.stringify(first.offPad)}`);
  P(first.before.state === '0000000' && first.before.level === 0, `開始繞之前就有東西亮了：${JSON.stringify(first.before)}`);

  const steps = [...second.steps, ...second.steps2];
  const want = { 主棟正面_範圍外: '0000000', 主棟正面: '0010000', 右端_範圍外: '0010000', 右端: '0011000', 背面_範圍外: '0011000', 背面: '0011100', 左側_範圍外: '0011100', 左側: '0011110', 左翼正面_範圍外: '0011110', 左翼正面: '1011110', 左翼內側_範圍外: '1011110', 左翼內側: '1111110' };
  for (const st of steps) P(st.state === want[st.name], `走到「${st.name}」的時候狀態是 ${st.state}，應該是 ${want[st.name]}`);
  P(steps.length === 12, `繞一圈少記了幾步：${steps.length}`);
  P(JSON.stringify(second.one.faces) === JSON.stringify([0, 0, 1, 0, 0, 0]) && second.one.lamps.skylight === 0 && second.one.rings[4] === false && second.one.rings[2] === true, `只亮一面的時候不對：${JSON.stringify(second.one)}`);
  P(second.five.lamps.skylight === 0, `才亮五面天窗就亮了：${JSON.stringify(second.five)}`);
  P(second.six.state === '1111110' && second.six.faces.every((k) => near(k, 1, 0.01)) && near(second.six.lamps.skylight, 1, 0.01) && second.six.lamps.dome === 0 && second.six.lamps.solar === 0 && !second.six.done, `六面都亮以後不對：${JSON.stringify(second.six)}`);
  P(JSON.stringify(second.six.rings) === JSON.stringify([true, false, false, false, false, false, false, false]), `六面都亮以後地上的小光圈沒收：${JSON.stringify(second.six.rings)}`);
  P(JSON.stringify(second.seen) === JSON.stringify(['0000000', '0010000', '0011000', '0011100', '0011110', '1011110', '1111110']), `亮的順序不對：${JSON.stringify(second.seen)}`);

  P(third.start.riding && third.start.up === true && near(third.start.dist, 14, 0.01) && near(third.start.pitch, 0.38, 0.01), `走進門口的光圈沒有被托起來、或鏡頭沒有換：${JSON.stringify(third.start)}`);
  P(third.sawRise, '沒看到人被托到半空');
  P(third.after.level === 1 && !third.after.riding && at(third.after.pos, RF, 0.1) && near(third.after.y, ROOF, 0.05) && third.after.ups === 1 && third.after.here === id, `沒有被放到屋頂的落點：${JSON.stringify(third.after)}`);
  P(JSON.stringify(third.after.rings) === JSON.stringify([false, true, false, false, false, false, false, false]), `到屋頂以後光圈顯示不對：${JSON.stringify(third.after.rings)}`);
  const su = third.sum;
  P(su.samples >= 6 && su.phases.every((n) => n >= 1) && su.y[1] <= TOP + 0.02 && su.moveY && near(su.moveY[0], TOP, 0.03) && near(su.moveY[1], TOP, 0.03) && near(su.x[0], 0, 0.05) && near(su.x[1], 0, 0.05) && su.z[0] >= RF[1] - 0.05 && su.z[1] <= G[1] + 0.05 && su.lag <= 0.02, `托上去的路不對：${JSON.stringify(su)}`);
  P(!third.stay.riding && third.stay.level === 1, `放到屋頂以後站著不動又被帶走了：${JSON.stringify(third.stay)}`);

  P(fourth.east.pulled > 0 && fourth.east.pos[0] <= 13.41 && near(fourth.east.pos[1], -5.2, 0.05) && near(fourth.east.y, ROOF, 0.05) && fourth.east.level === 1 && fourth.east.here === id, `屋頂右邊走得出去：${JSON.stringify(fourth.east)}`);
  P(fourth.front.pulled > 0 && fourth.front.pos[1] <= -0.39 && fourth.front.level === 1, `主棟屋頂的前緣走得出去：${JSON.stringify(fourth.front)}`);
  P(near(fourth.wing.y, ROOF, 0.05) && fourth.wing.state === '1111110' && fourth.wing.level === 1, `走上左翼的屋頂不對：${JSON.stringify(fourth.wing)}`);
  P(near(fourth.domeEdge.y, DOMEF, 0.05) && fourth.domeEdge.state === '1111110', `踩上圓頂的地板不對（還不該亮）：${JSON.stringify(fourth.domeEdge)}`);
  P(fourth.dome.state === '1111111' && fourth.dome.count === 7 && fourth.dome.done && near(fourth.dome.y, DOMEF, 0.05), `走進圓頂沒有亮：${JSON.stringify(fourth.dome)}`);
  P(near(fourth.lit.lamps.dome, 1, 0.01) && near(fourth.lit.lamps.floor, 1, 0.01) && near(fourth.lit.lamps.solar, 1, 0.01) && near(fourth.lit.lamps.skylight, 1, 0.01), `圓頂、太陽能板的燈沒有全亮：${JSON.stringify(fourth.lit.lamps)}`);
  P(fourth.turn[0] !== fourth.turn[1] && fourth.scope && near((fourth.scope[0] + fourth.scope[3]) / 2, -9.4, 1.2) && near((fourth.scope[2] + fourth.scope[5]) / 2, 3.9, 1.2), `望遠鏡沒有轉、或轉出圓頂了：${JSON.stringify({ turn: fourth.turn, scope: fourth.scope })}`);
  P(fourth.wingFront.pulled > 0 && fourth.wingFront.pos[1] <= 7.61 && fourth.wingFront.level === 1 && near(fourth.wingFront.y, ROOF, 0.05), `左翼屋頂的前緣走得出去：${JSON.stringify(fourth.wingFront)}`);
  P(fourth.wingInner.pulled > 0 && fourth.wingInner.pos[0] <= -5.39 && fourth.wingInner.level === 1, `左翼屋頂靠內院的那一邊走得出去：${JSON.stringify(fourth.wingInner)}`);
  P(JSON.stringify(fourth.seen) === JSON.stringify(['0000000', '0010000', '0011000', '0011100', '0011110', '1011110', '1111110', '1111111']), `整個順序不對：${JSON.stringify(fourth.seen)}`);
  P(fourth.beforeDown.level === 1 && fourth.beforeDown.armed, `走回光圈之前的狀態不對：${JSON.stringify(fourth.beforeDown)}`);

  P(fifth.ridingDown.riding && fifth.ridingDown.up === false, `走回屋頂的光圈沒有被帶走：${JSON.stringify(fifth.ridingDown)}`);
  P(fifth.down.level === 0 && !fifth.down.riding && at(fifth.down.pos, G, 0.1) && near(fifth.down.y, PADY, 0.05) && fifth.down.downs === 1 && fifth.down.state === '1111111', `沒有被放回門口：${JSON.stringify(fifth.down)}`);
  P(near(fifth.down.dist, 14, 0.01) && near(fifth.down.pitch, 0.25, 0.01), `回到地面以後鏡頭沒有還原（上去之前是 14／0.25）：${JSON.stringify({ d: fifth.down.dist, p: fifth.down.pitch })}`);
  const sd = fifth.sum;
  P(sd.samples >= 6 && sd.phases.every((n) => n >= 1) && sd.moveY && near(sd.moveY[0], TOP, 0.03) && sd.z[0] >= RF[1] - 0.05 && sd.z[1] <= G[1] + 0.05 && sd.lag <= 0.02, `放下來的路不對：${JSON.stringify(sd)}`);
  P(!fifth.stay.riding && fifth.stay.level === 0, `放到地面以後站著不動又被帶走了：${JSON.stringify(fifth.stay)}`);

  P(sixth.ridingUp && sixth.again.level === 1 && sixth.again.ups === 2 && near(sixth.again.y, ROOF, 0.05), `第二次沒有被托上去：${JSON.stringify(sixth.again)}`);
  P(sixth.moved.level === 0 && !sixth.moved.riding && sixth.moved.carried === 1 && near(sixth.moved.y, 0, 0.05), `在屋頂上被搬走以後沒有回到地面：${JSON.stringify(sixth.moved)}`);
  P(sixth.moved.state === '1111111' && sixth.moved.done && sixth.moved.faces.every((k) => near(k, 1, 0.01)) && near(sixth.moved.lamps.dome, 1, 0.01), `被搬走以後亮過的不見了：${JSON.stringify(sixth.moved)}`);

  return r;
}
