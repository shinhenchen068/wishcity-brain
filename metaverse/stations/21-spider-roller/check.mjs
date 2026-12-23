// 蛛行機的玩法檢查：零件有沒有拆對（六個輪圈、兩片翼板，關著的外框跟原檔一樣）、從站前直直走到車頭前面什麼都不會亮、
// 走上地台鏡頭醒過來並且轉向人（量鏡片真的轉到哪裡）、繞一圈輪圈一個一個亮（光圈外面不亮、是慢慢亮不是瞬間）、
// 走進車尾的光圈翼板慢慢翻起來、開到底的外框跟原檔「開」的姿勢一樣（鉸鏈臂換成原檔「開」的那一份）、
// 八件都做完燈條才亮、被搬走以後做過的還在而且鏡頭轉回正前方。
// 這裡的 x、z 是模型座標（跟 station.js 一樣：+z 車頭、+x 它自己的左邊）；這一站沒有轉、沒有位移，建地座標也是同一組數字。
import { join } from 'node:path';
import { ORIGIN, WHEELS, WINGS, EYE, GLOW, toPlot } from './station.js';

const L = (m) => toPlot(m[0], m[1]);
const NAMES = [...WHEELS.map((w) => w.name), ...WINGS.map((w) => w.name)];

export async function check({ page, shots, problems, id }) {
  // 用建地座標擺人和鏡頭（從站前看）
  const viewP = (from, to, pitch, dist) => page.evaluate(({ id, from, to, pitch, dist }) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    const a = s.plot.localToWorld(new V(from[0], 0, from[1])), b = s.plot.localToWorld(new V(to[0], 0, to[1]));
    w.player.place({ x: a.x, z: a.z }, b);
    w.player.pitch = pitch; w.player.dist = dist; w.player.snapCamera();
    if (window.__ph) window.__ph.here = null;
  }, { id, from, to, pitch, dist });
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

  // 一開始：翼板關著、燈沒亮。先把人放遠一點（前面的測試可能已經走上地台、把鏡頭叫醒了），等鏡頭睡回去。
  // 往外側放（建地座標 z = −30）：往廣場那一側放 30 m 會走進兩邊鄰站（軌道溫室環、綠屋頂天文台）跳提示的範圍
  await viewP([0, -30], [0, 0], 0.2, 7);
  await page.waitForTimeout(600);
  await viewP([0, 9.5], [0, 0], 0.2, 5.5);
  await shot('一開始_從站前看', 900);
  await free('一開始_從左前方高處看', [5.5, 4.2, 7.5], [0, 1.3, 0.2]);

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
    T.go = async (x, z, each = 0.5) => {
      const a0 = T.here || [x, z], n = Math.max(1, Math.round(Math.hypot(x - a0[0], z - a0[1]) / each));
      for (let i = 1; i <= n; i++) { const u = i / n; await T.step(a0[0] + (x - a0[0]) * u, a0[1] + (z - a0[1]) * u); }
      T.here = T.pos();
    };
    T.wait = (ms) => new Promise((r) => setTimeout(r, ms));
    // 等到某件事成立（慢機器上動畫走得慢：不要用固定的秒數猜）
    T.until = async (fn, ms = 12000) => { const t0 = performance.now(); while (!fn() && performance.now() - t0 < ms) await T.wait(80); return fn(); };
    // 等高度落定：用「過了幾格畫面」等，不要用毫秒
    T.y = async () => {
      let last = w.player.y;
      for (let i = 0; i < 40; i++) { await frame(); const now = w.player.y; if (Math.abs(now - last) < 0.002) break; last = now; }
      return +w.player.y.toFixed(2);
    };
    T.hereId = () => w.stations.here?.id || null;
    // 鏡頭現在看哪裡：等它轉到不動，記下人的位置、鏡頭的角度、鏡片量到的外框
    T.eye = async () => {
      let last = m.levels.yawDeg;
      for (let i = 0; i < 80; i++) { await T.wait(120); const now = m.levels.yawDeg; if (Math.abs(now - last) < 0.05) break; last = now; }
      await T.until(() => m.levels.dome <= 0.281, 4000);
      return { pos: T.pos(), yawDeg: m.levels.yawDeg, awake: m.levels.awake, lens: m.measure().lens, level: m.levels.lens, dome: m.levels.dome };
    };
    T.snap = () => ({ pos: T.pos(), state: m.state, count: m.count, done: m.done, levels: m.levels, rings: m.ringsShown, here: T.hereId() });
  }, { id, O: ORIGIN });

  const full = page.viewportSize();
  const small = () => page.setViewportSize({ width: 400, height: 225 });
  await small();

  // ── 一：零件、一開始的樣子；從站前直直走到車頭前面，什麼都不該亮；走上地台鏡頭醒過來；左邊三個輪子 ──
  const first = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = { total: m.total, parts: m.parts, heights: m.heights, m0: m.measure(), state0: m.state, levels0: m.levels, rings0: m.ringsShown, padR: m.padR, steps: [] };
    const mark = (name) => r.steps.push({ name, state: m.state, count: m.count });
    await T.step(0, 8.5); T.here = T.pos();
    await T.wait(300);
    r.entry = { y: await T.y(), here: T.hereId(), pos: T.pos(), awake: m.levels.awake, lens: m.levels.lens, dome: m.levels.dome };      // 站前的光圈：還在地台外面
    await T.go(0, 3.4); await T.wait(300);
    r.straight = { state: m.state, y: await T.y(), pos: T.pos() };
    r.eyeFront = await T.eye();
    r.where = m.where();
    await T.go(0, 5.5); await T.go(4.6, 5.0); await T.go(4.3, 3.9); mark('左前輪_範圍外');           // 離光圈中心 2.1 m：不該亮
    await T.go(2.44, 2.89); mark('左前輪');
    r.rimMid = m.levels.rims[0];                                                                    // 剛走進去：還在變亮
    r.rimLit = await T.until(() => m.levels.rims[0] === 1);
    r.eyeLeftFront = await T.eye();
    await T.go(3.24, -0.33); mark('左中輪');
    r.eyeLeft = await T.eye();
    await T.go(2.41, -3.02); mark('左後輪');
    r.three = T.snap();
    await T.go(2.6, -5.6); mark('左翼板_範圍外');                                                    // 離光圈中心 1.5 m：不該開
    r.m3 = m.measure();
    await T.go(1.25, -5.0); mark('左翼板');
    r.wingMid = { k: m.levels.wings[0], inner: m.levels.inner[0] };                                 // 剛走進去：還在翻，不是一下子就全開
    r.wingOpened = await T.until(() => m.levels.wings[0] === 1);
    await T.frame();
    r.wing = { levels: m.levels, m: m.measure() };
    r.eyeRear = await T.eye();
    r.y = await T.y();
    return r;
  }, id);
  await page.setViewportSize(full);
  await free('左翼板翻起來了_從左後方看', [4.4, 3.4, -5.4], [0.3, 1.9, -0.9]);
  await small();

  // ── 二：右翼板、右邊三個輪子；八件都做完 ──
  const second = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = { steps: [] };
    const mark = (name) => r.steps.push({ name, state: m.state, count: m.count });
    T.here = T.pos();
    await T.go(-1.25, -5.0); mark('右翼板');
    r.wingOpened = await T.until(() => m.levels.wings[1] === 1);
    await T.frame();
    r.wings = { levels: m.levels, m: m.measure() };
    r.eyeRearRight = await T.eye();
    await T.go(-2.41, -3.02); mark('右後輪');
    await T.go(-3.24, -0.33); mark('右中輪');
    r.eyeRight = await T.eye();
    r.seven = T.snap();
    return r;
  }, id);
  await page.setViewportSize(full);
  await free('兩片翼板都打開了_從後上方看', [0, 5.4, -6.4], [0, 1.8, -0.8]);
  await free('鏡頭轉過來看著人_從右前方近看', [-3.6, 2.9, 2.8], [0, 2.1, 0.4]);
  await small();

  const third = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const r = { steps: [] };
    const mark = (name) => r.steps.push({ name, state: m.state, count: m.count });
    T.here = T.pos();
    await T.go(-4.3, 3.9); mark('右前輪_範圍外');
    await T.go(-2.44, 2.89); mark('右前輪');
    r.stripAtDone = m.levels.strip;                                                                 // 剛做完：燈條還在變亮
    r.finished = await T.until(() => m.levels.strip === 1 && m.levels.lens >= 2.4 && m.levels.rims[5] === 1);
    r.all = T.snap();
    r.m8 = m.measure();
    r.where2 = m.where();
    r.seen = T.seen.slice();
    r.y = await T.y();
    return r;
  }, id);
  await page.setViewportSize(full);
  await free('都做完了_從左前方高處看', [5.5, 4.2, 7.5], [0, 1.3, 0.2]);
  await free('都做完了_從右側看', [-8, 1.9, 0.6], [0, 1.3, 0.3]);
  await viewP([0, 9.5], [0, 0], 0.2, 5.5);
  await shot('都做完了_從站前看', 1500);
  await small();

  // ── 三：被搬走（站單、搭車）以後，做過的還在；鏡頭轉回正前方 ──
  const fourth = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph, V = w.camera.position.constructor;
    const r = {};
    const far = s.plot.localToWorld(new V(0, 0, 60));
    w.player.place({ x: far.x, z: far.z }, s.plot.localToWorld(new V(0, 0, 0)));
    await T.wait(500);
    r.asleep = await T.until(() => !m.levels.awake && Math.abs(m.levels.yawDeg) < 0.5);
    r.moved = { ...T.snap(), y: await T.y(), lens: m.measure().lens };
    return r;
  }, id);
  await page.setViewportSize(full);

  // ── 判斷 ──
  const r = { first, second, third, fourth };
  const P = (ok, msg) => { if (!ok) problems.push(`[${id}] ${msg}`); };
  const near = (a, b, e) => typeof a === 'number' && Math.abs(a - b) <= e;
  const sameBox = (now, want, e) => Array.isArray(now) && [0, 1, 2].every((i) => near(now[i], want[0][i], e) && near(now[i + 3], want[1][i], e));
  const sameBox6 = (a, b, e) => Array.isArray(a) && Array.isArray(b) && a.every((v, i) => near(v, b[i], e));
  const PADY = 0.24, Z = '0'.repeat(8);

  P(first.total === 8, `一共幾件事不對：${first.total}`);
  const pt = first.parts;
  P(pt.rimTris.length === 6 && pt.rimTris.every((n) => n === 216) && pt.rimStray === 0 && pt.rimMats === 6, `六個輪圈沒有拆乾淨（原檔 1296 個三角形、一個輪子 216 個）：${JSON.stringify(pt)}`);
  const wt = pt.wingTris;
  P(wt.panel && wt.panel.join() === '172,172' && wt.mark.join() === '2,2' && wt.inner.join() === '200,200' && wt.openPanel.join() === '172,172' && wt.openMark.join() === '2,2' && wt.openInner.join() === '236,236' && pt.wingStray === 0, `翼板沒有照左右拆乾淨：${JSON.stringify(pt)}`);
  P(pt.strip && pt.lens && pt.dome && near(pt.domeFull, 0.62, 0.01) && pt.eye === 2 && pt.splits === 7, `零件沒接上：${JSON.stringify(pt)}`);
  P(near(first.heights.pad, PADY, 0.01), `地台的高度不對：${JSON.stringify(first.heights)}`);
  const m0 = first.m0;
  WINGS.forEach((wg, i) => P(sameBox(m0.panel[i], wg.closed, 0.02), `一開始「${wg.name}」不在原檔關著的位置：${JSON.stringify(m0.panel[i])}`));
  WINGS.forEach((wg, i) => P(sameBox(m0.openPanel[i], wg.open, 0.02), `檔裡「開_翼板」${wg.name}那一側的外框跟記下來的不一樣：${JSON.stringify(m0.openPanel[i])}`));
  WHEELS.forEach((wh, i) => P(m0.rims[i] && near((m0.rims[i][0] + m0.rims[i][3]) / 2, wh.c[0], 0.03) && near((m0.rims[i][2] + m0.rims[i][5]) / 2, wh.c[1], 0.03) && near((m0.rims[i][1] + m0.rims[i][4]) / 2, 0.29, 0.03), `「${wh.name}」的輪圈不在輪心上：${JSON.stringify(m0.rims[i])}`));
  P(m0.body && near(m0.body[0], -1, 0.03) && near(m0.body[3], 1, 0.03) && near(m0.body[4], 1.92, 0.03) && m0.tyres && near(m0.tyres[1], 0, 0.02) && m0.claws && near(m0.claws[5], 3.0, 0.03), `機身量到的範圍跟原檔不一樣：${JSON.stringify([m0.body, m0.tyres, m0.claws])}`);
  P(sameBox6(m0.lens, [-0.13, 2.007, 0.6, 0.13, 2.267, 0.615], 0.02), `一開始鏡片不在原檔的位置（朝正前方）：${JSON.stringify(m0.lens)}`);
  const l0 = first.levels0;
  P(first.state0 === Z && l0.rims.every((k) => k === 0) && l0.wings.every((k) => k === 0) && l0.strip === 0 && l0.lens === 0 && l0.yawDeg === 0 && near(l0.dome, 0.62, 0.01) && first.rings0.length === 8 && first.rings0.every((b) => b === true), `一開始不是全關：${JSON.stringify({ s: first.state0, l: l0, r: first.rings0 })}`);
  P(JSON.stringify(l0.inner) === '[[true,false],[true,false]]', `一開始鉸鏈臂顯示的不是「關」的那一份：${JSON.stringify(l0.inner)}`);
  P(near(first.entry.y, 0, 0.03) && first.entry.here === id && first.entry.awake === false && first.entry.lens === 0 && near(first.entry.dome, 0.62, 0.01), `站前的地面、或鏡頭還沒上地台就醒了：${JSON.stringify(first.entry)}`);
  P(first.straight.state === Z && near(first.straight.y, PADY, 0.03), `從站前直直走到車頭前面就有東西亮了：${JSON.stringify(first.straight)}`);
  const wh = (q) => q && q.scale === 1 && near(q.formula[0], q.matrix[0], 0.05) && near(q.formula[1], q.matrix[1], 0.05);
  P(wh(first.where) && wh(third.where2), `「人在模型座標哪裡」公式算的跟矩陣算的不一樣：${JSON.stringify([first.where, third.where2])}`);

  // 鏡頭：角度要對著人，鏡片量到的中心要在「中軸往人的方向 0.2 m」的地方
  const eyeOk = (e, name, lit) => {
    if (!e) { P(false, `沒有量到鏡頭（${name}）`); return; }
    const want = (Math.atan2(e.pos[0] - EYE.pivot[0], e.pos[1] - EYE.pivot[1]) * 180) / Math.PI;
    let d = e.yawDeg - want; d = ((d + 540) % 360) - 180;
    const a = (e.yawDeg * Math.PI) / 180, off = EYE.lens[1] - EYE.pivot[1];
    const cx = EYE.pivot[0] + Math.sin(a) * off, cz = EYE.pivot[1] + Math.cos(a) * off;
    const okBox = e.lens && near((e.lens[0] + e.lens[3]) / 2, cx, 0.03) && near((e.lens[2] + e.lens[5]) / 2, cz, 0.03) && near(e.lens[1], 2.007, 0.02);
    P(e.awake === true && Math.abs(d) < 2 && okBox && near(e.level, lit, 0.02) && near(e.dome, GLOW.dome, 0.01), `鏡頭沒有對著人（${name}）：人在 ${JSON.stringify(e.pos)}，應該轉 ${want.toFixed(1)}°，實際 ${e.yawDeg}°，鏡片 ${JSON.stringify(e.lens)}，亮度 ${e.level}，鏡頭罩不透明度 ${e.dome}`);
  };
  eyeOk(first.eyeFront, '車頭正前方', GLOW.lens[0]);
  eyeOk(first.eyeLeftFront, '左前輪旁', GLOW.lens[0]);
  eyeOk(first.eyeLeft, '左中輪旁', GLOW.lens[0]);
  eyeOk(first.eyeRear, '車尾左後方', GLOW.lens[0]);
  eyeOk(second.eyeRearRight, '車尾右後方', GLOW.lens[0]);
  eyeOk(second.eyeRight, '右中輪旁', GLOW.lens[0]);

  const bit = (list) => NAMES.map((n) => (list.includes(n) ? 1 : 0)).join('');
  const order = ['左前輪', '左中輪', '左後輪', '左翼板', '右翼板', '右後輪', '右中輪', '右前輪'];
  const before = { 左前輪_範圍外: 0, 左翼板_範圍外: 3, 右前輪_範圍外: 7 };
  const steps = [...first.steps, ...second.steps, ...third.steps];
  for (const st of steps) {
    const n = st.name in before ? before[st.name] : order.indexOf(st.name) + 1;
    P(st.state === bit(order.slice(0, n)) && st.count === n, `走到「${st.name}」的時候狀態是 ${st.state}（${st.count} 件），應該是 ${bit(order.slice(0, n))}（${n} 件）`);
  }
  P(steps.length === 11, `繞一圈少記了幾步：${steps.length}`);
  P(first.rimMid > 0 && first.rimMid < 1 && first.rimLit === true, `輪圈不是慢慢亮的（剛走進光圈時 ${first.rimMid}）`);
  P(first.three.state === bit(order.slice(0, 3)) && first.three.levels.strip === 0 && JSON.stringify(first.three.rings) === JSON.stringify([false, false, false, true, true, true, true, true]), `亮了三個輪圈的時候不對：${JSON.stringify(first.three)}`);
  WINGS.forEach((wg, i) => P(sameBox(first.m3.panel[i], wg.closed, 0.02), `還沒走進光圈「${wg.name}」就動了：${JSON.stringify(first.m3.panel[i])}`));
  P(first.wingMid.k > 0 && first.wingMid.k < 1 && JSON.stringify(first.wingMid.inner) === '[true,false]', `翼板不是慢慢翻起來的：${JSON.stringify(first.wingMid)}`);
  const w1 = first.wing;
  P(first.wingOpened === true && w1.levels.wings[0] === 1 && sameBox(w1.m.panel[0], WINGS[0].open, 0.02) && sameBox6(w1.m.panel[0], w1.m.openPanel[0], 0.02) && sameBox6(w1.m.mark[0], w1.m.openMark[0], 0.02), `左翼板打開以後不在原檔「開」的位置：${JSON.stringify([w1.m.panel[0], w1.m.openPanel[0], w1.m.mark[0], w1.m.openMark[0]])}`);
  P(JSON.stringify(w1.levels.inner) === '[[false,true],[true,false]]' && sameBox(w1.m.panel[1], WINGS[1].closed, 0.02), `左翼板開到底以後鉸鏈臂沒有換成「開」的那一份，或右翼板跟著動了：${JSON.stringify([w1.levels.inner, w1.m.panel[1]])}`);
  P(near(first.y, PADY, 0.03), `車尾的地面不是地台的高度：${first.y}`);
  const w2 = second.wings;
  P(second.wingOpened === true && sameBox(w2.m.panel[1], WINGS[1].open, 0.02) && sameBox6(w2.m.panel[1], w2.m.openPanel[1], 0.02) && sameBox6(w2.m.mark[1], w2.m.openMark[1], 0.02) && JSON.stringify(w2.levels.inner) === '[[false,true],[false,true]]', `右翼板打開以後不在原檔「開」的位置：${JSON.stringify([w2.m.panel[1], w2.m.openPanel[1], w2.levels.inner])}`);
  P(second.seven.state === '11111011' && !second.seven.done && second.seven.levels.strip === 0 && near(second.seven.levels.lens, GLOW.lens[0], 0.02), `做了七件的時候不對：${JSON.stringify(second.seven)}`);
  P(third.stripAtDone < 1, `八件剛做完燈條就全亮了：${third.stripAtDone}`);
  const a = third.all;
  P(third.finished === true && a.state === '1'.repeat(8) && a.done && a.count === 8 && a.levels.rims.every((k) => k === 1) && a.levels.wings.every((k) => k === 1) && a.levels.strip === 1 && near(a.levels.lens, GLOW.lens[1], 0.02) && a.rings.every((b) => b === false), `八件都做完以後不對：${JSON.stringify(a)}`);
  WINGS.forEach((wg, i) => P(sameBox(third.m8.panel[i], wg.open, 0.02), `做完以後「${wg.name}」不在打開的位置：${JSON.stringify(third.m8.panel[i])}`));
  P(JSON.stringify(third.seen) === JSON.stringify(order.map((_, i) => bit(order.slice(0, i))).concat(['1'.repeat(8)])), `做的順序不對：${JSON.stringify(third.seen)}`);
  P(near(third.y, PADY, 0.03), `右前輪旁的地面不是地台的高度：${third.y}`);

  const mv = fourth.moved;
  P(fourth.asleep === true && mv.state === '1'.repeat(8) && mv.done && mv.levels.wings.every((k) => k === 1) && mv.levels.rims.every((k) => k === 1) && mv.levels.strip === 1 && near(mv.y, 0, 0.05), `被搬走以後做過的不見了：${JSON.stringify(mv)}`);
  P(mv.levels.awake === false && near(mv.levels.yawDeg, 0, 0.5) && near(mv.levels.lens, GLOW.lens[1], 0.02) && near(mv.levels.dome, GLOW.dome, 0.01) && sameBox6(mv.lens, [-0.13, 2.007, 0.6, 0.13, 2.267, 0.615], 0.02), `人走遠以後鏡頭沒有轉回正前方：${JSON.stringify([mv.levels, mv.lens])}`);

  return r;
}
