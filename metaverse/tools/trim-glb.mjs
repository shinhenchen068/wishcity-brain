// 把太長的零件截短：有些站的月台、軌道、列車在原模型裡長兩三百公尺，放不進建地。
// 用法：node tools/trim-glb.mjs <原始.glb> <輸出.glb> --clamp "<正則>=<最小>,<最大>" [--cut "<正則>=<最小>,<最大>"] [--axis z]
//   --clamp  整個面都在範圍外的丟掉；跨在邊界上的，把頂點壓回邊界。長條的箱子、鋼軌會變短，斷面是平的。
//   --cut    只要有一個頂點在範圍外，整個面丟掉。一節一節的東西（列車）用這個，從接縫整節拿掉。
//   可以寫很多組；比對的是零件名（node tools/inspect-nodes.mjs 看得到）。座標是原模型的座標，預設只看 z。
//   最小或最大不想限制就留空，例：--cut "^列車_=-98.55,"
// 輸出的檔再交給 import-glb.mjs。截了什麼要寫進該站的 rough。
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

// 4×4 矩陣（欄優先）乘一個點、求反矩陣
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
const files = [], rules = [];
let axis = 2;
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--clamp' || a === '--cut') {
    const v = args[++i], k = v.lastIndexOf('=');
    const [lo, hi] = v.slice(k + 1).split(',');
    rules.push({ mode: a.slice(2), re: new RegExp(v.slice(0, k)), lo: lo === '' || lo === undefined ? -Infinity : +lo, hi: hi === '' || hi === undefined ? Infinity : +hi });
  } else if (a === '--axis') axis = 'xyz'.indexOf(args[++i]);
  else files.push(a);
}
const [src, out] = files;
if (!src || !out || !rules.length || axis < 0) { console.error('用法：node tools/trim-glb.mjs <原始.glb> <輸出.glb> --clamp "<正則>=<最小>,<最大>" [--cut "<正則>=<最小>,<最大>"] [--axis z]'); process.exit(2); }

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src);
const buffer = doc.getRoot().listBuffers()[0];
const report = [];

for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh(); if (!mesh) continue;
  const rule = rules.find((r) => r.re.test(node.getName())); if (!rule) continue;
  const M = node.getWorldMatrix(), inv = invert(M);
  let before = 0, after = 0;
  for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute('POSITION').clone();
    const arr = pos.getArray();
    if (!(arr instanceof Float32Array)) throw new Error(`${node.getName()}：頂點不是浮點數，這支工具不處理壓過的檔`);
    const idx = prim.getIndices();
    const n = idx ? idx.getCount() : pos.getCount();
    const I = (i) => (idx ? idx.getScalar(i) : i);
    const world = (i) => apply(M, [arr[i * 3], arr[i * 3 + 1], arr[i * 3 + 2]]);
    const keep = [], touched = new Set();
    for (let t = 0; t + 2 < n; t += 3) {
      const ids = [I(t), I(t + 1), I(t + 2)], v = ids.map((i) => world(i)[axis]);
      const below = v.filter((x) => x < rule.lo).length, above = v.filter((x) => x > rule.hi).length;
      before++;
      if (rule.mode === 'cut' ? below + above > 0 : below === 3 || above === 3) continue;
      keep.push(...ids); ids.forEach((i) => touched.add(i)); after++;
    }
    if (rule.mode === 'clamp') for (const i of touched) {
      const w = world(i);
      if (w[axis] >= rule.lo && w[axis] <= rule.hi) continue;
      w[axis] = Math.min(rule.hi, Math.max(rule.lo, w[axis]));
      const l = apply(inv, w);
      arr[i * 3] = l[0]; arr[i * 3 + 1] = l[1]; arr[i * 3 + 2] = l[2];
    }
    if (!keep.length) { prim.dispose(); continue; }
    pos.setArray(arr);
    prim.setAttribute('POSITION', pos);
    prim.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(keep)).setBuffer(buffer));
  }
  if (!mesh.listPrimitives().length) node.setMesh(null);
  report.push(`${node.getName()}　${rule.mode}　${before} → ${after} 面`);
}
await io.write(out, doc);
console.log(report.join('\n'));
console.log(`寫好了：${out}`);
