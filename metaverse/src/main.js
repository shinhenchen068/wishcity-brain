// 願城元宇宙 · 開機
import * as THREE from '../vendor/three.module.min.js';
import { COLORS, RING, IS_TOUCH, polar } from './config.js';
import { buildWorld } from './world.js';
import { Player } from './player.js';
import { Stations } from './stations.js';
import { Train } from './train.js';
import { UI } from './ui.js';
import { makeGlow } from './glow.js';

async function start(saved = {}) {
  const canvas = document.getElementById('scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !IS_TOUCH, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, IS_TOUCH ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, 1, 0.3, 2000);

  const data = await (await fetch(new URL('../world/stations.json', import.meta.url))).json();
  const stations = new Stations(scene, data.stations);
  const world = buildWorld(renderer, scene, stations.builtSlots);
  const player = new Player(scene, camera, canvas, world.glow);
  const train = new Train(scene, stations);

  let busy = false;
  const ui = new UI({ onRide: (st) => rideTo(st), onInteract: () => interact() });
  ui.setWorld(data.world, stations.list);
  ui.bindStick(player.stick);

  // 光暈：預設關，按右上角的鈕才開（上次開過會記得）。開了每一格多畫半解析度的一層。
  const glow = makeGlow({ renderer, scene, camera, skip: [player.orb, player.halo] });
  ui.bindGlow(glow);

  const ctx = { scene, world, ui, player, camera };

  function arrive(st) {
    // 抵達時鏡頭的俯角和距離：站資料可以用 arrive: { pitch, dist } 自己指定（建築高、離得遠的站會需要壓低一點）
    const a = st.data.arrive || {};
    player.pitch = a.pitch ?? 0.42;
    player.dist = a.dist ?? Math.max(12, Math.min(34, (st.modelSize?.y ?? 14) * 0.9));
    player.place(st.arrivePos, st.center);
  }

  async function rideTo(st, { instant = false } = {}) {
    if (busy) return;
    busy = true;
    ui.togglePanel(false);
    ui.closeCard();
    const from = stations.nearestTo(player.pos);
    await ui.fade(true);
    if (!instant && from && from !== st) {
      player.locked = true;
      player.group.visible = false;
      const done = train.rideTo(from.angle, st.angle);
      await ui.fade(false);
      ui.toast(`環線列車 · 開往 ${st.data.name}`, 3200);
      await done;
      await ui.fade(true);
      player.group.visible = true;
      player.locked = false;
    }
    arrive(st);
    await ui.fade(false);
    ui.toast(`${st.data.name} 到了`);
    busy = false;
  }

  // 一站一顆鏡頭：走進光圈後，鏡頭繞著建築走一段，字幕是這一站的說明，播完蓋章、出站卡。
  let shot = null;
  function interact() {
    const st = stations.near;
    if (!st || busy) return;
    if (st.state !== 'ready') { ui.toast('這一站的模型還在路上，等一下下'); return; }
    busy = true;
    player.locked = true;
    ui.closeCard();
    const size = st.modelSize;
    const span = Math.max(size.x, size.z);
    const d = st.data.shot || {};
    // 鏡頭繞著誰轉：預設是建地中心；建築不在建地正中間的站，用 shot.center: [建地 x, 建地 z] 指到建築上
    const c = d.center ? st.plot.localToWorld(new THREE.Vector3(d.center[0], 0, d.center[1])) : st.center;
    const base = Math.atan2(st.hotspot.x - c.x, st.hotspot.z - c.z);   // 從建築看向光圈的方向
    shot = {
      st, c, t: 0, dur: d.dur ?? 9,
      a0: base + THREE.MathUtils.degToRad(d.fromDeg ?? -38), a1: base + THREE.MathUtils.degToRad(d.toDeg ?? 62),
      r0: d.fromDist ?? span * 0.95 + 12, r1: d.toDist ?? span * 0.7 + 9,
      h0: d.fromHeight ?? Math.max(3, size.y * 0.22), h1: d.toHeight ?? Math.max(7, size.y * 0.78),
      look: d.lookHeight ?? size.y * 0.45,
      extra: st.module?.onInteract?.(),
    };
    ui.cine(true, subtitle(st.data));
  }

  // 字幕只放說明開頭的整句（加起來不超過 48 個字；第一句再長也放）。全文在鏡頭播完的站卡上。
  // 整段都放的話，最長的一站 217 個字，小螢幕上下黑邊會吃掉半個畫面，十秒也讀不完。
  function subtitle(d) {
    let s = '';
    for (const p of (d.blurb || '').match(/[^。！？]+[。！？]?/g) || []) {
      if (s && (s + p).length > 48) break;
      s += p;
    }
    return s || d.name;
  }

  function endShot() {
    if (!shot) return;
    const { st, extra } = shot;
    shot = null;
    ui.cine(false);
    player.locked = false;
    player.snapCamera();
    busy = false;
    const fresh = ui.stamp(st.id);
    ui.showCard(st, typeof extra === 'string' ? extra : '');
    if (fresh) ui.toast(`蓋到「${st.data.name}」的章了`);
  }
  ui.onSkip = endShot;
  ui.onRetry = () => { const n = stations.retryMissing(); if (n) ui.toast(`再載一次：${n} 站`); };

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    glow.resize();
    camera.aspect = w / h;
    camera.fov = w < h ? 72 : 58;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  // 起點：上次停的位置；第一次來就站在最新的那一站前面
  if (Array.isArray(saved.pos)) {
    player.pos.set(saved.pos[0], 0, saved.pos[1]);
    player.yaw = saved.yaw ?? 0;
    player.pitch = saved.pitch ?? 0.32;
    player.dist = saved.dist ?? 13;
    player.snapCamera();
  } else if (stations.newest) {
    arrive(stations.newest);
  } else {
    player.place(polar(26, Math.PI), new THREE.Vector3());
  }
  window.claude?.hot?.snapshot?.(() => ({ pos: [player.pos.x, player.pos.z], yaw: player.yaw, pitch: player.pitch, dist: player.dist }));

  const clock = new THREE.Clock();
  const rideCam = new THREE.Vector3(), rideLook = new THREE.Vector3();
  let t = 0, frames = 0, statusAt = 0;
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.25);   // 慢機器也照真實時間走，鏡頭和列車才不會拖長
    t += dt;
    frames++;
    train.update(dt);
    player.update(dt, t);
    stations.update(dt, t, player.pos, ctx);
    player.groundY = stations.here ? stations.here.heightAt(player.pos) : 0;
    if (train.mode === 'ride') {
      rideCam.copy(polar(RING.rail - 15, train.angle - 0.14, 8));
      rideLook.copy(polar(RING.rail + 8, train.angle + 0.16, 3));
      camera.position.lerp(rideCam, 1 - Math.exp(-dt * 6));
      camera.lookAt(rideLook);
    }
    if (shot) {
      shot.t = Math.min(1, shot.t + dt / shot.dur);
      const u = shot.t, e = u * u * (3 - 2 * u);
      const a = shot.a0 + (shot.a1 - shot.a0) * e, r = shot.r0 + (shot.r1 - shot.r0) * e;
      const c = shot.c;
      camera.position.set(c.x + Math.sin(a) * r, 0.3 + shot.h0 + (shot.h1 - shot.h0) * e, c.z + Math.cos(a) * r);
      rideLook.set(c.x, shot.look, c.z);
      camera.lookAt(rideLook);
      if (u >= 1) endShot();
    }
    world.update(t, camera);

    const near = stations.near;
    if (busy) { ui.act(''); ui.hint(''); }
    else if (near) { ui.act(near.module?.actLabel || '看這一站'); ui.hint(IS_TOUCH ? '' : '按 E 看這一站的鏡頭'); }
    else {
      ui.act('');
      ui.hint(player.moved < 12 ? (IS_TOUCH ? '左下搖桿走路 · 拖曳畫面看四周 · 走到金色光圈' : 'WASD 走路 · 拖曳看四周 · 滾輪拉遠 · 走到金色光圈') : '');
    }
    renderer.render(scene, camera);
    glow.render();
    // 模型到了幾站：照真的時間半秒看一次（照格數算的話，慢的機器要等很久才更新）
    const now = performance.now();
    if (now - statusAt > 500) { statusAt = now; ui.loadStatus(stations); }
    if (frames === 2) ui.loaded();
  });

  // 給自動測試和除錯用
  window.__world = {
    ready: true, data, stations, player, train, ui, renderer, scene, camera, glow,
    goto: (id, instant = true) => rideTo(stations.byId.get(id), { instant }),
    interact,
    get busy() { return busy; },
    get shot() { return shot; },
    endShot,
  };
}

const boot = (d) => start(d || {}).catch((err) => {
  console.error(err);
  const l = document.getElementById('loading');
  l.textContent = '世界沒能打開：' + (err.message || err);
  l.classList.remove('done');
});
if (window.claude?.hot?.ready) window.claude.hot.ready(boot);
else boot(window.claude?.hot?.data);
