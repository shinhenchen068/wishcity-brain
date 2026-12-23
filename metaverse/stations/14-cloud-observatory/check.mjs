// 雲上觀測平台的玩法檢查：量地面、走進地上的光圈被托上甲板、走出甲板會被擋回來、甲板最遠的幾頭腳下還算這一站、
// 走進大廳前面的光圈被托上觀測圓頂、圓頂裡走不出玻璃也走不進轉盤、四圈一圈一圈站進去
// （望遠鏡轉到目鏡對著人、鏡頭換到鏡筒前面拉近、燈變暗、走出來全部還原），
// 走回圓頂的光圈回甲板、走回甲板的光圈回地面、再上去一次以後被搬走就回到地面。
// 這一站沒有轉、origin 的 x、z 是 0：建地座標的 x、z 就是模型座標的 x、z。
import { join } from 'node:path';

export async function check({ page, shots, problems, id }) {
  const view = (from, to, pitch, dist) => page.evaluate(({ id, from, to, pitch, dist }) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    const a = s.plot.localToWorld(new V(from[0], 0, from[1])), b = s.plot.localToWorld(new V(to[0], 0, to[1]));
    w.player.place({ x: a.x, z: a.z }, b);
    w.player.pitch = pitch; w.player.dist = dist; w.player.snapCamera();
    if (window.__ph) window.__ph.here = null;
  }, { id, from, to, pitch, dist });
  // 人不動，只轉鏡頭（人在平台上的時候用這個：用 place 搬人會被當成「被搬走」而回到地面）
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

  await view([3, 40], [0, 0], -0.1, 16);
  await shot('還沒上去', 900);
  await view([46, 36], [0, 0], 0.0, 34);
  await shot('還沒上去_右前方', 900);

  await page.evaluate((id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, V = w.camera.position.constructor;
    const T = window.__ph = { here: null, seen: [m.count] };
    T.watch = setInterval(() => { if (T.seen[T.seen.length - 1] !== m.count) T.seen.push(m.count); }, 20);
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    T.step = async (x, z) => {
      const p = s.plot.localToWorld(new V(x, 0, z));
      w.player.pos.set(p.x, 0, p.z);
      await frame();
    };
    T.pos = () => { const l = s.toLocal(w.player.pos); return [+l.x.toFixed(2), +l.z.toFixed(2)]; };
    T.go = async (x, z, each = 1.0) => {
      const a = T.here || [x, z], n = Math.max(1, Math.round(Math.hypot(x - a[0], z - a[1]) / each));
      for (let i = 1; i <= n; i++) { const u = i / n; await T.step(a[0] + (x - a[0]) * u, a[1] + (z - a[1]) * u); }
      T.here = [x, z];
    };
    T.wait = (ms) => new Promise((r) => setTimeout(r, ms));
    T.sync = () => { T.here = T.pos(); };
    T.landed = async () => { for (let i = 0; i < 300 && m.riding; i++) await T.wait(50); await T.wait(200); T.sync(); };
    T.y = async () => {
      let last = w.player.y;
      for (let i = 0; i < 30; i++) { await T.wait(100); const now = w.player.y; if (Math.abs(now - last) < 0.004) break; last = now; }
      return +w.player.y.toFixed(2);
    };
    // 站進望遠鏡的第 k 圈，等鏡頭換好
    T.watchScope = async (k) => {
      const sp = m.spots[k];
      await T.go(sp.at[0] * 6.3 / 4.6, sp.at[1] * 6.3 / 4.6);
      const before = { viewing: m.viewing, view: m.view, zoom: m.zoom, count: m.count };
      await T.go(sp.at[0], sp.at[1], 0.5);
      for (let i = 0; i < 400 && !(m.viewing === k && m.view >= 1); i++) await T.wait(50);
      await T.wait(1200);
      const c = w.camera, pose = m.viewPose(), f = c.getWorldDirection(new V());
      const d = [pose.aim[0] - pose.pos[0], pose.aim[1] - pose.pos[1], pose.aim[2] - pose.pos[2]], n = Math.hypot(...d);
      // 鏡筒在建地座標朝哪個方向（度，從 +x 往 +z 量）、仰角幾度
      const a = s.toLocal(new V(...pose.pos)).clone(), b = s.toLocal(new V(...pose.aim)).clone();
      return {
        before, viewing: m.viewing, view: m.view, zoom: m.zoom, lamp: m.lamp, mask: m.maskShown, count: m.count, state: m.state, beams: m.beams,
        aim: m.aimDeg, want: m.aimOf(k), box: m.scopeBox(),
        camOff: +Math.hypot(c.position.x - pose.pos[0], c.position.y - pose.pos[1], c.position.z - pose.pos[2]).toFixed(3),
        camDot: +((f.x * d[0] + f.y * d[1] + f.z * d[2]) / n).toFixed(4),
        camY: +c.position.y.toFixed(2),
        heading: +(Math.atan2(b.z - a.z, b.x - a.x) * 180 / Math.PI).toFixed(1), up: +(Math.asin(d[1] / n) * 180 / Math.PI).toFixed(1),
        y: +w.player.y.toFixed(2), level: m.level,
      };
    };
    T.leaveScope = async (k) => {
      const sp = m.spots[k];
      await T.go(sp.at[0] * 6.3 / 4.6, sp.at[1] * 6.3 / 4.6, 0.5);
      for (let i = 0; i < 100 && m.view > 0; i++) await T.wait(50);
      await T.wait(250);
      return { viewing: m.viewing, view: m.view, zoom: m.zoom, lamp: m.lamp, mask: m.maskShown, aim: m.aimDeg };
    };
  }, id);

  const full = page.viewportSize();
  const small = () => page.setViewportSize({ width: 400, height: 225 });
  await small();

  const first = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const here = () => w.stations.here?.id;
    const R = m.rides;
    const out = { total: m.total, parts: m.parts, heights: m.heights, count0: m.count, level0: m.level, rings0: m.ringsShown, lamp0: m.lamp, zoom0: m.zoom, status0: m.onInteract(), box0: m.scopeBox(), aim0: m.aimDeg };
    const air = w.stations.byId.get('13-airship-garden');
    out.airship = air ? +Math.hypot(air.center.x - s.center.x, air.center.z - s.center.z).toFixed(1) : null;   // 隔壁飛船花園的建地中心離這一站多遠
    // 光圈、落點都要對：地上的在甲板外面、甲板上的在走得到的甲板上
    out.spotsOk = {
      groundRingOff: !m.underDeck(...R.up1.ring), groundLandOff: !m.underDeck(...R.down1.land),
      into1: m.onDeck(...R.up1.into), exit1: m.onDeck(...R.down1.ring), lift: m.onDeck(...R.up2.ring), land2: m.onDeck(...R.down2.land),
    };
    // 入口、平台底下：都是地面
    await T.go(0, 31); out.entryY = await T.y(); out.entryHere = here();
    await T.go(0, 10); out.underY = await T.y(); out.underLevel = m.level; out.underDeck = m.underDeck(0, 10);
    // 甲板最遠的幾頭底下：也要算這一站的（上去以後腳下才不會被隔壁站搶走）
    await T.go(-21, 19); out.leftHere = here();
    await T.go(26, -3); out.rightHere = here();
    await T.go(8, -15); out.backHere = here();
    // 先走到「放回地面的落點」，那裡不該被托上去
    T.here = null;
    await T.go(R.down1.land[0], R.down1.land[1]); await T.wait(300); out.atLand = { riding: m.riding, level: m.level };
    // 走進地上的光圈
    await T.go(R.up1.ring[0], R.up1.ring[1], 0.5); await T.wait(150);
    out.ridingUp = m.riding;
    await T.wait(900); out.midRideY = +w.player.y.toFixed(2);
    await T.landed();
    out.afterRing = { ups: m.ups, level: m.level, pos: T.pos(), y: await T.y(), rings: m.ringsShown, here: here() };
    // 往甲板外面走：要被擋回來
    const before = m.pulled;
    await T.step(-5.5, 20.4); await T.step(-5.5, 22.4); await T.wait(200);
    const at = T.pos();
    out.edgePull = { pulled: m.pulled - before, pos: at, inside: m.onDeck(at[0], at[1]), level: m.level, y: await T.y() };
    T.sync();
    return out;
  }, id);
  await page.setViewportSize(full);
  await look([-2, 4], 0.2, 17);
  await shot('上了甲板', 900);
  await small();

  const second = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const here = () => w.stations.here?.id;
    const R = m.rides, out = {};
    // 走到甲板最右邊、最左邊：還在甲板上、腳下還算這一站
    await T.go(4, 16.5);                                    // 先往右繞開大廳前面那一圈光（直直走過去會被托上圓頂）
    await T.go(22, 0); out.right = { on: m.onDeck(22, 0), pos: T.pos(), y: await T.y(), here: here(), level: m.level };
    await T.go(-18, 7); out.left = { on: m.onDeck(-18, 7), pos: T.pos(), y: await T.y(), here: here(), level: m.level };
    // 大廳前面的光圈：托上圓頂
    await T.go(-2.5, 15.6);
    out.beforeLift = { riding: m.riding, level: m.level, ups: m.ups };
    await T.go(R.up2.ring[0], R.up2.ring[1], 0.5); await T.wait(150);
    out.ridingUp = m.riding;
    await T.wait(900); out.midRideY = +w.player.y.toFixed(2);
    await T.landed();
    out.afterLift = { ups: m.ups, level: m.level, pos: T.pos(), y: await T.y(), rings: m.ringsShown, here: here(), viewing: m.viewing, beams: m.beams };
    // 圓頂裡：走不出玻璃、走不進望遠鏡的轉盤
    const b0 = m.pulled;
    await T.step(5.6, 5.6); await T.wait(150);
    const o = T.pos();
    await T.step(4.24, 4.24); await T.step(2.6, 2.6); await T.step(1.2, 1.2); await T.wait(150);
    const i = T.pos();
    out.domePull = { pulled: m.pulled - b0, outer: +Math.hypot(...o).toFixed(2), inner: +Math.hypot(...i).toFixed(2), level: m.level, y: await T.y() };
    T.sync(); await T.go(4.24, 4.24);
    return out;
  }, id);
  await page.setViewportSize(full);
  await look([0, 0], 0.3, 8);
  await shot('上了圓頂', 900);
  await small();

  // 四圈一圈一圈看
  const views = [];
  const NAMES = ['廣場上空', '高桅杆那一側', '平台後面', '藍色大帆那一側'];
  for (const k of [3, 0, 1, 2]) {
    const v = await page.evaluate(async ({ id, k }) => window.__ph.watchScope(k), { id, k });
    if (k === 3 || k === 0) {
      await page.setViewportSize(full);
      await shot(`從鏡筒看出去_${NAMES[k]}`, 600);
      await small();
    }
    v.after = await page.evaluate(async ({ id, k }) => window.__ph.leaveScope(k), { id, k });
    v.k = k;
    views.push(v);
    if (k === 0) {
      await page.setViewportSize(full);
      await look([0, 0], 0.34, 9);
      await shot('望遠鏡轉向廣場', 600);
      await small();
    }
  }

  const fourth = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const R = m.rides, out = {};
    clearInterval(T.watch); out.seen = T.seen;
    out.done = m.done; out.count = m.count; out.state = m.state; out.status = m.onInteract(); out.beams = m.beams;
    // 走回圓頂裡的光圈：回甲板
    T.sync(); await T.go(0, 6.3); await T.go(-3.2, 5.4);
    out.beforeDown = { downs: m.downs, level: m.level };
    await T.go(R.down2.ring[0], R.down2.ring[1], 0.4); await T.wait(150);
    out.ridingDown2 = m.riding;
    await T.landed();
    out.afterDown2 = { downs: m.downs, level: m.level, pos: T.pos(), y: await T.y(), want: R.down2.land, rings: m.ringsShown };
    await T.wait(500); out.stay2 = { riding: m.riding, level: m.level };
    return out;
  }, id);
  await page.setViewportSize(full);
  await look([0, 4], 0.12, 22);
  await shot('回到甲板_往圓頂看', 900);
  await small();

  const fifth = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const R = m.rides, out = {};
    // 走回甲板邊上的光圈：回地面
    T.sync(); await T.go(-3.2, 16.6);
    await T.go(R.down1.ring[0], R.down1.ring[1], 0.4); await T.wait(150);
    out.ridingDown1 = m.riding;
    await T.landed();
    out.afterDown1 = { downs: m.downs, level: m.level, pos: T.pos(), y: await T.y(), want: R.down1.land, rings: m.ringsShown };
    await T.wait(500); out.stay1 = { riding: m.riding, level: m.level };
    return out;
  }, id);
  await page.setViewportSize(full);
  await view([10, 62], [0, 0], -0.05, 40);
  await shot('從廣場那一側看', 900);
  await view([-12, 40], [-22, 12], -0.05, 10);            // 不要退太遠：左前方 30 m 外就是飛船花園的船身，會擋住
  await shot('從左前方看_纜繩和錨座', 900);
  await view([4, 14], [4, 0], -0.2, 11);
  await shot('平台底下往上看', 900);
  await small();

  const sixth = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const R = m.rides, out = {};
    // 再上去一次，一路上到圓頂、站進一圈看望遠鏡，然後被搬走（站單、搭車）：回到地面，鏡頭、燈都要還原，看過的還在
    T.here = null;
    await T.go(R.down1.land[0], R.down1.land[1]);
    await T.go(R.up1.ring[0], R.up1.ring[1], 0.5); await T.wait(150); await T.landed();
    out.again1 = { ups: m.ups, level: m.level, y: await T.y() };
    await T.go(-2.5, 15.6); await T.go(R.up2.ring[0], R.up2.ring[1], 0.5); await T.wait(150); await T.landed();
    out.again2 = { ups: m.ups, level: m.level, y: await T.y() };
    const v = await T.watchScope(3);
    out.viewAgain = { view: v.view, zoom: v.zoom, lamp: v.lamp, count: v.count };
    const p = s.plot.localToWorld(new (w.camera.position.constructor)(0, 0, 36));
    w.player.place({ x: p.x, z: p.z }, s.center);
    await T.wait(600);
    out.moved = { level: m.level, riding: m.riding, y: await T.y(), count: m.count, done: m.done, view: m.view, zoom: m.zoom, lamp: m.lamp, mask: m.maskShown, viewing: m.viewing };
    return out;
  }, id);
  await page.setViewportSize(full);

  const r = { ...first, second, views, fourth, fifth, sixth };
  const P = (ok, msg) => { if (!ok) problems.push(`[雲上觀測平台] ${msg}`); };
  const near = (a, b, tol) => Math.abs(a - b) <= tol;
  const DECK = 17.77, DOME = 28.37;
  const angNear = (a, b, tol) => { const d = ((a - b) % 360 + 540) % 360 - 180; return Math.abs(d) <= tol; };

  P(r.total === 4, `望遠鏡的光圈不是 4 圈（${r.total}）`);
  P(r.parts.deckTris >= 50 && r.parts.deckCells > 3000, `沒有量到甲板：${JSON.stringify(r.parts)}`);
  P(r.parts.lamps === 4 && r.parts.scope && r.parts.deckMat, `零件沒找齊：${JSON.stringify(r.parts)}`);
  P(near(r.heights[1], DECK, 0.01) && near(r.heights[2], DOME, 0.01), `甲板、圓頂的高度不對：${JSON.stringify(r.heights)}`);
  P(r.count0 === 0 && r.level0 === 0 && r.lamp0 === 1 && r.zoom0 === 1 && r.aim0 === 0, `一開始的狀態不對（看過 ${r.count0}、層 ${r.level0}、燈 ${r.lamp0}、倍率 ${r.zoom0}、轉盤 ${r.aim0}）`);
  P(JSON.stringify(r.rings0) === '[true,false,false,false,0]', `一開始應該只有地上的光圈：${JSON.stringify(r.rings0)}`);
  P(Object.values(r.spotsOk).every(Boolean), `光圈或落點的位置不對：${JSON.stringify(r.spotsOk)}`);
  P(r.airship === null || r.airship > 60, `離飛船花園太近（${r.airship} m）`);
  P(near(r.entryY, 0, 0.03) && r.entryHere === id, `入口不是地面或不算這一站（${r.entryY}、${r.entryHere}）`);
  P(near(r.underY, 0, 0.03) && r.underLevel === 0 && r.underDeck === true, `走到平台底下不該上去（高度 ${r.underY}、層 ${r.underLevel}）`);
  P(r.leftHere === id && r.rightHere === id && r.backHere === id, `甲板幾頭底下不算這一站（${r.leftHere}、${r.rightHere}、${r.backHere}）`);
  P(r.atLand.riding === false && r.atLand.level === 0, '站在「放回地面的落點」就被托上去了');
  P(r.ridingUp === true, '走進地上的光圈沒有開始往上飄');
  P(r.midRideY > 0.2 && r.midRideY < DECK + 1.4, `往上飄到一半的高度不對（${r.midRideY}）`);
  P(r.afterRing.level === 1 && r.afterRing.ups === 1, `飄完沒有算上甲板：${JSON.stringify(r.afterRing)}`);
  P(near(r.afterRing.pos[0], -5.5, 0.05) && near(r.afterRing.pos[1], 16.6, 0.05) && near(r.afterRing.y, DECK, 0.05), `飄完沒有落在甲板的落點：${JSON.stringify(r.afterRing)}`);
  P(JSON.stringify(r.afterRing.rings) === '[false,true,true,false,0]', `上甲板以後應該是甲板上的兩圈：${JSON.stringify(r.afterRing.rings)}`);
  P(r.afterRing.here === id, `在甲板上腳下不算這一站（${r.afterRing.here}）`);
  P(r.edgePull.pulled >= 1 && r.edgePull.inside && r.edgePull.level === 1 && near(r.edgePull.y, DECK, 0.05), `走出甲板沒有被擋回來：${JSON.stringify(r.edgePull)}`);

  for (const [k, v] of [['最右邊', second.right], ['最左邊', second.left]]) P(v.on && v.here === id && v.level === 1 && near(v.y, DECK, 0.05), `甲板${k}不對：${JSON.stringify(v)}`);
  P(near(second.right.pos[0], 22, 0.05) && near(second.left.pos[0], -18, 0.05), `走不到甲板的兩頭：${JSON.stringify([second.right.pos, second.left.pos])}`);
  P(second.beforeLift.riding === false && second.beforeLift.level === 1 && second.beforeLift.ups === 1, `還沒走進大廳前面的光圈就動了：${JSON.stringify(second.beforeLift)}`);
  P(second.ridingUp === true && second.midRideY > DECK + 0.2 && second.midRideY < DOME + 1.4, `往圓頂飄的時候不對（${second.ridingUp}、${second.midRideY}）`);
  P(second.afterLift.level === 2 && second.afterLift.ups === 2 && near(second.afterLift.y, DOME, 0.05), `飄完沒有算上圓頂：${JSON.stringify(second.afterLift)}`);
  P(near(second.afterLift.pos[0], 4.24, 0.05) && near(second.afterLift.pos[1], 4.24, 0.05) && second.afterLift.here === id, `沒有落在圓頂的落點：${JSON.stringify(second.afterLift)}`);
  P(JSON.stringify(second.afterLift.rings) === '[false,false,false,true,4]' && second.afterLift.beams === 4 && second.afterLift.viewing === -1, `上圓頂以後的光圈不對：${JSON.stringify(second.afterLift)}`);
  P(second.domePull.pulled >= 2 && second.domePull.outer <= 6.9 && second.domePull.inner >= 3.1 && second.domePull.level === 2 && near(second.domePull.y, DOME, 0.05), `圓頂裡沒有被擋住：${JSON.stringify(second.domePull)}`);

  const HEAD = { 0: 90, 1: 0, 2: -90, 3: 180 };          // 站在第 k 圈，鏡筒大致朝哪裡（建地座標，從 +x 往 +z 量）
  views.forEach((v, n) => {
    const tag = `第 ${v.k + 1} 圈（${NAMES[v.k]}）`;
    P(v.before.viewing === -1 && v.before.view === 0 && v.before.zoom === 1 && v.before.count === n, `${tag}：還沒站進去就動了：${JSON.stringify(v.before)}`);
    P(v.viewing === v.k && v.view === 1 && near(v.zoom, 2.4, 0.01) && v.mask === true, `${tag}：鏡頭沒有換好：${JSON.stringify({ viewing: v.viewing, view: v.view, zoom: v.zoom, mask: v.mask })}`);
    P(near(v.lamp, 0.12, 0.011), `${tag}：燈沒有暗下來（${v.lamp}）`);
    P(angNear(v.aim, v.want, 0.2), `${tag}：望遠鏡沒有轉到位（${v.aim}，要 ${v.want}）`);
    P(v.camOff < 0.05 && v.camDot > 0.9995, `${tag}：鏡頭不在鏡筒前面（差 ${v.camOff} m、方向 ${v.camDot}）`);
    P(angNear(v.heading, HEAD[v.k], 14) && near(v.up, 33.5, 2), `${tag}：鏡筒的方向不對（朝 ${v.heading}°、仰角 ${v.up}°）`);
    P(v.camY > DOME + 5 && v.camY < DOME + 9, `${tag}：鏡頭的高度不對（${v.camY}）`);
    P(Math.hypot(v.box.center[0], v.box.center[2]) < 0.15 && near(v.box.center[1], 14.23, 0.05), `${tag}：望遠鏡沒有繞著圓頂中心轉（外框中心 ${v.box.center}）`);
    P(v.count === n + 1 && v.beams === 3 - n && v.level === 2 && near(v.y, DOME, 0.05), `${tag}：看完的數目不對：${JSON.stringify({ count: v.count, beams: v.beams, level: v.level, y: v.y })}`);
    P(v.after.viewing === -1 && v.after.view === 0 && v.after.zoom === 1 && v.after.lamp === 1 && v.after.mask === false, `${tag}：走出光圈沒有還原：${JSON.stringify(v.after)}`);
    P(angNear(v.after.aim, v.want, 0.2), `${tag}：走出光圈以後望遠鏡自己動了（${v.after.aim}）`);
  });
  // 轉了 90° 的那兩圈，望遠鏡的外框應該從「x 方向長」變成「z 方向長」
  const sideways = views.filter((v) => v.k === 0 || v.k === 2);
  P(sideways.every((v) => v.box.size[2] > v.box.size[0] + 0.5), `望遠鏡轉 90° 以後外框沒有跟著轉：${JSON.stringify(sideways.map((v) => v.box.size))}`);
  P(near(r.box0.size[0], 7.4, 0.05) && near(r.box0.size[1], 7.21, 0.05) && near(r.box0.size[2], 5.6, 0.05) && near(r.box0.center[1], 14.23, 0.05), `望遠鏡一開始的外框跟原檔不一樣：${JSON.stringify(r.box0)}`);

  P(fourth.done === true && fourth.count === 4 && fourth.state === '1111' && fourth.beams === 0, `四圈看完以後不對：${JSON.stringify({ done: fourth.done, count: fourth.count, state: fourth.state, beams: fourth.beams })}`);
  P(JSON.stringify(fourth.seen) === '[0,1,2,3,4]', `看過的數目有跳號：${JSON.stringify(fourth.seen)}`);
  P(fourth.beforeDown.level === 2 && fourth.beforeDown.downs === 0, '還沒走進圓頂的光圈就下去了');
  P(fourth.ridingDown2 === true, '走進圓頂的光圈沒有開始往下飄');
  P(fourth.afterDown2.level === 1 && fourth.afterDown2.downs === 1 && near(fourth.afterDown2.y, DECK, 0.05), `沒有回到甲板：${JSON.stringify(fourth.afterDown2)}`);
  P(near(fourth.afterDown2.pos[0], fourth.afterDown2.want[0], 0.05) && near(fourth.afterDown2.pos[1], fourth.afterDown2.want[1], 0.05), `沒有落在甲板的落點：${JSON.stringify(fourth.afterDown2)}`);
  P(fourth.stay2.riding === false && fourth.stay2.level === 1, '回到甲板以後又被托上去了');
  P(fifth.ridingDown1 === true, '走進甲板邊上的光圈沒有開始往下飄');
  P(fifth.afterDown1.level === 0 && fifth.afterDown1.downs === 2 && near(fifth.afterDown1.y, 0, 0.03), `沒有回到地面：${JSON.stringify(fifth.afterDown1)}`);
  P(near(fifth.afterDown1.pos[0], fifth.afterDown1.want[0], 0.05) && near(fifth.afterDown1.pos[1], fifth.afterDown1.want[1], 0.05), `沒有落在地面的落點：${JSON.stringify(fifth.afterDown1)}`);
  P(JSON.stringify(fifth.afterDown1.rings) === '[true,false,false,false,0]' && fifth.stay1.riding === false && fifth.stay1.level === 0, `回到地面以後不對：${JSON.stringify([fifth.afterDown1.rings, fifth.stay1])}`);
  P(sixth.again1.level === 1 && sixth.again1.ups === 3 && near(sixth.again1.y, DECK, 0.05) && sixth.again2.level === 2 && sixth.again2.ups === 4 && near(sixth.again2.y, DOME, 0.05), `再上去一次不對：${JSON.stringify([sixth.again1, sixth.again2])}`);
  P(sixth.viewAgain.view === 1 && near(sixth.viewAgain.zoom, 2.4, 0.01) && sixth.viewAgain.count === 4, `看過的圈再看一次不對：${JSON.stringify(sixth.viewAgain)}`);
  P(sixth.moved.level === 0 && sixth.moved.riding === false && near(sixth.moved.y, 0, 0.03), `在圓頂裡被搬走以後還在上面：${JSON.stringify(sixth.moved)}`);
  P(sixth.moved.view === 0 && sixth.moved.zoom === 1 && sixth.moved.lamp === 1 && sixth.moved.mask === false && sixth.moved.viewing === -1, `被搬走以後鏡頭或燈沒有還原：${JSON.stringify(sixth.moved)}`);
  P(sixth.moved.count === 4 && sixth.moved.done === true, `被搬走以後看過的不見了：${JSON.stringify(sixth.moved)}`);
  return r;
}
