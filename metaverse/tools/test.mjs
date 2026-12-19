// 用無頭瀏覽器把世界真的打開一次：有沒有錯誤、每一站的模型到了沒、拍照存證。
// 用法：node tools/test.mjs [--station <id>] [--shots <資料夾>] [--all]
//   --station  只細看這一站（預設：最新的一站）
//   --all      每一站都走一遍
//   --shots    截圖放哪（預設：班檔/圖）
//   --fail <id> 只做一件事：假裝這一站的模型載不到（回 404），看左上角和站單有沒有寫出來、「再載一次」按了有沒有用
//   --glow     一開門就把光暈打開再拍（看開著光暈的樣子用；不加的話會檢查「預設是關的、按鈕按得動」）
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');   // 雲端機器把 playwright 裝在全域，用 require 才找得到

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const SHOTS = resolve(ROOT, opt('--shots') || '班檔/圖');
const ALL = args.includes('--all');
const GLOW = args.includes('--glow');

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.css': 'text/css' };
const server = http.createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = resolve(ROOT, '.' + p);
    if (!file.startsWith(ROOT)) throw new Error('outside');
    const buf = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(buf);
  } catch {
    res.writeHead(404); res.end('not found');
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

const problems = [];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await mkdir(SHOTS, { recursive: true });

async function open(viewport, tag, isMobile = false) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: isMobile, isMobile });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`[${tag}] console.error: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`[${tag}] pageerror: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`[${tag}] 請求失敗: ${r.url().replace(base, '')}`));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`[${tag}] ${r.status()}: ${r.url().replace(base, '')}`); });
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world?.ready, null, { timeout: 30000 });
  if (GLOW) await page.evaluate(() => window.__world.glow.set(true, { save: false }));
  return { ctx, page };
}

// ── --fail：一站的模型載不到的時候，頁面自己要說得出來 ──
const FAIL = opt('--fail');
if (FAIL) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => problems.push(`[載不到] pageerror: ${e.message}`));
  const blocked = (url) => url.pathname.includes(`/stations/${FAIL}/model.glb`);
  await page.route(blocked, (route) => route.fulfill({ status: 404, body: 'not found' }));
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world?.ready, null, { timeout: 30000 });
  const read = () => page.evaluate((id) => {
    const w = window.__world, row = document.querySelector(`#station-list li[data-id="${id}"] em`);
    return { ...w.stations.counts, 這一站: w.stations.byId.get(id)?.state, 左上角: document.getElementById('hud-load').textContent, 左上角是警示色: document.getElementById('hud-load').classList.contains('warn'), 站單標記: row?.textContent ?? null, 有再載一次鈕: !document.getElementById('btn-retry').hidden };
  }, FAIL);
  const early = await read();
  await page.screenshot({ path: join(SHOTS, '載入狀態_剛開門.jpg'), type: 'jpeg', quality: 78 });
  await page.waitForFunction(() => window.__world.stations.counts.waiting === 0, null, { timeout: 300000 });
  await page.waitForTimeout(1500);
  const broken = await read();
  if (broken.missing !== 1 || broken.這一站 !== 'missing') problems.push(`[載不到] 應該剛好一站沒載到，實際 ${broken.missing} 站（${FAIL}：${broken.這一站}）`);
  if (!/1 站/.test(broken.左上角) || !broken.左上角是警示色) problems.push(`[載不到] 左上角沒有寫出一站沒載到：「${broken.左上角}」`);
  if (!/沒載到/.test(broken.站單標記 || '')) problems.push(`[載不到] 站單上那一站沒有標記：「${broken.站單標記}」`);
  if (!broken.有再載一次鈕) problems.push('[載不到] 沒有出「再載一次」的鈕');
  await page.screenshot({ path: join(SHOTS, '載入狀態_一站沒載到.jpg'), type: 'jpeg', quality: 78 });
  await page.click('#btn-stations');
  await page.waitForTimeout(600);
  await page.screenshot({ path: join(SHOTS, '載入狀態_站單上的標記.jpg'), type: 'jpeg', quality: 78 });
  await page.click('#panel-close');
  // 還是載不到的時候按「再載一次」：要再試、再失敗、標記還在
  await page.click('#btn-retry');
  await page.waitForFunction(() => window.__world.stations.counts.waiting === 0, null, { timeout: 120000 });
  const again = await read();
  if (again.missing !== 1) problems.push(`[載不到] 還是載不到的時候再載一次，應該還是一站沒載到，實際 ${again.missing}`);
  // 網路好了以後按「再載一次」：要載得回來
  await page.unroute(blocked);
  await page.click('#btn-retry');
  await page.waitForFunction(() => { const c = window.__world.stations.counts; return c.waiting === 0; }, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  const fixed = await read();
  if (fixed.ready !== fixed.total || fixed.missing) problems.push(`[載不到] 再載一次之後應該全部到齊，實際 ${fixed.ready}／${fixed.total}、沒載到 ${fixed.missing}`);
  if (fixed.有再載一次鈕 || fixed.左上角是警示色 || fixed.站單標記) problems.push(`[載不到] 到齊以後警示沒有收掉：${JSON.stringify(fixed)}`);
  await page.evaluate((id) => window.__world.goto(id, true), FAIL);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: join(SHOTS, '載入狀態_再載一次之後.jpg'), type: 'jpeg', quality: 78 });
  await page.waitForTimeout(5500);
  const later = await read();
  const hidden = await page.evaluate(() => document.getElementById('hud-load').classList.contains('gone'));
  if (!hidden) problems.push('[載不到] 全部到齊過了幾秒，左上角那一行沒有收起來');
  await browser.close();
  server.close();
  console.log(JSON.stringify({ 假裝載不到的站: FAIL, 剛開門: early, 載不到的時候: broken, 還是載不到又按一次: again, 網路好了再按一次: fixed, 幾秒後: { ...later, 那一行收起來了: hidden }, 問題: problems }, null, 2));
  process.exit(problems.length ? 1 : 0);
}

const waitModel = (page, id) => page.waitForFunction((id) => {
  const s = window.__world.stations.byId.get(id);
  return s && (s.state === 'ready' || s.state === 'missing');
}, id, { timeout: 60000 });

// ── 桌機 ──
const { ctx: dctx, page } = await open({ width: 1440, height: 810 }, '桌機');
const info = await page.evaluate(() => ({
  stations: window.__world.stations.list.map((s) => ({ id: s.id, no: s.data.no, name: s.data.name })),
  newest: window.__world.stations.newest?.id,
  cls: window.__world.data.world.class,
}));
const target = opt('--station') || info.newest;
const report = { 班次: info.cls, 站數: info.stations.length, 細看: target, 站: [] };

const visit = ALL ? info.stations.map((s) => s.id) : target ? [target] : [];
for (const id of visit) {
  await page.evaluate((id) => window.__world.goto(id, true), id);
  await waitModel(page, id);
  await page.waitForTimeout(1500);
  const st = await page.evaluate((id) => {
    const w = window.__world, s = w.stations.byId.get(id);
    return {
      id, state: s.state, hasModule: !!s.module && Object.keys(s.module).length > 0,
      size: s.modelSize ? [s.modelSize.x, s.modelSize.y, s.modelSize.z].map((v) => +v.toFixed(1)) : null,
      tris: w.renderer.info.render.triangles, calls: w.renderer.info.render.calls,
    };
  }, id);
  report.站.push(st);
  if (st.state !== 'ready') problems.push(`[桌機] ${id} 模型沒到：${st.state}`);
  await page.screenshot({ path: join(SHOTS, `${id}_桌機.jpg`), type: 'jpeg', quality: 78 });
}

if (target) {
  // 走進金色光圈、按互動：先播這一站的鏡頭，播完出站卡並蓋章
  await page.evaluate((id) => {
    const w = window.__world, s = w.stations.byId.get(id);
    w.player.place({ x: s.hotspot.x, z: s.hotspot.z }, s.center);
  }, target);
  await page.waitForTimeout(400);
  await page.keyboard.press('e');
  await page.waitForTimeout(1200);
  const inShot = await page.evaluate(() => !!window.__world.shot && document.body.classList.contains('cine'));
  if (!inShot) problems.push('[桌機] 按 E 之後鏡頭沒有開始');
  // 上下黑邊和字幕有沒有真的進畫面。第 27 班發現：從第 1 班起黑邊就沒進來過（樣式被 id 規則蓋掉），
  // 而這裡以前只看 body 上有沒有 cine 這個字，所以二十六班都沒抓到。
  await page.waitForFunction(() => document.getElementById('bar-top').getBoundingClientRect().bottom > innerHeight * 0.105, null, { timeout: 4000 }).catch(() => {});
  const bars = await page.evaluate(() => {
    const r = (id) => document.getElementById(id).getBoundingClientRect();
    const t = r('bar-top'), b = r('bar-bottom'), x = r('cine-text');
    return { 上: Math.round(t.bottom), 下: Math.round(innerHeight - b.top), 字幕高: Math.round(x.height), 字在黑邊裡: x.height > 0 && x.top >= b.top - 1 && x.bottom <= innerHeight + 1 };
  });
  report.黑邊 = bars;
  if (bars.上 < 10 || bars.下 < 10) problems.push(`[桌機] 鏡頭的上下黑邊沒有進畫面（上 ${bars.上}px、下 ${bars.下}px）`);
  else if (!bars.字在黑邊裡) problems.push('[桌機] 鏡頭的字幕沒有完整落在下黑邊裡');
  for (const [i, wait] of [[1, 1800], [2, 3200]]) {
    await page.waitForTimeout(wait);
    await page.screenshot({ path: join(SHOTS, `${target}_鏡頭${i}.jpg`), type: 'jpeg', quality: 78 });
  }
  // 鏡頭剩下的部分把畫面縮小等（面數多的站無頭瀏覽器算得慢，12 秒的鏡頭在大畫面下等了 30 秒還沒播完）
  const fullSize = page.viewportSize();
  await page.setViewportSize({ width: 400, height: 225 });
  await page.waitForFunction(() => !window.__world.busy, null, { timeout: 60000 });
  await page.setViewportSize(fullSize);
  await page.waitForTimeout(600);
  const card = await page.evaluate(() => ({ open: document.getElementById('card').classList.contains('open'), name: document.getElementById('card-name').textContent, play: document.getElementById('card-play').textContent, stamps: document.getElementById('hud-stamps').textContent }));
  report.站卡 = card;
  if (!card.open) problems.push('[桌機] 鏡頭播完之後站卡沒有打開');
  await page.screenshot({ path: join(SHOTS, `${target}_站卡.jpg`), type: 'jpeg', quality: 78 });
  await page.keyboard.press('Escape');

  // 這一站自己的玩法檢查：stations/<id>/check.mjs（有才跑）
  try {
    const mod = await import(new URL(`../stations/${target}/check.mjs`, import.meta.url).href);
    report.玩法 = await mod.check({ page, shots: SHOTS, problems, id: target });
  } catch (e) {
    if (e.code === 'ERR_MODULE_NOT_FOUND') report.玩法 = '這一站沒有 check.mjs';
    else problems.push(`[桌機] 玩法檢查出錯：${e.message}`);
  }

  // 鍵盤走路真的會動
  const before = await page.evaluate(() => [window.__world.player.pos.x, window.__world.player.pos.z]);
  await page.keyboard.down('s'); await page.waitForTimeout(700); await page.keyboard.up('s');
  const after = await page.evaluate(() => [window.__world.player.pos.x, window.__world.player.pos.z]);
  report.走路位移 = +Math.hypot(after[0] - before[0], after[1] - before[1]).toFixed(2);
  if (report.走路位移 < 0.5) problems.push('[桌機] 按 S 沒有移動');

  // 有兩站以上就真的搭一次車
  if (info.stations.length > 1) {
    const other = info.stations.find((s) => s.id !== target).id;
    await page.evaluate((id) => window.__world.goto(id, true), other);
    await page.waitForTimeout(600);
    await page.evaluate((id) => { window.__world.goto(id, false); }, target);
    await page.waitForTimeout(2600);
    await page.screenshot({ path: join(SHOTS, `${target}_搭車中.jpg`), type: 'jpeg', quality: 78 });
    const rideSize = page.viewportSize();
    await page.setViewportSize({ width: 400, height: 225 });
    await page.waitForFunction(() => !window.__world.busy, null, { timeout: 60000 });
    await page.setViewportSize(rideSize);
    const d = await page.evaluate((id) => { const w = window.__world, s = w.stations.byId.get(id); return Math.hypot(w.player.pos.x - s.arrivePos.x, w.player.pos.z - s.arrivePos.z); }, target);
    report.搭車抵達誤差 = +d.toFixed(2);
    if (d > 1) problems.push('[桌機] 搭車後沒有停在目的站');
  }
}

// 全景：從廣場往新站那一側看，相鄰的站要一起入鏡（看得出兩站擠不擠）
await page.evaluate((id) => {
  const w = window.__world, p = w.player, list = w.stations.list;
  const s = w.stations.byId.get(id) || list[list.length - 1];
  const a = s ? s.angle : 0, r = 96;
  p.pos.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
  p.yaw = -a; p.pitch = 0.5; p.dist = 64; p.snapCamera();
}, target);
await page.waitForTimeout(1200);
await page.screenshot({ path: join(SHOTS, `全景_第${info.cls}班.jpg`), type: 'jpeg', quality: 78 });

// 模型到了幾站：桌機全部都要到；左上角那一行不能是警示
await page.waitForFunction(() => window.__world.stations.counts.waiting === 0, null, { timeout: 180000 }).catch(() => {});
report.載入 = await page.evaluate(() => ({ ...window.__world.stations.counts, 左上角: document.getElementById('hud-load').textContent, 有再載一次鈕: !document.getElementById('btn-retry').hidden }));
if (report.載入.ready !== report.載入.total || report.載入.missing) problems.push(`[桌機] 模型沒有全部到：${report.載入.ready}／${report.載入.total}，沒載到 ${report.載入.missing}`);
if (!/都到了/.test(report.載入.左上角) || report.載入.有再載一次鈕) problems.push(`[桌機] 模型都到了，左上角卻寫「${report.載入.左上角}」`);

// 光暈開關：預設要是關的；按一下開（同一個全景再拍一張）、再按一下關
report.光暈 = await page.evaluate(() => { const g = window.__world.glow; return { supported: g.supported, on: g.on, 有按鈕: !document.getElementById('btn-glow').hidden }; });
if (!GLOW) {
  if (report.光暈.on) problems.push('[桌機] 光暈預設應該是關的');
  if (report.光暈.supported) {
    await page.click('#btn-glow');
    await page.waitForTimeout(1500);
    if (!(await page.evaluate(() => window.__world.glow.on))) problems.push('[桌機] 按了光暈鈕沒有開');
    await page.screenshot({ path: join(SHOTS, `全景_第${info.cls}班_光暈開.jpg`), type: 'jpeg', quality: 78 });
    await page.click('#btn-glow');
    await page.waitForTimeout(500);
    if (await page.evaluate(() => window.__world.glow.on)) problems.push('[桌機] 再按一次光暈鈕沒有關');
    else report.光暈.按鈕 = '按一下開、再按一下關';
  }
} else if (!report.光暈.on) problems.push('[桌機] --glow 但光暈沒有開');
await dctx.close();

// ── 手機大小 ──
const { ctx: mctx, page: mp } = await open({ width: 390, height: 844 }, '手機', true);
if (target) {
  await mp.evaluate((id) => window.__world.goto(id, true), target);
  await waitModel(mp, target);
  await mp.waitForTimeout(1500);
  await mp.screenshot({ path: join(SHOTS, `${target}_手機.jpg`), type: 'jpeg', quality: 78 });
  await mp.tap('#btn-stations');
  await mp.waitForTimeout(500);
  const rows = await mp.locator('#station-list li').count();
  if (rows !== info.stations.length) problems.push(`[手機] 站單列數 ${rows} ≠ 站數 ${info.stations.length}`);
  await mp.screenshot({ path: join(SHOTS, `站單_手機.jpg`), type: 'jpeg', quality: 78 });
  // 手機一次只載 7 棟：左上角要說清楚，不能讓人以為其他站壞了
  report.載入_手機 = await mp.evaluate(() => ({ ...window.__world.stations.counts, 左上角: document.getElementById('hud-load').textContent }));
  if (report.載入_手機.missing) problems.push(`[手機] 有 ${report.載入_手機.missing} 站沒載到`);
  if (report.載入_手機.ready > report.載入_手機.cap) problems.push(`[手機] 載了 ${report.載入_手機.ready} 棟，超過上限 ${report.載入_手機.cap}`);
}
await mctx.close();

await browser.close();
server.close();
report.問題 = problems;
console.log(JSON.stringify(report, null, 2));
process.exit(problems.length ? 1 : 0);
