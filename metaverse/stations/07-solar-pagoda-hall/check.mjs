// 太陽能瓦寶塔會館的玩法檢查：沒充電先走到燈籠下面（不該亮）、到充電柱充電、帶著電一盞一盞點、
// 電用完再走到燈籠下面（不該亮）、回充電柱補電、七盞點完會館開燈；順便量石階和台基的高度。
import { join } from 'node:path';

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

  // 右前方往會館看（接近原圖的鏡位）
  await view([9, 17], [-1, 3], 0.06, 9);
  await shot('點燈之前', 700);

  await page.evaluate((id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, V = w.camera.position.constructor;
    const T = window.__ph = { here: null, seen: [m.lit] };
    T.local = (mx, mz) => [mx - m.origin.x, mz - m.origin.z];   // 模型座標 → 建地座標
    T.step = async (lx, lz, ms = 70) => {
      const p = s.plot.localToWorld(new V(lx, 0, lz));
      w.player.pos.set(p.x, 0, p.z);
      await new Promise((r) => setTimeout(r, ms));
      if (T.seen[T.seen.length - 1] !== m.lit) T.seen.push(m.lit);
      return w.player.y;
    };
    T.go = async (to, each = 0.8, fn) => {
      const a = T.here || to, n = Math.max(1, Math.round(Math.hypot(to[0] - a[0], to[1] - a[1]) / each));
      for (let i = 1; i <= n; i++) { const u = i / n; const y = await T.step(a[0] + (to[0] - a[0]) * u, a[1] + (to[1] - a[1]) * u); if (fn) fn(y); }
      T.here = to;
    };
    // 等飛著的電光到站
    T.settle = async (ms = 300) => { for (let i = 0; i < 60 && m.busy; i++) await new Promise((r) => setTimeout(r, 50)); await new Promise((r) => setTimeout(r, ms)); if (T.seen[T.seen.length - 1] !== m.lit) T.seen.push(m.lit); };
    T.under = (i) => T.local(m.lanterns[i][0], m.lanterns[i][2]);
    T.post = () => T.local(m.post[0], m.post[1] + 1.2);        // 站在充電柱靠廣場那一側
  }, id);

  // 走路那一段把畫面縮小（無頭瀏覽器算圖慢），拍照前再放回來
  const full = page.viewportSize();
  const small = () => page.setViewportSize({ width: 400, height: 225 });
  await small();

  const first = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = { total: m.total, before: m.lit };
    // 還沒充電：從廣場走到正面左邊那盞燈籠下面，不該亮
    T.here = [-4, 16]; await T.step(-4, 16);
    await T.go(T.under(1)); await T.settle();
    out.noCharge = m.lit; out.noChargeHas = m.charges;
    // 走上石階、進會館、再出來
    await T.go(T.local(1, 2.6)); await T.settle(200); out.groundY = +w.player.y.toFixed(2);
    await T.go(T.local(1, 1.34), 0.3); await T.settle(250); out.stepsMid = +w.player.y.toFixed(2);
    await T.go(T.local(1, 0.4), 0.3); await T.settle(250); out.baseY = +w.player.y.toFixed(2);
    await T.go(T.local(1, -4)); await T.settle(250); out.hallY = +w.player.y.toFixed(2);
    out.inside = m.lit;
    await T.go(T.local(1, 0.4)); await T.go(T.local(3, 3.2));
    // 到充電柱：充滿；旁邊那盞（右前角）馬上被點亮，再補滿
    await T.go(T.post(), 0.6); await T.settle(500);
    out.afterPost = m.lit; out.chargesAtPost = m.charges;
    return out;
  }, id);

  await page.setViewportSize(full);
  // 帶著電的樣子（不搬人，只轉鏡頭）
  await page.evaluate((id) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    const t = s.plot.localToWorld(new V(-2, 0, 2));
    w.player.yaw = Math.atan2(w.player.pos.x - t.x, w.player.pos.z - t.z);
    w.player.pitch = 0.08; w.player.dist = 6.5; w.player.snapCamera();
  }, id);
  await shot('充了電');
  await small();

  const rest = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = { path: [] };
    const note = (what) => out.path.push(`${what}:亮${m.lit}/電${m.charges}`);
    // 上簷右邊那盞 → 正面入口左邊那盞 → 正面最左那盞和上簷左邊那盞（兩盞很近）
    await T.go(T.under(3)); await T.settle(); note('上簷右');
    await T.go(T.under(1)); await T.settle(); note('正面中');
    await T.go(T.local(-5.6, 0.6)); await T.settle(); note('左邊兩盞');
    // 電應該用完了：繞到背面左邊那盞下面，不該亮
    const litBefore = m.lit;
    out.emptyBefore = m.charges;
    await T.go(T.local(-9, 0)); await T.go(T.local(-9, -10)); await T.go(T.under(6)); await T.settle();
    out.emptyLit = m.lit - litBefore;
    note('沒電到背面左');
    // 回充電柱補電，再把剩下的點完
    await T.go(T.local(-9, -10)); await T.go(T.local(-9, 4)); await T.go(T.local(4, 4.4)); await T.go(T.post(), 0.6); await T.settle(400);
    out.refill = m.charges; note('回充電柱');
    for (const i of [5, 6, 4, 2, 1, 3, 0]) {
      if (m.done) break;
      if (m.charges === 0) { await T.go(T.local(9, 2)); await T.go(T.post(), 0.6); await T.settle(400); note('再回充電柱'); }
      const [x, z] = T.under(i);
      await T.go([x > 0 ? 9 : -9, T.here[1]]); await T.go([x > 0 ? 9 : -9, z]); await T.go([x, z]); await T.settle();
      note(`燈籠${i}`);
    }
    for (let i = 0; i < 90 && !(m.done && m.settled); i++) await new Promise((r) => setTimeout(r, 100));
    Object.assign(out, { after: m.lit, done: m.done, powered: m.powered, settled: m.settled, left: m.charges, seen: T.seen });
    return out;
  }, id);

  await page.setViewportSize(full);

  const out = { ...first, ...rest };
  if (out.total !== 7) problems.push(`[會館] 紅燈籠的數目是 ${out.total}，不是 7`);
  if (out.before !== 0 || out.noCharge !== 0 || out.noChargeHas !== 0 || out.inside !== 0) problems.push(`[會館] 還沒充電就亮了（開始 ${out.before}、走到燈籠下 ${out.noCharge}、進會館後 ${out.inside}）`);
  if (Math.abs(out.groundY) > 0.05) problems.push(`[會館] 石階前面的地面高度不對（${out.groundY}）`);
  if (!(out.stepsMid > 0.2 && out.stepsMid < 0.6)) problems.push(`[會館] 石階中段的高度不對（${out.stepsMid}）`);
  if (Math.abs(out.baseY - 0.7) > 0.05 || Math.abs(out.hallY - 0.7) > 0.05) problems.push(`[會館] 台基或室內地板的高度不對（台基 ${out.baseY}、室內 ${out.hallY}，應該 0.7）`);
  if (out.chargesAtPost < 2 || out.afterPost > 1) problems.push(`[會館] 到充電柱之後不對（電 ${out.chargesAtPost} 格、亮 ${out.afterPost} 盞）`);
  if (out.emptyBefore !== 0) problems.push(`[會館] 點了幾盞之後電應該用完，還有 ${out.emptyBefore} 格（${out.path.join(' → ')}）`);
  if (out.emptyLit !== 0) problems.push(`[會館] 沒電走到燈籠下面，燈籠卻亮了 ${out.emptyLit} 盞`);
  if (out.refill < 1) problems.push('[會館] 回充電柱沒有補到電');
  if (out.seen.some((n, i) => i > 0 && (n - out.seen[i - 1] < 1 || n - out.seen[i - 1] > 2)) || out.seen.length < 5) problems.push(`[會館] 燈籠不是一盞一盞亮的（亮的盞數變化：${out.seen.join('→')}）`);
  if (out.after !== 7 || !out.done || !out.powered) problems.push(`[會館] 七盞沒有點完或會館沒開燈（亮了 ${out.after} / 7；${out.path.join(' → ')}）`);
  if (!out.settled) problems.push('[會館] 等了 9 秒燈還沒亮到位');
  if (out.left !== 0) problems.push(`[會館] 點完以後身上還剩 ${out.left} 格電`);

  await view([9, 17], [-1, 3], 0.06, 9);
  await shot('全亮之後', 1300);
  // 站在入口往裡看：長桌和背牆的發光樹
  await view([1.2, 6.6], [0.4, -4], 0.05, 4.5);
  await shot('會議廳', 900);
  return out;
}
