// 把匯入好的模型從正上方拍一張有格線的圖：大站、整塊場景要先看清楚東西在哪（碼頭、船、路、入口）才好排位置和玩法。
// 用法：node tools/top-view.mjs <站 id> <輸出.jpg> <x0> <x1> <z0> <z1>
//   例：node tools/top-view.mjs 11-case-harbor /tmp/top.jpg -32 32 -40 34
//   圖是 1500×1500：左邊是 x0、右邊是 x1、上面是 z0、下面是 z1（模型座標，公尺）。
//   細白線每 5 m、黃線每 10 m、紅線是 x = 0 和 z = 0。圖只是自己看位置用的，不用進 repo。
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');   // 雲端機器把 playwright 裝在全域，用 require 才找得到

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [id, out, ...box] = process.argv.slice(2);
const [x0, x1, z0, z1] = box.map(Number);
if (!id || !out || box.length !== 4 || box.some((v) => !Number.isFinite(Number(v))) || !(x1 > x0) || !(z1 > z0) || !/^[\w-]+$/.test(id)) {
  console.error('用法：node tools/top-view.mjs <站 id> <輸出.jpg> <x0> <x1> <z0> <z1>');
  process.exit(2);
}
const MIME = { '.js': 'text/javascript', '.glb': 'model/gltf-binary' };
const HTML = `<!doctype html><canvas id=c width=1500 height=1500></canvas>
<script type="importmap">{"imports":{"three":"/vendor/three.module.min.js","three/addons/":"/vendor/addons/"}}</script>
<script type=module>
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const [x0, x1, z0, z1] = [${x0}, ${x1}, ${z0}, ${z1}];
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
r.setClearColor(0x223344);
const s = new THREE.Scene();
s.add(new THREE.AmbientLight(0xffffff, 2.2));
const d = new THREE.DirectionalLight(0xffffff, 1.6); d.position.set(-20, 60, 40); s.add(d);
const cam = new THREE.OrthographicCamera(x0, x1, -z0, -z1, 0.1, 2000);
cam.position.set(0, 800, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
const lines = (pts, material) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const l = new THREE.LineSegments(g, material); l.renderOrder = 10; s.add(l); };
const grid = (step, y) => { const p = []; for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) p.push(x, y, z0, x, y, z1); for (let z = Math.ceil(z0 / step) * step; z <= z1; z += step) p.push(x0, y, z, x1, y, z); return p; };
const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
L.load('/stations/${id}/model.glb', (g) => {
  s.add(g.scene);
  const flat = { depthTest: false, transparent: true };
  lines(grid(5, 700), new THREE.LineBasicMaterial({ color: 0xffffff, opacity: 0.35, ...flat }));
  lines(grid(10, 701), new THREE.LineBasicMaterial({ color: 0xffff00, opacity: 0.9, ...flat }));
  lines([x0, 702, 0, x1, 702, 0, 0, 702, z0, 0, 702, z1], new THREE.LineBasicMaterial({ color: 0xff3030, ...flat }));
  r.render(s, cam);
  window.done = true;
}, undefined, (e) => { window.failed = String(e && e.message || e); });
</script>`;
const server = http.createServer(async (req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(HTML); }
  try {
    const file = resolve(ROOT, '.' + p);
    if (!file.startsWith(ROOT)) throw new Error('outside');
    const buf = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(buf);
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let code = 0;
try {
  const page = await browser.newPage({ viewport: { width: 1500, height: 1500 } });
  page.on('pageerror', (e) => console.error('頁面錯誤：', e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => window.done || window.failed, null, { timeout: 90000 });
  const failed = await page.evaluate(() => window.failed);
  if (failed) throw new Error(`模型載不進來：${failed}`);
  await page.locator('#c').screenshot({ path: out, type: 'jpeg', quality: 85 });
  console.log(`拍好了：${out}（x ${x0}..${x1}，z ${z0}..${z1}；每格 5 m，黃線 10 m，紅線是 0）`);
} catch (e) { console.error(e.message); code = 1; }
await browser.close();
server.close();
process.exit(code);
