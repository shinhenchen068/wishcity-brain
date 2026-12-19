// 第 3 站 · 風光燈塔
// 玩法：沿著岩岬上的步道往上走，塔身的太陽能板一排一排亮上去；走到圓廳門口十排全亮，
//       塔頂的主燈點亮、兩道光束開始轉。
// 模型來自 3D 建築班〈04_風光燈塔〉。原模型只有燈塔、圓廳、岩岬和步道；
// 海面、光束、太陽能板和葉片的光是元宇宙班補的（〈00_說明〉寫明原圖有海和兩道光束，但沒放進模型）。
// 座標：這裡都用「建地座標」，+Z 朝起點廣場。模型的 (6, -3, 9) 對到建地中心，
//       所以塔軸在建地的 (-6, -9)，圓廳地面在離地 3 m 的地方，岩岬低於那裡 3 m 以上的部分埋在地面下。
import { terrainHeight } from './terrain.js';

import { makeGlints } from '../_shared/glints.js';

const ORIGIN = { x: 6, y: -3, z: 9 };          // 要跟 stations.json 的 origin 一致
const RAISE = -ORIGIN.y;                        // 圓廳地面離地多高
const mx = (lx) => lx + ORIGIN.x;               // 建地座標 → 模型座標
const mz = (lz) => lz + ORIGIN.z;
const SEA_Y = 0.1;
const REFLECT = { hall: [0.3, 0.55], lamp: 0.6 };  // 映在海上的暖光多亮：圓廳的燈（主燈沒點／點了）、塔頂的主燈（點了）
const WATER_DIM = 0.3;                          // 海的底色壓到幾成（不反光的材質會被月光照亮，不壓會是一片亮藍）
// 海：橢圓，剛好包住露出地面的岩岬；岩脊的尖端從靠廣場這一側伸出海面，當上岸的地方
const SEA = { cx: 8, cz: 6, rx: 20, rz: 44 };
// 步道中心線（量原模型得到的，模型座標 [z, x]）：門口在 z = 8 附近，往廣場方向一路下坡到 z = 43
const PATH = [[8, 1.0], [11, 2.9], [13, 3.5], [17, 4.3], [21, 4.8], [25, 4.9], [29, 4.5], [33, 3.6], [37, 2.3], [41, 1.4], [44, 1.9]];
const PATH_TOP = 8, PATH_END = 44;
const PLATFORM_R = 7.4;                         // 圓廳外面那圈鋪面（八角，當圓算）
// 太陽能板：模型裡從 4.8 m 貼到 24.2 m，一共 10 排
const PANEL = { y0: 4.8, y1: 24.2, rows: 10 };
const LAMP_Y = 31.85;                           // 主燈的高度（模型座標）

function pathX(z) {
  if (z <= PATH[0][0]) return PATH[0][1];
  for (let i = 1; i < PATH.length; i++) {
    if (z <= PATH[i][0]) {
      const [z0, x0] = PATH[i - 1], [z1, x1] = PATH[i];
      return x0 + (x1 - x0) * (z - z0) / (z1 - z0);
    }
  }
  return PATH[PATH.length - 1][1];
}

// 腳下多高：岩岬、步道、圓廳前的鋪面都查高度圖；低於地面的當平地
function heightAt(lx, lz) {
  const h = terrainHeight(mx(lx), mz(lz));
  return h === null ? 0 : Math.max(0, h + RAISE);
}

// 人走到步道的哪裡：0 = 還沒上步道，1 = 到圓廳門口
function progressAt(lx, lz) {
  const x = mx(lx), z = mz(lz);
  if (Math.hypot(x, z) <= PLATFORM_R) return 1;
  if (z < PATH_TOP - 1 || z > PATH_END || Math.abs(x - pathX(z)) > 3) return 0;
  return Math.min(1, Math.max(0, (PATH_END - z) / (PATH_END - PATH_TOP)));
}

export function setup({ THREE, station, model, plot, world, ui, player, camera }) {
  plot.updateWorldMatrix(true, true);
  const group = new THREE.Group();
  plot.add(group);
  const at = (x, y, z) => new THREE.Vector3(x - ORIGIN.x, y + RAISE, z - ORIGIN.z);   // 模型座標 → 建地座標

  // ── 海面 ──
  const sea = new THREE.Mesh(
    new THREE.CircleGeometry(1, 96),
    new THREE.MeshLambertMaterial({ color: new THREE.Color(0x081826).multiplyScalar(WATER_DIM), emissive: 0x0d2440, emissiveIntensity: 0.35 })   // 不用會反光的材質（第 22 班改的）：世界的粉紅補光和光子自己的燈會在水上燒出一道亮直條。橋上圖書館的運河是同一個做法
  );
  sea.rotation.x = -Math.PI / 2;
  sea.scale.set(SEA.rx, SEA.rz, 1);
  sea.position.set(SEA.cx - ORIGIN.x, SEA_Y, SEA.cz - ORIGIN.z);
  const rim = new THREE.Mesh(
    new THREE.RingGeometry(0.994, 1, 128),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.6 })
  );
  rim.rotation.x = -Math.PI / 2;
  rim.scale.copy(sea.scale);
  rim.position.copy(sea.position).setY(SEA_Y + 0.02);
  group.add(sea, rim);
  // 燈塔的光映在海上：圓廳的暖光、塔頂的主燈各一片，跟著鏡頭走（海面不反光以後補的）。
  // 主燈很高（離海面 35 m），倒影照理落在離人很近的地方，海又小，多半落在海外面；圓廳那一片多半落在岩岬底下。
  // 所以兩片都加 pull：落在海外面就拉回海邊以內（不是真的倒影位置，是為了海上看得到一點燈影）。
  const glintLights = [
    { x: 0 - ORIGIN.x, y: 5.6 + RAISE, z: 5 - ORIGIN.z, size: 3.6, k: 0, pull: 0.8 },
    { x: 0 - ORIGIN.x, y: LAMP_Y + RAISE, z: 0 - ORIGIN.z, size: 3.0, k: 0, pull: 0.8 },
  ];
  const glints = makeGlints({ THREE, parent: group, y: SEA_Y, ellipse: { cx: SEA.cx - ORIGIN.x, cz: SEA.cz - ORIGIN.z, rx: SEA.rx, rz: SEA.rz }, lights: glintLights, color: 0xffc27a });

  // ── 材質：夜裡岩石和草太黑，調亮；主燈先關著；太陽能板改成可以一排一排亮 ──
  const uLit = { value: 0 };
  let lampMat = null, hallMat = null;
  const bladeMats = new Set();
  model.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || m.userData.lhDone) continue;
      m.userData.lhDone = true;
      if (m.name === '岩石') m.color.multiplyScalar(1.9);
      else if (m.name === '草') m.color.multiplyScalar(1.6);
      else if (m.name === '鋪面') m.color.multiplyScalar(1.5);
      else if (m.name === '燈_主燈') lampMat = m;
      else if (m.name === '燈_圓廳暖光') hallMat = m;
      else if (m.name === '葉片_A' || m.name === '葉片_B') { bladeMats.add(m); m.emissive = new THREE.Color(0x9fd8ff); m.emissiveIntensity = 0; }
      else if (m.name === '太陽能板') {
        m.onBeforeCompile = (sh) => {
          sh.uniforms.uLit = uLit;
          sh.uniforms.uPanelY0 = { value: PANEL.y0 + RAISE };
          sh.uniforms.uPanelRow = { value: (PANEL.y1 - PANEL.y0) / PANEL.rows };
          sh.vertexShader = sh.vertexShader
            .replace('#include <common>', '#include <common>\nvarying float vLhY;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLhY = (modelMatrix * vec4(transformed, 1.0)).y;');
          sh.fragmentShader = sh.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying float vLhY;\nuniform float uLit;\nuniform float uPanelY0;\nuniform float uPanelRow;')
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat lhRow = floor((vLhY - uPanelY0) / uPanelRow);\ntotalEmissiveRadiance += vec3(0.12, 0.45, 1.0) * clamp(uLit - lhRow, 0.0, 1.0) * 0.5;');
        };
        m.customProgramCacheKey = () => 'lighthouse-panel';
        m.needsUpdate = true;
      }
    }
  });
  const lampFull = lampMat ? lampMat.emissiveIntensity || 3 : 3;
  const hallFull = hallMat ? hallMat.emissiveIntensity || 3 : 3;

  // ── 燈：圓廳的暖光（一直亮著，照得到岩石和步道）、塔頂的主燈（十排全亮才點） ──
  const hallLight = new THREE.PointLight(0xffb469, 15, 46, 1.5);
  hallLight.position.copy(at(0, 5.6, 5));
  const lamp = new THREE.PointLight(0xffc27a, 0, 90, 1.3);
  lamp.position.copy(at(0, LAMP_Y, 0));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: world.glow, color: 0xffc27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.position.copy(lamp.position);
  glow.scale.setScalar(16);
  group.add(hallLight, lamp, glow);

  // ── 兩道光束：從燈室往左右各打一道，越遠越淡 ──
  const BEAM_LEN = 58;
  const beamGeo = new THREE.CylinderGeometry(4.2, 0.55, BEAM_LEN, 28, 10, true);
  beamGeo.translate(0, BEAM_LEN / 2, 0);
  {
    const pos = beamGeo.attributes.position, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const f = Math.pow(1 - pos.getY(i) / BEAM_LEN, 1.6);
      col[i * 3] = f; col[i * 3 + 1] = f * 0.86; col[i * 3 + 2] = f * 0.6;
    }
    beamGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  beamGeo.rotateZ(-Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const beams = new THREE.Group();
  beams.position.copy(lamp.position);
  const beamA = new THREE.Mesh(beamGeo, beamMat), beamB = new THREE.Mesh(beamGeo, beamMat);
  beamB.rotation.y = Math.PI;
  beams.add(beamA, beamB);
  beams.rotation.y = 0.5;
  beams.visible = false;
  group.add(beams);

  // ── 從金色光圈到步道口的腳印：上岩脊的尖端，接到步道 ──
  const dots = [];
  const dotGeo = new THREE.CircleGeometry(0.3, 16);
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xffe2b4, transparent: true, opacity: 0.9, depthWrite: false });
  const way = [[0, station.radius + 1.5], [-1.5, 41.4], [-2.6, 40], [-3.2, 38.5], [-3.6, 37], [-3.9, 35.6]];
  for (let i = 1; i < way.length; i++) {
    const [lx, lz] = way[i];
    const d = new THREE.Mesh(dotGeo, dotMat);
    d.rotation.x = -Math.PI / 2;
    d.position.set(lx, heightAt(lx, lz) + 0.12, lz);
    group.add(d);
    dots.push(d);
  }

  let rows = 0, done = false, celebrate = 0, shine = 0;
  const p = new THREE.Vector3();

  return {
    get rows() { return rows; },
    get water() { return { type: sea.material.type, hall: +glintLights[0].k.toFixed(3), lamp: +glintLights[1].k.toFixed(3), glints: glints.shown }; },
    get lit() { return done; },
    get settled() { return Math.abs(uLit.value - rows) < 0.05 && (!done || shine > 0.9); },
    total: PANEL.rows,
    heightAt,

    onInteract() {
      return done
        ? '十排太陽能板全亮，燈塔的燈點著了。'
        : `太陽能板亮了 ${rows} / ${PANEL.rows} 排。沿著岩岬上的步道走到圓廳門口，燈塔就會點燈。`;
    },

    update(dt, t) {
      p.copy(station.toLocal(player.pos));
      if (!player.locked && !done) {
        const want = Math.floor(progressAt(p.x, p.z) * PANEL.rows + 1e-3);
        if (want > rows) {
          if (rows === 0) ui.toast('太陽能板亮了。沿著步道往上走，一排一排亮上去');
          rows = want;
          if (rows >= PANEL.rows) {
            done = true;
            celebrate = 1;
            beams.visible = true;
            ui.toast('十排太陽能板全亮，風光燈塔點燈', 4200);
          }
        }
      }
      uLit.value += (rows - uLit.value) * Math.min(1, dt * 2.4);
      shine += ((done ? 1 : 0) - shine) * Math.min(1, dt * 1.1);
      const breathe = 0.93 + Math.sin(t * 1.7) * 0.07;
      if (lampMat) lampMat.emissiveIntensity = lampFull * (0.04 + 1.25 * shine) * breathe;
      if (hallMat) hallMat.emissiveIntensity = hallFull * (0.55 + 0.45 * shine);
      lamp.intensity = 150 * shine * breathe;
      hallLight.intensity = 15 + 9 * shine;
      glow.material.opacity = (0.75 * shine + celebrate * 0.2) * breathe;
      beamMat.opacity = 0.3 * shine;
      if (done) beams.rotation.y += dt * 0.42;
      bladeMats.forEach((m) => { m.emissiveIntensity = 0.12 * shine * (0.7 + 0.3 * Math.sin(t * 2.1)); });
      sea.material.emissiveIntensity = 0.35 + shine * 0.3 + celebrate * 0.5;
      glintLights[0].k = (REFLECT.hall[0] + (REFLECT.hall[1] - REFLECT.hall[0]) * shine) * breathe;
      glintLights[1].k = (REFLECT.lamp * shine + celebrate * 0.15) * breathe;
      glints.update(camera);
      if (celebrate > 0) celebrate = Math.max(0, celebrate - dt * 0.25);
      dotMat.opacity = done ? 0.3 : 0.78 + Math.sin(t * 2.2) * 0.2;
    },

    dispose() { glints.dispose(); plot.remove(group); },
  };
}
