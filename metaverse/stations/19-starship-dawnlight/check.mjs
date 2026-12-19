// 曉光號的玩法檢查：九片蓋板有沒有照原檔拆對（關著的外框跟原檔一樣）、從站前直直走到船邊不會打開任何一片、
// 繞船一圈一片一片打開（走到光圈外面不開、打開是慢慢轉過去不是瞬間換）、打開以後每一片的外框跟原檔「開」的姿勢一樣、
// 走進船頭左邊的光圈駕駛艙罩掀開（鏡頭抬高、走開還原）、十件都做完引擎橘環才亮、被搬走以後開過的還開著。
// 這裡的 x、z 沒有特別說就是模型座標（跟 station.js 一樣：船頭 x = 0、船尾 x = 30、+z 左舷）；建地座標用 toPlot 換。
import { join } from 'node:path';
import { ORIGIN, ROT, HATCHES, CANOPY, toPlot } from './station.js';

const L = (m) => toPlot(m[0], m[1]);
const NAMES = [...HATCHES.map((h) => h.name), CANOPY.name];

export async function check({ page, shots, problems, id }) {
  // 用建地座標擺人和鏡頭（從站前看）
  const viewP = (from, to, pitch, dist) => page.evaluate(({ id, from, to, pitch, dist }) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    const a = s.plot.localToWorld(new V(from[0], 0, from[1])), b = s.plot.localToWorld(new V(to[0], 0, to[1]));
    w.player.place({ x: a.x, z: a.z }, b);
    w.player.pitch = pitch; w.player.dist = dist; w.player.snapCamera();
    if (window.__ph) window.__ph.here = null;
  }, { id, from, to, pitch, dist });
  // 人不動，只轉鏡頭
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
  // 自由鏡頭：pos、target 是 [模型 x, 離地多高, 模型 z]
  const free = async (name, pos, target, wait = 900) => {
    const a = L([pos[0], pos[2]]), b = L([target[0], target[2]]);
    await page.evaluate(({ id, pos, target }) => {
      const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
      const a = s.plot.localToWorld(new V(pos[0], 0, pos[2])), b = s.plot.localToWorld(new V(target[0], 0, target[2]));
      w.player.locked = true;
      window.__free = () => { w.camera.position.set(a.x, pos[1], a.z); w.camera.lookAt(b.x, target[1], b.z); };
      window.__free();
    }, { id, pos: [a[0], pos[1], a[1]], target: [b[0], target[1], b[1]] });
    await page.waitForTimeout(wait);
    await page.evaluate(() => window.__free());
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(shots, `${id}_玩法_${name}.jpg`), type: 'jpeg', quality: 80 });
    await page.evaluate(() => { const w = window.__world; w.player.locked = false; w.player.snapCamera(); });
  };

  // 一開始：艙蓋都關著
  await viewP([0, 24], [0, 0], 0.16, 10);            // 再退鏡頭會進到月台的雨棚裡
  await shot('艙蓋都關著_從站前看', 900);
  await free('艙蓋都關著_從左舷前方高處看', [-6, 11, 20], [13, 2.5, 0]);

  await page.evaluate(({ id, O, rot }) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, V = w.camera.position.constructor;
    const a = (rot * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
    const T = window.__ph = { here: null, seen: [m.state] };
    T.note = () => { if (T.seen[T.seen.length - 1] !== m.state) T.seen.push(m.state); };
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    T.frame = frame;
    T.toPlot = (x, z) => [(x - O.x) * ca + (z - O.z) * sa, -(x - O.x) * sa + (z - O.z) * ca];
    T.toModel = (lx, lz) => [lx * ca - lz * sa + O.x, lx * sa + lz * ca + O.z];
    // 這裡的 x、z 都是模型座標
    T.step = async (x, z) => {
      const l = T.toPlot(x, z), p = s.plot.localToWorld(new V(l[0], 0, l[1]));
      w.player.pos.set(p.x, 0, p.z);
      await frame();
      T.note();
    };
    T.pos = () => { const l = s.toLocal(w.player.pos), q = T.toModel(l.x, l.z); return [+q[0].toFixed(2), +q[1].toFixed(2)]; };
    T.go = async (x, z, each = 1.5) => {
      const a0 = T.here || [x, z], n = Math.max(1, Math.round(Math.hypot(x - a0[0], z - a0[1]) / each));
      for (let i = 1; i <= n; i++) { const u = i / n; await T.step(a0[0] + (x - a0[0]) * u, a0[1] + (z - a0[1]) * u); }
      T.here = T.pos();
    };
    T.goP = (lx, lz, each) => T.go(...T.toModel(lx, lz), each);          // 用建地座標走
    T.wait = (ms) => new Promise((r) => setTimeout(r, ms));
    // 等到某件事成立（慢機器上動畫走得慢：不要用固定的秒數猜）
    T.until = async (fn, ms = 12000) => { const t0 = performance.now(); while (!fn() && performance.now() - t0 < ms) await T.wait(80); return fn(); };
    T.y = async () => {
      let last = w.player.y;
      for (let i = 0; i < 30; i++) { await T.wait(100); const now = w.player.y; if (Math.abs(now - last) < 0.004) break; last = now; }
      return +w.player.y.toFixed(2);
    };
    T.hereId = () => w.stations.here?.id || null;
    T.snap = () => ({ pos: T.pos(), state: m.state, count: m.count, done: m.done, levels: m.openLevels, lamps: m.lampLevels, rings: m.ringsShown, cam: m.camera, here: T.hereId() });
  }, { id, O: ORIGIN, rot: ROT });

  const full = page.viewportSize();
  const small = () => page.setViewportSize({ width: 400, height: 225 });
  await small();

  // ── 一：零件、一開始的樣子；從站前直直走到船邊，什麼都不該打開 ──
  const first = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = { total: m.total, parts: m.parts, heights: m.heights, m0: m.measure(), state0: m.state, levels0: m.openLevels, lamps0: m.lampLevels, rings0: m.ringsShown, padR: m.padR };
    const start = T.toModel(0, 21.5);
    await T.step(...start); T.here = T.pos();
    r.entry = { y: await T.y(), here: T.hereId(), pos: T.pos() };
    await T.goP(0, 6); await T.wait(300);
    r.straight = { state: m.state, y: await T.y(), pos: T.pos() };
    r.where = m.where();
    await T.goP(0, 12);
    return r;
  }, id);

  // ── 二：左舷——艙門、兩片船背艙蓋 ──
  const second = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = { steps: [] };
    const mark = (name) => r.steps.push({ name, state: m.state, count: m.count });
    await T.go(9.7, 3.9); mark('左舷艙門_範圍外');                   // 離光圈中心 1.7 m：不該開
    await T.go(11.4, 3.9); mark('左舷艙門');
    r.mid = m.openLevels[2];                                          // 剛走進去：還在轉，不是一下子就全開
    r.doorOpened = await T.until(() => m.openLevels[2] === 1);
    r.door = { level: m.openLevels[2], box: m.measure().each[2] };
    await T.go(10.3, 6.4); mark('船背前艙蓋');
    await T.go(13.3, 6.4); mark('船背中艙蓋');
    await T.until(() => m.openLevels[0] === 1 && m.openLevels[3] === 1);
    r.three = T.snap();
    return r;
  }, id);
  await page.setViewportSize(full);
  await free('開了三片_左舷艙門和兩片船背艙蓋', [5, 7.5, 14], [12, 3.2, 1]);
  await small();
  Object.assign(second, await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = { steps2: [] };
    const mark = (name) => r.steps2.push({ name, state: m.state, count: m.count });
    await T.go(16, 7.6); mark('船背後艙蓋_範圍外');
    await T.go(18.8, 6.4); mark('船背後艙蓋');
    await T.go(19.9, 3.9); mark('左舷檢修蓋');
    await T.go(23.8, 3.9); mark('左舷後肩蓋');
    await T.go(31.5, 3.9); await T.go(31.5, -3.9); mark('繞過船尾');
    await T.go(23.8, -3.9); mark('右舷後肩蓋');
    await T.go(19.9, -3.9); mark('右舷檢修蓋');
    await T.go(15.5, -3.9); mark('右舷艙門_範圍外');
    await T.go(11.4, -3.9); mark('右舷艙門');
    await T.until(() => m.openLevels.slice(0, 9).every((k) => k === 1));
    r.nine = T.snap(); r.m9 = m.measure(); r.where2 = m.where(); r.y = await T.y();
    return r;
  }, id));
  await page.setViewportSize(full);
  await free('九片都開了_從右舷後方高處看', [31, 10, -16], [16, 3, 0]);
  await free('九片都開了_從上面看', [16, 30, 3], [16, 2, 0]);
  await small();

  // ── 三：繞過船頭，走進船頭左邊的光圈，駕駛艙罩掀開 ──
  const third = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = { steps3: [] };
    const mark = (name) => r.steps3.push({ name, state: m.state, count: m.count });
    await T.go(-2.5, -3.9); await T.go(-2.5, 3.6); mark('繞過船頭');
    await T.go(3.5, 5.3); mark('駕駛艙罩_範圍外');                    // 離光圈中心 1.7 m
    w.player.pitch = 0.25;
    r.camBefore = m.camera;
    await T.go(3.5, 3.6); mark('駕駛艙罩');
    r.camOpen = m.camera; r.midCanopy = m.openLevels[9]; r.lampAtOpen = m.lampLevels.engine;
    await T.until(() => m.openLevels[9] === 1 && m.lampLevels.engine === 1);
    r.all = T.snap(); r.m10 = m.measure(); r.seen = T.seen.slice();
    return r;
  }, id);
  await page.setViewportSize(full);
  await look([4.2, 0], null, 9);
  await shot('駕駛艙罩掀起來了_從光圈這邊看', 600);
  await small();
  const fourth = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = {};
    await T.go(3.5, 5.3); r.stillNear = m.camera;
    await T.go(3.5, 11.5); await T.wait(200); r.left = { cam: m.camera, pos: T.pos(), y: await T.y() };      // 離光圈中心 7.9 m：鏡頭還原
    return r;
  }, id);
  await page.setViewportSize(full);
  await free('都打開了_從船頭上方看駕駛艙', [-3.5, 8.5, 5], [4.2, 3.4, 0]);
  await free('都打開了_從左舷前方高處看', [-6, 11, 20], [13, 2.5, 0]);
  await free('都打開了_引擎橘環亮了_從船尾看', [40, 4.6, 6], [29, 2.3, 0]);
  await viewP([0, 24], [0, 0], 0.16, 10);
  await shot('都打開了_從站前看', 900);
  await small();

  // ── 四：被搬走（站單、搭車）以後，開過的還開著 ──
  const fifth = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph, V = w.camera.position.constructor;
    const r = {};
    const far = s.plot.localToWorld(new V(0, 0, 70));
    w.player.place({ x: far.x, z: far.z }, s.plot.localToWorld(new V(0, 0, 0)));
    await T.wait(700);
    r.moved = { ...T.snap(), y: await T.y() };
    return r;
  }, id);
  await page.setViewportSize(full);

  // ── 判斷 ──
  const r = { first, second, third, fourth, fifth };
  const P = (ok, msg) => { if (!ok) problems.push(`[${id}] ${msg}`); };
  const near = (a, b, e) => typeof a === 'number' && Math.abs(a - b) <= e;
  const sameBox = (now, want, e) => Array.isArray(now) && [0, 1, 2].every((i) => near(now[i], want[0][i], e) && near(now[i + 3], want[1][i], e));
  const sameBox6 = (a, b, e) => Array.isArray(a) && Array.isArray(b) && a.every((v, i) => near(v, b[i], e));
  const PADY = 0.24, Z = '0'.repeat(10);

  P(first.total === 10, `一共幾件事不對：${first.total}`);
  const pt = first.parts;
  P(pt.hatchTris.length === 9 && pt.hatchTris.every((n) => n > 0) && pt.hatchTris.reduce((a, b) => a + b, 0) === 1952 && pt.stray === 0, `九片蓋板沒有拆乾淨（原檔一共 1952 個三角形）：${JSON.stringify(pt)}`);
  P(pt.canopy === 2 && pt.hidden === 3 && pt.lamps === 1 && pt.blocks === 2 && pt.closedMeshes === 2, `零件沒接上：${JSON.stringify(pt)}`);
  P(near(first.heights.pad, PADY, 0.01) && near(first.heights.belly, 0.72, 0.01), `高度不對：${JSON.stringify(first.heights)}`);
  const m0 = first.m0;
  HATCHES.forEach((h, i) => P(sameBox(m0.each[i], h.closed, 0.03), `一開始「${h.name}」不在原檔關著的位置：${JSON.stringify(m0.each[i])}`));
  P(sameBox(m0.canopyFrame, CANOPY.closed, 0.03), `一開始駕駛艙罩不在原檔關著的位置：${JSON.stringify(m0.canopyFrame)}`);
  P(m0.hull && near(m0.hull[1], -1.62, 0.03) && near(m0.hull[0], 0, 0.05) && near(m0.hull[3], 28.8, 0.05), `船殼量到的範圍跟原檔不一樣：${JSON.stringify(m0.hull)}`);
  P(first.state0 === Z && first.levels0.every((k) => k === 0) && first.lamps0.engine === 0 && first.rings0.every((b) => b === true) && first.rings0.length === 10, `一開始不是全關：${JSON.stringify({ s: first.state0, l: first.levels0, r: first.rings0 })}`);
  P(near(first.entry.y, 0, 0.03) && first.entry.here === id, `站前的地面不對：${JSON.stringify(first.entry)}`);
  P(first.straight.state === Z && near(first.straight.y, PADY, 0.03), `從站前直直走到船邊就有東西打開了：${JSON.stringify(first.straight)}`);
  const wh = (q) => q && q.scale === 1 && near(q.formula[0], q.matrix[0], 0.05) && near(q.formula[1], q.matrix[1], 0.05);
  P(wh(first.where) && wh(second.where2), `「人在模型座標哪裡」公式算的跟矩陣算的不一樣：${JSON.stringify([first.where, second.where2])}`);

  const bit = (list) => NAMES.map((n) => (list.includes(n) ? 1 : 0)).join('');
  const order = ['左舷艙門', '船背前艙蓋', '船背中艙蓋', '船背後艙蓋', '左舷檢修蓋', '左舷後肩蓋', '右舷後肩蓋', '右舷檢修蓋', '右舷艙門', '駕駛艙罩'];
  const before = { 左舷艙門_範圍外: 0, 船背後艙蓋_範圍外: 3, 繞過船尾: 6, 右舷艙門_範圍外: 8, 繞過船頭: 9, 駕駛艙罩_範圍外: 9 };
  const steps = [...second.steps, ...second.steps2, ...third.steps3];
  for (const st of steps) {
    const n = st.name in before ? before[st.name] : order.indexOf(st.name) + 1;
    P(st.state === bit(order.slice(0, n)) && st.count === n, `走到「${st.name}」的時候狀態是 ${st.state}（${st.count} 件），應該是 ${bit(order.slice(0, n))}（${n} 件）`);
  }
  P(steps.length === 16, `繞一圈少記了幾步：${steps.length}`);
  P(second.mid > 0 && second.mid < 1, `艙門不是慢慢打開的（剛走進光圈時開了 ${second.mid}）`);
  P(near(second.door.level, 1, 0.001) && sameBox(second.door.box, HATCHES[2].open, 0.03), `左舷艙門打開以後不在原檔「開」的位置：${JSON.stringify(second.door)}`);
  P(second.three.state === bit(order.slice(0, 3)) && second.three.lamps.engine === 0 && second.three.rings[2] === false && second.three.rings[1] === true && second.three.rings[9] === true, `開了三片的時候不對：${JSON.stringify(second.three)}`);
  P(second.nine.state === '1111111110' && !second.nine.done && second.nine.lamps.engine === 0 && second.nine.levels.slice(0, 9).every((k) => near(k, 1, 0.001)) && second.nine.levels[9] === 0, `九片都開以後不對：${JSON.stringify(second.nine)}`);
  P(JSON.stringify(second.nine.rings) === JSON.stringify([false, false, false, false, false, false, false, false, false, true]), `九片都開以後光圈顯示不對：${JSON.stringify(second.nine.rings)}`);
  const m9 = second.m9;
  HATCHES.forEach((h, i) => P(sameBox(m9.each[i], h.open, 0.03), `「${h.name}」打開以後不在原檔「開」的位置：${JSON.stringify(m9.each[i])}（原檔 ${JSON.stringify(h.open)}）`));
  P(sameBox6(m9.hatchAll, m9.openHatchAll, 0.03), `九片打開以後的外框跟檔裡「開_艙蓋艙門」那個零件不一樣：${JSON.stringify([m9.hatchAll, m9.openHatchAll])}`);
  P(sameBox(m9.canopyFrame, CANOPY.closed, 0.03), `駕駛艙罩還沒走進光圈就動了：${JSON.stringify(m9.canopyFrame)}`);
  P(near(second.y, PADY, 0.03), `船邊的地面不是地台的高度：${second.y}`);

  P(third.camBefore.saved === false && near(third.camBefore.pitch, 0.25, 0.01), `掀艙罩之前鏡頭就被動過：${JSON.stringify(third.camBefore)}`);
  P(third.camOpen.saved === true && near(third.camOpen.pitch, 0.5, 0.01), `掀艙罩的時候鏡頭沒有抬高：${JSON.stringify(third.camOpen)}`);
  P(third.midCanopy > 0 && third.midCanopy < 1, `駕駛艙罩不是慢慢掀開的（剛走進光圈時開了 ${third.midCanopy}）`);
  P(third.lampAtOpen < 1, `十件剛做完引擎橘環就全亮了：${third.lampAtOpen}`);
  P(third.all.state === '1'.repeat(10) && third.all.done && third.all.count === 10 && third.all.levels.every((k) => near(k, 1, 0.001)) && near(third.all.lamps.engine, 1, 0.01) && third.all.rings.every((b) => b === false), `十件都做完以後不對：${JSON.stringify(third.all)}`);
  const m10 = third.m10;
  P(sameBox(m10.canopyFrame, CANOPY.open, 0.03) && sameBox6(m10.canopyFrame, m10.openCanopyFrame, 0.03) && sameBox6(m10.canopyGlass, m10.openCanopyGlass, 0.03), `駕駛艙罩掀開以後不在原檔「開」的位置：${JSON.stringify([m10.canopyFrame, m10.openCanopyFrame, m10.canopyGlass, m10.openCanopyGlass])}`);
  P(m10.seats && m10.seats[4] < m10.canopyFrame[4], `座椅比掀開的艙罩還高：${JSON.stringify(m10.seats)}`);
  P(JSON.stringify(third.seen) === JSON.stringify(order.map((_, i) => bit(order.slice(0, i))).concat(['1'.repeat(10)])), `打開的順序不對：${JSON.stringify(third.seen)}`);

  P(fourth.stillNear.saved === true && near(fourth.stillNear.pitch, 0.5, 0.01), `才走開 1.7 m 鏡頭就還原了：${JSON.stringify(fourth.stillNear)}`);
  P(fourth.left.cam.saved === false && near(fourth.left.cam.pitch, 0.25, 0.01) && near(fourth.left.y, PADY, 0.03), `走開以後鏡頭沒有還原：${JSON.stringify(fourth.left)}`);
  P(fifth.moved.state === '1'.repeat(10) && fifth.moved.done && fifth.moved.levels.every((k) => near(k, 1, 0.001)) && near(fifth.moved.lamps.engine, 1, 0.01) && near(fifth.moved.y, 0, 0.05), `被搬走以後開過的不見了：${JSON.stringify(fifth.moved)}`);

  return r;
}
