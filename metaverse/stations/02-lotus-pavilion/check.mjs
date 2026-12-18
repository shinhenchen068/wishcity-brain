// 蓮花太陽能亭的玩法檢查：真的從岸邊過石拱橋走上甲板、繞亭子一圈，
// 數花瓣有沒有一片一片打開、腳有沒有跟著橋面拱起來。
import { join } from 'node:path';

export async function check({ page, shots, problems, id }) {
  // 先拍一張還沒開的樣子
  await page.evaluate((id) => {
    const w = window.__world, s = w.stations.byId.get(id);
    const at = s.plot.localToWorld(new (w.camera.position.constructor)(-7, 0, 20));
    const look = s.plot.localToWorld(new (w.camera.position.constructor)(0, 0, -5));
    w.player.place({ x: at.x, z: at.z }, look);
    w.player.pitch = 0.24; w.player.dist = 13; w.player.snapCamera();
  }, id);
  await page.waitForTimeout(900);
  await page.screenshot({ path: join(shots, `${id}_玩法_開之前.jpg`), type: 'jpeg', quality: 80 });

  const out = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module;
    const V = w.camera.position.constructor;
    const toWorld = (lx, lz) => s.plot.localToWorld(new V(lx, 0, lz));
    const step = async (lx, lz) => {
      const p = toWorld(lx, lz);
      w.player.pos.set(p.x, 0, p.z);
      await new Promise((r) => setTimeout(r, 60));
      return w.player.y;
    };
    const total = m.petals.length;
    const before = m.opened;
    // 岸上繞池邊走一段：這時候不該有花瓣打開
    for (let i = 0; i <= 10; i++) await step(-12.4 * (i / 10), 21.5 - 15.3 * (i / 10));
    const onShore = m.opened;
    // 過橋（建地座標 = 模型座標的 z 減 5）：岸 (-10.89, 4.31) → 平台 (-7.15, -3.1)
    let bridgeMaxY = 0;
    for (let i = 0; i <= 16; i++) {
      const u = i / 16;
      bridgeMaxY = Math.max(bridgeMaxY, await step(-10.89 + 3.74 * u, 4.31 - 7.41 * u));
    }
    // 繞甲板一圈（半徑 5.2）
    let deckY = 0;
    for (let a = 0; a <= 360; a += 6) {
      const r = (a + 195) * Math.PI / 180;
      deckY = await step(Math.sin(r) * 5.2, -5 + Math.cos(r) * 5.2);
    }
    const after = m.opened;
    // 等花瓣轉完
    for (let i = 0; i < 80 && !m.settled; i++) await new Promise((r) => setTimeout(r, 100));
    const at = toWorld(-9, 17), look = toWorld(0, -5);
    w.player.place({ x: at.x, z: at.z }, look);
    w.player.pitch = 0.3; w.player.dist = 15; w.player.snapCamera();
    await new Promise((r) => setTimeout(r, 900));
    return { total, before, onShore, after, settled: m.settled, bridgeMaxY: +bridgeMaxY.toFixed(2), deckY: +deckY.toFixed(2) };
  }, id);
  if (out.total !== 8) problems.push(`[蓮花亭] 找到的花瓣是 ${out.total} 片，不是 8`);
  if (out.before !== 0 || out.onShore !== 0) problems.push(`[蓮花亭] 還沒上甲板就開了 ${Math.max(out.before, out.onShore)} 片`);
  if (out.after !== out.total) problems.push(`[蓮花亭] 繞甲板一圈只開了 ${out.after} / ${out.total}`);
  if (!out.settled) problems.push('[蓮花亭] 花瓣等了 8 秒還沒轉到位');
  if (out.bridgeMaxY < 1.4) problems.push(`[蓮花亭] 過橋時腳沒有拱起來（最高 ${out.bridgeMaxY}）`);
  if (Math.abs(out.deckY - 0.77) > 0.15) problems.push(`[蓮花亭] 站在甲板上的高度不對（${out.deckY}）`);
  await page.screenshot({ path: join(shots, `${id}_玩法_全開.jpg`), type: 'jpeg', quality: 80 });
  return out;
}
