// 第 9 站 · 願城風車農場
// 玩法：風停了，三座風車都不轉。上山走到每一座風車的門口，那一座就醒過來：葉片開始轉、塔上的窗亮起來。
//       三座都轉了，風吹過麥田和薰衣草田（一道一道的亮紋掃過去），穀倉和石屋的窗也亮了。
// 模型來自 3D 建築班〈10_願城風車農場〉：整座山坡農場（三座風車、紅穀倉、石屋、石橋、麥田梯田、菜園、薰衣草田、土路、河）。
// 元宇宙班改的：葉片和輪軸原本跟帽子底下那一圈環是同一個零件，用 tools/split-islands.mjs 拆成「風車_左/中/右_葉片」才轉得動；
//               形狀、位置沒有動。窗原本是深色的，這裡改成風車醒了才亮。
// 元宇宙班補的：地形四周的土坡——原模型的地形只做到鏡頭看得到的範圍，四周是懸空的斷面（後山最高懸空 8.5 m），
//               這裡沿著外緣補一圈往外斜下去的草坡（每高 1 m 往外 1.2 m），人也走得上去；
//               風車門口的光點、麥田和薰衣草田上的風紋。河水夜裡太亮，顏色壓到七成。
// 座標：玩法用「模型座標」算（山頂在 -Z、河口在 +Z）。這一站沒有轉，建地座標 = 模型座標 − ORIGIN。
import { terrainHeight } from './terrain.js';
import { EDGE } from './edge.js';

export const ORIGIN = { x: 0, y: 3.45, z: 30 };    // 要跟 stations.json 的 origin 一致；y 讓河面比地面高 5 cm
const BANK = 1.2;                                  // 土坡：每高 1 m 往外幾公尺
const WAKE = 3.6;                                  // 離風車門口多近算走到
const SPIN_UP = 4.5;                               // 葉片從不動到全速幾秒
// 三座風車：葉片的中心、輪軸的方向（從原模型的葉片頂點量的）、門口站的位置（門正前方 1.6 m）、全速每秒轉幾弧度
export const MILLS = [
  { key: '左', name: '左邊的小風車', hub: [-22.253, 17.774, -3.518], axis: [0.139, 0, 0.990], door: [-22.06, -1.9], speed: 1.25 },
  { key: '中', name: '中間的大風車', hub: [-6.889, 21.119, 0.400], axis: [-0.070, 0, 0.998], door: [-5.9, 1.9], speed: 0.8 },
  { key: '右', name: '右邊的小風車', hub: [15.787, 18.602, -4.735], axis: [-0.139, 0, 0.990], door: [16.65, -3.1], speed: 1.15 },
];

const E = EDGE[0], EN = E.length / 5;
const BOX = (() => {
  const b = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, top: 0 };
  for (let i = 0; i < E.length; i += 5) {
    b.x0 = Math.min(b.x0, E[i]); b.x1 = Math.max(b.x1, E[i]); b.z0 = Math.min(b.z0, E[i + 2]); b.z1 = Math.max(b.z1, E[i + 2]);
    b.top = Math.max(b.top, E[i + 1] - ORIGIN.y);
  }
  return b;
})();

// 模型座標 (mx, mz) 的腳下高度（世界的地面是 0）：地形上查高度圖；地形外面是土坡，離外緣越遠越低
export function groundAt(mx, mz) {
  const h = terrainHeight(mx, mz);
  if (h !== null) return Math.max(0, h - ORIGIN.y);
  const far = BOX.top * BANK + 0.5;
  if (mx < BOX.x0 - far || mx > BOX.x1 + far || mz < BOX.z0 - far || mz > BOX.z1 + far) return 0;
  let best = 0;
  for (let i = 0; i < E.length; i += 5) {
    const top = E[i + 1] - ORIGIN.y;
    if (top <= best) continue;
    const v = top - Math.hypot(mx - E[i], mz - E[i + 2]) / BANK;
    if (v > best) best = v;
  }
  return best;
}

export function setup({ THREE, station, model, plot, pivot, world, ui, player }) {
  plot.updateWorldMatrix(true, true);
  model.updateWorldMatrix(true, true);
  // frame 裡面用的就是模型座標
  const frame = new THREE.Group();
  frame.position.copy(model.position);
  frame.scale.copy(model.scale);
  pivot.add(frame);

  const mats = new Map();
  model.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m && !mats.has(m.name)) mats.set(m.name, m); });

  // ── 補的土坡：沿著地形外緣一圈，往外斜到地面 ──
  const grass = mats.get('地_草地');
  const bankMat = grass ? grass.clone() : new THREE.MeshStandardMaterial({ color: 0x9a9c3c, roughness: 0.9 });
  bankMat.name = '補_土坡';
  bankMat.side = THREE.DoubleSide;
  bankMat.vertexColors = false;                    // 草地的材質靠頂點色，補的坡沒有頂點色，不關掉會整片黑
  bankMat.color.multiplyScalar(0.9);
  // 河水在夜裡亮成一片白藍，顏色壓到七成
  const water = mats.get('河水');
  if (water) water.color.multiplyScalar(0.72);
  const bankGeo = new THREE.BufferGeometry();
  {
    const pos = new Float32Array(EN * 6), idx = [];
    for (let i = 0; i < EN; i++) {
      const x = E[i * 5], y = E[i * 5 + 1], z = E[i * 5 + 2], run = Math.max(0, y - ORIGIN.y) * BANK;
      pos.set([x, y, z, x + E[i * 5 + 3] * run, ORIGIN.y - 0.25, z + E[i * 5 + 4] * run], i * 6);
    }
    // 每個三角面的頂點順序都排成「正面朝上」，算出來的法線才會朝上（不然草坡是黑的）
    const tri = (a, b, c) => {
      const ux = pos[b * 3] - pos[a * 3], uz = pos[b * 3 + 2] - pos[a * 3 + 2], vx = pos[c * 3] - pos[a * 3], vz = pos[c * 3 + 2] - pos[a * 3 + 2];
      if (uz * vx - ux * vz >= 0) idx.push(a, b, c); else idx.push(a, c, b);
    };
    for (let i = 0; i < EN; i++) { const j = (i + 1) % EN; tri(i * 2, i * 2 + 1, j * 2); tri(j * 2, i * 2 + 1, j * 2 + 1); }
    bankGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    bankGeo.setIndex(idx);
    bankGeo.computeVertexNormals();
  }
  const bank = new THREE.Mesh(bankGeo, bankMat);
  bank.name = '補_土坡';
  frame.add(bank);

  // ── 窗：每座風車各一份材質（醒了才亮），穀倉和石屋共用一份（三座都轉了才亮） ──
  const WIN_OFF = new THREE.Color(0.05, 0.05, 0.06), WIN_ON = new THREE.Color(0.56, 0.42, 0.2);
  const windowsOf = (name) => {
    const node = model.getObjectByName(name);
    const mat = new THREE.MeshStandardMaterial({ color: WIN_OFF.clone(), roughness: 0.4, emissive: new THREE.Color(1, 0.72, 0.38), emissiveIntensity: 0 });
    mat.name = `窗_${name}`;
    let n = 0;
    if (node) node.traverse((o) => { if (o.isMesh && o.material && o.material.name === '窗_深色') { o.material = mat; n++; } });
    return { mat, n };
  };
  const light = (w, k) => { w.mat.color.copy(WIN_OFF).lerp(WIN_ON, k); w.mat.emissiveIntensity = 0.55 * k; };
  const houseWindows = [windowsOf('穀倉'), windowsOf('石屋')];

  // ── 葉片：搬進一個以輪軸為軸的小群組，轉群組就好 ──
  const Z = new THREE.Vector3(0, 0, 1), spin = new THREE.Quaternion();
  const mills = MILLS.map((d) => {
    const rotor = new THREE.Group();
    rotor.name = `轉軸_${d.key}`;
    rotor.position.set(...d.hub);
    const base = new THREE.Quaternion().setFromUnitVectors(Z, new THREE.Vector3(...d.axis).normalize());
    rotor.quaternion.copy(base);
    model.add(rotor);
    rotor.updateMatrix();
    const blade = model.getObjectByName(`風車_${d.key}_葉片`);
    if (blade) {
      const m = new THREE.Matrix4();
      for (let o = blade; o && o !== model; o = o.parent) { o.updateMatrix(); m.premultiply(o.matrix); }
      m.premultiply(rotor.matrix.clone().invert());
      rotor.add(blade);
      m.decompose(blade.position, blade.quaternion, blade.scale);
    }
    // 門口的光點
    const y = groundAt(d.door[0], d.door[1]) + ORIGIN.y;
    const mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: world.glow, color: 0xffd27a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    mark.position.set(d.door[0], y + 1.1, d.door[1]);
    mark.scale.setScalar(2.4);
    frame.add(mark);
    return { ...d, rotor, base, blade, mark, windows: windowsOf(`風車_${d.key}`), awake: false, power: 0, angle: 0 };
  });

  // ── 風紋：麥田和薰衣草田上一道一道掃過去的亮紋，風越大越明顯 ──
  const uTime = { value: 0 }, uWind = { value: 0 }, uToModel = { value: model.matrixWorld.clone().invert() };
  for (const [name, amp] of [['麥田_金黃', 0.34], ['薰衣草_紫', 0.26], ['薰衣草_淺紫', 0.26], ['薰衣草_深紫', 0.26]]) {
    const m = mats.get(name);
    if (!m) continue;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uWfTime = uTime; sh.uniforms.uWfWind = uWind; sh.uniforms.uWfToModel = uToModel;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform mat4 uWfToModel;\nvarying vec3 vWfP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWfP = (uWfToModel * modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWfP;\nuniform float uWfTime;\nuniform float uWfWind;')
        .replace('#include <color_fragment>', `#include <color_fragment>\nfloat wf = sin(vWfP.x * 0.42 + vWfP.z * 0.27 - uWfTime * 2.1) * 0.6 + sin(vWfP.x * 0.17 - vWfP.z * 0.33 - uWfTime * 1.3) * 0.4;\ndiffuseColor.rgb *= 1.0 + uWfWind * ${amp.toFixed(2)} * wf;`);
    };
    m.customProgramCacheKey = () => 'windmill-farm-wind-' + amp;
    m.needsUpdate = true;
  }

  let awake = 0, done = false, told = false, wind = 0, house = 0;
  const p = new THREE.Vector3();
  const ease = (k) => k * k * (3 - 2 * k);

  return {
    total: MILLS.length,
    get awake() { return awake; },
    get done() { return done; },
    get wind() { return wind; },
    get powered() { return done && wind > 0.98 && house > 0.98; },
    get busy() { return mills.some((m) => m.awake && m.power < 1); },
    get parts() { return mills.filter((m) => m.blade).length; },
    get windowParts() { return mills.map((m) => m.windows.n).concat(houseWindows.map((w) => w.n)); },
    get state() { return mills.map((m) => ({ key: m.key, awake: m.awake, power: +m.power.toFixed(2), angle: +m.angle.toFixed(2) })); },
    mills, bank, origin: ORIGIN, wake: WAKE,
    bankTris: bankGeo.index.count / 3,
    local: (mx, mz) => [mx - ORIGIN.x, mz - ORIGIN.z],
    // 檢查用：葉片的包圍盒中心離輪軸多遠、包圍盒對角線多長、轉了幾弧度
    bladeInfo(i) {
      const k = mills[i];
      if (!k.blade) return null;
      k.rotor.updateWorldMatrix(true, true);
      const box = new THREE.Box3().setFromObject(k.blade), c = box.getCenter(new THREE.Vector3());
      return { off: +c.distanceTo(k.rotor.getWorldPosition(new THREE.Vector3())).toFixed(2), diag: +box.getSize(new THREE.Vector3()).length().toFixed(2), angle: +k.angle.toFixed(3) };
    },
    heightAt: (lx, lz) => groundAt(lx + ORIGIN.x, lz + ORIGIN.z),

    onInteract() {
      if (done) return '三座風車都在轉，風吹過麥田和薰衣草田。';
      const left = mills.filter((m) => !m.awake).map((m) => m.name);
      if (awake === 0) return '風停著，三座風車都沒在轉。上山走到風車的門口把它叫醒：過右前方的石橋，沿土路一路走到山頂。';
      return `叫醒了 ${awake} / 3 座。還沒轉的：${left.join('、')}。走到它門口的光點那裡。`;
    },

    update(dt, t) {
      p.copy(station.toLocal(player.pos));
      const mx = p.x + ORIGIN.x, mz = p.z + ORIGIN.z;
      if (!player.locked) {
        if (!told && awake === 0 && mz < 72 && Math.abs(mx) < 46 && mz > -12) {
          told = true;
          ui.toast('風停了，三座風車都不轉。上山走到風車門口把它叫醒：過右前方的石橋，沿土路一路走到山頂', 6000);
        }
        for (const m of mills) {
          if (m.awake || Math.hypot(mx - m.door[0], mz - m.door[1]) > WAKE) continue;
          m.awake = true; awake++;
          if (awake === mills.length) { done = true; ui.toast('三座風車都轉起來了。風吹過麥田和薰衣草田，穀倉和石屋的窗亮了', 5200); }
          else ui.toast(`${m.name}轉起來了（${awake} / 3）`);
        }
      }
      let sum = 0;
      for (const m of mills) {
        if (m.awake) m.power = Math.min(1, m.power + dt / SPIN_UP);
        const k = ease(m.power);
        m.angle += m.speed * k * dt;
        // 還沒醒：幾乎不動，只有一點點晃
        const a = m.angle + (1 - k) * Math.sin(t * 0.7 + m.hub[0]) * 0.025;
        m.rotor.quaternion.copy(m.base).multiply(spin.setFromAxisAngle(Z, a));
        light(m.windows, k);
        m.mark.material.opacity = (1 - k) * (0.55 + 0.3 * Math.sin(t * 2.6 + m.hub[0]));
        m.mark.visible = k < 1;
        sum += k;
      }
      wind = sum / mills.length;
      house = done ? Math.min(1, house + dt / 2.5) : 0;
      for (const w of houseWindows) light(w, ease(house));
      uTime.value = t; uWind.value = wind;
    },

    dispose() {
      pivot.remove(frame);
      bankGeo.dispose(); bankMat.dispose();
      for (const m of mills) { m.mark.material.dispose(); m.windows.mat.dispose(); }
      for (const w of houseWindows) w.mat.dispose();
    },
  };
}
