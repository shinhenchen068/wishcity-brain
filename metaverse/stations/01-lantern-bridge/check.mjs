// 燈橋的玩法檢查：真的從橋頭走到對岸，數燈籠有沒有一盞一盞亮、腳有沒有跟著橋面拱起來。
import { join } from 'node:path';

export async function check({ page, shots, problems, id }) {
  const out = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module;
    const toWorld = (lx, lz) => s.plot.localToWorld(new (w.camera.position.constructor)(lx, 0, lz));
    const total = m.lanterns.length;
    const before = m.lit;
    let maxY = 0;
    // 建地座標：橋頭在 z=+7.5，對岸在 z=-16.5；沿橋中線每 0.5 公尺站一下
    for (let z = 9; z >= -18; z -= 0.5) {
      const p = toWorld(0.5, z);
      w.player.pos.set(p.x, 0, p.z);
      await new Promise((r) => setTimeout(r, 60));
      maxY = Math.max(maxY, w.player.y);
    }
    const mid = toWorld(0.5, -4.5);
    w.player.place({ x: mid.x, z: mid.z }, s.center);
    w.player.yaw += 0.9; w.player.pitch = 0.3; w.player.dist = 15; w.player.snapCamera();
    await new Promise((r) => setTimeout(r, 900));
    return { total, before, after: m.lit, maxY: +maxY.toFixed(2) };
  }, id);
  if (out.total !== 22) problems.push(`[燈橋] 拆出來的燈籠是 ${out.total} 盞，不是 22`);
  if (out.after !== out.total) problems.push(`[燈橋] 走完整座橋只亮了 ${out.after} / ${out.total}`);
  if (out.before !== 0) problems.push(`[燈橋] 還沒上橋就已經亮了 ${out.before} 盞`);
  if (out.maxY < 1.6) problems.push(`[燈橋] 走在橋上腳沒有拱起來（最高 ${out.maxY}）`);
  await page.screenshot({ path: join(shots, `${id}_玩法_全亮.jpg`), type: 'jpeg', quality: 80 });
  return out;
}
