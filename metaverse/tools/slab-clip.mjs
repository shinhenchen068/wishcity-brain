// 把一大塊平板（碼頭、廣場、平台這種「上面是平的」的零件）照一個多邊形切小。
// trim-glb.mjs 只能照 x 或 z 直直地切；平板的邊是斜的、或要切成梯形的時候用這一支。
// 用法：node tools/slab-clip.mjs <原始.glb> <輸出.glb> --node <零件名> --poly "x,z x,z x,z …" [--bottom <y>]
//   --poly    切完要留下的範圍（原模型的座標，照順序繞一圈，順時針逆時針都可以）。
//             每一點、每一邊的中點都要落在原本那塊平板的上面，超出去就不做（只能切小，不能長出原本沒有的地）。
//   --bottom  側面往下做到多高（預設：原本那塊板的最低點）
// 做出來的是：上面一片（高度＝原本的頂面）加一圈側面，材質用原本的。底面不做。
// 輸出的檔再交給 trim-glb.mjs 或 import-glb.mjs。切了什麼要寫進該站的 rough。
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

const apply = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]];
function invert(m) {
  const a = Array.from(m), n = 4, inv = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const at = (M, r, c) => M[c * 4 + r];
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(at(a, r, c)) > Math.abs(at(a, p, c))) p = r;
    if (Math.abs(at(a, p, c)) < 1e-12) throw new Error('零件的位置矩陣沒辦法反轉');
    for (let k = 0; k < n; k++) { [a[k * 4 + c], a[k * 4 + p]] = [a[k * 4 + p], a[k * 4 + c]]; [inv[k * 4 + c], inv[k * 4 + p]] = [inv[k * 4 + p], inv[k * 4 + c]]; }
    const d = at(a, c, c);
    for (let k = 0; k < n; k++) { a[k * 4 + c] /= d; inv[k * 4 + c] /= d; }
    for (let r = 0; r < n; r++) if (r !== c) { const f = at(a, r, c); for (let k = 0; k < n; k++) { a[k * 4 + r] -= f * a[k * 4 + c]; inv[k * 4 + r] -= f * inv[k * 4 + c]; } }
  }
  return inv;
}

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1]; };
const files = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && ['--node', '--poly', '--bottom'].includes(args[i - 1])));
const [src, out] = files, name = opt('--node');
let poly = (opt('--poly') || '').trim().split(/\s+/).filter(Boolean).map((p) => p.split(',').map(Number));
if (!src || !out || !name || poly.length < 3 || poly.some((p) => p.length !== 2 || p.some(Number.isNaN))) {
  console.error('用法：node tools/slab-clip.mjs <原始.glb> <輸出.glb> --node <零件名> --poly "x,z x,z x,z …" [--bottom <y>]');
  process.exit(2);
}

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src);
const node = doc.getRoot().listNodes().find((n) => n.getName() === name && n.getMesh());
if (!node) { console.error(`找不到零件：${name}`); process.exit(1); }
const prims = node.getMesh().listPrimitives();
if (prims.length !== 1) { console.error(`${name} 有 ${prims.length} 種材質，這支工具只處理單一材質的平板`); process.exit(1); }
const prim = prims[0], M = node.getWorldMatrix(), inv = invert(M);

// 原本那塊板：最高、最低，還有朝上的那些三角面（在 xz 平面上的投影）
const pos = prim.getAttribute('POSITION'), idx = prim.getIndices();
const P = [];
for (let i = 0; i < pos.getCount(); i++) P.push(apply(M, pos.getElement(i, [])));
const count = idx ? idx.getCount() : pos.getCount(), I = (i) => (idx ? idx.getScalar(i) : i);
const top = Math.max(...P.map((p) => p[1])), low = Math.min(...P.map((p) => p[1]));
const tops = [];
for (let t = 0; t + 2 < count; t += 3) {
  const [a, b, c] = [P[I(t)], P[I(t + 1)], P[I(t + 2)]];
  if (Math.min(a[1], b[1], c[1]) < top - 0.01) continue;
  tops.push([a, b, c]);
}
if (!tops.length) { console.error(`${name} 沒有平的頂面`); process.exit(1); }
const EPS = 0.02;
const inTri = (x, z, [a, b, c]) => {
  const s = (p, q) => (q[0] - p[0]) * (z - p[2]) - (q[2] - p[2]) * (x - p[0]);
  const d1 = s(a, b), d2 = s(b, c), d3 = s(c, a), len = (p, q) => Math.hypot(q[0] - p[0], q[2] - p[2]) || 1;
  const e1 = d1 / len(a, b), e2 = d2 / len(b, c), e3 = d3 / len(c, a);
  return (e1 >= -EPS && e2 >= -EPS && e3 >= -EPS) || (e1 <= EPS && e2 <= EPS && e3 <= EPS);
};
const onSlab = (x, z) => tops.some((t) => inTri(x, z, t));
const outside = [];
poly.forEach(([x, z], i) => {
  const [nx, nz] = poly[(i + 1) % poly.length];
  if (!onSlab(x, z)) outside.push(`(${x}, ${z})`);
  if (!onSlab((x + nx) / 2, (z + nz) / 2)) outside.push(`(${x}, ${z})→(${nx}, ${nz}) 的中點`);
});
if (outside.length) { console.error(`多邊形超出 ${name} 原本的範圍：${outside.join('、')}`); process.exit(1); }

// 繞行方向統一成「從上面看，x 朝右、z 朝上的時候逆時針」
const area = poly.reduce((s, [x, z], i) => { const [nx, nz] = poly[(i + 1) % poly.length]; return s + x * nz - nx * z; }, 0) / 2;
if (area < 0) poly = poly.reverse();
// 頂面切成三角形（切耳朵法，凹的多邊形也可以）
const tris = [];
{
  const ids = poly.map((_, i) => i);
  const cross = (a, b, c) => (poly[b][0] - poly[a][0]) * (poly[c][1] - poly[a][1]) - (poly[b][1] - poly[a][1]) * (poly[c][0] - poly[a][0]);
  const within = (p, a, b, c) => cross(a, b, p) > 1e-9 && cross(b, c, p) > 1e-9 && cross(c, a, p) > 1e-9;
  let guard = 0;
  while (ids.length > 3 && guard++ < 10000) {
    let cut = false;
    for (let i = 0; i < ids.length; i++) {
      const a = ids[(i + ids.length - 1) % ids.length], b = ids[i], c = ids[(i + 1) % ids.length];
      if (cross(a, b, c) <= 1e-9) continue;
      if (ids.some((p) => p !== a && p !== b && p !== c && within(p, a, b, c))) continue;
      tris.push([a, b, c]); ids.splice(i, 1); cut = true; break;
    }
    if (!cut) { console.error('多邊形切不開（是不是有邊交叉了？）'); process.exit(1); }
  }
  tris.push(ids);
}

const bottom = opt('--bottom') === undefined ? low : +opt('--bottom');
const vp = [], vn = [], vi = [];
const push = (w, n) => { const l = apply(inv, w); vp.push(l[0], l[1], l[2]); vn.push(n[0], n[1], n[2]); return vp.length / 3 - 1; };
// 頂面（x 朝右、z 朝上逆時針 → 要朝上的話，三角形的頂點順序要反過來）
const topIds = poly.map(([x, z]) => push([x, top, z], [0, 1, 0]));
for (const [a, b, c] of tris) vi.push(topIds[a], topIds[c], topIds[b]);
// 側面：每一邊一片，朝外
poly.forEach(([x, z], i) => {
  const [nx, nz] = poly[(i + 1) % poly.length];
  const len = Math.hypot(nx - x, nz - z) || 1, n = [(nz - z) / len, 0, -(nx - x) / len];
  const a = push([x, top, z], n), b = push([nx, top, nz], n), c = push([nx, bottom, nz], n), d = push([x, bottom, z], n);
  vi.push(a, b, c, a, c, d);
});
// 法線是照世界座標寫的；零件有旋轉或縮放的話就不對了，先擋掉
const rot = [M[0], M[1], M[2], M[4], M[5], M[6], M[8], M[9], M[10]], ident = [1, 0, 0, 0, 1, 0, 0, 0, 1];
if (rot.some((v, i) => Math.abs(v - ident[i]) > 1e-6)) { console.error(`${name} 有旋轉或縮放，這支工具不處理`); process.exit(1); }

const buffer = doc.getRoot().listBuffers()[0];
for (const s of prim.listSemantics()) if (s !== 'POSITION' && s !== 'NORMAL') prim.setAttribute(s, null);
prim.setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(vp)).setBuffer(buffer));
prim.setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(vn)).setBuffer(buffer));
prim.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(vi)).setBuffer(buffer));
await io.write(out, doc);
const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
console.log(`${name}　原本 ${(Math.max(...P.map((p) => p[0])) - Math.min(...P.map((p) => p[0]))).toFixed(1)} × ${(Math.max(...P.map((p) => p[2])) - Math.min(...P.map((p) => p[2]))).toFixed(1)} m，${count / 3} 面`);
console.log(`　　　切成 ${(Math.max(...xs) - Math.min(...xs)).toFixed(1)} × ${(Math.max(...zs) - Math.min(...zs)).toFixed(1)} m 的 ${poly.length} 邊形，${vi.length / 3} 面；頂面高 ${top.toFixed(2)}，側面做到 ${bottom.toFixed(2)}`);
console.log(`寫好了：${out}`);
