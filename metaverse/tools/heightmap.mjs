// 地形高度圖：從原始 .glb 量出「可以踩的面」每一格的高度，存成 stations/<站 id>/terrain.js。
// 有岩石、山坡、長步道的站用這個，station.js 的 heightAt 直接查表，不用自己一段一段寫公式。
// 用法：node tools/heightmap.mjs <原始.glb> <站 id> --walk "<正則>" [--cell 1] [--print]
//   --walk   哪些面可以踩。比對的字串是「零件名|材質名」，例：--walk "岩岬.*\|岩石|步道_路面|平台_鋪面"
//            （零件名和材質名用 node tools/inspect-nodes.mjs 看）
//   --cell   格子多大（公尺），預設 1
//   --print  順便印一張字元地圖，看量得對不對
// 座標是原模型的座標（還沒加 stations.json 的 origin）。
import { writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const [src, id] = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && ['--walk', '--cell'].includes(args[i - 1])));
const walk = opt('--walk');
const CELL = +opt('--cell', 1);
if (!src || !id || !walk) { console.error('用法：node tools/heightmap.mjs <原始.glb> <站 id> --walk "<正則>" [--cell 1] [--print]'); process.exit(2); }
const re = new RegExp(walk);

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src);
const mul = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]];

const tris = [], used = [];
for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh(); if (!mesh) continue;
  const M = node.getWorldMatrix();
  for (const prim of mesh.listPrimitives()) {
    const key = `${node.getName()}|${prim.getMaterial()?.getName() || ''}`;
    if (!re.test(key)) continue;
    const pos = prim.getAttribute('POSITION'), idx = prim.getIndices();
    const n = idx ? idx.getCount() : pos.getCount();
    const P = (i) => mul(M, pos.getElement(idx ? idx.getScalar(i) : i, []));
    for (let i = 0; i + 2 < n; i += 3) tris.push([P(i), P(i + 1), P(i + 2)]);
    used.push(`${key}（${Math.floor(n / 3)} 面）`);
  }
}
if (!tris.length) { console.error('沒有符合 --walk 的面'); process.exit(1); }

let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
for (const t of tris) for (const p of t) { minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]); minz = Math.min(minz, p[2]); maxz = Math.max(maxz, p[2]); }
const X0 = Math.floor(minx / CELL) * CELL, Z0 = Math.floor(minz / CELL) * CELL;
const NX = Math.ceil((maxx - X0) / CELL) + 1, NZ = Math.ceil((maxz - Z0) / CELL) + 1;
const NONE = -1e9;
const H = new Float64Array(NX * NZ).fill(NONE);
const S = 3; // 每格 3×3 個取樣點，取最高的

for (const [a, b, c] of tris) {
  const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
  if (Math.abs(d) < 1e-10) continue;
  const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0], c[0]) - X0) / CELL - 0.5)), i1 = Math.min(NX - 1, Math.ceil((Math.max(a[0], b[0], c[0]) - X0) / CELL + 0.5));
  const j0 = Math.max(0, Math.floor((Math.min(a[2], b[2], c[2]) - Z0) / CELL - 0.5)), j1 = Math.min(NZ - 1, Math.ceil((Math.max(a[2], b[2], c[2]) - Z0) / CELL + 0.5));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (let sj = 0; sj < S; sj++) for (let si = 0; si < S; si++) {
    const x = X0 + (i - 0.5 + (si + 0.5) / S) * CELL, z = Z0 + (j - 0.5 + (sj + 0.5) / S) * CELL;
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d;
    const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
    const w = 1 - u - v;
    if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
    const y = u * a[1] + v * b[1] + w * c[1];
    if (y > H[j * NX + i]) H[j * NX + i] = y;
  }
}

// 補洞：被蓋住量不到的格子（建築底下、碎石之間的縫），用旁邊量得到的格子平均補上。
// 從格子邊緣「淹」進來碰得到的空格是真的外面，不補。
const outside = new Uint8Array(NX * NZ);
const stack = [];
for (let i = 0; i < NX; i++) stack.push(i, (NZ - 1) * NX + i);
for (let j = 0; j < NZ; j++) stack.push(j * NX, j * NX + NX - 1);
while (stack.length) {
  const k = stack.pop();
  if (outside[k] || H[k] !== NONE) continue;
  outside[k] = 1;
  const i = k % NX, j = (k - i) / NX;
  if (i > 0) stack.push(k - 1); if (i < NX - 1) stack.push(k + 1);
  if (j > 0) stack.push(k - NX); if (j < NZ - 1) stack.push(k + NX);
}
let filled = 0;
for (let pass = 0; pass < 40; pass++) {
  const next = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i;
    if (H[k] !== NONE || outside[k]) continue;
    let s = 0, n = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = i + di, jj = j + dj;
      if (ii < 0 || jj < 0 || ii >= NX || jj >= NZ) continue;
      const v = H[jj * NX + ii];
      if (v !== NONE) { s += v; n++; }
    }
    if (n >= 2) next.push([k, s / n]);
  }
  if (!next.length) break;
  for (const [k, v] of next) { H[k] = v; filled++; }
}

let lo = Infinity, hi = -Infinity, have = 0;
for (const v of H) if (v !== NONE) { lo = Math.min(lo, v); hi = Math.max(hi, v); have++; }
const data = new Int16Array(NX * NZ);
for (let k = 0; k < H.length; k++) data[k] = H[k] === NONE ? -32768 : Math.max(-32767, Math.min(32767, Math.round(H[k] * 100)));
const b64 = Buffer.from(data.buffer).toString('base64');

if (args.includes('--print')) {
  const ch = (y) => y === NONE ? ' ' : '.:-=+oO#@'[Math.max(0, Math.min(8, Math.floor((y - lo) / (hi - lo + 1e-9) * 9)))];
  const stepX = Math.max(1, Math.ceil(NX / 100)), stepZ = stepX * 2;
  for (let j = 0; j < NZ; j += stepZ) { let s = ''; for (let i = 0; i < NX; i += stepX) s += ch(H[j * NX + i]); console.log(String((Z0 + j * CELL).toFixed(0)).padStart(5), s); }
}

const out = resolve(ROOT, 'stations', id, 'terrain.js');
await mkdir(dirname(out), { recursive: true });
await writeFile(out, `// 自動產生的地形高度圖（tools/heightmap.mjs），不要手改。要改就重跑：
// node tools/heightmap.mjs <原始.glb> ${id} --walk ${JSON.stringify(walk)} --cell ${CELL}
// 可以踩的面：${used.join('、')}
// 座標是原模型的座標。每格 ${CELL} m，高度存成公分的整數；-32768 是「這裡沒有地形」。
export const TERRAIN = { x0: ${X0}, z0: ${Z0}, nx: ${NX}, nz: ${NZ}, cell: ${CELL}, min: ${lo.toFixed(2)}, max: ${hi.toFixed(2)} };
const DATA = '${b64}';

const H = (() => {
  const s = atob(DATA), b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return new Int16Array(b.buffer);
})();
const at = (i, j) => (i < 0 || j < 0 || i >= TERRAIN.nx || j >= TERRAIN.nz ? -32768 : H[j * TERRAIN.nx + i]);

// 模型座標 (x, z) 的地面高度（公尺，四格之間內插）；不在地形上回傳 null。
export function terrainHeight(x, z) {
  const fx = (x - TERRAIN.x0) / TERRAIN.cell, fz = (z - TERRAIN.z0) / TERRAIN.cell;
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const c = [[at(i, j), (1 - u) * (1 - v)], [at(i + 1, j), u * (1 - v)], [at(i, j + 1), (1 - u) * v], [at(i + 1, j + 1), u * v]];
  let s = 0, w = 0;
  for (const [h, k] of c) if (h !== -32768) { s += h * k; w += k; }
  return w > 0.25 ? s / w / 100 : null;
}
`);
console.log(JSON.stringify({ 站: id, 可踩的面: used, 格數: [NX, NZ], 格子: CELL, 範圍: { x: [X0, X0 + (NX - 1) * CELL], z: [Z0, Z0 + (NZ - 1) * CELL] }, 高度: [+lo.toFixed(2), +hi.toFixed(2)], 有量到的格: have, 補的洞: filled, 檔案大小: b64.length }, null, 1));
