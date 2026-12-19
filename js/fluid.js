/**
 * 臺灣街頭小吃 3D 遊戲系統 - 即時 PBF 連續流體模擬與 MarchingCubes 等值面渲染模組
 * 讓醬汁、麵糊、高湯、糖水、蛋白與蛋黃形成連續流束並融合成真實液面
 */

import * as THREE from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';

const PRESETS = {
  sauce: {
    color: 0x3b1d0a,
    viscosity: 0.22,
    cohesion: 0.045,
    roughness: 0.14,
    clearcoat: 1.0,
    transmission: 0.0,
    opacity: 0.96,
    mcStrength: 1.1,
    mcSubtract: 10
  },
  batter: {
    color: 0xfef3c7,
    viscosity: 0.28,
    cohesion: 0.05,
    roughness: 0.24,
    clearcoat: 0.75,
    transmission: 0.0,
    opacity: 0.98,
    mcStrength: 1.2,
    mcSubtract: 10
  },
  broth: {
    color: 0xd97706,
    viscosity: 0.06,
    cohesion: 0.02,
    roughness: 0.04,
    clearcoat: 1.0,
    transmission: 0.55,
    opacity: 0.78,
    mcStrength: 1.05,
    mcSubtract: 11
  },
  syrup: {
    color: 0x92400e,
    viscosity: 0.09,
    cohesion: 0.025,
    roughness: 0.04,
    clearcoat: 1.0,
    transmission: 0.6,
    opacity: 0.82,
    mcStrength: 1.05,
    mcSubtract: 11
  },
  tea: {
    color: 0xb45309,
    viscosity: 0.05,
    cohesion: 0.02,
    roughness: 0.05,
    clearcoat: 1.0,
    transmission: 0.5,
    opacity: 0.82,
    mcStrength: 1.05,
    mcSubtract: 11
  },
  eggWhite: {
    color: 0xf8fafc,
    viscosity: 0.34,
    cohesion: 0.065,
    roughness: 0.08,
    clearcoat: 1.0,
    transmission: 0.38,
    opacity: 0.88,
    mcStrength: 1.25,
    mcSubtract: 10
  },
  yolk: {
    color: 0xf59e0b,
    viscosity: 0.42,
    cohesion: 0.14,
    roughness: 0.06,
    clearcoat: 1.0,
    transmission: 0.0,
    opacity: 0.98,
    mcStrength: 1.45,
    mcSubtract: 9
  }
};

/** 單一流體群組（對應同一次傾倒或同一種液體材質） */
class FluidBatch {
  constructor(scene, presetName, colorHex, surfaces, bowls) {
    this.scene = scene;
    this.preset = PRESETS[presetName] || PRESETS.sauce;
    this.surfaces = surfaces;
    this.bowls = bowls;

    const mat = new THREE.MeshPhysicalMaterial({
      color: colorHex ?? this.preset.color,
      roughness: this.preset.roughness,
      clearcoat: this.preset.clearcoat,
      clearcoatRoughness: 0.06,
      transmission: this.preset.transmission,
      thickness: 0.15,
      transparent: this.preset.opacity < 0.99 || this.preset.transmission > 0,
      opacity: this.preset.opacity
    });

    this.mc = new MarchingCubes(28, mat, false, false, 16000);
    this.mc.isolation = 76;
    this.mc.castShadow = true;
    this.mc.receiveShadow = true;
    this.scene.add(this.mc);
    this.mat = mat;

    // 粒子 SOA 結構（效能優先，最多 120 顆/批次，全局最多 600 顆）
    this.particles = [];
    this.age = 0;
    this.maxAge = 4.6;
    this.frozen = false;
    this.center = new THREE.Vector3();
    this.halfExtent = 0.65;
  }

  addParticle(x, y, z, vx, vy, vz) {
    this.particles.push({
      x, y, z,
      px: x, py: y, pz: z,
      vx, vy, vz
    });
  }

  stepPBF(dt, h = 0.055) {
    const n = this.particles.length;
    if (n === 0 || this.frozen) return;

    const h2 = h * h;
    const poly6 = 315 / (64 * Math.PI * Math.pow(h, 9));
    const spikyGrad = -45 / (Math.PI * Math.pow(h, 6));
    const restDensity = 5500;
    const gravity = -12.5;

    // 空間雜湊格
    const cellSize = h;
    const grid = new Map();
    const cellKey = (cx, cy, cz) => ((cx * 73856093) ^ (cy * 19349663) ^ (cz * 83492791));

    // 預測位置
    for (let i = 0; i < n; i++) {
      const p = this.particles[i];
      p.px = p.x;
      p.py = p.y;
      p.pz = p.z;
      p.vy += gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      const cx = Math.floor(p.x / cellSize);
      const cy = Math.floor(p.y / cellSize);
      const cz = Math.floor(p.z / cellSize);
      const k = cellKey(cx, cy, cz);
      let bucket = grid.get(k);
      if (!bucket) {
        bucket = [];
        grid.set(k, bucket);
      }
      bucket.push(i);
    }

    // 2 次 PBF 密度與表面張力迭代
    const lambdas = new Float32Array(n);
    for (let iter = 0; iter < 2; iter++) {
      for (let i = 0; i < n; i++) {
        const pi = this.particles[i];
        const cx = Math.floor(pi.x / cellSize);
        const cy = Math.floor(pi.y / cellSize);
        const cz = Math.floor(pi.z / cellSize);

        let rho = 0;
        let gradSumSq = 0;
        let gx = 0;
        let gy = 0;
        let gz = 0;

        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dz = -1; dz <= 1; dz++) {
              const bucket = grid.get(cellKey(cx + dx, cy + dy, cz + dz));
              if (!bucket) continue;
              for (let b = 0; b < bucket.length; b++) {
                const j = bucket[b];
                const pj = this.particles[j];
                const rx = pi.x - pj.x;
                const ry = pi.y - pj.y;
                const rz = pi.z - pj.z;
                const r2 = rx * rx + ry * ry + rz * rz;
                if (r2 < h2) {
                  const diff = h2 - r2;
                  rho += poly6 * diff * diff * diff;
                  if (i !== j && r2 > 1e-8) {
                    const r = Math.sqrt(r2);
                    const w = (spikyGrad * (h - r) * (h - r)) / (r * restDensity);
                    const wx = w * rx;
                    const wy = w * ry;
                    const wz = w * rz;
                    gx += wx;
                    gy += wy;
                    gz += wz;
                    gradSumSq += wx * wx + wy * wy + wz * wz;
                  }
                }
              }
            }
          }
        }
        gradSumSq += gx * gx + gy * gy + gz * gz;
        const c = rho / restDensity - 1.0;
        lambdas[i] = c > 0 ? -c / (gradSumSq + 0.008) : 0;
      }

      // 位置修正 + 內聚力（表面張力）
      for (let i = 0; i < n; i++) {
        const pi = this.particles[i];
        const cx = Math.floor(pi.x / cellSize);
        const cy = Math.floor(pi.y / cellSize);
        const cz = Math.floor(pi.z / cellSize);
        let dxSum = 0;
        let dySum = 0;
        let dzSum = 0;

        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dz = -1; dz <= 1; dz++) {
              const bucket = grid.get(cellKey(cx + dx, cy + dy, cz + dz));
              if (!bucket) continue;
              for (let b = 0; b < bucket.length; b++) {
                const j = bucket[b];
                if (i === j) continue;
                const pj = this.particles[j];
                const rx = pi.x - pj.x;
                const ry = pi.y - pj.y;
                const rz = pi.z - pj.z;
                const r2 = rx * rx + ry * ry + rz * rz;
                if (r2 < h2 && r2 > 1e-8) {
                  const r = Math.sqrt(r2);
                  const w = (spikyGrad * (h - r) * (h - r)) / (r * restDensity);
                  const s = lambdas[i] + lambdas[j];
                  dxSum += s * w * rx;
                  dySum += s * w * ry;
                  dzSum += s * w * rz;

                  // 表面張力內聚微吸力（防止液柱斷裂成單顆球）
                  const coh = this.preset.cohesion * 0.015;
                  dxSum -= rx * coh;
                  dySum -= ry * coh;
                  dzSum -= rz * coh;
                }
              }
            }
          }
        }
        pi.x += dxSum * 0.45;
        pi.y += dySum * 0.45;
        pi.z += dzSum * 0.45;
      }
    }

    // 碰撞：碗與水平檯面（高摩擦零反彈，攤開沾附）
    const pRadius = 0.02;
    for (let i = 0; i < n; i++) {
      const p = this.particles[i];
      let onGround = false;

      for (let b = 0; b < this.bowls.length; b++) {
        const bowl = this.bowls[b];
        const bx = p.x - bowl.x;
        const bz = p.z - bowl.z;
        const distXZ = Math.hypot(bx, bz);
        if (distXZ < bowl.radius + 0.08 && p.y >= bowl.y - 0.05 && p.y <= bowl.y + bowl.depth + 0.08) {
          if (p.y < bowl.y + pRadius) {
            p.y = bowl.y + pRadius;
            onGround = true;
          }
          if (distXZ > bowl.radius - pRadius && distXZ > 1e-6) {
            const scale = (bowl.radius - pRadius) / distXZ;
            p.x = bowl.x + bx * scale;
            p.z = bowl.z + bz * scale;
          }
        }
      }

      if (!onGround) {
        for (let s = 0; s < this.surfaces.length; s++) {
          const sf = this.surfaces[s];
          if (Math.abs(p.x - sf.x) <= sf.halfW && Math.abs(p.z - sf.z) <= sf.halfD) {
            if (p.y < sf.y + pRadius && p.y > sf.y - 0.25) {
              p.y = sf.y + pRadius;
              onGround = true;
            }
          }
        }
      }

      // 更新速度 + XSPH 黏滯阻尼
      const invDt = 1 / Math.max(dt, 1e-4);
      p.vx = (p.x - p.px) * invDt;
      p.vy = (p.y - p.py) * invDt;
      p.vz = (p.z - p.pz) * invDt;

      const damp = onGround ? (1.0 - Math.min(0.65, this.preset.viscosity * 1.4)) : (1.0 - this.preset.viscosity * 0.15);
      p.vx *= damp;
      p.vy *= damp;
      p.vz *= damp;
      if (onGround && p.vy < 0) p.vy = 0;
    }
  }

  updateMarchingCubes() {
    const n = this.particles.length;
    if (n === 0) return;

    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (let i = 0; i < n; i++) {
      const p = this.particles[i];
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.z < minZ) minZ = p.z;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
      if (p.z > maxZ) maxZ = p.z;
    }

    const pad = 0.18;
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const span = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 0.35) + pad * 2;
    this.halfExtent = span * 0.5;

    this.mc.position.set(cx, cy, cz);
    this.mc.scale.setScalar(this.halfExtent);
    this.mc.reset();

    const strength = this.preset.mcStrength / Math.max(1, Math.sqrt(n) * 0.28);
    const subtract = this.preset.mcSubtract;
    const invSpan = 1 / span;

    for (let i = 0; i < n; i++) {
      const p = this.particles[i];
      const bx = (p.x - (cx - this.halfExtent)) * invSpan;
      const by = (p.y - (cy - this.halfExtent)) * invSpan;
      const bz = (p.z - (cz - this.halfExtent)) * invSpan;
      if (bx > 0.05 && bx < 0.95 && by > 0.05 && by < 0.95 && bz > 0.05 && bz < 0.95) {
        this.mc.addBall(bx, by, bz, strength, subtract);
      }
    }
    this.mc.update();
  }

  dispose() {
    this.scene.remove(this.mc);
    this.mc.geometry?.dispose();
    this.mat.dispose();
  }
}

export class FluidSystem {
  constructor(scene) {
    this.scene = scene;
    this.surfaces = [];
    this.bowls = [];
    this.batches = [];
    this.pendingPours = [];
  }

  addSurface({ x, z, y, halfW, halfD }) {
    this.surfaces.push({ x, z, y, halfW, halfD });
  }

  addBowl({ x, y, z, radius, depth }) {
    this.bowls.push({ x, y, z, radius, depth });
  }

  /** 傾倒連續液體流束 */
  pour(origin, colorHex, { count = 72, spread = 0.035, duration = 0.65, preset = 'sauce' } = {}) {
    // 超過總粒子上限時清理最舊的批次
    let total = this.batches.reduce((acc, b) => acc + b.particles.length, 0);
    while (total + count > 560 && this.batches.length > 0) {
      const old = this.batches.shift();
      total -= old.particles.length;
      old.dispose();
    }

    const batch = new FluidBatch(this.scene, preset, colorHex, this.surfaces, this.bowls);
    this.batches.push(batch);

    this.pendingPours.push({
      batch,
      origin: { ...origin },
      remaining: Math.min(count, 110),
      interval: Math.max(0.004, duration / Math.min(count, 110)),
      timer: 0,
      spread
    });
  }

  /** 夜市牛排打蛋：半透明高黏蛋白＋中央內聚蛋黃同時落於鐵板攤開 */
  pourEgg(origin) {
    this.pour(origin, 0xf8fafc, {
      count: 64,
      spread: 0.055,
      duration: 0.25,
      preset: 'eggWhite'
    });
    this.pour({ x: origin.x, y: origin.y + 0.04, z: origin.z }, 0xf59e0b, {
      count: 18,
      spread: 0.015,
      duration: 0.14,
      preset: 'yolk'
    });
  }

  update(dt) {
    if (this.pendingPours.length === 0 && this.batches.length === 0) return;
    const clampedDt = Math.min(dt, 0.033);

    for (let i = this.pendingPours.length - 1; i >= 0; i--) {
      const p = this.pendingPours[i];
      p.timer -= clampedDt;
      while (p.timer <= 0 && p.remaining > 0) {
        p.batch.addParticle(
          p.origin.x + (Math.random() - 0.5) * p.spread,
          p.origin.y,
          p.origin.z + (Math.random() - 0.5) * p.spread,
          (Math.random() - 0.5) * 0.18,
          -1.45 - Math.random() * 0.35,
          (Math.random() - 0.5) * 0.18
        );
        p.remaining -= 1;
        p.timer += p.interval;
      }
      if (p.remaining <= 0) {
        this.pendingPours.splice(i, 1);
      }
    }

    for (let i = this.batches.length - 1; i >= 0; i--) {
      const b = this.batches[i];
      b.age += clampedDt;
      if (!b.frozen) {
        b.stepPBF(clampedDt);
        b.updateMarchingCubes();
        if (b.age > 2.8) {
          b.frozen = true;
        }
      }
      if (b.age > b.maxAge - 0.8) {
        const fade = Math.max(0, (b.maxAge - b.age) / 0.8);
        b.mat.transparent = true;
        b.mat.opacity = b.preset.opacity * fade;
      }
      if (b.age >= b.maxAge) {
        b.dispose();
        this.batches.splice(i, 1);
      }
    }
  }

  clearRegion(center, radius = 1.6) {
    for (let i = this.batches.length - 1; i >= 0; i--) {
      const b = this.batches[i];
      const dist = Math.hypot(b.mc.position.x - center.x, b.mc.position.z - center.z);
      if (dist <= radius) {
        b.dispose();
        this.batches.splice(i, 1);
      }
    }
  }
}
