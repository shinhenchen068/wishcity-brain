// 環線列車：平常自己繞圈、每站停一下；玩家從站單選站時載玩家過去。
import * as THREE from '../vendor/three.module.min.js';
import { COLORS, RING, polar, wrapAngle } from './config.js';

const CAR_LEN = 7.2, CAR_GAP = 0.7;

function makeCar(isHead) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(CAR_LEN, 2.5, 2.5),
    new THREE.MeshStandardMaterial({ color: 0x2b2550, roughness: 0.35, metalness: 0.65 })
  );
  body.position.y = 1.85;
  const roof = new THREE.Mesh(
    new THREE.CylinderGeometry(1.25, 1.25, CAR_LEN, 16, 1, false, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x3a3170, roughness: 0.3, metalness: 0.7 })
  );
  roof.rotation.z = Math.PI / 2;   // 半圓柱躺平，圓弧朝上
  roof.position.y = 3.1;
  g.add(body, roof);
  const winMat = new THREE.MeshBasicMaterial({ color: COLORS.gold });
  for (const z of [-1.26, 1.26]) {
    for (let i = -2; i <= 2; i++) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.85), winMat);
      w.position.set(i * 1.3, 2.2, z);
      if (z < 0) w.rotation.y = Math.PI;
      g.add(w);
    }
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(CAR_LEN, 0.1), new THREE.MeshBasicMaterial({ color: COLORS.accent }));
    strip.position.set(0, 1.05, z * 1.001);
    if (z < 0) strip.rotation.y = Math.PI;
    g.add(strip);
  }
  if (isHead) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    lamp.position.set(CAR_LEN / 2 + 0.05, 1.7, 0);
    const beam = new THREE.PointLight(COLORS.gold, 30, 40, 1.6);
    beam.position.set(CAR_LEN / 2 + 1.5, 2, 0);
    g.add(lamp, beam);
  }
  return g;
}

export class Train {
  constructor(scene, stations) {
    this.stations = stations;
    this.cars = [makeCar(true), makeCar(false), makeCar(false)];
    this.group = new THREE.Group();
    this.cars.forEach((c) => this.group.add(c));
    scene.add(this.group);
    this.angle = stations.list.length ? stations.list[0].angle - 0.5 : 0;
    this.mode = 'cruise';   // cruise / dwell / ride
    this.dwell = 0;
    this.ride = null;
    this._last = null;
    this._place();
  }

  // 車頭在 angle，車廂沿圓弧往後排；順時針行駛
  _place() {
    const step = (CAR_LEN + CAR_GAP) / RING.rail;
    this.cars.forEach((car, i) => {
      const a = this.angle - i * step;
      car.position.copy(polar(RING.rail, a, 0.3));
      car.rotation.y = -a;   // local +X 對到順時針切線
    });
  }

  get headPos() { return polar(RING.rail, this.angle, 2.2); }

  // 載玩家：從 fromAngle 開到 toAngle（順時針），回傳抵達的 Promise
  rideTo(fromAngle, toAngle) {
    let delta = wrapAngle(toAngle - fromAngle);
    if (delta <= 0.001) delta += Math.PI * 2;   // 環線單向，往前繞
    if (Math.abs(wrapAngle(toAngle - fromAngle)) < 0.001) delta = 0;
    const dur = delta === 0 ? 0.01 : THREE.MathUtils.clamp(delta * 3.2, 3.5, 9);
    this.mode = 'ride';
    return new Promise((resolve) => {
      this.ride = { from: fromAngle, delta, t: 0, dur, resolve };
      this.angle = fromAngle;
      this._place();
    });
  }

  update(dt) {
    if (this.mode === 'ride') {
      const r = this.ride;
      r.t = Math.min(1, r.t + dt / r.dur);
      const e = r.t < 0.5 ? 2 * r.t * r.t : 1 - Math.pow(-2 * r.t + 2, 2) / 2;
      this.angle = r.from + r.delta * e;
      this._place();
      if (r.t >= 1) {
        this.mode = 'dwell';
        this.dwell = 5;
        this.ride = null;
        r.resolve();
      }
      return;
    }
    if (this.mode === 'dwell') {
      this.dwell -= dt;
      if (this.dwell <= 0) this.mode = 'cruise';
      return;
    }
    // cruise：靠近下一站就減速停靠
    const prev = this.angle;
    let speed = 0.085;
    let next = null, nd = Infinity;
    for (const s of this.stations.list) {
      let d = wrapAngle(s.angle - this.angle);
      if (d < -0.0005) d += Math.PI * 2;
      if (s === this._last && d < 0.02) continue;
      if (d < nd) { nd = d; next = s; }
    }
    if (next && nd < 0.16) speed = Math.max(0.012, 0.085 * (nd / 0.16));
    this.angle += speed * dt;
    if (next && nd <= speed * dt + 0.0008) {
      this.angle = next.angle;
      this.mode = 'dwell';
      this.dwell = 6;
      this._last = next;
    }
    if (prev !== this.angle) this._place();
  }
}
