// 玩家：一顆小光子。鍵盤、滑鼠拖曳、觸控搖桿都能走。
import * as THREE from '../vendor/three.module.min.js';
import { COLORS, RING } from './config.js';

export class Player {
  constructor(scene, camera, canvas, glowTex) {
    this.camera = camera;
    this.canvas = canvas;
    this.pos = new THREE.Vector3(0, 0, 26);
    this.yaw = 0;        // 相機繞玩家的水平角
    this.pitch = 0.32;   // 相機俯角
    this.dist = 13;
    this.keys = new Set();
    this.stick = new THREE.Vector2();   // 觸控搖桿，x 右、y 前
    this.locked = false;                // 搭車時鎖住
    this.moved = 0;                     // 累積走了多遠（給提示用）
    this.y = 0;                         // 腳下地面高度（上橋、上台階時由車站給）
    this.groundY = 0;
    this._camPos = new THREE.Vector3();
    this._target = new THREE.Vector3();

    this.group = new THREE.Group();
    const orb = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.42, 3),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: COLORS.gold, emissiveIntensity: 2.2, roughness: 0.3 })
    );
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: COLORS.gold, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.setScalar(3.4);
    const light = new THREE.PointLight(COLORS.gold, 14, 22, 1.7);
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.9, 24),
      new THREE.MeshBasicMaterial({ color: COLORS.gold, transparent: true, opacity: 0.22, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.05;
    this.orb = orb;
    this.halo = halo;
    this.core = new THREE.Group();
    this.core.add(orb, halo, light);
    this.group.add(this.core, shadow);
    scene.add(this.group);

    this._bindKeyboard();
    this._bindPointer();
  }

  _bindKeyboard() {
    const map = { ArrowUp: 'w', ArrowDown: 's', ArrowLeft: 'a', ArrowRight: 'd' };
    addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return;
      const k = map[e.key] || e.key.toLowerCase();
      if ('wasd'.includes(k) && k.length === 1) { this.keys.add(k); e.preventDefault(); }
      if (e.key === 'Shift') this.keys.add('shift');
    });
    addEventListener('keyup', (e) => {
      const k = map[e.key] || e.key.toLowerCase();
      this.keys.delete(k);
      if (e.key === 'Shift') this.keys.delete('shift');
    });
    addEventListener('blur', () => this.keys.clear());
  }

  _bindPointer() {
    const c = this.canvas;
    const active = new Map();
    let pinch = 0;
    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
      active.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (active.size === 2) {
        const [a, b] = [...active.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    });
    c.addEventListener('pointermove', (e) => {
      const p = active.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (active.size === 1) {
        this.yaw -= dx * 0.0052;
        this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.004, 0.04, 1.35);
      } else if (active.size === 2) {
        const [a, b] = [...active.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) this.dist = THREE.MathUtils.clamp(this.dist * (pinch / d), 5, 70);
        pinch = d;
      }
    });
    const end = (e) => { active.delete(e.pointerId); pinch = 0; };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.dist = THREE.MathUtils.clamp(this.dist * (1 + Math.sign(e.deltaY) * 0.1), 5, 70);
    }, { passive: false });
  }

  // 站到某個位置，臉朝 lookAt
  place(pos, lookAt) {
    this.pos.set(pos.x, 0, pos.z);
    if (lookAt) this.yaw = Math.atan2(pos.x - lookAt.x, pos.z - lookAt.z);
    this.snapCamera();
  }

  snapCamera() {
    this._computeCamera();
    this.camera.position.copy(this._camPos);
    this.camera.lookAt(this._target);
  }

  _computeCamera() {
    this._target.set(this.pos.x, this.y + 1.7 + this.dist * 0.06, this.pos.z);
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    this._camPos.set(
      this._target.x + Math.sin(this.yaw) * cp * this.dist,
      this._target.y + sp * this.dist,
      this._target.z + Math.cos(this.yaw) * cp * this.dist
    );
  }

  update(dt, t) {
    this.core.position.y = 1.25 + Math.sin(t * 2.4) * 0.12;
    this.halo.material.opacity = 0.8 + Math.sin(t * 3.1) * 0.1;
    this.y += (this.groundY - this.y) * (1 - Math.exp(-dt * 10));
    this.group.position.set(this.pos.x, this.y, this.pos.z);
    if (this.locked) return;

    let fx = 0, fz = 0;
    if (this.keys.has('w')) fz += 1;
    if (this.keys.has('s')) fz -= 1;
    if (this.keys.has('a')) fx -= 1;
    if (this.keys.has('d')) fx += 1;
    fx += this.stick.x; fz += this.stick.y;
    const len = Math.hypot(fx, fz);
    if (len > 0.05) {
      const speed = (this.keys.has('shift') ? 22 : 10) * Math.min(1, len);
      fx /= len; fz /= len;
      // 前方 = 相機看出去的方向
      const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
      const dx = (-sin * fz + cos * fx) * speed * dt;
      const dz = (-cos * fz - sin * fx) * speed * dt;
      this.pos.x += dx; this.pos.z += dz;
      this.moved += Math.hypot(dx, dz);
      const r = Math.hypot(this.pos.x, this.pos.z);
      // 世界邊界。被某一站帶到邊界外面的時候（軌道溫室環的管子在半徑 250–297 m），那一站把 unbound 設成 true，自己管人能走到哪
      if (r > RING.edge && !this.unbound) { this.pos.x *= RING.edge / r; this.pos.z *= RING.edge / r; }
    }
    this._computeCamera();
    const k = 1 - Math.exp(-dt * 12);
    this.camera.position.lerp(this._camPos, k);
    this.camera.lookAt(this._target);
  }
}
