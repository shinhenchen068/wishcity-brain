// 風光燈塔的玩法檢查：真的從金色光圈走上岩脊、沿步道一路走到圓廳門口，
// 數太陽能板有沒有一排一排亮、腳有沒有跟著步道爬上去、最後燈有沒有點著。
import { join } from 'node:path';

export async function check({ page, shots, problems, id }) {
  // 先拍一張還沒點燈的樣子（站在步道口往上看）
  await page.evaluate((id) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    const at = s.plot.localToWorld(new V(3, 0, 46)), look = s.plot.localToWorld(new V(-6, 0, -9));
    w.player.place({ x: at.x, z: at.z }, look);
    w.player.pitch = -0.1; w.player.dist = 16; w.player.snapCamera();
  }, id);
  await page.waitForTimeout(900);
  await page.screenshot({ path: join(shots, `${id}_玩法_點燈之前.jpg`), type: 'jpeg', quality: 80 });

  const out = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, V = w.camera.position.constructor;
    const toWorld = (lx, lz) => s.plot.localToWorld(new V(lx, 0, lz));
    const step = async (lx, lz, ms = 70) => {
      const p = toWorld(lx, lz);
      w.player.pos.set(p.x, 0, p.z);
      await new Promise((r) => setTimeout(r, ms));
      return w.player.y;
    };
    const total = m.total, before = m.rows;
    const waterBefore = m.water;
    // 在平地上、光圈附近橫著走一段：這時候不該亮
    for (let i = 0; i <= 10; i++) await step(-12 + 24 * (i / 10), 43.5);
    const onGround = m.rows;
    // 步道中心線（模型座標 [z, x]）→ 建地座標要各減 (9, 6)。從最下面走到門口。
    const PATH = [[44, 1.9], [41, 1.4], [37, 2.3], [33, 3.6], [29, 4.5], [25, 4.9], [21, 4.8], [17, 4.3], [13, 3.5], [11, 2.9], [8, 1.0], [6, 0.6], [5.2, 0.4]];
    const seen = [];
    let midY = 0, maxY = 0;
    for (let k = 1; k < PATH.length; k++) {
      const [z0, x0] = PATH[k - 1], [z1, x1] = PATH[k];
      const n = Math.max(2, Math.round(Math.abs(z1 - z0) / 0.5));
      for (let i = 1; i <= n; i++) {
        const u = i / n, z = z0 + (z1 - z0) * u, x = x0 + (x1 - x0) * u;
        const y = await step(x - 6, z - 9);
        maxY = Math.max(maxY, y);
        if (Math.abs(z - 25) < 0.3) midY = y;
        if (seen[seen.length - 1] !== m.rows) seen.push(m.rows);
      }
    }
    // 站在門口等燈點起來
    let doorY = 0;
    for (let i = 0; i < 80 && !(m.lit && m.settled); i++) doorY = await step(0.4 - 6, 5.2 - 9, 100);
    doorY = await step(0.4 - 6, 5.2 - 9, 100);
    const after = m.rows;
    const at = toWorld(12, 44), look = toWorld(-6, -9);
    w.player.place({ x: at.x, z: at.z }, look);
    w.player.pitch = -0.1; w.player.dist = 20; w.player.snapCamera();
    await new Promise((r) => setTimeout(r, 1200));
    return { total, before, onGround, after, seen, lit: m.lit, settled: m.settled, waterBefore, water: m.water, midY: +midY.toFixed(2), maxY: +maxY.toFixed(2), doorY: +doorY.toFixed(2) };
  }, id);
  if (out.total !== 10) problems.push(`[燈塔] 太陽能板排數是 ${out.total}，不是 10`);
  if (out.before !== 0 || out.onGround !== 0) problems.push(`[燈塔] 還沒上步道就亮了 ${Math.max(out.before, out.onGround)} 排`);
  if (out.after !== out.total) problems.push(`[燈塔] 走到門口只亮了 ${out.after} / ${out.total} 排`);
  if (out.seen.length < 6) problems.push(`[燈塔] 太陽能板不是一排一排亮的（看到的排數變化：${out.seen.join('→')}）`);
  if (!out.lit) problems.push('[燈塔] 十排全亮了燈卻沒點著');
  if (!out.settled) problems.push('[燈塔] 等了 8 秒燈還沒亮到位');
  if (out.water?.type !== 'MeshLambertMaterial') problems.push(`[燈塔] 海面還是會反光的材質（${out.water?.type}）`);
  if (!(out.waterBefore?.hall > 0.2 && out.waterBefore?.hall < 0.4 && out.waterBefore?.lamp === 0)) problems.push(`[燈塔] 主燈沒點的時候，海上應該只有圓廳那一片燈影（圓廳 ${out.waterBefore?.hall}、主燈 ${out.waterBefore?.lamp}）`);
  if (!(out.water?.lamp > 0.3 && out.water?.hall > 0.45)) problems.push(`[燈塔] 主燈點了，海上的燈影沒有變亮（圓廳 ${out.water?.hall}、主燈 ${out.water?.lamp}）`);
  if (out.midY < 0.8 || out.midY > 2.2) problems.push(`[燈塔] 走在步道中段的高度不對（${out.midY}，應該在 1.4 上下）`);
  if (Math.abs(out.doorY - 3) > 0.25) problems.push(`[燈塔] 站在圓廳門口的高度不對（${out.doorY}，應該是 3）`);
  await page.screenshot({ path: join(shots, `${id}_玩法_點燈之後.jpg`), type: 'jpeg', quality: 80 });

  // 從海的東邊高處往燈塔看：圓廳的燈影應該落在海上（主燈太高，倒影落在海外面，這個角度看不到）
  out.seaView = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    // 人站在海的東邊、臉朝西南：鏡頭在東北邊的高處，「鏡頭 → 燈塔」這條線從人的北邊過，燈影不會被光子自己蓋住
    const at = s.plot.localToWorld(new V(20, 0, -5)), look = s.plot.localToWorld(new V(-6, 0, -30));
    w.player.place({ x: at.x, z: at.z }, look);
    w.player.pitch = 0.6; w.player.dist = 30; w.player.snapCamera();
    await new Promise((r) => setTimeout(r, 1200));
    return s.module.water.glints;
  }, id);
  if (!(out.seaView?.length >= 1)) problems.push('[燈塔] 從海的東邊高處看，海上一片燈影都沒有');
  await page.screenshot({ path: join(shots, `${id}_玩法_從海上看燈影.jpg`), type: 'jpeg', quality: 80 });
  return out;
}
