// 第 1 站 · 燈橋
// 玩法：走上橋，經過的紙燈籠會一盞一盞亮起來；22 盞全亮，橋下的水面也跟著亮。
// 模型來自 3D 建築班〈01_燈橋〉。原模型的橋沿 -Z 伸出去 24 公尺，橋頭鋪面在 z=0..10.6。
// 這裡的座標都用「建地座標」：+Z 朝起點廣場；模型原點 (−0.5, 0, −7.5) 對到建地中心。

import { makeGlints } from '../_shared/glints.js';

const ORIGIN = { x: -0.5, z: -7.5 };          // 要跟 stations.json 的 origin 一致
const WATER_Y = 0.12;
const WATER_DIM = 0.3;                          // 水的底色壓到幾成（不反光的材質會被月光照亮，不壓會是一片亮藍）
const GLINT_K = 0.62;                          // 燈籠全亮時，水面上那片倒影多亮
const mx = (lx) => lx + ORIGIN.x;              // 建地座標 → 模型座標
const mz = (lz) => lz + ORIGIN.z;

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// 橋面頂的高度（模型座標）：兩端 1.0、中間拱到 2.0
const deckTop = (z) => 1.0 + 1.0 * (1 - ((z + 12) / 12) ** 2);

export function setup({ THREE, station, model, plot, world, ui, player, camera }) {
  plot.updateWorldMatrix(true, true);
  const group = new THREE.Group();
  plot.add(group);

  // ── 水面：一片長橢圓的池子，橋從上面跨過去 ──
  const RX = 14, RZ = 21.5;
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(1, 72),
    new THREE.MeshLambertMaterial({ color: new THREE.Color(0x0a1630).multiplyScalar(WATER_DIM), emissive: 0x16224a, emissiveIntensity: 0.35 })   // 不用會反光的材質（第 22 班改的）：世界的粉紅補光和光子自己的燈會在水上燒出一道亮直條。橋上圖書館的運河是同一個做法
  );
  water.rotation.x = -Math.PI / 2;
  water.scale.set(RX, RZ, 1);
  water.position.y = WATER_Y;
  const rim = new THREE.Mesh(
    new THREE.RingGeometry(0.992, 1, 96),
    new THREE.MeshBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.85 })
  );
  rim.rotation.x = -Math.PI / 2;
  rim.scale.set(RX, RZ, 1);
  rim.position.y = WATER_Y + 0.02;
  group.add(water, rim);

  // ── 兩岸：原模型的整片岸地太大沒帶進來，這裡補兩塊剛好夠站的土丘 ──
  const bankMat = new THREE.MeshStandardMaterial({ color: 0x1c2a1a, roughness: 0.9 });
  const near = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.16, 0.95, 48), bankMat);
  near.scale.set(12, 1, 7.6);
  near.position.set(-0.5 - ORIGIN.x, 0.475, 5 - ORIGIN.z);
  const far = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.25, 0.9, 32), bankMat);
  far.scale.set(5.2, 1, 3.6);
  far.position.set(0 - ORIGIN.x, 0.45, -26.4 - ORIGIN.z);
  group.add(near, far);

  // ── 把 22 盞紙燈籠拆成一盞一盞，才能各自點亮 ──
  const src = model.getObjectByName('燈籠') || findByMaterial(model, '燈籠_紙');
  const lanterns = [];
  if (src?.isMesh) {
    const geo = src.geometry, pos = geo.attributes.position, idx = geo.index;
    const triCount = (idx ? idx.count : pos.count) / 3;
    const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const tris = [];
    for (let i = 0; i < triCount; i++) {
      for (let k = 0; k < 3; k++) {
        const vi = idx ? idx.getX(i * 3 + k) : i * 3 + k;
        v[k].fromBufferAttribute(pos, vi).applyMatrix4(src.matrixWorld);
        plot.worldToLocal(v[k]);
      }
      tris.push({ p: [v[0].clone(), v[1].clone(), v[2].clone()], x: (v[0].x + v[1].x + v[2].x) / 3, z: (v[0].z + v[1].z + v[2].z) / 3 });
    }
    for (const side of [-1, 1]) {
      const list = tris.filter((t) => Math.sign(t.x - (0 - ORIGIN.x)) === side).sort((a, b) => b.z - a.z);
      let cluster = [];
      const flush = () => { if (cluster.length) lanterns.push(makeLantern(cluster)); cluster = []; };
      for (let i = 0; i < list.length; i++) {
        if (i && list[i - 1].z - list[i].z > 0.8) flush();
        cluster.push(list[i]);
      }
      flush();
    }
    src.visible = false;
  }

  function makeLantern(cluster) {
    const arr = new Float32Array(cluster.length * 9);
    const c = new THREE.Vector3();
    cluster.forEach((t, i) => t.p.forEach((p, k) => { arr.set([p.x, p.y, p.z], i * 9 + k * 3); c.add(p); }));
    c.multiplyScalar(1 / (cluster.length * 3));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    g.computeVertexNormals();
    // 原模型有一側的燈籠面是反的，所以兩面都畫
    const mat = new THREE.MeshStandardMaterial({ color: 0xf2a24e, emissive: 0xff7a1f, emissiveIntensity: 0.1, roughness: 0.7, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, mat);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: world.glow, color: 0xff9a3c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.position.copy(c);
    halo.scale.setScalar(1.7);
    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(1.5, 20),
      new THREE.MeshBasicMaterial({ map: world.glow, color: 0xffa648, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(c.x + Math.sign(c.x - (0 - ORIGIN.x)) * 0.9, WATER_Y + 0.03, c.z);
    group.add(mesh, halo, pool);
    return { mesh, mat, halo, pool, c, lit: false, glow: 0 };
  }

  // 橋上四盞共用的燈，亮度跟著已點亮的燈籠數走
  const lights = [-3, -9, -15, -21].map((z) => {
    const l = new THREE.PointLight(0xffa24a, 0, 22, 1.7);
    l.position.set(0 - ORIGIN.x, 3.2, z - ORIGIN.z);
    group.add(l);
    return l;
  });

  // 燈籠映在水上：每一盞一片暖光，跟著鏡頭走（水面不反光以後補的）
  const glintLights = lanterns.map((L) => ({ x: L.c.x, y: L.c.y, z: L.c.z, size: 1.1, k: 0 }));
  const glints = makeGlints({ THREE, parent: group, y: WATER_Y, ellipse: { cx: 0, cz: 0, rx: RX, rz: RZ }, lights: glintLights, color: 0xffa648 });

  let lit = 0, done = false, celebrate = 0;
  const total = lanterns.length;
  const p = new THREE.Vector3();

  return {
    lanterns,
    get lit() { return lit; },
    get water() { return { type: water.material.type, glints: glints.shown }; },

    // 玩家腳下的高度：橋面、兩岸土丘，其餘是水面
    heightAt(lx, lz) {
      const x = mx(lx), z = mz(lz);
      let h = 0;
      const eNear = ((x + 0.5) / 12) ** 2 + ((z - 5) / 7.6) ** 2;
      if (eNear < 1.3) h = Math.max(h, 1.0 * (1 - smooth(0.74, 1.3, eNear)));
      const eFar = (x / 5.2) ** 2 + ((z + 26.4) / 3.6) ** 2;
      if (eFar < 1.5) h = Math.max(h, 0.95 * (1 - smooth(0.8, 1.5, eFar)));
      if (Math.abs(x) < 2.45 && z < 0.5 && z > -24.5) h = Math.max(h, deckTop(Math.min(0, Math.max(-24, z))));
      return h;
    },

    onInteract() {
      return done
        ? `${total} 盞燈籠都亮了。`
        : `已經點亮 ${lit} / ${total} 盞。走上橋，經過的燈籠會亮起來。`;
    },

    update(dt, t) {
      p.copy(station.toLocal(player.pos));
      for (const L of lanterns) {
        if (!L.lit && Math.abs(p.z - L.c.z) < 1.5 && Math.abs(p.x - (0 - ORIGIN.x)) < 3.2 && !player.locked) {
          L.lit = true;
          lit++;
          if (lit === total && !done) {
            done = true;
            celebrate = 1;
            ui.toast(`${total} 盞都亮了，燈橋開燈`, 4200);
          } else if (lit === 1) ui.toast('燈籠亮了。往前走，一盞一盞點起來');
        }
        if (L.lit && L.glow < 1) L.glow = Math.min(1, L.glow + dt * 2.2);
        const flick = 0.92 + Math.sin(t * 5.3 + L.c.z * 1.7) * 0.08;
        L.mat.emissiveIntensity = 0.1 + L.glow * 1.35 * flick;
        L.halo.material.opacity = L.glow * 0.42 * flick;
        L.pool.material.opacity = L.glow * (0.22 + celebrate * 0.2);
      }
      lanterns.forEach((L, i) => { glintLights[i].k = L.glow * GLINT_K * (0.92 + Math.sin(t * 5.3 + L.c.z * 1.7) * 0.08); });
      glints.update(camera);
      const k = total ? lit / total : 0;
      lights.forEach((l) => { l.intensity = 26 * k; });
      if (celebrate > 0) celebrate = Math.max(0, celebrate - dt * 0.25);
      water.material.emissiveIntensity = 0.35 + k * 0.5 + celebrate * 0.8;
    },

    dispose() { glints.dispose(); plot.remove(group); },
  };
}

function findByMaterial(root, name) {
  let hit = null;
  root.traverse((o) => { if (!hit && o.isMesh && o.material?.name === name) hit = o; });
  return hit;
}
