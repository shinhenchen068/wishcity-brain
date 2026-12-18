// 橋上圖書館的玩法檢查：真的從堤岸的坡道走上去、進長廊從左走到右，
// 數燈有沒有一盞一盞亮、腳有沒有站在樓板上、八盞全亮後有沒有下雨；再從運河走過橋下，確認不會被彈到樓板上。
import { join } from 'node:path';

export async function check({ page, shots, problems, id }) {
  // 先拍一張燈還沒亮的樣子（站在運河口往長廊看）
  await page.evaluate((id) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    const at = s.plot.localToWorld(new V(-2.5, 0, 20)), look = s.plot.localToWorld(new V(0, 0, 0));
    w.player.place({ x: at.x, z: at.z }, look);
    w.player.pitch = 0.16; w.player.dist = 14; w.player.snapCamera();
  }, id);
  await page.waitForTimeout(900);
  await page.screenshot({ path: join(shots, `${id}_玩法_燈亮之前.jpg`), type: 'jpeg', quality: 80 });

  const out = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, V = w.camera.position.constructor;
    const C = Math.cos(32.9 * Math.PI / 180), S = Math.sin(32.9 * Math.PI / 180);
    const toPlot = (mx, mz) => { const dx = mx - 6.07, dz = mz + 1.15; return [dx * C + dz * S, -dx * S + dz * C]; };   // 模型座標 → 建地座標
    const toWorld = (lx, lz) => s.plot.localToWorld(new V(lx, 0, lz));
    const step = async (lx, lz, ms = 70) => {
      const p = toWorld(lx, lz);
      w.player.pos.set(p.x, 0, p.z);
      await new Promise((r) => setTimeout(r, ms));
      return w.player.y;
    };
    const line = async (a, b, each, fn) => {
      const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / each));
      for (let i = 1; i <= n; i++) { const u = i / n; const y = await step(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); if (fn) fn(y, u); }
    };
    const total = m.total, before = m.lit;
    // 平地上橫著走一段：不該亮
    await line([-10, 22], [10, 22], 1);
    await line([10, 22], [-7.4, 18], 1);
    const onGround = m.lit;
    // 左邊堤岸的坡道往上
    let rampY = 0;
    await line([-7.4, 18], [-7.3, 7.5], 0.5, (y) => { rampY = y; });
    const onRamp = m.lit;
    // 進長廊，從左端走到右端（模型座標 z = -1.0 那條線）
    const seen = [m.lit];
    let deckY = 0;
    await line([-7.3, 7.5], toPlot(-1.2, -1.0), 0.4);
    await line(toPlot(-1.2, -1.0), toPlot(14.2, -1.0), 0.35, (y, u) => {
      if (Math.abs(u - 0.5) < 0.03) deckY = y;
      if (seen[seen.length - 1] !== m.lit) seen.push(m.lit);
    });
    for (let i = 0; i < 80 && !(m.done && m.settled); i++) await new Promise((r) => setTimeout(r, 100));
    const after = m.lit, raining = m.raining;
    return { total, before, onGround, onRamp, after, seen, done: m.done, settled: m.settled, raining, rampY: +rampY.toFixed(2), deckY: +deckY.toFixed(2) };
  }, id);

  // 長廊裡面：站在中段往右端看
  await page.evaluate((id) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    const C = Math.cos(32.9 * Math.PI / 180), S = Math.sin(32.9 * Math.PI / 180);
    const toWorld = (mx, mz) => { const dx = mx - 6.07, dz = mz + 1.15; return s.plot.localToWorld(new V(dx * C + dz * S, 0, -dx * S + dz * C)); };
    const at = toWorld(6.4, -1.15), look = toWorld(13, -1.15);
    w.player.place({ x: at.x, z: at.z }, look);
    w.player.pitch = 0.04; w.player.dist = 5; w.player.snapCamera();
  }, id);
  await page.waitForTimeout(1100);
  await page.evaluate(() => window.__world.player.snapCamera());
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(shots, `${id}_玩法_長廊裡.jpg`), type: 'jpeg', quality: 80 });

  // 從右邊堤岸下來，再沿運河從橋下走過去
  const under = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    const toWorld = (lx, lz) => s.plot.localToWorld(new V(lx, 0, lz));
    const step = async (lx, lz, ms = 70) => { const p = toWorld(lx, lz); w.player.pos.set(p.x, 0, p.z); await new Promise((r) => setTimeout(r, ms)); return w.player.y; };
    const line = async (a, b, each, fn) => { const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / each)); for (let i = 1; i <= n; i++) { const u = i / n; const y = await step(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); if (fn) fn(y); } };
    await line([7, -4], [8, 6], 0.5);
    await line([8, 6], [8, 19], 0.5);
    await line([8, 19], [0, 17], 0.5);
    await new Promise((r) => setTimeout(r, 500));
    let underY = 0;
    await line([0, 17], [0, -12], 0.5, (y) => { underY = Math.max(underY, y); });
    const at = toWorld(-2.5, 20), look = toWorld(0, 0);
    w.player.place({ x: at.x, z: at.z }, look);
    w.player.pitch = 0.16; w.player.dist = 14; w.player.snapCamera();
    await new Promise((r) => setTimeout(r, 1200));
    return +underY.toFixed(2);
  }, id);
  out.underY = under;

  if (out.total !== 8) problems.push(`[圖書館] 燈的數目是 ${out.total}，不是 8`);
  if (out.before !== 0 || out.onGround !== 0 || out.onRamp !== 0) problems.push(`[圖書館] 還沒進長廊就亮了 ${Math.max(out.before, out.onGround, out.onRamp)} 盞`);
  if (out.after !== out.total) problems.push(`[圖書館] 從左走到右只亮了 ${out.after} / ${out.total} 盞`);
  if (out.seen.length < 4) problems.push(`[圖書館] 燈不是一盞一盞亮的（看到的盞數變化：${out.seen.join('→')}）`);
  if (!out.done || !out.raining) problems.push('[圖書館] 八盞全亮了卻沒有下雨');
  if (!out.settled) problems.push('[圖書館] 等了 8 秒燈還沒亮到位');
  if (Math.abs(out.rampY - 1.9) > 0.2) problems.push(`[圖書館] 走上堤岸的高度不對（${out.rampY}，應該是 1.9）`);
  if (Math.abs(out.deckY - 1.9) > 0.2) problems.push(`[圖書館] 站在長廊中段的高度不對（${out.deckY}，應該是 1.9）`);
  if (out.underY > 0.4) problems.push(`[圖書館] 從橋下走過去時被彈到樓板上（最高 ${out.underY}）`);
  await page.screenshot({ path: join(shots, `${id}_玩法_全亮下雨.jpg`), type: 'jpeg', quality: 80 });
  return out;
}
