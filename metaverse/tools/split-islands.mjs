// 把一個零件裡「某個材質的面」依連通塊分開，會動的那些搬到新零件，站裡才抓得到、轉得動。
// 例：風車的葉片、輪軸和帽子底下那一圈環是同一個材質、同一個零件；葉片要轉，環不能跟著轉。
// 用法：node tools/split-islands.mjs <原始.glb> <輸出.glb> --node "<正則>" --mat "<材質名>" --suffix <新零件的字尾> [--stay-flat 0.3]
//   --node       哪些零件要拆（比對零件名）
//   --mat        拆哪個材質的面
//   --suffix     新零件叫「原名_字尾」，位置和原零件一樣
//   --stay-flat  高度不到這個數、而且寬和深都超過它十倍的連通塊留在原零件（扁扁的一圈環、一片板）
// 輸出的檔再交給 import-glb.mjs（要加 --keep-nodes）。拆了什麼要寫進該站的班檔。
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const [src, out] = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
const nodeRe = opt('--node'), matName = opt('--mat'), suffix = opt('--suffix'), flat = +opt('--stay-flat', 0);
if (!src || !out || !nodeRe || !matName || !suffix) { console.error('用法：node tools/split-islands.mjs <原始.glb> <輸出.glb> --node "<正則>" --mat "<材質名>" --suffix <字尾> [--stay-flat 0.3]'); process.exit(2); }

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src);
const mul = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]];
const re = new RegExp(nodeRe);
const buffer = doc.getRoot().listBuffers()[0];
const scene = doc.getRoot().listScenes()[0];

// 從一個面組挑出一部分三角面，頂點重新編號，做成新的面組
function subset(prim, tris) {
  const idx = prim.getIndices(), n = prim.getAttribute('POSITION').getCount();
  const at = (i) => (idx ? idx.getScalar(i) : i);
  const map = new Int32Array(n).fill(-1), order = [], index = [];
  for (const t of tris) for (let k = 0; k < 3; k++) { const v = at(t * 3 + k); if (map[v] < 0) { map[v] = order.length; order.push(v); } index.push(map[v]); }
  const p = doc.createPrimitive().setMaterial(prim.getMaterial()).setMode(prim.getMode());
  for (const sem of prim.listSemantics()) {
    const a = prim.getAttribute(sem), size = a.getElementSize(), arr = new (a.getArray().constructor)(order.length * size), el = [];
    order.forEach((v, i) => { a.getElement(v, el); for (let k = 0; k < size; k++) arr[i * size + k] = el[k]; });
    p.setAttribute(sem, doc.createAccessor().setType(a.getType()).setNormalized(a.getNormalized()).setArray(arr).setBuffer(buffer));
  }
  p.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(index)).setBuffer(buffer));
  return p;
}

let did = 0;
for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh();
  if (!mesh || !re.test(node.getName())) continue;
  const world = node.getWorldMatrix();
  for (const prim of mesh.listPrimitives()) {
    if (prim.getMaterial()?.getName() !== matName) continue;
    const pos = prim.getAttribute('POSITION'), idx = prim.getIndices();
    const count = idx ? idx.getCount() : pos.getCount(), at = (i) => (idx ? idx.getScalar(i) : i);
    const W = []; for (let i = 0; i < pos.getCount(); i++) W.push(mul(world, pos.getElement(i, [])));
    // 位置一樣的頂點算同一點，連通塊用並查集找
    const ids = new Map(), par = [];
    const find = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
    const vid = W.map((v) => { const k = v.map((x) => Math.round(x * 10000)).join('_'); if (!ids.has(k)) { ids.set(k, par.length); par.push(par.length); } return ids.get(k); });
    for (let i = 0; i < count; i += 3) { const a = find(vid[at(i)]); par[find(vid[at(i + 1)])] = a; par[find(vid[at(i + 2)])] = a; }
    const isl = new Map();
    for (let t = 0; t < count / 3; t++) {
      const r = find(vid[at(t * 3)]);
      if (!isl.has(r)) isl.set(r, { tris: [], mn: [1e9, 1e9, 1e9], mx: [-1e9, -1e9, -1e9] });
      const o = isl.get(r); o.tris.push(t);
      for (let k = 0; k < 3; k++) { const v = W[at(t * 3 + k)]; for (let c = 0; c < 3; c++) { o.mn[c] = Math.min(o.mn[c], v[c]); o.mx[c] = Math.max(o.mx[c], v[c]); } }
    }
    const stay = [], move = [];
    for (const o of isl.values()) {
      const h = o.mx[1] - o.mn[1], w = o.mx[0] - o.mn[0], d = o.mx[2] - o.mn[2];
      (flat > 0 && h <= flat && w >= 10 * h && d >= 10 * h ? stay : move).push(o);
    }
    if (!move.length) continue;
    const moved = subset(prim, move.flatMap((o) => o.tris));
    const child = doc.createNode(`${node.getName()}_${suffix}`).setMesh(doc.createMesh(`${node.getName()}_${suffix}`).addPrimitive(moved))
      .setTranslation(node.getTranslation()).setRotation(node.getRotation()).setScale(node.getScale());
    const parent = node.getParentNode(); if (parent) parent.addChild(child); else scene.addChild(child);
    mesh.removePrimitive(prim);
    if (stay.length) mesh.addPrimitive(subset(prim, stay.flatMap((o) => o.tris)));
    did++;
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (const o of move) for (let c = 0; c < 3; c++) { mn[c] = Math.min(mn[c], o.mn[c]); mx[c] = Math.max(mx[c], o.mx[c]); }
    console.log(`${node.getName()}：${isl.size} 個連通塊，${move.length} 個搬到「${child.getName()}」（${move.reduce((s, o) => s + o.tris.length, 0)} 面，範圍 ${mn.map((v) => v.toFixed(2))} ～ ${mx.map((v) => v.toFixed(2))}），${stay.length} 個留在原零件（${stay.reduce((s, o) => s + o.tris.length, 0)} 面）`);
  }
}
if (!did) { console.error('沒有拆到任何東西：零件名或材質名對不上'); process.exit(1); }
await io.write(out, doc);
console.log('存到', out);
