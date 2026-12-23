// 模型進站：讀一個 .glb，印出尺寸與面數，瘦身後存成 stations/<站 id>/model.glb。
// 用法：node tools/import-glb.mjs <原始.glb> <站 id> [--keep-nodes] [--drop 零件名,零件名] [--max-tris 180000] [--tex 1024]
//   --keep-nodes  不把零件合併（這一站的互動要抓個別零件時用）
//   --drop        不帶進站的零件（原圖的遠景、整片地形這類只為算圖鏡位做的東西）
//   每個零件各自多大：node tools/inspect-nodes.mjs <原始.glb>
//   只想看數字不想存：node tools/import-glb.mjs <原始.glb> --inspect
import { mkdir, stat } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, flatten, join, weld, prune, simplify, textureCompress, meshopt, getBounds, instance } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const [src, id] = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && ['--max-tris', '--tex', '--drop'].includes(args[i - 1])));
if (!src) { console.error('用法：node tools/import-glb.mjs <原始.glb> <站 id>'); process.exit(2); }

await MeshoptEncoder.ready; await MeshoptDecoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

function stats(doc) {
  const root = doc.getRoot();
  let tris = 0, prims = 0;
  for (const mesh of root.listMeshes()) for (const p of mesh.listPrimitives()) {
    prims++;
    const idx = p.getIndices(), pos = p.getAttribute('POSITION');
    tris += Math.floor((idx ? idx.getCount() : pos ? pos.getCount() : 0) / 3);
  }
  const scene = root.getDefaultScene() || root.listScenes()[0];
  const b = getBounds(scene);
  const size = b.max.map((v, i) => +(v - b.min[i]).toFixed(2));
  return {
    節點: root.listNodes().length, 網格: root.listMeshes().length, 繪製批次: prims, 三角面: tris,
    材質: root.listMaterials().length, 貼圖: root.listTextures().length, 動畫: root.listAnimations().length,
    '尺寸 x(寬) y(高) z(深)': size, 最低點y: +b.min[1].toFixed(2),
    零件名: root.listNodes().map((n) => n.getName()).filter(Boolean).slice(0, 40),
  };
}

const doc = await io.read(resolve(src));
const before = stats(doc);
const srcBytes = (await stat(resolve(src))).size;
console.log('── 原始 ──', (srcBytes / 1e6).toFixed(2) + ' MB');
console.log(JSON.stringify(before, null, 1));
if (flag('--inspect') || !id) process.exit(0);

const drop = new Set((opt('--drop', '') || '').split(',').map((v) => v.trim()).filter(Boolean));
if (drop.size) {
  const gone = [];
  for (const n of doc.getRoot().listNodes()) if (drop.has(n.getName())) { gone.push(n.getName()); n.dispose(); }
  const miss = [...drop].filter((n) => !gone.includes(n));
  console.log('拿掉的零件：', gone.join('、') || '（無）', miss.length ? `｜找不到：${miss.join('、')}` : '');
}
const maxTris = +opt('--max-tris', 180000);
const tex = +opt('--tex', 1024);
const steps = [dedup(), prune()];
if (!flag('--keep-nodes')) steps.push(instance({ min: 8 }), flatten(), join({ keepNamed: false }));
steps.push(weld());
if (before.三角面 > maxTris) steps.push(simplify({ simplifier: MeshoptSimplifier, ratio: maxTris / before.三角面, error: 0.002 }));
if (before.貼圖 > 0) steps.push(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [tex, tex], quality: 82 }));
steps.push(prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await doc.transform(...steps);

const out = resolve(ROOT, 'stations', id, 'model.glb');
await mkdir(dirname(out), { recursive: true });
await io.write(out, doc);
const outBytes = (await stat(out)).size;
const after = stats(await io.read(out));
console.log('── 進站後 ──', (outBytes / 1e6).toFixed(2) + ' MB', '→', out.replace(ROOT + '/', ''));
console.log(JSON.stringify({ ...after, 零件名: undefined }, null, 1));
