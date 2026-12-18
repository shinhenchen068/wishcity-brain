// 願城案源港的玩法檢查：從入口光圈走上跳板和棧橋（量高度）、在紅船邊接貨、帶著貨走過藍船（不該再接）、
// 送到倉庫門口（進倉 1）、回頭接藍船、送倉（2）、到小平台接綠船、走石階上岬角到燈塔腳下（量高度）、送倉（3），
// 三船都進倉以後燈室全亮、光束出來而且在轉；最後量海面、海外面、山頂和西邊外面的高度。
import { join } from 'node:path';

const ORIGIN = [3.5, -6];
const L = (mx, mz) => [mx - ORIGIN[0], mz - ORIGIN[1]];   // 模型座標 → 建地座標

export async function check({ page, shots, problems, id }) {
  const view = (from, to, pitch, dist) => page.evaluate(({ id, from, to, pitch, dist }) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    const a = s.plot.localToWorld(new V(from[0], 0, from[1])), b = s.plot.localToWorld(new V(to[0], 0, to[1]));
    w.player.place({ x: a.x, z: a.z }, b);
    w.player.pitch = pitch; w.player.dist = dist; w.player.snapCamera();
  }, { id, from, to, pitch, dist });
  const shot = async (name, wait = 1100) => {
    await page.waitForTimeout(wait);
    await page.evaluate(() => window.__world.player.snapCamera());
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(shots, `${id}_玩法_${name}.jpg`), type: 'jpeg', quality: 80 });
  };
  const HIGH = [L(3.4, 27.2), L(0.5, -6), 0.5, 44];      // 從南邊的海上高處往北看（原圖的鏡位）；人站在前景棧橋的尖端，離三艘船的接貨點都遠
  const PIER = [L(8.5, 5.0), L(-4, -11), 0.42, 22];      // 站在主棧橋中段往倉庫看

  await view(...HIGH);
  await shot('貨還在船上', 900);

  await page.evaluate((id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, V = w.camera.position.constructor;
    const T = window.__ph = { here: null, seen: [m.stored] };
    T.watch = setInterval(() => { if (T.seen[T.seen.length - 1] !== m.stored) T.seen.push(m.stored); }, 25);
    T.step = async (lx, lz, ms = 60) => {
      const p = s.plot.localToWorld(new V(lx, 0, lz));
      w.player.pos.set(p.x, 0, p.z);
      await new Promise((r) => setTimeout(r, ms));
    };
    // 走到模型座標的 (mx, mz)
    T.go = async (mx, mz, each = 1.2) => {
      const to = m.local(mx, mz), a = T.here || to, n = Math.max(1, Math.round(Math.hypot(to[0] - a[0], to[1] - a[1]) / each));
      for (let i = 1; i <= n; i++) { const u = i / n; await T.step(a[0] + (to[0] - a[0]) * u, a[1] + (to[1] - a[1]) * u); }
      T.here = to;
    };
    T.wait = (ms) => new Promise((r) => setTimeout(r, ms));
    // 等貨飛完（飛過來或飛進倉）
    T.settle = async (ms = 250) => { for (let i = 0; i < 200 && m.busy; i++) await T.wait(50); await T.wait(ms); };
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
    const out = { total: m.total, parts: m.parts, before: { ...m.state }, lampBefore: m.lamp, beamBefore: m.beamShown, bundleBefore: m.bundleShown };
    out.fade = [0, 90, 195, 270].map((d) => +m.beamFade(d).toFixed(2));
    // 光圈 → 跳板 → 棧橋尖端
    await T.go(3.5, 33.5); out.entryY = await T.y(); out.atEntry = m.taken;
    await T.go(3.4, 30.35, 0.6); out.rampY = await T.y();
    await T.go(3.4, 27.2, 0.6); out.tipY = await T.y(); out.atTip = m.taken;
    // 沿著前景棧橋往岸上走，走到紅船邊
    await T.go(0.5, 23.5); out.beforeRed = m.taken;
    await T.go(-3.2, 19.2, 0.6); await T.wait(150);
    out.afterRed = m.taken; out.carry1 = m.carrying; out.s1 = { ...m.state };
    await T.settle(); out.mode1 = m.mode; out.bundle1 = m.bundleShown; out.pierY = await T.y();
    // 帶著紅船的貨走到藍船邊：不該再接
    await T.go(-9.5, 12.5); out.rootY = await T.y(); await T.go(-11.5, 8.5);
    await T.go(-8.1, -0.3); await T.wait(200); out.passBlue = m.taken; out.carryPass = m.carrying; out.quayY = await T.y();
    // 送到倉庫門口
    await T.go(-6.5, -6); out.beforeDoor = m.stored;
    await T.go(-4.6, -9.6, 0.6); await T.settle(400);
    out.stored1 = m.stored; out.carryAfter1 = m.carrying; out.bundleAfter1 = m.bundleShown; out.s2 = { ...m.state };
    await T.wait(2600); out.lamp1 = m.lamp; out.beam1 = m.beamShown;
    return out;
  }, id);

  await page.setViewportSize(full);
  await view(...PIER);
  await page.evaluate(() => { window.__ph.here = null; });
  await shot('紅船卸完了', 900);
  await small();

  const mid = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = {};
    out.fromPier = m.taken;                                   // 站在主棧橋中段拍照的時候不該接到貨
    // 藍船
    await T.go(-6.5, -6); await T.go(-8.0, -0.6, 0.6); await T.wait(150);
    out.afterBlue = m.taken; out.carry2 = m.carrying; await T.settle();
    await T.go(-4.6, -9.6, 0.6); await T.settle(400); out.stored2 = m.stored; out.s3 = { ...m.state };
    await T.wait(2600); out.lamp2 = m.lamp; out.beam2 = m.beamShown;
    // 綠船：碼頭 → 小平台
    await T.go(2, -7); out.beforeGreen = m.taken;
    await T.go(9.0, -6.4, 0.6); await T.wait(150);
    out.afterGreen = m.taken; out.carry3 = m.carrying; await T.settle(); out.platformY = await T.y();
    return out;
  }, id);

  await page.setViewportSize(full);
  await view(L(9.0, -6.4), L(13.7, -18.5), 0.3, 13);
  await page.evaluate(() => { window.__ph.here = null; });
  await shot('帶著綠船的貨', 900);
  await small();

  const last = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = {};
    // 走石階上岬角，到燈塔腳下
    await T.go(9.0, -6.4); await T.go(10.9, -9.2); await T.go(10.9, -13, 0.5); out.stairY = await T.y();
    await T.go(13.7, -15.5, 0.6); out.towerY = await T.y(); out.atTower = m.stored;
    // 回頭送倉
    await T.go(10.9, -13); await T.go(10.9, -9.2); await T.go(2, -7); await T.go(-4.6, -9.6, 0.6); await T.settle(400);
    out.stored3 = m.stored; out.doneRight = m.done; out.s4 = { ...m.state };
    for (let i = 0; i < 120 && !m.powered; i++) await T.wait(100);
    clearInterval(T.watch);
    if (T.seen[T.seen.length - 1] !== m.stored) T.seen.push(m.stored);
    out.a1 = m.angle; await T.wait(1500); out.a2 = m.angle;
    Object.assign(out, { done: m.done, powered: m.powered, lamp3: m.lamp, beamK: m.beam, seen: T.seen, status: m.onInteract(), bundleEnd: m.bundleShown });
    // 等光束轉到朝海的那一側，看它是不是真的出來
    for (let i = 0; i < 260 && !(m.beamFade(m.angle) > 0.95); i++) await T.wait(100);
    out.beamSea = { angle: m.angle, shown: m.beamShown, opacity: m.beamOpacity };
    // 再等它轉到陸地那一側
    for (let i = 0; i < 260 && !(m.beamFade(m.angle) < 0.01); i++) await T.wait(100);
    out.beamLand = { angle: m.angle, shown: m.beamShown, opacity: m.beamOpacity };
    // 海面、海外面、山頂、西邊外面
    T.here = null;
    await T.go(15, 20); out.seaY = await T.y();
    await T.go(33, 0); out.seaOutY = await T.y();
    T.here = null;
    await T.go(-22, -28); out.hillY = await T.y();
    await T.go(-31, -10); out.westOutY = await T.y();
    return out;
  }, id);

  await page.setViewportSize(full);

  const out = { ...first, ...mid, ...last };
  const tag = '[案源港]';
  const near = (v, want, tol = 0.06) => Math.abs(v - want) <= tol;
  const P = out.parts;
  if (out.total !== 3) problems.push(`${tag} 要卸的船是 ${out.total} 艘，應該 3`);
  if (P.cargo.some((n) => n < 1)) problems.push(`${tag} 有船找不到貨的零件（${P.cargo.join('、')}）`);
  if (P.bundle < 2) problems.push(`${tag} 手上那一捆貨只複製到 ${P.bundle} 樣，應該有貨包和繩子`);
  if (P.lamp !== 1 || P.beam !== 1 || P.door !== 1) problems.push(`${tag} 燈室找到 ${P.lamp} 樣、光束 ${P.beam} 樣、門裡的光 ${P.door} 樣，應該各 1`);
  if (!P.bigSeaHidden || P.seaTris < 8) problems.push(`${tag} 海面不對（原檔的大海面${P.bigSeaHidden ? '收起來了' : '還在'}，補的海面 ${P.seaTris} 個面）`);
  if (out.before.taken !== '000' || out.before.cargo !== '111' || out.lampBefore !== 0 || out.beamBefore || out.bundleBefore) problems.push(`${tag} 一開始的樣子不對（接走 ${out.before.taken}、船上的貨 ${out.before.cargo}、燈室 ${out.lampBefore}、光束${out.beamBefore ? '在' : '不在'}）`);
  if (out.fade.join() !== '1,1,0,1') problems.push(`${tag} 光束朝哪邊看得到算錯了（0、90、195、270 度：${out.fade.join('、')}；應該 1、1、0、1）`);
  if (out.atEntry !== 0 || out.atTip !== 0 || out.beforeRed !== 0) problems.push(`${tag} 還沒走到船邊就接到貨了（光圈 ${out.atEntry}、棧橋尖端 ${out.atTip}、紅船前 ${out.beforeRed}）`);
  if (!near(out.entryY, 0)) problems.push(`${tag} 入口光圈的地面高度不對（${out.entryY}）`);
  if (!near(out.rampY, 0.52, 0.08)) problems.push(`${tag} 跳板中段的高度不對（${out.rampY}，應該 0.52）`);
  if (!near(out.tipY, 1.05) || !near(out.pierY, 1.05) || !near(out.rootY, 1.05, 0.1)) problems.push(`${tag} 前景棧橋的高度不對（尖端 ${out.tipY}、中段 ${out.pierY}、靠岸 ${out.rootY}；應該 1.05 上下）`);
  if (out.afterRed !== 1 || out.carry1 !== '紅' || out.s1.cargo !== '011') problems.push(`${tag} 走到紅船邊沒有只接到紅船的貨（${out.afterRed}、${out.carry1}、船上的貨 ${out.s1.cargo}）`);
  if (out.mode1 !== 'held' || !out.bundle1) problems.push(`${tag} 貨沒有飛到身邊跟著（${out.mode1}、${out.bundle1}）`);
  if (out.passBlue !== 1 || out.carryPass !== '紅') problems.push(`${tag} 手上有貨的時候走到藍船邊又接了（${out.passBlue}、${out.carryPass}）`);
  if (!near(out.quayY, 1.69, 0.08)) problems.push(`${tag} 石板碼頭的高度不對（${out.quayY}，應該 1.69 上下）`);
  if (out.beforeDoor !== 0 || out.stored1 !== 1 || out.carryAfter1 !== null || out.bundleAfter1 || out.s2.stored !== '100') problems.push(`${tag} 第一捆沒有在門口進倉（門前 ${out.beforeDoor}、之後 ${out.stored1}、手上 ${out.carryAfter1}、${out.s2.stored}）`);
  if (!near(out.lamp1, 0.22, 0.02) || out.beam1) problems.push(`${tag} 進倉一船以後燈室應該亮 0.22、光束還沒出來（${out.lamp1}、${out.beam1}）`);
  if (out.fromPier !== 1) problems.push(`${tag} 站在主棧橋中段就接到貨了（${out.fromPier}）`);
  if (out.afterBlue !== 2 || out.carry2 !== '藍' || out.stored2 !== 2 || out.s3.stored !== '110' || out.s3.cargo !== '001') problems.push(`${tag} 藍船沒有照順序卸完（接 ${out.afterBlue} ${out.carry2}、進倉 ${out.stored2} ${out.s3.stored}、船上的貨 ${out.s3.cargo}）`);
  if (!near(out.lamp2, 0.45, 0.02) || out.beam2) problems.push(`${tag} 進倉兩船以後燈室應該亮 0.45、光束還沒出來（${out.lamp2}、${out.beam2}）`);
  if (out.beforeGreen !== 2 || out.afterGreen !== 3 || out.carry3 !== '綠') problems.push(`${tag} 綠船沒有在小平台接到（平台前 ${out.beforeGreen}、之後 ${out.afterGreen}、${out.carry3}）`);
  if (!near(out.platformY, 1.6)) problems.push(`${tag} 小平台的高度不對（${out.platformY}，應該 1.6）`);
  if (!(out.stairY > 3.2 && out.stairY < 3.9) || !near(out.towerY, 3.26, 0.1)) problems.push(`${tag} 岬角的高度不對（石階頂 ${out.stairY}、燈塔腳下 ${out.towerY}；應該 3.5 和 3.26 上下）`);
  if (out.atTower !== 2) problems.push(`${tag} 還沒送到倉庫，走到燈塔就算進倉了（${out.atTower}）`);
  if (out.stored3 !== 3 || !out.doneRight || out.s4.stored !== '111' || out.s4.cargo !== '000' || out.bundleEnd) problems.push(`${tag} 三船沒有都進倉（${out.stored3}、${out.s4.stored}、船上的貨 ${out.s4.cargo}）`);
  if (out.seen.length !== 4 || out.seen.some((n, i) => n !== i)) problems.push(`${tag} 進倉的船數不是 0→1→2→3（${out.seen.join('→')}）`);
  if (!out.done || !out.powered || out.lamp3 !== 1 || out.beamK !== 1) problems.push(`${tag} 三船進倉以後燈塔沒有全亮（燈室 ${out.lamp3}、光束 ${out.beamK}）`);
  if (out.a1 === out.a2) problems.push(`${tag} 光束沒有在轉（${out.a1} → ${out.a2}）`);
  if (!out.beamSea.shown || !(out.beamSea.opacity > 0.5)) problems.push(`${tag} 光束朝海的時候沒出來（${JSON.stringify(out.beamSea)}）`);
  if (out.beamLand.shown || out.beamLand.opacity > 0.01) problems.push(`${tag} 光束朝陸地的時候沒有淡掉（${JSON.stringify(out.beamLand)}）`);
  if (!near(out.seaY, 0.05) || !near(out.seaOutY, 0)) problems.push(`${tag} 海面的高度不對（海上 ${out.seaY}，應該 0.05；海外面 ${out.seaOutY}，應該 0）`);
  if (!near(out.hillY, 5.85, 0.1) || !near(out.westOutY, 0)) problems.push(`${tag} 山坡的高度不對（山頂 ${out.hillY}，應該 5.85；西邊外面 ${out.westOutY}，應該 0）`);

  // 拍照：燈塔亮了以後，等光束轉到朝海（朝右前方）再拍
  const waitBeam = (lo, hi) => page.evaluate(async ({ id, lo, hi }) => {
    const m = window.__world.stations.byId.get(id).module;
    for (let i = 0; i < 400 && !(m.angle >= lo && m.angle <= hi); i++) await new Promise((r) => setTimeout(r, 50));
    return m.angle;
  }, { id, lo, hi });
  await view(...HIGH);
  await page.waitForTimeout(900);
  out.shotAngle = await waitBeam(290, 325);
  await shot('燈塔亮了', 0);
  await view(L(3.5, 35.5), L(0, 0), 0.22, 14);
  await page.waitForTimeout(700);
  await waitBeam(275, 320);
  await shot('從入口看', 0);
  await view(L(11.5, -11.5), L(13.7, -18.5), 0.05, 11);
  await page.waitForTimeout(700);
  await waitBeam(20, 60);
  await shot('燈塔腳下', 0);
  await view(L(-8.5, 26), L(-14, 2), 0.3, 12);
  await shot('左邊的小村', 900);
  await view(L(-25.5, 12), L(-17, -8), 0.18, 12);
  await shot('西邊的石牆', 900);
  return out;
}
