// 溫室星艦花園的玩法檢查：量地面（光圈、斜坡道、碼頭、水面、靠案源港那一側的碼頭外角），走到登船航廈旁邊的光圈被托進廊橋，
// 在廊橋裡往旁邊走會被拉回來，走進花園，一座一座走過 18 座水耕塔（燈一座一座亮），走出花園地板會被拉回來，
// 18 座都亮了以後船身的燈帶從船尾亮到船頭、艦橋和船頭的窗亮；走回廊橋的光圈被放回碼頭；上船以後被搬走就不算在船上。
import { join } from 'node:path';

const ORIGIN = [10, 22];
const L = (mx, mz) => [ORIGIN[1] - mz, mx - ORIGIN[0]];   // 模型座標 → 建地座標（這一站轉了 -90 度）
// 走過 18 座塔的順序（塔的編號，照 station.js 的 TOWERS）
const ROUTE = [10, 13, 16, 17, 15, 14, 12, 11, 9, 7, 8, 6, 4, 5, 3, 1, 2, 0];

export async function check({ page, shots, problems, id }) {
  const view = (from, to, pitch, dist) => page.evaluate(({ id, from, to, pitch, dist }) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    const a = s.plot.localToWorld(new V(from[0], 0, from[1])), b = s.plot.localToWorld(new V(to[0], 0, to[1]));
    w.player.place({ x: a.x, z: a.z }, b);
    w.player.pitch = pitch; w.player.dist = dist; w.player.snapCamera();
    if (window.__ph) window.__ph.here = null;
  }, { id, from, to, pitch, dist });
  // 人不動，只轉鏡頭（人在船上的時候用這個：用 place 搬人會被當成「被搬走」而下船）
  const look = (to, pitch, dist) => page.evaluate(({ id, to, pitch, dist }) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    const b = s.plot.localToWorld(new V(to[0], 0, to[1]));
    w.player.yaw = Math.atan2(w.player.pos.x - b.x, w.player.pos.z - b.z);
    w.player.pitch = pitch; w.player.dist = dist; w.player.snapCamera();
  }, { id, to, pitch, dist });
  const shot = async (name, wait = 1100) => {
    await page.waitForTimeout(wait);
    await page.evaluate(() => window.__world.player.snapCamera());
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(shots, `${id}_玩法_${name}.jpg`), type: 'jpeg', quality: 80 });
  };
  const ARRIVE = [L(67, 22), L(8, 6), 0.26, 24];          // 從入口光圈後面看船頭
  const HIGH = [L(74, 44), L(4, 8), 0.42, 58];            // 從船頭外面、靠碼頭那一側的高處看（原圖的鏡位再拉高）

  await view(...ARRIVE);
  await shot('燈還沒亮', 900);
  await view(...HIGH);
  await shot('燈還沒亮_高處', 900);

  await page.evaluate((id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, V = w.camera.position.constructor;
    const T = window.__ph = { here: null, seen: [m.lit] };
    T.watch = setInterval(() => { if (T.seen[T.seen.length - 1] !== m.lit) T.seen.push(m.lit); }, 20);
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    // 放到建地座標的 (lx, lz)，等畫面真的算過兩格（這一站會看「一格走多遠」來判斷是不是被搬走）
    T.step = async (lx, lz) => {
      const p = s.plot.localToWorld(new V(lx, 0, lz));
      w.player.pos.set(p.x, 0, p.z);
      await frame();
    };
    // 人現在在模型座標的哪裡
    T.pos = () => { const l = s.toLocal(w.player.pos); return [+(l.z + m.origin.x).toFixed(2), +(m.origin.z - l.x).toFixed(2)]; };
    // 走到模型座標的 (mx, mz)
    T.go = async (mx, mz, each = 1.2) => {
      const to = m.local(mx, mz), a = T.here || to, n = Math.max(1, Math.round(Math.hypot(to[0] - a[0], to[1] - a[1]) / each));
      for (let i = 1; i <= n; i++) { const u = i / n; await T.step(a[0] + (to[0] - a[0]) * u, a[1] + (to[1] - a[1]) * u); }
      T.here = to;
    };
    T.wait = (ms) => new Promise((r) => setTimeout(r, ms));
    T.sync = () => { T.here = m.local(...T.pos()); };
    // 等飄完
    T.landed = async () => { for (let i = 0; i < 200 && m.riding; i++) await T.wait(50); await T.wait(200); T.sync(); };
    // 光子的高度是慢慢貼到地面的，所以等它不再變了才量（最多等 3 秒）
    T.y = async () => {
      let last = w.player.y;
      for (let i = 0; i < 30; i++) { await T.wait(100); const now = w.player.y; if (Math.abs(now - last) < 0.004) break; last = now; }
      return +w.player.y.toFixed(2);
    };
  }, id);

  // 走路那一段把畫面縮小（無頭瀏覽器算圖慢），拍照前再放回來
  const full = page.viewportSize();
  const small = () => page.setViewportSize({ width: 400, height: 225 });
  await small();

  const first = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = { total: m.total, parts: m.parts, marks0: m.marksShown, rings0: m.ringsShown, lit0: m.lit, lamp0: [0, 9, 17].map((k) => m.lampLevel(k)), hull0: [m.hullLevel(-36), m.hullLevel(0), m.hullLevel(38)], win0: m.windows(), status0: m.onInteract() };
    const here = () => w.stations.here?.id;
    const hb = w.stations.byId.get('11-case-harbor'), hl = hb ? s.toLocal(hb.center) : null;
    out.harbour = hl ? [+hl.x.toFixed(1), +hl.z.toFixed(1)] : null;   // 隔壁案源港的建地中心在這一站的建地座標哪裡
    // 入口光圈 → 斜坡道 → 碼頭
    await T.go(63.5, 22); out.entryY = await T.y(); out.entryHere = here();
    await T.go(61.6, 23.6); await T.go(58.25, 30.0, 0.6); out.rampY = await T.y();
    await T.go(54.9, 36.4, 0.6); await T.go(52, 38); out.pierY = await T.y();
    // 靠案源港那一側的碼頭外角、最外面那個花台旁邊：腳下要算這一站的，不能被隔壁站搶走
    await T.go(54.6, 50.6); out.cornerY = await T.y(); out.cornerHere = here();
    await T.go(44.5, 50.6); out.planterY = await T.y(); out.planterHere = here();
    await T.go(29, 57.6); out.outerY = await T.y(); out.outerHere = here();
    // 雨棚底下 → 航廈旁邊。先走到「放回碼頭的落點」，那裡不該被托上去
    await T.go(8, 46); out.canopyY = await T.y();
    await T.go(-15, 47);
    await T.go(m.board.land[0], m.board.land[1]); await T.wait(300); out.atLand = { riding: m.riding, aboard: m.aboard };
    out.beforeRing = m.boards;
    // 走進光圈
    await T.go(m.board.ring[0], m.board.ring[1], 0.5); await T.wait(120);
    out.ridingUp = m.riding;
    await T.landed();
    out.afterRing = { boards: m.boards, aboard: m.aboard, pos: T.pos(), y: await T.y(), rings: m.ringsShown };
    // 廊橋裡：往前走、往旁邊走（要被拉回來）
    await T.go(...m.tubePoint(22)); out.tubeY = await T.y();
    const side = m.tubePoint(24, 3.2), before = m.pulled;
    await T.step(...m.local(side[0], side[1])); await T.wait(200);
    out.sidePull = { pulled: m.pulled - before, pos: T.pos(), aboard: m.aboard, want: m.tubePoint(24, 1.0).map((n) => +n.toFixed(2)) };
    T.sync();
    await T.go(...m.tubePoint(40)); await T.go(...m.tubePoint(51)); out.liftY = await T.y();
    await T.go(...m.tubePoint(57.5)); out.gardenY = await T.y(); out.gardenPos = T.pos();
    out.litAtDoor = m.lit; out.aboardGarden = m.aboard;
    // 第一座塔（第 10 號，離廊橋口最近）
    await T.go(14.5, 9.6, 0.6); await T.wait(150);
    out.lit1 = m.lit; out.state1 = m.state;
    await T.wait(1100); out.lamp1 = [10, 0, 13].map((k) => m.lampLevel(k)); out.marks1 = m.marksShown;
    // 走到幾座塔中間的空地（不碰到別座），從罩子外面拍
    await T.go(20, 4); await T.wait(100); out.litAtGap = m.lit;
    return out;
  }, id);

  await page.setViewportSize(full);
  await look(L(14.5, 30), 0.5, 36);
  await shot('第一座塔亮了_罩子外面看', 900);
  await look(L(14.5, 6.8), 0.34, 6.5);
  await shot('第一座塔亮了_花園裡', 900);
  await small();

  const mid = await page.evaluate(async ({ id, route }) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = { order: [] };
    for (const k of route.slice(1, -1)) {
      const [x, z] = m.towers[k];
      if (k === 16) await T.go(30, 5.5);            // 繞一下，不要擦過第 15 號塔
      await T.go(x, z);
      await T.wait(60);
      out.order.push(m.lit);
      if (k === 6) out.centreY = await T.y();       // 花園正中間
      if (k === 5) {
        // 走出花園地板（往玻璃罩外面走 3 m），要被拉回來，人還在船上
        await T.go(-7.5, -12);
        const before = m.pulled;
        await T.step(...m.local(-7.5, -17)); await T.wait(200);
        out.edgePull = { pulled: m.pulled - before, pos: T.pos(), aboard: m.aboard, y: await T.y() };
        T.sync();
      }
    }
    await T.go(-18.5, 0); await T.wait(100);       // 最後一座（船尾那一座）前面的空地
    out.lit17 = m.lit; out.done17 = m.done; out.hull17 = [m.hullLevel(-36), m.hullLevel(38)]; out.status17 = m.onInteract(); out.marks17 = m.marksShown;
    return out;
  }, { id, route: ROUTE });

  await page.setViewportSize(full);
  await look(L(-22, 30), 0.5, 38);
  await shot('剩最後一座_罩子外面看', 900);
  await small();

  const last = await page.evaluate(async ({ id, route }) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = {};
    const [x, z] = m.towers[route[route.length - 1]];
    await T.go(x, z); await T.wait(60);
    out.lit18 = m.lit; out.done = m.done;
    // 燈帶掃到一半：船尾亮了、船頭還沒
    for (let i = 0; i < 100 && m.power < 0.3; i++) await T.wait(40);
    out.half = { power: m.power, stern: m.hullLevel(-36), bow: m.hullLevel(38), win: m.windows() };
    for (let i = 0; i < 160 && !m.powered; i++) await T.wait(100);
    clearInterval(T.watch);
    if (T.seen[T.seen.length - 1] !== m.lit) T.seen.push(m.lit);
    Object.assign(out, { powered: m.powered, power: m.power, seen: T.seen, state: m.state, lampEnd: [0, 9, 17].map((k) => m.lampLevel(k)), hullEnd: [m.hullLevel(-36), m.hullLevel(0), m.hullLevel(38)], winEnd: m.windows(), status: m.onInteract(), marksEnd: m.marksShown });
    await T.go(6, -3.5);                            // 花園中段幾座塔中間的空地
    return out;
  }, { id, route: ROUTE });

  await page.setViewportSize(full);
  await look(L(30, 0), 0.3, 9);
  await shot('18 座都亮了_花園裡', 900);
  await look(L(6, 30), 0.5, 44);
  await shot('18 座都亮了_罩子外面看', 900);
  await small();

  const back = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = {};
    // 走回廊橋 → 下船的光圈
    await T.go(3.5, 7.5); await T.go(14, 10.5); await T.go(...m.tubePoint(57.5));
    await T.go(...m.tubePoint(40)); out.backTubeY = await T.y();
    return out;
  }, id);

  await page.setViewportSize(full);
  await look(L(12.65, 14.36), 0.06, 3.6);
  await shot('廊橋裡往船看', 900);
  await small();

  const off = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = {};
    await T.go(...m.tubePoint(12)); await T.go(...m.tubePoint(8.2));
    out.beforeExit = { leaves: m.leaves, aboard: m.aboard };
    await T.go(...m.board.exit, 0.4); await T.wait(120);
    out.ridingDown = m.riding;
    await T.landed();
    out.afterExit = { leaves: m.leaves, aboard: m.aboard, pos: T.pos(), y: await T.y(), want: m.board.land.map((n) => +n.toFixed(2)) };
    await T.wait(600); out.stay = { riding: m.riding, aboard: m.aboard, boards: m.boards };
    // 再上船一次，然後被搬到入口光圈：不該還算在船上
    await T.go(m.board.ring[0], m.board.ring[1], 0.5); await T.wait(120); await T.landed();
    out.again = { boards: m.boards, aboard: m.aboard };
    return out;
  }, id);
  await view(L(63.5, 22), L(0, 0), 0.26, 20);
  const moved = await page.evaluate(async (id) => {
    const w = window.__world, m = w.stations.byId.get(id).module, T = window.__ph;
    await T.wait(400);
    const out = { aboard: m.aboard, riding: m.riding, y: await T.y(), lit: m.lit, done: m.done };
    // 水面、水面外面
    T.here = null;
    await T.go(47, 12); out.waterY = await T.y();
    T.here = null;
    await T.go(57, 8); out.landY = await T.y();
    T.here = null;
    await T.go(0, -20); out.farWaterY = await T.y();
    return out;
  }, id);

  await page.setViewportSize(full);

  const out = { ...first, ...mid, ...last, ...back, ...off, moved };
  const tag = '[星艦花園]';
  const near = (v, want, tol = 0.06) => Math.abs(v - want) <= tol;
  const at = (p, q, tol = 0.25) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= tol;
  const P = out.parts, dim = (v) => near(v, 0.05, 0.02), on = (v) => near(v, 1, 0.02);
  if (out.total !== 18) problems.push(`${tag} 水耕塔是 ${out.total} 座，應該 18`);
  if (P.lampMeshes < 1 || P.lampVerts < 5000 || P.lampPerTower.some((n) => n < 60)) problems.push(`${tag} 塔燈沒有分到每一座塔（零件 ${P.lampMeshes}、頂點 ${P.lampVerts}、每座 ${P.lampPerTower.join('、')}）`);
  if (P.hull !== 2 || P.hullVerts < 4000 || P.bridge !== 2 || P.bow !== 1) problems.push(`${tag} 船身燈帶 ${P.hull} 樣（${P.hullVerts} 個頂點）、艦橋 ${P.bridge} 樣、船頭觀景窗 ${P.bow} 樣，應該 2、2、1`);
  if (P.waterTris < 8 || P.pierMat !== 1) problems.push(`${tag} 補的水面 ${P.waterTris} 個面、碼頭的材質找到 ${P.pierMat} 個`);
  if (!near(P.edgeY, 7.06, 0.05)) problems.push(`${tag} 廊橋口的花園地板高度不對（${P.edgeY}，應該 7.06）`);
  if (P.marks !== 18 || out.marks0 !== 18 || out.rings0.join() !== 'true,false' || out.afterRing.rings.join() !== 'false,true') problems.push(`${tag} 光環不對（塔腳下 ${P.marks} 個、一開始看得到 ${out.marks0} 個；登船／下船的光圈一開始 ${out.rings0}、上船以後 ${out.afterRing.rings}）`);
  if (out.marks1 !== 17 || out.marks17 !== 1 || out.marksEnd !== 0) problems.push(`${tag} 塔亮了以後腳下的光環沒有跟著收掉（亮 1 座剩 ${out.marks1}、亮 17 座剩 ${out.marks17}、全亮剩 ${out.marksEnd}）`);
  if (out.litAtGap !== 1) problems.push(`${tag} 站在幾座塔中間的空地就多亮了（${out.litAtGap}）`);
  if (out.lit0 !== 0 || !out.lamp0.every(dim) || !out.hull0.every(dim) || ![...out.win0.bridge, ...out.win0.bow].every(dim)) problems.push(`${tag} 一開始的樣子不對（亮 ${out.lit0}、塔燈 ${out.lamp0.join('、')}、船身 ${out.hull0.join('、')}、窗 ${JSON.stringify(out.win0)}）`);
  if (out.entryHere !== id || !near(out.entryY, 0)) problems.push(`${tag} 入口光圈那裡不對（站在 ${out.entryHere}、高度 ${out.entryY}）`);
  if (!near(out.rampY, 1.03, 0.1) || !near(out.pierY, 2.05)) problems.push(`${tag} 斜坡道或碼頭的高度不對（斜坡道中段 ${out.rampY}，應該 1.03；碼頭 ${out.pierY}，應該 2.05）`);
  if (out.cornerHere !== id || out.planterHere !== id || out.outerHere !== id || !near(out.cornerY, 2.05) || !near(out.planterY, 2.05) || !near(out.outerY, 2.05)) {
    problems.push(`${tag} 靠案源港那一側的碼頭被隔壁站搶走了（外角 ${out.cornerHere} ${out.cornerY}、花台旁 ${out.planterHere} ${out.planterY}、外緣 ${out.outerHere} ${out.outerY}；都應該是這一站、高度 2.05）`);
  }
  if (!out.harbour || !(out.harbour[0] < -70 && out.harbour[0] > -80)) problems.push(`${tag} 案源港不在碼頭那一側（它的中心在這一站的建地座標 ${out.harbour}，應該在 -75, 34 附近）`);
  if (!near(out.canopyY, 2.05)) problems.push(`${tag} 雨棚底下的高度不對（${out.canopyY}）`);
  if (out.atLand.riding || out.atLand.aboard || out.beforeRing !== 0) problems.push(`${tag} 還沒走進光圈就被托上去了（${JSON.stringify(out.atLand)}、上船 ${out.beforeRing} 次）`);
  if (!out.ridingUp) problems.push(`${tag} 走進登船的光圈沒有開始飄`);
  if (out.afterRing.boards !== 1 || !out.afterRing.aboard || !at(out.afterRing.pos, [-24.41, 37.9]) || !near(out.afterRing.y, 5.96)) problems.push(`${tag} 沒有被托進廊橋（${JSON.stringify(out.afterRing)}；應該在 -24.41, 37.9、高度 5.96）`);
  if (!near(out.tubeY, 5.96)) problems.push(`${tag} 廊橋裡的高度不對（${out.tubeY}，應該 5.96）`);
  if (out.sidePull.pulled < 1 || !out.sidePull.aboard || !at(out.sidePull.pos, out.sidePull.want, 0.15)) problems.push(`${tag} 在廊橋裡往旁邊走沒有被拉回來（${JSON.stringify(out.sidePull)}）`);
  if (!(out.liftY > 6.0 && out.liftY < 6.62) || !near(out.gardenY, P.edgeY + 0.05, 0.08) || !out.aboardGarden) problems.push(`${tag} 廊橋接花園那一段的高度不對（廊橋尾 ${out.liftY}、花園口 ${out.gardenY}，花園口應該 ${(P.edgeY + 0.05).toFixed(2)}）`);
  if (out.litAtDoor !== 0) problems.push(`${tag} 剛進花園還沒走到塔旁邊就亮了 ${out.litAtDoor} 座`);
  if (out.lit1 !== 1 || out.state1 !== '000000000010000000') problems.push(`${tag} 走到第一座塔旁邊，亮的不是那一座（${out.lit1}、${out.state1}）`);
  if (!on(out.lamp1[0]) || !dim(out.lamp1[1]) || !dim(out.lamp1[2])) problems.push(`${tag} 第一座塔亮了以後，燈的顏色不對（那一座 ${out.lamp1[0]}、別座 ${out.lamp1[1]}、${out.lamp1[2]}）`);
  if (out.order.some((n, i) => n !== i + 2)) problems.push(`${tag} 塔不是一座一座亮的（走過每一座以後的數目：${out.order.join('、')}）`);
  if (!out.edgePull || out.edgePull.pulled < 1 || !out.edgePull.aboard || !(out.edgePull.pos[1] > -14.2 && out.edgePull.pos[1] < -12.5) || !(out.edgePull.y > 6.5 && out.edgePull.y < 7.15)) problems.push(`${tag} 走出花園地板沒有被拉回來（${JSON.stringify(out.edgePull)}）`);
  if (out.lit17 !== 17 || out.done17 || !out.hull17.every(dim)) problems.push(`${tag} 還剩一座的時候就不對了（亮 ${out.lit17}、船身 ${out.hull17.join('、')}）`);
  if (!near(out.centreY, 7.11, 0.12)) problems.push(`${tag} 花園中間的地板高度不對（${out.centreY}，應該 7.11 上下）`);
  if (out.lit18 !== 18 || !out.done) problems.push(`${tag} 18 座沒有都亮（${out.lit18}）`);
  if (!(out.half.power >= 0.3 && out.half.power < 0.8) || !on(out.half.stern) || !dim(out.half.bow) || !out.half.win.bridge.every((v) => v > 0.9) || !out.half.win.bow.every(dim)) problems.push(`${tag} 燈帶不是從船尾亮到船頭（${JSON.stringify(out.half)}）`);
  if (!out.powered || out.power !== 1 || !out.lampEnd.every(on) || !out.hullEnd.every(on) || ![...out.winEnd.bridge, ...out.winEnd.bow].every(on)) problems.push(`${tag} 最後沒有全亮（塔燈 ${out.lampEnd.join('、')}、船身 ${out.hullEnd.join('、')}、窗 ${JSON.stringify(out.winEnd)}）`);
  if (out.seen.length !== 19 || out.seen.some((n, i) => n !== i)) problems.push(`${tag} 亮的塔數不是 0→1→…→18（${out.seen.join('→')}）`);
  if (!near(out.backTubeY, 5.96)) problems.push(`${tag} 回程廊橋裡的高度不對（${out.backTubeY}）`);
  if (out.beforeExit.leaves !== 0 || !out.beforeExit.aboard || !out.ridingDown) problems.push(`${tag} 下船的光圈不對（走進去之前 ${JSON.stringify(out.beforeExit)}、走進去有沒有開始飄 ${out.ridingDown}）`);
  if (out.afterExit.leaves !== 1 || out.afterExit.aboard || !at(out.afterExit.pos, out.afterExit.want) || !near(out.afterExit.y, 2.05)) problems.push(`${tag} 沒有被放回碼頭（${JSON.stringify(out.afterExit)}）`);
  if (out.stay.riding || out.stay.aboard || out.stay.boards !== 1) problems.push(`${tag} 放回碼頭以後又被托上去了（${JSON.stringify(out.stay)}）`);
  if (out.again.boards !== 2 || !out.again.aboard) problems.push(`${tag} 第二次上船沒成功（${JSON.stringify(out.again)}）`);
  if (out.moved.aboard || out.moved.riding || !near(out.moved.y, 0)) problems.push(`${tag} 在船上被搬到入口以後還算在船上（${JSON.stringify(out.moved)}）`);
  if (out.moved.lit !== 18 || !out.moved.done) problems.push(`${tag} 下船以後亮的燈不見了（${out.moved.lit}）`);
  if (!near(out.moved.waterY, 0.05) || !near(out.moved.landY, 0) || !near(out.moved.farWaterY, 0.05)) problems.push(`${tag} 水面的高度不對（船頭前的水 ${out.moved.waterY}、水外面 ${out.moved.landY}、船另一側的水 ${out.moved.farWaterY}；應該 0.05、0、0.05）`);

  // 全亮以後從外面拍
  await view(...ARRIVE);
  await shot('全亮_從入口看', 900);
  await view(...HIGH);
  await shot('全亮_高處', 900);
  await view(L(50, 40), L(0, 2), 0.16, 20);
  await shot('全亮_碼頭上看船', 900);
  await view(L(-10, 50), L(-30, 41), 0.2, 15);
  await shot('登船航廈和光圈', 900);
  await view(L(8, 44), L(-4, 30), 0.1, 16);
  await shot('雨棚底下', 900);
  await view(L(20, -40), L(0, 0), 0.3, 46);
  await shot('全亮_另一側', 900);
  await view(L(-62, 6), L(-30, 0), 0.32, 34);
  await shot('全亮_船尾', 900);
  await view(L(61.6, 23.6), L(54.9, 36.4), 0.3, 12);
  await shot('斜坡道', 900);
  return out;
}
