// 地形的外緣：原模型的地形常常只做鏡頭看得到的那一面，四周是懸空的斷面。
// 這支把斷面的邊界一圈量出來，存成 stations/<站 id>/edge.js；station.js 照這一圈補土坡、算坡上的高度。
// 用法：node tools/terrain-edge.mjs <原始.glb> <站 id> --node "<正則>" [--print]
//   --node   哪些零件算地形（比對零件名）。同一個零件裡不同材質的面會先接起來再找邊界。
// 座標是原模型的座標。每個點是 x, y, z, 往外的方向 nx, nz（水平、長度 1）。
import { writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const [src, id] = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1] === '--node'));
const nodeRe = opt('--node');
if (!src || !id || !nodeRe) { console.error('用法：node tools/terrain-edge.mjs <原始.glb> <站 id> --node "<正則>" [--print]'); process.exit(2); }

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src);
const mul = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]];
const re = new RegExp(nodeRe);

// 位置一樣的頂點（不管在哪個面組）算同一點
const ids = new Map(), P = [];
const vid = (v) => { const k = v.map((x) => Math.round(x * 500)).join('_'); if (!ids.has(k)) { ids.set(k, P.length); P.push(v); } return ids.get(k); };
const edges = new Map(); let tris = 0; const used = [];
for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh();
  if (!mesh || !re.test(node.getName())) continue;
  used.push(node.getName());
  const world = node.getWorldMatrix();
  for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute('POSITION'), idx = prim.getIndices();
    const count = idx ? idx.getCount() : pos.getCount(), at = (i) => (idx ? idx.getScalar(i) : i);
    const V = []; for (let i = 0; i < pos.getCount(); i++) V.push(vid(mul(world, pos.getElement(i, []))));
    for (let i = 0; i < count; i += 3) {
      const t = [V[at(i)], V[at(i + 1)], V[at(i + 2)]];
      if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue;
      tris++;
      for (let k = 0; k < 3; k++) {
        const a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3], key = a < b ? a + '_' + b : b + '_' + a;
        const e = edges.get(key); if (e) e.n++; else edges.set(key, { n: 1, a, b, c });
      }
    }
  }
}
if (!used.length) { console.error('找不到地形零件'); process.exit(1); }
const border = [...edges.values()].filter((e) => e.n === 1);
// 每條邊界邊往外的方向：水平、垂直於邊、背對同一個三角面的第三個點
const out = new Map(), next = new Map();
const push = (m, k, v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v); };
for (const e of border) {
  const A = P[e.a], B = P[e.b], C = P[e.c];
  let nx = B[2] - A[2], nz = -(B[0] - A[0]); const len = Math.hypot(nx, nz) || 1; nx /= len; nz /= len;
  if ((C[0] - A[0]) * nx + (C[2] - A[2]) * nz > 0) { nx = -nx; nz = -nz; }
  push(out, e.a, [nx, nz]); push(out, e.b, [nx, nz]); push(next, e.a, e.b); push(next, e.b, e.a);
}
// 把邊接成一圈一圈
const seen = new Set(), loops = [];
for (const start of next.keys()) {
  if (seen.has(start)) continue;
  const loop = []; let cur = start, prev = -1;
  while (cur !== undefined && !seen.has(cur)) {
    seen.add(cur); loop.push(cur);
    const nb = next.get(cur).filter((v) => v !== prev && !seen.has(v));
    prev = cur; cur = nb[0];
  }
  if (loop.length >= 3) loops.push(loop);
}
loops.sort((a, b) => b.length - a.length);
const r2 = (v) => Math.round(v * 100) / 100;
const data = loops.map((loop) => loop.flatMap((v) => {
  const ns = out.get(v); let nx = 0, nz = 0; for (const n of ns) { nx += n[0]; nz += n[1]; }
  const len = Math.hypot(nx, nz) || 1;
  return [r2(P[v][0]), r2(P[v][1]), r2(P[v][2]), r2(nx / len), r2(nz / len)];
}));
const js = `// 自動產生的地形外緣（tools/terrain-edge.mjs），不要手改。要改就重跑：
// node tools/terrain-edge.mjs <原始.glb> ${id} --node "${nodeRe.replace(/\\/g, '\\\\')}"
// 地形零件：${used.join('、')}（${tris} 面，邊界 ${border.length} 段，${loops.length} 圈）
// 座標是原模型的座標。每圈是一串 x, y, z, nx, nz（nx、nz 是水平往外的方向）；一圈的最後一點接回第一點。
export const EDGE = ${JSON.stringify(data)};
`;
await mkdir(resolve(ROOT, 'stations', id), { recursive: true });
await writeFile(resolve(ROOT, 'stations', id, 'edge.js'), js);
console.log(`地形零件 ${used.join('、')}：${tris} 面，邊界 ${border.length} 段，接成 ${loops.length} 圈（每圈點數 ${loops.map((l) => l.length).join('、')}）`);
for (const [i, loop] of loops.entries()) {
  const ys = loop.map((v) => P[v][1]);
  console.log(`  第 ${i + 1} 圈：高度 ${Math.min(...ys).toFixed(2)} ～ ${Math.max(...ys).toFixed(2)}，x ${Math.min(...loop.map((v) => P[v][0])).toFixed(1)} ～ ${Math.max(...loop.map((v) => P[v][0])).toFixed(1)}，z ${Math.min(...loop.map((v) => P[v][2])).toFixed(1)} ～ ${Math.max(...loop.map((v) => P[v][2])).toFixed(1)}`);
}
if (args.includes('--print')) for (const loop of loops) console.log(loop.filter((_, i) => i % 25 === 0).map((v) => P[v].map((x) => x.toFixed(1)).join(',') + ' →' + out.get(v)[0].map((x) => x.toFixed(2)).join(',')).join('\n'));
console.log('存到', `stations/${id}/edge.js`);
