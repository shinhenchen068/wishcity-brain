// 星艦設計科技工坊的玩法檢查：吊車塔有沒有分成塔身和上半部、人走近吊車有沒有轉到正面把吊鉤放到地面、
// 走進地上的光圈被吊起來（吊起來 → 從建築左邊外面繞過去 → 放到左側翼的屋頂）、人有沒有貼著吊鉤、
// 屋頂上走不出去、拱頂走得到屋脊、掉到起降坪、三個圓各走進去就亮、三個都亮窗和燈槽亮、
// 回屋頂的光圈被放回地面；再上去一次以後被搬走就回到地面、吊車自己回到正面等。
// 這裡的座標都用模型座標（跟 station.js 一樣）；L() 換成建地座標：建地 = 模型 − ORIGIN。
import { join } from 'node:path';

const ORIGIN = { x: 0, z: -9.5 };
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

  // 人站在正面，等吊車轉過來、把吊鉤放到地面
  await view([0, 44], [0, 10], 0.1, 30);
  const cameDown = await waitFor((id) => window.__world.stations.byId.get(id).module.ready);
  await shot('還沒上去_正面_吊鉤放到地面了', 600);
  await view([-12, 40], [-24, 14], 0.1, 6);            // 人站到旁邊，不擋鏡頭
  await free('還沒上去_吊車和地上的光圈_從左前方看', [-40, 7, 40], [-24, 10, 15]);

  await page.evaluate(({ id, O }) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, V = w.camera.position.constructor;
    const T = window.__ph = { here: null, seen: [m.state], ride: [] };
    T.watch = setInterval(() => {
      if (T.seen[T.seen.length - 1] !== m.state) T.seen.push(m.state);
      // 被吊著的時候一路記：第幾段、轉到幾度、人在哪、人頂到吊鉤底差多少
      if (m.riding) {
        const l = s.toLocal(w.player.pos), h = m.hookAt();
        T.ride.push({ up: m.rideUp, phase: m.phase, theta: m.theta, x: +(l.x + O.x).toFixed(2), z: +(l.z + O.z).toFixed(2), y: +w.player.y.toFixed(2), off: +Math.hypot(l.x + O.x - h[0], l.z + O.z - h[2]).toFixed(2), gap: +(h[1] - (w.player.y + 1.67)).toFixed(2) });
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
    T.snap = () => ({ pos: T.pos(), level: m.level, riding: m.riding, state: m.state, count: m.count, theta: m.theta, drop: m.drop, ready: m.ready, armed: m.armed, ups: m.ups, downs: m.downs, carried: m.carried, hook: m.hookAt(), rings: m.ringsShown, dist: +w.player.dist.toFixed(2), pitch: +w.player.pitch.toFixed(2), here: T.hereId() });
    T.rideSum = (up) => {
      const a = T.ride.filter((q) => q.up === up);
      const ph = (k) => a.filter((q) => q.phase === k);
      const mm = (list, key) => (list.length ? [Math.min(...list.map((q) => q[key])), Math.max(...list.map((q) => q[key]))] : null);
      return { samples: a.length, phases: [ph(0).length, ph(1).length, ph(2).length], y: mm(a, 'y'), slewY: mm(ph(1), 'y'), x: mm(a, 'x'), z: mm(a, 'z'), theta: mm(a, 'theta'), off: mm(a, 'off'), gap: mm(a, 'gap') };
    };
  }, { id, O: ORIGIN });

  const full = page.viewportSize();
  const small = () => page.setViewportSize({ width: 400, height: 225 });
  await small();

  // ── 一：零件、一開始的樣子、地面 ──
  const first = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = { total: m.total, parts: m.parts, heights: m.heights, state0: m.state, level0: m.level, called: m.called, ready: m.ready, pose: [m.theta, m.drop], hook: m.hookAt(), crane: m.craneInfo(), lamps0: m.lampLevels, padGlow0: m.padGlow, rings0: m.ringsShown, dist0: +w.player.dist.toFixed(2), pitch0: +w.player.pitch.toFixed(2) };
    r.spots = { ground: m.spot.ground, roof: m.spot.roof, groundOnRoof: m.onRoof(...m.spot.ground), roofOnRoof: m.onRoof(...m.spot.roof), roofY: m.roofY(...m.spot.roof), circles: m.pad.circles.map((cx) => m.onRoof(cx, m.pad.cz)), crestY: m.roofY(0, 0), eaveY: +m.roofY(19.99, 0).toFixed(2), padY: m.roofY(0, -30) };
    // 入口光圈（建地前緣）：地面
    const hs = s.toLocal(s.hotspot); await T.step(hs.x, hs.z - 9.5); T.here = T.pos();
    r.entry = { y: await T.y(), here: T.hereId(), pos: T.pos() };
    // 走到大拉門前面、再穿過牆走到「屋頂落點的正下方」：人沒有被吊上去，還是地面
    await T.go(0, 22); r.door = { y: await T.y(), here: T.hereId() };
    await T.go(...m.spot.roof); await T.wait(500);
    r.under = { y: await T.y(), level: m.level, riding: m.riding, here: T.hereId() };
    // 最遠的兩個角（起降坪的後角、建築左邊外面吊鉤會經過的地方）腳下還算這一站
    await T.go(-23, -41); r.backCorner = { y: await T.y(), here: T.hereId() };
    await T.go(-32.9, 14, 2.5); r.leftOut = { y: await T.y(), here: T.hereId() };
    await T.go(-24, 27.5, 2.5); await T.wait(300);
    r.before = T.snap();
    return r;
  }, id);

  // ── 二：被吊上屋頂（這一段用大畫面，半路拍一張）──
  await page.setViewportSize(full);
  await look([-24, 14], 0.2, 14);
  const second = { cameDown };
  second.start = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    await T.go(...m.spot.ground, 0.5);
    return { riding: m.riding, up: m.rideUp, dist: +w.player.dist.toFixed(2), pitch: +w.player.pitch.toFixed(2), level: m.level };
  }, id);
  second.sawHoist = await waitFor((id) => { const m = window.__world.stations.byId.get(id).module; return m.riding && m.phase === 0 && m.drop < 9; }, 20000);
  await page.screenshot({ path: join(shots, `${id}_玩法_被吊起來_離地一半.jpg`), type: 'jpeg', quality: 80 });
  second.sawSlew = await waitFor((id) => { const m = window.__world.stations.byId.get(id).module; return m.riding && m.phase === 1 && m.theta < -150; }, 30000);
  await page.screenshot({ path: join(shots, `${id}_玩法_被吊著繞過建築左邊.jpg`), type: 'jpeg', quality: 80 });
  Object.assign(second, await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = {};
    await T.landed();
    r.after = { ...T.snap(), y: await T.y() };
    r.sum = T.rideSum(true);
    await T.wait(1500);
    r.stay = { riding: m.riding, level: m.level, armed: m.armed };
    return r;
  }, id));
  await shot('到屋頂了_落在左側翼的屋頂', 500);
  await small();

  // ── 三：屋頂上——走不出去、上拱頂 ──
  const third = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = {};
    const pulled0 = m.pulled;
    await T.go(-31, 5.1, 1.0); r.edge = { pos: T.pos(), y: await T.y(), level: m.level, pulled: m.pulled - pulled0, here: T.hereId() };
    await T.go(-22, -4); r.wing = { y: await T.y(), armed: m.armed, riding: m.riding };
    await T.go(-10, -4); r.slope = { y: await T.y(), want: +m.vaultY(-10).toFixed(2) };
    await T.go(0, -4); r.ridge = { pos: T.pos(), y: await T.y(), level: m.level, here: T.hereId(), state: m.state };
    return r;
  }, id);
  await page.setViewportSize(full);
  await look([0, -30.3], 0.32, 20);
  await shot('走上拱頂的屋脊_往起降坪看', 600);
  await small();

  // ── 四：起降坪的三個圓 ──
  const fourth = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = {};
    await T.go(0, -17.9); r.lip = { y: await T.y() };
    await T.go(0, -22); r.pad = { y: await T.y(), state: m.state, level: m.level };
    await T.go(0, -26.6); r.notYet = m.state;                 // 離中間那個圓的圓心 3.7 m：還不該亮
    await T.go(0, -30.3); r.mid = { state: m.state, count: m.count, done: m.done };
    await T.wait(1200); r.midGlow = m.padGlow; r.midLamps = m.lampLevels; r.midRings = m.ringsShown;
    await T.go(-13.5, -30.3); r.left = { state: m.state, count: m.count, done: m.done };
    await T.go(-23, -41); const p0 = m.pulled; await T.go(-26, -44, 1.0); r.corner = { pos: T.pos(), y: await T.y(), level: m.level, pulled: m.pulled - p0, here: T.hereId() };
    await T.go(-13.5, -36); await T.go(13.5, -36); r.passBy = m.state;      // 沿著圓的後緣走過去（離圓心 5.7 m）：不該亮
    await T.go(13.5, -30.3); r.right = { state: m.state, count: m.count, done: m.done };
    await T.wait(2200);
    r.glow = m.padGlow; r.lamps = m.lampLevels; r.rings = m.ringsShown; r.seen = T.seen.slice(); r.y = await T.y();
    return r;
  }, id);
  await page.setViewportSize(full);
  await look([0, -6], 0.42, 26);
  await shot('三個圓都亮了_從起降坪後面看', 700);
  await small();

  // ── 五：走到右側翼、再走回吊鉤底下的光圈，被放回地面 ──
  const fifth = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = {};
    await T.go(22, -19); await T.go(22, 0); await T.go(24, 0); r.rightWing = { y: await T.y(), level: m.level };
    const p0 = m.pulled; await T.go(31, 0, 1.0); r.rightEdge = { pos: T.pos(), pulled: m.pulled - p0, level: m.level };
    await T.go(24, 10); await T.go(0, 10); r.ridge2 = { y: await T.y() };
    await T.go(-20.5, 8.5); r.beforeDown = T.snap();
    await T.go(...m.spot.roof, 0.5);
    r.ridingDown = { riding: m.riding, up: m.rideUp };
    await T.landed();
    r.down = { ...T.snap(), y: await T.y() };
    r.sum = T.rideSum(false);
    await T.wait(1500);
    r.stay = { riding: m.riding, level: m.level };
    return r;
  }, id);

  // ── 六：再上去一次，在屋頂上被搬走 ──
  const sixth = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = {};
    await T.go(-24, 27); await T.go(...m.spot.ground, 0.5);
    r.ridingUp = m.riding;
    await T.landed();
    r.again = { ...T.snap(), y: await T.y() };
    await T.go(-22, -4);
    w.player.place({ x: 0, z: 26 }, { x: 0, z: 0 });
    await T.wait(900);
    r.moved = { ...T.snap(), y: await T.y(), done: m.done, lamps: m.lampLevels, glow: m.padGlow };
    clearInterval(T.watch);
    return r;
  }, id);
  await page.setViewportSize(full);
  // 回到站前：吊車要自己從屋頂那一側轉回正面、把吊鉤放到地面
  await view([10, 44], [0, 10], 0.1, 8);
  sixth.craneBack = await waitFor((id) => window.__world.stations.byId.get(id).module.ready, 45000);
  sixth.back = await page.evaluate((id) => { const m = window.__world.stations.byId.get(id).module; return { theta: m.theta, drop: m.drop, hook: m.hookAt(), level: m.level }; }, id);
  await free('都亮了_正面', [0, 9, 66], [0, 9, 0]);
  await free('都亮了_定稿圖那個方向', [25, 28, 56], [0, 8, -6]);
  await free('都亮了_從後面高處看起降坪', [30, 32, -72], [0, 9, -24]);

  const r = { first, second, third, fourth, fifth, sixth };
  const P = (ok, msg) => { if (!ok) problems.push(`[${id}] ${msg}`); };
  const near = (a, b, tol) => Math.abs(a - b) <= tol;
  const at = (p, q, tol) => !!p && near(p[0], q[0], tol) && near(p[1], q[1], tol);
  const G = [-24, 22.9], RF = [-24, 5.1], WING = 10.95, PADY = 11.2, CREST = 17.2, CARRY = 12.65, DG = 15.65, DR = 4.7;

  P(first.total === 4, `不是四件事（${first.total}）`);
  P(first.parts.tower && first.parts.upperTris > 100 && first.parts.mastTris > 100 && first.parts.upperTris + first.parts.mastTris === 1572 && first.parts.cab && first.parts.cable && first.parts.hook && first.parts.moved === 4 && first.parts.toned === 5 && first.parts.lamps === 2 && first.parts.mark, `吊車的零件沒找齊或沒分開：${JSON.stringify(first.parts)}`);
  P(near(first.heights.ground, 0, 0.01) && near(first.heights.wing, WING, 0.01) && near(first.heights.pad, PADY, 0.01) && near(first.heights.crest, CREST, 0.01) && near(first.heights.carry, CARRY, 0.01), `高度不對：${JSON.stringify(first.heights)}`);
  P(cameDown && first.called && first.ready && near(first.pose[0], -90, 0.05) && near(first.pose[1], DG, 0.01), `人到了站前，吊車沒有轉到正面把吊鉤放下來：${JSON.stringify({ cameDown, called: first.called, ready: first.ready, pose: first.pose })}`);
  P(first.hook && near(first.hook[0], G[0], 0.25) && near(first.hook[2], G[1], 0.25) && near(first.hook[1], 1.75, 0.08), `吊鉤不在地上那一圈光的正上方：${JSON.stringify(first.hook)}`);
  P(first.crane.cable && near(first.crane.cable[1], 21.1, 0.08) && near(first.crane.cable[0], 21.1 - 2.6 - DG, 0.12), `吊索沒有跟著拉長：${JSON.stringify(first.crane.cable)}`);
  P(first.crane.jib && first.crane.jib.far > 9.5 && first.crane.jib.at[1] > 23 && near(first.crane.jib.at[0], -24, 0.6), `吊臂沒有轉到正面：${JSON.stringify(first.crane.jib)}`);
  P(first.state0 === '0000' && first.level0 === 0 && first.lamps0.windows === 0 && first.lamps0.grooves === 0 && first.lamps0.border === 0 && first.padGlow0.every((k) => k === 0), `一開始不是全暗：${JSON.stringify({ s: first.state0, l: first.lamps0, g: first.padGlow0 })}`);
  P(first.rings0[0] === true && first.rings0.slice(1).every((v) => v === false), `一開始只該有地上那一圈光：${JSON.stringify(first.rings0)}`);
  P(at(first.spots.ground, G, 0.01) && at(first.spots.roof, RF, 0.01) && !first.spots.groundOnRoof && first.spots.roofOnRoof && near(first.spots.roofY, WING, 0.001) && first.spots.circles.every(Boolean) && near(first.spots.crestY, CREST, 0.001) && near(first.spots.eaveY, 11.2, 0.02) && near(first.spots.padY, PADY, 0.001), `落點或屋頂的範圍不對：${JSON.stringify(first.spots)}`);
  P(near(first.entry.y, 0, 0.03) && near(first.door.y, 0, 0.03) && first.door.here === id, `地面的高度不對：${JSON.stringify({ e: first.entry, d: first.door })}`);
  P(near(first.under.y, 0, 0.03) && first.under.level === 0 && !first.under.riding && first.under.here === id, `沒被吊上去的人走到屋頂落點的正下方，不該上屋頂：${JSON.stringify(first.under)}`);
  P(first.backCorner.here === id && first.leftOut.here === id, `最遠的角落腳下不算這一站：${JSON.stringify({ b: first.backCorner, l: first.leftOut })}`);
  P(!first.before.riding && first.before.level === 0 && first.before.state === '0000', `還沒走進光圈就被吊起來了：${JSON.stringify(first.before)}`);

  P(second.start.riding && second.start.up === true && second.start.dist >= 16 && near(second.start.pitch, 0.3, 0.01), `走進地上的光圈沒有被吊起來，或鏡頭沒有拉遠：${JSON.stringify(second.start)}`);
  P(second.sawHoist && second.sawSlew, `半路沒有看到「吊起來」或「轉過去」：${JSON.stringify({ h: second.sawHoist, s: second.sawSlew })}`);
  P(at(second.after.pos, RF, 0.1) && near(second.after.y, WING, 0.05) && second.after.level === 1 && !second.after.riding && second.after.state === '1000' && second.after.ups === 1 && near(second.after.theta, -270, 0.05) && near(second.after.drop, DR, 0.01) && second.after.here === id, `沒有落在左側翼的屋頂：${JSON.stringify(second.after)}`);
  P(second.after.hook && near(second.after.hook[0], RF[0], 0.25) && near(second.after.hook[2], RF[1], 0.25) && near(second.after.hook[1], WING + 1.75, 0.08), `人落地的時候吊鉤不在屋頂落點的上方：${JSON.stringify(second.after.hook)}`);
  const su = second.sum;
  P(su.samples >= 8 && su.phases.every((n) => n >= 1), `吊上去的路上沒有三段都記到：${JSON.stringify(su)}`);
  P(su.slewY && near(su.slewY[0], CARRY, 0.06) && near(su.slewY[1], CARRY, 0.06) && su.y[1] <= CARRY + 0.06, `轉的時候人的高度不是 ${CARRY}：${JSON.stringify(su)}`);
  P(su.x && su.x[0] < -32 && su.x[1] <= -23.9 && su.theta[0] >= -270.01 && su.theta[1] <= -89.99, `沒有從建築左邊的外面繞過去：${JSON.stringify(su)}`);
  P(su.off && su.off[1] < 0.12 && su.gap && su.gap[0] > 0.02 && su.gap[1] < 0.16, `被吊著的時候人沒有貼著吊鉤：${JSON.stringify(su)}`);
  P(!second.stay.riding && second.stay.level === 1 && second.stay.armed === false, `落地以後站著不動又被吊走了：${JSON.stringify(second.stay)}`);
  P(second.after.rings[0] === false && second.after.rings[1] === true && second.after.rings.slice(2, 5).every(Boolean), `到屋頂以後光圈不對：${JSON.stringify(second.after.rings)}`);

  P(third.edge.pos[0] >= -27.65 && third.edge.pulled > 0 && third.edge.level === 1 && near(third.edge.y, WING, 0.05) && third.edge.here === id, `走出左側翼屋頂的邊沒有被擋住：${JSON.stringify(third.edge)}`);
  P(near(third.wing.y, WING, 0.05) && third.wing.armed === true && !third.wing.riding, `離開光圈以後不對：${JSON.stringify(third.wing)}`);
  P(near(third.slope.y, third.slope.want, 0.06) && third.slope.want > 15.5, `拱頂半路的高度不對：${JSON.stringify(third.slope)}`);
  P(near(third.ridge.y, CREST, 0.06) && third.ridge.level === 1 && third.ridge.here === id && third.ridge.state === '1000', `走不到屋脊：${JSON.stringify(third.ridge)}`);

  P(fourth.lip.y > 16.5 && near(fourth.pad.y, PADY, 0.06) && fourth.pad.state === '1000' && fourth.pad.level === 1, `從拱頂後緣下到起降坪不對：${JSON.stringify({ lip: fourth.lip, pad: fourth.pad })}`);
  P(fourth.notYet === '1000', `離圓心 3.7 m 就亮了：${fourth.notYet}`);
  P(fourth.mid.state === '1010' && fourth.mid.count === 2 && !fourth.mid.done, `中間的圓沒亮：${JSON.stringify(fourth.mid)}`);
  P(near(fourth.midGlow[1], 1, 0.01) && fourth.midGlow[0] === 0 && fourth.midGlow[2] === 0 && fourth.midLamps.windows === 0 && fourth.midLamps.border === 0, `只亮中間的圓的時候，別的也亮了：${JSON.stringify({ g: fourth.midGlow, l: fourth.midLamps })}`);
  P(fourth.midRings[2] === true && fourth.midRings[3] === false && fourth.midRings[4] === true && fourth.midRings[6] === true && fourth.midRings[5] === false, `亮了的圓的小光圈沒有收掉，或光沒立起來：${JSON.stringify(fourth.midRings)}`);
  P(fourth.left.state === '1110' && !fourth.left.done, `左邊的圓沒亮：${JSON.stringify(fourth.left)}`);
  P(fourth.corner.pos[0] >= -23.65 && fourth.corner.pos[1] >= -41.65 && fourth.corner.pulled > 0 && fourth.corner.level === 1 && near(fourth.corner.y, PADY, 0.05) && fourth.corner.here === id, `走出起降坪的角沒有被擋住：${JSON.stringify(fourth.corner)}`);
  P(fourth.passBy === '1110', `沿著圓的後緣走過去就亮了：${fourth.passBy}`);
  P(fourth.right.state === '1111' && fourth.right.count === 4 && fourth.right.done, `右邊的圓沒亮或沒有算做完：${JSON.stringify(fourth.right)}`);
  P(fourth.glow.every((k) => near(k, 1, 0.01)) && near(fourth.lamps.windows, 1, 0.01) && near(fourth.lamps.grooves, 1, 0.01) && near(fourth.lamps.border, 1, 0.01), `做完以後燈沒有全亮：${JSON.stringify({ g: fourth.glow, l: fourth.lamps })}`);
  P(JSON.stringify(fourth.seen) === JSON.stringify(['0000', '1000', '1010', '1110', '1111']), `狀態不是一件一件加的：${JSON.stringify(fourth.seen)}`);

  P(near(fifth.rightWing.y, WING, 0.05) && fifth.rightWing.level === 1, `右側翼屋頂的高度不對：${JSON.stringify(fifth.rightWing)}`);
  P(fifth.rightEdge.pos[0] <= 27.65 && fifth.rightEdge.pulled > 0 && fifth.rightEdge.level === 1, `走出右側翼屋頂的邊沒有被擋住：${JSON.stringify(fifth.rightEdge)}`);
  P(near(fifth.ridge2.y, CREST, 0.06), `第二次上屋脊高度不對：${JSON.stringify(fifth.ridge2)}`);
  P(fifth.beforeDown.level === 1 && !fifth.beforeDown.riding && fifth.beforeDown.ready && fifth.beforeDown.armed, `回到吊鉤旁邊的時候吊車沒有在等：${JSON.stringify(fifth.beforeDown)}`);
  P(fifth.ridingDown.riding && fifth.ridingDown.up === false, `走進屋頂的光圈沒有被吊起來：${JSON.stringify(fifth.ridingDown)}`);
  P(at(fifth.down.pos, G, 0.1) && near(fifth.down.y, 0, 0.05) && fifth.down.level === 0 && !fifth.down.riding && fifth.down.downs === 1 && fifth.down.state === '1111' && near(fifth.down.theta, -90, 0.05) && near(fifth.down.drop, DG, 0.01), `沒有被放回地面：${JSON.stringify(fifth.down)}`);
  P(near(fifth.down.dist, 14, 0.01) && near(fifth.down.pitch, 0.2, 0.01), `回到地面以後鏡頭沒有還原成上去之前的樣子（距離 14、俯角 0.2）：${JSON.stringify({ d: fifth.down.dist, p: fifth.down.pitch })}`);
  const sd = fifth.sum;
  P(sd.samples >= 8 && sd.phases.every((n) => n >= 1) && sd.x[0] < -32 && sd.slewY && near(sd.slewY[0], CARRY, 0.06) && sd.off[1] < 0.12 && sd.gap[0] > 0.02 && sd.gap[1] < 0.16, `放下來的路不對：${JSON.stringify(sd)}`);
  P(!fifth.stay.riding && fifth.stay.level === 0, `放到地面以後站著不動又被吊走了：${JSON.stringify(fifth.stay)}`);

  P(sixth.ridingUp && sixth.again.level === 1 && sixth.again.ups === 2 && at(sixth.again.pos, RF, 0.1) && near(sixth.again.y, WING, 0.05), `第二次沒有被吊上去：${JSON.stringify(sixth.again)}`);
  P(sixth.moved.level === 0 && !sixth.moved.riding && sixth.moved.carried === 1 && sixth.moved.here === null && near(sixth.moved.y, 0, 0.05), `在屋頂上被搬走以後沒有回到地面：${JSON.stringify(sixth.moved)}`);
  P(sixth.moved.state === '1111' && sixth.moved.done && near(sixth.moved.lamps.windows, 1, 0.01) && sixth.moved.glow.every((k) => near(k, 1, 0.01)), `被搬走以後亮過的不見了：${JSON.stringify(sixth.moved)}`);
  P(near(sixth.moved.dist, 14, 0.01), `被搬走以後鏡頭沒有還原：${sixth.moved.dist}`);
  P(sixth.craneBack && near(sixth.back.theta, -90, 0.05) && near(sixth.back.drop, DG, 0.01) && sixth.back.hook && near(sixth.back.hook[2], G[1], 0.25) && near(sixth.back.hook[1], 1.75, 0.08), `人回到站前，吊車沒有自己轉回正面：${JSON.stringify({ ok: sixth.craneBack, back: sixth.back })}`);

  return r;
}
