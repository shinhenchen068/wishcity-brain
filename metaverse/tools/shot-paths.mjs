// 照 src/main.js 的算法把每一站運鏡的鏡頭路線算出來，看它離別站的建地有多近。不開瀏覽器，一秒就好。
// 用法：node tools/shot-paths.mjs [要試的設定 JSON] [only]
//   node tools/shot-paths.mjs                                             每一站照 stations.json 算
//   node tools/shot-paths.mjs '{"15-orbital-greenhouse-ring":{"fromDeg":-3}}' only   只算這一站、蓋掉這幾個值
// 印出來的是：哪一個鄰站（站號）、鏡頭離它建地邊緣最近多少公尺（負的 = 鏡頭在它的建地範圍裡面）、那時候運鏡走到哪（u）、鏡頭多高，
// 還有鄰站的建地有沒有落在「鏡頭 → 繞的中心」這條線上；最後是鄰站的**站名牌**（浮在各站建地中心上空 labelY 的那塊字）有沒有在 30 m 以內進到畫面裡
// （照桌機 16:9、鏡頭視角 58° 算；牌子當成寬 13 m、高 4 m）。站名牌離鏡頭很近的時候字會很大，擋住一大塊畫面。
// 站名牌是照「人離那一站多遠」淡出的（src/stations.js：55 m 以內看不到、85 m 以外全亮）；運鏡的時候人站在自己這一站的光圈上，
// 所以離得近的鄰站的牌子本來就不會出現，這裡只報看得到的（不透明度 0.1 以上）。
// **只算平面距離**：不知道鄰站的房子多高、多寬（建地半徑不等於房子的大小），所以只是用來找「可能貼到鄰站」的地方，
// 找到了要用 shot-frames.mjs 拍出來看。鏡頭比鄰站的房子高就沒事（每站模型多高，shot-frames.mjs 會印）。
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [over = '{}', only] = process.argv.slice(2);
const data = JSON.parse(readFileSync(resolve(ROOT, 'world/stations.json'), 'utf8'));
const O = JSON.parse(over);
const RING = { plot: 132, plotRadius: 16, slots: 24 };   // 跟 src/config.js 一樣；那邊改了這邊要跟著改
const polar = (r, a) => ({ x: Math.sin(a) * r, z: -Math.cos(a) * r });
const st = data.stations.map((d) => {
  const angle = (d.slot / RING.slots) * Math.PI * 2, radius = d.plotRadius ?? RING.plotRadius;
  const ringRadius = d.ringRadius ?? Math.max(RING.plot, RING.plot - 20 + radius);
  return { d, id: d.id, radius, center: polar(ringRadius, angle), hotspot: polar(ringRadius - radius - 1.5, angle), labelY: d.labelY ?? 30 };
});
for (const s of st) {
  if (only && !O[s.id]) continue;
  const d = { ...(s.d.shot || {}), ...(O[s.id] || {}) };
  if (['fromDeg', 'toDeg', 'fromDist', 'toDist', 'fromHeight', 'toHeight'].some((k) => d[k] == null)) {
    console.log(s.id.padEnd(28), '（鏡頭設定有沒寫的欄位，預設值要看模型大小，這支算不出來）');
    continue;
  }
  // 建地的 +Z 朝廣場（圓心），+X = 上 × Z
  const L = Math.hypot(s.center.x, s.center.z), Z = { x: -s.center.x / L, z: -s.center.z / L }, X = { x: Z.z, z: -Z.x };
  const c = d.center ? { x: s.center.x + d.center[0] * X.x + d.center[1] * Z.x, z: s.center.z + d.center[0] * X.z + d.center[1] * Z.z } : s.center;
  const base = Math.atan2(s.hotspot.x - c.x, s.hotspot.z - c.z);
  const near = {};
  const tags = {};
  const TV = Math.tan(29 * Math.PI / 180), TH = TV * 16 / 9;   // 鏡頭視角 58°（src/main.js），桌機 16:9
  const N = 200;
  for (let i = 0; i <= N; i++) {
    const u = i / N, e = u * u * (3 - 2 * u);
    const a = base + (d.fromDeg + (d.toDeg - d.fromDeg) * e) * Math.PI / 180, r = d.fromDist + (d.toDist - d.fromDist) * e;
    const cam = { x: c.x + Math.sin(a) * r, y: 0.3 + d.fromHeight + (d.toHeight - d.fromHeight) * e, z: c.z + Math.cos(a) * r };
    for (const o of st) {
      if (o === s) continue;
      const gap = Math.hypot(cam.x - o.center.x, cam.z - o.center.z) - o.radius;
      // 鄰站在鏡頭和主角之間嗎：鄰站中心投影到「鏡頭 → 繞的中心」這條線上，落在中間、而且離線不到它的建地半徑
      const vx = c.x - cam.x, vz = c.z - cam.z, vl = Math.hypot(vx, vz) || 1;
      const t = ((o.center.x - cam.x) * vx + (o.center.z - cam.z) * vz) / (vl * vl);
      const off = Math.abs((o.center.x - cam.x) * vz - (o.center.z - cam.z) * vx) / vl;
      const n = near[o.id.slice(0, 2)] ||= { gap: 1e9, u: 0, y: 0, between: [] };
      if (gap < n.gap - 1e-9) { n.gap = gap; n.u = u; n.y = cam.y; }
      if (t > 0 && t < 1 && off < o.radius) n.between.push(u);
      // 站名牌有沒有進畫面：換到鏡頭座標（f 往前、rt 往右、up 往上）
      const fx = c.x - cam.x, fy = d.lookHeight - cam.y, fz = c.z - cam.z, fl = Math.hypot(fx, fy, fz) || 1;
      const f = [fx / fl, fy / fl, fz / fl], rl = Math.hypot(f[2], f[0]) || 1, rt = [-f[2] / rl, 0, f[0] / rl];
      const up = [rt[1] * f[2] - rt[2] * f[1], rt[2] * f[0] - rt[0] * f[2], rt[0] * f[1] - rt[1] * f[0]];
      const v = [o.center.x - cam.x, o.labelY - cam.y, o.center.z - cam.z];
      const z = v[0] * f[0] + v[1] * f[1] + v[2] * f[2], x = v[0] * rt[0] + v[2] * rt[2], y = v[0] * up[0] + v[1] * up[1] + v[2] * up[2];
      const dist = Math.hypot(...v);
      const pd = Math.hypot(o.center.x - s.hotspot.x, o.center.z - s.hotspot.z), pt = Math.min(1, Math.max(0, (pd - 55) / 30)), op = pt * pt * (3 - 2 * pt);
      if (op >= 0.1 && z > 0.3 && dist < 30 && Math.abs(x) - 6.5 < z * TH && Math.abs(y) - 2 < z * TV) {
        const g = tags[o.id.slice(0, 2)] ||= { us: [], dist: 1e9, op };
        g.us.push(u); g.dist = Math.min(g.dist, dist);
      }
    }
  }
  const out = Object.entries(near).filter(([, n]) => n.gap < 6 || n.between.length).map(([k, n]) =>
    `${k}: 最近 ${n.gap.toFixed(1)} m（u=${n.u.toFixed(2)}，鏡頭高 ${n.y.toFixed(1)}）${n.between.length ? `，在線上 u=${n.between[0].toFixed(2)}–${n.between.at(-1).toFixed(2)}` : ''}`);
  for (const [k, g] of Object.entries(tags)) out.push(`**${k} 的站名牌入鏡** u=${g.us[0].toFixed(2)}–${g.us.at(-1).toFixed(2)}，最近 ${g.dist.toFixed(0)} m，不透明度 ${g.op.toFixed(2)}`);
  console.log(s.id.padEnd(28), out.length ? out.join('； ') : '—');
}
