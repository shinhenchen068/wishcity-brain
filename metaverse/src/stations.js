// 車站：讀 world/stations.json，一站一塊建地＋一座月台。
// 模型（.glb）由近到遠一棟一棟載入；每站可以帶一個自己的互動模組 station.js。
import * as THREE from '../vendor/three.module.min.js';
import { GLTFLoader } from '../vendor/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/addons/libs/meshopt_decoder.module.js';
import { COLORS, RING, IS_TOUCH, polar, slotAngle } from './config.js';

const LOCAL = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

function labelSprite(lines, { color = '#ffffff', sub = '#c9bfff', scale = 9 } = {}) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 320;
  const g = c.getContext('2d');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = 'rgba(124,58,237,0.9)';
  g.shadowBlur = 24;
  g.fillStyle = color;
  g.font = '700 112px "Noto Sans TC","PingFang TC","Microsoft JhengHei","WenQuanYi Zen Hei",sans-serif';
  g.fillText(lines[0], 512, 120, 980);
  if (lines[1]) {
    g.shadowBlur = 10;
    g.fillStyle = sub;
    g.font = '500 56px "Noto Sans TC","PingFang TC","Microsoft JhengHei","WenQuanYi Zen Hei",sans-serif';
    g.fillText(lines[1], 512, 240, 980);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  sp.scale.set(scale, scale * (320 / 1024), 1);
  return sp;
}

function disposeTree(root) {
  root.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) {
      for (const v of Object.values(m)) if (v && v.isTexture) v.dispose();
      m.dispose();
    }
  });
}

class Station {
  constructor(data, scene) {
    this.data = data;
    this.id = data.id;
    this.angle = slotAngle(data.slot);
    this.state = 'idle';       // idle → loading → ready / missing
    this.module = null;
    this.modelRoot = null;
    this.radius = data.plotRadius ?? RING.plotRadius;   // 這一站的建地往廣場方向伸多遠
    // 建地中心離廣場多遠。一般就在建地環上；建地半徑超過 20 m 的大站往外推，讓靠廣場那一側的邊緣都停在同一圈（離圓心 112 m），不會壓到月台。
    this.ringRadius = data.ringRadius ?? Math.max(RING.plot, RING.plot - 20 + this.radius);
    this.center = polar(this.ringRadius, this.angle);
    this.platformPos = polar(RING.platform + 1.5, this.angle);
    this.hotspot = polar(this.ringRadius - this.radius - 1.5, this.angle);
    this.arrivePos = polar(Math.max(RING.platform + 4.5, this.ringRadius - this.radius - 9), this.angle);
    this._local = new THREE.Vector3();
    // 這一站把人帶到建地外面的時候（軌道溫室環：人在天上的環裡走），互動模組把它設成 true，
    // 人不管走到哪裡，腳下的高度都交給這一站的 heightAt 算；放人回地面的時候要設回 false。
    this.carry = false;

    // 建地：local +Z 朝起點廣場，模型正面預設也朝這邊
    this.plot = new THREE.Group();
    this.plot.position.copy(this.center);
    this.plot.lookAt(0, 0, 0);
    scene.add(this.plot);

    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(this.radius, this.radius + 0.5, 0.24, 64),
      new THREE.MeshStandardMaterial({ color: 0x1b1730, roughness: 0.75, metalness: 0.15 })
    );
    pad.position.y = 0.12;
    const edge = new THREE.Mesh(
      new THREE.TorusGeometry(this.radius, 0.07, 6, 96),
      new THREE.MeshBasicMaterial({ color: COLORS.primary })
    );
    edge.rotation.x = Math.PI / 2;
    edge.position.y = 0.26;
    if (data.pad !== false) this.plot.add(pad, edge);   // pad:false＝這一站自己鋪地（例如水面）

    // 模型還沒到之前的全像預覽框
    const h = 12;
    this.proxy = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.CylinderGeometry(RING.plotRadius * 0.55, RING.plotRadius * 0.55, h, 6, 1)),
      new THREE.LineBasicMaterial({ color: COLORS.cyan, transparent: true, opacity: 0.55 })
    );
    this.proxy.position.y = h / 2 + 0.3;
    this.plot.add(this.proxy);

    this.modelPivot = new THREE.Group();
    this.modelPivot.position.y = data.pad === false ? 0 : 0.24;
    this.modelPivot.rotation.y = THREE.MathUtils.degToRad(data.rotY || 0);
    this.plot.add(this.modelPivot);

    // 站名浮標
    this.label = labelSprite([data.name, `第 ${data.no} 站`], { scale: 13 });
    this.label.position.copy(this.center).setY(data.labelY ?? 30);
    scene.add(this.label);

    // 互動點：建地前緣的一圈光
    this.ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.09, 8, 40),
      new THREE.MeshBasicMaterial({ color: COLORS.gold })
    );
    this.ring.rotation.x = Math.PI / 2;
    this.ring.position.copy(this.hotspot).setY(0.2);
    scene.add(this.ring);

    // platform:false＝插在兩格中間的小站（slot 寫 x.5、兩邊都有站）：月台跟兩邊鄰站共用，不另外蓋一座（不然三座月台會疊在一起）。地燈照樣從月台那一圈鋪到站前。
    if (data.platform !== false) this._buildPlatform(scene);
    this._buildPath(scene);
  }

  _buildPlatform(scene) {
    const g = new THREE.Group();
    g.position.copy(polar(RING.platform, this.angle));
    g.lookAt(0, 0, 0);            // local +Z 朝軌道，local X 沿軌道方向
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(18, 0.5, 6),
      new THREE.MeshStandardMaterial({ color: 0x241f3a, roughness: 0.7, metalness: 0.2 })
    );
    slab.position.y = 0.25;
    const lip = new THREE.Mesh(
      new THREE.BoxGeometry(18, 0.06, 0.3),
      new THREE.MeshBasicMaterial({ color: COLORS.gold })
    );
    lip.position.set(0, 0.53, 2.7);
    g.add(slab, lip);

    const postMat = new THREE.MeshStandardMaterial({ color: 0x3a3160, roughness: 0.5, metalness: 0.5 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x2c2550, roughness: 0.45, metalness: 0.4, emissive: COLORS.primary, emissiveIntensity: 0.25 });
    for (const x of [-7, 7]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.2, 10), postMat);
      post.position.set(x, 2.6, -1.6);
      g.add(post);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(17, 0.18, 4.4), roofMat);
    roof.position.set(0, 4.75, -0.6);
    roof.rotation.x = 0.09;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.07, 0.16), new THREE.MeshBasicMaterial({ color: COLORS.cyan }));
    strip.position.set(0, 4.5, 1.45);
    g.add(roof, strip);

    const sign = labelSprite([this.data.name, `願城環線 · 第 ${this.data.no} 站`], { scale: 7.5 });
    sign.position.set(0, 6.4, -0.6);
    g.add(sign);

    const lamp = new THREE.PointLight(COLORS.cyan, 22, 26, 1.8);
    lamp.position.set(0, 4.2, 0.5);
    g.add(lamp);
    scene.add(g);
    this.platform = g;
  }

  // 月台到建地的一排地燈
  _buildPath(scene) {
    const from = RING.platform + 4, to = this.ringRadius - this.radius - 0.5;
    const n = Math.floor((to - from) / 2.2);
    const dots = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.06, 10),
      new THREE.MeshBasicMaterial({ color: COLORS.gold }),
      n * 2
    );
    const m = new THREE.Matrix4();
    const side = new THREE.Vector3(Math.cos(this.angle), 0, Math.sin(this.angle)); // 切線方向
    for (let i = 0; i < n; i++) {
      const p = polar(from + i * 2.2, this.angle, 0.04);
      for (const s of [-1, 1]) {
        m.makeTranslation(p.x + side.x * 1.5 * s, p.y, p.z + side.z * 1.5 * s);
        dots.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), m);
      }
    }
    scene.add(dots);
  }

  async load(ctx) {
    if (this.state !== 'idle') return;
    this.state = 'loading';
    try {
      // 本機測試讀資料夾裡的 model.glb；發布出去的頁面讀 asset（.glb 不能當頁面檔案發布，要另外上傳成 asset）。
      const rel = new URL('../' + this.data.glb, import.meta.url).href;
      const hosted = this.data.asset;
      const urls = (LOCAL || !hosted ? [rel, hosted] : [hosted, rel]).filter(Boolean);
      // 兩個網址都載不到的時候，回報第一個（真正該用的那一個）的錯誤：頁面上是 asset、本機是資料夾裡的檔
      let gltf = null, firstErr = null;
      for (const url of urls) {
        try { gltf = await loader.loadAsync(url); break; } catch (err) { firstErr ||= err; }
      }
      if (!gltf) throw firstErr || new Error('沒有模型網址');
      const root = gltf.scene;
      const box = new THREE.Box3().setFromObject(root);
      const size = box.getSize(new THREE.Vector3());
      const c = box.getCenter(new THREE.Vector3());
      const d = this.data;
      const s = d.scale ?? Math.min((d.fit ?? 24) / Math.max(size.x, size.z), (d.maxHeight ?? 70) / size.y);
      root.scale.setScalar(s);
      // 預設：模型置中、最低點貼地。給 origin 就改成「模型裡的這一點」對到建地中心（不自動貼地）。
      if (d.origin) root.position.set(-d.origin[0] * s, -d.origin[1] * s, -d.origin[2] * s);
      else root.position.set(-c.x * s + (d.offsetX || 0), -box.min.y * s + (d.offsetY || 0), -c.z * s + (d.offsetZ || 0));
      this.modelRoot = root;
      this.modelSize = size.multiplyScalar(s);
      this.modelPivot.add(root);
      this.plot.remove(this.proxy);
      this.label.position.y = d.labelY ?? Math.min(this.modelSize.y + 5, 60);
      this._grow = 0;
      this.state = 'ready';
      if (d.module && !this.module) {
        try {
          const mod = await import(new URL('../' + d.module, import.meta.url).href);
          this.module = (await mod.setup({ THREE, station: this, model: root, plot: this.plot, pivot: this.modelPivot, ...ctx })) || {};
        } catch (err) {
          console.warn(`[${this.id}] 互動模組沒接上：`, err);
          this.module = {};
        }
      }
    } catch (err) {
      console.warn(`[${this.id}] 模型載入失敗：`, err.message || err);
      this.state = 'missing';
      // 伺服器回了什麼（站單上會寫出來，願主回報的時候看得到）
      this.loadError = (/responded with (\d+)/.exec(String(err.message || err)) || [])[1] || '';
      ctx?.ui?.toast?.(`〈${this.data.name}〉的模型沒有載到，現在看到的是空的建地`);
    }
  }

  // 世界座標 → 這一站的建地座標（+Z 朝廣場）
  toLocal(pos) {
    return this.plot.worldToLocal(this._local.set(pos.x, 0, pos.z));
  }

  // 玩家腳下的地面高度；站的互動模組有 heightAt 才會高起來
  heightAt(pos) {
    if (!this.module?.heightAt) return 0;
    const l = this.toLocal(pos);
    return this.module.heightAt(l.x, l.z) || 0;
  }

  unload() {
    if (this.state !== 'ready' || this.module?.keep) return;
    this.modelPivot.remove(this.modelRoot);
    disposeTree(this.modelRoot);
    this.modelRoot = null;
    this.module?.dispose?.();
    this.module = null;
    this.plot.add(this.proxy);
    this.state = 'idle';
  }

  update(dt, t, playerPos) {
    // 站名浮標是給遠處認路用的，走近就淡掉，不擋建築
    if (playerPos) {
      const d = Math.hypot(this.center.x - playerPos.x, this.center.z - playerPos.z);
      this.label.material.opacity = THREE.MathUtils.smoothstep(d, 55, 85);
      this.label.visible = this.label.material.opacity > 0.01;
    }
    this.ring.scale.setScalar(1 + Math.sin(t * 2.6) * 0.07);
    this.ring.position.y = 0.2 + Math.sin(t * 2.6) * 0.03;
    if (this.state !== 'ready') {
      this.proxy.rotation.y = t * 0.35;
      this.proxy.material.opacity = 0.35 + Math.sin(t * 2.2) * 0.2;
    } else if (this._grow < 1) {
      this._grow = Math.min(1, this._grow + dt * 1.4);
      const e = 1 - Math.pow(1 - this._grow, 3);
      this.modelPivot.scale.setScalar(0.86 + 0.14 * e);
    }
    this.module?.update?.(dt, t);
  }
}

export class Stations {
  constructor(scene, list) {
    this.list = list.map((d) => new Station(d, scene));
    this.byId = new Map(this.list.map((s) => [s.id, s]));
    this.maxLoaded = IS_TOUCH ? 7 : 40;
    this.near = null;
    this.here = null;
    this._busy = false;
  }

  // 已經有站的格子。大站用 span 把鄰格一起佔住，空地輪廓就不會畫進它的建地裡：
  // span 3 是左右各多佔一格；跨在兩格中間的站，slot 寫 4.5、span 寫 2（佔第 4、5 格）。
  get builtSlots() {
    const set = new Set();
    for (const s of this.list) {
      const reach = ((s.data.span ?? 1) - 1) / 2 + 1e-6;
      for (let k = Math.ceil(s.data.slot - reach); k <= Math.floor(s.data.slot + reach); k++) set.add(((k % RING.slots) + RING.slots) % RING.slots);
    }
    return set;
  }
  get newest() { return this.list.reduce((a, b) => (b.data.no > a.data.no ? b : a), this.list[0]); }
  get loadedCount() { return this.list.filter((s) => s.state === 'ready').length; }
  // 模型到了幾站、幾站沒載到、幾站還沒輪到（畫面左上角那一行在看這個）
  get counts() {
    let ready = 0, missing = 0;
    for (const s of this.list) { if (s.state === 'ready') ready++; else if (s.state === 'missing') missing++; }
    return { total: this.list.length, ready, missing, waiting: this.list.length - ready - missing, cap: this.maxLoaded };
  }
  // 沒載到的站放回去排隊，再載一次
  retryMissing() {
    let n = 0;
    for (const s of this.list) if (s.state === 'missing') { s.state = 'idle'; s.loadError = ''; n++; }
    return n;
  }

  nearestTo(pos) {
    let best = null, bd = Infinity;
    for (const s of this.list) {
      const d = Math.min(s.center.distanceTo(pos), s.platformPos.distanceTo(pos));
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  update(dt, t, playerPos, ctx) {
    let near = null, nd = 4.2, here = null, hd = Infinity, carrier = null;
    for (const s of this.list) {
      s.update(dt, t, playerPos);
      if (s.carry && s.state === 'ready') carrier = s;
      const d = Math.hypot(s.hotspot.x - playerPos.x, s.hotspot.z - playerPos.z);
      if (d < nd) { nd = d; near = s; }
      const c = Math.hypot(s.center.x - playerPos.x, s.center.z - playerPos.z);
      if (c < s.radius + 8 && c < hd) { hd = c; here = s; }
    }
    this.near = near;
    this.here = carrier || here;   // 玩家現在站在哪一站的建地上（被某一站帶著走的時候，就是那一站）

    // 一次載一棟，離玩家最近的先載
    if (!this._busy) {
      const idle = this.list.filter((s) => s.state === 'idle').sort((a, b) => a.center.distanceToSquared(playerPos) - b.center.distanceToSquared(playerPos));
      // 模組標了 keep 的站（掛在天上、整個世界都看得到的軌道溫室環）不收；要收的時候從其他站裡挑最遠的
      const ready = this.list.filter((s) => s.state === 'ready' && !s.module?.keep);
      if (idle.length && this.loadedCount >= this.maxLoaded && ready.length) {
        const far = ready.sort((a, b) => b.center.distanceToSquared(playerPos) - a.center.distanceToSquared(playerPos))[0];
        if (far.center.distanceToSquared(playerPos) > idle[0].center.distanceToSquared(playerPos)) far.unload();
      }
      if (idle.length && this.loadedCount < this.maxLoaded) {
        this._busy = true;
        idle[0].load(ctx).finally(() => { this._busy = false; });
      }
    }
  }
}
