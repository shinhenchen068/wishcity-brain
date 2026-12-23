// 飛船花園平台的玩法檢查：量地面、走進地上的光圈被托上甲板、走出甲板會被拉回來、
// 一處一處走過溫室、觀景廳、大風機（燈一處一處亮），三處都亮了以後推進器點火、整艘船帶著人升上去，
// 走回甲板上的光圈被放回地面、船升高以後再上一次船、上船以後被搬走就不算在船上。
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
  const FRONT = [[3, 27], [0, 0], -0.1, 12];             // 從入口光圈後面往上看
  const SIDE = [[34, 34], [0, 2], 0.02, 26];              // 從右前方的地面看整艘船

  await view(...FRONT);
  await shot('引擎還沒開', 900);
  await view(...SIDE);
  await shot('引擎還沒開_右前方', 900);

  await page.evaluate((id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, V = w.camera.position.constructor;
    const T = window.__ph = { here: null, seen: [m.lit] };
    T.watch = setInterval(() => { if (T.seen[T.seen.length - 1] !== m.lit) T.seen.push(m.lit); }, 20);
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    // 放到建地座標的 (x, z)，等畫面真的算過兩格（這一站會看「一格走多遠」來判斷是不是被搬走）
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
    // 等飄完
    T.landed = async () => { for (let i = 0; i < 300 && m.riding; i++) await T.wait(50); await T.wait(200); T.sync(); };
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
    const here = () => w.stations.here?.id;
    const out = { total: m.total, parts: m.parts, lit0: m.lit, levels0: m.levels(), jets0: m.jetsShown, marks0: m.marksShown, rings0: m.ringsShown, deck0: m.deckY, status0: m.onInteract() };
    const sg = w.stations.byId.get('12-greenhouse-starship');
    out.starship = sg ? +Math.hypot(sg.center.x - s.center.x, sg.center.z - s.center.z).toFixed(1) : null;   // 隔壁星艦花園的建地中心離這一站多遠
    // 入口光圈、船底下：都是地面
    await T.go(0, 19); out.entryY = await T.y(); out.entryHere = here();
    await T.go(0, 6); out.underY = await T.y(); out.underAboard = m.aboard;
    // 甲板最遠的兩頭底下：也要算這一站的（上了船以後腳下才不會被隔壁站搶走）
    await T.go(-19, 0); out.leftHere = here();
    await T.go(19, 0); out.rightHere = here();
    // 先走到「放回地面的落點」，那裡不該被托上去
    await T.go(m.board.land[0], m.board.land[1]); await T.wait(300); out.atLand = { riding: m.riding, aboard: m.aboard };
    // 走進地上的光圈
    await T.go(m.board.ring[0], m.board.ring[1], 0.5); await T.wait(150);
    out.ridingUp = m.riding;
    await T.wait(900); out.midRideY = +w.player.y.toFixed(2);
    await T.landed();
    out.afterRing = { boards: m.boards, aboard: m.aboard, pos: T.pos(), y: await T.y(), rings: m.ringsShown, here: here() };
    // 往船外走：要被拉回欄杆裡面
    const before = m.pulled;
    await T.step(1.5, 15.5); await T.wait(200);
    const at = T.pos();
    out.edgePull = { pulled: m.pulled - before, pos: at, inside: m.onDeck(at[0], at[1]), aboard: m.aboard, y: await T.y() };
    T.sync();
    return out;
  }, id);
  await page.setViewportSize(full);
  await look([-6, 0], 0.16, 15);
  await shot('上了甲板', 900);
  await small();

  const second = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = {};
    const [g, h, tb] = m.spots;
    // 玻璃溫室
    await T.go(1.5, 8); await T.go(-6, 8); await T.go(g.at[0] + 4.5, g.at[1] + 1); out.litNear = m.lit;
    await T.go(g.at[0], g.at[1], 0.6); await T.wait(150);
    out.lit1 = m.lit; out.state1 = m.state;
    await T.wait(1300); out.levels1 = m.levels(); out.marks1 = m.marksShown; out.rise1 = m.rise;
    return out;
  }, id);
  await page.setViewportSize(full);
  await look([-13.6, -8], 0.16, 14);                      // 人在溫室正中間：鏡頭退到船頭那一側往回看
  await shot('溫室亮了', 900);
  await small();

  const third = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = {};
    const [g, h, tb] = m.spots;
    // 觀景廳
    await T.go(-6, 8); await T.go(3, 4); await T.go(h.at[0] - 4, h.at[1] + 1.5); out.litNear = m.lit;
    await T.go(h.at[0], h.at[1], 0.6); await T.wait(150);
    out.lit2 = m.lit; out.state2 = m.state;
    await T.wait(1300); out.levels2 = m.levels(); out.marks2 = m.marksShown; out.jets2 = m.jetsShown; out.rise2 = m.rise; out.deck2 = m.deckY;
    out.status2 = m.onInteract();
    return out;
  }, id);
  await page.setViewportSize(full);
  await look([9.6, -10], 0.14, 14);
  await shot('觀景廳亮了', 900);
  await small();

  const fourth = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = {};
    const [g, h, tb] = m.spots;
    // 大風機腳下：第三處，亮了就升空
    await T.go(8.5, 8.5); await T.go(tb.at[0] - 1, tb.at[1] + 3.6); out.litNear = m.lit; out.doneBefore = m.done;
    await T.go(tb.at[0] - 0.6, tb.at[1] + 0.8, 0.6); await T.wait(150);
    out.lit3 = m.lit; out.done = m.done; out.state3 = m.state;
    // 升到一半
    for (let i = 0; i < 800 && m.rise < 0.5; i++) await T.wait(50);
    out.half = { rise: m.rise, thrust: m.thrust, deck: m.deckY, y: +w.player.y.toFixed(2), jets: m.jetsShown, aboard: m.aboard, levels: m.levels() };
    return out;
  }, id);
  await page.setViewportSize(full);
  await look([0, 0], 0.1, 46);
  await shot('升空中', 300);
  await small();

  const fifth = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = {};
    for (let i = 0; i < 1600 && !m.up; i++) await T.wait(50);
    out.up = m.up; out.rise = m.rise; out.deck = m.deckY; out.y = await T.y(); out.aboard = m.aboard;
    out.levels = m.levels(); out.jets = m.jetsShown; out.marks = m.marksShown; out.status = m.onInteract();
    clearInterval(T.watch); out.seen = T.seen;
    // 走到船頭前面的欄杆邊（拍照用）
    T.sync(); await T.go(8.5, 9); await T.go(4, 11.3); out.railY = await T.y();
    return out;
  }, id);
  await page.setViewportSize(full);
  await look([4, 0], 0.08, 46);
  await shot('升空了_從船外看', 700);
  await look([-4, 0], 0.3, 17);
  await shot('升空了_甲板上', 500);
  await small();

  const sixth = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = {};
    T.sync();
    // 走回甲板上的光圈：被放回地面
    await T.go(4.5, 8.5);
    out.beforeExit = { leaves: m.leaves, aboard: m.aboard };
    await T.go(m.board.exit[0], m.board.exit[1], 0.5); await T.wait(150);
    out.ridingDown = m.riding;
    await T.landed();
    out.afterExit = { leaves: m.leaves, aboard: m.aboard, pos: T.pos(), y: await T.y(), want: m.board.land, rings: m.ringsShown };
    await T.wait(500); out.stay = { riding: m.riding, aboard: m.aboard };
    return out;
  }, id);
  await page.setViewportSize(full);
  await view([30, 36], [0, 0], -0.2, 30);
  await shot('升空了_地面往上看', 900);
  await view([4, 60], [0, 0], -0.04, 34);
  await shot('升空了_從廣場那一側看', 900);
  await small();

  const seventh = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = {};
    // 船升高以後再上一次船
    T.here = null;
    await T.go(m.board.land[0], m.board.land[1]); await T.wait(300);
    out.atLand = { riding: m.riding, aboard: m.aboard };
    await T.go(m.board.ring[0], m.board.ring[1], 0.5); await T.wait(150);
    await T.landed();
    out.again = { boards: m.boards, aboard: m.aboard, pos: T.pos(), y: await T.y(), deck: m.deckY };
    // 在船上被搬走（站單、搭車）：不算在船上，回到地面；亮過的還在、船還在高處
    const p = s.plot.localToWorld(new (w.camera.position.constructor)(0, 0, 19));
    w.player.place({ x: p.x, z: p.z }, s.center);
    await T.wait(500);
    out.moved = { aboard: m.aboard, riding: m.riding, y: await T.y(), lit: m.lit, up: m.up, deck: m.deckY };
    return out;
  }, id);
  await page.setViewportSize(full);

  const r = { ...first, second, third, fourth, fifth, sixth, seventh };
  const P = (ok, msg) => { if (!ok) problems.push(`[飛船花園] ${msg}`); };
  const near = (a, b, tol) => Math.abs(a - b) <= tol;
  const DECK0 = 9.52, DECK1 = 22.02;

  P(r.total === 3, `要點亮的地方不是 3 處（${r.total}）`);
  P(r.parts.greenhouse >= 1 && r.parts.hall >= 2 && r.parts.strip >= 1, `會亮的零件沒找齊：${JSON.stringify(r.parts)}`);
  P(r.parts.deck >= 1, `沒找到甲板的鋪面：${JSON.stringify(r.parts)}`);
  P(r.parts.nozzles >= 8 && r.parts.jets === 6, `推進器的零件沒找齊：${JSON.stringify(r.parts)}`);
  P(r.lit0 === 0 && r.marks0 === 3 && r.jets0 === 0, `一開始不是全暗（亮 ${r.lit0}、光柱 ${r.marks0}、噴流 ${r.jets0}）`);
  P(Object.entries(r.levels0).every(([k, v]) => (k === 'jet' ? v === 0 : near(v, 0.05, 0.011))), `一開始的燈沒有調暗：${JSON.stringify(r.levels0)}`);
  P(r.rings0[0] === true && r.rings0[1] === false, `一開始應該只有地上的光圈：${JSON.stringify(r.rings0)}`);
  P(near(r.deck0, DECK0, 0.01), `甲板一開始的高度不對（${r.deck0}）`);
  P(near(r.entryY, 0, 0.03) && r.entryHere === id, `入口光圈不是地面或不算這一站（${r.entryY}、${r.entryHere}）`);
  P(near(r.underY, 0, 0.03) && r.underAboard === false, `走到船底下不該上船（高度 ${r.underY}）`);
  P(r.leftHere === id && r.rightHere === id, `甲板兩頭底下不算這一站（${r.leftHere}、${r.rightHere}）`);
  P(r.atLand.riding === false && r.atLand.aboard === false, '站在「放回地面的落點」就被托上去了');
  P(r.ridingUp === true, '走進地上的光圈沒有開始往上飄');
  P(r.midRideY > 0.2 && r.midRideY < DECK0 + 1.4, `往上飄到一半的高度不對（${r.midRideY}）`);
  P(r.afterRing.aboard && r.afterRing.boards === 1, `飄完沒有算上船：${JSON.stringify(r.afterRing)}`);
  P(near(r.afterRing.pos[0], 1.5, 0.05) && near(r.afterRing.pos[1], 9.5, 0.05), `飄完沒有落在甲板的落點（${r.afterRing.pos}）`);
  P(near(r.afterRing.y, DECK0, 0.05), `甲板上的高度不對（${r.afterRing.y}）`);
  P(r.afterRing.rings[0] === false && r.afterRing.rings[1] === true, `上船以後應該只剩甲板上的光圈：${JSON.stringify(r.afterRing.rings)}`);
  P(r.afterRing.here === id, `在甲板上腳下不算這一站（${r.afterRing.here}）`);
  P(r.edgePull.pulled >= 1 && r.edgePull.inside && r.edgePull.aboard && near(r.edgePull.y, DECK0, 0.05), `走出甲板沒有被拉回來：${JSON.stringify(r.edgePull)}`);

  P(second.litNear === 0, `還沒走進溫室就亮了（${second.litNear}）`);
  P(second.lit1 === 1 && second.state1 === '100', `走進溫室沒有只亮溫室（${second.lit1}、${second.state1}）`);
  P(near(second.levels1.greenhouse, 1, 0.02) && near(second.levels1.hall, 0.05, 0.011) && near(second.levels1.strip, 0.05, 0.011), `溫室亮了以後的燈不對：${JSON.stringify(second.levels1)}`);
  P(second.marks1 === 2 && second.rise1 === 0, `溫室亮了以後光柱應該剩 2 根、船不該動（${second.marks1}、${second.rise1}）`);
  P(third.litNear === 1, `還沒走進觀景廳就亮了（${third.litNear}）`);
  P(third.lit2 === 2 && third.state2 === '110', `走進觀景廳沒有多亮一處（${third.lit2}、${third.state2}）`);
  P(near(third.levels2.hall, 1, 0.02) && near(third.levels2.strip, 0.05, 0.011) && near(third.levels2.nozzle, 0.05, 0.011), `觀景廳亮了以後的燈不對：${JSON.stringify(third.levels2)}`);
  P(third.marks2 === 1 && third.jets2 === 0 && third.rise2 === 0 && near(third.deck2, DECK0, 0.01), `剩一處的時候推進器不該點火、船不該動：${JSON.stringify(third)}`);
  P(fourth.litNear === 2 && fourth.doneBefore === false, `還沒走到大風機腳下就亮了（${fourth.litNear}）`);
  P(fourth.lit3 === 3 && fourth.done === true && fourth.state3 === '111', `走到大風機腳下沒有全亮（${fourth.lit3}、${fourth.state3}）`);
  P(fourth.half.rise >= 0.5 && fourth.half.rise < 1 && fourth.half.jets === 6 && fourth.half.thrust === 1, `升到一半的時候不對：${JSON.stringify(fourth.half)}`);
  P(fourth.half.deck > DECK0 + 5 && fourth.half.deck < DECK1 - 1 && fourth.half.aboard, `升到一半的甲板高度不對：${JSON.stringify(fourth.half)}`);
  P(Math.abs(fourth.half.y - fourth.half.deck) < 1.2, `升空的時候人沒有跟著甲板（人 ${fourth.half.y}、甲板 ${fourth.half.deck}）`);
  P(fifth.up === true && near(fifth.deck, DECK1, 0.01), `船沒有升到定位（${fifth.rise}、${fifth.deck}）`);
  P(near(fifth.y, DECK1, 0.05) && near(fifth.railY, DECK1, 0.05) && fifth.aboard, `升到定位以後人不在甲板上（${fifth.y}）`);
  P(near(fifth.levels.greenhouse, 1, 0.02) && near(fifth.levels.hall, 1, 0.02) && near(fifth.levels.strip, 1, 0.02) && near(fifth.levels.nozzle, 1, 0.02) && fifth.levels.jet > 0.7, `升空以後的燈不對：${JSON.stringify(fifth.levels)}`);
  P(fifth.jets === 6 && fifth.marks === 0, `升空以後噴流要 6 道、光柱要收掉（${fifth.jets}、${fifth.marks}）`);
  P(JSON.stringify(fifth.seen) === '[0,1,2,3]', `亮的順序有跳號：${JSON.stringify(fifth.seen)}`);

  P(sixth.beforeExit.aboard && sixth.beforeExit.leaves === 0, '還沒走進甲板上的光圈就下船了');
  P(sixth.ridingDown === true, '走進甲板上的光圈沒有開始往下飄');
  P(sixth.afterExit.leaves === 1 && sixth.afterExit.aboard === false, `飄完沒有算下船：${JSON.stringify(sixth.afterExit)}`);
  P(near(sixth.afterExit.pos[0], sixth.afterExit.want[0], 0.05) && near(sixth.afterExit.pos[1], sixth.afterExit.want[1], 0.05) && near(sixth.afterExit.y, 0, 0.03), `沒有被放回地面的落點：${JSON.stringify(sixth.afterExit)}`);
  P(sixth.afterExit.rings[0] === true && sixth.afterExit.rings[1] === false, `下船以後應該只剩地上的光圈：${JSON.stringify(sixth.afterExit.rings)}`);
  P(sixth.stay.riding === false && sixth.stay.aboard === false, '放回地面以後又被托上去了');
  P(seventh.atLand.riding === false && seventh.atLand.aboard === false, '第二次：站在落點就被托上去了');
  P(seventh.again.boards === 2 && seventh.again.aboard && near(seventh.again.y, DECK1, 0.05), `船升高以後再上船不對：${JSON.stringify(seventh.again)}`);
  P(seventh.moved.aboard === false && seventh.moved.riding === false && near(seventh.moved.y, 0, 0.03), `在船上被搬走以後還算在船上：${JSON.stringify(seventh.moved)}`);
  P(seventh.moved.lit === 3 && seventh.moved.up === true && near(seventh.moved.deck, DECK1, 0.01), `被搬走以後亮過的、升高的不見了：${JSON.stringify(seventh.moved)}`);
  return r;
}
