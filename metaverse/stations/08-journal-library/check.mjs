// 願城日誌圖書館的玩法檢查：空手走到書桌（不該有事）、走小路上踏步到門前平台（量高度、撿第一本）、
// 到尖拱窗前再撿一本，兩本先送回書桌（放回 2、亮兩盞提燈）、繞屋子一圈把剩下四本撿齊、送回書桌（放回 6、燈全亮）。
import { join } from 'node:path';

const ROT = -45 * Math.PI / 180, ORIGIN = [5.8, 8.0];
const L = (mx, mz) => { const x = mx - ORIGIN[0], z = mz - ORIGIN[1]; return [x * Math.cos(ROT) + z * Math.sin(ROT), -x * Math.sin(ROT) + z * Math.cos(ROT)]; };   // 模型座標 → 建地座標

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
  const HERO = [[1.4, 15.5], L(1.5, -3), 0.04, 9];   // 站在小路上往圖書館看（接近原圖的鏡位）

  await view(...HERO);
  await shot('還書之前', 700);

  await page.evaluate((id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, V = w.camera.position.constructor;
    const T = window.__ph = { here: null, seen: [m.returned] };
    T.watch = setInterval(() => { if (T.seen[T.seen.length - 1] !== m.returned) T.seen.push(m.returned); }, 30);
    T.step = async (lx, lz, ms = 70) => {
      const p = s.plot.localToWorld(new V(lx, 0, lz));
      w.player.pos.set(p.x, 0, p.z);
      await new Promise((r) => setTimeout(r, ms));
      return w.player.y;
    };
    // 走到模型座標的 (mx, mz)
    T.go = async (mx, mz, each = 0.8) => {
      const to = m.local(mx, mz), a = T.here || to, n = Math.max(1, Math.round(Math.hypot(to[0] - a[0], to[1] - a[1]) / each));
      for (let i = 1; i <= n; i++) { const u = i / n; await T.step(a[0] + (to[0] - a[0]) * u, a[1] + (to[1] - a[1]) * u); }
      T.here = to;
    };
    T.settle = async (ms = 300) => { for (let i = 0; i < 80 && m.busy; i++) await new Promise((r) => setTimeout(r, 50)); await new Promise((r) => setTimeout(r, ms)); };
    T.y = () => +w.player.y.toFixed(2);
    T.desk = () => T.go(m.desk[0] + 0.4, m.desk[2] + 1.3, 0.6);       // 站在書桌靠小路那一側
  }, id);

  // 走路那一段把畫面縮小（無頭瀏覽器算圖慢），拍照前再放回來
  const full = page.viewportSize();
  const small = () => page.setViewportSize({ width: 400, height: 225 });
  await small();

  const first = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = { total: m.total, parts: m.nookParts, before: m.returned, beforeLit: m.lit };
    // 從小路盡頭（金色光圈那邊）出發，空手走到書桌：不該有事
    await T.go(20.5, 20); await T.go(13.5, 16);
    await T.desk(); await T.settle(250);
    out.emptyDesk = m.returned + m.carried; out.paveY = T.y();
    // 回小路，走到門口：地面 → 踏步 → 平台（平台上那本書會被撿起來）
    await T.go(9, 10); await T.go(6, 4.2); await T.go(0.25, 3.4); await T.settle(250);
    out.groundY = T.y(); out.beforePick = m.carried;
    await T.go(0.25, 1.68, 0.3); await T.settle(250); out.stepsMid = T.y();
    await T.go(0.25, 0.9, 0.3); await T.settle(250); out.platformY = T.y();
    out.afterA = m.carried;
    // 左前小間尖拱窗前那一本
    await T.go(-2, 2.9); await T.go(-4.25, 2.7); await T.settle(200);
    out.afterB = m.carried;
    return out;
  }, id);

  await page.setViewportSize(full);
  // 帶著兩本書站在左前小間的尖拱窗前（不搬人，只轉鏡頭：往圖書館看）
  await page.evaluate(({ id, t }) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    const p = s.plot.localToWorld(new V(t[0], 0, t[1]));
    w.player.yaw = Math.atan2(w.player.pos.x - p.x, w.player.pos.z - p.z);
    w.player.pitch = 0.12; w.player.dist = 7; w.player.snapCamera();
  }, { id, t: L(-1.5, -4) });
  await shot('帶著書');
  await small();

  const rest = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = { path: [] };
    const note = (what) => out.path.push(`${what}:帶${m.carried}/回${m.returned}/燈${m.lit}`);
    note('撿了平台上和尖拱窗前的');
    // 先把兩本送回書桌
    await T.go(-2.5, 8); await T.go(0.5, 12.5); await T.desk(); await T.settle(500); note('第一次回書桌');
    out.partReturned = m.returned; out.partCarried = m.carried; out.partLit = m.lit;
    // 繞屋子一圈：左邊 → 屋後 → 凸窗外 → 斜牆拱窗前
    await T.go(-6, 12); await T.go(-9, 4); await T.go(-8.2, -1.2); await T.settle(200); note('屋子左邊');
    await T.go(-8, -9); await T.go(0, -8.9); await T.settle(200); note('屋後');
    await T.go(9, -9); await T.go(8.9, -6.2); await T.settle(200); note('凸窗外');
    await T.go(8.6, -2.2); await T.go(6.3, -0.2); await T.settle(200); note('斜牆拱窗前');
    out.carriedAll = m.carried;
    // 送回書桌
    await T.go(7, 6); await T.go(5, 12.5); await T.desk(); await T.settle(600); note('第二次回書桌');
    for (let i = 0; i < 90 && !(m.done && m.settled); i++) await new Promise((r) => setTimeout(r, 100));
    clearInterval(T.watch);
    if (T.seen[T.seen.length - 1] !== m.returned) T.seen.push(m.returned);
    Object.assign(out, { after: m.returned, done: m.done, powered: m.powered, settled: m.settled, left: m.carried, lit: m.lit, state: m.state, seen: T.seen });
    return out;
  }, id);

  await page.setViewportSize(full);

  const out = { ...first, ...rest };
  if (out.total !== 6) problems.push(`[日誌圖書館] 書的數目是 ${out.total}，不是 6`);
  if (out.parts !== 9) problems.push(`[日誌圖書館] 戶外書桌那一組找到 ${out.parts} 個零件，應該 9 個（沒找齊就沒有縮到）`);
  if (out.before !== 0 || out.beforeLit !== 0 || out.emptyDesk !== 0) problems.push(`[日誌圖書館] 還沒撿書就有動靜（開始放回 ${out.before}、亮 ${out.beforeLit}、空手到書桌 ${out.emptyDesk}）`);
  if (Math.abs(out.paveY - 0.1) > 0.04) problems.push(`[日誌圖書館] 圓形鋪地的高度不對（${out.paveY}，應該 0.1）`);
  if (Math.abs(out.groundY) > 0.05) problems.push(`[日誌圖書館] 踏步前面的地面高度不對（${out.groundY}）`);
  if (!(out.stepsMid > 0.1 && out.stepsMid < 0.45)) problems.push(`[日誌圖書館] 踏步中段的高度不對（${out.stepsMid}）`);
  if (Math.abs(out.platformY - 0.5) > 0.05) problems.push(`[日誌圖書館] 門前平台的高度不對（${out.platformY}，應該 0.5）`);
  if (out.beforePick !== 0 || out.afterA !== 1) problems.push(`[日誌圖書館] 平台上那本書沒有在走上去的時候撿到（上去前 ${out.beforePick}、上去後 ${out.afterA}）`);
  if (out.afterB !== 2) problems.push(`[日誌圖書館] 撿了兩本，身上卻是 ${out.afterB} 本`);
  if (out.partReturned !== 2 || out.partCarried !== 0 || out.partLit !== 2) problems.push(`[日誌圖書館] 第一次回書桌不對（放回 ${out.partReturned}、身上 ${out.partCarried}、亮 ${out.partLit} 盞；${out.path.join(' → ')}）`);
  if (out.carriedAll !== 4) problems.push(`[日誌圖書館] 繞屋子一圈應該撿到 4 本，實際 ${out.carriedAll}（${out.path.join(' → ')}）`);
  if (out.seen.length !== 7 || out.seen.some((n, i) => n !== i)) problems.push(`[日誌圖書館] 書不是一本一本放回去的（放回的本數變化：${out.seen.join('→')}）`);
  if (out.after !== 6 || !out.done || !out.powered || out.lit !== 8) problems.push(`[日誌圖書館] 六本沒有放完或燈沒有全亮（放回 ${out.after} / 6、亮 ${out.lit} / 8 盞；${out.path.join(' → ')}）`);
  if (!out.settled) problems.push('[日誌圖書館] 等了 9 秒燈還沒亮到位');
  if (out.left !== 0) problems.push(`[日誌圖書館] 放完以後身上還有 ${out.left} 本`);

  // 書桌近看：六本書疊在桌上
  const d = L(2.49, 14.59);
  await view([d[0] + 3.6, d[1] + 1.2], d, 0.5, 5);
  await shot('書桌', 900);
  await view(...HERO);
  await shot('全亮之後', 1300);
  return out;
}
