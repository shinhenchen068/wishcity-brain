// 願城風車農場的玩法檢查：從河口走進去（量河面、土坡、石橋、山頂的高度）、沿土路上山、
// 先在大風車門口外面停一下（不該醒）、再一座一座走到門口（醒一座、葉片真的繞著輪軸轉、窗亮），三座都醒了以後風紋和屋子的窗到位。
import { join } from 'node:path';

const ORIGIN = [0, 30];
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
  const HERO = [L(6, 69), L(-3, 0), 0.2, 30];        // 站在河口往山上看（原圖的鏡位在正前方高處）

  await view(...HERO);
  await shot('風停的時候', 700);

  await page.evaluate((id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, V = w.camera.position.constructor;
    const T = window.__ph = { here: null, seen: [m.awake] };
    T.watch = setInterval(() => { if (T.seen[T.seen.length - 1] !== m.awake) T.seen.push(m.awake); }, 30);
    T.step = async (lx, lz, ms = 60) => {
      const p = s.plot.localToWorld(new V(lx, 0, lz));
      w.player.pos.set(p.x, 0, p.z);
      await new Promise((r) => setTimeout(r, ms));
      return w.player.y;
    };
    // 走到模型座標的 (mx, mz)
    T.go = async (mx, mz, each = 1.6) => {
      const to = m.local(mx, mz), a = T.here || to, n = Math.max(1, Math.round(Math.hypot(to[0] - a[0], to[1] - a[1]) / each));
      for (let i = 1; i <= n; i++) { const u = i / n; await T.step(a[0] + (to[0] - a[0]) * u, a[1] + (to[1] - a[1]) * u); }
      T.here = to;
    };
    T.wait = (ms) => new Promise((r) => setTimeout(r, ms));
    T.settle = async (ms = 300) => { for (let i = 0; i < 160 && m.busy; i++) await T.wait(50); await T.wait(ms); };
    T.y = () => +w.player.y.toFixed(2);
    T.blade = (i) => m.bladeInfo(i);
  }, id);

  // 走路那一段把畫面縮小（無頭瀏覽器算圖慢），拍照前再放回來
  const full = page.viewportSize();
  const small = () => page.setViewportSize({ width: 400, height: 225 });
  await small();

  const first = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = { total: m.total, parts: m.parts, windowParts: m.windowParts, bankTris: m.bankTris, before: m.awake };
    out.still = [0, 1, 2].map((i) => T.blade(i));
    // 光圈 → 河口 → 右岸 → 土路 → 石橋
    await T.go(0, 71.5); out.entryY = T.y();
    await T.go(6, 63); await T.wait(150); out.riverY = T.y();
    await T.go(20, 66); await T.go(31.5, 60); await T.wait(150); out.roadY = T.y();
    await T.go(26.5, 56); await T.go(19.5, 51.5); await T.wait(150); out.bridgeY = T.y();
    await T.go(12.5, 47);
    // 沿土路上山
    for (const [x, z] of [[15, 42], [21, 38], [27, 33], [25, 28], [16, 24], [8, 20], [5, 16], [0, 12], [-10, 8], [-13.5, 3]]) await T.go(x, z);
    await T.wait(150); out.topY = T.y(); out.onTheWay = m.awake;
    // 大風車門口外面 6 m：還不該醒
    await T.go(-5.9, 8); await T.wait(200); out.nearMiss = m.awake;
    // 走到大風車門口
    await T.go(-5.9, 2.2, 0.6); await T.wait(300); out.afterMid = m.awake;
    out.midSpin0 = T.blade(1);
    await T.settle(600);
    out.midSpin1 = T.blade(1); await T.wait(700); out.midSpin2 = T.blade(1);
    out.midState = m.state; out.windAfterOne = +m.wind.toFixed(2);
    return out;
  }, id);

  await page.setViewportSize(full);
  // 站在大風車門口往上看葉片（不搬人，只轉鏡頭）
  await page.evaluate(({ id, t }) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    const p = s.plot.localToWorld(new V(t[0], 0, t[1]));
    w.player.yaw = Math.atan2(w.player.pos.x - p.x, w.player.pos.z - p.z);
    w.player.pitch = -0.1; w.player.dist = 17; w.player.snapCamera();
  }, { id, t: L(-6.9, -3) });
  await shot('叫醒大風車');
  await small();

  const rest = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = { path: [] };
    const note = (what) => out.path.push(`${what}:醒${m.awake}`);
    note('大風車');
    await T.go(-14, 2); await T.go(-22.06, -1.6, 0.6); await T.wait(300); note('左風車'); out.afterLeft = m.awake;
    await T.go(-10, 4); await T.go(8, 2); await T.go(16.65, -2.8, 0.6); await T.wait(300); note('右風車'); out.afterRight = m.awake;
    await T.settle(400);
    for (let i = 0; i < 90 && !m.powered; i++) await T.wait(100);
    clearInterval(T.watch);
    if (T.seen[T.seen.length - 1] !== m.awake) T.seen.push(m.awake);
    out.spin = [0, 1, 2].map((i) => T.blade(i)); await T.wait(600); out.spin2 = [0, 1, 2].map((i) => T.blade(i));
    // 後山的土坡：山頂邊緣外面 4 m、再外面 14 m
    await T.go(0, -4); await T.go(0, -12); await T.wait(150); out.bankY = T.y();
    await T.go(0, -22); await T.wait(150); out.outsideY = T.y();
    Object.assign(out, { after: m.awake, done: m.done, powered: m.powered, wind: +m.wind.toFixed(2), state: m.state, seen: T.seen, status: m.onInteract() });
    return out;
  }, id);

  await page.setViewportSize(full);

  const out = { ...first, ...rest };
  const tag = '[風車農場]';
  if (out.total !== 3 || out.parts !== 3) problems.push(`${tag} 風車 ${out.total} 座、找到葉片 ${out.parts} 組，應該都是 3`);
  if (out.windowParts.some((n) => n < 1)) problems.push(`${tag} 有屋子找不到窗（三座風車、穀倉、石屋各找到 ${out.windowParts.join('、')} 片）`);
  if (out.bankTris !== 1530) problems.push(`${tag} 土坡的面數是 ${out.bankTris}，應該 1530（外緣 765 點）`);
  if (out.before !== 0 || out.onTheWay !== 0 || out.nearMiss !== 0) problems.push(`${tag} 還沒走到門口就有風車醒了（開始 ${out.before}、上山途中 ${out.onTheWay}、門口外 6 m ${out.nearMiss}）`);
  if (Math.abs(out.entryY) > 0.05) problems.push(`${tag} 入口光圈那裡的地面高度不對（${out.entryY}）`);
  if (Math.abs(out.riverY - 0.05) > 0.05) problems.push(`${tag} 河面的高度不對（${out.riverY}，應該 0.05）`);
  if (!(out.roadY > 3.2 && out.roadY < 3.8)) problems.push(`${tag} 右岸土路的高度不對（${out.roadY}，應該 3.5 上下）`);
  if (!(out.bridgeY > 3.1 && out.bridgeY < 3.6)) problems.push(`${tag} 石橋橋面的高度不對（${out.bridgeY}，應該 3.4 上下）`);
  if (Math.abs(out.topY - 8.55) > 0.15) problems.push(`${tag} 山頂的高度不對（${out.topY}，應該 8.55）`);
  if (out.afterMid !== 1 || out.afterLeft !== 2 || out.afterRight !== 3) problems.push(`${tag} 走到門口沒有一座一座醒（大 ${out.afterMid}、左 ${out.afterLeft}、右 ${out.afterRight}；${out.path.join(' → ')}）`);
  if (out.seen.length !== 4 || out.seen.some((n, i) => n !== i)) problems.push(`${tag} 醒的座數不是 0→1→2→3（${out.seen.join('→')}）`);
  if (!(out.midSpin2 && out.midSpin1 && out.midSpin2.angle - out.midSpin1.angle > 0.3)) problems.push(`${tag} 大風車醒了以後葉片沒有在轉（0.7 秒只轉了 ${out.midSpin1 && (out.midSpin2.angle - out.midSpin1.angle).toFixed(3)} 弧度）`);
  if (out.still.some((b) => !b || b.angle !== 0)) problems.push(`${tag} 還沒醒葉片就在轉（${JSON.stringify(out.still)}）`);
  out.spin.forEach((b, i) => {
    const a = out.still[i], c = out.spin2[i];
    if (!a || !b || !c) return;
    if (!(c.angle > b.angle)) problems.push(`${tag} 第 ${i + 1} 座三座都醒了以後沒在轉`);
    // 繞著輪軸轉的話，包圍盒中心離輪軸的距離不會變（輪軸往塔裡伸，所以不是 0：小風車約 0.8 m、大風車約 1.5 m）
    const offs = [a.off, b.off, c.off];
    if (Math.max(...offs) - Math.min(...offs) > 0.2 || Math.max(...offs) > 2) problems.push(`${tag} 第 ${i + 1} 座的葉片沒有繞著輪軸轉（包圍盒中心離輪軸：不動時 ${a.off}、轉的時候 ${b.off} 和 ${c.off} m）`);
  });
  if (out.after !== 3 || !out.done || !out.powered || out.wind < 0.98) problems.push(`${tag} 三座都走過了卻沒有全醒（醒 ${out.after} / 3、風 ${out.wind}、屋子窗亮 ${out.powered}）`);
  if (!(out.bankY > 4.6 && out.bankY < 5.7)) problems.push(`${tag} 後山土坡的高度不對（山頂邊緣外 4 m 是 ${out.bankY}，應該 5.2 上下）`);
  if (Math.abs(out.outsideY) > 0.05) problems.push(`${tag} 土坡外面應該回到地面（${out.outsideY}）`);

  // 從石橋上往山頂看
  await view(L(24.5, 54.7), L(-2, 4), 0.1, 11);
  await shot('石橋上', 900);
  await view(...HERO);
  await shot('三座都轉了', 1300);
  return out;
}
