// 願城市集廣場的玩法檢查：從入口光圈走進巷子（量草坡和底板的高度）、一攤一攤走到棚子底下（各亮一攤）、
// 從兩處花盆中間走到噴水池邊（不該亮）、繞池一圈（花盆一處一處亮）、十盞都亮了以後噴水池出水、燈籠和窗亮，
// 最後量河面、石橋和外面草坡的高度。
import { join } from 'node:path';

const ORIGIN = [2.2, -1.5];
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
  const HIGH = [L(0.5, 6.5), L(0.2, 0), 0.62, 21];       // 從正面高處往下看（原圖的鏡位）；人站在廣場南半邊，離每一攤都超過 2.6 m
  const LOW = [L(0, 4.6), L(0, 0), 0.75, 8];             // 從前面屋頂上方往下看噴水池

  await view(...HIGH);
  await shot('燈還沒點', 700);

  await page.evaluate((id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, V = w.camera.position.constructor;
    const T = window.__ph = { here: null, seen: [m.lit] };
    T.watch = setInterval(() => { if (T.seen[T.seen.length - 1] !== m.lit) T.seen.push(m.lit); }, 25);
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
    // 繞著噴水池走：半徑 r，從 a0 度走到 a1 度（從正面 +Z 往 +X 算）
    T.arc = async (r, a0, a1, each = 4) => {
      const n = Math.max(1, Math.round(Math.abs(a1 - a0) / each));
      for (let i = 1; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; await T.go(Math.sin(a) * r, Math.cos(a) * r, 9); }
    };
    T.wait = (ms) => new Promise((r) => setTimeout(r, ms));
    T.settle = async (ms = 300) => { for (let i = 0; i < 160 && m.busy; i++) await T.wait(50); await T.wait(ms); };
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
    const out = { total: m.total, parts: m.parts, before: m.lit, jetsBefore: m.jetsShown, flowBefore: m.flow };
    out.dim = [0, 1, 2, 3].map((i) => m.clothLevel(i));
    // 光圈 → 草坡 → 底板 → 巷子
    await T.go(2.2, 18); out.entryY = await T.y(); out.atEntry = m.lit;
    await T.go(2.2, 12.65); out.bankY = await T.y();
    await T.go(2.2, 11); out.slabY = await T.y();
    await T.go(2.2, 8.4); out.alleyY = await T.y(); out.inAlley = m.lit;
    // 花攤
    await T.go(3.0, 6.6, 0.6); await T.wait(200); out.afterFlower = m.lit; out.s1 = m.state.stalls;
    await T.settle(300); out.flowerLevel = m.clothLevel(0); out.othersLevel = [1, 2, 3].map((i) => m.clothLevel(i));
    return out;
  }, id);

  await page.setViewportSize(full);
  await view(L(3.0, 6.6), L(6.5, 5.6), 0.5, 8);
  await page.evaluate(() => { window.__ph.here = null; });
  await shot('花攤亮了', 900);
  await small();

  const mid = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = {};
    await T.go(3.0, 6.6);
    // 蔬果攤（繞外面走，不靠近噴水池）
    await T.go(0, 7.2); await T.go(-4.0, 6.0, 0.6); await T.wait(200); out.afterVeg = m.lit; out.s2 = m.state.stalls;
    // 麵包攤
    await T.go(-7.5, 0); out.between = m.lit; await T.go(-5.6, -2.6, 0.6); await T.wait(200); out.afterBread = m.lit; out.s3 = m.state.stalls;
    // 陶器攤
    await T.go(-1.5, -6.6); await T.go(2.6, -6.6, 0.6); await T.wait(200); out.afterPottery = m.lit; out.s4 = m.state.stalls;
    await T.settle(300);
    out.bright = [0, 1, 2, 3].map((i) => m.clothLevel(i));
    out.potsAfterStalls = m.state.pots; out.jetsAfterStalls = m.jetsShown; out.doneAfterStalls = m.done;
    // 從正後方（兩處花盆中間）走到池邊：還不該亮
    await T.go(0, -6.6); await T.go(0, -3.0, 0.6); await T.wait(200); out.gap = m.lit;
    // 繞池一圈，每到一處花盆的方向記一次
    out.lap = [];
    let a = 180;
    for (const deg of [153.7, 120, 81.7, 0.7, -17, -33.8, -81.6, -148.7]) {
      const to = deg > a ? deg - 360 : deg;
      await T.arc(3.0, a, to); await T.wait(200);
      out.lap.push([deg, m.lit]);
      a = to;
    }
    out.potsEnd = m.state.pots; out.doneRight = m.done;
    await T.settle(300);
    for (let i = 0; i < 90 && !m.powered; i++) await T.wait(100);
    clearInterval(T.watch);
    if (T.seen[T.seen.length - 1] !== m.lit) T.seen.push(m.lit);
    Object.assign(out, { after: m.lit, done: m.done, powered: m.powered, flow: m.flow, jetsAfter: m.jetsShown, seen: T.seen, status: m.onInteract() });
    return out;
  }, id);

  await page.setViewportSize(full);
  await view(...LOW);
  await page.evaluate(() => { window.__ph.here = null; });
  await shot('噴水池出水', 1200);
  await small();

  const last = await page.evaluate(async (id) => {
    const w = window.__world, s = w.stations.byId.get(id), m = s.module, T = window.__ph;
    const out = {};
    await T.go(0, 4.6);
    // 石橋、河面、外面
    await T.go(6.5, -1); await T.go(7.2, -10.1); await T.go(8.95, -10.1, 0.5); out.bridgeY = await T.y();
    await T.go(10.6, -10.1, 0.5); await T.go(12.5, -10.5); out.riverY = await T.y();
    await T.go(16.5, -10); out.riverOutY = await T.y();
    // 西邊的草坡和外面
    T.here = null;
    await T.go(-12, 0); out.westSlabY = await T.y();
    await T.go(-14.25, 0, 0.45); out.westBankY = await T.y();
    await T.go(-16, 0); out.westOutY = await T.y();
    return out;
  }, id);

  await page.setViewportSize(full);

  const out = { ...first, ...mid, ...last };
  const tag = '[市集廣場]';
  const near = (v, want, tol = 0.06) => Math.abs(v - want) <= tol;
  const P = out.parts;
  if (out.total !== 10) problems.push(`${tag} 要點的燈是 ${out.total} 盞，應該 10（四攤＋六處花盆）`);
  if (P.cloths.some((n) => n !== 2)) problems.push(`${tag} 有攤子的棚布材質數不是 2（${P.cloths.join('、')}）`);
  if (P.water !== 3 || P.jets !== 2) problems.push(`${tag} 噴水池的水找到 ${P.water} 樣、水柱水花 ${P.jets} 樣，應該 3 和 2`);
  if (P.lamp < 1 || P.glass < 7) problems.push(`${tag} 燈籠找到 ${P.lamp} 個零件、窗找到 ${P.glass} 個，應該至少 1 和 7`);
  if (P.feet !== 2) problems.push(`${tag} 補的牆腳是 ${P.feet} 片，應該 2`);
  if (P.bankTris < 20) problems.push(`${tag} 草坡的面數太少（${P.bankTris}）`);
  if (out.before !== 0 || out.atEntry !== 0 || out.inAlley !== 0) problems.push(`${tag} 還沒走到就有燈亮了（開始 ${out.before}、光圈 ${out.atEntry}、巷子 ${out.inAlley}）`);
  if (out.jetsBefore !== 0 || out.flowBefore !== 0) problems.push(`${tag} 一開始噴水池就有水柱（${out.jetsBefore} 樣、${out.flowBefore}）`);
  if (!near(out.entryY, 0)) problems.push(`${tag} 入口光圈的地面高度不對（${out.entryY}）`);
  if (!near(out.bankY, 0.3, 0.08)) problems.push(`${tag} 正面草坡中段的高度不對（${out.bankY}，應該 0.3）`);
  if (!near(out.slabY, 0.6) || !near(out.alleyY, 0.62)) problems.push(`${tag} 底板的高度不對（前緣 ${out.slabY}、巷子 ${out.alleyY}，應該 0.6 上下）`);
  if (out.afterFlower !== 1 || out.s1 !== '1000') problems.push(`${tag} 走到花攤沒有只亮花攤（${out.afterFlower}、${out.s1}）`);
  if (!(out.flowerLevel > 0.85) || out.othersLevel.some((v, i) => Math.abs(v - out.dim[i + 1]) > 0.01)) problems.push(`${tag} 花攤亮了以後棚布的亮度不對（花攤 ${out.flowerLevel}，另外三攤 ${out.othersLevel.join('、')}，原本 ${out.dim.join('、')}）`);
  if (out.dim.some((v, i) => !(v < out.bright[i] * 0.55))) problems.push(`${tag} 沒點亮的棚布沒有比較暗（暗 ${out.dim.join('、')}；亮 ${out.bright.join('、')}）`);
  if (out.afterVeg !== 2 || out.s2 !== '1100' || out.between !== 2 || out.afterBread !== 3 || out.s3 !== '1110' || out.afterPottery !== 4 || out.s4 !== '1111') problems.push(`${tag} 攤子沒有一攤一攤亮（蔬果 ${out.afterVeg} ${out.s2}、路上 ${out.between}、麵包 ${out.afterBread} ${out.s3}、陶器 ${out.afterPottery} ${out.s4}）`);
  if (out.potsAfterStalls !== '000000' || out.jetsAfterStalls !== 0 || out.doneAfterStalls) problems.push(`${tag} 只點了攤子，花盆或噴水池就動了（${out.potsAfterStalls}、水 ${out.jetsAfterStalls}）`);
  if (out.gap !== 4) problems.push(`${tag} 站在兩處花盆中間也亮了（${out.gap}）`);
  const want = [5, 5, 6, 7, 7, 8, 9, 10];
  if (out.lap.some(([, n], i) => n !== want[i])) problems.push(`${tag} 繞池一圈花盆沒有一處一處亮（${out.lap.map(([d, n]) => `${d}°:${n}`).join(' ')}；應該 ${want.join(' ')}）`);
  if (out.seen.length !== 11 || out.seen.some((n, i) => n !== i)) problems.push(`${tag} 亮的盞數不是 0→1→…→10（${out.seen.join('→')}）`);
  if (out.after !== 10 || !out.done || !out.powered || out.jetsAfter !== 2 || out.potsEnd !== '111111') problems.push(`${tag} 十盞都走過了卻沒有全亮（${out.after} / 10、水 ${out.flow}、水柱水花 ${out.jetsAfter} 樣、花盆 ${out.potsEnd}）`);
  if (!(out.bridgeY > 1.25 && out.bridgeY < 1.5)) problems.push(`${tag} 石橋橋頂的高度不對（${out.bridgeY}，應該 1.4 上下）`);
  if (!near(out.riverY, 0.05) || !near(out.riverOutY, 0)) problems.push(`${tag} 河面的高度不對（河面 ${out.riverY}，應該 0.05；河外面 ${out.riverOutY}，應該 0）`);
  if (!near(out.westSlabY, 0.6) || !near(out.westBankY, 0.3, 0.08) || !near(out.westOutY, 0)) problems.push(`${tag} 西邊的高度不對（底板 ${out.westSlabY}、草坡 ${out.westBankY}、外面 ${out.westOutY}；應該 0.6、0.3、0）`);

  // 拍照：全亮以後從正面高處看、從入口的光圈看、從西南角低處看草坡和補的牆腳
  await view(...HIGH);
  await shot('燈都亮了', 1300);
  await view(L(2.2, 19.5), L(0, 0), 0.2, 12);
  await shot('從入口看', 900);
  await view(L(-17, 17), L(-2, 4), 0.12, 9);
  await shot('西南角的草坡', 900);
  return out;
}
