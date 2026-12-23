// 願城元宇宙 · 世界共用設定
// 配色取自本 repo〈Part-C〉的「夢幻光子系」Design Token。
import * as THREE from '../vendor/three.module.min.js';

export const COLORS = {
  bg: 0x09090f,
  ground: 0x14111f,
  plaza: 0x1d1830,
  primary: 0x7c3aed,
  accent: 0xec4899,
  cyan: 0x67e8f9,
  gold: 0xffd9a0,
  rail: 0x9d8cff,
};

// 環線：軌道在內圈，建地在外圈。一格 15 度，共 24 格。
export const RING = {
  rail: 84,        // 軌道半徑（公尺）
  platform: 89,    // 月台中心半徑
  plot: 132,       // 建地中心半徑
  plotRadius: 16,  // 建地半徑
  slots: 24,
  edge: 250,       // 世界邊界
};

// 第 k 格的角度：0 在正北（-Z），俯視順時針。
export function slotAngle(k) {
  return (k / RING.slots) * Math.PI * 2;
}

export function polar(radius, angle, y = 0) {
  return new THREE.Vector3(Math.sin(angle) * radius, y, -Math.cos(angle) * radius);
}

export function angleOf(x, z) {
  return Math.atan2(x, -z);
}

// 把角度差收進 -PI..PI
export function wrapAngle(a) {
  a = (a + Math.PI) % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a - Math.PI;
}

export const IS_TOUCH = matchMedia('(pointer: coarse)').matches;
