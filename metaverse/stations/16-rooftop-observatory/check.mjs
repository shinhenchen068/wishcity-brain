// 綠屋頂天文台的玩法檢查：量露台和地台的高度、一開始滑門關著燈暗著、沿著進門的路走不會碰亮串燈、
// 走進門口的光圈被帶進圓頂室（燈亮、鏡頭拉近、圓頂被切開）、圓頂室裡走不出牆也走不進墩柱、
// 站在光柱那一圈滑門滑開（走開就停、站回去再動）、站另一圈會關回去、走回門口的光圈回露台、
// 走到串燈旁邊串燈亮、三件都做了物鏡亮；再進去一次以後被搬走就回到地面。
// 這裡的座標都用模型座標（跟 station.js 一樣）；L() 換成建地座標：建地 = 模型 − ORIGIN。
import { join } from 'node:path';

const ORIGIN = { x: -1, z: -6.25 };
const L = (m) => [m[0] - ORIGIN.x, m[1] - ORIGIN.z];

export async function check({ page, shots, problems, id }) {
  const view = (from, to, pitch, dist) => page.evaluate(({ id, from, to, pitch, dist }) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    const a = s.plot.localToWorld(new V(from[0], 0, from[1])), b = s.plot.localToWorld(new V(to[0], 0, to[1]));
    w.player.place({ x: a.x, z: a.z }, b);
    w.player.pitch = pitch; w.player.dist = dist; w.player.snapCamera();
    if (window.__ph) window.__ph.here = null;
  }, { id, from: L(from), to: L(to), pitch, dist });
  // 人不動，只轉鏡頭（人在圓頂室裡的時候用這個：用 place 搬人會被當成「被搬走」）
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
  // 自由鏡頭（只在人站在露台上或地上的時候用）：pos、target 是模型座標 [x, 離露台地面多高, z]
  const free = async (name, pos, target, wait = 900) => {
    await page.evaluate(({ id, pos, target }) => {
      const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor, h = s.module.heights.terrace;
      const a = s.plot.localToWorld(new V(pos[0], 0, pos[2])), b = s.plot.localToWorld(new V(target[0], 0, target[2]));
      w.player.locked = true;
      window.__free = () => { w.camera.position.set(a.x, h + pos[1], a.z); w.camera.lookAt(b.x, h + target[1], b.z); };
      window.__free();
    }, { id, pos: [L([pos[0], pos[2]])[0], pos[1], L([pos[0], pos[2]])[1]], target: [L([target[0], target[2]])[0], target[1], L([target[0], target[2]])[1]] });
    await page.waitForTimeout(wait);
    await page.evaluate(() => window.__free());
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(shots, `${id}_玩法_${name}.jpg`), type: 'jpeg', quality: 80 });
    await page.evaluate(() => { const w = window.__world; w.player.locked = false; w.player.snapCamera(); });
  };

  await view([-0.5, 9.5], [-1.2, -6], 0.16, 11);
  await shot('還沒開_正面', 900);
  await view([-7.5, 0.5], [-1.2, -6], 0.1, 5);          // 人站到左前角，不擋鏡頭
  await free('還沒開_滑門關著_從露台右前方看', [4.2, 2.3, -2.2], [-1.2, 3.1, -9.6]);

  await page.evaluate(({ id, O }) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, V = w.camera.position.constructor;
    const T = window.__ph = { here: null, seen: [m.state] };
    T.watch = setInterval(() => { if (T.seen[T.seen.length - 1] !== m.state) T.seen.push(m.state); }, 20);
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    // 這裡的 x、z 都是模型座標
    T.step = async (x, z) => {
      const p = s.plot.localToWorld(new V(x - O.x, 0, z - O.z));
      w.player.pos.set(p.x, 0, p.z);
      await frame();
    };
    T.pos = () => { const l = s.toLocal(w.player.pos); return [+(l.x + O.x).toFixed(2), +(l.z + O.z).toFixed(2)]; };
    T.go = async (x, z, each = 0.6) => {
      const a = T.here || [x, z], n = Math.max(1, Math.round(Math.hypot(x - a[0], z - a[1]) / each));
      for (let i = 1; i <= n; i++) { const u = i / n; await T.step(a[0] + (x - a[0]) * u, a[1] + (z - a[1]) * u); if (m.riding) break; }
      T.here = T.pos();
    };
    // 圓頂室裡腳步是放慢的：一直朝同一點踩，踩到（或踩不動）為止
    T.goIn = async (x, z) => {
      let prev = T.pos();
      for (let i = 0; i < 60; i++) {
        await T.step(x, z);
        const now = T.pos();
        if (m.riding || Math.hypot(now[0] - x, now[1] - z) < 0.04 || Math.hypot(now[0] - prev[0], now[1] - prev[1]) < 0.004) break;
        prev = now;
      }
      T.here = T.pos();
    };
    // 朝一點踩，條件成立就馬上停（站進光圈、走出光圈用：多踩幾步門就多滑一段）
    T.stepUntil = async (x, z, cond) => { for (let i = 0; i < 60 && !cond(); i++) await T.step(x, z); T.here = T.pos(); };
    T.wait = (ms) => new Promise((r) => setTimeout(r, ms));
    T.landed = async () => { for (let i = 0; i < 300 && m.riding; i++) await T.wait(50); await T.wait(250); T.here = T.pos(); };
    T.y = async () => {
      let last = w.player.y;
      for (let i = 0; i < 30; i++) { await T.wait(100); const now = w.player.y; if (Math.abs(now - last) < 0.004) break; last = now; }
      return +w.player.y.toFixed(2);
    };
    T.hereId = () => w.stations.here?.id || null;
    T.rAxis = () => { const p = T.pos(); return +Math.hypot(p[0] - m.axis[0], p[1] - m.axis[1]).toFixed(2); };
    T.snap = () => ({ pos: T.pos(), inside: m.inside, riding: m.riding, state: m.state, count: m.count, open: m.open, slide: m.slideDeg, ins: m.ins, outs: m.outs, carried: m.carried, rings: m.ringsShown, clear: m.clear, dist: +w.player.dist.toFixed(2), pitch: +w.player.pitch.toFixed(2), here: T.hereId() });
  }, { id, O: ORIGIN });

  const full = page.viewportSize();
  const small = () => page.setViewportSize({ width: 400, height: 225 });
  await small();

  // ── 一：地面、露台、一開始的樣子、沿著進門的路走 ──
  const first = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = { total: m.total, parts: m.parts, heights: m.heights, state0: m.state, open0: m.open, slide0: m.slideDeg, door0: m.doorAz(), lamps0: m.lampLevels, rings0: m.ringsShown, dist0: +w.player.dist.toFixed(2), pitch0: +w.player.pitch.toFixed(2) };
    r.spots = {
      enterRing: m.inTerrace(...m.enter.ring), land: m.inTerrace(...m.leave.land),
      into: +Math.hypot(m.enter.into[0] - m.axis[0], m.enter.into[1] - m.axis[1]).toFixed(2),
      leaveRing: +Math.hypot(m.leave.ring[0] - m.axis[0], m.leave.ring[1] - m.axis[1]).toFixed(2),
      intoToLeave: +Math.hypot(m.enter.into[0] - m.leave.ring[0], m.enter.into[1] - m.leave.ring[1]).toFixed(2),
      landToEnter: +Math.hypot(m.leave.land[0] - m.enter.ring[0], m.leave.land[1] - m.enter.ring[1]).toFixed(2),
      openToPier: +Math.hypot(m.spots.open.at[0] - m.room.pier[0], m.spots.open.at[1] - m.room.pier[1]).toFixed(2),
      closeToLeave: +Math.hypot(m.spots.close.at[0] - m.leave.ring[0], m.spots.close.at[1] - m.leave.ring[1]).toFixed(2),
    };
    // 入口光圈（建地前緣）在地台外面一點：地面
    const hs = s.toLocal(s.hotspot); await T.step(hs.x - 1, hs.z - 6.25); T.here = T.pos();
    r.entryY = await T.y(); r.entryHere = T.hereId(); r.entryPos = T.pos();
    // 走上露台前緣
    await T.go(-4.3, 1.0); r.frontY = await T.y(); r.frontHere = T.hereId();
    // 露台最遠的兩個角
    await T.go(-8.5, 1.5); r.cornerA = { y: await T.y(), here: T.hereId() };
    await T.go(-8.5, -14.0, 1.0); r.cornerB = { y: await T.y(), here: T.hereId() };
    // 鼓座裡面、但人沒有被帶進去：算露台地面（牆沒有碰撞，可以穿過去）
    await T.go(-1.61, -10.5, 1.0); r.underRoom = { y: await T.y(), inside: m.inside };
    await T.go(-6.5, -10.5, 1.0);
    // 沿著「從前緣走到門口」的路走：不該碰亮串燈
    await T.go(-4.3, 1.0, 1.0); await T.go(-4.3, -6.5);
    r.pathState = m.state;
    // 站在「出來的落點」不該被帶進去
    await T.go(...m.leave.land); await T.wait(400);
    r.atLand = { riding: m.riding, inside: m.inside, pos: T.pos() };
    return r;
  }, id);

  // ── 二：進圓頂室 ──
  const second = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = {};
    await T.go(...m.enter.ring, 0.4);
    r.ridingUp = m.riding;
    await T.wait(700); r.midRide = { y: +w.player.y.toFixed(2), riding: m.riding, dist: +w.player.dist.toFixed(2) };
    await T.landed();
    r.after = { ...T.snap(), y: await T.y() };
    await T.wait(1200);
    r.lamps = m.lampLevels; r.cam = m.camInfo(); r.clear = m.clear; r.door = m.doorAz();
    return r;
  }, id);
  await page.setViewportSize(full);
  await shot('進了圓頂室_燈亮了_滑門還關著', 700);
  await small();

  // ── 三：圓頂室裡走不出牆、走不進墩柱；滑門 ──
  const third = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = {};
    const P = (deg, rr) => [m.axis[0] + Math.sin(deg * Math.PI / 180) * rr, m.axis[1] + Math.cos(deg * Math.PI / 180) * rr];
    // 腳步放慢：朝 1 m 外踩一步，實際只走了多少
    const a = T.pos(); await T.step(a[0], a[1] - 1.0); const b = T.pos();
    r.slowStep = +Math.hypot(b[0] - a[0], b[1] - a[1]).toFixed(2);
    // 往後牆外面走（方位 180°，牆在半徑 2.3）
    const pulled0 = m.pulled;
    await T.goIn(...P(180, 3.2)); r.wall = { r: T.rAxis(), y: await T.y(), inside: m.inside, pulled: m.pulled - pulled0, here: T.hereId() };
    // 往墩柱裡走
    await T.goIn(...P(120, 1.2));
    await T.goIn(...m.room.pier);
    { const p = T.pos(); r.pier = { d: +Math.hypot(p[0] - m.room.pier[0], p[1] - m.room.pier[1]).toFixed(2), inside: m.inside }; }
    // 先站「關」那一圈：門本來就關著，不該動
    await T.goIn(...P(150, 1.3)); await T.goIn(...P(180, 0.5)); await T.goIn(...P(0, 0.7));      // 從房間中間過去，不擦到門口那一圈
    await T.stepUntil(...m.spots.close.at, () => m.standing === 'close'); await T.wait(900);
    r.closeFirst = { standing: m.standing, open: m.open, slide: m.slideDeg, state: m.state };
    // 站「開」那一圈：門一開始動就走開，門要停在半路
    await T.goIn(...P(20, 1.3)); await T.stepUntil(...m.spots.open.at, () => m.standing === 'open');
    r.onOpen = { standing: m.standing, pos: T.pos(), open: m.open };
    for (let i = 0; i < 300 && m.open < 0.35; i++) await T.wait(20);       // 等門滑開三分之一左右再走開（太早走開，門只動了不到 1°，看不出停在半路）
    await T.stepUntil(...m.axis, () => m.standing === ''); await T.wait(150);      // 往房間中間退：第一步就出圈（腳步是放慢的，目標太近會踩很多步）
    const stop0 = m.open; await T.wait(800);
    r.stopped = { standing: m.standing, before: stop0, after: m.open };
    r.half = { open: m.open, slide: m.slideDeg, door: m.doorAz(), state: m.state };
    // 站回去：開到底
    await T.goIn(...m.spots.open.at);
    for (let i = 0; i < 160 && m.open < 1; i++) await T.wait(50);
    await T.wait(300);
    r.opened = { open: m.open, slide: m.slideDeg, door: m.doorAz(), state: m.state, rings: m.ringsShown, lamps: m.lampLevels };
    return r;
  }, id);
  await page.setViewportSize(full);
  await shot('滑門推開了_圓頂室裡', 700);
  await look([0.9, -5.6], 0.34, 5.2);                    // 鏡頭轉到人的後面、矮一點，隔著人從開口看出去
  await shot('滑門推開了_從圓頂室往外看', 700);
  await small();

  // ── 四：關回去一點、再推開；走回門口的光圈回露台 ──
  const fourth = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = {};
    const P = (deg, rr) => [m.axis[0] + Math.sin(deg * Math.PI / 180) * rr, m.axis[1] + Math.cos(deg * Math.PI / 180) * rr];
    await T.goIn(...P(20, 1.3)); await T.stepUntil(...m.spots.close.at, () => m.standing === 'close');
    for (let i = 0; i < 300 && m.open > 0.9; i++) await T.wait(20);
    r.closing = { standing: m.standing, open: m.open, state: m.state, beam: m.ringsShown[4] };
    await T.stepUntil(...m.axis, () => m.standing === ''); await T.wait(150);      // 往房間中間退：第一步就出圈（腳步是放慢的，目標太近會踩很多步）
    { const o = m.open; await T.wait(500); r.closeStop = { before: o, after: m.open }; }
    await T.goIn(...m.spots.open.at);
    for (let i = 0; i < 160 && m.open < 1; i++) await T.wait(50);
    r.reopened = { open: m.open, state: m.state };
    // 走回門口：從房間中間繞過去，不踩「關」那一圈
    await T.goIn(...P(10, 0.6)); await T.goIn(...P(-60, 0.8));
    r.beforeLeave = T.snap();
    await T.goIn(...m.leave.ring);
    r.ridingDown = m.riding;
    await T.landed();
    r.out = { ...T.snap(), y: await T.y(), want: m.leave.land };
    await T.wait(600);
    r.stay = { riding: m.riding, inside: m.inside, open: m.open };
    return r;
  }, id);
  await page.setViewportSize(full);
  await view([-7.5, 0.5], [-1.2, -6], 0.1, 5);
  await free('滑門推開了_從露台右前方看', [4.2, 2.3, -2.2], [-1.2, 3.1, -9.6]);
  await small();

  // ── 五：串燈 ──
  const fifth = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = {};
    await T.go(-4.3, -2.6); r.before = { state: m.state, lamps: m.lampLevels };
    await T.go(-3.0, -2.6); r.near = m.state;            // 離串燈最左邊那一顆 1.8 m：還不該亮
    await T.go(-1.0, -3.4);
    r.lit = { state: m.state, done: m.done, count: m.count };
    await T.wait(1600);
    r.lamps = m.lampLevels; r.seen = T.seen.slice(); r.y = await T.y();
    return r;
  }, id);
  await page.setViewportSize(full);
  await view([-0.5, 9.5], [-1.2, -6], 0.16, 11);
  await shot('都亮了_正面', 900);
  await view([-7.5, 0.5], [-1.2, -6], 0.1, 5);
  await free('都亮了_參考圖那個鏡位', [0.35, 1.18, 0.4], [-1.3, 2.0, -9.5]);
  await free('都亮了_從左後方高處看', [-9.5, 7.5, -17.5], [-0.8, 1.2, -6.5]);
  await small();

  // ── 六：再進去一次，在圓頂室裡被搬走 ──
  const sixth = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = {};
    await T.go(-5.6, -6.9); await T.go(...m.enter.ring, 0.4);
    await T.landed();
    r.again = { ...T.snap(), y: await T.y() };
    w.player.place({ x: 0, z: 26 }, { x: 0, z: 0 });
    await T.wait(700);
    r.moved = { ...T.snap(), y: await T.y(), done: m.done, lamps: m.lampLevels };
    clearInterval(T.watch);
    return r;
  }, id);
  await page.setViewportSize(full);

  const r = { first, second, third, fourth, fifth, sixth };
  const P = (ok, msg) => { if (!ok) problems.push(`[${id}] ${msg}`); };
  const near = (a, b, tol) => Math.abs(a - b) <= tol;
  const TERR = 0.59, ROOM = 2.09, SL = 28.4;

  P(first.total === 3, `不是三件事（${first.total}）`);
  P(first.parts.door && first.parts.ribs >= 1 && first.parts.movedParts >= 2 && first.parts.lamps === 4 && first.parts.warm === 2 && first.parts.toned === 4 && first.parts.cut >= 8, `零件沒找齊：${JSON.stringify(first.parts)}`);
  P(near(first.heights.terrace, TERR, 0.01) && near(first.heights.room, ROOM, 0.01), `露台、圓頂室的高度不對：${JSON.stringify(first.heights)}`);
  P(first.state0 === '000' && first.open0 === 0 && near(first.slide0, -SL, 0.05), `一開始的狀態不對（${first.state0}、開 ${first.open0}、轉 ${first.slide0}）`);
  P(first.door0 && near(first.door0[0], 4.8, 0.6) && near(first.door0[1], 33.4, 0.6), `一開始滑門沒有蓋住開口（開口 5.3°–32.8°，門在 ${JSON.stringify(first.door0)}）`);
  P(Object.entries(first.lamps0).every(([k, v]) => (k === 'warm' ? v === 0 : near(v, 0.05, 0.011))), `一開始燈沒有暗著：${JSON.stringify(first.lamps0)}`);
  P(JSON.stringify(first.rings0.slice(0, 4)) === '[true,false,false,false]', `一開始應該只有露台上的光圈：${JSON.stringify(first.rings0)}`);
  P(first.spots.enterRing && first.spots.land && first.spots.into < 1.85 && first.spots.leaveRing < 1.85 && first.spots.intoToLeave > 0.9 && first.spots.landToEnter > 1.1 && first.spots.openToPier > 0.6 && first.spots.closeToLeave > 1.0, `光圈或落點的位置不對：${JSON.stringify(first.spots)}`);
  P(near(first.entryY, 0, 0.03) && first.entryHere === id, `入口不是地面或不算這一站（${first.entryY}、${first.entryHere}）`);
  P(near(first.frontY, TERR, 0.03) && first.frontHere === id, `露台前緣的高度不對（${first.frontY}、${first.frontHere}）`);
  P(near(first.cornerA.y, TERR, 0.03) && first.cornerA.here === id && near(first.cornerB.y, TERR, 0.03) && first.cornerB.here === id, `露台的角落不對：${JSON.stringify([first.cornerA, first.cornerB])}`);
  P(near(first.underRoom.y, TERR, 0.03) && first.underRoom.inside === false, `沒被帶進去卻上了圓頂室：${JSON.stringify(first.underRoom)}`);
  P(first.pathState === '000', `沿著進門的路走就碰亮了東西（${first.pathState}）`);
  P(first.atLand.riding === false && first.atLand.inside === false, '站在「出來的落點」就被帶進去了');

  P(second.ridingUp === true, '走進門口的光圈沒有開始動');
  P(second.midRide.riding === true && second.midRide.y >= TERR - 0.05 && second.midRide.y <= ROOM + 0.05 && near(second.midRide.dist, 5.2, 0.01), `進門到一半不對：${JSON.stringify(second.midRide)}`);
  P(second.after.inside && second.after.ins === 1 && near(second.after.y, ROOM, 0.05) && second.after.here === id, `沒有進到圓頂室：${JSON.stringify(second.after)}`);
  P(near(second.after.pos[0], -2.55, 0.06) && near(second.after.pos[1], -10.84, 0.06), `沒有落在圓頂室的落點：${JSON.stringify(second.after.pos)}`);
  P(second.after.state === '100' && JSON.stringify(second.after.rings) === '[false,true,true,true,true]', `進去以後的狀態不對：${JSON.stringify(second.after)}`);
  P(near(second.after.dist, 5.2, 0.01) && near(second.after.pitch, 0.62, 0.01), `進去以後鏡頭沒有拉近（${second.after.dist}、${second.after.pitch}）`);
  P(second.lamps.wall === 1 && second.lamps.windows === 1 && near(second.lamps.warm, 0.34, 0.01) && near(second.lamps.string, 0.05, 0.011) && near(second.lamps.lens, 0.05, 0.011), `進去以後燈不對：${JSON.stringify(second.lamps)}`);
  P(second.clear > 2.5 && near(second.clear, second.cam.toOrb - 0.9, 0.3), `圓頂沒有切開（${second.clear}，鏡頭離人 ${second.cam.toOrb}）`);
  P(second.door && near(second.door[0], 4.8, 0.6), `還沒推門，門就動了：${JSON.stringify(second.door)}`);

  P(third.slowStep > 0.25 && third.slowStep < 0.45, `圓頂室裡腳步沒有放慢（踩 1 m 走了 ${third.slowStep} m）`);
  P(third.wall.r <= 1.86 && third.wall.r > 1.6 && third.wall.pulled >= 1 && third.wall.inside && near(third.wall.y, ROOM, 0.05) && third.wall.here === id, `走得出圓頂室的牆：${JSON.stringify(third.wall)}`);
  P(third.pier.d >= 0.54 && third.pier.inside, `走得進墩柱：${JSON.stringify(third.pier)}`);
  P(third.closeFirst.standing === 'close' && third.closeFirst.open === 0 && third.closeFirst.state === '100', `門關著的時候站「關」那一圈不該有事：${JSON.stringify(third.closeFirst)}`);
  P(third.onOpen.standing === 'open' && third.onOpen.open < 0.5, `沒有站上「開」那一圈，或一站上去門就開了大半：${JSON.stringify(third.onOpen)}`);
  P(third.half.open > 0.1 && third.half.open < 0.98 && third.half.state === '100' && third.half.door[0] > 6 && third.half.door[0] < 32.8, `門沒有停在半路：${JSON.stringify(third.half)}`);
  P(third.stopped.standing === '' && near(third.stopped.before, third.stopped.after, 0.001) && third.stopped.after < 1, `走開以後門沒有停：${JSON.stringify(third.stopped)}`);
  P(third.opened.open === 1 && near(third.opened.slide, 0, 0.05) && third.opened.state === '110', `門沒有開到底：${JSON.stringify(third.opened)}`);
  P(third.opened.door && near(third.opened.door[0], 33.2, 0.6) && near(third.opened.door[1], 61.8, 0.6), `門開到底的位置跟原檔不一樣（原檔 33.2°–61.8°）：${JSON.stringify(third.opened.door)}`);
  P(third.opened.rings[4] === false, '門開到底了，光柱還在');

  P(fourth.closing.standing === 'close' && fourth.closing.open < 0.95 && fourth.closing.open > 0.05 && fourth.closing.state === '110' && fourth.closing.beam === true, `站「關」那一圈門沒有往回關：${JSON.stringify(fourth.closing)}`);
  P(near(fourth.closeStop.before, fourth.closeStop.after, 0.001) && fourth.closeStop.after > 0.02 && fourth.closeStop.after < 0.95, `離開「關」那一圈門沒有停在半路：${JSON.stringify(fourth.closeStop)}`);
  P(fourth.reopened.open === 1 && fourth.reopened.state === '110', `再推開不對：${JSON.stringify(fourth.reopened)}`);
  P(fourth.beforeLeave.inside && fourth.beforeLeave.outs === 0 && fourth.beforeLeave.open === 1, `還沒走進門口的光圈就出去了，或門被碰到：${JSON.stringify(fourth.beforeLeave)}`);
  P(fourth.ridingDown === true, '走進圓頂室門口的光圈沒有開始動');
  P(fourth.out.inside === false && fourth.out.outs === 1 && near(fourth.out.y, TERR, 0.05) && fourth.out.here === id, `沒有回到露台：${JSON.stringify(fourth.out)}`);
  P(near(fourth.out.pos[0], fourth.out.want[0], 0.06) && near(fourth.out.pos[1], fourth.out.want[1], 0.06), `沒有落在露台的落點：${JSON.stringify(fourth.out)}`);
  P(near(fourth.out.dist, first.dist0, 0.01) && near(fourth.out.pitch, first.pitch0, 0.01) && fourth.out.clear === 0, `出來以後鏡頭沒有還原（${fourth.out.dist}／${first.dist0}、${fourth.out.pitch}／${first.pitch0}、切開 ${fourth.out.clear}）`);
  P(JSON.stringify(fourth.out.rings.slice(0, 4)) === '[true,false,false,false]' && fourth.stay.riding === false && fourth.stay.inside === false && fourth.stay.open === 1, `回到露台以後不對：${JSON.stringify([fourth.out.rings, fourth.stay])}`);

  P(fifth.before.state === '110' && near(fifth.before.lamps.string, 0.05, 0.011), `還沒走到串燈就亮了：${JSON.stringify(fifth.before)}`);
  P(fifth.near === '110', `離串燈還有 1.8 m 就亮了（${fifth.near}）`);
  P(fifth.lit.state === '111' && fifth.lit.done === true && fifth.lit.count === 3, `走到串燈旁邊沒有亮：${JSON.stringify(fifth.lit)}`);
  P(fifth.lamps.string === 1 && fifth.lamps.lens === 1 && fifth.lamps.wall === 1, `都做完以後燈不對：${JSON.stringify(fifth.lamps)}`);
  P(JSON.stringify(fifth.seen) === '["000","100","110","111"]', `三件事的順序有跳：${JSON.stringify(fifth.seen)}`);

  P(sixth.again.inside && sixth.again.ins === 2 && near(sixth.again.y, ROOM, 0.05) && sixth.again.state === '111', `再進去一次不對：${JSON.stringify(sixth.again)}`);
  P(sixth.moved.inside === false && sixth.moved.riding === false && sixth.moved.carried === 1 && near(sixth.moved.y, 0, 0.03) && sixth.moved.here === null, `在圓頂室裡被搬走以後還在裡面：${JSON.stringify(sixth.moved)}`);
  P(sixth.moved.clear === 0 && near(sixth.moved.dist, first.dist0, 0.01), `被搬走以後鏡頭沒有還原：${JSON.stringify(sixth.moved)}`);
  P(sixth.moved.state === '111' && sixth.moved.done === true && sixth.moved.open === 1 && sixth.moved.lamps.string === 1, `被搬走以後亮過的不見了：${JSON.stringify(sixth.moved)}`);
  return r;
}
