import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { getBounds } from '@gltf-transform/functions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(process.argv[2]);
const f = (a) => a.map((v) => v.toFixed(1).padStart(7)).join(' ');
for (const n of doc.getRoot().listNodes()) {
  const b = getBounds(n);
  const m = n.getMesh();
  let tris = 0; const mats = new Set();
  if (m) for (const p of m.listPrimitives()) { tris += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3; const mt = p.getMaterial(); if (mt) mats.add(mt.getName() + (mt.getEmissiveFactor().some((v) => v > 0) ? '*E' + mt.getEmissiveStrength?.() : '')); }
  console.log(n.getName().padEnd(12, '　'), 'min', f(b.min), '| max', f(b.max), '| tris', String(tris | 0).padStart(6), '|', [...mats].join(','));
}
for (const mt of doc.getRoot().listMaterials()) {
  const ext = mt.getExtension('KHR_materials_emissive_strength');
  console.log('MAT', mt.getName(), 'base', mt.getBaseColorFactor().map((v) => v.toFixed(2)).join(','), 'emis', mt.getEmissiveFactor().map((v) => v.toFixed(2)).join(','), ext ? 'x' + ext.getEmissiveStrength() : '', 'alpha', mt.getAlphaMode(), 'rough', mt.getRoughnessFactor().toFixed(2), 'metal', mt.getMetallicFactor().toFixed(2));
}
