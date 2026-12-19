/**
 * 臺灣街頭小吃 3D 遊戲系統 - Rapier3D (WASM) 真實 3D 物理引擎模組
 * 支援固定步長累加器、CCD 防穿透、彈簧阻尼滑鼠抓握、碎蛋殼剛體並對接 PBF 連續流體系統
 */

import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';

await RAPIER.init();

export class NightMarketPhysics {
  constructor(scene = null) {
    this.scene = scene;
    this.world = new RAPIER.World({ x: 0.0, y: -14.5, z: 0.0 });
    this.accumulator = 0;

    // 儲存註冊的動態食材剛體與靜態檯面資訊
    this.items = new Map();
    this.interactableMeshes = [];
    this.surfaces = [];

    // 滑鼠抓握拖曳狀態（使用 PD 彈簧控制器，避免穿透檯面）
    this.draggedKey = null;
    this.dragTarget = { x: 0, y: 0, z: 0 };

    // 獨立流體模擬系統對接
    this.fluidSystem = null;

    // 暫時性碎蛋殼剛體
    this.transientBodies = [];
    this.sharedShellGeo = new THREE.SphereGeometry(0.085, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
  }

  /** 連接外部 PBF + MarchingCubes 流體系統 */
  setFluidSystem(fluidSystem) {
    this.fluidSystem = fluidSystem;
  }

  /** 回傳所有檯面資訊供流體系統做精準碰撞 */
  getSurfaces() {
    return this.surfaces;
  }

  /** 為指定攤位建立靜態鐵板/檯面與隱形防掉落圍欄 */
  addStallCounterCollider(worldCenter, surfaceY, halfW = 1.15, halfD = 0.72) {
    this.surfaces.push({
      x: worldCenter.x,
      z: worldCenter.z,
      y: surfaceY,
      halfW,
      halfD
    });

    if (this.fluidSystem) {
      this.fluidSystem.addSurface({
        x: worldCenter.x,
        z: worldCenter.z,
        y: surfaceY,
        halfW,
        halfD
      });
    }

    // 檯面主碰撞盒
    const floorBody = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.fixed().setTranslation(worldCenter.x, surfaceY - 0.08, worldCenter.z)
    );
    this.world.createCollider(
      RAPIER.ColliderDesc.cuboid(halfW, 0.08, halfD).setFriction(0.65).setRestitution(0.18),
      floorBody
    );

    // 四周低矮隱形擋牆，避免食材拋翻時飛出攤車外
    const wallHeight = 0.55;
    const wallThick = 0.06;
    const walls = [
      { x: 0, z: halfD + wallThick, hx: halfW, hz: wallThick },
      { x: 0, z: -(halfD + wallThick), hx: halfW, hz: wallThick },
      { x: halfW + wallThick, z: 0, hx: wallThick, hz: halfD },
      { x: -(halfW + wallThick), z: 0, hx: wallThick, hz: halfD }
    ];
    walls.forEach((w) => {
      const wb = this.world.createRigidBody(
        RAPIER.RigidBodyDesc.fixed().setTranslation(worldCenter.x + w.x, surfaceY + wallHeight * 0.5, worldCenter.z + w.z)
      );
      this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(w.hx, wallHeight, w.hz).setFriction(0.4).setRestitution(0.25),
        wb
      );
    });
  }

  /** 註冊可受重力與滑鼠撥動的 3D 食材 */
  registerFood(key, mesh, parentGroup, worldAnchor, { halfExtents, radius, mass = 0.45, restLocalPos }) {
    const worldX = worldAnchor.x + restLocalPos.x;
    const worldY = restLocalPos.y;
    const worldZ = worldAnchor.z + restLocalPos.z;

    const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(worldX, worldY, worldZ)
      .setLinearDamping(0.35)
      .setAngularDamping(0.45)
      .setCcdEnabled(true);

    const body = this.world.createRigidBody(bodyDesc);

    const colliderDesc = radius
      ? RAPIER.ColliderDesc.ball(radius)
      : RAPIER.ColliderDesc.cuboid(halfExtents.x, halfExtents.y, halfExtents.z);

    colliderDesc
      .setDensity(mass * 4.0)
      .setFriction(0.62)
      .setRestitution(0.2);

    this.world.createCollider(colliderDesc, body);
    body.sleep();

    mesh.userData.physicsKey = key;
    mesh.traverse((child) => {
      child.userData.physicsKey = key;
      if (child.isMesh) {
        this.interactableMeshes.push(child);
      }
    });

    this.items.set(key, {
      key,
      body,
      mesh,
      parentGroup,
      worldAnchor,
      restLocalPos: { ...restLocalPos },
      active: false
    });
  }

  /** 讓食材從空中落下，產生真實重力與鐵板彈跳 */
  dropFood(key, dropHeight = 0.65) {
    const item = this.items.get(key);
    if (!item) return;
    item.active = true;
    const { body, worldAnchor, restLocalPos } = item;
    body.wakeUp();
    body.setTranslation(
      { x: worldAnchor.x + restLocalPos.x, y: restLocalPos.y + dropHeight, z: worldAnchor.z + restLocalPos.z },
      true
    );
    body.setLinvel({ x: (Math.random() - 0.5) * 0.2, y: -0.4, z: (Math.random() - 0.5) * 0.2 }, true);
    body.setAngvel({ x: (Math.random() - 0.5) * 2.0, y: 0, z: (Math.random() - 0.5) * 2.0 }, true);
  }

  /** 施加真實向上拋翻衝量與翻滾角速度 */
  flipFoodImpulse(key, power = 1.0, { keepInSlot = false } = {}) {
    const item = this.items.get(key);
    if (!item) return;
    item.active = true;
    const { body } = item;
    body.wakeUp();
    body.setLinvel(
      keepInSlot
        ? { x: 0, y: 2.35 * power, z: 0 }
        : { x: (Math.random() - 0.5) * 0.4, y: 3.35 * power, z: (Math.random() - 0.5) * 0.4 },
      true
    );
    body.setAngvel(
      {
        x: (Math.random() > 0.5 ? 1 : -1) * (8.5 + Math.random() * 2.5),
        y: (Math.random() - 0.5) * 2.5,
        z: (Math.random() - 0.5) * 3.0
      },
      true
    );
  }

  /** 滑鼠直接點擊或拖曳撥動食材 */
  nudgeFood(key, dirX = 0, dirZ = 0) {
    const item = this.items.get(key);
    if (!item) return;
    item.active = true;
    const { body } = item;
    body.wakeUp();
    body.applyImpulse({ x: dirX * 0.9, y: 1.15, z: dirZ * 0.9 }, true);
  }

  /** 重置食材至靜止狀態 */
  resetFood(key) {
    const item = this.items.get(key);
    if (!item) return;
    item.active = false;
    const { body, mesh, worldAnchor, restLocalPos } = item;
    body.setTranslation(
      { x: worldAnchor.x + restLocalPos.x, y: restLocalPos.y, z: worldAnchor.z + restLocalPos.z },
      true
    );
    body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    body.sleep();
    mesh.position.set(restLocalPos.x, restLocalPos.y, restLocalPos.z);
    mesh.rotation.set(0, 0, 0);
  }

  /** 滑鼠按下抓取 3D 食材 */
  startDrag(key, hitPoint) {
    const item = this.items.get(key);
    if (!item) return false;
    item.active = true;
    item.body.wakeUp();
    this.draggedKey = key;
    this.dragTarget = { x: hitPoint.x, y: hitPoint.y + 0.14, z: hitPoint.z };
    return true;
  }

  /** 更新滑鼠拖曳目標座標 */
  moveDrag(worldPoint) {
    if (!this.draggedKey) return;
    this.dragTarget = {
      x: worldPoint.x,
      y: Math.max(worldPoint.y + 0.12, 1.72),
      z: worldPoint.z
    };
  }

  /** 放開滑鼠，讓食材受重力自然落下彈跳 */
  endDrag() {
    this.draggedKey = null;
  }

  /** 觸發真實 3D 流體傾倒（轉由 PBF + MarchingCubes 流體系統處理） */
  spawnLiquidStream(worldOrigin, colorHex, opts = {}) {
    if (this.fluidSystem) {
      this.fluidSystem.pour(worldOrigin, colorHex, opts);
    }
  }

  /** 觸發超真實「打雞蛋」物理過程：Rapier 蛋殼飛散 + PBF 蛋白蛋黃傾倒 */
  spawnEggCrack(worldOrigin) {
    if (this.scene) {
      const shellMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65, side: THREE.DoubleSide });
      [-1, 1].forEach((side) => {
        const body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(worldOrigin.x + side * 0.05, worldOrigin.y + 0.1, worldOrigin.z)
            .setCcdEnabled(true)
        );
        this.world.createCollider(
          RAPIER.ColliderDesc.ball(0.065).setFriction(0.6).setRestitution(0.28),
          body
        );
        body.setLinvel({ x: side * (1.1 + Math.random() * 0.4), y: 1.35, z: (Math.random() - 0.5) * 0.6 }, true);
        body.setAngvel({ x: (Math.random() - 0.5) * 12, y: (Math.random() - 0.5) * 10, z: side * 14 }, true);

        const mesh = new THREE.Mesh(this.sharedShellGeo, shellMat);
        mesh.castShadow = true;
        this.scene.add(mesh);
        this.transientBodies.push({ body, mesh, life: 1.5 });
      });
    }

    if (this.fluidSystem) {
      this.fluidSystem.pourEgg(worldOrigin);
    }
  }

  /** 每幀以固定 1/60 步長推進 Rapier 物理世界並同步回 Three.js 模型 */
  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.accumulator += clampedDt;

    const fixedStep = 1 / 60;
    while (this.accumulator >= fixedStep) {
      if (this.draggedKey) {
        const item = this.items.get(this.draggedKey);
        if (item) {
          const pos = item.body.translation();
          const vx = (this.dragTarget.x - pos.x) * 14.0;
          const vy = (this.dragTarget.y - pos.y) * 14.0;
          const vz = (this.dragTarget.z - pos.z) * 14.0;
          item.body.setLinvel({ x: vx, y: vy, z: vz }, true);
        }
      }
      this.world.step();
      this.accumulator -= fixedStep;
    }

    this.items.forEach((item) => {
      if (!item.active || !item.mesh.visible) return;
      const t = item.body.translation();
      const r = item.body.rotation();
      item.mesh.position.set(t.x - item.worldAnchor.x, t.y, t.z - item.worldAnchor.z);
      item.mesh.quaternion.set(r.x, r.y, r.z, r.w);
    });

    for (let i = this.transientBodies.length - 1; i >= 0; i--) {
      const tb = this.transientBodies[i];
      tb.life -= clampedDt;
      if (tb.life <= 0) {
        this.world.removeRigidBody(tb.body);
        if (this.scene) this.scene.remove(tb.mesh);
        this.transientBodies.splice(i, 1);
        continue;
      }
      const t = tb.body.translation();
      const r = tb.body.rotation();
      tb.mesh.position.set(t.x, t.y, t.z);
      tb.mesh.quaternion.set(r.x, r.y, r.z, r.w);
    }
  }
}
