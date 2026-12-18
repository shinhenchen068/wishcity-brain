// 零碳車站的玩法檢查：真的走坡道上月台、爬樓梯、沿天橋跨過軌道走到盡頭，
// 數樹狀柱有沒有一根一根亮、腳有沒有站在橋面上、走到盡頭有沒有通電；
// 再從橋下的月台走過去，確認不會被彈到橋上；順便量軌道和對面月台的高度。
import { join } from 'node:path';

export async function check({ page, shots, problems, id }) {
  const view = (from, to, pitch, dist) => page.evaluate(({ id, from, to, pitch, dist }) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    const a = s.plot.localToWorld(new V(from[0], 0, from[1])), b = s.plot.localToWorld(new V(to[0], 0, to[1]));
    w.player.place({ x: a.x, z: a.z }, b);
    w.player.pitch = pitch; w.player.dist = dist; w.player.snapCamera();
  }, { id, from, to, pitch, dist });

  // 先拍一張還沒通電的樣子（站在坡道前面往裡看）
  await view([-2, 54], [-1, 14], 0.14, 13);
  await page.waitForTimeout(900);
  await page.screenshot({ path: join(shots, `${id}_玩法_通電之前.jpg`), type: 'jpeg', quality: 80 });

  // 這一站面多，無頭瀏覽器一格要算一秒多。走路那一段先把畫面縮小，拍照前再放回來。
  const full = page.viewportSize();
  await page.setViewportSize({ width: 400, height: 225 });

  const out = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, V = w.camera.position.constructor;
    const O = m.origin, toPlot = (mx, mz) => [mx - O.x, mz - O.z];   // 模型座標 → 建地座標
    const step = async (lx, lz, ms = 70) => {
      const p = s.plot.localToWorld(new V(lx, 0, lz));
      w.player.pos.set(p.x, 0, p.z);
      await new Promise((r) => setTimeout(r, ms));
      return w.player.y;
    };
    let here = null;
    const go = async (to, each, fn) => {
      const a = here || to, n = Math.max(1, Math.round(Math.hypot(to[0] - a[0], to[1] - a[1]) / each));
      for (let i = 1; i <= n; i++) { const u = i / n; const lx = a[0] + (to[0] - a[0]) * u, lz = a[1] + (to[1] - a[1]) * u; const y = await step(lx, lz); if (fn) fn(y, lx, lz); }
      here = to;
    };
    const total = m.total, before = m.lit;
    // 平地上橫著走：不該亮
    here = [-12, 62]; await step(-12, 62); await go([10, 62], 2); await go([0, 57], 2);
    const onGround = m.lit;
    // 坡道上月台
    let rampY = 0;
    await go([-2, 48], 0.9, (y) => { rampY = y; });
    // 沿月台走到樓梯口
    await go(toPlot(m.stair.bx - 0.05, m.stair.bz + 0.8), 1.2);
    const platformY = w.player.y, atStairs = m.lit;
    // 爬樓梯
    let stairMid = 0;
    await go(toPlot(m.stair.tx, m.stair.tz + 0.15), 0.45, (y, lx, lz) => { if (Math.abs(lz - toPlot(0, (m.stair.bz + m.stair.tz) / 2)[1]) < 0.3) stairMid = y; });
    const stairTop = w.player.y;
    // 沿天橋中線走到盡頭（第 18 點在樓梯口旁邊）
    const seen = [m.lit];
    let overTrack = 0, wasOn = true;
    for (let i = 18; i < m.deck.length; i++) {
      await go(toPlot(m.deck[i][0], m.deck[i][1]), 0.9, (y) => {
        if (!m.onBridge) wasOn = false;
        if (seen[seen.length - 1] !== m.lit) seen.push(m.lit);
      });
      if (Math.abs(m.deck[i][0] - 7.56) < 0.01) overTrack = w.player.y;
    }
    const deckEndY = w.player.y;
    for (let i = 0; i < 90 && !(m.done && m.settled); i++) await new Promise((r) => setTimeout(r, 100));
    return { total, before, onGround, atStairs, after: m.lit, seen, done: m.done, powered: m.powered, settled: m.settled, wasOn,
      rampY: +rampY.toFixed(2), platformY: +platformY.toFixed(2), stairMid: +stairMid.toFixed(2), stairTop: +stairTop.toFixed(2), overTrack: +overTrack.toFixed(2), deckEndY: +deckEndY.toFixed(2) };
  }, id);

  await page.setViewportSize(full);
  // 站在天橋盡頭回頭看雨棚（不搬人，只轉鏡頭：一搬人就會落回下層）
  await page.evaluate((id) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    const t = s.plot.localToWorld(new V(-2, 0, 16));
    w.player.yaw = Math.atan2(w.player.pos.x - t.x, w.player.pos.z - t.z);
    w.player.pitch = 0.2; w.player.dist = 9; w.player.snapCamera();
  }, id);
  await page.waitForTimeout(1200);
  await page.evaluate(() => window.__world.player.snapCamera());
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(shots, `${id}_玩法_天橋盡頭.jpg`), type: 'jpeg', quality: 80 });

  await page.setViewportSize({ width: 400, height: 225 });
  const more = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, V = w.camera.position.constructor;
    const O = m.origin, toPlot = (mx, mz) => [mx - O.x, mz - O.z];
    const step = async (lx, lz, ms = 70) => { const p = s.plot.localToWorld(new V(lx, 0, lz)); w.player.pos.set(p.x, 0, p.z); await new Promise((r) => setTimeout(r, ms)); return w.player.y; };
    const line = async (a, b, each, fn) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / each)); for (let i = 1; i <= n; i++) { const u = i / n; const y = await step(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); if (fn) fn(y); } };
    // 走出橋的盡頭：落到對面月台
    const end = m.deck[m.deck.length - 1];
    await line(toPlot(end[0], end[1]), toPlot(end[0] + 2.4, end[1] - 0.8), 0.4);
    await new Promise((r) => setTimeout(r, 300));
    const dropY = w.player.y;
    // 從橋下的月台走過去
    let underY = 0;
    await step(...toPlot(-8, -20)); await new Promise((r) => setTimeout(r, 200));
    await line(toPlot(-8, -20), toPlot(-1.5, -50), 1, (y) => { underY = Math.max(underY, y); });
    // 樓梯旁邊橫著穿過樓梯中段
    let sideY = 0;
    await step(...toPlot(-18, -27)); await new Promise((r) => setTimeout(r, 200));
    await line(toPlot(-18, -27), toPlot(-7, -27), 0.6, (y) => { sideY = Math.max(sideY, y); });
    // 軌道上
    await step(...toPlot(7, -40)); await new Promise((r) => setTimeout(r, 300));
    const trackY = w.player.y;
    return { dropY: +dropY.toFixed(2), underY: +underY.toFixed(2), sideY: +sideY.toFixed(2), trackY: +trackY.toFixed(2) };
  }, id);
  Object.assign(out, more);
  await page.setViewportSize(full);

  if (out.total !== 6) problems.push(`[車站] 樹狀柱的數目是 ${out.total}，不是 6`);
  if (out.before !== 0 || out.onGround !== 0) problems.push(`[車站] 還沒上月台就亮了 ${Math.max(out.before, out.onGround)} 根`);
  if (Math.abs(out.rampY - 0.9) > 0.15 || Math.abs(out.platformY - 0.9) > 0.1) problems.push(`[車站] 月台的高度不對（坡道頂 ${out.rampY}、月台 ${out.platformY}，應該是 0.9）`);
  if (!(out.stairMid > 2.2 && out.stairMid < 4.2)) problems.push(`[車站] 樓梯中段的高度不對（${out.stairMid}）`);
  if (Math.abs(out.stairTop - 5.5) > 0.3) problems.push(`[車站] 樓梯頂的高度不對（${out.stairTop}，應該接近 5.5）`);
  if (Math.abs(out.overTrack - 5.5) > 0.1 || Math.abs(out.deckEndY - 5.5) > 0.1 || !out.wasOn) problems.push(`[車站] 走在天橋上的高度不對（軌道上方 ${out.overTrack}、盡頭 ${out.deckEndY}，應該是 5.5）`);
  if (out.seen.length < 4) problems.push(`[車站] 樹狀柱不是一根一根亮的（看到的根數變化：${out.seen.join('→')}）`);
  if (out.after !== out.total || !out.done || !out.powered) problems.push(`[車站] 走到天橋盡頭沒有通電（亮了 ${out.after} / ${out.total} 根）`);
  if (!out.settled) problems.push('[車站] 等了 9 秒燈還沒亮到位');
  if (Math.abs(out.dropY - 1.3) > 0.1) problems.push(`[車站] 走出橋的盡頭沒有落在對面月台（${out.dropY}，應該是 1.3）`);
  if (out.underY > 1.0) problems.push(`[車站] 從橋下走過去被彈到橋上（最高 ${out.underY}）`);
  if (out.sideY > 1.6) problems.push(`[車站] 從樓梯旁邊穿過去被彈到樓梯上面（最高 ${out.sideY}）`);
  if (Math.abs(out.trackY - 0.6) > 0.1) problems.push(`[車站] 軌道上的高度不對（${out.trackY}，應該是 0.6）`);

  await view([-2, 54], [-1, 14], 0.14, 13);
  await page.waitForTimeout(1300);
  await page.screenshot({ path: join(shots, `${id}_玩法_通電之後.jpg`), type: 'jpeg', quality: 80 });
  return out;
}
