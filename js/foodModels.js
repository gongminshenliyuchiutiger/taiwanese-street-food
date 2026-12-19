/**
 * 臺灣街頭小吃 3D 遊戲系統 - 職人級高精細仿真 3D 食物雕刻模組
 * 使用 LatheGeometry、TubeGeometry（一條一條真實麵條與美乃滋細線）、ExtrudeGeometry（不規則牛排/雞排/荷包蛋）
 * 讓每一道臺灣街頭小吃都具備令人垂涎的仿真細節
 */

import * as THREE from 'three';

/** 程序化生成草莓表面凹點與淡黃籽貼圖 */
function createStrawberryTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // 漸層深紅到鮮紅果皮
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#9f1239');
  grad.addColorStop(0.35, '#e11d48');
  grad.addColorStop(0.85, '#f43f5e');
  grad.addColorStop(1, '#fda4af');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // 交錯排列的凹陷與金黃草莓籽
  for (let row = 0; row < 12; row++) {
    const y = 16 + row * 20;
    const offset = (row % 2) * 11;
    for (let col = 0; col < 12; col++) {
      const x = (col * 22 + offset) % 256;
      ctx.fillStyle = 'rgba(88, 12, 30, 0.55)';
      ctx.beginPath();
      ctx.ellipse(x, y + 1, 3.2, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.ellipse(x, y, 1.8, 3.0, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const strawberryTex = createStrawberryTexture();

/**
 * 1. 仿真水果雕刻（糖葫蘆專用）
 * - strawberry: 心形錐體 LatheGeometry + 草莓籽貼圖 + 5 片微捲翠綠星形萼葉
 * - tomato: 橢圓水潤聖女番茄 + 頂端綠蒂頭
 * - grape: 卵圓水滴巨峰葡萄 + 果粉微光澤
 */
export function createDetailedFruitMesh(fruitId) {
  const group = new THREE.Group();
  let glazeMesh;

  const glazeMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff7ed,
    transparent: true,
    opacity: 0.34,
    roughness: 0.03,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    ior: 1.5
  });

  if (fruitId === 'strawberry') {
    // 心形錐狀草莓輪廓
    const pts = [
      new THREE.Vector2(0.0, -0.21),
      new THREE.Vector2(0.08, -0.17),
      new THREE.Vector2(0.16, -0.07),
      new THREE.Vector2(0.20, 0.05),
      new THREE.Vector2(0.18, 0.14),
      new THREE.Vector2(0.10, 0.19),
      new THREE.Vector2(0.0, 0.20)
    ];
    const body = new THREE.Mesh(
      new THREE.LatheGeometry(pts, 24),
      new THREE.MeshPhysicalMaterial({
        map: strawberryTex,
        roughness: 0.32,
        clearcoat: 0.45
      })
    );
    group.add(body);

    // 貼合草莓心形輪廓的晶瑩薄脆糖衣（不再是寬大泡泡球！）
    const glazePts = pts.map((p) => new THREE.Vector2(p.x * 1.08, p.y * 1.07));
    glazeMesh = new THREE.Mesh(new THREE.LatheGeometry(glazePts, 24), glazeMat);

    // 5 片立體星形翠綠萼葉
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.55, side: THREE.DoubleSide });
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 4), leafMat);
      leaf.position.set(Math.cos(ang) * 0.07, 0.19, Math.sin(ang) * 0.07);
      leaf.rotation.z = -Math.PI * 0.42;
      leaf.rotation.y = -ang;
      group.add(leaf);
    }
  } else if (fruitId === 'tomato') {
    // 臺灣夜市經典：聖女小番茄＋側邊夾入「暗紅酸甜蜜餞（化應子）」！
    const pts = [
      new THREE.Vector2(0.0, -0.21),
      new THREE.Vector2(0.11, -0.18),
      new THREE.Vector2(0.17, -0.08),
      new THREE.Vector2(0.18, 0.02),
      new THREE.Vector2(0.16, 0.12),
      new THREE.Vector2(0.09, 0.19),
      new THREE.Vector2(0.0, 0.20)
    ];
    const body = new THREE.Mesh(
      new THREE.LatheGeometry(pts, 24),
      new THREE.MeshPhysicalMaterial({
        color: 0xea580c,
        roughness: 0.16,
        clearcoat: 0.9,
        clearcoatRoughness: 0.08
      })
    );
    group.add(body);

    // 經典臺灣蜜餞化應子夾心（微露於番茄側邊切口）
    const plum = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.17, 0.14),
      new THREE.MeshPhysicalMaterial({ color: 0x581c1c, roughness: 0.38, clearcoat: 0.65 })
    );
    plum.position.set(0.14, 0.0, 0.03);
    plum.rotation.y = 0.2;
    group.add(plum);

    const glazePts = pts.map((p) => new THREE.Vector2(p.x * 1.09, p.y * 1.07));
    glazeMesh = new THREE.Mesh(new THREE.LatheGeometry(glazePts, 24), glazeMat);

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.02, 0.06, 6),
      new THREE.MeshStandardMaterial({ color: 0x15803d })
    );
    stem.position.y = 0.21;
    group.add(stem);
  } else {
    // 巨峰葡萄（深紫飽滿卵圓＋霧面果粉光澤）
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.175, 20, 18),
      new THREE.MeshPhysicalMaterial({
        color: 0x4c1d95,
        roughness: 0.42,
        clearcoat: 0.35,
        sheen: 0.6,
        sheenColor: new THREE.Color(0xc4b5fd)
      })
    );
    body.scale.set(0.95, 1.15, 0.95);
    group.add(body);

    glazeMesh = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 18), glazeMat);
    glazeMesh.scale.set(0.95, 1.15, 0.95);
  }

  // 貼合水果形狀的透明晶瑩糖衣 + 垂墜小糖珠與細糖絲
  const glazeGroup = new THREE.Group();
  glazeGroup.add(glazeMesh);

  const drip = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), glazeMat);
  drip.scale.set(0.85, 1.35, 0.85);
  drip.position.set(0.07, -0.205, 0.05);
  glazeGroup.add(drip);

  glazeGroup.visible = false;
  group.add(glazeGroup);

  return { group, glazeGroup, glazeMat };
}

/**
 * 2. 仿真一條一條彎曲交織的 3D 麵條群組（陽春麵＆鐵板麵共用！）
 * 使用多條 CatmullRomCurve3 + TubeGeometry，絕非單顆圓球
 */
export function createNoodleStrandsGroup({
  count = 24,
  radius = 0.017,
  spread = 0.32,
  height = 0.14,
  color = 0xfef3c7,
  flatWide = false
} = {}) {
  const group = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.32,
    clearcoat: 0.55,
    clearcoatRoughness: 0.25
  });

  for (let i = 0; i < count; i++) {
    const baseAngle = (i / count) * Math.PI * 2 + (i % 3) * 0.4;
    const pts = [];
    const segs = 5;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const ang = baseAngle + t * Math.PI * (1.2 + (i % 4) * 0.25);
      const r = (0.06 + Math.sin(t * Math.PI) * spread) * (0.65 + (i % 5) * 0.09);
      const y = (Math.sin(t * Math.PI) * height) + ((i % 4) * 0.018);
      pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, radius, 6, false), mat);
    if (flatWide) {
      // 陽春寬麵：壓扁呈帶狀
      tube.scale.set(1.25, 0.45, 1.25);
    }
    group.add(tube);
  }
  return group;
}

/**
 * 3. 仿真切半滷蛋（外層深褐蛋白 + 切面米白 + 凸起金黃蛋黃）
 */
export function createHalvedBraisedEgg() {
  const g = new THREE.Group();

  // 外層深褐滷汁蛋殼蛋白（半顆橢圓）
  const outer = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    new THREE.MeshPhysicalMaterial({ color: 0x78350f, roughness: 0.25, clearcoat: 0.8 })
  );
  outer.scale.set(1.3, 0.85, 0.95);
  outer.rotation.x = Math.PI;
  g.add(outer);

  // 切面淡米色蛋白平面
  const cutWhite = new THREE.Mesh(
    new THREE.CircleGeometry(0.132, 16),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 })
  );
  cutWhite.scale.set(1.28, 0.92, 1);
  cutWhite.rotation.x = -Math.PI / 2;
  cutWhite.position.y = 0.005;
  g.add(cutWhite);

  // 中央凸起金黃溏心滷蛋黃
  const yolk = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 14, 12),
    new THREE.MeshPhysicalMaterial({ color: 0xea580c, roughness: 0.2, clearcoat: 0.9 })
  );
  yolk.scale.set(1.05, 0.48, 0.95);
  yolk.position.set(0.02, 0.015, 0);
  g.add(yolk);

  return g;
}

/**
 * 4. 仿真燙青菜（多片彎曲翠綠菜葉與白色脆菜梗）
 */
export function createBlanchedVeggies() {
  const g = new THREE.Group();
  const leafMat = new THREE.MeshPhysicalMaterial({ color: 0x16a34a, roughness: 0.35, clearcoat: 0.5, side: THREE.DoubleSide });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0xd9f99d, roughness: 0.4 });

  for (let i = 0; i < 4; i++) {
    const unit = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.022, 0.035), stemMat);
    stem.position.x = -0.07;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), leafMat);
    leaf.scale.set(1.3, 0.22, 0.95);
    leaf.position.x = 0.05;
    unit.add(stem, leaf);
    unit.position.set((i - 1.5) * 0.04, i * 0.018, (i % 2 === 0 ? 0.05 : -0.05));
    unit.rotation.y = (i - 1.5) * 0.48;
    unit.rotation.z = 0.15;
    g.add(unit);
  }
  return g;
}

/**
 * 5. 仿真新竹貢丸（表面帶十字刀花切口）
 */
export function createMeatballWithCrossCut() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.135, 16, 14),
    new THREE.MeshStandardMaterial({ color: 0xc2956e, roughness: 0.48 })
  );
  g.add(body);

  // 十字切花暗紋
  const cutMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.8 });
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.02, 0.022), cutMat);
  c1.position.y = 0.128;
  const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.02, 0.15), cutMat);
  c2.position.y = 0.128;
  g.add(c1, c2);
  return g;
}

/**
 * 6. 仿真厚切沙朗牛排（不規則有機輪廓 ExtrudeGeometry + 菱格焦痕）
 */
export function createDetailedSteakMesh(grillTex, bumpTex) {
  const shape = new THREE.Shape();
  shape.moveTo(-0.54, -0.22);
  shape.bezierCurveTo(-0.56, 0.15, -0.22, 0.38, 0.18, 0.34);
  shape.bezierCurveTo(0.52, 0.30, 0.60, 0.02, 0.48, -0.20);
  shape.bezierCurveTo(0.36, -0.38, -0.08, -0.32, -0.26, -0.34);
  shape.bezierCurveTo(-0.44, -0.36, -0.52, -0.32, -0.54, -0.22);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 4
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();

  const mat = new THREE.MeshPhysicalMaterial({
    map: grillTex,
    color: 0xffb4a2,
    roughness: 0.35,
    clearcoat: 0.5,
    bumpMap: bumpTex,
    bumpScale: 0.032
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return { mesh, mat };
}

/**
 * 7. 仿真荷包蛋（不規則波浪焦邊蛋白 + 晶亮飽滿半熟蛋黃）
 */
export function createDetailedFriedEgg() {
  const g = new THREE.Group();

  const shape = new THREE.Shape();
  const pts = 14;
  for (let i = 0; i <= pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    const r = 0.25 + Math.sin(a * 3) * 0.045 + Math.cos(a * 5) * 0.025;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r * 0.88;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const whiteGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.025,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.015,
    bevelSegments: 2
  });
  whiteGeo.rotateX(-Math.PI / 2);

  const white = new THREE.Mesh(
    whiteGeo,
    new THREE.MeshPhysicalMaterial({ color: 0xfffdf7, roughness: 0.22, clearcoat: 0.65 })
  );
  g.add(white);

  // 微微偏心的飽滿橘黃半熟蛋黃
  const yolk = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 18, 14),
    new THREE.MeshPhysicalMaterial({ color: 0xf97316, roughness: 0.08, clearcoat: 1.0 })
  );
  yolk.scale.set(1, 0.58, 1);
  yolk.position.set(0.03, 0.045, -0.02);
  g.add(yolk);

  return g;
}

/**
 * 8. 仿真立體綠花椰菜（花梗 + 多顆密集小花球）
 */
export function createDetailedBroccoli() {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.042, 0.12, 8),
    new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.6 })
  );
  stem.position.y = 0.06;
  g.add(stem);

  const budMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
  const offsets = [
    [0, 0.14, 0, 0.065],
    [0.055, 0.125, 0.02, 0.052],
    [-0.055, 0.125, -0.02, 0.052],
    [0.01, 0.125, 0.058, 0.05],
    [-0.01, 0.125, -0.058, 0.05]
  ];
  offsets.forEach(([x, y, z, r]) => {
    const bud = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), budMat);
    bud.position.set(x, y, z);
    g.add(bud);
  });
  return g;
}

/**
 * 9. 仿真章魚燒波浪美乃滋細線（真正 3D 擠壓曲線 TubeGeometry）
 */
/**
 * 9. 仿真波浪美乃滋擠醬曲線（平滑貼合丸子球頂弧面，無尖刺鋸齒）
 */
export function createZigzagMayoMesh(cx, cy, cz) {
  const pts = [];
  const steps = 28;
  const rSphere = 0.202;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const dx = (t - 0.5) * 0.25;
    const dz = Math.sin(t * Math.PI * 5.0) * 0.075 * Math.sin(t * Math.PI);
    const domeY = Math.sqrt(Math.max(0.001, rSphere * rSphere - dx * dx - dz * dz)) - 0.195;
    pts.push(new THREE.Vector3(cx + dx, cy + domeY, cz + dz));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const mesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 52, 0.013, 8, false),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.16, clearcoat: 0.85, emissive: 0xffffff, emissiveIntensity: 0.08 })
  );
  return mesh;
}

/**
 * 10. 仿真脆皮臭豆腐（四面高牆＋中央真正戳洞凹槽＋蒜泥醬汁＋碎蒜辣椒＋香菜點綴）
 */
export function createDetailedStinkyTofuPiece(tofuMat, sauceMat) {
  const g = new THREE.Group();

  // 底層實心豆腐座
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.36), tofuMat);
  bottom.position.y = 0.06;
  bottom.castShadow = true;
  g.add(bottom);

  // 上半部四邊酥脆外牆，中間留出真正戳破的凹洞！
  const wallT = 0.085;
  const wallH = 0.13;
  const wallY = 0.18;
  const walls = [
    [0.36, wallH, wallT, 0, wallY, 0.137],
    [0.36, wallH, wallT, 0, wallY, -0.137],
    [wallT, wallH, 0.19, 0.137, wallY, 0],
    [wallT, wallH, 0.19, -0.137, wallY, 0]
  ];
  walls.forEach(([w, h, d, x, y, z]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), tofuMat);
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m);
  });

  // 凹洞內的油亮蒜泥醬汁 + 白蒜末 + 紅辣椒末 + 翠綠香菜末
  const filling = new THREE.Group();
  const pool = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.18), sauceMat);
  pool.position.y = 0.175;
  filling.add(pool);

  const garlicMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.5 });
  const chiliMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
  const herbMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.5 });
  for (let i = 0; i < 6; i++) {
    const bit = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.018, 0.032),
      i < 2 ? garlicMat : i < 4 ? chiliMat : herbMat
    );
    bit.position.set((Math.random() - 0.5) * 0.12, 0.225, (Math.random() - 0.5) * 0.12);
    bit.rotation.y = Math.random() * 2;
    filling.add(bit);
  }
  filling.visible = false;
  g.add(filling);

  return { group: g, filling };
}

/**
 * 11. 仿真臺式酸甜泡菜山（多片摺皺高麗菜葉＋紅蘿蔔細絲）
 */
export function createDetailedKimchiMound() {
  const g = new THREE.Group();
  const leafMat = new THREE.MeshPhysicalMaterial({ color: 0xeafcd0, roughness: 0.28, clearcoat: 0.65, side: THREE.DoubleSide });
  const greenEdgeMat = new THREE.MeshPhysicalMaterial({ color: 0xbef264, roughness: 0.3, clearcoat: 0.6, side: THREE.DoubleSide });
  const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });

  for (let i = 0; i < 14; i++) {
    const leaf = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 0.15, 2, 2),
      i % 2 === 0 ? leafMat : greenEdgeMat
    );
    // 讓每片菜葉自然彎曲摺疊
    const pos = leaf.geometry.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      pos.setZ(v, (Math.random() - 0.5) * 0.055);
    }
    leaf.geometry.computeVertexNormals();
    leaf.position.set(
      (Math.random() - 0.5) * 0.28,
      0.04 + (i % 4) * 0.05,
      (Math.random() - 0.5) * 0.36
    );
    leaf.rotation.set(Math.random() * 1.4, Math.random() * 3, Math.random() * 1.4);
    g.add(leaf);
  }

  // 細長紅蘿蔔絲
  for (let i = 0; i < 8; i++) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.015, 0.018), carrotMat);
    strip.position.set((Math.random() - 0.5) * 0.24, 0.14 + Math.random() * 0.1, (Math.random() - 0.5) * 0.28);
    strip.rotation.set(Math.random() * 0.8, Math.random() * 3, Math.random() * 0.8);
    g.add(strip);
  }
  return g;
}

/**
 * 12. 仿真豪大香雞排（4 段漸變有機切塊，切開時側面露出雪白鮮嫩雞肉纖維！）
 */
export function createDetailedChickenPieces(crustMat) {
  const meatMat = new THREE.MeshStandardMaterial({ color: 0xfff5eb, roughness: 0.55 });
  // BoxGeometry 6 面材質順序：[+x, -x, +y, -y, +z, -z]
  // 左右切面使用鮮嫩白雞肉，其餘外層覆蓋金黃酥脆炸衣
  const specs = [
    { x: -0.36, w: 0.24, h: 0.17, d: 0.54, cutLeft: false, cutRight: true },
    { x: -0.11, w: 0.25, h: 0.19, d: 0.72, cutLeft: true, cutRight: true },
    { x: 0.15, w: 0.25, h: 0.18, d: 0.66, cutLeft: true, cutRight: true },
    { x: 0.38, w: 0.22, h: 0.15, d: 0.46, cutLeft: true, cutRight: false }
  ];

  return specs.map((sp) => {
    const mats = [
      sp.cutRight ? meatMat : crustMat,
      sp.cutLeft ? meatMat : crustMat,
      crustMat,
      crustMat,
      crustMat,
      crustMat
    ];
    const seg = new THREE.Mesh(new THREE.BoxGeometry(sp.w, sp.h, sp.d), mats);
    seg.position.set(sp.x, sp.h / 2, 0);
    seg.castShadow = true;
    return { mesh: seg, baseX: sp.x };
  });
}

/**
 * 13. 仿真古早味手工豆花（4 片不規則薄片平勺舀起質感）
 */
export function createDetailedTofuPuddingSlices() {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xfffdf5,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transmission: 0.12,
    thickness: 0.3
  });

  for (let i = 0; i < 5; i++) {
    const shape = new THREE.Shape();
    const rx = 0.34 - i * 0.025;
    const ry = 0.26 - i * 0.018;
    shape.absellipse(0, 0, rx, ry, 0, Math.PI * 2, false, 0);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 3
    });
    geo.rotateX(-Math.PI / 2);

    const slice = new THREE.Mesh(geo, mat);
    slice.position.set((i - 2) * 0.04, 0.01 + i * 0.038, (i % 2 === 0 ? 0.038 : -0.038));
    slice.rotation.y = i * 0.68;
    slice.rotation.z = (i - 2) * 0.055;
    g.add(slice);
  }
  return g;
}

/**
 * 14. 仿真古早味雞蛋糕（立體雞蛋輪廓 LatheGeometry + 酥脆烤邊裙邊 + 爆漿內餡微露）
 */
export function createDetailedEggCakePiece(cakeMat, crispEdgeMat) {
  const g = new THREE.Group();

  // 真實雞蛋輪廓（上略尖、下飽滿圓潤）
  const pts = [
    new THREE.Vector2(0.0, -0.14),
    new THREE.Vector2(0.11, -0.13),
    new THREE.Vector2(0.155, -0.05),
    new THREE.Vector2(0.145, 0.05),
    new THREE.Vector2(0.105, 0.13),
    new THREE.Vector2(0.04, 0.175),
    new THREE.Vector2(0.0, 0.185)
  ];
  const eggMesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), cakeMat);
  eggMesh.rotation.z = Math.PI / 2;
  eggMesh.scale.set(0.75, 1.0, 0.85);
  eggMesh.castShadow = true;
  g.add(eggMesh);

  // 周圍一圈焦香酥脆的薄脆裙邊（臺灣雞蛋糕最受歡迎的脆邊！）
  const flange = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.19, 0.018, 18),
    crispEdgeMat
  );
  flange.scale.set(1.15, 1, 0.82);
  flange.position.y = -0.01;
  g.add(flange);

  // 中央微露的爆漿內餡（卡士達／牽絲起司）
  const fillingMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.14, clearcoat: 0.9 });
  const fillingDot = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), fillingMat);
  fillingDot.scale.set(1.2, 0.45, 0.9);
  fillingDot.position.set(0, 0.105, 0);
  fillingDot.visible = false;
  g.add(fillingDot);

  return { group: g, fillingDot, fillingMat };
}

/** 程序化生成純粹毛茸茸棉花糖雲團貼圖（無硬邊、無氣球感） */
function createFluffyFiberTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');

  // 柔和蓬鬆的雲霧底（中心綿密、外圍自然羽化）
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 58);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.38, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.72, 'rgba(255, 255, 255, 0.22)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // 多層細碎柔和棉絮點與極細絨毛，營造真實棉花糖軟綿毛絨質感
  for (let i = 0; i < 65; i++) {
    const ang = Math.random() * Math.PI * 2;
    const dist = Math.random() * 44;
    const x = 64 + Math.cos(ang) * dist;
    const y = 64 + Math.sin(ang) * dist;
    const r = 4 + Math.random() * 10;
    const g2 = ctx.createRadialGradient(x, y, 0, x, y, r);
    g2.addColorStop(0, 'rgba(255, 255, 255, 0.36)');
    g2.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const fluffyFiberTex = createFluffyFiberTexture();

/**
 * 15. 純粹毛茸茸蓬鬆棉花糖雲朵（無氣球核心、無硬線條，純以 110 片分層柔焦絨毛雲片堆疊立體蓬鬆感）
 */
export function createDetailedCottonCandyCloud(cloudMat) {
  const g = new THREE.Group();

  // 內層濃密棉絮材質（帶體積厚實感）
  const innerFluffMat = new THREE.SpriteMaterial({
    map: fluffyFiberTex,
    color: cloudMat.color.clone(),
    transparent: true,
    opacity: 0.88,
    depthWrite: false
  });

  // 外層柔焦毛茸茸絨毛材質（帶輕盈蓬鬆透光邊緣）
  const outerFluffMat = new THREE.SpriteMaterial({
    map: fluffyFiberTex,
    color: cloudMat.color.clone().lerp(new THREE.Color(0xffffff), 0.22),
    transparent: true,
    opacity: 0.56,
    depthWrite: false
  });

  // 1. 內層 48 片濃密棉絮，堆出自然上圓下微收的棉花糖輪廓（完全沒有光滑球面！）
  for (let i = 0; i < 48; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const r = Math.pow(Math.random(), 0.65) * 0.24;
    const yNorm = Math.cos(phi);
    const taper = 1 + yNorm * 0.14; // 上半部略蓬鬆寬大
    const sx = Math.sin(phi) * Math.cos(theta) * r * taper;
    const sy = yNorm * r * 1.32 + 0.36;
    const sz = Math.sin(phi) * Math.sin(theta) * r * taper;

    const sp = new THREE.Sprite(innerFluffMat);
    sp.position.set(sx, sy, sz);
    const size = 0.28 + Math.random() * 0.2;
    sp.scale.set(size, size, 1);
    g.add(sp);
  }

  // 2. 外層 62 片蓬鬆毛茸茸絨毛雲片，呈現自然鬆軟毛邊
  for (let i = 0; i < 62; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const r = 0.18 + Math.random() * 0.18;
    const yNorm = Math.cos(phi);
    const taper = 1 + yNorm * 0.16;
    const sx = Math.sin(phi) * Math.cos(theta) * r * taper;
    const sy = yNorm * r * 1.32 + 0.36;
    const sz = Math.sin(phi) * Math.sin(theta) * r * taper;

    const sp = new THREE.Sprite(outerFluffMat);
    sp.position.set(sx, sy, sz);
    const size = 0.24 + Math.random() * 0.24;
    sp.scale.set(size, size, 1);
    g.add(sp);
  }

  g.userData.innerFluffMat = innerFluffMat;
  g.userData.outerFluffMat = outerFluffMat;
  return g;
}

/**
 * 16. 仿真有機不規則厚切香雞排（ExtrudeGeometry 波浪輪廓 + 切開時露雪白雞肉切面）
 */
export function createOrganicChickenPieces(crustMat) {
  const meatMat = new THREE.MeshStandardMaterial({ color: 0xfff5eb, roughness: 0.5 });

  // 建立四片前後相連、外緣波浪起伏的大雞排切段
  const specs = [
    { x: -0.35, w: 0.23, dTop: 0.24, dBot: 0.28, h: 0.16, cutL: false, cutR: true },
    { x: -0.11, w: 0.24, dTop: 0.34, dBot: 0.36, h: 0.19, cutL: true, cutR: true },
    { x: 0.14, w: 0.24, dTop: 0.32, dBot: 0.34, h: 0.18, cutL: true, cutR: true },
    { x: 0.37, w: 0.21, dTop: 0.20, dBot: 0.24, h: 0.14, cutL: true, cutR: false }
  ];

  return specs.map((sp) => {
    const group = new THREE.Group();
    const shape = new THREE.Shape();
    const hw = sp.w / 2;
    shape.moveTo(-hw, -sp.dBot);
    shape.quadraticCurveTo(0, -sp.dBot - 0.06, hw, -sp.dBot * 0.92);
    shape.lineTo(hw, sp.dTop * 0.92);
    shape.quadraticCurveTo(0, sp.dTop + 0.06, -hw, sp.dTop);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: sp.h,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 3
    });
    geo.rotateX(-Math.PI / 2);
    const body = new THREE.Mesh(geo, crustMat);
    body.castShadow = true;
    group.add(body);

    // 切面貼上鮮嫩雪白雞肉薄片，分開切塊時清楚可見
    if (sp.cutR) {
      const sliceR = new THREE.Mesh(new THREE.PlaneGeometry(sp.dTop + sp.dBot - 0.06, sp.h * 0.85), meatMat);
      sliceR.rotation.y = Math.PI / 2;
      sliceR.position.set(hw + 0.027, sp.h * 0.5, 0);
      group.add(sliceR);
    }
    if (sp.cutL) {
      const sliceL = new THREE.Mesh(new THREE.PlaneGeometry(sp.dTop + sp.dBot - 0.06, sp.h * 0.85), meatMat);
      sliceL.rotation.y = -Math.PI / 2;
      sliceL.position.set(-hw - 0.027, sp.h * 0.5, 0);
      group.add(sliceL);
    }

    group.position.set(sp.x, 0.03, 0);
    return { mesh: group, baseX: sp.x };
  });
}

/**
 * 17. 立體中空開口牛皮防油紙袋（香雞排／雞蛋糕共用）
 */
export function createOpenPaperBag({ width = 0.66, height = 0.54, depth = 0.28, accentHex = '#dc2626' } = {}) {
  const g = new THREE.Group();
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xe6cba0, roughness: 0.92, side: THREE.DoubleSide });
  const t = 0.016;

  // 四面紙壁 + 底部，頂部中空開口！
  const front = new THREE.Mesh(new THREE.BoxGeometry(width, height, t), paperMat);
  front.position.set(0, height / 2, depth / 2);
  const back = new THREE.Mesh(new THREE.BoxGeometry(width, height, t), paperMat);
  back.position.set(0, height / 2, -depth / 2);
  const left = new THREE.Mesh(new THREE.BoxGeometry(t, height, depth), paperMat);
  left.position.set(-width / 2, height / 2, 0);
  const right = new THREE.Mesh(new THREE.BoxGeometry(t, height, depth), paperMat);
  right.position.set(width / 2, height / 2, 0);
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(width, t, depth), paperMat);
  bottom.position.set(0, t / 2, 0);

  // 袋身復古紅色裝飾條紋
  const stripe = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 0.78, height * 0.18),
    new THREE.MeshBasicMaterial({ color: accentHex })
  );
  stripe.position.set(0, height * 0.52, depth / 2 + 0.012);

  g.add(front, back, left, right, bottom, stripe);
  return g;
}

/**
 * 18. 仿真不規則流動牛排醬汁 + 煎蘑菇片 + 黑胡椒粒
 */
export function createOrganicSteakSauce(sauceMat) {
  const g = new THREE.Group();

  const shape = new THREE.Shape();
  const pts = 12;
  for (let i = 0; i <= pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    const r = 0.34 + Math.sin(a * 3) * 0.07 + Math.cos(a * 5) * 0.04;
    const x = Math.cos(a) * r * 1.18;
    const y = Math.sin(a) * r * 0.78;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.015, bevelSegments: 2 });
  geo.rotateX(-Math.PI / 2);
  const pool = new THREE.Mesh(geo, sauceMat);
  g.add(pool);

  // 奶油煎蘑菇切片 & 黑胡椒碎粒
  const mushMat = new THREE.MeshStandardMaterial({ color: 0xd6bfa3, roughness: 0.45 });
  const pepperMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.8 });
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.018, 10), mushMat);
    m.position.set((i - 1.5) * 0.14, 0.036, (i % 2 === 0 ? 0.08 : -0.07));
    m.rotation.z = (i - 1.5) * 0.12;
    g.add(m);
  }
  for (let i = 0; i < 12; i++) {
    const dot = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.014, 0.018), pepperMat);
    dot.position.set((Math.random() - 0.5) * 0.58, 0.035, (Math.random() - 0.5) * 0.36);
    g.add(dot);
  }
  return g;
}

/**
 * 19. 黑糖掛壁虎紋透明貼圖（手搖珍珠奶茶杯壁專用）
 */
export function createTigerStripeTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(92, 38, 14, 0.78)';
  for (let i = 0; i < 9; i++) {
    const sx = i * 30 + 10;
    ctx.lineWidth = 6 + (i % 3) * 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, 70 + (i % 3) * 28);
    ctx.bezierCurveTo(sx - 12, 135, sx + 14, 185, sx - 4, 246);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 20. 古早味豆花不鏽鋼平勺（斜插在傳統大木桶邊）
 */
export function createTofuPuddingScoop(steelTex) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: steelTex, metalness: 0.85, roughness: 0.2 });
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.48, 0.015), mat);
  handle.position.y = 0.24;
  const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.012, 18, 1, false, 0, Math.PI * 1.6), mat);
  blade.rotation.x = Math.PI / 2;
  blade.position.y = -0.02;
  g.add(handle, blade);
  return g;
}

/**
 * 21. 真正中空有厚度的臺灣古早味陶瓷大碗公（LatheGeometry，絕非封頂實心圓柱！）
 * 碗底約在 y = -0.21，內底在 y = -0.14，碗口在 y = +0.22
 */
export function createHollowCeramicBowl(rimColorHex = 0xdc2626) {
  const g = new THREE.Group();

  // 從碗底中心 -> 碗腳圈 -> 外弧壁 -> 圓潤碗緣 -> 內弧壁 -> 內碗底中心
  const pts = [
    new THREE.Vector2(0.0, -0.21),
    new THREE.Vector2(0.24, -0.21),
    new THREE.Vector2(0.26, -0.24),
    new THREE.Vector2(0.30, -0.24),
    new THREE.Vector2(0.31, -0.18),
    new THREE.Vector2(0.45, -0.04),
    new THREE.Vector2(0.56, 0.14),
    new THREE.Vector2(0.59, 0.22),
    new THREE.Vector2(0.55, 0.225),
    new THREE.Vector2(0.51, 0.13),
    new THREE.Vector2(0.39, -0.04),
    new THREE.Vector2(0.24, -0.14),
    new THREE.Vector2(0.0, -0.15)
  ];
  const bowlGeo = new THREE.LatheGeometry(pts, 32);
  const bowlMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.14,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08
  });
  const bowlMesh = new THREE.Mesh(bowlGeo, bowlMat);
  bowlMesh.castShadow = true;
  bowlMesh.receiveShadow = true;
  g.add(bowlMesh);

  // 經典紅邊／藍邊碗口裝飾線
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.57, 0.022, 10, 32),
    new THREE.MeshStandardMaterial({ color: rimColorHex, roughness: 0.28 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.218;
  g.add(rim);

  // 碗內壁一圈細緻傳統紅線
  const innerLine = new THREE.Mesh(
    new THREE.TorusGeometry(0.525, 0.008, 8, 32),
    new THREE.MeshStandardMaterial({ color: rimColorHex, roughness: 0.3 })
  );
  innerLine.rotation.x = Math.PI / 2;
  innerLine.position.y = 0.165;
  g.add(innerLine);

  return g;
}

/**
 * 22. 真正中空開口不鏽鋼煮麵大鍋 + 翻滾熱水 + 專業切仔麵長柄撈麵網勺
 */
export function createHollowNoodlePotAndScoop(steelTex, woodTex) {
  const potGroup = new THREE.Group();

  // 中空不鏽鋼大鍋輪廓（外底 -> 外壁 -> 捲邊鍋口 -> 內壁 -> 內底）
  const potPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.60, 0.0),
    new THREE.Vector2(0.66, 0.56),
    new THREE.Vector2(0.71, 0.58),
    new THREE.Vector2(0.70, 0.61),
    new THREE.Vector2(0.62, 0.59),
    new THREE.Vector2(0.57, 0.05),
    new THREE.Vector2(0.0, 0.05)
  ];
  const steelMat = new THREE.MeshStandardMaterial({
    map: steelTex,
    color: 0xe2e8f0,
    metalness: 0.82,
    roughness: 0.22
  });
  const potMesh = new THREE.Mesh(new THREE.LatheGeometry(potPts, 32), steelMat);
  potMesh.castShadow = true;
  potMesh.receiveShadow = true;
  potGroup.add(potMesh);

  // 鍋身兩側金屬提耳把手
  [-0.67, 0.67].forEach((hx) => {
    const ear = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 16, Math.PI), steelMat);
    ear.position.set(hx, 0.44, 0);
    ear.rotation.z = hx > 0 ? -Math.PI / 2 : Math.PI / 2;
    potGroup.add(ear);
  });

  // 鍋內清澈翻滾熱水面 + 白色滾水氣泡圈
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(0.605, 28),
    new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.78,
      roughness: 0.06,
      clearcoat: 1.0
    })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.46;
  potGroup.add(water);

  const bubbleMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 });
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const rad = 0.14 + (i % 3) * 0.15;
    const b = new THREE.Mesh(new THREE.RingGeometry(0.018, 0.032, 10), bubbleMat);
    b.rotation.x = -Math.PI / 2;
    b.position.set(Math.cos(ang) * rad, 0.468, Math.sin(ang) * rad);
    potGroup.add(b);
  }

  // 專業臺灣切仔麵長柄撈麵竹編／不鏽鋼網勺（取代原本的橘色實心杯！）
  const scoopGroup = new THREE.Group();
  const meshCageMat = new THREE.MeshStandardMaterial({
    color: 0xd4a373,
    roughness: 0.6,
    wireframe: true
  });
  const rimMat = new THREE.MeshStandardMaterial({ map: steelTex, metalness: 0.85, roughness: 0.2 });

  // 網勺外圈鋼框 + 圓錐編織網籃
  const scoopRim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.016, 8, 22), rimMat);
  scoopRim.rotation.x = Math.PI / 2;
  scoopRim.position.y = 0.15;
  const scoopBasket = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.14, 0.3, 14, 4, true), meshCageMat);
  const scoopBottom = new THREE.Mesh(new THREE.CircleGeometry(0.14, 14), meshCageMat);
  scoopBottom.rotation.x = Math.PI / 2;
  scoopBottom.position.y = -0.15;

  // 斜向長柄與木頭防燙握把
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.56, 8), rimMat);
  rod.position.set(0, 0.36, -0.26);
  rod.rotation.x = -0.58;

  const woodGrip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.028, 0.28, 10),
    new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72 })
  );
  woodGrip.position.set(0, 0.52, -0.44);
  woodGrip.rotation.x = -0.58;

  // 網勺內川燙中的麵條團（下鍋時清楚可見）
  const boilingNoodles = createNoodleStrandsGroup({
    count: 14,
    radius: 0.015,
    spread: 0.14,
    height: 0.11,
    color: 0xfef3c7,
    flatWide: false
  });
  boilingNoodles.position.y = -0.05;
  boilingNoodles.visible = false;

  scoopGroup.add(scoopRim, scoopBasket, scoopBottom, rod, woodGrip, boilingNoodles);
  return { potGroup, scoopGroup, boilingNoodles };
}

/**
 * 23. 程序化繪製仿真「新臺幣紙鈔」貼圖（壹佰圓紅鈔 / 伍佰圓棕鈔 / 壹仟圓藍鈔）
 */
export function createNTDNoteTexture(denomination = 100) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 120;
  const ctx = c.getContext('2d');

  const palettes = {
    100: { bg1: '#f87171', bg2: '#dc2626', border: '#991b1b', text: '#7f1d1d', cn: '壹佰圓' },
    500: { bg1: '#d6a676', bg2: '#a16207', border: '#713f12', text: '#451a03', cn: '伍佰圓' },
    1000: { bg1: '#60a5fa', bg2: '#2563eb', border: '#1e3a8a', text: '#172554', cn: '壹仟圓' }
  };
  const pal = palettes[denomination] || palettes[100];

  // 紙鈔漸層底色
  const grad = ctx.createLinearGradient(0, 0, 256, 120);
  grad.addColorStop(0, '#fff7ed');
  grad.addColorStop(0.25, pal.bg1);
  grad.addColorStop(0.85, pal.bg2);
  grad.addColorStop(1, '#fff7ed');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 120);

  // 經典鈔票花邊雙框
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, 244, 108);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(12, 12, 232, 96);

  // 右側防偽光影圓紋
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.beginPath();
  ctx.arc(195, 62, 32, 0, Math.PI * 2);
  ctx.fill();

  // 中央防偽安全線
  ctx.fillStyle = 'rgba(253, 224, 71, 0.55)';
  ctx.fillRect(148, 8, 5, 104);

  // 中央銀行字樣與面額大數字
  ctx.fillStyle = '#fffbeb';
  ctx.font = 'bold 16px "Noto Serif TC", serif';
  ctx.textAlign = 'center';
  ctx.fillText('中 華 民 國・中 央 銀 行', 128, 28);

  ctx.fillStyle = pal.text;
  ctx.font = '900 40px "Outfit", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(String(denomination), 20, 76);

  ctx.fillStyle = '#fffbeb';
  ctx.font = 'bold 26px "Noto Serif TC", serif';
  ctx.textAlign = 'right';
  ctx.fillText(pal.cn, 234, 96);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 24. 程序化繪製仿真「新臺幣 50 元金色硬幣」貼圖
 */
export function createNTDCoinTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');

  const grad = ctx.createRadialGradient(54, 48, 8, 64, 64, 62);
  grad.addColorStop(0, '#fef08a');
  grad.addColorStop(0.65, '#eab308');
  grad.addColorStop(1, '#a16207');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(64, 64, 62, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#713f12';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#713f12';
  ctx.font = '900 50px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('50', 64, 62);

  ctx.font = 'bold 16px "Noto Serif TC", serif';
  ctx.fillText('伍拾圓', 64, 98);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 25. 真正中空斜邊展開的經典章魚燒木船盒（舟皿）＋兩根交錯竹籤
 */
export function createHollowTakoyakiBoat(woodTex) {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    color: 0xf3d5a5,
    roughness: 0.78,
    side: THREE.DoubleSide
  });

  // 船底板
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.02, 0.42), woodMat);
  bottom.position.y = 0.01;
  g.add(bottom);

  // 前後斜張船壁
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.16, 0.02), woodMat);
  frontWall.position.set(0, 0.08, 0.24);
  frontWall.rotation.x = 0.32;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.16, 0.02), woodMat);
  backWall.position.set(0, 0.08, -0.24);
  backWall.rotation.x = -0.32;

  // 左右微翹船頭船尾
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.18, 0.48), woodMat);
  leftWall.position.set(-0.42, 0.09, 0);
  leftWall.rotation.z = 0.38;
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.18, 0.48), woodMat);
  rightWall.position.set(0.42, 0.09, 0);
  rightWall.rotation.z = -0.38;

  g.add(frontWall, backWall, leftWall, rightWall);

  // 兩根交錯竹籤斜靠在船盒內緣（不垂直穿出盒外）
  const pickMat = new THREE.MeshStandardMaterial({ color: 0xe6c28b, roughness: 0.65 });
  [-0.04, 0.04].forEach((px, idx) => {
    const pick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.48, 6), pickMat);
    pick.position.set(0.05 + px, 0.075, 0.02 + idx * 0.03);
    pick.rotation.z = Math.PI * 0.46 + (idx === 0 ? 0.06 : -0.06);
    pick.rotation.y = idx === 0 ? 0.14 : -0.14;
    g.add(pick);
  });

  return g;
}

/**
 * 26. 章魚燒專用彎曲薄脆舞動柴魚片群（3 片自然捲曲薄片）+ 翠綠海苔粉點
 */
export function createCurledBonitoAndSeaweed() {
  const g = new THREE.Group();
  const bonitoMat = new THREE.MeshStandardMaterial({
    color: 0xd9a066,
    roughness: 0.72,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide
  });
  const seaweedMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });

  const flakes = [];
  for (let i = 0; i < 3; i++) {
    const geo = new THREE.PlaneGeometry(0.13, 0.085, 3, 2);
    const pos = geo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const px = pos.getX(v);
      pos.setZ(v, Math.sin(px * 22) * 0.022 + (i - 1) * 0.005);
    }
    geo.computeVertexNormals();
    const flake = new THREE.Mesh(geo, bonitoMat);
    const ang = (i / 3) * Math.PI * 2;
    flake.position.set(Math.cos(ang) * 0.055, 0.03 + i * 0.014, Math.sin(ang) * 0.055);
    flake.rotation.set(-0.75, ang, (i - 1) * 0.35);
    g.add(flake);
    flakes.push(flake);
  }

  // 細膩粉狀「青海苔粉」（48 顆極細深綠／墨綠粉粒貼合丸子頂部弧面）
  const seaweedMat1 = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.9 });
  const seaweedMat2 = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.9 });
  for (let i = 0; i < 48; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * 0.145;
    const curveY = -0.012 - (r * r) * 1.4;
    const sz = 0.005 + Math.random() * 0.006;
    const dot = new THREE.Mesh(
      new THREE.PlaneGeometry(sz, sz * 1.3),
      i % 2 === 0 ? seaweedMat1 : seaweedMat2
    );
    dot.rotation.x = -Math.PI / 2;
    dot.rotation.z = Math.random() * Math.PI;
    dot.position.set(Math.cos(a) * r, curveY, Math.sin(a) * r);
    g.add(dot);
  }

  return { group: g, flakes };
}

/**
 * 27. 章魚燒職人器具：不鏽鋼長嘴麵糊壺（單一可點擊翻面鐵針另設於 scene3d 檯面前緣空位，避免重複與穿模）
 */
export function createTakoyakiTools(woodTex, steelTex) {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ map: steelTex, metalness: 0.85, roughness: 0.2 });

  // 經典不鏽鋼長嘴麵糊壺（縮小比例＋敞口可見乳白麵糊，不再像大水壺）
  const pitcher = new THREE.Group();
  pitcher.name = 'takoyakiPitcher';
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.36, 18, 1, true), steelMat);
  body.position.y = 0.18;
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.17, 18), steelMat);
  bottom.rotation.x = Math.PI / 2;
  const batterSurface = new THREE.Mesh(
    new THREE.CylinderGeometry(0.142, 0.142, 0.02, 18),
    new THREE.MeshPhysicalMaterial({ color: 0xfef3c7, roughness: 0.18, clearcoat: 0.65 })
  );
  batterSurface.position.y = 0.29;
  const spout = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.13, 10), steelMat);
  spout.rotation.z = -Math.PI * 0.42;
  spout.position.set(0.17, 0.28, 0);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.014, 8, 16, Math.PI), steelMat);
  loop.rotation.z = Math.PI / 2;
  loop.position.set(-0.16, 0.2, 0);
  pitcher.add(body, bottom, batterSurface, spout, loop);
  pitcher.scale.setScalar(0.72);
  pitcher.position.set(-1.42, 0, -0.45);
  g.add(pitcher);

  return g;
}
