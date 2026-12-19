/**
 * 臺灣街頭小吃 3D 遊戲系統 - 豆花軟體物理模擬模組
 * 支援木桶豆花表面真實挖痕（凹坑＋邊緣微隆起＋晃動）與平勺片狀豆花彈性軟體變形
 */

import * as THREE from 'three';

/** 建立嫩滑濕潤的豆花 MeshPhysicalMaterial */
export function createTofuMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: 0xfffcf0,
    roughness: 0.09,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transmission: 0.18,
    thickness: 0.28,
    ior: 1.38
  });
}

/** 建立勺面上的微彎弧形豆花片幾何 */
export function createScoopSliceGeometry({ length = 0.24, width = 0.17, thickness = 0.032, seed = 1 } = {}) {
  const geo = new THREE.BoxGeometry(length, thickness, width, 10, 2, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = x / (length * 0.5);
    const nz = z / (width * 0.5);
    const r2 = nx * nx + nz * nz;
    // 橢圓修邊＋中央微拱弧度＋自然邊緣不規則波動
    const edgePinch = Math.max(0.18, 1.0 - r2 * 0.42);
    const arch = (1.0 - nx * nx) * 0.018;
    const ripple = Math.sin(nx * 4.2 + seed) * Math.cos(nz * 3.7 - seed) * 0.006;
    pos.setY(i, y * edgePinch + arch + ripple);
  }
  geo.computeVertexNormals();
  return geo;
}

/** 木桶豆花表面（可連續挖出勺痕凹坑並產生彈性晃動） */
export class TofuSurface {
  constructor({ radius = 0.56, segments = 44, material = null } = {}) {
    this.radius = radius;
    this.material = material || createTofuMaterial();
    this.geometry = new THREE.CylinderGeometry(radius, radius, 0.08, segments, 1, false);

    // 細分頂部圓盤以承載真實勺痕凹坑，改用 PlaneGeometry 裁成圓盤更均勻
    this.geometry.dispose();
    const res = 28;
    const plane = new THREE.PlaneGeometry(radius * 2, radius * 2, res, res);
    plane.rotateX(-Math.PI / 2);
    const pos = plane.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const d = Math.hypot(x, z);
      if (d > radius) {
        const s = radius / d;
        pos.setX(i, x * s);
        pos.setZ(i, z * s);
      }
    }
    plane.computeVertexNormals();
    this.geometry = plane;
    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.receiveShadow = true;

    this.count = pos.count;
    this.restY = new Float32Array(this.count);
    this.dispY = new Float32Array(this.count);
    this.velY = new Float32Array(this.count);
    this.carvedOffset = new Float32Array(this.count);
    this.totalCarved = 0;
  }

  /** 在木桶表面挖出一匙真實的橢圓淺坑，並使邊緣微隆起及整塊豆花彈晃 */
  carve(localX = 0, localZ = 0, { length = 0.26, width = 0.18, depth = 0.055 } = {}) {
    this.totalCarved += 1;
    const pos = this.geometry.attributes.position;
    const rx = length * 0.5;
    const rz = width * 0.5;

    for (let i = 0; i < this.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const dx = (vx - localX) / rx;
      const dz = (vz - localZ) / rz;
      const r2 = dx * dx + dz * dz;

      if (r2 < 1.0) {
        // 勺坑內部平滑凹陷
        const pit = Math.cos(r2 * Math.PI * 0.5) * depth;
        this.carvedOffset[i] -= pit;
        this.velY[i] -= 0.45 * (1 - r2);
      } else if (r2 < 1.65) {
        // 坑緣微微隆起＋周邊波動
        const rim = Math.sin(((r2 - 1.0) / 0.65) * Math.PI) * depth * 0.16;
        this.carvedOffset[i] += rim;
        this.velY[i] += 0.25;
      }
      // 整體液位略微下降
      this.carvedOffset[i] -= depth * 0.08;
    }

    return {
      length: length * (0.9 + Math.random() * 0.2),
      width: width * (0.9 + Math.random() * 0.2),
      thickness: 0.028 + Math.random() * 0.012,
      seed: this.totalCarved * 1.7 + Math.random()
    };
  }

  reset() {
    this.totalCarved = 0;
    this.carvedOffset.fill(0);
    this.dispY.fill(0);
    this.velY.fill(0);
    const pos = this.geometry.attributes.position;
    for (let i = 0; i < this.count; i++) {
      pos.setY(i, 0);
    }
    pos.needsUpdate = true;
    this.geometry.computeVertexNormals();
  }

  update(dt) {
    const clampedDt = Math.min(dt, 0.033);
    const pos = this.geometry.attributes.position;
    const stiffness = 120.0;
    const damping = 7.5;
    let moved = false;

    for (let i = 0; i < this.count; i++) {
      const y = this.dispY[i];
      const v = this.velY[i];
      if (Math.abs(y) > 0.0002 || Math.abs(v) > 0.001) {
        const accel = -stiffness * y - damping * v;
        this.velY[i] = v + accel * clampedDt;
        this.dispY[i] = y + this.velY[i] * clampedDt;
        moved = true;
      } else {
        this.dispY[i] = 0;
        this.velY[i] = 0;
      }
      pos.setY(i, this.restY[i] + this.carvedOffset[i] + this.dispY[i]);
    }

    if (moved || this.totalCarved > 0) {
      pos.needsUpdate = true;
      if (moved) this.geometry.computeVertexNormals();
    }
  }
}

/** 單片可變形軟體豆花片（勺上慣性下垂晃動 ＋ 落碗順弧攤開彈晃） */
export class TofuSlice {
  constructor({ shapeParams = {}, material = null, seed = 1 } = {}) {
    this.material = material || createTofuMaterial();
    this.geometry = createScoopSliceGeometry({
      length: shapeParams.length || 0.25,
      width: shapeParams.width || 0.18,
      thickness: shapeParams.thickness || 0.032,
      seed: shapeParams.seed ?? seed
    });
    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;

    const pos = this.geometry.attributes.position;
    this.count = pos.count;
    this.restPos = new Float32Array(this.count * 3);
    this.targetPos = new Float32Array(this.count * 3);
    this.vel = new Float32Array(this.count * 3);

    for (let i = 0; i < this.count * 3; i++) {
      this.restPos[i] = pos.array[i];
      this.targetPos[i] = pos.array[i];
    }

    this.isSettled = true;
  }

  /** 勺子移動時傳入速度向量，讓豆花片兩端產生真實慣性下垂晃動 */
  setInertia(velVec3) {
    this.isSettled = false;
    const pos = this.geometry.attributes.position;
    for (let i = 0; i < this.count; i++) {
      const rx = this.restPos[i * 3];
      const rz = this.restPos[i * 3 + 2];
      const edgeFactor = Math.min(1.0, (rx * rx + rz * rz) * 28.0);
      this.vel[i * 3] -= velVec3.x * edgeFactor * 0.4;
      this.vel[i * 3 + 1] -= (Math.abs(velVec3.x) + Math.abs(velVec3.y)) * edgeFactor * 0.55;
      this.vel[i * 3 + 2] -= velVec3.z * edgeFactor * 0.4;
    }
    pos.needsUpdate = true;
  }

  /** 落入碗中：觸發嫩滑晃動並順著碗底弧度自然攤開貼合 */
  land({ bowlRadius = 0.46, bowlCurvature = 0.14, stackHeight = 0 } = {}) {
    this.isSettled = false;
    for (let i = 0; i < this.count; i++) {
      const rx = this.restPos[i * 3];
      const ry = this.restPos[i * 3 + 1];
      const rz = this.restPos[i * 3 + 2];
      const r2 = (rx * rx + rz * rz) / (bowlRadius * bowlRadius);

      // 順碗弧微微上翹攤平
      const spread = 1.14;
      this.targetPos[i * 3] = rx * spread;
      this.targetPos[i * 3 + 1] = ry * 0.84 + r2 * bowlCurvature + stackHeight;
      this.targetPos[i * 3 + 2] = rz * spread;

      // 撞擊碗底的果凍彈性垂直／徑向脈衝
      this.vel[i * 3] += rx * 1.4;
      this.vel[i * 3 + 1] -= 0.75 + Math.random() * 0.35;
      this.vel[i * 3 + 2] += rz * 1.4;
    }
  }

  update(dt) {
    if (this.isSettled) return;
    const clampedDt = Math.min(dt, 0.033);
    const pos = this.geometry.attributes.position;
    const stiffness = 145.0;
    const damping = 8.2;
    let maxEnergy = 0;

    for (let i = 0; i < this.count; i++) {
      const idx = i * 3;
      for (let axis = 0; axis < 3; axis++) {
        const cur = pos.array[idx + axis];
        const tgt = this.targetPos[idx + axis];
        const v = this.vel[idx + axis];
        const disp = cur - tgt;
        const accel = -stiffness * disp - damping * v;
        const nv = v + accel * clampedDt;
        const np = cur + nv * clampedDt;
        this.vel[idx + axis] = nv;
        pos.array[idx + axis] = np;
        maxEnergy = Math.max(maxEnergy, Math.abs(disp) + Math.abs(nv) * 0.05);
      }
    }

    pos.needsUpdate = true;
    this.geometry.computeVertexNormals();

    if (maxEnergy < 0.0008) {
      this.isSettled = true;
    }
  }

  dispose() {
    this.geometry.dispose();
  }
}
