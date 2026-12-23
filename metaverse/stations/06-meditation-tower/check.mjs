// 靜心塔的玩法檢查：真的走石階進佛堂、走到佛前點亮一樓、走進螺旋梯口的光圈飄上樓、
// 每一層繞過天井走到樹下，數樓層是不是一層一層亮、腳是不是站在那一層的樓板上；
// 一樓還沒亮時樓梯不該動；踩進天井要落回二樓、走出樓板邊緣要落回地面、從樓下走過不會被彈上樓。
import { join } from 'node:path';

export async function check({ page, shots, problems, id }) {
  const view = (from, to, pitch, dist) => page.evaluate(({ id, from, to, pitch, dist }) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    const a = s.plot.localToWorld(new V(from[0], 0, from[1])), b = s.plot.localToWorld(new V(to[0], 0, to[1]));
    w.player.place({ x: a.x, z: a.z }, b);
    w.player.pitch = pitch; w.player.dist = dist; w.player.snapCamera();
  }, { id, from, to, pitch, dist });
  // 不搬人，只把鏡頭轉向建地上的某一點（一搬人樓層就會歸零）
  const look = (to, pitch, dist) => page.evaluate(({ id, to, pitch, dist }) => {
    const w = window.__world, s = w.stations.byId.get(id), V = w.camera.position.constructor;
    const t = s.plot.localToWorld(new V(to[0], 0, to[1]));
    w.player.yaw = Math.atan2(w.player.pos.x - t.x, w.player.pos.z - t.z);
    w.player.pitch = pitch; w.player.dist = dist; w.player.snapCamera();
  }, { id, to, pitch, dist });
  const shot = async (name, wait = 1100) => {
    await page.waitForTimeout(wait);
    await page.evaluate(() => window.__world.player.snapCamera());
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(shots, `${id}_玩法_${name}.jpg`), type: 'jpeg', quality: 80 });
  };

  await view([1.5, 30], [0, 0], -0.12, 13);
  await shot('點亮之前', 700);

  // 面多的站在無頭瀏覽器裡一格要算很久：走路那一段把畫面縮小，拍照前再放回來
  const full = page.viewportSize();
  const small = () => page.setViewportSize({ width: 400, height: 225 });
  await small();

  // 共用的小工具（塞進頁面裡）
  await page.evaluate((id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, V = w.camera.position.constructor;
    const T = window.__mt = { here: null, seen: [m.lit] };
    T.step = async (lx, lz, ms = 70) => {
      const p = s.plot.localToWorld(new V(lx, 0, lz));
      w.player.pos.set(p.x, 0, p.z);
      await new Promise((r) => setTimeout(r, ms));
      if (T.seen[T.seen.length - 1] !== m.lit) T.seen.push(m.lit);
      return w.player.y;
    };
    T.go = async (to, each = 0.6, fn) => {
      const a = T.here || to, n = Math.max(1, Math.round(Math.hypot(to[0] - a[0], to[1] - a[1]) / each));
      for (let i = 1; i <= n; i++) { const u = i / n; const y = await T.step(a[0] + (to[0] - a[0]) * u, a[1] + (to[1] - a[1]) * u); if (fn) fn(y); }
      T.here = to;
    };
    // 在樓上繞著天井走：先走到半徑 5.3 的圈上，沿圈轉到目的地那個方向，再走過去
    T.around = async (to) => {
      const R = 5.3, a0 = Math.atan2(T.here[0], T.here[1]), a1 = Math.atan2(to[0], to[1]);
      let d = a1 - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      const n = Math.max(1, Math.ceil(Math.abs(d) * R / 0.6));
      await T.go([Math.sin(a0) * R, Math.cos(a0) * R], 0.5);
      for (let i = 1; i <= n; i++) { const a = a0 + d * i / n; await T.go([Math.sin(a) * R, Math.cos(a) * R], 0.7); }
      await T.go(to, 0.5);
    };
    // 走進樓梯口的光圈，等光子飄到上一層
    T.ride = async (k) => {
      await T.around(m.foot[k]);
      let started = false, mid = 0;
      for (let i = 0; i < 400; i++) {
        await new Promise((r) => setTimeout(r, 60));
        if (m.riding) { started = true; mid = Math.max(mid, w.player.groundY); } else if (started) break;
        if (i === 40 && !started) break;
      }
      const l = s.toLocal(w.player.pos);
      T.here = [l.x, l.z];
      await new Promise((r) => setTimeout(r, 500));
      return { started, level: m.level, y: +w.player.y.toFixed(2), at: [+l.x.toFixed(2), +l.z.toFixed(2)] };
    };
    T.settle = (ms) => new Promise((r) => setTimeout(r, ms));
  }, id);

  const first = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__mt;
    const out = { total: m.total, before: m.lit };
    // 塔前面的平地橫著走過去：不該亮
    T.here = [-12, 24]; await T.step(-12, 24); await T.go([12, 24], 2); await T.go([0.1, 16.5], 2);
    out.onGround = m.lit;
    // 上石階
    let midY = 0;
    await T.go([0.1, 11.75], 0.45, (y) => { midY = y; });
    out.stepsMid = +midY.toFixed(2);
    await T.go([0.1, 9.6], 0.45); await T.settle(300); out.stepsTop = +w.player.y.toFixed(2);
    await T.go([0.4, 8.5], 0.45); await T.settle(300); out.hallY = +w.player.y.toFixed(2);
    // 一樓還沒亮：先走到螺旋梯口，樓梯不該動
    await T.go([3.4, 6.6], 0.6); await T.go(m.foot[0], 0.6);
    await T.settle(600);
    out.gated = !m.riding && m.level === 0 && m.lit === 0;
    // 走到佛前
    await T.go([2.6, 5.6], 0.6); await T.go([0.2, 4.2], 0.6);
    await T.settle(400);
    out.afterBuddha = m.lit;
    return out;
  }, id);

  await page.setViewportSize(full);
  await look([0.2, 0], 0.14, 3.6);
  await shot('佛堂亮了');
  await small();

  const climb = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__mt;
    const out = { rides: [], floorY: [], litAt: [] };
    T.here = [0.2, 4.2];
    for (let k = 0; k < 4; k++) {
      const r = k === 0 ? (await T.go([2.6, 5.6], 0.6), await T.go([4.2, 3.4], 0.6), await T.ride(0)) : await T.ride(k);
      out.rides.push(r);
      out.floorY.push(r.y);
      const before = m.lit;
      await T.around([m.targets[k + 1][0], m.targets[k + 1][1]]);
      await T.settle(300);
      out.litAt.push(m.lit - before);
    }
    for (let i = 0; i < 90 && !(m.done && m.settled); i++) await T.settle(100);
    Object.assign(out, { after: m.lit, done: m.done, settled: m.settled, level: m.level, seen: T.seen, topY: +w.player.y.toFixed(2) });
    return out;
  }, id);

  await page.setViewportSize(full);
  await look([0, 0], 0.32, 7);
  await shot('五樓全亮');
  await small();

  const more = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__mt;
    const out = {};
    // 踩進天井：落到二樓
    await T.go([0.4, 0.6], 0.5); await T.settle(700);
    out.fallY = +w.player.y.toFixed(2); out.fallLevel = m.level;
    // 從二樓走出木環邊緣：落回地面
    await T.go([-9.8, 0.6], 0.6); await T.settle(700);
    out.offY = +w.player.y.toFixed(2); out.offLevel = m.level;
    // 從一樓走過（樓上都亮了）：不會被彈上樓
    let underY = 0;
    await T.go([-7, 0.6], 0.6); await T.go([-4.6, 5.2], 0.6, (y) => { underY = Math.max(underY, y); }); await T.go([4, 5], 0.6, (y) => { underY = Math.max(underY, y); });
    out.underY = +underY.toFixed(2);
    return out;
  }, id);
  await page.setViewportSize(full);

  const out = { ...first, ...climb, ...more };
  const F = [1.42, 5.5, 9.06, 13.09, 16.94];
  if (out.total !== 5) problems.push(`[靜心塔] 樓層數是 ${out.total}，不是 5`);
  if (out.before !== 0 || out.onGround !== 0) problems.push(`[靜心塔] 還沒進塔就亮了 ${Math.max(out.before, out.onGround)} 層`);
  if (!(out.stepsMid > 0.3 && out.stepsMid < 1.0)) problems.push(`[靜心塔] 石階中段的高度不對（${out.stepsMid}）`);
  if (Math.abs(out.stepsTop - 1.2) > 0.1 || Math.abs(out.hallY - F[0]) > 0.1) problems.push(`[靜心塔] 石階頂或佛堂地板的高度不對（石階頂 ${out.stepsTop} 應該 1.2、佛堂 ${out.hallY} 應該 ${F[0]}）`);
  if (!out.gated) problems.push('[靜心塔] 一樓還沒亮，螺旋梯就把人帶上去了');
  if (out.afterBuddha !== 1) problems.push(`[靜心塔] 走到佛前之後亮了 ${out.afterBuddha} 層，應該是 1`);
  out.rides.forEach((r, k) => {
    if (!r.started || r.level !== k + 1 || Math.abs(r.y - F[k + 1]) > 0.15) problems.push(`[靜心塔] 第 ${k + 1} 座螺旋梯沒有把人帶到 ${k + 2} 樓（有沒有動 ${r.started}、樓層 ${r.level}、高度 ${r.y}，應該 ${F[k + 1]}）`);
  });
  if (out.litAt.some((n) => n !== 1)) problems.push(`[靜心塔] 走到樹下，樓層沒有一層一層亮（每層亮的數目：${out.litAt.join(',')}）`);
  if (out.seen.join('→') !== '0→1→2→3→4→5') problems.push(`[靜心塔] 亮的層數變化不對：${out.seen.join('→')}`);
  if (out.after !== 5 || !out.done) problems.push(`[靜心塔] 走完五層沒有全亮（亮了 ${out.after} / 5）`);
  if (!out.settled) problems.push('[靜心塔] 等了 9 秒燈還沒亮到位');
  if (out.level !== 4 || Math.abs(out.topY - F[4]) > 0.15) problems.push(`[靜心塔] 最後沒有站在五樓（樓層 ${out.level}、高度 ${out.topY}）`);
  if (out.fallLevel !== 1 || Math.abs(out.fallY - F[1]) > 0.15) problems.push(`[靜心塔] 踩進天井沒有落到二樓（樓層 ${out.fallLevel}、高度 ${out.fallY}）`);
  if (out.offLevel !== 0 || Math.abs(out.offY) > 0.1) problems.push(`[靜心塔] 走出二樓邊緣沒有落回地面（樓層 ${out.offLevel}、高度 ${out.offY}）`);
  if (Math.abs(out.underY - F[0]) > 0.1) problems.push(`[靜心塔] 從一樓走過被彈上樓（最高 ${out.underY}）`);

  await view([1.5, 30], [0, 0], -0.12, 13);
  await shot('全亮之後', 1300);
  return out;
}
