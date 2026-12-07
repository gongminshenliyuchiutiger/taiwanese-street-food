/**
 * 臺灣街頭小吃 3D 遊戲系統 - 擬真 Three.js 臺灣夜市與九大互動攤位場景引擎
 * 內建程序化 PBR 紋理（柏油地、木紋、拉絲不鏽鋼、酥脆炸衣凹凸、烤牛排焦痕、條紋遮雨棚）
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { STALLS } from './stallsData.js';
import {
  createDetailedFruitMesh,
  createNoodleStrandsGroup,
  createHalvedBraisedEgg,
  createBlanchedVeggies,
  createMeatballWithCrossCut,
  createDetailedSteakMesh,
  createDetailedFriedEgg,
  createDetailedBroccoli,
  createZigzagMayoMesh,
  createDetailedStinkyTofuPiece,
  createDetailedKimchiMound,
  createDetailedChickenPieces,
  createDetailedTofuPuddingSlices,
  createDetailedEggCakePiece,
  createDetailedCottonCandyCloud,
  createOrganicChickenPieces,
  createOpenPaperBag,
  createOrganicSteakSauce,
  createTigerStripeTexture,
  createTofuPuddingScoop,
  createHollowCeramicBowl,
  createHollowNoodlePotAndScoop,
  createNTDNoteTexture,
  createNTDCoinTexture,
  createHollowTakoyakiBoat,
  createCurledBonitoAndSeaweed,
  createTakoyakiTools,
  fluffyFiberTex
} from './foodModels.js';

/** 程序化生成擬真夜市柏油路面貼圖 */
function createAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1b1e29';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 22 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 8})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 程序化生成擬真原木紋貼圖（用於攤車與豆花大木桶） */
function createWoodTexture(baseHex = '#6b4226', grainHex = '#4a2b16') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = grainHex;
  for (let i = 0; i < 60; i++) {
    ctx.lineWidth = 1 + Math.random() * 2.5;
    ctx.globalAlpha = 0.25 + Math.random() * 0.35;
    const y = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + (Math.random() - 0.5) * 14, 170, y + (Math.random() - 0.5) * 14, 256, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 程序化生成拉絲不鏽鋼貼圖 */
function createBrushedSteelTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const shade = 185 + Math.floor(Math.random() * 35);
    ctx.fillStyle = `rgb(${shade},${shade + 4},${shade + 10})`;
    ctx.fillRect(0, y, 256, 1.5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 程序化生成酥脆炸物凹凸貼圖（臭豆腐、香雞排、章魚燒表皮顆粒） */
function createCrispyBumpTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 1 + Math.random() * 3.2;
    const g = 70 + Math.floor(Math.random() * 170);
    ctx.fillStyle = `rgb(${g},${g},${g})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** 程序化生成炭烤牛排菱格焦痕貼圖 */
function createSteakGrillTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c85a32';
  ctx.fillRect(0, 0, 256, 256);
  // 細微肉紋
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,220,200,0.14)' : 'rgba(60,20,10,0.18)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 6, 2);
  }
  // 菱格鐵板焦烤紋
  ctx.strokeStyle = 'rgba(42, 16, 6, 0.72)';
  ctx.lineWidth = 10;
  for (let i = -256; i < 512; i += 44) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i + 256, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 程序化生成臺灣夜市經典紅白/彩色條紋遮雨棚貼圖 */
function createCanopyTexture(primaryHex) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  const stripeW = 32;
  for (let x = 0; x < 256; x += stripeW) {
    ctx.fillStyle = (x / stripeW) % 2 === 0 ? primaryHex : '#f8fafc';
    ctx.fillRect(x, 0, stripeW, 128);
  }
  // 細微布料陰影
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(0,0,0,0.18)');
  grad.addColorStop(1, 'rgba(0,0,0,0.32)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class NightMarket3DScene {
  constructor(container, onStallClicked) {
    this.container = container;
    this.onStallClicked = onStallClicked;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090c18);
    this.scene.fog = new THREE.FogExp2(0x090c18, 0.017);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 180);
    this.camera.position.set(0, 9.2, 22);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    container.appendChild(this.renderer.domElement);

    // 共用擬真材質紋理
    this.texAsphalt = createAsphaltTexture();
    this.texWood = createWoodTexture('#7c4a26', '#4a2912');
    this.texBarrelWood = createWoodTexture('#9a6234', '#5c3618');
    this.texSteel = createBrushedSteelTexture();
    this.texCrispyBump = createCrispyBumpTexture();
    this.texSteakGrill = createSteakGrillTexture();
    this.texNTD100 = createNTDNoteTexture(100);
    this.texNTD500 = createNTDNoteTexture(500);
    this.texNTD1000 = createNTDNoteTexture(1000);
    this.texNTDCoin50 = createNTDCoinTexture();

    // 相機平滑過渡目標與 OrbitControls 自由東看西看環視控制器
    this.camTargetPos = new THREE.Vector3(0, 9.5, 22.5);
    this.camLookAt = new THREE.Vector3(0, 2.2, -4);
    this.isCameraTransitioning = true;
    this.heroShotTimer = 0;
    this.heroBasePos = new THREE.Vector3();
    this.heroZoomPos = new THREE.Vector3();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = true;
    this.controls.enableZoom = true;
    this.controls.minDistance = 1.6;
    this.controls.maxDistance = 42;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.target.copy(this.camLookAt);
    this.controls.addEventListener('start', () => {
      // 玩家開始拖曳/縮放時立即交出相機控制權，自由東看看西看看
      this.isCameraTransitioning = false;
      this.heroShotTimer = 0;
    });

    // 場景物件管理
    this.stallGroups = new Map();
    this.stallCameraGoals = new Map();
    this.stallWorldAnchors = new Map();
    this.stallProps = new Map();
    this.customers = new Map();
    this.lanterns = [];
    this.particles = [];
    this.clickableMeshes = [];
    this.signRecords = [];

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.clock = new THREE.Clock();

    this.setupLights();
    this.buildEnvironment();
    this.buildAllStalls();
    this.bindEvents();
    this.refreshSignsWhenFontsReady();
    this.animate();
  }

  /** 等繁體中文夜市書法字體載入完成後，自動重繪所有 3D 招牌貼圖 */
  refreshSignsWhenFontsReady() {
    if (!document.fonts?.ready) return;
    document.fonts.ready.then(() => {
      this.signRecords.forEach((rec) => {
        const nextTex = this.createSignTexture(rec.title, rec.accentHex, rec.styleType, rec.stampText);
        rec.material.map = nextTex;
        rec.material.emissiveMap = nextTex;
        rec.material.needsUpdate = true;
      });
    });
  }

  /** 設定擬真夜市多層次燈光 */
  setupLights() {
    const ambient = new THREE.AmbientLight(0x8fa3d4, 0.72);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0xffdfb8, 0x1b1d38, 0.75);
    this.scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xfff0d4, 1.25);
    dirLight.position.set(14, 26, 20);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 85;
    dirLight.shadow.camera.left = -30;
    dirLight.shadow.camera.right = 30;
    dirLight.shadow.camera.top = 28;
    dirLight.shadow.camera.bottom = -28;
    dirLight.shadow.bias = -0.0005;
    this.scene.add(dirLight);

    // 夜市街道兩端霓虹補光
    const warmStreet1 = new THREE.PointLight(0xff9f43, 2.6, 36);
    warmStreet1.position.set(0, 7.5, 8);
    this.scene.add(warmStreet1);

    const warmStreet2 = new THREE.PointLight(0xff4757, 2.2, 36);
    warmStreet2.position.set(0, 7.5, -10);
    this.scene.add(warmStreet2);

    const cyanAccent = new THREE.PointLight(0x00d2d3, 1.8, 30);
    cyanAccent.position.set(-10, 6, -2);
    this.scene.add(cyanAccent);
  }

  /** 建立擬真臺灣夜市美食大道（雙側騎樓、柏油道路、紅燈籠牌樓） */
  buildEnvironment() {
    // 擬真夜市柏油街道
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 95),
      new THREE.MeshStandardMaterial({
        map: this.texAsphalt,
        roughness: 0.68,
        metalness: 0.12
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // 街道中央雙黃線與兩側微反光水溝蓋
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.4 });
    [-0.18, 0.18].forEach((lx) => {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 50), lineMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(lx, 0.015, -2);
      this.scene.add(line);
    });

    // 兩側夜市背景騎樓建築輪廓
    const bldgMat = new THREE.MeshStandardMaterial({ color: 0x111526, roughness: 0.88 });
    for (let z = -22; z <= 14; z += 7.5) {
      [-13.5, 13.5].forEach((bx, side) => {
        const h = 9 + (Math.abs(z * 3 + side * 5) % 7);
        const b = new THREE.Mesh(new THREE.BoxGeometry(5.5, h, 6.8), bldgMat);
        b.position.set(bx, h / 2, z);
        this.scene.add(b);

        // 騎樓霓虹直招
        const neonColor = (z + side) % 2 === 0 ? 0xff3b5c : 0x00f0ff;
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(0.25, 2.8, 0.9),
          new THREE.MeshBasicMaterial({ color: neonColor })
        );
        sign.position.set(bx > 0 ? bx - 3.0 : bx + 3.0, h * 0.62, z);
        this.scene.add(sign);
      });
    }

    // 夜市入口迎賓大牌樓招牌（正紅金字書法大匾額）
    const archTex = this.createSignTexture('臺灣觀光夜市美食街', '#ffb830', 'arch', '夜市');
    const archMat = new THREE.MeshStandardMaterial({
      map: archTex,
      emissiveMap: archTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.78
    });
    this.signRecords.push({ material: archMat, title: '臺灣觀光夜市美食街', accentHex: '#ffb830', styleType: 'arch', stampText: '夜市' });
    const archBoard = new THREE.Mesh(new THREE.BoxGeometry(11.8, 1.95, 0.36), archMat);
    archBoard.position.set(0, 7.6, 13.5);
    this.scene.add(archBoard);

    const archPillarMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45, metalness: 0.2 });
    [-5.8, 5.8].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 8.2, 12), archPillarMat);
      p.position.set(px, 4.1, 13.5);
      this.scene.add(p);
    });

    // 街道上方交錯懸掛的成排臺灣紅燈籠串
    const ropeMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
    for (let z = -18; z <= 10; z += 5.5) {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 14.5, 6), ropeMat);
      rope.rotation.z = Math.PI / 2;
      rope.position.set(0, 6.2, z);
      this.scene.add(rope);

      for (let x = -5.2; x <= 5.2; x += 2.6) {
        const lantern = this.createLantern((Math.abs(x + z) % 2 < 1) ? 0xff2e4c : 0xff9f1c);
        lantern.position.set(x, 5.72, z);
        this.scene.add(lantern);
        this.lanterns.push({ mesh: lantern, phase: x * 0.5 + z * 0.3 });
      }
    }

    // 臺灣夜市靈魂場景道具：街道中央折疊圓桌與紅色塑膠凳
    const stoolMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42 });
    const tableTopMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 });
    [-2.5, -11.5].forEach((tz) => {
      const tableGroup = new THREE.Group();
      tableGroup.position.set(0, 0, tz);

      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.06, 20), tableTopMat);
      top.position.y = 0.78;
      top.castShadow = true;
      top.receiveShadow = true;
      tableGroup.add(top);

      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.76, 8), legMat);
      stand.position.y = 0.38;
      tableGroup.add(stand);

      // 四張臺灣經典紅色塑膠凳
      [
        [1.15, 0],
        [-1.15, 0],
        [0, 1.15],
        [0, -1.15]
      ].forEach(([sx, sz]) => {
        const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.44, 10), stoolMat);
        stool.position.set(sx, 0.22, sz);
        stool.castShadow = true;
        tableGroup.add(stool);
      });

      this.scene.add(tableGroup);
    });
  }

  /** 建立單顆 3D 傳統夜市紅燈籠 */
  createLantern(colorHex = 0xff2e4c) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 16, 14),
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.85,
        roughness: 0.35
      })
    );
    body.scale.set(1, 1.28, 1);
    group.add(body);

    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.25 });
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.08, 10), goldMat);
    topCap.position.y = 0.39;
    const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.08, 10), goldMat);
    botCap.position.y = -0.39;
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.06, 0.28, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    tassel.position.y = -0.56;
    group.add(topCap, botCap, tassel);

    return group;
  }

  /**
   * 繪製超有臺灣夜市味的發光燈箱招牌貼圖
   * 採用書法楷體＋特粗明體立體雙重勾邊、傳統紅黃燈箱漸層、圍邊小燈泡與朱紅古早味印章
   */
  createSignTexture(title, accentHex, styleType = 'red', stampText = '現做') {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 176;
    const ctx = canvas.getContext('2d');

    const isYellowBox = styleType === 'yellow';
    const isArch = styleType === 'arch';

    // 1. 經典臺灣夜市發光壓克力燈箱底色
    const grad = ctx.createLinearGradient(0, 0, 0, 176);
    if (isArch) {
      grad.addColorStop(0, '#991b1b');
      grad.addColorStop(0.5, '#dc2626');
      grad.addColorStop(1, '#7f1d1d');
    } else if (isYellowBox) {
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.5, '#facc15');
      grad.addColorStop(1, '#eab308');
    } else {
      grad.addColorStop(0, '#b91c1c');
      grad.addColorStop(0.5, '#dc2626');
      grad.addColorStop(1, '#7f1d1d');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 640, 176);

    // 2. 傳統中式雙線金框／紅框
    ctx.strokeStyle = isYellowBox ? '#b91c1c' : '#fde047';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 620, 156);
    ctx.lineWidth = 2.5;
    ctx.strokeRect(20, 20, 600, 136);

    // 3. 夜市招牌經典圍邊小暖燈泡
    for (let x = 28; x <= 612; x += 36) {
      [14, 162].forEach((y) => {
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.arc(x, y, 4.2, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 4. 古早味夜市毛筆書法／特粗明體大字（帶厚重黑影＋白/金立體外框）
    const fontSize = title.length >= 8 ? 58 : title.length >= 6 ? 68 : 76;
    ctx.font = `900 ${fontSize}px "LXGW WenKai TC", "DFKai-SB", "BiauKai", "Noto Serif TC", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textX = isArch ? 320 : 292;
    const textY = 92;

    // 黑色立體厚投影
    ctx.save();
    ctx.fillStyle = 'rgba(20, 5, 5, 0.85)';
    ctx.fillText(title, textX + 5, textY + 6);
    ctx.restore();

    // 粗外框勾邊（經典臺灣招牌立體字）
    ctx.lineJoin = 'round';
    ctx.lineWidth = 11;
    ctx.strokeStyle = isYellowBox ? '#ffffff' : '#450a0a';
    ctx.strokeText(title, textX, textY);

    ctx.lineWidth = 5;
    ctx.strokeStyle = isYellowBox ? '#7f1d1d' : '#fef08a';
    ctx.strokeText(title, textX, textY);

    // 主字體漸層填色
    const textGrad = ctx.createLinearGradient(0, 40, 0, 140);
    if (isYellowBox) {
      textGrad.addColorStop(0, '#dc2626');
      textGrad.addColorStop(1, '#991b1b');
    } else {
      textGrad.addColorStop(0, '#fffbeb');
      textGrad.addColorStop(0.55, '#fde047');
      textGrad.addColorStop(1, '#f59e0b');
    }
    ctx.fillStyle = textGrad;
    ctx.fillText(title, textX, textY);

    // 5. 右側傳統朱紅／金框「老店印章」（例：現做／必吃／招牌）
    if (!isArch) {
      ctx.save();
      ctx.translate(566, 88);
      ctx.rotate(-0.08);
      ctx.fillStyle = isYellowBox ? '#b91c1c' : '#fef08a';
      ctx.strokeStyle = isYellowBox ? '#fef08a' : '#7f1d1d';
      ctx.lineWidth = 3;
      ctx.fillRect(-30, -40, 60, 80);
      ctx.strokeRect(-30, -40, 60, 80);

      ctx.fillStyle = isYellowBox ? '#fffbeb' : '#991b1b';
      ctx.font = '900 28px "LXGW WenKai TC", "DFKai-SB", "Noto Serif TC", serif';
      ctx.fillText(stampText[0] || '招', 0, -16);
      ctx.fillText(stampText[1] || '牌', 0, 18);
      ctx.restore();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /** 建構全部十大擬真夜市攤位（左排 5 攤、右排 5 攤，對稱熱鬧夜市美食大道） */
  buildAllStalls() {
    STALLS.forEach((stall, index) => {
      const isLeft = index < 5;
      const laneIdx = isLeft ? index : index - 5;
      const x = isLeft ? -6.8 : 6.8;
      const z = 7.5 - laneIdx * 5.8;
      const rotY = isLeft ? Math.PI / 2 : -Math.PI / 2;

      const group = new THREE.Group();
      group.position.set(x, 0, z);
      group.rotation.y = rotY;
      group.userData = { stallId: stall.id };

      // 擬真原木攤車主體
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(4.3, 1.38, 2.35),
        new THREE.MeshStandardMaterial({ map: this.texWood, roughness: 0.72, metalness: 0.08 })
      );
      base.position.y = 0.69;
      base.castShadow = true;
      base.receiveShadow = true;
      base.userData = { stallId: stall.id };
      group.add(base);
      this.clickableMeshes.push(base);

      // 攤位前飾招牌布簾
      const apron = new THREE.Mesh(
        new THREE.BoxGeometry(4.05, 0.88, 0.08),
        new THREE.MeshStandardMaterial({ color: stall.roofColor, roughness: 0.78 })
      );
      apron.position.set(0, 0.72, 1.19);
      apron.userData = { stallId: stall.id };
      group.add(apron);
      this.clickableMeshes.push(apron);

      // 拉絲不鏽鋼料理桌面
      const counter = new THREE.Mesh(
        new THREE.BoxGeometry(4.55, 0.14, 2.6),
        new THREE.MeshStandardMaterial({ map: this.texSteel, roughness: 0.28, metalness: 0.62 })
      );
      counter.position.y = 1.44;
      counter.receiveShadow = true;
      counter.userData = { stallId: stall.id };
      group.add(counter);
      this.clickableMeshes.push(counter);

      // 攤車防風透明玻璃擋板（正面局部）
      const glassGuard = new THREE.Mesh(
        new THREE.BoxGeometry(4.3, 0.42, 0.04),
        new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.22, roughness: 0.08 })
      );
      glassGuard.position.set(0, 1.72, 1.24);
      group.add(glassGuard);

      // 四根不鏽鋼支撐柱
      const pillarMat = new THREE.MeshStandardMaterial({ map: this.texSteel, metalness: 0.75, roughness: 0.25 });
      [
        [-2.05, -1.05],
        [2.05, -1.05],
        [-2.05, 1.05],
        [2.05, 1.05]
      ].forEach(([px, pz]) => {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.55, 10), pillarMat);
        pillar.position.set(px, 2.7, pz);
        group.add(pillar);
      });

      // 擬真臺灣條紋帆布遮雨棚
      const canopyTex = createCanopyTexture(stall.roofColor);
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(4.9, 0.18, 3.15),
        new THREE.MeshStandardMaterial({ map: canopyTex, roughness: 0.8 })
      );
      roof.position.set(0, 4.02, 0.1);
      roof.rotation.x = 0.09;
      roof.castShadow = true;
      roof.userData = { stallId: stall.id };
      group.add(roof);
      this.clickableMeshes.push(roof);

      // 攤位兩側小紅燈籠
      [-2.15, 2.15].forEach((lx) => {
        const miniLantern = this.createLantern(0xff3b5c);
        miniLantern.scale.setScalar(0.65);
        miniLantern.position.set(lx, 3.55, 1.28);
        group.add(miniLantern);
      });

      // 發光中文大招牌（紅底金字與黃底紅字交錯，超有臺灣傳統夜市味！）
      const styleType = index % 2 === 0 ? 'red' : 'yellow';
      const stamps = ['古早', '現做', '酥脆', '必吃', '老店', '現炸', '招牌', '手工', '現烤', '手搖'];
      const stampText = stamps[index % stamps.length];
      const signTex = this.createSignTexture(stall.name, stall.signColor, styleType, stampText);
      const signMat = new THREE.MeshStandardMaterial({
        map: signTex,
        emissiveMap: signTex,
        emissive: 0xffffff,
        emissiveIntensity: 0.72,
        roughness: 0.25
      });
      this.signRecords.push({ material: signMat, title: stall.name, accentHex: stall.signColor, styleType, stampText });
      const signBoard = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.02, 0.18), signMat);
      signBoard.position.set(0, 4.55, 1.42);
      signBoard.userData = { stallId: stall.id };
      group.add(signBoard);
      this.clickableMeshes.push(signBoard);

      // 攤位專屬高顯色暖黃工作聚光燈（讓食物更誘人）
      const workLight = new THREE.PointLight(0xffd79a, 2.35, 9.0);
      workLight.position.set(0, 3.25, 0.72);
      group.add(workLight);

      // 攤車角落擬真小道具：臺灣經典紅蓋醬料瓶與竹籤筒
      const bottleRed = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.065, 0.26, 10),
        new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.25, clearcoat: 0.6 })
      );
      bottleRed.position.set(-1.82, 1.64, 0.82);
      const bottleWhite = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.065, 0.26, 10),
        new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.25, clearcoat: 0.6 })
      );
      bottleWhite.position.set(-1.66, 1.64, 0.85);
      const cupHolder = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.065, 0.22, 10),
        new THREE.MeshStandardMaterial({ map: this.texSteel, metalness: 0.75, roughness: 0.25 })
      );
      cupHolder.position.set(1.78, 1.62, 0.82);
      group.add(bottleRed, bottleWhite, cupHolder);

      // 建立該攤位專屬擬真 3D 料理器具與食材
      const props = this.buildStallSpecificProps(stall.id, group);
      this.stallProps.set(stall.id, props);

      // 在攤位前方建立 3D 顧客
      const customer = this.createCustomerMesh(index);
      customer.position.set(1.45, 0, 2.35);
      customer.rotation.y = Math.PI * 0.9;
      group.add(customer);
      this.customers.set(stall.id, { group: customer, happyTimer: 0 });

      this.scene.add(group);
      this.stallGroups.set(stall.id, group);

      // 預先計算對焦該攤位正面工作台的相機座標與視線目標（碗類攤位略增俯角以清楚展現碗內麵條與豆花）
      const forward = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
      const isBowlStall = stall.id === 'noodles' || stall.id === 'tofu-pudding';
      const camPos = new THREE.Vector3(x, isBowlStall ? 4.25 : 3.72, z).addScaledVector(forward, isBowlStall ? 4.2 : 4.5);
      const lookPos = new THREE.Vector3(x, 1.88, z).addScaledVector(forward, 0.12);
      this.stallCameraGoals.set(stall.id, { camPos, lookPos });
      this.stallWorldAnchors.set(stall.id, new THREE.Vector3(x, 1.75, z));
    });
  }

  /** 建立 3D 夜市顧客角色 */
  createCustomerMesh(seed) {
    const colors = [0x38bdf8, 0xf472b6, 0x34d399, 0xfbbf24, 0xa78bfa, 0xfb7185, 0x60a5fa, 0xf97316, 0x2dd4bf];
    const shirtColor = colors[seed % colors.length];
    const group = new THREE.Group();

    const legs = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.26, 0.6, 12),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 })
    );
    legs.position.y = 0.3;
    group.add(legs);

    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.36, 0.82, 14),
      new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.65 })
    );
    body.position.y = 0.98;
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 18, 16),
      new THREE.MeshStandardMaterial({ color: 0xffd5b0, roughness: 0.48 })
    );
    head.position.y = 1.66;
    head.castShadow = true;
    group.add(head);

    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.315, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.78 })
    );
    hair.position.y = 1.7;
    group.add(hair);

    return group;
  }

  /** 建構九大攤位專屬擬真 3D 料理台與食材模型 */
  buildStallSpecificProps(stallId, parent) {
    const yTop = 1.51;

    // 1. 古早味棉花糖（中空不鏽鋼大圓盆 + 純粹毛茸茸 110 層柔焦棉花雲朵）
    if (stallId === 'cotton-candy') {
      const basinPts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.72, 0.0),
        new THREE.Vector2(0.95, 0.42),
        new THREE.Vector2(0.90, 0.44),
        new THREE.Vector2(0.68, 0.06),
        new THREE.Vector2(0.0, 0.06)
      ];
      const basin = new THREE.Mesh(
        new THREE.LatheGeometry(basinPts, 32),
        new THREE.MeshStandardMaterial({ map: this.texSteel, metalness: 0.8, roughness: 0.22 })
      );
      basin.position.set(0, yTop, 0.08);
      parent.add(basin);

      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.2, 0.22, 18),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.25 })
      );
      core.position.set(0, yTop + 0.15, 0.08);
      parent.add(core);

      const candyGroup = new THREE.Group();
      candyGroup.position.set(0, yTop + 0.78, 0.08);

      const stick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 1.12, 8),
        new THREE.MeshStandardMaterial({ color: 0xdeb887, roughness: 0.7 })
      );
      stick.position.y = -0.25;
      candyGroup.add(stick);

      const cloudMat = new THREE.MeshPhysicalMaterial({
        color: 0xff69b4,
        roughness: 0.9,
        transparent: true,
        opacity: 0.92,
        bumpMap: this.texCrispyBump,
        bumpScale: 0.04,
        emissive: 0xff69b4,
        emissiveIntensity: 0.1
      });
      const cloudGroup = createDetailedCottonCandyCloud(cloudMat);
      cloudGroup.scale.setScalar(0.01);
      candyGroup.add(cloudGroup);
      parent.add(candyGroup);

      return { candyGroup, cloudGroup, cloudMat, spinning: false };
    }

    // 2. 晶瑩糖葫蘆（中空紅銅滾燙麥芽糖鍋＋貼合水果形狀糖衣＋傳統紅布草把展示架）
    if (stallId === 'tanghulu') {
      // 真正中空紅銅滾燙麥芽糖鍋
      const potPts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.46, 0.0),
        new THREE.Vector2(0.56, 0.34),
        new THREE.Vector2(0.60, 0.36),
        new THREE.Vector2(0.52, 0.36),
        new THREE.Vector2(0.43, 0.05),
        new THREE.Vector2(0.0, 0.05)
      ];
      const copperMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.78, roughness: 0.25 });
      const pot = new THREE.Mesh(new THREE.LatheGeometry(potPts, 28), copperMat);
      pot.position.set(-0.92, yTop, 0.08);
      pot.castShadow = true;
      parent.add(pot);

      // 鍋內琥珀金黃滾燙麥芽糖漿＋氣泡點
      const syrup = new THREE.Mesh(
        new THREE.CircleGeometry(0.505, 24),
        new THREE.MeshPhysicalMaterial({
          color: 0xd97706,
          roughness: 0.05,
          clearcoat: 1.0,
          emissive: 0x92400e,
          emissiveIntensity: 0.32
        })
      );
      syrup.rotation.x = -Math.PI / 2;
      syrup.position.set(-0.92, yTop + 0.28, 0.08);
      parent.add(syrup);

      // 鍋底微亮紅橘小爐火環
      const flameRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.36, 0.025, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xf97316 })
      );
      flameRing.rotation.x = Math.PI / 2;
      flameRing.position.set(-0.92, yTop + 0.02, 0.08);
      parent.add(flameRing);

      // 右後方傳統臺灣紅布糖葫蘆展示插架（插著 3 枝亮晶晶樣品糖葫蘆）
      const standBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.26, 0.42, 18),
        new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.78 })
      );
      standBase.position.set(1.28, yTop + 0.21, -0.25);
      parent.add(standBase);

      [
        [-0.08, 0.16, 'strawberry'],
        [0.08, -0.14, 'tomato'],
        [0.0, 0.02, 'grape']
      ].forEach(([dx, rotZ, fid]) => {
        const sample = new THREE.Group();
        const sStick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.95, 6), new THREE.MeshStandardMaterial({ color: 0xe6c28b }));
        sample.add(sStick);
        for (let k = 0; k < 2; k++) {
          const sf = createDetailedFruitMesh(fid);
          sf.group.scale.setScalar(0.65);
          sf.group.position.y = 0.12 + k * 0.25;
          sf.glazeGroup.visible = true;
          sample.add(sf.group);
        }
        sample.position.set(1.28 + dx, yTop + 0.62, -0.25);
        sample.rotation.z = rotZ;
        parent.add(sample);
      });

      // 中央主操作展示串籤組
      const skewerGroup = new THREE.Group();
      skewerGroup.position.set(0.18, yTop + 0.72, 0.16);

      const stick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 1.5, 8),
        new THREE.MeshStandardMaterial({ color: 0xe6c28b })
      );
      skewerGroup.add(stick);

      // 每個串位預先建立 3 種仿真水果（草莓心形帶籽綠葉 / 夾蜜餞聖女番茄 / 果粉巨峰葡萄）
      const fruitSlots = [];
      for (let i = 0; i < 3; i++) {
        const slotY = -0.16 + i * 0.42;
        const models = {
          strawberry: createDetailedFruitMesh('strawberry'),
          tomato: createDetailedFruitMesh('tomato'),
          grape: createDetailedFruitMesh('grape')
        };
        Object.values(models).forEach((m) => {
          m.group.position.y = slotY;
          m.group.visible = false;
          skewerGroup.add(m.group);
        });
        fruitSlots.push(models);
      }

      parent.add(skewerGroup);
      return { skewerGroup, fruitSlots, dipTimer: 0, wasGlazed: false };
    }

    // 3. 章魚小丸子（鑄鐵凹槽烤盤＋爐火＋粉紅章魚丁＆高麗菜紅薑碎＋波浪美乃滋＋3片捲曲柴魚片＋中空木船盒＋麵糊壺＆鐵針）
    if (stallId === 'takoyaki') {
      const grill = new THREE.Mesh(
        new THREE.BoxGeometry(2.15, 0.22, 1.38),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.52, metalness: 0.72 })
      );
      grill.position.set(-0.1, yTop + 0.11, 0.1);
      grill.castShadow = true;
      parent.add(grill);

      // 烤盤底部微亮瓦斯紅火條
      const flameBar = new THREE.Mesh(
        new THREE.BoxGeometry(1.85, 0.035, 1.05),
        new THREE.MeshBasicMaterial({ color: 0xf97316 })
      );
      flameBar.position.set(-0.1, yTop + 0.015, 0.1);
      parent.add(flameBar);

      // 職人器具：麵糊壺與木柄翻面鐵針錐
      const tools = createTakoyakiTools(this.texWood, this.texSteel);
      tools.position.set(0, yTop, 0);
      parent.add(tools);

      const balls = [];
      const octoBits = [];
      const sauces = [];
      const mayoLines = [];
      const bonitoGroups = [];
      const octoMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.3 });
      const cabMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.5 });
      const gingerMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 });

      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 3; c++) {
          const bx = -0.1 + (c - 1) * 0.62;
          const bz = (r - 0.5) * 0.56 + 0.1;

          // 鑄鐵立體凹槽外環
          const rimRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.225, 0.025, 8, 20),
            new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.4 })
          );
          rimRing.rotation.x = Math.PI / 2;
          rimRing.position.set(bx, yTop + 0.225, bz);
          parent.add(rimRing);

          const hole = new THREE.Mesh(
            new THREE.CircleGeometry(0.215, 18),
            new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.85 })
          );
          hole.rotation.x = -Math.PI / 2;
          hole.position.set(bx, yTop + 0.222, bz);
          parent.add(hole);

          const ballMat = new THREE.MeshPhysicalMaterial({
            color: 0xfef3c7,
            roughness: 0.52,
            clearcoat: 0.22,
            bumpMap: this.texCrispyBump,
            bumpScale: 0.038
          });
          const ball = new THREE.Mesh(new THREE.SphereGeometry(0.215, 20, 18), ballMat);
          ball.position.set(bx, yTop + 0.33, bz);
          ball.visible = false;
          parent.add(ball);
          balls.push({ mesh: ball, mat: ballMat });

          // 粉紅章魚腳丁＋翠綠高麗菜碎＋鮮紅紅薑末
          const bitGroup = new THREE.Group();
          const octo = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.07, 10), octoMat);
          octo.position.set(bx, yTop + 0.51, bz);
          octo.rotation.set(0.3, c * 0.8, 0.2);
          const cab = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.028, 0.06), cabMat);
          cab.position.set(bx + 0.07, yTop + 0.5, bz - 0.05);
          const ginger = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.022, 0.03), gingerMat);
          ginger.position.set(bx - 0.07, yTop + 0.5, bz + 0.05);
          bitGroup.add(octo, cab, ginger);
          bitGroup.visible = false;
          parent.add(bitGroup);
          octoBits.push(bitGroup);

          const sauceMat = new THREE.MeshPhysicalMaterial({ color: 0x7c2d12, roughness: 0.1, clearcoat: 0.96 });
          const sauceCap = new THREE.Mesh(
            new THREE.SphereGeometry(0.224, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.44),
            sauceMat
          );
          sauceCap.position.set(bx, yTop + 0.34, bz);
          sauceCap.visible = false;
          parent.add(sauceCap);
          sauces.push({ mesh: sauceCap, mat: sauceMat });

          // 真正 3D 擠出的波浪曲線美乃滋細線
          const mGroup = createZigzagMayoMesh(bx, yTop + 0.545, bz);
          mGroup.visible = false;
          parent.add(mGroup);
          mayoLines.push(mGroup);

          // 3 片自然彎曲薄脆舞動柴魚片＋細密翠綠海苔粉
          const bonito = createCurledBonitoAndSeaweed();
          bonito.group.position.set(bx, yTop + 0.56, bz);
          bonito.group.visible = false;
          parent.add(bonito.group);
          bonitoGroups.push(bonito);
        }
      }

      // 烤盤右側真正中空斜邊展開的經典木船盒（舟皿）＋竹籤
      const boat = createHollowTakoyakiBoat(this.texWood);
      boat.position.set(1.48, yTop + 0.01, 0.15);
      boat.rotation.y = -0.18;
      parent.add(boat);

      return { balls, octoBits, sauces, mayoLines, bonitoGroups, flipAngle: 0, cooking: false };
    }

    // 4. 經典夜市牛排
    if (stallId === 'steak') {
      const woodTray = new THREE.Mesh(
        new THREE.BoxGeometry(2.65, 0.08, 1.85),
        new THREE.MeshStandardMaterial({ map: this.texWood, roughness: 0.72 })
      );
      woodTray.position.set(0, yTop + 0.04, 0.12);
      parent.add(woodTray);

      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(1.12, 1.02, 0.1, 28),
        new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.48, metalness: 0.78 })
      );
      plate.scale.set(1.22, 1, 0.82);
      plate.position.set(0, yTop + 0.12, 0.12);
      parent.add(plate);

      // 仿真不規則有機輪廓厚切沙朗牛排
      const { mesh: steakMesh, mat: steakMat } = createDetailedSteakMesh(this.texSteakGrill, this.texCrispyBump);
      steakMesh.position.set(-0.32, yTop + 0.27, 0.1);
      steakMesh.visible = false;
      parent.add(steakMesh);

      // 夜市牛排經典配菜：三色豆（玉米、青豆、紅蘿蔔丁）＋立體花蕾綠花椰菜
      const veggiesGroup = new THREE.Group();
      const vColors = [0xfacc15, 0x22c55e, 0xf97316];
      for (let i = 0; i < 14; i++) {
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.032, 8, 8),
          new THREE.MeshStandardMaterial({ color: vColors[i % 3], roughness: 0.35 })
        );
        dot.position.set(-0.56 + (i % 5) * 0.075, yTop + 0.19, -0.34 + Math.floor(i / 5) * 0.075);
        veggiesGroup.add(dot);
      }
      const broc = createDetailedBroccoli();
      broc.position.set(-0.06, yTop + 0.17, -0.35);
      veggiesGroup.add(broc);
      veggiesGroup.visible = false;
      parent.add(veggiesGroup);

      // 仿真一條一條彎曲的鐵板油麵條（絕非一顆球）
      const noodlesMesh = createNoodleStrandsGroup({
        count: 18,
        radius: 0.016,
        spread: 0.3,
        height: 0.14,
        color: 0xfacc15,
        flatWide: false
      });
      noodlesMesh.position.set(0.55, yTop + 0.17, 0.25);
      noodlesMesh.visible = false;
      parent.add(noodlesMesh);

      // 仿真不規則波浪焦邊荷包蛋
      const eggGroup = createDetailedFriedEgg();
      eggGroup.position.set(0.45, yTop + 0.17, -0.3);
      eggGroup.visible = false;
      parent.add(eggGroup);

      // 仿真不規則流淌牛排濃稠醬汁 + 奶油煎蘑菇片 + 黑胡椒粒
      const sauceMat = new THREE.MeshPhysicalMaterial({ color: 0x3b1d0a, roughness: 0.12, clearcoat: 0.95 });
      const sauceMesh = createOrganicSteakSauce(sauceMat);
      sauceMesh.position.set(-0.32, yTop + 0.36, 0.1);
      sauceMesh.visible = false;
      parent.add(sauceMesh);

      return { steakMesh, steakMat, veggiesGroup, noodlesMesh, eggGroup, sauceMesh, sauceMat, sizzling: false, flipTimer: 0, baseY: yTop + 0.27 };
    }

    // 5. 古早味陽春麵（真正中空不鏽鋼煮麵大鍋＋長柄切仔麵網勺＋中空紅邊陶瓷大碗公＋竹筷）
    if (stallId === 'noodles') {
      const { potGroup, scoopGroup, boilingNoodles } = createHollowNoodlePotAndScoop(this.texSteel, this.texWood);
      potGroup.position.set(-0.82, yTop, 0.06);
      parent.add(potGroup);

      scoopGroup.position.set(-0.82, yTop + 0.78, 0.06);
      parent.add(scoopGroup);

      const bowlGroup = new THREE.Group();
      bowlGroup.position.set(0.72, yTop + 0.25, 0.16);

      // 真正中空凹陷的紅邊古早味陶瓷大碗公
      const bowl = createHollowCeramicBowl(0xdc2626);
      bowlGroup.add(bowl);

      // 碗旁擺放一雙古早味竹筷
      const chopMat = new THREE.MeshStandardMaterial({ color: 0xdeb887, roughness: 0.65 });
      [-0.028, 0.028].forEach((cz) => {
        const chop = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.92, 8), chopMat);
        chop.rotation.z = Math.PI / 2;
        chop.position.set(0.68, -0.22, 0.35 + cz);
        bowlGroup.add(chop);
      });

      // 金黃清澈大骨高湯（半透明可見下方一條條麵條）
      const broth = new THREE.Mesh(
        new THREE.CircleGeometry(0.495, 28),
        new THREE.MeshPhysicalMaterial({ color: 0xc27803, transparent: true, opacity: 0.72, roughness: 0.06, clearcoat: 1.0 })
      );
      broth.rotation.x = -Math.PI / 2;
      broth.position.y = 0.11;
      broth.visible = false;
      bowlGroup.add(broth);

      // 漂浮蔥花圈＋古早味油亮滷肉燥丁＋金黃油蔥酥
      const scallionGroup = new THREE.Group();
      const scMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.45 });
      const porkMat = new THREE.MeshPhysicalMaterial({ color: 0x5c260e, roughness: 0.18, clearcoat: 0.9 });
      const shallotMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.55 });
      for (let i = 0; i < 14; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.011, 6, 10), scMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set((Math.random() - 0.5) * 0.54, 0.125, (Math.random() - 0.5) * 0.54);
        scallionGroup.add(ring);
      }
      for (let i = 0; i < 16; i++) {
        const bit = new THREE.Mesh(
          new THREE.BoxGeometry(0.048, 0.032, 0.042),
          i % 3 === 0 ? shallotMat : porkMat
        );
        bit.position.set((Math.random() - 0.5) * 0.42, 0.128, (Math.random() - 0.5) * 0.42);
        bit.rotation.y = Math.random() * 2;
        scallionGroup.add(bit);
      }
      scallionGroup.visible = false;
      bowlGroup.add(scallionGroup);

      // 仿真一條一條彎曲盤繞的陽春麵條（自然堆高半露於高湯之上，條條分明）
      const wideNoodles = createNoodleStrandsGroup({
        count: 26,
        radius: 0.023,
        spread: 0.35,
        height: 0.16,
        color: 0xfef9c3,
        flatWide: true
      });
      wideNoodles.position.y = -0.01;
      wideNoodles.visible = false;
      bowlGroup.add(wideNoodles);

      const thinNoodles = createNoodleStrandsGroup({
        count: 30,
        radius: 0.014,
        spread: 0.35,
        height: 0.16,
        color: 0xfffbeb,
        flatWide: false
      });
      thinNoodles.position.y = -0.01;
      thinNoodles.visible = false;
      bowlGroup.add(thinNoodles);

      // 仿真切半滷蛋（呈現蛋白與金黃蛋黃切面）
      const egg = createHalvedBraisedEgg();
      egg.position.set(-0.2, 0.16, 0.12);
      egg.visible = false;
      bowlGroup.add(egg);

      // 仿真多片彎曲燙青菜葉
      const veggie = createBlanchedVeggies();
      veggie.position.set(0.22, 0.15, 0.13);
      veggie.visible = false;
      bowlGroup.add(veggie);

      // 仿真帶十字刀花的新竹貢丸
      const meatball = createMeatballWithCrossCut();
      meatball.position.set(0.0, 0.16, -0.2);
      meatball.visible = false;
      bowlGroup.add(meatball);

      parent.add(bowlGroup);
      return { basket: scoopGroup, boilingNoodles, broth, scallionGroup, wideNoodles, thinNoodles, toppings: { egg, veggie, meatball }, boiling: false };
    }

    // 6. 脆皮臭豆腐（擬真油炸鍋 + 4 塊厚切臭豆腐 + 戳洞蒜泥醬 + 臺式泡菜山）
    if (stallId === 'stinky-tofu') {
      // 不鏽鋼高溫油鍋
      const fryer = new THREE.Mesh(
        new THREE.BoxGeometry(1.38, 0.42, 1.15),
        new THREE.MeshStandardMaterial({ map: this.texSteel, metalness: 0.82, roughness: 0.22 })
      );
      fryer.position.set(-0.82, yTop + 0.21, 0.08);
      parent.add(fryer);

      const hotOil = new THREE.Mesh(
        new THREE.PlaneGeometry(1.24, 1.02),
        new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.08, clearcoat: 1.0, emissive: 0x78350f, emissiveIntensity: 0.25 })
      );
      hotOil.rotation.x = -Math.PI / 2;
      hotOil.position.set(-0.82, yTop + 0.425, 0.08);
      parent.add(hotOil);

      // 不鏽鋼細網炸籃與長柄（提升油炸臨場感）
      const fryBasket = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 0.18, 0.88),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, wireframe: true })
      );
      fryBasket.position.set(-0.82, yTop + 0.43, 0.08);
      const basketHandle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.65, 8),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 })
      );
      basketHandle.rotation.x = Math.PI * 0.35;
      basketHandle.position.set(-0.82, yTop + 0.65, 0.72);
      parent.add(fryBasket, basketHandle);

      // 經典淺藍餐盤
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(1.55, 0.06, 1.12),
        new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, roughness: 0.2, clearcoat: 0.7 })
      );
      plate.position.set(0.85, yTop + 0.04, 0.14);
      parent.add(plate);

      // 4 塊仿真中空戳洞脆皮臭豆腐（凹洞內含蒜泥醬油、白蒜末、紅辣椒、翠綠香菜）
      const tofuGroup = new THREE.Group();
      tofuGroup.position.set(-0.82, yTop + 0.36, 0.08);
      const tofuMat = new THREE.MeshPhysicalMaterial({
        color: 0xfef3c7,
        roughness: 0.55,
        clearcoat: 0.35,
        bumpMap: this.texCrispyBump,
        bumpScale: 0.065
      });
      const sauceMat = new THREE.MeshPhysicalMaterial({ color: 0x5c260e, roughness: 0.1, clearcoat: 0.95 });

      const sauceDots = [];
      [
        [-0.24, -0.22],
        [0.24, -0.22],
        [-0.24, 0.22],
        [0.24, 0.22]
      ].forEach(([tx, tz]) => {
        const piece = createDetailedStinkyTofuPiece(tofuMat, sauceMat);
        piece.group.position.set(tx, 0, tz);
        tofuGroup.add(piece.group);
        sauceDots.push(piece.filling);
      });
      tofuGroup.visible = false;
      parent.add(tofuGroup);

      // 仿真摺皺高麗菜葉＋紅蘿蔔絲的臺式酸甜泡菜山
      const kimchiGroup = createDetailedKimchiMound();
      kimchiGroup.position.set(1.28, yTop + 0.08, 0.16);
      kimchiGroup.visible = false;
      parent.add(kimchiGroup);

      return { tofuGroup, tofuMat, sauceDots, sauceMat, kimchiGroup, frying: false };
    }

    // 7. 豪大香雞排（擬真油炸槽 + 黃金酥脆不規則厚切大雞排 + 切塊視覺 + 調味粉粒子 + 防油紙袋）
    if (stallId === 'fried-chicken') {
      const fryer = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 0.44, 1.2),
        new THREE.MeshStandardMaterial({ map: this.texSteel, metalness: 0.82, roughness: 0.2 })
      );
      fryer.position.set(-0.8, yTop + 0.22, 0.08);
      parent.add(fryer);

      const hotOil = new THREE.Mesh(
        new THREE.PlaneGeometry(1.3, 1.06),
        new THREE.MeshPhysicalMaterial({ color: 0xd97706, roughness: 0.08, clearcoat: 1.0, emissive: 0x78350f, emissiveIntensity: 0.25 })
      );
      hotOil.rotation.x = -Math.PI / 2;
      hotOil.position.set(-0.8, yTop + 0.445, 0.08);
      parent.add(hotOil);

      // 瀝油鐵盤與牛皮紙袋
      const tray = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.05, 1.15),
        new THREE.MeshStandardMaterial({ map: this.texSteel, metalness: 0.72, roughness: 0.3 })
      );
      tray.position.set(0.85, yTop + 0.03, 0.14);
      parent.add(tray);

      // 立體中空開口牛皮防油紙袋（香雞排專用）
      const paperBag = createOpenPaperBag({ width: 0.92, height: 0.46, depth: 0.3, accentHex: '#dc2626' });
      paperBag.position.set(1.38, yTop + 0.05, 0.18);
      paperBag.rotation.y = -0.25;
      paperBag.visible = false;
      parent.add(paperBag);

      // 豪大香雞排本體（有機波浪厚切外緣，切開時露雪白鮮嫩雞肉切面！）
      const chickenGroup = new THREE.Group();
      chickenGroup.position.set(-0.8, yTop + 0.42, 0.08);
      const chickenMat = new THREE.MeshPhysicalMaterial({
        color: 0xfecaca,
        roughness: 0.62,
        clearcoat: 0.32,
        bumpMap: this.texCrispyBump,
        bumpScale: 0.085
      });

      const pieces = createOrganicChickenPieces(chickenMat);
      pieces.forEach((p) => chickenGroup.add(p.mesh));

      // 調味粉細點群
      const powderMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const powderGroup = new THREE.Group();
      for (let i = 0; i < 24; i++) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), powderMat);
        dot.position.set((Math.random() - 0.5) * 0.85, 0.19, (Math.random() - 0.5) * 0.52);
        powderGroup.add(dot);
      }
      powderGroup.visible = false;
      chickenGroup.add(powderGroup);

      chickenGroup.visible = false;
      parent.add(chickenGroup);

      return { chickenGroup, chickenMat, pieces, powderGroup, powderMat, paperBag, frying: false };
    }

    // 8. 古早味手工豆花（傳統原木豆花大木桶 + 瓷碗 + 滑嫩白豆花層 + 糖水/豆漿 + 花生/紅豆/粉圓）
    if (stallId === 'tofu-pudding') {
      // 傳統大木桶
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.54, 0.72, 24),
        new THREE.MeshStandardMaterial({ map: this.texBarrelWood, roughness: 0.72 })
      );
      barrel.position.set(-0.85, yTop + 0.36, 0.06);
      barrel.castShadow = true;
      parent.add(barrel);

      // 木桶兩道金屬鐵箍
      const hoopMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.3 });
      [0.2, 0.52].forEach((hy) => {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.58 + (hy - 0.2) * 0.12, 0.025, 8, 28), hoopMat);
        hoop.rotation.x = Math.PI / 2;
        hoop.position.set(-0.85, yTop + hy, 0.06);
        parent.add(hoop);
      });

      // 木桶內雪白豆花表面 + 斜插在木桶邊的古早味不鏽鋼扁平豆花勺
      const barrelTofu = new THREE.Mesh(
        new THREE.CylinderGeometry(0.56, 0.56, 0.04, 22),
        new THREE.MeshPhysicalMaterial({ color: 0xfffbeb, roughness: 0.14, clearcoat: 0.9 })
      );
      barrelTofu.position.set(-0.85, yTop + 0.7, 0.06);
      parent.add(barrelTofu);

      const scoop = createTofuPuddingScoop(this.texSteel);
      scoop.position.set(-0.62, yTop + 0.72, 0.06);
      scoop.rotation.z = -0.45;
      parent.add(scoop);

      // 真正中空凹陷的復古藍邊陶瓷大碗公
      const bowlGroup = new THREE.Group();
      bowlGroup.position.set(0.7, yTop + 0.25, 0.16);

      const bowl = createHollowCeramicBowl(0x2563eb);
      bowlGroup.add(bowl);

      // 仿真手工平勺片起的 4 層薄片雪白滑嫩豆花（置於中空碗內）
      const puddingGroup = createDetailedTofuPuddingSlices();
      puddingGroup.position.y = -0.06;
      puddingGroup.visible = false;
      bowlGroup.add(puddingGroup);

      // 糖水 / 薑汁 / 豆漿湯底
      const syrupMat = new THREE.MeshPhysicalMaterial({
        color: 0x78350f,
        transparent: true,
        opacity: 0.72,
        roughness: 0.06,
        clearcoat: 1.0
      });
      const syrupMesh = new THREE.Mesh(new THREE.CircleGeometry(0.495, 26), syrupMat);
      syrupMesh.rotation.x = -Math.PI / 2;
      syrupMesh.position.y = 0.11;
      syrupMesh.visible = false;
      bowlGroup.add(syrupMesh);

      // 三種精雕配料群（橢圓軟花生仁、腎形蜜紅豆、油亮黑糖粉圓）
      const makeToppingCluster = (colorNum, offsetX, offsetZ, scaleVec) => {
        const g = new THREE.Group();
        const m = new THREE.MeshPhysicalMaterial({ color: colorNum, roughness: 0.22, clearcoat: 0.75 });
        for (let i = 0; i < 11; i++) {
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), m);
          dot.scale.set(scaleVec[0], scaleVec[1], scaleVec[2]);
          dot.position.set(offsetX + (Math.random() - 0.5) * 0.24, 0.13 + (i % 2) * 0.025, offsetZ + (Math.random() - 0.5) * 0.24);
          dot.rotation.y = Math.random() * Math.PI;
          g.add(dot);
        }
        g.visible = false;
        bowlGroup.add(g);
        return g;
      };

      const peanut = makeToppingCluster(0xd6a676, -0.18, 0.14, [1.38, 0.72, 0.88]);
      const redbean = makeToppingCluster(0x7f1d1d, 0.18, 0.12, [1.28, 0.76, 0.82]);
      const boba = makeToppingCluster(0x1c1917, 0.0, -0.18, [1.0, 1.0, 1.0]);

      // 晶瑩碎冰塊點綴
      const shavedIce = new THREE.Group();
      const iceCrystalMat = new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.65,
        roughness: 0.06,
        clearcoat: 1.0
      });
      for (let i = 0; i < 7; i++) {
        const chip = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), iceCrystalMat);
        chip.position.set((Math.random() - 0.5) * 0.36, 0.21, (Math.random() - 0.5) * 0.36);
        shavedIce.add(chip);
      }
      shavedIce.visible = false;
      bowlGroup.add(shavedIce);

      parent.add(bowlGroup);
      return { puddingGroup, syrupMesh, syrupMat, shavedIce, toppings: { peanut, redbean, boba } };
    }

    // 9. 古早味雞蛋糕（雙面鑄鐵開合烤模 + 4 顆仿真脆邊雞蛋糕 + 復古牛皮紙袋）
    if (stallId === 'egg-cake') {
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.72 });
      const handleMat = new THREE.MeshStandardMaterial({ map: this.texWood, roughness: 0.7 });

      // 下層鑄鐵烤模底座
      const baseMold = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.2, 1.12), ironMat);
      baseMold.position.set(-0.28, yTop + 0.1, 0.1);
      baseMold.castShadow = true;
      parent.add(baseMold);

      // 4 顆雞蛋造型烤模凹槽 + 4 顆仿真脆邊雞蛋糕
      const cakeMat = new THREE.MeshPhysicalMaterial({
        color: 0xfef3c7,
        roughness: 0.52,
        clearcoat: 0.25,
        bumpMap: this.texCrispyBump,
        bumpScale: 0.025
      });
      const crispEdgeMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 });

      const cakes = [];
      [
        [-0.35, -0.25],
        [0.35, -0.25],
        [-0.35, 0.25],
        [0.35, 0.25]
      ].forEach(([cx, cz]) => {
        const cavity = new THREE.Mesh(
          new THREE.CylinderGeometry(0.21, 0.18, 0.03, 16),
          new THREE.MeshStandardMaterial({ color: 0x0f172a })
        );
        cavity.position.set(-0.28 + cx, yTop + 0.205, 0.1 + cz);
        parent.add(cavity);

        const piece = createDetailedEggCakePiece(cakeMat, crispEdgeMat);
        piece.group.position.set(-0.28 + cx, yTop + 0.28, 0.1 + cz);
        piece.group.visible = false;
        parent.add(piece.group);
        cakes.push(piece);
      });

      // 可掀蓋開合的上層鑄鐵烤模（以 -Z 後緣為轉軸）
      const lidPivot = new THREE.Group();
      lidPivot.position.set(-0.28, yTop + 0.22, -0.44);

      const topMold = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.12, 1.12), ironMat);
      topMold.position.set(0, 0.06, 0.54);
      topMold.castShadow = true;
      lidPivot.add(topMold);

      const woodHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.45, 10), handleMat);
      woodHandle.rotation.x = Math.PI / 2;
      woodHandle.position.set(0, 0.06, 1.28);
      lidPivot.add(woodHandle);

      // 預設上蓋掀開讓玩家看得到烤模內部
      lidPivot.rotation.x = -Math.PI * 0.62;
      parent.add(lidPivot);

      // 立體開口牛皮紙袋（裝袋時袋口露出 2 顆香噴噴立體金黃雞蛋糕！）
      const paperBag = createOpenPaperBag({ width: 0.68, height: 0.5, depth: 0.3, accentHex: '#d97706' });
      paperBag.position.set(1.12, yTop + 0.02, 0.18);
      [-0.14, 0.14].forEach((ex, idx) => {
        const peekCake = createDetailedEggCakePiece(cakeMat, crispEdgeMat);
        peekCake.group.position.set(ex, 0.5, 0);
        peekCake.group.rotation.z = idx === 0 ? 0.35 : -0.35;
        paperBag.add(peekCake.group);
      });
      paperBag.visible = false;
      parent.add(paperBag);

      return { cakes, cakeMat, crispEdgeMat, lidPivot, targetLidAngle: -Math.PI * 0.62, paperBag, baking: false };
    }

    // 10. 手搖珍珠奶茶（捲邊冷飲杯＋黑糖掛壁虎紋＋24 顆珍珠＋綿密奶泡＋塑膠封膜＋斜切尖口粗吸管）
    if (stallId === 'bubble-tea') {
      const cupGroup = new THREE.Group();
      cupGroup.position.set(0, yTop + 0.56, 0.15);

      const cupShell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.27, 1.05, 24, 1, true),
        new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.28,
          roughness: 0.05,
          clearcoat: 1.0,
          side: THREE.DoubleSide
        })
      );
      cupGroup.add(cupShell);

      // 杯口捲邊環與半透明塑膠封膜
      const cupRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.385, 0.018, 8, 28),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 })
      );
      cupRim.rotation.x = Math.PI / 2;
      cupRim.position.y = 0.52;
      cupGroup.add(cupRim);

      const sealFilm = new THREE.Mesh(
        new THREE.CircleGeometry(0.38, 24),
        new THREE.MeshPhysicalMaterial({ color: 0xffe4e6, transparent: true, opacity: 0.45, roughness: 0.1, clearcoat: 1.0 })
      );
      sealFilm.rotation.x = -Math.PI / 2;
      sealFilm.position.y = 0.525;
      sealFilm.visible = false;
      cupGroup.add(sealFilm);

      // 杯壁黑糖掛壁虎紋透明層
      const tigerTex = createTigerStripeTexture();
      const tigerWall = new THREE.Mesh(
        new THREE.CylinderGeometry(0.355, 0.258, 0.86, 22, 1, true),
        new THREE.MeshBasicMaterial({ map: tigerTex, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
      );
      tigerWall.position.y = -0.05;
      tigerWall.visible = false;
      cupGroup.add(tigerWall);

      const teaMat = new THREE.MeshStandardMaterial({ color: 0xc08457, roughness: 0.25 });
      const teaLiquid = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.25, 0.85, 22), teaMat);
      teaLiquid.position.y = -0.05;
      teaLiquid.visible = false;
      cupGroup.add(teaLiquid);

      // 頂部綿密奶泡／茶泡層
      const foamLayer = new THREE.Mesh(
        new THREE.CylinderGeometry(0.348, 0.34, 0.09, 22),
        new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.72 })
      );
      foamLayer.position.y = 0.41;
      foamLayer.visible = false;
      cupGroup.add(foamLayer);

      // 底部 24 顆堆疊油亮黑糖珍珠
      const pearlsGroup = new THREE.Group();
      const pearlMat = new THREE.MeshPhysicalMaterial({ color: 0x1c1917, roughness: 0.1, clearcoat: 1.0 });
      for (let i = 0; i < 24; i++) {
        const layer = Math.floor(i / 12);
        const ang = ((i % 12) / 12) * Math.PI * 2 + layer * 0.26;
        const r = i % 3 === 0 ? 0.08 : 0.17;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), pearlMat);
        p.position.set(Math.cos(ang) * r, -0.44 + layer * 0.085, Math.sin(ang) * r);
        pearlsGroup.add(p);
      }
      pearlsGroup.visible = false;
      cupGroup.add(pearlsGroup);

      const iceGroup = new THREE.Group();
      const iceMat = new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.72, roughness: 0.08, clearcoat: 1.0 });
      for (let i = 0; i < 5; i++) {
        const cube = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), iceMat);
        cube.position.set((i - 2) * 0.1, 0.29, i % 2 === 0 ? 0.09 : -0.08);
        cube.rotation.set(i * 0.4, i * 0.6, 0.3);
        iceGroup.add(cube);
      }
      iceGroup.visible = false;
      cupGroup.add(iceGroup);

      // 斜切尖口粗珍奶吸管
      const straw = new THREE.Group();
      const strawMat = new THREE.MeshStandardMaterial({ color: 0xff2e93, roughness: 0.3 });
      const strawTube = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.38, 12), strawMat);
      const strawTip = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.1, 12), strawMat);
      strawTip.rotation.x = Math.PI;
      strawTip.position.y = -0.74;
      straw.add(strawTube, strawTip);
      straw.position.set(0.08, 0.16, 0);
      straw.rotation.z = -0.14;
      straw.visible = false;
      cupGroup.add(straw);

      parent.add(cupGroup);
      return { cupGroup, teaLiquid, teaMat, tigerWall, foamLayer, sealFilm, pearlsGroup, iceGroup, straw, shakeTimer: 0 };
    }

    return {};
  }

  /** 相機平滑移動至指定攤位的工作台正面 */
  focusStall(stallId) {
    const goal = this.stallCameraGoals.get(stallId);
    if (!goal) return;
    this.camTargetPos.copy(goal.camPos);
    this.camLookAt.copy(goal.lookPos);
    this.isCameraTransitioning = true;
  }

  /** 切換回整條臺灣夜市美食大道全景視角 */
  focusOverview() {
    this.camTargetPos.set(0, 9.8, 22.8);
    this.camLookAt.set(0, 2.2, -4.5);
    this.isCameraTransitioning = true;
  }

  /** 依據即時料理狀態更新對應 3D 攤位模型 */
  updateStallVisual(stallId, cookState) {
    const props = this.stallProps.get(stallId);
    if (!props) return;

    if (stallId === 'cotton-candy') {
      if (cookState.flavor) {
        props.cloudMat.color.setHex(cookState.flavor.colorNum);
        props.cloudMat.emissive.setHex(cookState.flavor.colorNum);
        if (props.cloudGroup.userData?.innerFluffMat) {
          props.cloudGroup.userData.innerFluffMat.color.setHex(cookState.flavor.colorNum);
          props.cloudGroup.userData.outerFluffMat.color
            .setHex(cookState.flavor.colorNum)
            .lerp(new THREE.Color(0xffffff), 0.24);
        }
      }
      const s = Math.max(0.01, (cookState.size / 100) * 1.15);
      props.cloudGroup.scale.setScalar(s);
      props.spinning = cookState.isSpinning || false;
    } else if (stallId === 'tanghulu') {
      if (cookState.glazed && !props.wasGlazed) {
        props.dipTimer = 0.7;
      }
      props.wasGlazed = cookState.glazed;
      props.fruitSlots.forEach((slotModels, i) => {
        const fruit = cookState.skewered[i];
        Object.entries(slotModels).forEach(([fid, model]) => {
          if (fruit && fruit.id === fid) {
            model.group.visible = true;
            model.glazeGroup.visible = cookState.glazed;
            model.glazeMat.opacity = cookState.chilled ? 0.44 : 0.26;
          } else {
            model.group.visible = false;
          }
        });
      });
    } else if (stallId === 'takoyaki') {
      props.cooking = cookState.hasBatter;
      props.balls.forEach(({ mesh, mat }, idx) => {
        mesh.visible = cookState.hasBatter;
        // 剛倒麵糊時略扁，翻面後膨脹成圓潤飽滿酥脆丸子！
        mesh.scale.set(1, cookState.flipped ? 1.0 : 0.68, 1);
        props.octoBits[idx].visible = cookState.hasOctopus && !cookState.flipped;
        if (cookState.cookProgress < 40) mat.color.setHex(0xfef3c7);
        else if (cookState.cookProgress < 88) mat.color.setHex(cookState.flipped ? 0xd97706 : 0xf59e0b);
        else mat.color.setHex(0x451a03);
        const hasSauce = Boolean(cookState.sauce);
        props.sauces[idx].mesh.visible = hasSauce;
        props.mayoLines[idx].visible = hasSauce;
        props.bonitoGroups[idx].group.visible = hasSauce;
        if (cookState.sauce) props.sauces[idx].mat.color.setHex(cookState.sauce.colorNum);
      });
      if (cookState.justFlipped) props.flipAngle = Math.PI;
    } else if (stallId === 'steak') {
      props.steakMesh.visible = cookState.onGrill;
      props.veggiesGroup.visible = cookState.onGrill;
      props.noodlesMesh.visible = cookState.hasNoodles;
      props.eggGroup.visible = cookState.hasEgg;
      props.sauceMesh.visible = Boolean(cookState.sauce);
      // 只要牛排在鐵板上就全程滋滋冒熱氣
      props.sizzling = cookState.onGrill;
      if (cookState.justFlipped) {
        props.flipTimer = 0.55;
      }
      if (!cookState.onGrill) {
        props.steakMesh.rotation.x = 0;
        props.steakMesh.position.y = props.baseY;
      }
      if (cookState.sauce) props.sauceMat.color.setHex(cookState.sauce.colorNum);
      const p = cookState.donenessProgress;
      if (p < 45) props.steakMat.color.setHex(0xffb4a2);
      else if (p < 70) props.steakMat.color.setHex(0xd98a6c);
      else if (p <= 100) props.steakMat.color.setHex(0x9e5a3c);
      else props.steakMat.color.setHex(0x3a241c);
    } else if (stallId === 'noodles') {
      props.boiling = cookState.inPot || cookState.inBowl;
      props.basket.position.y = cookState.inPot ? 1.51 + 0.36 : 1.51 + 0.78;
      if (props.boilingNoodles) {
        props.boilingNoodles.visible = cookState.inPot;
      }
      const isWide = cookState.noodleType?.id === 'wide';
      props.wideNoodles.visible = cookState.inBowl && isWide;
      props.thinNoodles.visible = cookState.inBowl && !isWide;
      props.broth.visible = cookState.hasBroth;
      props.scallionGroup.visible = cookState.hasBroth;
      props.toppings.egg.visible = cookState.toppings.includes('egg');
      props.toppings.veggie.visible = cookState.toppings.includes('veggie');
      props.toppings.meatball.visible = cookState.toppings.includes('meatball');
    } else if (stallId === 'stinky-tofu') {
      props.tofuGroup.visible = cookState.inFryer || cookState.plated;
      props.frying = cookState.inFryer || cookState.plated;
      if (cookState.plated) {
        props.tofuGroup.position.set(0.65, 1.51 + 0.08, 0.14);
      } else {
        props.tofuGroup.position.set(-0.82, 1.51 + 0.32, 0.08);
      }
      const fp = cookState.fryProgress;
      if (fp < 40) props.tofuMat.color.setHex(0xfef3c7);
      else if (fp <= 96) props.tofuMat.color.setHex(0xd97706);
      else props.tofuMat.color.setHex(0x451a03);

      props.sauceDots.forEach((dot) => {
        dot.visible = Boolean(cookState.spice);
      });
      if (cookState.spice) props.sauceMat.color.setHex(cookState.spice.colorNum);
      props.kimchiGroup.visible = cookState.hasKimchi;
    } else if (stallId === 'fried-chicken') {
      props.chickenGroup.visible = cookState.inFryer || cookState.drained;
      props.frying = cookState.inFryer || cookState.drained;
      if (cookState.drained) {
        props.chickenGroup.position.set(0.85, 1.51 + 0.12, 0.14);
      } else {
        props.chickenGroup.position.set(-0.8, 1.51 + 0.34, 0.08);
      }
      const fp = cookState.fryProgress;
      if (fp < 35) props.chickenMat.color.setHex(0xfde68a);
      else if (fp <= 96) props.chickenMat.color.setHex(0xd97706);
      else props.chickenMat.color.setHex(0x451a03);

      props.powderGroup.visible = Boolean(cookState.powder);
      if (cookState.powder) props.powderMat.color.setHex(cookState.powder.colorNum);

      // 切塊 vs 整塊不切的 3D 呈現
      const gap = cookState.cutOption?.id === 'cut' ? 0.09 : 0;
      props.pieces.forEach((p, idx) => {
        p.mesh.position.x = p.baseX + (idx - 1.5) * gap;
      });
      props.paperBag.visible = Boolean(cookState.cutOption);
    } else if (stallId === 'tofu-pudding') {
      props.puddingGroup.visible = cookState.hasPudding;
      props.syrupMesh.visible = Boolean(cookState.base);
      props.shavedIce.visible = Boolean(cookState.base);
      if (cookState.base) props.syrupMat.color.setHex(cookState.base.colorNum);
      props.toppings.peanut.visible = cookState.toppings.includes('peanut');
      props.toppings.redbean.visible = cookState.toppings.includes('redbean');
      props.toppings.boba.visible = cookState.toppings.includes('boba');
    } else if (stallId === 'egg-cake') {
      props.baking = cookState.hasBatter;
      props.targetLidAngle = cookState.lidClosed ? 0 : -Math.PI * 0.62;
      props.paperBag.visible = cookState.bagged;

      const bp = cookState.bakeProgress;
      if (bp < 35) {
        props.cakeMat.color.setHex(0xfef9c3);
        props.crispEdgeMat.color.setHex(0xfde68a);
      } else if (bp <= 95) {
        props.cakeMat.color.setHex(0xf59e0b);
        props.crispEdgeMat.color.setHex(0xb45309);
      } else {
        props.cakeMat.color.setHex(0x451a03);
        props.crispEdgeMat.color.setHex(0x1c1917);
      }

      props.cakes.forEach((piece) => {
        piece.group.visible = cookState.hasBatter;
        const showFill = Boolean(cookState.filling && cookState.filling.id !== 'original');
        piece.fillingDot.visible = showFill;
        if (showFill) piece.fillingMat.color.setHex(cookState.filling.colorNum);
      });
    } else if (stallId === 'bubble-tea') {
      props.pearlsGroup.visible = cookState.hasPearls;
      props.tigerWall.visible = cookState.hasPearls && Boolean(cookState.tea);
      props.teaLiquid.visible = Boolean(cookState.tea);
      if (cookState.tea) props.teaMat.color.setHex(cookState.tea.colorNum);
      props.iceGroup.visible = Boolean(cookState.ice);
      props.foamLayer.visible = cookState.shaken;
      props.sealFilm.visible = cookState.shaken;
      props.straw.visible = cookState.shaken;
      if (cookState.justShaken) props.shakeTimer = 0.65;
    }
  }

  /** 出餐成功慶祝特效：新臺幣紙鈔（100/500/1000）與 50 元硬幣噴泉 + 0.9 秒美食暖光特寫鏡頭 */
  triggerSuccessEffect(stallId) {
    const anchor = this.stallWorldAnchors.get(stallId);
    const goal = this.stallCameraGoals.get(stallId);
    const cust = this.customers.get(stallId);
    if (cust) cust.happyTimer = 1.35;

    // 觸發美食特寫推鏡
    if (goal) {
      this.heroBasePos.copy(goal.camPos);
      this.heroZoomPos.copy(goal.camPos).lerp(goal.lookPos, 0.34);
      this.heroShotTimer = 0.95;
    }

    if (!anchor) return;
    const noteTextures = [this.texNTD100, this.texNTD100, this.texNTD500, this.texNTD1000];
    for (let i = 0; i < 18; i++) {
      const isCoin = i % 3 === 0;
      let mesh;
      if (isCoin) {
        // 新臺幣 50 元金色立體硬幣
        const coinSideMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.85, roughness: 0.2 });
        const coinFaceMat = new THREE.MeshStandardMaterial({
          map: this.texNTDCoin50,
          metalness: 0.72,
          roughness: 0.22
        });
        mesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, 0.022, 20),
          [coinSideMat, coinFaceMat, coinFaceMat]
        );
      } else {
        // 新臺幣紙鈔（紅 100 / 棕 500 / 藍 1000，正反雙面飄揚長方形紙鈔）
        const tex = noteTextures[i % noteTextures.length];
        mesh = new THREE.Mesh(
          new THREE.PlaneGeometry(0.46, 0.215),
          new THREE.MeshStandardMaterial({
            map: tex,
            roughness: 0.45,
            metalness: 0.08,
            side: THREE.DoubleSide
          })
        );
      }
      mesh.position.set(anchor.x, anchor.y + 0.55, anchor.z);
      mesh.rotation.set(Math.random() * 2, Math.random() * 3, Math.random() * 2);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 3.4,
          (isCoin ? 2.8 : 2.1) + Math.random() * 1.9,
          (Math.random() - 0.5) * 3.4
        ),
        life: isCoin ? 1.25 : 1.55,
        gravity: isCoin ? 6.2 : 2.4,
        isMoney: true
      });
    }
  }

  /** 擬真柔焦裊裊熱氣 / 油煙上升粒子（使用柔焦羽化 Sprite，非生硬圓球） */
  spawnSteam(anchor, colorHex = 0xffffff) {
    if (!anchor) return;
    const mat = new THREE.SpriteMaterial({
      map: fluffyFiberTex,
      color: colorHex,
      transparent: true,
      opacity: 0.34,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(mat);
    const baseScale = 0.24 + Math.random() * 0.16;
    sprite.scale.set(baseScale, baseScale, 1);
    sprite.position.set(
      anchor.x + (Math.random() - 0.5) * 0.9,
      anchor.y + 0.18,
      anchor.z + (Math.random() - 0.5) * 0.9
    );
    this.scene.add(sprite);
    this.particles.push({
      mesh: sprite,
      vel: new THREE.Vector3((Math.random() - 0.5) * 0.26, 0.95 + Math.random() * 0.45, (Math.random() - 0.5) * 0.26),
      life: 1.25,
      gravity: -0.18,
      isSteam: true
    });
  }

  bindEvents() {
    window.addEventListener('resize', () => this.handleResize());

    // 區分「拖曳環視」與「點擊攤位」：移動小於 6px 才視為點擊進入攤位
    let downX = 0;
    let downY = 0;
    this.renderer.domElement.addEventListener('pointerdown', (e) => {
      downX = e.clientX;
      downY = e.clientY;
    });

    this.renderer.domElement.addEventListener('pointerup', (e) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.clickableMeshes, false);
      if (hits.length > 0 && hits[0].object.userData?.stallId) {
        this.onStallClicked?.(hits[0].object.userData.stallId);
      }
    });
  }

  handleResize() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    // 相機平滑過渡 / 美食特寫運鏡 / OrbitControls 自由東看西看
    if (this.heroShotTimer > 0) {
      this.heroShotTimer -= dt;
      this.camera.position.lerp(this.heroZoomPos, Math.min(1, dt * 5.2));
      this.controls.target.lerp(this.camLookAt, Math.min(1, dt * 5.5));
      if (this.heroShotTimer <= 0) {
        this.isCameraTransitioning = true;
      }
    } else if (this.isCameraTransitioning) {
      this.camera.position.lerp(this.camTargetPos, Math.min(1, dt * 4.8));
      this.controls.target.lerp(this.camLookAt, Math.min(1, dt * 5.2));
      if (
        this.camera.position.distanceTo(this.camTargetPos) < 0.08 &&
        this.controls.target.distanceTo(this.camLookAt) < 0.08
      ) {
        this.isCameraTransitioning = false;
      }
    }
    this.controls.update();

    // 燈籠微風搖曳
    this.lanterns.forEach((item) => {
      item.mesh.rotation.z = Math.sin(t * 1.8 + item.phase) * 0.1;
    });

    // 各攤位即時動態演出
    const cotton = this.stallProps.get('cotton-candy');
    if (cotton) cotton.candyGroup.rotation.y += dt * (cotton.spinning ? 10 : 1.5);

    // 糖葫蘆裹糖沾鍋動態演出
    const tanghulu = this.stallProps.get('tanghulu');
    if (tanghulu) {
      if (tanghulu.dipTimer > 0) {
        tanghulu.dipTimer -= dt;
        const p = Math.sin((tanghulu.dipTimer / 0.7) * Math.PI);
        tanghulu.skewerGroup.position.x = 0.18 - p * 0.85;
        tanghulu.skewerGroup.rotation.z = p * 0.85;
      } else {
        tanghulu.skewerGroup.position.x = 0.18;
        tanghulu.skewerGroup.rotation.z = 0;
        tanghulu.skewerGroup.rotation.y += dt * 0.8;
      }
    }

    const tako = this.stallProps.get('takoyaki');
    if (tako) {
      if (tako.flipAngle > 0) {
        const step = Math.min(tako.flipAngle, dt * 10);
        tako.flipAngle -= step;
        tako.balls.forEach(({ mesh }) => {
          mesh.rotation.x += step;
        });
      }
      if (tako.cooking && Math.random() < 0.18) {
        this.spawnSteam(this.stallWorldAnchors.get('takoyaki'), 0xfffbeb);
      }
      // 每顆章魚燒上 3 片彎曲柴魚片隨熱氣非同步輕盈舞動
      tako.bonitoGroups.forEach((b, idx) => {
        if (b.group.visible) {
          b.flakes.forEach((flake, fi) => {
            flake.rotation.z = (fi - 1) * 0.35 + Math.sin(t * 7.5 + idx + fi * 1.4) * 0.38;
            flake.rotation.x = -0.75 + Math.cos(t * 5.8 + idx + fi) * 0.22;
          });
        }
      });
    }

    const steak = this.stallProps.get('steak');
    if (steak) {
      // 牛排按下「翻面定型」時在空中優雅拋起翻轉 180° 再落回鐵板！
      if (steak.flipTimer > 0) {
        steak.flipTimer = Math.max(0, steak.flipTimer - dt);
        const progress = 1 - steak.flipTimer / 0.55;
        steak.steakMesh.position.y = steak.baseY + Math.sin(progress * Math.PI) * 0.42;
        steak.steakMesh.rotation.x = progress * Math.PI;
        if (Math.random() < 0.55) {
          this.spawnSteam(this.stallWorldAnchors.get('steak'), 0xfff7ed);
        }
      }
      if (steak.sizzling && Math.random() < 0.26) {
        this.spawnSteam(this.stallWorldAnchors.get('steak'), 0xffffff);
      }
    }

    // 陽春麵煮麵鍋常駐滾燙白煙，裝碗後也持續冒熱氣
    const noodles = this.stallProps.get('noodles');
    if (noodles && Math.random() < (noodles.boiling ? 0.3 : 0.14)) {
      this.spawnSteam(this.stallWorldAnchors.get('noodles'), 0xffffff);
    }

    // 糖葫蘆熱麥芽糖銅鍋常駐微微甜香熱氣
    if (Math.random() < 0.08) {
      this.spawnSteam(this.stallWorldAnchors.get('tanghulu'), 0xfef3c7);
    }

    const tofu = this.stallProps.get('stinky-tofu');
    if (tofu && tofu.frying && Math.random() < 0.28) {
      this.spawnSteam(this.stallWorldAnchors.get('stinky-tofu'), 0xfef08a);
    }

    const chicken = this.stallProps.get('fried-chicken');
    if (chicken && chicken.frying && Math.random() < 0.28) {
      this.spawnSteam(this.stallWorldAnchors.get('fried-chicken'), 0xfde68a);
    }

    const eggCake = this.stallProps.get('egg-cake');
    if (eggCake) {
      eggCake.lidPivot.rotation.x += (eggCake.targetLidAngle - eggCake.lidPivot.rotation.x) * Math.min(1, dt * 8);
      if (eggCake.baking && Math.random() < 0.22) {
        this.spawnSteam(this.stallWorldAnchors.get('egg-cake'), 0xfffbeb);
      }
    }

    const boba = this.stallProps.get('bubble-tea');
    if (boba && boba.shakeTimer > 0) {
      boba.shakeTimer -= dt;
      boba.cupGroup.rotation.z = Math.sin(t * 42) * 0.24;
      boba.cupGroup.position.y = 1.51 + 0.56 + Math.abs(Math.sin(t * 28)) * 0.22;
    } else if (boba) {
      boba.cupGroup.rotation.z *= 0.85;
      boba.cupGroup.position.y = 1.51 + 0.56;
    }

    // 顧客動畫
    this.customers.forEach((c) => {
      if (c.happyTimer > 0) {
        c.happyTimer -= dt;
        c.group.position.y = Math.abs(Math.sin(t * 14)) * 0.45;
      } else {
        c.group.position.y = Math.sin(t * 2.5) * 0.03;
      }
    });

    // 粒子更新
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        if (!p.isSteam && p.mesh.geometry) {
          p.mesh.geometry.dispose();
        }
        if (Array.isArray(p.mesh.material)) {
          p.mesh.material.forEach((m) => m.dispose());
        } else {
          p.mesh.material.dispose();
        }
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.isSteam) {
        p.mesh.scale.x += dt * 0.48;
        p.mesh.scale.y += dt * 0.48;
        p.mesh.material.opacity = Math.max(0, (p.life / 1.25) * 0.32);
      } else {
        p.mesh.rotation.x += dt * 6;
        p.mesh.rotation.y += dt * 5;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}
