// 把一站（或每一站）的運鏡停在指定的進度上，一格一格拍下來。二十一站的模型都到齊以後才拍，鄰站才會在畫面裡。
// 用法：node tools/shot-frames.mjs <輸出資料夾> [all 或 站id,站id…] [進度，預設 0,0.5,1] [工作單.json]
//   進度是 0–1（0 是運鏡的第一格，1 是最後一格）。運鏡開頭和結尾走得慢，所以 0 和 1 那兩格在畫面上停得最久。
//   工作單可以試還沒寫進 stations.json 的鏡頭設定（只在這一次的頁面裡蓋掉，不會改檔案）：
//     [{ "id": "15-orbital-greenhouse-ring", "name": "A", "shot": { "fromDeg": -3 }, "at": [0, 0.15, 0.3] }, …]
//   畫面預設 960×540（桌機的橫畫面）。要看直的畫面：SHOT_VIEW=390x844 node tools/shot-frames.mjs …
//   （只是把畫面改成直的，不是模擬手機：手機一次只載 7 站，這裡照樣等二十一站都到齊，鄰站才都在。）
//   檔名：<站 id>[_<name>]_<進度×100，三位數>.jpg；最後印一行 JSON（每站模型的長寬高、每一格鏡頭在哪、頁面有沒有報錯）。
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');   // 雲端機器把 playwright 裝在全域，用 require 才找得到

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [OUT_ARG, IDS = 'all', FR = '0,0.5,1', JOBS = ''] = process.argv.slice(2);
if (!OUT_ARG) { console.error('用法：node tools/shot-frames.mjs <輸出資料夾> [all 或 站id,站id…] [0,0.5,1] [工作單.json]'); process.exit(2); }
const OUT = resolve(OUT_ARG);
const [VW, VH] = (process.env.SHOT_VIEW || '960x540').split('x').map(Number);

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const server = http.createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = resolve(ROOT, '.' + p);
    if (!file.startsWith(ROOT)) throw new Error('outside');
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(await readFile(file));
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await mkdir(OUT, { recursive: true });
const page = await (await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 })).newPage();
const problems = [];
page.on('console', (m) => { if (m.type() === 'error') problems.push('error: ' + m.text()); });
page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'load' });
await page.waitForFunction(() => window.__world?.ready, null, { timeout: 30000 });
// 等模型的時候把畫面縮小，軟體算圖比較快；要拍的時候再放大
await page.setViewportSize({ width: 320, height: 180 });
await page.waitForFunction(() => window.__world.stations.counts.waiting === 0, null, { timeout: 240000, polling: 1000 });
await page.waitForFunction(() => window.__world.stations.list.every((s) => s.state !== 'ready' || s.module), null, { timeout: 240000, polling: 1000 });
const all = await page.evaluate(() => window.__world.stations.list.map((s) => ({
  id: s.id, state: s.state, size: s.modelSize ? [s.modelSize.x, s.modelSize.y, s.modelSize.z].map((v) => +v.toFixed(1)) : null,
})));
const fr0 = FR.split(',').map(Number);
const jobs = JOBS ? JSON.parse(await readFile(resolve(JOBS), 'utf8')) : (IDS === 'all' ? all.map((s) => s.id) : IDS.split(',')).map((id) => ({ id }));

const out = [];
for (const job of jobs) {
  const id = job.id, fr = job.at || fr0, tag = job.name ? `${id}_${job.name}` : id;
  await page.setViewportSize({ width: 320, height: 180 });
  await page.evaluate((id) => window.__world.goto(id, true), id);
  await page.waitForTimeout(600);
  const ok = await page.evaluate(async ([id, over]) => {
    const w = window.__world, s = w.stations.byId.get(id);
    if (!s || s.state !== 'ready') return false;
    s.__shot0 ||= s.data.shot; s.data.shot = { ...s.__shot0, ...(over || {}) };
    w.ui.closeCard?.();
    w.player.place({ x: s.hotspot.x, z: s.hotspot.z }, s.center);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    w.interact();
    if (!w.shot) return false;
    w.shot.dur = 1e9;   // 讓它幾乎不會自己往前走，進度由這裡一格一格指定
    return true;
  }, [id, job.shot]);
  if (!ok) { out.push({ id: tag, error: '鏡頭沒有開始（站不存在、模型沒到，或光圈沒踩到）' }); problems.push(`${tag}: 鏡頭沒有開始`); continue; }
  await page.setViewportSize({ width: VW, height: VH });
  await page.waitForTimeout(700);   // 等上下黑邊滑進來（0.5 秒）再拍第一格
  const rec = { id: tag, cams: [] };
  for (const u of fr) {
    const cam = await page.evaluate(async (u) => {
      const w = window.__world; w.shot.t = Math.min(0.999, u);
      for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
      const c = w.camera.position; return [+c.x.toFixed(1), +c.y.toFixed(1), +c.z.toFixed(1)];
    }, u);
    await page.waitForTimeout(500);
    await page.screenshot({ path: join(OUT, `${tag}_${String(Math.round(u * 100)).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 80, timeout: 120000 });
    rec.cams.push(cam);
  }
  await page.evaluate((id) => { const w = window.__world; w.endShot(); w.ui.closeCard?.(); const s = w.stations.byId.get(id); s.data.shot = s.__shot0; }, id);
  out.push(rec);
}
await browser.close(); server.close();
console.log(JSON.stringify({ stations: all.length, sizes: Object.fromEntries(all.map((s) => [s.id.slice(0, 2), s.size])), out, problems }));
process.exit(problems.length ? 1 : 0);
