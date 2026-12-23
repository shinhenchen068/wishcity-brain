// 光暈（bloom）開關：開了才會多畫一層，關著的時候完全不碰原本的畫法。
//
// 做法：底圖照舊直接畫到畫面上；另外用半解析度把場景再畫一次到 HDR 緩衝（不經過色調映射），
// 只留下「最亮的顏色分量比門檻還高」的地方（燈籠、窗、光球這些自己會亮的東西），
// 交給 three 的 UnrealBloomPass 糊開，最後用「濾色」疊回畫面。
//
// 沒有用 EffectComposer：那樣整張圖都要改走另一條出圖路線，toneMapped:false 的光點、
// 疊加的光球、水面燈影都會變樣，二十一站都得重調。這裡只多疊一層，底圖一個像素都不變。
//
// 高通改用「最大分量」而不是亮度：橘色燈籠的亮度（約 0.5）比月光下的白地板（約 0.8）還低，
// 照亮度挑會挑到地板、挑不到燈籠。
import * as THREE from '../vendor/three.module.min.js';
import { UnrealBloomPass } from '../vendor/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from '../vendor/addons/postprocessing/Pass.js';

export const GLOW = {
  scale: 0.5,       // 第二次畫場景用的解析度（畫面的幾分之幾）
  threshold: 1.1,   // 最大分量超過這個才算「自己在發光」
  knee: 0.4,        // 門檻往上多寬的範圍慢慢放進來
  clamp: 4,         // 再亮也只算到這裡（擋掉高光那種一個點亮到幾十的值）
  strength: 0.6,
  radius: 0.35,
  gain: 1,          // 疊回畫面前的總量
  curve: 0.8,       // 疊回畫面前的指數：越小光暈越寬越霧，1 最收
  // 第 23 班在第 01 站點完燈的畫面上試過三組：strength 0.9／radius 0.55／curve 0.6 和更寬的一組整張圖都蒙一層暖霧、水不藍了；現在這組只有燈和被照亮的橋面外面一圈。
};
const KEY = 'wishcity-metaverse-glow-v1';

const HIGH_PASS = /* glsl */`
  uniform sampler2D tDiffuse;
  uniform float luminosityThreshold;
  uniform float smoothWidth;
  uniform float uClamp;
  varying vec2 vUv;
  void main() {
    vec3 c = texture2D( tDiffuse, vUv ).rgb;
    float v = max( c.r, max( c.g, c.b ) );
    float a = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );
    gl_FragColor = vec4( min( c, vec3( uClamp ) ) * a, 1.0 );
  }`;

const OVERLAY = /* glsl */`
  uniform sampler2D tBloom;
  uniform float uGain;
  uniform float uCurve;
  varying vec2 vUv;
  void main() {
    vec3 b = max( texture2D( tBloom, vUv ).rgb, vec3( 0.0 ) ) * uGain;
    b = 1.0 - exp( -b );
    gl_FragColor = vec4( pow( b, vec3( uCurve ) ), 1.0 );
  }`;

// skip：畫光暈那一層時先藏起來的東西（玩家的光球：永遠在畫面正中間、離鏡頭又近，讓它發光暈會白一大塊）
export function makeGlow({ renderer, scene, camera, skip = [] }) {
  const ext = renderer.extensions;
  const supported = ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float');
  const size = new THREE.Vector2();
  let rt = null, pass = null, quad = null, on = false;

  function measure() {
    renderer.getDrawingBufferSize(size);
    size.set(Math.max(2, Math.round(size.x * GLOW.scale)), Math.max(2, Math.round(size.y * GLOW.scale)));
  }

  function build() {
    measure();
    rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
    pass = new UnrealBloomPass(size.clone(), GLOW.strength, GLOW.radius, GLOW.threshold);
    pass.highPassUniforms.uClamp = { value: GLOW.clamp };
    pass.materialHighPassFilter.fragmentShader = HIGH_PASS;
    pass.materialHighPassFilter.needsUpdate = true;
    quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tBloom: { value: null }, uGain: { value: GLOW.gain }, uCurve: { value: GLOW.curve } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
      fragmentShader: OVERLAY,
      // 濾色：畫面 + 光暈 ×（1 − 畫面）。亮的地方加得少，不會白成一片。
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor,
      transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    }));
  }

  function destroy() {
    rt?.dispose(); pass?.dispose(); quad?.material.dispose(); quad?.dispose();
    rt = pass = quad = null;
  }

  const api = {
    supported,
    params: GLOW,
    onChange: null,   // 開或關了就叫一聲（按鈕上的字跟著改）
    get on() { return on; },
    // 上次有沒有開（預設關）
    get saved() { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } },
    set(want, { save = true } = {}) {
      want = !!want && supported;
      if (want === on) return on;
      if (want) {
        try { build(); } catch (err) { console.warn('光暈開不起來', err); destroy(); return on; }
      } else destroy();
      on = want;
      api.onChange?.(on);
      if (save) { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* 存不了就只記在這一次 */ } }
      return on;
    },
    resize() {
      if (!on) return;
      measure();
      rt.setSize(size.x, size.y);
      pass.setSize(size.x, size.y);
    },
    // 要排在「底圖已經畫到畫面上」之後呼叫
    render() {
      if (!on) return;
      const shown = skip.map((o) => o.visible);
      for (const o of skip) o.visible = false;
      renderer.setRenderTarget(rt);
      renderer.render(scene, camera);
      skip.forEach((o, i) => { o.visible = shown[i]; });
      pass.threshold = GLOW.threshold; pass.strength = GLOW.strength; pass.radius = GLOW.radius;
      pass.highPassUniforms.smoothWidth.value = GLOW.knee;
      pass.highPassUniforms.uClamp.value = GLOW.clamp;
      pass.render(renderer, null, rt, 0, false);
      renderer.setRenderTarget(null);
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      const u = quad.material.uniforms;
      u.tBloom.value = pass.renderTargetsHorizontal[0].texture;
      u.uGain.value = GLOW.gain; u.uCurve.value = GLOW.curve;
      quad.render(renderer);
      renderer.autoClear = auto;
    },
  };
  return api;
}
