// 軌道溫室環的玩法檢查：量地面、走進地台中央的光圈被托進環裡（離建地一百多公尺、在世界邊界外面）、
// 環裡往圓心／往外走會被擋回來、真的按鍵走路不會被世界邊界拉回去、順時針走一整圈（八段一段一段亮、
// 走到離建地最遠的對面腳下還是這一站在算）、走進環裡的光圈回地面、再上去一次以後被搬走就放人。
// 第 25 班加的兩件：「抬頭看…」的提示要走上地台才跳（離建地中心 17.2 m、22 m 都不跳）；
// 人在環裡把鏡頭拉到 45 m，鏡頭要被留在管子裡（退到管壁外面整個畫面是白的）。
// 環上的位置用「半徑 r、方位角 deg」記（0 在正北、俯視順時針），世界座標 = (r·sin deg, −r·cos deg)。
import { join } from 'node:path';

export async function check({ page, shots, problems, id }) {
  const bad = (msg) => problems.push(`[玩法] ${msg}`);
  // 人在地上的時候：搬到世界座標 from、臉朝 to
  const view = (from, to, pitch, dist) => page.evaluate(({ from, to, pitch, dist }) => {
    const w = window.__world;
    w.player.place({ x: from[0], z: from[1] }, { x: to[0], z: to[1] });
    w.player.pitch = pitch; w.player.dist = dist; w.player.snapCamera();
    if (window.__ph) window.__ph.here = null;
  }, { from, to, pitch, dist });
  // 人不動，只轉鏡頭（人在環裡的時候用這個：用 place 搬人會被當成「被搬走」）
  const look = (to, pitch, dist) => page.evaluate(({ to, pitch, dist }) => {
    const w = window.__world;
    w.player.yaw = Math.atan2(w.player.pos.x - to[0], w.player.pos.z - to[1]);
    w.player.pitch = pitch; w.player.dist = dist; w.player.snapCamera();
  }, { to, pitch, dist });
  const shot = async (name, wait = 1100) => {
    await page.waitForTimeout(wait);
    await page.evaluate(() => window.__world.player.snapCamera());
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(shots, `${id}_玩法_${name}.jpg`), type: 'jpeg', quality: 80 });
  };
  // 人在地上的時候：把鏡頭直接放到天上某一點拍（鎖住人，鏡頭就不會被擺回去）
  const sky = async (name, pos, target, wait = 900) => {
    await page.evaluate(({ pos, target }) => {
      const w = window.__world;
      w.player.locked = true;
      window.__sky = () => { w.camera.position.set(...pos); w.camera.lookAt(...target); };
      window.__sky();
    }, { pos, target });
    await page.waitForTimeout(wait);
    await page.evaluate(() => window.__sky());
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(shots, `${id}_玩法_${name}.jpg`), type: 'jpeg', quality: 80 });
    await page.evaluate(() => { const w = window.__world; w.player.locked = false; w.player.snapCamera(); });
  };
  const W = (r, deg) => [r * Math.sin(deg * Math.PI / 180), -r * Math.cos(deg * Math.PI / 180)];

  await view(W(154, 270), W(0, 0), -0.5, 3.6);
  await shot('還沒上去_從這一站往廣場上空看', 900);
  await view(W(30, 90), W(132, 270), -0.5, 3.6);
  await shot('還沒上去_從廣場往這一站看', 900);
  await sky('還沒上去_從高處看整圈', [...W(420, 250).slice(0, 1), 300, W(420, 250)[1]], [0, 90, 0]);

  await page.evaluate((id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, V = w.camera.position.constructor;
    const T = window.__ph = { here: null, ring: null, seen: [[m.count, m.state]] };
    T.watch = setInterval(() => { if (T.seen[T.seen.length - 1][0] !== m.count) T.seen.push([m.count, m.state, m.where()[1]]); }, 20);
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    T.frame = frame;
    // 建地座標
    T.step = async (x, z) => { const p = s.plot.localToWorld(new V(x, 0, z)); w.player.pos.set(p.x, 0, p.z); await frame(); };
    T.pos = () => { const l = s.toLocal(w.player.pos); return [+l.x.toFixed(2), +l.z.toFixed(2)]; };
    T.go = async (x, z, each = 1.0) => {
      const a = T.here || [x, z], n = Math.max(1, Math.round(Math.hypot(x - a[0], z - a[1]) / each));
      for (let i = 1; i <= n; i++) { const u = i / n; await T.step(a[0] + (x - a[0]) * u, a[1] + (z - a[1]) * u); }
      T.here = [x, z];
    };
    // 環上：沿著弧線走到 (r, deg)，deg 可以超過 360（一直順時針走）
    T.stepRing = async (r, deg) => { const a = deg * Math.PI / 180; w.player.pos.set(r * Math.sin(a), 0, -r * Math.cos(a)); await frame(); };
    T.syncRing = () => { const q = m.where(); T.ring = [q[0], T.ring ? T.ring[1] + ((q[1] - T.ring[1]) % 360 + 540) % 360 - 180 : q[1]]; };
    T.goRing = async (r, deg, each = 6) => {
      const a = T.ring, len = Math.hypot(r - a[0], (deg - a[1]) * Math.PI / 180 * (r + a[0]) / 2), n = Math.max(1, Math.ceil(len / each));
      for (let i = 1; i <= n; i++) { const u = i / n; await T.stepRing(a[0] + (r - a[0]) * u, a[1] + (deg - a[1]) * u); }
      T.ring = [r, deg];
    };
    T.wait = (ms) => new Promise((r) => setTimeout(r, ms));
    T.landed = async () => { for (let i = 0; i < 900 && m.riding; i++) await T.wait(50); await T.wait(250); T.here = T.pos(); T.ring = null; T.syncRing(); };
    T.y = async () => {
      let last = w.player.y;
      for (let i = 0; i < 40; i++) { await T.wait(100); const now = w.player.y; if (Math.abs(now - last) < 0.004) break; last = now; }
      return +w.player.y.toFixed(2);
    };
    T.snap = async () => ({ aboard: m.aboard, where: m.where(), y: await T.y(), here: w.stations.here?.id ?? null, holding: m.holding, count: m.count, state: m.state, fromCenter: +Math.hypot(w.player.pos.x, w.player.pos.z).toFixed(1) });
  }, id);

  const full = page.viewportSize();
  const small = () => page.setViewportSize({ width: 400, height: 225 });
  await small();

  const first = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const here = () => w.stations.here?.id ?? null;
    const out = { total: m.total, alt: m.alt, parts: m.parts, landY: m.landY, downY: m.downY, count0: m.count, state0: m.state, holding0: m.holding, rings0: m.ringsShown, glow0: m.glow, all0: m.allGlow, status0: m.onInteract(), keep: m.keep };
    out.center = [+s.center.x.toFixed(1), +s.center.z.toFixed(1)];
    out.path = [0, 0.2, 0.4, 0.6, 0.7, 0.8, 0.85, 0.9, 0.95, 1].map((e) => [e, ...m.pathAt(e)]);
    out.floor = [254, 260, 266, 272, 278, 284, 290, 293].map((r) => [r, m.floorAt(0, -r), m.floorAt(r, 0), m.floorAt(r * 0.7071, r * 0.7071)]);
    // 提示：走上地台（離建地中心 16 m 以內）才跳。蛛行機那條引導線離這裡最近 17.2 m，不該跳
    out.hint = { range: m.hint, told0: m.told };
    await T.step(17.2, 0); await T.frame(); out.hint.side = m.told;
    T.here = null;
    // 地台上：地面，腳下是這一站
    await T.go(0, 22); await T.frame(); out.hint.at22 = m.told;
    await T.go(0, 12); await T.frame(); out.hint.onPad = m.told;
    out.groundY = await T.y(); out.groundHere = here();
    // 放回地面的落點：不該把人托上去
    await T.go(m.lift.land[0], m.lift.land[1]); await T.wait(300); out.atLand = { riding: m.riding, aboard: m.aboard };
    // 走進地台中央的光圈
    await T.go(m.lift.ring[0], m.lift.ring[1], 0.5); await T.wait(150);
    out.ridingUp = m.riding; out.holdingRide = m.holding;
    await T.wait(2600); out.midRide = { y: +w.player.y.toFixed(1), where: m.where(), here: here() };
    return out;
  }, id);
  await page.setViewportSize(full);
  await page.evaluate(() => { const w = window.__world; w.player.yaw = Math.PI / 2 + 0.5; w.player.pitch = 0.05; w.player.dist = 30; });
  await shot('被光托上去的半路', 500);
  await small();

  const landed = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    await T.landed();
    const out = { after: await T.snap(), ups: m.ups, rings: m.ringsShown, expectY: +(m.alt + m.landY).toFixed(2), cam: { dist: w.player.dist, pitch: w.player.pitch, clear: m.clear, above: m.camAbove() } };
    return out;
  }, id);
  await page.setViewportSize(full);
  await look(W(268, 300), 0.5, 22);
  await shot('剛進環裡_往前看', 1600);
  await small();

  const walk = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = {};
    // 往圓心走：要被擋在園地裡
    const b0 = m.pulled;
    await T.goRing(249, 276, 3); await T.wait(150);                // 檢查自己一步不能超過 7 m（超過會被當成被搬走），被擋在 253.1 以後最多再往裡踩到 249
    out.inner = { pulled: m.pulled - b0, ...(await T.snap()) };
    T.ring = null; T.syncRing();
    return out;
  }, id);
  await page.setViewportSize(full);
  await look(W(0, 0), 0.32, 9);
  await shot('站在園地內緣_往城市看', 900);
  await small();
  Object.assign(walk, await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = {};
    // 往外走：也要被擋在園地裡
    const b0 = m.pulled;
    await T.goRing(298, 278, 3); await T.wait(150);
    out.outer = { pulled: m.pulled - b0, ...(await T.snap()) };
    T.ring = null; T.syncRing();
    await T.goRing(272, 280, 5);
    return out;
  }, id));
  // 真的按鍵走路：人在世界邊界（半徑 250）外面，不能被拉回去
  await page.evaluate(() => { const w = window.__world, p = w.player.pos; w.player.yaw = Math.atan2(-p.x, -p.z); w.player.snapCamera(); });   // 鏡頭在人的內側，按 W 是往外走
  const keyBefore = await page.evaluate((id) => window.__world.stations.byId.get(id).module.where(), id);
  await page.keyboard.down('w'); await page.waitForTimeout(900); await page.keyboard.up('w');
  await page.waitForTimeout(300);
  const keyAfter = await page.evaluate(async (id) => { const T = window.__ph, m = window.__world.stations.byId.get(id).module; const o = { where: m.where(), aboard: m.aboard, carried: m.carried }; T.ring = null; T.syncRing(); return o; }, id);

  // 順時針走一整圈：每 45° 記一次
  const lap = [];
  const NAMES = { 315: '走進第二段', 0: '走到正北', 90: '走到正東', 180: '走到正南' };      // 離建地最遠的是正東（建地在正西）
  const pull = {};
  for (let deg = 315; deg <= 585; deg += 45) {
    const rec = await page.evaluate(async ({ id, deg }) => {
      const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
      await T.goRing(270, deg - 3); const before = m.count;
      await T.goRing(270, deg + 4);
      await T.wait(120);
      const q = await T.snap();
      return { deg: deg % 360, before, ...q, camAbove: m.camAbove(), floor: m.floorAt(...[270 * Math.cos((deg + 4) * Math.PI / 180), 270 * Math.sin((deg + 4) * Math.PI / 180)]), toPlot: +Math.hypot(w.player.pos.x - s.center.x, w.player.pos.z - s.center.z).toFixed(1) };
    }, { id, deg });
    lap.push(rec);
    const name = NAMES[deg % 360];
    if (name) {
      await page.setViewportSize(full);
      if (deg % 360 === 315) { await look(W(270, 300), 0.5, 24); await shot(`${name}_回頭看`, 1800); }
      else if (deg % 360 === 0) { await look(W(0, 0), 0.45, 24); await shot(`${name}_往城市看`, 1800); }
      else if (deg % 360 === 90) { await look(W(270, 60), 0.5, 22); await shot(`${name}_沿著園地往回看`, 1800); }
      else {
        // 第 16–24 班這一張是「往城市看、鏡頭離 26 m」，鏡頭退到管壁外面，拍出來一整片灰白。換成沿著園地往回看
        await look(W(270, 215), 0.5, 22); await shot(`${name}_沿著園地往回看`, 1800);
        // 鏡頭拉到 45 m，放在人的外側（看圓心）和內側（看外面）：都要被留在管子裡
        for (const [key, to] of [['outer', W(0, 0)], ['inner', W(600, 184)]]) {
          const before = await page.evaluate((id) => window.__world.stations.byId.get(id).module.camPulls, id);
          await look(to, 0.45, 45);
          await page.waitForTimeout(2500);
          pull[key] = await page.evaluate(({ id, before }) => {
            const w = window.__world, m = w.stations.byId.get(id).module, c = w.camera.position, p = w.player;
            return { off: m.camOff(), pulls: m.camPulls - before, above: m.camAbove(), clear: m.clear, limit: m.cam.inside,
              fromHead: +Math.hypot(c.x - p.pos.x, c.y - (p.y + 1.7 + p.dist * 0.06), c.z - p.pos.z).toFixed(1), want: p.dist };
          }, { id, before });
          await page.waitForTimeout(600);
          await page.screenshot({ path: join(shots, `${id}_玩法_${name}_鏡頭拉到45m_在人的${key === 'outer' ? '外側' : '內側'}.jpg`), type: 'jpeg', quality: 80 });
        }
        await look(W(0, 0), 0.45, 22);
      }
      await small();
    }
  }
  const doneState = await page.evaluate(async (id) => {
    const m = window.__world.stations.byId.get(id).module, T = window.__ph;
    await T.wait(2600);
    return { count: m.count, done: m.done, state: m.state, glow: m.glow, all: m.allGlow, seen: T.seen, status: m.onInteract() };
  }, id);
  await page.setViewportSize(full);
  await look(W(0, 0), 0.4, 20);
  await shot('八段都亮_從環裡往中樞看', 1200);
  await small();

  // 繼續走到回地面的光圈
  const down = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = {};
    await T.goRing(m.down.r, m.down.deg + 360 - 2.5);
    out.before = { aboard: m.aboard, riding: m.riding, rings: m.ringsShown, where: m.where() };
    // 一小步一小步走進光圈；一被接走就不要再搬人（再搬會被當成「被搬走」）
    for (let d = m.down.deg + 360 - 2.5; d <= m.down.deg + 360 + 0.01 && !m.riding; d += 0.1) await T.stepRing(m.down.r, d);
    await T.wait(200);
    out.ridingDown = m.riding; out.holdingRide = m.holding;
    await T.wait(2500); out.midRide = { y: +w.player.y.toFixed(1), where: m.where() };
    for (let i = 0; i < 900 && m.riding; i++) await T.wait(50);
    await T.wait(300);
    out.after = { aboard: m.aboard, downs: m.downs, pos: T.pos(), y: await T.y(), holding: m.holding, rings: m.ringsShown, here: w.stations.here?.id ?? null, count: m.count, state: m.state, done: m.done, fromCenter: +Math.hypot(w.player.pos.x, w.player.pos.z).toFixed(1) };
    T.here = T.pos();
    return out;
  }, id);
  await page.setViewportSize(full);
  await view(W(154, 270), W(0, 0), -0.5, 3.6);
  await shot('八段都亮_從這一站往廣場上空看', 900);
  await view(W(30, 90), W(132, 270), -0.5, 3.6);
  await shot('八段都亮_從廣場往這一站看', 900);
  await sky('八段都亮_在世界邊緣往上看環的下腹', [W(246, 262)[0], 2.5, W(246, 262)[1]], [W(279, 286)[0], 118, W(279, 286)[1]]);
  await sky('八段都亮_從高處看整圈', [W(420, 250)[0], 300, W(420, 250)[1]], [0, 90, 0]);
  await sky('八段都亮_從外面低處看_原圖那個方向', [W(600, 235)[0], 6, W(600, 235)[1]], [W(120, 300)[0], 150, W(120, 300)[1]]);
  await small();

  // 再上去一次，然後被搬走（站單、搭車都是這樣搬人）：要放人，腳下還給別的站
  const again = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = {};
    T.here = null;
    await T.go(0, 10); await T.go(m.lift.ring[0], m.lift.ring[1], 0.5); await T.wait(150);
    out.riding = m.riding;
    await T.landed();
    out.up = { aboard: m.aboard, ups: m.ups, holding: m.holding, count: m.count, y: await T.y() };
    const c0 = m.carried;
    w.player.place({ x: 0, z: 40 }, { x: 0, z: 0 });
    await T.frame(); await T.frame();
    out.moved = { aboard: m.aboard, riding: m.riding, holding: m.holding, carried: m.carried - c0, here: w.stations.here?.id ?? null, y: await T.y(), count: m.count, state: m.state, done: m.done };
    clearInterval(T.watch);
    return out;
  }, id);
  await page.setViewportSize(full);

  // ── 對答案 ──
  const near = (a, b, tol) => Math.abs(a - b) <= tol;
  if (first.total !== 8) bad(`總共該是 8 段，量到 ${first.total}`);
  if (!first.keep) bad('模組沒有標 keep（手機會把天上的環收掉）');
  if (!(first.parts.floorTris > 1000 && first.parts.floorCells > 50000)) bad(`草坡的高度表沒畫出來：${JSON.stringify(first.parts)}`);
  if (!(first.parts.lamps >= 6 && first.parts.grass >= 1 && first.parts.trees >= 4)) bad(`要分段亮的材質沒找齊：${JSON.stringify(first.parts)}`);
  if (first.count0 !== 0 || first.state0 !== '00000000' || first.glow0.some((g) => g !== 0) || first.all0 !== 0) bad(`一開始就有亮的：${first.state0} ${first.glow0}`);
  if (first.holding0[0] || first.holding0[1]) bad('一開始就把人扣住了（carry／unbound）');
  if (!(first.rings0[0] && !first.rings0[1])) bad(`一開始光圈顯示不對：${first.rings0}`);
  if (first.floor.some((row) => row.slice(1).some((h) => h == null))) bad(`園地有量不到高度的地方：${JSON.stringify(first.floor)}`);
  if (!near(first.groundY, 0, 0.05) || first.groundHere !== id) bad(`地台上不對：高 ${first.groundY}、腳下是 ${first.groundHere}`);
  const H = first.hint;
  if (H.range !== 16) bad(`提示的範圍該是 16 m，量到 ${H.range}`);
  if (H.told0) bad('檢查還沒開始，「抬頭看…」的提示就已經跳過了（到站、蓋章那幾步不該走上地台）');
  else if (H.side || H.at22 || !H.onPad) bad(`提示跳的地方不對（離中心 17.2 m：${H.side}、22 m：${H.at22}，都該是 false；走上地台：${H.onPad}，該是 true）`);
  if (first.atLand.riding || first.atLand.aboard) bad('站在放回地面的落點就被托上去了');
  if (!first.ridingUp) bad('走進地台中央的光圈沒有被托上去');
  if (!(first.holdingRide[0] && first.holdingRide[1])) bad(`被托上去的時候沒有把人扣住：${first.holdingRide}`);
  if (!(first.midRide.y > 20 && first.midRide.here === id)) bad(`托到一半不對：${JSON.stringify(first.midRide)}`);
  // 弧線：進管子之前不能從下面穿過艙底（離管中心線 31 m 內、又比環面低 5 m 以上，就是鑽進艙底了）
  for (const [e, r, h] of first.path) {
    const d = Math.hypot(r - 270, h - first.alt);
    if (d < 31 && h - first.alt < -8 && e < 0.97) bad(`托上去的弧線在 e=${e} 從下面穿過管子：半徑 ${r}、離環面 ${(h - first.alt).toFixed(1)}`);
  }
  const A = landed.after;
  if (!A.aboard || landed.ups !== 1) bad(`沒有進到環裡：${JSON.stringify(A)}`);
  if (!near(A.where[0], 264, 0.3) || !near(A.where[1], 274, 0.2)) bad(`落點不對：${A.where}`);
  if (!near(A.y, landed.expectY, 0.15)) bad(`落地高度 ${A.y}，該是 ${landed.expectY}`);
  if (A.here !== id || !A.holding[0] || !A.holding[1]) bad(`進了環以後腳下不是這一站在算：${JSON.stringify(A)}`);
  if (A.count !== 1 || A.state !== '00000010') bad(`一進環，腳下那一段（第 6 段）該亮：${A.state}`);
  if (!(!landed.rings[0] && landed.rings[1])) bad(`進環以後光圈顯示不對：${landed.rings}`);
  if (!(landed.cam.clear > landed.cam.dist && (landed.cam.above == null || landed.cam.above >= 1.7))) bad(`進環以後鏡頭不對（樹要清到人後面、鏡頭要在草坡上面）：${JSON.stringify(landed.cam)}`);
  if (!(walk.inner.pulled > 0 && near(walk.inner.where[0], 253.1, 0.2) && walk.inner.aboard)) bad(`往圓心走沒有被擋在園地邊上：${JSON.stringify(walk.inner)}`);
  if (!(walk.outer.pulled > 0 && near(walk.outer.where[0], 293.9, 0.2) && walk.outer.aboard)) bad(`往外走沒有被擋在園地邊上：${JSON.stringify(walk.outer)}`);
  if (!(keyAfter.aboard && keyAfter.carried === 0 && keyAfter.where[0] > keyBefore[0] + 2 && keyAfter.where[0] > 255)) bad(`在世界邊界外面按 W 走路不對：之前 ${keyBefore}、之後 ${JSON.stringify(keyAfter)}`);
  lap.forEach((q, i) => {
    if (!q.aboard || q.here !== id) bad(`走到 ${q.deg}° 的時候人不在環裡／腳下不是這一站：${JSON.stringify(q)}`);
    if (q.count !== i + 2 || q.before !== i + 1) bad(`走過 ${q.deg}° 的鋼箍：亮的段數該從 ${i + 1} 變 ${i + 2}，量到 ${q.before} → ${q.count}`);
    if (q.floor == null || !near(q.y, first.alt + q.floor, 0.2)) bad(`走到 ${q.deg}° 腳下高度 ${q.y}，草坡是 ${first.alt} + ${q.floor}`);
    if (q.fromCenter < 255) bad(`走到 ${q.deg}° 的時候被拉回世界邊界裡：離圓心 ${q.fromCenter}`);
    if (q.camAbove != null && q.camAbove < 1.7) bad(`走到 ${q.deg}° 的時候鏡頭掉到草坡底下：高出草坡 ${q.camAbove}`);
  });
  for (const key of ['outer', 'inner']) {
    const q = pull[key];
    if (!q) { bad(`沒有量到鏡頭拉遠（${key}）`); continue; }
    if (!(q.pulls > 0 && q.off <= q.limit + 0.3 && q.fromHead >= 3.9 && q.fromHead < q.want - 5)) bad(`鏡頭拉到 45 m（${key}）沒有被留在管子裡：${JSON.stringify(q)}`);
    if (q.above != null && q.above < 1.7) bad(`鏡頭拉回來以後掉到草坡底下（${key}）：${JSON.stringify(q)}`);
    if (!(q.clear > q.fromHead && q.clear < q.fromHead + 4)) bad(`鏡頭拉回來以後，樹要清到哪裡沒有跟著改（${key}）：${JSON.stringify(q)}`);
  }
  const far = lap.find((q) => q.deg === 90);
  if (!(far && far.toPlot > 380)) bad(`走到正東（離建地最遠的那一頭）應該離建地 400 m 左右：${far?.toPlot}`);
  if (!(doneState.count === 8 && doneState.done && doneState.state === '11111111' && doneState.glow.every((g) => g === 1) && doneState.all === 1)) bad(`走完一圈沒有全亮：${JSON.stringify(doneState)}`);
  if (doneState.seen.map((x) => x[0]).join() !== '0,1,2,3,4,5,6,7,8') bad(`不是一段一段亮的：${JSON.stringify(doneState.seen)}`);
  if (!(down.before.aboard && !down.before.riding)) bad(`走回鋼箍旁邊的時候不對：${JSON.stringify(down.before)}`);
  if (!down.ridingDown) bad('走進環裡的光圈沒有被放下去');
  const D = down.after;
  if (D.aboard || D.downs !== 1 || D.holding[0] || D.holding[1]) bad(`回到地面以後還扣著人：${JSON.stringify(D)}`);
  if (!near(D.y, 0, 0.05) || !near(D.pos[0], 0, 0.3) || !near(D.pos[1], 7, 0.3) || D.here !== id) bad(`回地面的落點不對：${JSON.stringify(D)}`);
  if (!(D.count === 8 && D.done)) bad(`回地面以後亮過的不見了：${D.state}`);
  if (!(again.riding && again.up.aboard && again.up.ups === 2)) bad(`第二次上不去：${JSON.stringify(again.up)}`);
  const M = again.moved;
  if (M.aboard || M.riding || M.holding[0] || M.holding[1] || M.carried !== 1) bad(`被搬走以後沒有放人：${JSON.stringify(M)}`);
  if (M.here != null || !near(M.y, 0, 0.05)) bad(`被搬到廣場以後腳下不對：腳下 ${M.here}、高 ${M.y}`);
  if (!(M.count === 8 && M.done)) bad(`被搬走以後亮過的不見了：${M.state}`);

  return { first, landed, walk, key: { before: keyBefore, after: keyAfter }, lap, pull, doneState, down, again };
}
