// 天空、地面、起點廣場、環線軌道、燈光。
import * as THREE from '../vendor/three.module.min.js';
import { RoomEnvironment } from '../vendor/addons/environments/RoomEnvironment.js';
import { COLORS, RING, polar, slotAngle } from './config.js';

function makeSky() {
  const geo = new THREE.SphereGeometry(900, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color(0x05050c) },
      mid: { value: new THREE.Color(0x1a1040) },
      low: { value: new THREE.Color(0x4a1d5e) },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vDir; uniform vec3 top; uniform vec3 mid; uniform vec3 low;
      void main(){ float h = clamp(vDir.y, -0.2, 1.0);
        vec3 c = mix(low, mid, smoothstep(-0.05, 0.28, h));
        c = mix(c, top, smoothstep(0.2, 0.85, h));
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const sky = new THREE.Mesh(geo, mat);
  sky.renderOrder = -10;
  return sky;
}

function makeStars(count = 2200) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const tint = [new THREE.Color(0xffffff), new THREE.Color(0xcdbbff), new THREE.Color(0xffc6e6), new THREE.Color(0xbfefff)];
  // 固定亂數種子，每次開啟星空都一樣
  let seed = 20261218;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < count; i++) {
    const u = rnd() * 2 - 1;
    const y = Math.abs(u) * 0.98 + 0.02;
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    const R = 820;
    pos.set([Math.cos(a) * r * R, y * R, Math.sin(a) * r * R], i * 3);
    const c = tint[(rnd() * tint.length) | 0];
    const b = 0.45 + rnd() * 0.55;
    col.set([c.r * b, c.g * b, c.b * b], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false, transparent: true });
  const pts = new THREE.Points(geo, mat);
  pts.renderOrder = -9;
  return pts;
}

function glowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.3, 'rgba(255,255,255,0.4)');
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 地面的細顆粒：小畫布鋪滿整片地，遠看是深色、近看有星砂
function groundTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#0d0b17';
  g.fillRect(0, 0, 256, 256);
  let seed = 77;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 900; i++) {
    const v = 14 + (rnd() * 22) | 0;
    g.fillStyle = `rgb(${v},${v - 3},${v + 12})`;
    g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2, 1 + rnd() * 2);
  }
  for (let i = 0; i < 26; i++) {
    g.fillStyle = ['rgba(201,191,255,0.55)', 'rgba(255,198,230,0.5)', 'rgba(191,239,255,0.5)'][i % 3];
    g.fillRect(rnd() * 256, rnd() * 256, 1, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(90, 90);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function makeGround() {
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CircleGeometry(RING.edge + 30, 96),
    new THREE.MeshStandardMaterial({ map: groundTexture(), color: 0xb9b2d6, roughness: 0.92, metalness: 0.05 })
  );
  base.rotation.x = -Math.PI / 2;
  group.add(base);

  // 世界邊緣的一圈光
  const rim = new THREE.Mesh(
    new THREE.RingGeometry(RING.edge + 28, RING.edge + 30, 128),
    new THREE.MeshBasicMaterial({ color: COLORS.primary, transparent: true, opacity: 0.7 })
  );
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 0.03;
  group.add(rim);

  // 幾圈淡淡的同心線，走路時有速度感
  for (const r of [40, 60, 150, 180, 210]) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r - 0.06, r + 0.06, 160),
      new THREE.MeshBasicMaterial({ color: COLORS.rail, transparent: true, opacity: 0.13 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    group.add(ring);
  }
  return group;
}

// 空中慢慢往上飄的光點
function makeMotes(glow, count = 700) {
  const pos = new Float32Array(count * 3);
  const seedArr = new Float32Array(count);
  let seed = 4242;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < count; i++) {
    const r = Math.sqrt(rnd()) * (RING.edge + 10), a = rnd() * Math.PI * 2;
    pos.set([Math.cos(a) * r, rnd() * 46, Math.sin(a) * r], i * 3);
    seedArr[i] = rnd();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seedArr, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { t: { value: 0 }, map: { value: glow }, px: { value: 1 } },
    vertexShader: `attribute float seed; uniform float t; uniform float px; varying float vA; varying float vS;
      void main(){ vec3 p = position;
        p.y = mod(p.y + t * (0.35 + seed * 0.9), 46.0) + 0.4;
        p.x += sin(t * 0.4 + seed * 40.0) * 1.2; p.z += cos(t * 0.33 + seed * 31.0) * 1.2;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = px * (26.0 + seed * 46.0) / max(-mv.z, 1.0);
        vA = smoothstep(0.0, 3.0, p.y) * (1.0 - smoothstep(34.0, 46.0, p.y)) * (0.45 + 0.55 * sin(t * (1.0 + seed * 2.0) + seed * 60.0) * 0.5 + 0.3);
        vS = seed; }`,
    fragmentShader: `uniform sampler2D map; varying float vA; varying float vS;
      void main(){ vec3 c = mix(vec3(1.0, 0.85, 0.63), vec3(0.79, 0.66, 1.0), step(0.5, vS));
        c = mix(c, vec3(1.0, 0.62, 0.84), step(0.82, vS));
        gl_FragColor = vec4(c, texture2D(map, gl_PointCoord).a * vA); }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}

function makePlaza(glow) {
  const group = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(18, 18.6, 0.3, 64),
    new THREE.MeshStandardMaterial({ color: COLORS.plaza, roughness: 0.6, metalness: 0.25 })
  );
  disc.position.y = 0.15;
  group.add(disc);

  for (const [r, color, op] of [[17.4, COLORS.accent, 0.9], [11, COLORS.primary, 0.8], [5, COLORS.cyan, 0.8]]) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.07, 8, 96),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.34;
    group.add(ring);
  }

  // 中央光柱與漂浮晶體
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 1.6, 120, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: COLORS.primary, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })
  );
  beam.position.y = 60;
  group.add(beam);

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.5, 0),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: COLORS.accent, emissiveIntensity: 1.6, roughness: 0.2, metalness: 0.4, flatShading: true })
  );
  crystal.position.y = 6;
  group.add(crystal);

  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: COLORS.accent, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.scale.setScalar(16);
  halo.position.y = 6;
  group.add(halo);

  const light = new THREE.PointLight(COLORS.accent, 60, 60, 1.6);
  light.position.y = 7;
  group.add(light);

  group.userData.update = (t) => {
    crystal.rotation.y = t * 0.5;
    crystal.position.y = 6 + Math.sin(t * 0.9) * 0.5;
    halo.position.y = crystal.position.y;
    halo.material.opacity = 0.7 + Math.sin(t * 1.7) * 0.15;
  };
  return group;
}

function makeRail() {
  const group = new THREE.Group();
  const railMat = new THREE.MeshStandardMaterial({ color: 0x2a2540, emissive: COLORS.rail, emissiveIntensity: 0.9, roughness: 0.4, metalness: 0.6 });
  for (const off of [-0.75, 0.75]) {
    const rail = new THREE.Mesh(new THREE.TorusGeometry(RING.rail + off, 0.08, 6, 360), railMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = 0.22;
    group.add(rail);
  }
  // 枕木
  const n = 264;
  const sleepers = new THREE.InstancedMesh(
    new THREE.BoxGeometry(2.3, 0.1, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x231f36, roughness: 0.9 }),
    n
  );
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    q.setFromAxisAngle(up, -a);
    m.compose(polar(RING.rail, a, 0.1), q, new THREE.Vector3(1, 1, 1));
    sleepers.setMatrixAt(i, m);
  }
  group.add(sleepers);
  return group;
}

// 還沒蓋的建地：只畫一圈淡淡的地界，看得出世界會往哪裡長。
function makeEmptyPlots(builtSlots) {
  const group = new THREE.Group();
  const geo = new THREE.RingGeometry(RING.plotRadius - 0.12, RING.plotRadius, 64);
  const mat = new THREE.MeshBasicMaterial({ color: COLORS.rail, transparent: true, opacity: 0.16 });
  for (let k = 0; k < RING.slots; k++) {
    if (builtSlots.has(k)) continue;
    const ring = new THREE.Mesh(geo, mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(polar(RING.plot, slotAngle(k), 0.02));
    group.add(ring);
  }
  return group;
}

export function buildWorld(renderer, scene, builtSlots) {
  scene.background = new THREE.Color(COLORS.bg);
  scene.fog = new THREE.FogExp2(0x100c22, 0.0028);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();

  const glow = glowTexture();
  const sky = makeSky();
  const stars = makeStars();
  const plaza = makePlaza(glow);
  const motes = makeMotes(glow);
  motes.material.uniforms.px.value = renderer.getPixelRatio() * 10;
  scene.add(sky, stars, makeGround(), plaza, makeRail(), makeEmptyPlots(builtSlots), motes);

  scene.add(new THREE.HemisphereLight(0xa99bff, 0x1c1530, 1.1));
  const moon = new THREE.DirectionalLight(0xdfe6ff, 1.9);
  moon.position.set(-120, 220, 90);
  scene.add(moon);
  const fill = new THREE.DirectionalLight(0xff9fd6, 0.55);
  fill.position.set(140, 60, -120);
  scene.add(fill);

  return {
    glow,
    update(t, camera) {
      sky.position.copy(camera.position);
      stars.position.copy(camera.position);
      stars.rotation.y = t * 0.002;
      plaza.userData.update(t);
      motes.material.uniforms.t.value = t;
    },
  };
}
