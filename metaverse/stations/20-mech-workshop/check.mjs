// 新形態機械科技工坊的玩法檢查：
//   零件有沒有拆對（捲門 23 片、天窗五道、白圈 8 段）、一開始的位置跟原檔一樣；
//   捲門關著的時候進不去（從正面的牆、從捲門都被擋在外面）；走進門前的光圈捲門慢慢升上去，升到底跟原檔「開_捲門」一樣、留 4 片；
//   門開了從門洞走進去，走到哪一道天窗底下哪一道亮；在裡面撞牆出不去；
//   大廳沒開燈的時候內牆是暗的（顏色剩 0.26），五道都亮才全亮；
//   上測試場沿白圈走一圈，一段一段亮，走完短柱亮；從接台穿不進大廳的牆；
//   吊鉤底下的光圈讓吊鉤放下來；八件都做完窗才亮；被搬走以後做過的還在。
// 這裡的 x、z 沒有特別說就是模型座標（大廳中心 (0, 0)、捲門朝 +z）；建地座標 = 模型座標 − ORIGIN。
import { join } from 'node:path';
import { ORIGIN, DOOR, FIELD, HOOK, HALL, BODY, toPlot } from './station.js';

const L = (m) => toPlot(m[0], m[1]);

export async function check({ page, shots, problems, id }) {
  // 用建地座標擺人和鏡頭
  const viewP = (from, to, pitch, dist) => page.evaluate(({ id, from, to, pitch, dist }) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    const a = s.plot.localToWorld(new V(from[0], 0, from[1])), b = s.plot.localToWorld(new V(to[0], 0, to[1]));
    w.player.place({ x: a.x, z: a.z }, b);
    w.player.pitch = pitch; w.player.dist = dist; w.player.snapCamera();
    if (window.__ph) window.__ph.here = null;
  }, { id, from, to, pitch, dist });
  // 人不動，只轉鏡頭（to 是模型座標）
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

  // 一開始：捲門關著、沒開燈
  await viewP([0, 27], [0, 0], 0.16, 14);
  await shot('捲門關著_從站前看', 900);
  await free('捲門關著_從左前方高處看', [-24, 15, 36], [4, 5, 0]);

  await page.evaluate(({ id, O }) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, V = w.camera.position.constructor;
    const T = window.__ph = { here: null, seen: [m.state] };
    T.note = () => { if (T.seen[T.seen.length - 1] !== m.state) T.seen.push(m.state); };
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    T.frame = frame;
    // 這裡的 x、z 都是模型座標
    T.step = async (x, z) => {
      const p = s.plot.localToWorld(new V(x - O.x, 0, z - O.z));
      w.player.pos.set(p.x, 0, p.z);
      await frame();
      T.note();
    };
    T.pos = () => { const l = s.toLocal(w.player.pos); return [+(l.x + O.x).toFixed(2), +(l.z + O.z).toFixed(2)]; };
    // 從現在真的站的地方往目標走（被牆擋住的話，下一步從被擋的地方再試）
    T.go = async (x, z, each = 1.5) => {
      const a0 = T.pos(), n = Math.max(1, Math.round(Math.hypot(x - a0[0], z - a0[1]) / each));
      for (let i = 1; i <= n; i++) { const u = i / n; await T.step(a0[0] + (x - a0[0]) * u, a0[1] + (z - a0[1]) * u); }
      T.here = T.pos();
    };
    T.wait = (ms) => new Promise((r) => setTimeout(r, ms));
    T.until = async (fn, ms = 15000) => { const t0 = performance.now(); while (!fn() && performance.now() - t0 < ms) await T.wait(80); return fn(); };
    // 等人的高度落定：用「過了幾格畫面」等，不要用毫秒等——二十站都載入的時候一格要好幾百毫秒，
    // 隔 100 毫秒看兩次，中間可能一格都還沒畫，會以為已經不動了（全站總測第一次：圓牆頂量到 2.34，其實是 2.44）
    T.y = async () => {
      let last = w.player.y;
      for (let i = 0; i < 40; i++) { await frame(); const now = w.player.y; if (Math.abs(now - last) < 0.002) break; last = now; }
      return +w.player.y.toFixed(2);
    };
    T.hereId = () => w.stations.here?.id || null;
    T.snap = () => ({ pos: T.pos(), state: m.state, arcs: m.arcState, count: m.count, done: m.done, levels: m.levels, rings: m.ringsShown, blocked: m.blocked, here: T.hereId() });
  }, { id, O: ORIGIN });

  const full = page.viewportSize();
  const small = () => page.setViewportSize({ width: 400, height: 225 });
  await small();

  // ── 一：零件、一開始的樣子；捲門關著，從正面的牆、從捲門都進不去 ──
  const first = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = { total: m.total, parts: m.parts, heights: m.heights, m0: m.measure(), state0: m.state, levels0: m.levels, rings0: m.ringsShown, padR: m.padR, cut0: m.cut };
    await T.step(6, 30);                                   // 站前，地台外面
    r.entry = { y: await T.y(), here: T.hereId(), pos: T.pos() };
    await T.go(6, 8); await T.wait(200);                   // 朝建地中心直直走：會撞上正面的牆
    r.straight = { ...T.snap(), y: await T.y() };
    r.where = m.where();
    await T.go(2.5, 11.2);                                 // 離門前的光圈 2.9 m
    await T.go(2.5, 8); await T.wait(200);                 // 往關著的捲門走
    r.closedDoor = T.snap();
    await T.go(3.5, 14.6); await T.go(0, 14.6);            // 繞開門前的光圈（第一輪直直走過去，中途離光圈中心 1.2 m，門就開了）；停在離光圈中心 2 m
    r.outside = T.snap();
    return r;
  }, id);

  // ── 二：走進門前的光圈，捲門升上去 ──
  const second = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = {};
    await T.go(0, 12.6);
    r.mid = T.snap();
    await T.step(0, 8.8);                                  // 門才剛動，硬要走進去
    r.early = T.snap();
    await T.until(() => m.levels.lift > 1.2 && m.levels.lift < 4.2);
    r.half = { levels: m.levels, door: m.measure().door };
    await T.until(() => m.levels.door === 1);
    r.open = { ...T.snap(), m: m.measure() };
    return r;
  }, id);
  await page.setViewportSize(full);
  await look([0, 0], 0.14, 9);
  await shot('捲門升上去了_從門前看', 700);
  await small();

  // ── 三：從門洞走進大廳，五道天窗；在裡面撞牆 ──
  const third = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = { steps: [] };
    const mark = (name) => r.steps.push({ name, state: m.state, count: m.count, pos: T.pos() });
    const b0 = m.blocked;
    await T.go(0, 6); mark('進門');
    r.inY = await T.y(); r.blockedThroughDoor = m.blocked - b0; r.cutIn = m.cut;
    await T.go(-6, 5); mark('第 2 道');
    await T.go(-12, 5); mark('第 1 道');
    await T.go(-16.5, 5, 0.3); await T.wait(150); mark('撞左牆');
    await T.go(-12, 5);
    await T.go(6, 5); mark('第 4 道');
    await T.go(12, 5); mark('第 5 道');
    await T.go(12, -11.5, 0.3); await T.wait(150); mark('撞後牆');
    await T.until(() => m.levels.bays.every((k) => k === 1));
    r.lit = T.snap();
    await T.go(7, -4);
    return r;
  }, id);
  await page.setViewportSize(full);
  await look([-9, 2], 0.12, 9);
  await shot('大廳裡_五道天窗都亮了', 700);
  await free('大廳裡_往上看天窗', [11, 1.7, -6.5], [-6, 13, 3]);
  await small();

  // ── 四：出門，上測試場，沿白圈走一圈；從接台穿不進大廳 ──
  const out = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const b0 = m.blocked;
    await T.go(0, 5); await T.go(0, 13.6);
    return { ...T.snap(), y: await T.y(), blockedThroughDoor: m.blocked - b0, cut: m.cut };
  }, id);
  await page.setViewportSize(full);
  await free('五道天窗亮了_從正面高處看', [6, 22, 44], [4, 9, 0]);
  await small();
  const fourth = await page.evaluate(async ({ id, C, R, N }) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = { arcs: [] };
    await T.go(18, 12.5); await T.go(20.5, 9.8);
    r.beside = { ...T.snap(), y: await T.y() };
    const at = (k) => { const a = (k + 0.5) * Math.PI * 2 / N; return [C[0] + R * Math.cos(a), C[1] + R * Math.sin(a)]; };
    const order = [2, 3, 4, 5, 6, 7, 0, 1];
    for (let i = 0; i < order.length; i++) {
      await T.go(...at(order[i]));
      r.arcs.push({ k: order[i], arcs: m.arcState, state: m.state });
      if (i === 0) r.fieldY = await T.y();
    }
    await T.until(() => m.levels.posts === 1 && m.levels.arcs.every((k) => k === 1));
    r.circle = T.snap();
    return r;
  }, { id, C: FIELD.c, R: FIELD.lineR, N: FIELD.arcs });
  await page.setViewportSize(full);
  await free('測試場_白圈走完_短柱亮了', [34, 9.5, 15], [23.5, 1.6, 1]);
  await small();
  const fifth = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = {};
    await T.go(16.2, 1);                                   // 圓牆頂（離圓心 7.3 m）
    r.wallY = await T.y();
    await T.go(15.6, -3);                                  // 接台
    r.deck = { ...T.snap(), y: await T.y() };
    await T.go(12.5, -3, 0.3); await T.wait(150);          // 從接台往大廳的右牆走
    r.rightWall = T.snap();
    await T.go(17, 12.5); await T.go(0, 14.6); await T.go(-16, 13);
    await T.go(-18.6, 11.2);                               // 離吊鉤底下的光圈 2.2 m
    r.beforeHook = { ...T.snap(), y: await T.y(), m: m.measure() };
    await T.go(-18.6, 9);
    r.midHook = T.snap();
    await T.until(() => m.levels.hook === 1 && m.levels.windows === 1);
    r.all = { ...T.snap(), m: m.measure() }; r.seen = T.seen.slice();
    return r;
  }, id);
  await page.setViewportSize(full);
  await free('都做完了_吊鉤放下來_從左前方看', [-31, 6.5, 24], [-16, 6.5, 8]);
  await free('都做完了_從右前方高處看', [38, 17, 36], [8, 5, 0]);
  await viewP([0, 27], [0, 0], 0.16, 14);
  await shot('都做完了_從站前看', 900);
  await small();

  // ── 五：被搬走以後，做過的還在 ──
  const sixth = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), T = window.__ph, V = w.camera.position.constructor;
    const far = s.plot.localToWorld(new V(0, 0, 66));
    w.player.place({ x: far.x, z: far.z }, s.plot.localToWorld(new V(0, 0, 0)));
    await T.wait(700);
    return { moved: { ...T.snap(), y: await T.y() } };
  }, id);
  await page.setViewportSize(full);

  // ── 判斷 ──
  fourth.out = out;
  const r = { first, second, third, fourth, fifth, sixth };
  const P = (ok, msg) => { if (!ok) problems.push(`[${id}] ${msg}`); };
  const near = (a, b, e) => typeof a === 'number' && Math.abs(a - b) <= e;
  const box = (now, want, e = 0.03) => Array.isArray(now) && now.length === 6 && now.every((v, i) => near(v, want[i], e));
  const PADY = 0.24, J = JSON.stringify;
  const CLOSED = [-4, -0.02, 9.73, 4, 5.74, 9.87], OPEN = [-4, 4.73, 9.73, 4, 5.74, 9.87];
  const outside = (p) => Math.abs(p[0]) >= HALL.x + BODY - 0.02 || Math.abs(p[1]) >= HALL.z + BODY - 0.02;
  const inside = (p) => Math.abs(p[0]) <= HALL.x - HALL.wall - BODY + 0.02 && Math.abs(p[1]) <= HALL.z - HALL.wall - BODY + 0.02;

  P(first.total === 8, `一共幾件事不對：${first.total}`);
  const pt = first.parts;
  P(pt.door.tris.length === 23 && pt.door.tris[0] === 24 && pt.door.tris.slice(1).every((n) => n === 12) && pt.door.stray === 0, `捲門沒有照門片拆對（原檔 23 片、最下面那片連著底條）：${J(pt.door)}`);
  P(J(pt.bays.tris) === J([6, 6, 6, 6, 6]) && pt.bays.stray === 0, `天窗玻璃沒有拆成五道：${J(pt.bays)}`);
  P(pt.arcs.tris.length === 8 && pt.arcs.tris.every((n) => n === 24) && pt.arcs.stray === 0, `白圈沒有拆成 8 段：${J(pt.arcs)}`);
  P(pt.wall.tris.length === 2 && pt.wall.tris[0] > 0 && pt.wall.tris[0] + pt.wall.tris[1] === 1416 && pt.wall.stray === 0, `牆沒有拆成內牆、外牆兩份（原檔 1416 個三角形）：${J(pt.wall)}`);
  P(pt.hidden === 5 && pt.subs === 16 && pt.moved === 2 && pt.post && pt.windows && pt.hookMat && pt.toned === 4, `零件沒接上：${J(pt)}`);
  P(first.cut0.patched >= 8, `挖洞的材質沒接上：${J(first.cut0)}`);
  const h = first.heights;
  P(near(h.pad, PADY, 0.01) && near(h.hall, 0.32, 0.01) && near(h.field, 1.75, 0.01) && near(h.wall, 2.44, 0.01) && near(h.deck, 1.74, 0.01), `高度不對：${J(h)}`);
  const m0 = first.m0;
  P(box(m0.door, CLOSED) && box(m0.openRef, OPEN), `一開始捲門不在原檔關著的位置，或「開_捲門」量到的不對：${J([m0.door, m0.openRef])}`);
  P(m0.hook && near(m0.hook[1], HOOK.hookBottom, 0.03) && m0.rope && near(m0.rope[1], 13.9, 0.03) && near(m0.rope[4], HOOK.ropeTop, 0.03), `一開始吊鉤、吊索不在原檔的位置：${J([m0.hook, m0.rope])}`);
  P(m0.wall && near(m0.wall[0], -15, 0.03) && near(m0.wall[3], 15, 0.03) && near(m0.wall[4], 12.35, 0.03) && m0.floor && near(m0.floor[4], 0.08, 0.02) && m0.field && near(m0.field[4], 1.51, 0.02), `牆、地板、測試場量到的跟原檔不一樣：${J([m0.wall, m0.floor, m0.field])}`);
  const l0 = first.levels0;
  P(first.state0 === '00000000' && l0.door === 0 && l0.lift === 0 && l0.slats === 23 && !l0.pass && l0.hook === 0 && l0.bays.every((k) => k === 0) && l0.arcs.every((k) => k === 0) && l0.posts === 0 && l0.windows === 0 && l0.light === 0 && near(l0.inner, 0.26, 0.01) && first.rings0.door && first.rings0.hook, `一開始不是全關、全暗：${J({ s: first.state0, l0, r: first.rings0 })}`);
  P(near(first.entry.y, 0, 0.03) && first.entry.here === id, `站前的地面不對：${J(first.entry)}`);
  P(first.straight.state === '00000000' && outside(first.straight.pos) && first.straight.pos[1] > 10 && first.straight.pos[1] < 12 && near(first.straight.pos[0], 6, 0.05) && first.straight.blocked > 0 && near(first.straight.y, PADY, 0.03), `朝正面的牆直直走沒有被擋在牆外：${J(first.straight)}`);
  const wh = (q) => q && q.scale === 1 && near(q.formula[0], q.matrix[0], 0.05) && near(q.formula[1], q.matrix[1], 0.05);
  P(wh(first.where), `「人在模型座標哪裡」公式算的跟矩陣算的不一樣：${J(first.where)}`);
  P(first.closedDoor.state === '00000000' && outside(first.closedDoor.pos) && first.closedDoor.pos[1] > 10 && first.closedDoor.pos[1] < 12 && near(first.closedDoor.pos[0], 2.5, 0.1), `捲門關著卻走得進去：${J(first.closedDoor)}`);
  P(first.outside.state === '00000000' && first.outside.levels.door === 0, `離門前的光圈 2 m 捲門就動了：${J(first.outside)}`);

  P(second.mid.state === '10000000' && second.mid.levels.door < 1 && second.mid.rings.door === false, `走進門前的光圈以後不對（或捲門是瞬間開的）：${J(second.mid)}`);
  P(second.early.pos[1] > 10.3 && !second.early.levels.pass, `捲門才剛動就走得進去：${J(second.early)}`);
  const hf = second.half;
  P(hf.levels.slats < 23 && hf.levels.slats > 4 && near(hf.door[1], -0.02 + hf.levels.lift, 0.03) && hf.door[4] <= DOOR.top + DOOR.slat + 0.03 && hf.door[4] > DOOR.top - DOOR.slat - 0.03, `捲門升到一半的時候不對（底要跟著升、頂不超過門楣一片）：${J(hf)}`);
  P(second.open.levels.lift === DOOR.lift && second.open.levels.slats === DOOR.keep && second.open.levels.pass && box(second.open.m.door, OPEN) && box(second.open.m.door, second.open.m.openRef), `捲門開到底以後跟原檔「開_捲門」不一樣：${J([second.open.levels, second.open.m.door, second.open.m.openRef])}`);

  const want3 = { 進門: ['10010000', true], '第 2 道': ['10110000', true], '第 1 道': ['11110000', true], 撞左牆: ['11110000', true], '第 4 道': ['11111000', true], '第 5 道': ['11111100', true], 撞後牆: ['11111100', true] };
  for (const st of third.steps) P(st.state === want3[st.name][0] && inside(st.pos), `走到「${st.name}」的時候狀態是 ${st.state}、人在 ${J(st.pos)}，應該是 ${want3[st.name][0]}、在大廳裡`);
  P(third.steps.length === 7, `大廳裡少記了幾步：${third.steps.length}`);
  P(near(third.inY, 0.32, 0.03) && third.blockedThroughDoor === 0 && third.cutIn.on === true, `從門洞進大廳不對（地板高度、被擋了、或鏡頭前的牆沒挖洞）：${J({ y: third.inY, b: third.blockedThroughDoor, c: third.cutIn })}`);
  const sL = third.steps.find((x) => x.name === '撞左牆'), sB = third.steps.find((x) => x.name === '撞後牆');
  P(sL && near(sL.pos[0], -(HALL.x - HALL.wall - BODY) + 0.15, 0.17) && sB && near(sB.pos[1], -(HALL.z - HALL.wall - BODY) + 0.15, 0.17), `在大廳裡撞牆，停的位置不在牆內側：${J([sL, sB])}`);
  P(third.lit.levels.bays.every((k) => k === 1) && near(third.lit.levels.light, 8, 0.1) && near(third.lit.levels.inner, 1, 0.01) && third.lit.levels.windows === 0 && !third.lit.done, `五道天窗都亮以後不對：${J(third.lit)}`);

  P(fourth.out.state === '11111100' && outside(fourth.out.pos) && fourth.out.blockedThroughDoor === 0 && fourth.out.cut.on === false && near(fourth.out.y, PADY, 0.03), `從門洞走出來不對：${J(fourth.out)}`);
  P(fourth.beside.arcs === '00000000' && near(fourth.beside.y, PADY, 0.03), `還沒上測試場白圈就亮了：${J(fourth.beside)}`);
  const lit = new Set();
  fourth.arcs.forEach((a, i) => {
    lit.add(a.k);
    const want = Array.from({ length: 8 }, (_, k) => (lit.has(k) ? 1 : 0)).join('');
    P(a.arcs === want && a.state === (i === 7 ? '11111110' : '11111100'), `白圈走到第 ${i + 1} 段（編號 ${a.k}）的時候是 ${a.arcs}／${a.state}，應該是 ${want}`);
  });
  P(near(fourth.fieldY, 1.75, 0.03), `測試場的地面高度不對：${fourth.fieldY}`);
  P(fourth.circle.state === '11111110' && fourth.circle.levels.posts === 1 && !fourth.circle.done && fourth.circle.levels.windows === 0, `白圈走完以後不對：${J(fourth.circle)}`);

  P(near(fifth.wallY, 2.44, 0.03) && near(fifth.deck.y, 1.74, 0.03), `圓牆頂、接台的高度不對：${J([fifth.wallY, fifth.deck.y])}`);
  P(fifth.rightWall.pos[0] >= HALL.x + BODY - 0.02 && fifth.rightWall.state === '11111110', `從接台穿進大廳的右牆了：${J(fifth.rightWall)}`);
  P(fifth.beforeHook.state === '11111110' && fifth.beforeHook.levels.hook === 0 && near(fifth.beforeHook.m.hook[1], HOOK.hookBottom, 0.03) && near(fifth.beforeHook.y, PADY, 0.03), `離吊鉤底下的光圈 2.2 m 吊鉤就動了：${J(fifth.beforeHook)}`);
  P(fifth.midHook.state === '11111111' && fifth.midHook.levels.hook < 1 && fifth.midHook.levels.windows < 1, `吊鉤是瞬間放下來的，或窗一下子全亮：${J(fifth.midHook)}`);
  const all = fifth.all;
  P(all.state === '11111111' && all.done && all.count === 8 && all.levels.windows === 1 && all.levels.hook === 1 && !all.rings.door && !all.rings.hook, `八件都做完以後不對：${J(all)}`);
  P(near(all.m.hook[1], HOOK.hookBottom - HOOK.drop, 0.03) && near(all.m.rope[1], HOOK.ropeTop - HOOK.ropeLen - HOOK.drop, 0.05) && near(all.m.rope[4], HOOK.ropeTop, 0.03) && near(all.m.hook[4], all.m.rope[1], 0.05), `吊鉤放下來以後，吊索沒有接著吊鉤：${J([all.m.hook, all.m.rope])}`);
  P(J(fifth.seen) === J(['00000000', '10000000', '10010000', '10110000', '11110000', '11111000', '11111100', '11111110', '11111111']), `做完的順序不對：${J(fifth.seen)}`);
  const mv = sixth.moved;
  P(mv.state === '11111111' && mv.done && mv.levels.lift === DOOR.lift && mv.levels.windows === 1 && near(mv.y, 0, 0.05), `被搬走以後做過的不見了：${J(mv)}`);

  return r;
}
