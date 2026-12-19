/**
 * 臺灣街頭小吃 3D 遊戲系統 - 擬真 Three.js 臺灣夜市與九大互動攤位場景引擎
 * 內建程序化 PBR 紋理（柏油地、木紋、拉絲不鏽鋼、酥脆炸衣凹凸、烤牛排焦痕、條紋遮雨棚）
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { STALLS } from './stallsData.js?v=37';
import { NightMarketPhysics } from './physics.js?v=37';
import { FluidSystem } from './fluid.js?v=37';
import { TofuSurface, TofuSlice, createTofuMaterial } from './softbody.js?v=37';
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
} from './foodModels.js?v=37';

/** 從高度 Canvas 生成真實切線空間 Normal Map（提升燈光凹凸立體陰影） */
function createNormalMapFromCanvas(heightCanvas, strength = 2.2) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d');
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d');
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x, y) => {
    const cx = ((x % w) + w) % w;
    const cy = ((y % h) + h) % h;
    return src[(cy * w + cx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  const tex = new THREE.CanvasTexture(outCanvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** 生成夜市微濕柏油路面粗糙度貼圖（深色區塊為微反光水窪） */
function createWetAsphaltRoughnessTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#cfcfcf';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 28; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 16 + Math.random() * 34;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, 'rgba(38, 38, 38, 0.92)');
    grad.addColorStop(1, 'rgba(207, 207, 207, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 14);
  return tex;
}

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
  constructor(container, onStallClicked, onPropAction = null) {
    this.container = container;
    this.onStallClicked = onStallClicked;
    this.onPropAction = onPropAction;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090c18);
    this.scene.fog = new THREE.FogExp2(0x090c18, 0.017);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const aspect = width / Math.max(height, 1);
    const initialFov = aspect < 1 ? Math.min(68, 45 / Math.pow(aspect, 0.36)) : 45;

    this.camera = new THREE.PerspectiveCamera(initialFov, aspect, 0.1, 180);
    this.camera.position.set(0, 9.2, 22);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    // 自訂「臺灣夜市暖金＋霓虹暗調」PBR 環境反射貼圖，避免白色棚燈感
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    pmremGenerator.compileEquirectangularShader();
    const envScene = this.createNightMarketEnvScene();
    this.scene.environment = pmremGenerator.fromScene(envScene, 0.04).texture;
    this.scene.environmentIntensity = 0.65;
    pmremGenerator.dispose();

    // Post-Processing 後製管線：RenderPass + 柔和夜市霓虹輝光 (UnrealBloom) + OutputPass
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.32, 0.55, 0.82);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // Rapier3D (WASM) 物理引擎 + PBF MarchingCubes 連續流體系統
    this.physics = new NightMarketPhysics(this.scene);
    this.fluid = new FluidSystem(this.scene);
    this.physics.setFluidSystem(this.fluid);

    // 供真實 PBR 材質替換用參考
    this.groundMat = null;
    this.woodMaterials = [];
    this.steelMaterials = [];
    this.wallMaterials = [];

    // 共用擬真材質紋理與法線貼圖
    this.texAsphalt = createAsphaltTexture();
    this.texAsphaltRough = createWetAsphaltRoughnessTexture();
    this.texAsphaltNormal = createNormalMapFromCanvas(this.texAsphalt.image, 1.8);
    this.texAsphaltNormal.repeat.set(16, 22);
    this.texWood = createWoodTexture('#7c4a26', '#4a2912');
    this.texBarrelWood = createWoodTexture('#9a6234', '#5c3618');
    this.texSteel = createBrushedSteelTexture();
    this.texCrispyBump = createCrispyBumpTexture();
    this.texCrispyNormal = createNormalMapFromCanvas(this.texCrispyBump.image, 2.6);
    this.texSteakGrill = createSteakGrillTexture();
    this.liquidTimeUniform = { value: 0 };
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
    this.walkers = [];
    this.walkObstacles = [];
    this.lanterns = [];
    this.particles = [];
    this.clickableMeshes = [];
    this.interactiveProps = [];
    this.hoveredProp = null;
    this.activePropAnims = [];
    this.propHoverTip = document.getElementById('prop-hover-tip');
    this.signRecords = [];
    this.ambientSteamTimer = 0;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.clock = new THREE.Clock();

    this.setupLights();
    this.buildEnvironment();
    this.buildAllStalls();
    this.spawnNightMarketWalkers();
    this.initStallPhysics();
    this.bindEvents();
    this.refreshSignsWhenFontsReady();

    // 非同步載入免費 CC0 真實 HDRI 夜景、1K PBR 貼圖、真實道具 GLTF 與骨骼動畫人物 GLB
    this.loadRealTexturesAndHDRI();
    this.loadRealNightMarketProps();
    this.loadRealPeopleModels();

    this.animate();
  }

  /** 建立專屬於臺灣夜市夜景的暗調暖光環境場景（用於烘焙 PBR 金屬與油面反射） */
  createNightMarketEnvScene() {
    const env = new THREE.Scene();
    env.background = new THREE.Color(0x0b0e1a);

    const panels = [
      { pos: [0, 8, 0], size: [14, 14], rot: [Math.PI / 2, 0, 0], color: 0xffb35c, intensity: 2.2 },
      { pos: [-8, 3, 2], size: [6, 4], rot: [0, Math.PI / 2, 0], color: 0xff4757, intensity: 2.4 },
      { pos: [8, 3, -2], size: [6, 4], rot: [0, -Math.PI / 2, 0], color: 0x00d2d3, intensity: 1.8 },
      { pos: [0, 3, 9], size: [10, 3], rot: [0, Math.PI, 0], color: 0xffd28a, intensity: 1.9 }
    ];
    panels.forEach((p) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(p.size[0], p.size[1]),
        new THREE.MeshBasicMaterial({ color: p.color, side: THREE.DoubleSide })
      );
      m.position.set(...p.pos);
      m.rotation.set(...p.rot);
      env.add(m);
    });
    return env;
  }

  /** 共用動態沸騰液體 Shader（用於油鍋、麥芽糖漿與滾燙高湯） */
  applyBoilingLiquidShader(mat, speed = 5.0, amp = 0.008) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uLiquidTime = this.liquidTimeUniform;
      shader.vertexShader = 'uniform float uLiquidTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
          #include <begin_vertex>
          transformed.z += sin(position.x * 16.0 + uLiquidTime * ${speed.toFixed(1)}) * ${amp.toFixed(4)}
                         + cos(position.y * 18.0 - uLiquidTime * ${(speed * 0.85).toFixed(1)}) * ${amp.toFixed(4)};
        `
      );
    };
    return mat;
  }

  /** 為牛排、臭豆腐、香雞排、章魚燒註冊真實 3D 剛體與檯面碰撞 */
  initStallPhysics() {
    const steakProps = this.stallProps.get('steak');
    const steakGroup = this.stallGroups.get('steak');
    const steakAnchor = this.stallWorldAnchors.get('steak');
    if (steakProps && steakGroup && steakAnchor) {
      this.physics.addStallCounterCollider(steakAnchor, 1.51 + 0.17, 1.25, 0.85);
      this.physics.registerFood('steak', steakProps.steakMesh, steakGroup, steakAnchor, {
        halfExtents: { x: 0.34, y: 0.06, z: 0.24 },
        mass: 0.55,
        restLocalPos: { x: -0.32, y: 1.51 + 0.24, z: 0.1 }
      });
      this.physics.registerFood('steak-egg', steakProps.eggGroup, steakGroup, steakAnchor, {
        halfExtents: { x: 0.16, y: 0.03, z: 0.16 },
        mass: 0.35,
        restLocalPos: { x: 0.45, y: 1.51 + 0.20, z: -0.3 }
      });
    }

    const tofuProps = this.stallProps.get('stinky-tofu');
    const tofuGroup = this.stallGroups.get('stinky-tofu');
    const tofuAnchor = this.stallWorldAnchors.get('stinky-tofu');
    if (tofuProps && tofuGroup && tofuAnchor) {
      this.physics.addStallCounterCollider(tofuAnchor, 1.51 + 0.06, 1.25, 0.72);
      this.physics.registerFood('stinky-tofu', tofuProps.tofuGroup, tofuGroup, tofuAnchor, {
        halfExtents: { x: 0.3, y: 0.08, z: 0.24 },
        mass: 0.4,
        restLocalPos: { x: 0.65, y: 1.51 + 0.14, z: 0.14 }
      });
    }

    const chickenProps = this.stallProps.get('fried-chicken');
    const chickenGroup = this.stallProps.get('fried-chicken') ? this.stallGroups.get('fried-chicken') : null;
    const chickenAnchor = this.stallWorldAnchors.get('fried-chicken');
    if (chickenProps && chickenGroup && chickenAnchor) {
      this.physics.addStallCounterCollider(chickenAnchor, 1.51 + 0.06, 1.25, 0.72);
      this.physics.registerFood('fried-chicken', chickenProps.chickenGroup, chickenGroup, chickenAnchor, {
        halfExtents: { x: 0.34, y: 0.07, z: 0.24 },
        mass: 0.48,
        restLocalPos: { x: 0.85, y: 1.51 + 0.15, z: 0.14 }
      });
    }

    const takoProps = this.stallProps.get('takoyaki');
    const takoGroup = this.stallGroups.get('takoyaki');
    const takoAnchor = this.stallWorldAnchors.get('takoyaki');
    if (takoProps && takoGroup && takoAnchor) {
      this.physics.addStallCounterCollider(takoAnchor, 1.51 + 0.22, 1.15, 0.75);
      takoProps.balls.forEach((b, idx) => {
        this.physics.registerFood(`takoyaki-${idx}`, b.mesh, takoGroup, takoAnchor, {
          radius: 0.14,
          mass: 0.22,
          restLocalPos: { x: b.baseX, y: 1.51 + 0.35, z: b.baseZ }
        });
      });
    }

    ['noodles', 'tofu-pudding', 'egg-cake', 'bubble-tea'].forEach((id) => {
      const anchor = this.stallWorldAnchors.get(id);
      if (anchor) {
        this.physics.addStallCounterCollider(anchor, 1.51 + 0.08, 1.25, 0.75);
      }
    });

    // 為碗與飲料杯註冊真實圓柱容器碰撞，讓流體留在碗/杯內形成液面
    const noodleAnchor = this.stallWorldAnchors.get('noodles');
    if (noodleAnchor) {
      this.fluid.addBowl({ x: noodleAnchor.x + 0.72, y: 1.51 + 0.14, z: noodleAnchor.z + 0.16, radius: 0.38, depth: 0.28 });
    }
    const puddingAnchor = this.stallWorldAnchors.get('tofu-pudding');
    if (puddingAnchor) {
      this.fluid.addBowl({ x: puddingAnchor.x + 0.7, y: 1.51 + 0.14, z: puddingAnchor.z + 0.16, radius: 0.38, depth: 0.28 });
    }
    const bobaAnchor = this.stallWorldAnchors.get('bubble-tea');
    if (bobaAnchor) {
      this.fluid.addBowl({ x: bobaAnchor.x, y: 1.51 + 0.14, z: bobaAnchor.z + 0.15, radius: 0.21, depth: 0.52 });
    }
  }

  /** 非同步載入真實 CC0 夜景 HDRI 與 Poly Haven 1K PBR 材質貼圖 */
  loadRealTexturesAndHDRI() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();

    new RGBELoader().load(
      'assets/hdri/night_street_1k.hdr',
      (hdrTex) => {
        hdrTex.mapping = THREE.EquirectangularReflectionMapping;
        this.scene.environment = pmrem.fromEquirectangular(hdrTex).texture;
        this.scene.environmentIntensity = 0.72;
        hdrTex.dispose();
        pmrem.dispose();
      },
      undefined,
      () => pmrem.dispose()
    );

    const texLoader = new THREE.TextureLoader();
    const loadPBRSet = (folder, repX, repY, onLoaded) => {
      const cfg = (t, isSRGB = false) => {
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(repX, repY);
        if (isSRGB) t.colorSpace = THREE.SRGBColorSpace;
        return t;
      };
      const map = cfg(texLoader.load(`assets/textures/${folder}/diff.jpg`), true);
      const normalMap = cfg(texLoader.load(`assets/textures/${folder}/nor_gl.jpg`));
      const roughnessMap = cfg(texLoader.load(`assets/textures/${folder}/rough.jpg`));
      const aoMap = cfg(texLoader.load(`assets/textures/${folder}/ao.jpg`));
      onLoaded({ map, normalMap, roughnessMap, aoMap });
    };

    if (this.groundMat) {
      loadPBRSet('asphalt', 14, 18, ({ map, normalMap, roughnessMap, aoMap }) => {
        this.groundMat.map = map;
        this.groundMat.normalMap = normalMap;
        this.groundMat.roughnessMap = roughnessMap;
        this.groundMat.aoMap = aoMap;
        this.groundMat.roughness = 0.78;
        this.groundMat.needsUpdate = true;
      });
    }

    loadPBRSet('wood', 2, 2, ({ map, normalMap, roughnessMap }) => {
      this.woodMaterials.forEach((m) => {
        m.map = map;
        m.normalMap = normalMap;
        m.roughnessMap = roughnessMap;
        m.needsUpdate = true;
      });
    });

    loadPBRSet('metal', 2, 2, ({ map, normalMap, roughnessMap }) => {
      this.steelMaterials.forEach((m) => {
        m.map = map;
        m.normalMap = normalMap;
        m.roughnessMap = roughnessMap;
        m.needsUpdate = true;
      });
    });

    loadPBRSet('tiles', 3, 4, ({ map, normalMap, roughnessMap }) => {
      this.wallMaterials.forEach((m) => {
        m.map = map;
        m.normalMap = normalMap;
        m.roughnessMap = roughnessMap;
        m.needsUpdate = true;
      });
    });
  }

  /** 非同步載入真實 CC0 夜市道具（瓦斯桶、塑膠籃、椅凳、路燈、砧板） */
  loadRealNightMarketProps() {
    const loader = new GLTFLoader();
    const placeNormalized = (url, targetHeight, instances) => {
      loader.load(url, (gltf) => {
        const template = gltf.scene;
        const box = new THREE.Box3().setFromObject(template);
        const size = new THREE.Vector3();
        box.getSize(size);
        const scale = size.y > 0.001 ? targetHeight / size.y : 1;

        instances.forEach(({ pos, rotY = 0 }) => {
          const clone = template.clone(true);
          clone.scale.setScalar(scale);
          clone.position.set(pos[0], pos[1], pos[2]);
          clone.rotation.y = rotY;
          clone.traverse((c) => {
            if (c.isMesh) {
              c.castShadow = true;
              c.receiveShadow = true;
            }
          });
          this.scene.add(clone);
        });
      });
    };

    // 1. 瓦斯桶放在熱食攤位旁邊（對齊 1.55x 攤車比例尺）
    const gasSpots = ['steak', 'noodles', 'stinky-tofu', 'fried-chicken', 'takoyaki']
      .map((id) => this.stallWorldAnchors.get(id))
      .filter(Boolean)
      .map((a) => ({ pos: [a.x + (a.x < 0 ? -1.85 : 1.85), 0, a.z + 0.4], rotY: Math.random() * Math.PI }));
    placeNormalized('assets/models/propane_tank/propane_tank.gltf', 1.05, gasSpots);

    // 2. 塑膠籃與折疊椅凳擺放於攤位旁
    const crateSpots = ['noodles', 'tofu-pudding', 'tanghulu']
      .map((id) => this.stallWorldAnchors.get(id))
      .filter(Boolean)
      .map((a) => ({ pos: [a.x + (a.x < 0 ? -1.75 : 1.75), 0, a.z - 0.5], rotY: 0.3 }));
    placeNormalized('assets/models/plastic_crate_01/plastic_crate_01.gltf', 0.52, crateSpots);

    const chairSpots = ['steak', 'noodles', 'tofu-pudding']
      .map((id) => this.stallWorldAnchors.get(id))
      .filter(Boolean)
      .map((a) => ({ pos: [a.x + (a.x < 0 ? 1.92 : -1.92), 0, a.z + 1.15], rotY: a.x < 0 ? -0.4 : 0.4 }));
    placeNormalized('assets/models/plastic_monobloc_chair_01/plastic_monobloc_chair_01.gltf', 1.24, chairSpots);

    const stoolSpots = ['stinky-tofu', 'takoyaki', 'bubble-tea']
      .map((id) => this.stallWorldAnchors.get(id))
      .filter(Boolean)
      .map((a) => ({ pos: [a.x + (a.x < 0 ? 1.88 : -1.88), 0, a.z + 0.95], rotY: 0 }));
    placeNormalized('assets/models/metal_stool_01/metal_stool_01.gltf', 0.72, stoolSpots);

    // 3. 夜市大道兩側歐式/復古路燈（擺於攤位之間的縫隙，不擋住任何攤位鏡頭視線）
    const lampSpots = [
      { pos: [-4.5, 0, 4.6], rotY: Math.PI / 2 },
      { pos: [4.5, 0, -1.2], rotY: -Math.PI / 2 },
      { pos: [-4.5, 0, -7.0], rotY: Math.PI / 2 },
      { pos: [4.5, 0, -12.8], rotY: -Math.PI / 2 }
    ];
    lampSpots.forEach((l) => this.walkObstacles.push({ x: l.pos[0], z: l.pos[2], r: 0.65 }));
    placeNormalized('assets/models/street_lamp_01/street_lamp_01.gltf', 5.4, lampSpots);

    // 4. 木砧板擺放在雞排攤切塊區（避開瀝油盤與油鍋，完整獨立）
    const chickenGroup = this.stallGroups.get('fried-chicken');
    if (chickenGroup) {
      loader.load('assets/models/wooden_cutting_board/wooden_cutting_board.gltf', (gltf) => {
        const board = gltf.scene;
        const box = new THREE.Box3().setFromObject(board);
        const size = new THREE.Vector3();
        box.getSize(size);
        const s = size.x > 0.001 ? 0.42 / size.x : 1;
        board.scale.setScalar(s);
        board.position.set(0.7, 1.515, -0.58);
        board.traverse((c) => {
          if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; }
        });
        chickenGroup.add(board);
      });
    }
  }

  /** 非同步載入 8 款 Quaternius 骨骼蒙皮真人模型，替換現有顧客與逛街行人 */
  loadRealPeopleModels() {
    const loader = new GLTFLoader();
    const files = [
      'assets/people/men_Casual.glb',
      'assets/people/men_Casual2.glb',
      'assets/people/men_Suit.glb',
      'assets/people/men_Worker.glb',
      'assets/people/men_Farmer.glb',
      'assets/people/women_Casual.glb',
      'assets/people/women_Suit.glb',
      'assets/people/women_Worker.glb'
    ];

    const templates = [];
    let loaded = 0;

    const extractBones = (root) => {
      const savedRot = root.rotation.clone();
      root.rotation.set(0, 0, 0);
      root.updateMatrixWorld(true);
      const rootWorldQuatInv = new THREE.Quaternion();
      root.getWorldQuaternion(rootWorldQuatInv).invert();

      const map = {};
      root.traverse((obj) => {
        if (obj.isBone || obj.type === 'Bone') {
          const parentModelQuat = new THREE.Quaternion();
          if (obj.parent) {
            obj.parent.getWorldQuaternion(parentModelQuat);
            parentModelQuat.premultiply(rootWorldQuatInv);
          }
          obj.userData.restQuat = obj.quaternion.clone();
          obj.userData.parentInvQuat = parentModelQuat.clone().invert();
          map[obj.name] = obj;
          map[obj.name.replace(/[._]/g, '')] = obj;
        }
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      root.rotation.copy(savedRot);
      return map;
    };

    const setBoneModelAngles = (bone, rotX = 0, rotY = 0, rotZ = 0) => {
      if (!bone || !bone.userData.restQuat || !bone.userData.parentInvQuat) return;
      const pInv = bone.userData.parentInvQuat;
      const qTotal = new THREE.Quaternion();
      if (rotZ !== 0) {
        const axZ = new THREE.Vector3(0, 0, 1).applyQuaternion(pInv).normalize();
        qTotal.multiply(new THREE.Quaternion().setFromAxisAngle(axZ, rotZ));
      }
      if (rotY !== 0) {
        const axY = new THREE.Vector3(0, 1, 0).applyQuaternion(pInv).normalize();
        qTotal.multiply(new THREE.Quaternion().setFromAxisAngle(axY, rotY));
      }
      if (rotX !== 0) {
        const axX = new THREE.Vector3(1, 0, 0).applyQuaternion(pInv).normalize();
        qTotal.multiply(new THREE.Quaternion().setFromAxisAngle(axX, rotX));
      }
      bone.quaternion.copy(qTotal).multiply(bone.userData.restQuat);
    };

    this.setBoneModelAngles = setBoneModelAngles;

    const setInitialStandPose = (bones) => {
      setBoneModelAngles(bones.UpperArmL || bones['UpperArm.L'], 0.08, 0, -1.25);
      setBoneModelAngles(bones.UpperArmR || bones['UpperArm.R'], 0.08, 0, 1.25);
      setBoneModelAngles(bones.LowerArmL || bones['LowerArm.L'], -0.22, 0, 0);
      setBoneModelAngles(bones.LowerArmR || bones['LowerArm.R'], -0.22, 0, 0);
    };

    const applyTemplates = () => {
      if (templates.length === 0) return;

      let idx = 0;
      this.customers.forEach((c) => {
        const tpl = templates[idx % templates.length];
        idx += 1;
        const clone = SkeletonUtils.clone(tpl.scene);
        clone.scale.setScalar(tpl.scale);
        clone.position.copy(c.group.position);
        clone.rotation.copy(c.group.rotation);
        const parent = c.group.parent || this.scene;
        parent.remove(c.group);
        parent.add(clone);
        c.group = clone;
        c.bones = extractBones(clone);
        setInitialStandPose(c.bones);
      });

      this.walkers.forEach((w) => {
        const tpl = templates[idx % templates.length];
        idx += 1;
        const clone = SkeletonUtils.clone(tpl.scene);
        clone.scale.setScalar(tpl.scale);
        clone.position.copy(w.group.position);
        clone.rotation.copy(w.group.rotation);
        this.scene.remove(w.group);
        this.scene.add(clone);
        w.group = clone;
        w.bones = extractBones(clone);
        setInitialStandPose(w.bones);
      });
    };

    files.forEach((url) => {
      loader.load(
        url,
        (gltf) => {
          const box = new THREE.Box3().setFromObject(gltf.scene);
          const size = new THREE.Vector3();
          box.getSize(size);
          // 攤車桌面高度為 1.51m（真實約 0.95m），統一以 2.48m 對應 1.55x 真實世界比例尺
          const scale = size.y > 0.1 ? 2.48 / size.y : 1;
          templates.push({ scene: gltf.scene, scale });
          loaded += 1;
          if (loaded === files.length) applyTemplates();
        },
        undefined,
        () => {
          loaded += 1;
          if (loaded === files.length) applyTemplates();
        }
      );
    });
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
    dirLight.shadow.radius = 2.8;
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

  /** 建立擬真臺灣夜市美食大道（雙側騎樓、微濕柏油反光道路、紅燈籠牌樓） */
  buildEnvironment() {
    // 擬真雨後微濕夜市柏油街道（含 Normal Map 與粗糙度水窪反光）
    this.groundMat = new THREE.MeshStandardMaterial({
      map: this.texAsphalt,
      normalMap: this.texAsphaltNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: this.texAsphaltRough,
      roughness: 0.72,
      metalness: 0.16
    });
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 95),
      this.groundMat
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
    const bldgMat = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.88 });
    this.wallMaterials.push(bldgMat);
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

    // 臺灣夜市靈魂場景道具：靠兩側騎樓邊擺放折疊圓桌與紅色塑膠凳（留出中央寬敞步行大道）
    const stoolMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42 });
    const tableTopMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 });
    [
      { x: -3.05, z: -2.5 },
      { x: 3.05, z: -11.5 }
    ].forEach(({ x: tx, z: tz }) => {
      const tableGroup = new THREE.Group();
      tableGroup.position.set(tx, 0, tz);
      this.walkObstacles.push({ x: tx, z: tz, r: 1.5 });

      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.06, 20), tableTopMat);
      top.position.y = 0.78;
      top.castShadow = true;
      top.receiveShadow = true;
      tableGroup.add(top);

      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.76, 8), legMat);
      stand.position.y = 0.38;
      tableGroup.add(stand);

      // 四張臺灣經典紅色塑膠凳
      [
        [1.08, 0],
        [-1.08, 0],
        [0, 1.08],
        [0, -1.08]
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

      // 發光中文大招牌（紅底金字與黃底紅字交錯）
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

      // 攤位前飾板也貼上專屬大招牌（面向街道顧客與全景）
      const apron = new THREE.Mesh(new THREE.BoxGeometry(4.05, 0.92, 0.08), signMat);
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
        new THREE.CylinderGeometry(0.055, 0.06, 0.24, 10),
        new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.25, clearcoat: 0.6 })
      );
      bottleRed.position.set(-1.96, 1.63, 0.94);
      const bottleWhite = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.06, 0.24, 10),
        new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.25, clearcoat: 0.6 })
      );
      bottleWhite.position.set(-1.82, 1.63, 0.96);
      const cupHolder = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.065, 0.22, 10),
        new THREE.MeshStandardMaterial({ map: this.texSteel, metalness: 0.75, roughness: 0.25 })
      );
      cupHolder.position.set(1.78, 1.62, 0.82);
      group.add(bottleRed, bottleWhite, cupHolder);

      // 建立該攤位專屬擬真 3D 料理器具與食材
      const props = this.buildStallSpecificProps(stall.id, group);
      this.stallProps.set(stall.id, props);

      // 建立該攤位桌面上的真實可點擊 3D 素材（罐子、水果盤、醬料瓶、配料盆、茶桶）
      this.buildTabletopInteractiveProps(stall.id, group, 1.51, props);

      // 在每個攤位前方與顧客位置加入避障半徑，避免行人穿過攤車或顧客
      const facingSign = x < 0 ? 1 : -1;
      this.walkObstacles.push({ x: x + facingSign * 1.4, z, r: 1.65 });

      // 在攤位前方建立 3D 顧客（面對攤位站在顧客側，讓老闆對面能清楚看見）
      const customer = this.createCustomerMesh(index);
      customer.position.set(0.55, 0, 2.05);
      customer.rotation.y = Math.PI * 0.96;
      group.add(customer);
      this.customers.set(stall.id, { group: customer, happyTimer: 0 });

      this.scene.add(group);
      this.stallGroups.set(stall.id, group);

      // 老闆內側視角：站在攤車後方往料理檯面與對面夜市街道／客人方向看出去
      const forward = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
      const isBowlStall = stall.id === 'noodles' || stall.id === 'tofu-pudding';
      const camPos = new THREE.Vector3(x, isBowlStall ? 3.25 : 3.08, z).addScaledVector(forward, -2.65);
      const lookPos = new THREE.Vector3(x, 1.62, z).addScaledVector(forward, 0.45);
      this.stallCameraGoals.set(stall.id, { camPos, lookPos });
      this.stallWorldAnchors.set(stall.id, new THREE.Vector3(x, 1.75, z));
    });
  }

  /** 在夜市大道生成 14 位會自由逛街走來走去的真人顧客 */
  spawnNightMarketWalkers() {
    for (let i = 0; i < 14; i++) {
      const mesh = this.createCustomerMesh(i + 12, { isWalker: true });
      const startX = (Math.random() - 0.5) * 6.0;
      const startZ = -15 + Math.random() * 28;
      mesh.position.set(startX, 0, startZ);
      this.scene.add(mesh);

      this.walkers.push({
        group: mesh,
        targetX: (Math.random() - 0.5) * 6.2,
        targetZ: -15 + Math.random() * 28,
        speed: 1.15 + Math.random() * 0.65,
        pauseTimer: Math.random() * 1.5,
        walkPhase: Math.random() * Math.PI * 2
      });
    }
  }

  /** 建立寫實真人比例（頭身比約 1:6.8）與可擺動四肢關節的 3D 夜市人物 */
  createCustomerMesh(seed, { isWalker = false } = {}) {
    const shirtColors = [0x2563eb, 0xe11d48, 0x059669, 0xd97706, 0x7c3aed, 0x0f766e, 0x334155, 0xc2410c, 0xbe185d];
    const pantsColors = [0x1e293b, 0x334155, 0x292524, 0x1e3a5f, 0x3f3f46];
    const skinTones = [0xf5cbb0, 0xf1c29b, 0xe5b085, 0xf7d5ba];
    const hairColors = [0x181412, 0x2c221e, 0x3b281d, 0x111827];

    const shirtColor = shirtColors[seed % shirtColors.length];
    const pantsColor = pantsColors[seed % pantsColors.length];
    const skinColor = skinTones[seed % skinTones.length];
    const hairColor = hairColors[seed % hairColors.length];

    const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.56, metalness: 0.02 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.78 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.86 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
    const soleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.72 });

    const group = new THREE.Group();

    // 髖關節樞軸＋雙腳與休閒球鞋（真人腿長比例）
    const makeLegPivot = (lx) => {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 0.82, 0);

      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.58, 6, 12), pantsMat);
      leg.position.y = -0.34;
      leg.castShadow = true;
      pivot.add(leg);

      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.075, 0.22), shoeMat);
      shoe.position.set(0, -0.76, 0.035);
      shoe.castShadow = true;
      pivot.add(shoe);

      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.136, 0.022, 0.23), soleMat);
      sole.position.set(0, -0.805, 0.035);
      pivot.add(sole);
      return pivot;
    };

    const leftLegPivot = makeLegPivot(-0.11);
    const rightLegPivot = makeLegPivot(0.11);
    leftLegPivot.name = 'leftLegPivot';
    rightLegPivot.name = 'rightLegPivot';
    group.add(leftLegPivot, rightLegPivot);

    // 軀幹與肩線（修長真人比例）
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.18, 0.58, 16), shirtMat);
    torso.scale.set(1.18, 1, 0.72);
    torso.position.y = 1.12;
    torso.castShadow = true;
    group.add(torso);

    // 領口細節
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.02, 8, 16), shirtMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 1.41, 0.01);
    group.add(collar);

    // 肩關節樞軸＋雙臂與手掌
    [-1, 1].forEach((side) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.26, 1.36, 0);
      armPivot.name = side < 0 ? 'leftArmPivot' : 'rightArmPivot';

      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.06, 0.20, 12), shirtMat);
      sleeve.position.y = -0.10;
      sleeve.castShadow = true;
      armPivot.add(sleeve);

      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.28, 6, 10), skinMat);
      forearm.position.y = -0.32;
      forearm.castShadow = true;
      armPivot.add(forearm);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), skinMat);
      hand.position.y = -0.49;
      armPivot.add(hand);

      // 非行人或部分行人右手拿手機逛夜市
      if (!isWalker && side === 1 && seed % 2 === 0) {
        armPivot.rotation.x = -0.55;
        armPivot.rotation.z = -0.1;
        const phone = new THREE.Mesh(
          new THREE.BoxGeometry(0.065, 0.12, 0.012),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.6, emissive: 0x38bdf8, emissiveIntensity: 0.25 })
        );
        phone.position.set(-0.02, -0.49, 0.055);
        phone.rotation.x = -0.4;
        armPivot.add(phone);
      } else {
        armPivot.rotation.z = side * 0.06;
      }

      group.add(armPivot);
    });

    // 斜背包背帶（奇數顧客）
    if (seed % 2 === 1) {
      const strap = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.60, 0.30),
        new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.85 })
      );
      strap.position.set(0, 1.12, 0);
      strap.rotation.z = 0.52;
      group.add(strap);
    }

    // 頸部與頭部群組（真人頭身比：頭部精巧立體）
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 12), skinMat);
    neck.position.y = 1.46;
    group.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.65, 0);
    headGroup.name = 'customerHead';

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 22, 18), skinMat);
    head.scale.set(0.90, 1.08, 0.94);
    head.castShadow = true;
    headGroup.add(head);

    // 雙耳
    [-0.148, 0.148].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), skinMat);
      ear.scale.set(0.55, 1.1, 0.8);
      ear.position.set(ex, -0.01, -0.01);
      headGroup.add(ear);
    });

    // 鼻子
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.045, 8), skinMat);
    nose.rotation.x = Math.PI * 0.42;
    nose.position.set(0, -0.015, 0.158);
    headGroup.add(nose);

    // 五官：眼白、黑眼珠、眉毛、微笑嘴
    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.15, metalness: 0.1 });
    [-0.055, 0.055].forEach((ex) => {
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.021, 12, 10), eyeWhiteMat);
      eyeW.scale.set(1.1, 0.85, 0.55);
      eyeW.position.set(ex, 0.02, 0.142);
      headGroup.add(eyeW);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), pupilMat);
      pupil.scale.set(1, 1, 0.6);
      pupil.position.set(ex, 0.02, 0.151);
      headGroup.add(pupil);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.01, 0.012), hairMat);
      brow.position.set(ex, 0.054, 0.145);
      brow.rotation.z = ex < 0 ? 0.06 : -0.06;
      headGroup.add(brow);
    });

    // 微笑嘴唇
    const mouth = new THREE.Mesh(
      new THREE.TorusGeometry(0.028, 0.007, 6, 12, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xc2635b, roughness: 0.55 })
    );
    mouth.rotation.x = Math.PI;
    mouth.position.set(0, -0.058, 0.142);
    headGroup.add(mouth);

    // 多樣化髮型與配件
    const hairTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.175, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    hairTop.scale.set(0.92, 1.06, 0.96);
    hairTop.position.y = 0.02;
    headGroup.add(hairTop);

    const hairBack = new THREE.Mesh(
      new THREE.SphereGeometry(0.165, 16, 12, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.45),
      hairMat
    );
    hairBack.position.set(0, 0.008, -0.026);
    headGroup.add(hairBack);

    if (seed % 3 === 1) {
      const ponytail = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.18, 6, 10), hairMat);
      ponytail.position.set(0, -0.04, -0.185);
      ponytail.rotation.x = 0.45;
      headGroup.add(ponytail);
    } else if (seed % 3 === 2) {
      const capMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.75 });
      const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.182, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), capMat);
      capDome.position.y = 0.032;
      headGroup.add(capDome);

      const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.014, 16, 1, false, -0.7, 1.4), capMat);
      capBrim.position.set(0, 0.058, 0.095);
      capBrim.rotation.x = 0.15;
      headGroup.add(capBrim);
    }

    if (seed % 4 === 0) {
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3, metalness: 0.4 });
      [-0.055, 0.055].forEach((ex) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.006, 6, 16), frameMat);
        rim.position.set(ex, 0.02, 0.157);
        headGroup.add(rim);
      });
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.007, 0.007), frameMat);
      bridge.position.set(0, 0.022, 0.16);
      headGroup.add(bridge);
    }

    group.add(headGroup);
    return group;
  }

  /** 建構九大攤位專屬擬真 3D 料理臺與食材模型 */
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

      // 倒入糖粉後，盆子中央出現的彩色糖粉堆
      const powderPileMat = new THREE.MeshStandardMaterial({ color: 0xff69b4, roughness: 0.95 });
      const sugarPowderGroup = new THREE.Group();
      sugarPowderGroup.position.set(0, yTop + 0.08, 0.08);
      const powderRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 8, 24), powderPileMat);
      powderRing.rotation.x = Math.PI / 2;
      powderRing.scale.set(1, 1, 0.45);
      sugarPowderGroup.add(powderRing);
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const grain = new THREE.Mesh(new THREE.DodecahedronGeometry(0.032, 0), powderPileMat);
        grain.position.set(Math.cos(ang) * (0.24 + (i % 3) * 0.06), 0.025, Math.sin(ang) * (0.24 + (i % 3) * 0.06));
        sugarPowderGroup.add(grain);
      }
      sugarPowderGroup.visible = false;
      parent.add(sugarPowderGroup);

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

      return { candyGroup, cloudGroup, cloudMat, sugarPowderGroup, powderPileMat, spinning: false };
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

      // 鍋內琥珀金黃滾燙麥芽糖漿＋氣泡波動
      const syrupMat = this.applyBoilingLiquidShader(
        new THREE.MeshPhysicalMaterial({
          color: 0xd97706,
          roughness: 0.05,
          clearcoat: 1.0,
          emissive: 0x92400e,
          emissiveIntensity: 0.32
        }),
        3.6,
        0.005
      );
      const syrup = new THREE.Mesh(new THREE.CircleGeometry(0.505, 32), syrupMat);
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

      // 右後方傳統臺灣紅布糖葫蘆展示插架（3 枝樣品真正插在桶子正中央）
      const standBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.26, 0.42, 18),
        new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.78 })
      );
      standBase.position.set(1.45, yTop + 0.21, -0.42);
      parent.add(standBase);

      [
        [-0.07, 0.14, 'strawberry'],
        [0.07, -0.12, 'tomato'],
        [0.0, 0.02, 'grape']
      ].forEach(([dx, rotZ, fid]) => {
        const sample = new THREE.Group();
        const sStick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.92, 6), new THREE.MeshStandardMaterial({ color: 0xe6c28b }));
        sample.add(sStick);
        for (let k = 0; k < 2; k++) {
          const sf = createDetailedFruitMesh(fid);
          sf.group.scale.setScalar(0.62);
          sf.group.position.y = 0.12 + k * 0.24;
          sf.glazeGroup.visible = true;
          sample.add(sf.group);
        }
        sample.position.set(1.45 + dx * 0.7, yTop + 0.54, -0.42);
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
      return { skewerGroup, fruitSlots, dipTimer: 0, wasGlazed: false, chillTimer: 0, wasChilled: false };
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
            normalMap: this.texCrispyNormal,
            normalScale: new THREE.Vector2(0.8, 0.8),
            bumpMap: this.texCrispyBump,
            bumpScale: 0.032
          });
          const ball = new THREE.Mesh(new THREE.SphereGeometry(0.195, 20, 18), ballMat);
          ball.position.set(bx, yTop + 0.33, bz);
          ball.visible = false;
          parent.add(ball);
          balls.push({ mesh: ball, mat: ballMat, baseX: bx, baseZ: bz });

          // 粉紅章魚腳丁＋翠綠高麗菜碎＋鮮紅紅薑末（以相對座標生成，每幀自動跟隨丸子）
          const bitGroup = new THREE.Group();
          const octo = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.05, 0.065, 10), octoMat);
          octo.position.set(0, 0, 0);
          octo.rotation.set(0.3, c * 0.8, 0.2);
          const cab = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.055), cabMat);
          cab.position.set(0.065, -0.01, -0.045);
          const ginger = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.02, 0.028), gingerMat);
          ginger.position.set(-0.065, -0.01, 0.045);
          bitGroup.add(octo, cab, ginger);
          bitGroup.position.set(bx, yTop + 0.49, bz);
          bitGroup.visible = false;
          parent.add(bitGroup);
          octoBits.push(bitGroup);

          const sauceMat = new THREE.MeshPhysicalMaterial({ color: 0x7c2d12, roughness: 0.1, clearcoat: 0.96 });
          const sauceCap = new THREE.Mesh(
            new THREE.SphereGeometry(0.204, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.44),
            sauceMat
          );
          sauceCap.position.set(bx, yTop + 0.34, bz);
          sauceCap.visible = false;
          parent.add(sauceCap);
          sauces.push({ mesh: sauceCap, mat: sauceMat });

          // 真正 3D 擠出的平滑波浪美乃滋細線（以局部座標生成，每幀貼合丸子頂端）
          const mGroup = createZigzagMayoMesh(0, 0, 0);
          mGroup.position.set(bx, yTop + 0.525, bz);
          mGroup.visible = false;
          parent.add(mGroup);
          mayoLines.push(mGroup);

          // 3 片自然彎曲薄脆舞動柴魚片＋細密翠綠海苔粉
          const bonito = createCurledBonitoAndSeaweed();
          bonito.group.position.set(bx, yTop + 0.54, bz);
          bonito.group.visible = false;
          parent.add(bonito.group);
          bonitoGroups.push(bonito);
        }
      }

      // 烤盤左側真正中空斜邊展開的經典木船盒（舟皿）＋竹籤
      const boat = createHollowTakoyakiBoat(this.texWood);
      boat.scale.setScalar(0.84);
      boat.position.set(1.24, yTop + 0.01, 0.25);
      boat.rotation.y = -0.18;
      parent.add(boat);

      return { tools, balls, octoBits, sauces, mayoLines, bonitoGroups, flipAngle: 0, cooking: false, batterFill: 0 };
    }

    // 4. 經典夜市牛排
    if (stallId === 'steak') {
      const woodTray = new THREE.Mesh(
        new THREE.BoxGeometry(2.48, 0.08, 1.76),
        new THREE.MeshStandardMaterial({ map: this.texWood, roughness: 0.72 })
      );
      woodTray.position.set(0, yTop + 0.04, 0.12);
      parent.add(woodTray);

      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(1.12, 1.02, 0.1, 28),
        new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.48, metalness: 0.78 })
      );
      plate.scale.set(1.0, 1, 0.74);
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
      bowlGroup.position.set(0.72, yTop + 0.20, 0.16);
      bowlGroup.scale.setScalar(0.78);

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

      // 金黃清澈大骨高湯（動態微波動＋半透明可見下方麵條）
      const brothMat = this.applyBoilingLiquidShader(
        new THREE.MeshPhysicalMaterial({ color: 0xc27803, transparent: true, opacity: 0.74, roughness: 0.05, clearcoat: 1.0 }),
        4.0,
        0.004
      );
      const broth = new THREE.Mesh(new THREE.CircleGeometry(0.495, 32), brothMat);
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
      // 真正中空不鏽鋼高溫油鍋（底板 + 四周鍋壁，徹底避免油面與實心方塊 Z-fighting 破圖）
      const fryerMat = new THREE.MeshStandardMaterial({ map: this.texSteel, metalness: 0.82, roughness: 0.22 });
      const fryerGroup = new THREE.Group();
      fryerGroup.position.set(-0.82, yTop, 0.08);
      const fryerBottom = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.06, 1.15), fryerMat);
      fryerBottom.position.y = 0.03;
      fryerGroup.add(fryerBottom);
      [
        [0, 0.21, 0.545, 1.38, 0.42, 0.06],
        [0, 0.21, -0.545, 1.38, 0.42, 0.06],
        [0.66, 0.21, 0, 0.06, 0.42, 1.03],
        [-0.66, 0.21, 0, 0.06, 0.42, 1.03]
      ].forEach(([wx, wy, wz, ww, wh, wd]) => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, wd), fryerMat);
        wall.position.set(wx, wy, wz);
        fryerGroup.add(wall);
      });
      parent.add(fryerGroup);

      const hotOilMat = this.applyBoilingLiquidShader(
        new THREE.MeshPhysicalMaterial({
          color: 0xf59e0b,
          roughness: 0.06,
          clearcoat: 1.0,
          emissive: 0x78350f,
          emissiveIntensity: 0.25
        }),
        5.2,
        0.008
      );
      const hotOil = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 1.02, 24, 20), hotOilMat);
      hotOil.rotation.x = -Math.PI / 2;
      hotOil.position.set(-0.82, yTop + 0.34, 0.08);
      parent.add(hotOil);

      // 不鏽鋼細網炸籃與斜放紅色長柄（可見可點擊，用於撈起臭豆腐裝盤）
      const tofuScoopGroup = new THREE.Group();
      const fryBasket = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 0.18, 0.88),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, wireframe: true })
      );
      fryBasket.position.set(0, 0.09, 0);
      const basketHandle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.52, 8),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 })
      );
      basketHandle.rotation.z = Math.PI * 0.42;
      basketHandle.position.set(-0.76, 0.18, 0);
      const basketHit = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 0.34, 0.94),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      basketHit.position.set(0, 0.12, 0);
      tofuScoopGroup.add(fryBasket, basketHandle, basketHit);
      tofuScoopGroup.position.set(-0.82, yTop + 0.3, 0.08);
      parent.add(tofuScoopGroup);

      // 經典淺藍餐盤（縮小為 1.14 x 0.96，與右側醬料泡菜罐完全分離不穿模）
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(1.14, 0.06, 0.96),
        new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, roughness: 0.2, clearcoat: 0.7 })
      );
      plate.position.set(0.7, yTop + 0.04, 0.14);
      parent.add(plate);

      // 4 塊仿真中空戳洞脆皮臭豆腐（凹洞內含蒜泥醬油、白蒜末、紅辣椒、翠綠香菜）
      const tofuGroup = new THREE.Group();
      tofuGroup.position.set(-0.82, yTop + 0.36, 0.08);
      const tofuMat = new THREE.MeshPhysicalMaterial({
        color: 0xfef3c7,
        roughness: 0.55,
        clearcoat: 0.35,
        normalMap: this.texCrispyNormal,
        normalScale: new THREE.Vector2(1.1, 1.1),
        bumpMap: this.texCrispyBump,
        bumpScale: 0.05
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
      kimchiGroup.position.set(1.02, yTop + 0.08, 0.16);
      kimchiGroup.visible = false;
      parent.add(kimchiGroup);

      return { tofuGroup, tofuMat, sauceDots, sauceMat, kimchiGroup, tofuScoopGroup, frying: false };
    }

    // 7. 豪大香雞排（擬真油炸槽 + 黃金酥脆不規則厚切大雞排 + 切塊視覺 + 調味粉粒子 + 防油紙袋）
    if (stallId === 'fried-chicken') {
      // 真正中空不鏽鋼油炸鍋（四壁＋底板，避免油面穿插破圖）
      const chickenFryerMat = new THREE.MeshStandardMaterial({ map: this.texSteel, metalness: 0.82, roughness: 0.2 });
      const chickenFryer = new THREE.Group();
      chickenFryer.position.set(-0.8, yTop, 0.08);
      const cfBottom = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.06, 1.2), chickenFryerMat);
      cfBottom.position.y = 0.03;
      chickenFryer.add(cfBottom);
      [
        [0, 0.22, 0.57, 1.45, 0.44, 0.06],
        [0, 0.22, -0.57, 1.45, 0.44, 0.06],
        [0.695, 0.22, 0, 0.06, 0.44, 1.08],
        [-0.695, 0.22, 0, 0.06, 0.44, 1.08]
      ].forEach(([wx, wy, wz, ww, wh, wd]) => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, wd), chickenFryerMat);
        wall.position.set(wx, wy, wz);
        chickenFryer.add(wall);
      });
      parent.add(chickenFryer);

      const chickenOilMat = this.applyBoilingLiquidShader(
        new THREE.MeshPhysicalMaterial({ color: 0xd97706, roughness: 0.06, clearcoat: 1.0, emissive: 0x78350f, emissiveIntensity: 0.25 }),
        5.4,
        0.008
      );
      const hotOil = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.06, 24, 20), chickenOilMat);
      hotOil.rotation.x = -Math.PI / 2;
      hotOil.position.set(-0.8, yTop + 0.36, 0.08);
      parent.add(hotOil);

      // 雞排油鍋可見網狀炸籃＋紅色長柄（方便直接點擊撈起瀝油）
      const chickenScoopGroup = new THREE.Group();
      const cBasket = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 0.18, 0.92),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, wireframe: true })
      );
      cBasket.position.set(0, 0.09, 0);
      const cHandle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.52, 8),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 })
      );
      cHandle.rotation.z = Math.PI * 0.42;
      cHandle.position.set(-0.78, 0.18, 0);
      const cHit = new THREE.Mesh(
        new THREE.BoxGeometry(1.25, 0.35, 0.96),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      cHit.position.set(0, 0.12, 0);
      chickenScoopGroup.add(cBasket, cHandle, cHit);
      chickenScoopGroup.position.set(-0.8, yTop + 0.32, 0.08);
      parent.add(chickenScoopGroup);

      // 瀝油鐵盤（縮小為 1.12 x 0.92，讓右側調味罐完全不穿模）
      const tray = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 0.05, 0.92),
        new THREE.MeshStandardMaterial({ map: this.texSteel, metalness: 0.72, roughness: 0.3 })
      );
      tray.position.set(0.7, yTop + 0.03, 0.14);
      parent.add(tray);

      // 立體中空開口牛皮防油紙袋（香雞排專用）
      const paperBag = createOpenPaperBag({ width: 0.85, height: 0.44, depth: 0.28, accentHex: '#dc2626' });
      paperBag.position.set(1.25, yTop + 0.05, 0.18);
      paperBag.rotation.y = -0.25;
      paperBag.visible = false;
      parent.add(paperBag);

      // 豪大香雞排本體（未切時呈現整片大雞排；點剪刀切塊後才切成四段露白肉！）
      const chickenGroup = new THREE.Group();
      chickenGroup.position.set(-0.8, yTop + 0.42, 0.08);
      const chickenMat = new THREE.MeshPhysicalMaterial({
        color: 0xfecaca,
        roughness: 0.62,
        clearcoat: 0.32,
        normalMap: this.texCrispyNormal,
        normalScale: new THREE.Vector2(1.15, 1.15),
        bumpMap: this.texCrispyBump,
        bumpScale: 0.06
      });

      // 整片大片厚切不規則雞排造型（非 4 塊積木）
      const wholeShape = new THREE.Shape();
      wholeShape.moveTo(-0.44, -0.22);
      wholeShape.quadraticCurveTo(-0.15, -0.34, 0.18, -0.30);
      wholeShape.quadraticCurveTo(0.48, -0.22, 0.46, 0.05);
      wholeShape.quadraticCurveTo(0.42, 0.30, 0.12, 0.32);
      wholeShape.quadraticCurveTo(-0.22, 0.34, -0.45, 0.18);
      wholeShape.quadraticCurveTo(-0.52, -0.02, -0.44, -0.22);
      const wholeGeo = new THREE.ExtrudeGeometry(wholeShape, {
        depth: 0.13,
        bevelEnabled: true,
        bevelThickness: 0.035,
        bevelSize: 0.03,
        bevelSegments: 3
      });
      wholeGeo.rotateX(-Math.PI / 2);
      const wholeChickenMesh = new THREE.Mesh(wholeGeo, chickenMat);
      wholeChickenMesh.castShadow = true;
      chickenGroup.add(wholeChickenMesh);

      const piecesGroup = new THREE.Group();
      const pieces = createOrganicChickenPieces(chickenMat);
      pieces.forEach((p) => piecesGroup.add(p.mesh));
      piecesGroup.visible = false;
      chickenGroup.add(piecesGroup);

      // 調味粉細點群（48 顆明顯浮貼在雞排表面）
      const powderMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const powderGroup = new THREE.Group();
      for (let i = 0; i < 48; i++) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), powderMat);
        dot.position.set((Math.random() - 0.5) * 0.78, 0.19, (Math.random() - 0.5) * 0.46);
        powderGroup.add(dot);
      }
      powderGroup.visible = false;
      chickenGroup.add(powderGroup);

      chickenGroup.visible = false;
      parent.add(chickenGroup);

      return { chickenGroup, chickenMat, wholeChickenMesh, piecesGroup, pieces, powderGroup, powderMat, paperBag, chickenScoopGroup, frying: false };
    }

    // 8. 古早味手工豆花（傳統原木豆花大木桶 + 瓷碗 + 滑嫩白豆花層 + 糖水/豆漿 + 花生/紅豆/粉圓）
    if (stallId === 'tofu-pudding') {
      // 真正中空大木桶（有桶壁厚度與凹陷桶內空間，清楚展現白嫩豆花表面與挖痕）
      const barrelPts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.54, 0.0),
        new THREE.Vector2(0.62, 0.72),
        new THREE.Vector2(0.57, 0.72),
        new THREE.Vector2(0.52, 0.1),
        new THREE.Vector2(0.0, 0.1)
      ];
      const barrel = new THREE.Mesh(
        new THREE.LatheGeometry(barrelPts, 28),
        new THREE.MeshStandardMaterial({ map: this.texBarrelWood, roughness: 0.72 })
      );
      barrel.position.set(-0.85, yTop, 0.06);
      barrel.castShadow = true;
      barrel.receiveShadow = true;
      parent.add(barrel);

      // 木桶兩道金屬鐵箍
      const hoopMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.3 });
      [0.2, 0.52].forEach((hy) => {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.58 + (hy - 0.2) * 0.12, 0.025, 8, 28), hoopMat);
        hoop.rotation.x = Math.PI / 2;
        hoop.position.set(-0.85, yTop + hy, 0.06);
        parent.add(hoop);
      });

      // 木桶內可挖凹坑＋晃動的軟體豆花表面 + 斜插在木桶邊的古早味不鏽鋼扁平豆花勺
      const tofuMat = createTofuMaterial();
      const tofuSurface = new TofuSurface({ radius: 0.54, material: tofuMat });
      tofuSurface.mesh.position.set(-0.85, yTop + 0.63, 0.06);
      parent.add(tofuSurface.mesh);

      const scoop = createTofuPuddingScoop(this.texSteel);
      scoop.position.set(-0.62, yTop + 0.72, 0.06);
      scoop.rotation.z = -0.45;
      parent.add(scoop);

      // 勺面上的軟體弧形豆花薄片（移動時依慣性晃動下垂）
      const scoopSoftSlice = new TofuSlice({
        shapeParams: { length: 0.25, width: 0.17, thickness: 0.032, seed: 3.1 },
        material: tofuMat
      });
      scoopSoftSlice.mesh.position.set(0.18, 0.025, 0);
      scoopSoftSlice.mesh.visible = false;
      scoop.add(scoopSoftSlice.mesh);

      // 真正中空凹陷的復古藍邊陶瓷大碗公（合乎真實比例）
      const bowlGroup = new THREE.Group();
      bowlGroup.position.set(0.7, yTop + 0.20, 0.16);
      bowlGroup.scale.setScalar(0.78);

      const bowl = createHollowCeramicBowl(0x2563eb);
      bowlGroup.add(bowl);

      // 碗內軟體豆花薄片容器（每舀一匙就生成一片順碗弧攤開並彈晃）
      const puddingGroup = new THREE.Group();
      puddingGroup.position.y = -0.05;
      bowlGroup.add(puddingGroup);

      // 糖水 / 薑汁 / 豆漿湯底（套用動態微波動高光 Shader）
      const syrupMat = this.applyBoilingLiquidShader(
        new THREE.MeshPhysicalMaterial({
          color: 0x78350f,
          transparent: true,
          opacity: 0.74,
          roughness: 0.05,
          clearcoat: 1.0
        }),
        3.2,
        0.003
      );
      const syrupMesh = new THREE.Mesh(new THREE.CircleGeometry(0.495, 32), syrupMat);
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
      return {
        tofuSurface,
        tofuMat,
        tofuSlices: [],
        scoop,
        scoopSoftSlice,
        scoopSlice: scoopSoftSlice.mesh,
        scoopBasePos: { x: -0.62, y: yTop + 0.72, z: 0.06 },
        scoopAnimTimer: 0,
        puddingGroup,
        syrupMesh,
        syrupMat,
        shavedIce,
        toppings: { peanut, redbean, boba }
      };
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
        piece.group.position.set(-0.28 + cx, yTop + 0.25, 0.1 + cz);
        piece.group.scale.setScalar(0.72);
        piece.group.visible = false;
        parent.add(piece.group);

        // 剛倒入麵糊時的液態麵糊池（慢慢流滿凹槽，烘烤後才膨脹成雞蛋糕）
        const batterPool = new THREE.Mesh(
          new THREE.CylinderGeometry(0.165, 0.155, 0.025, 16),
          new THREE.MeshPhysicalMaterial({ color: 0xfef3c7, roughness: 0.18, clearcoat: 0.6 })
        );
        batterPool.position.set(-0.28 + cx, yTop + 0.22, 0.1 + cz);
        batterPool.visible = false;
        parent.add(batterPool);
        piece.batterPool = batterPool;
        cakes.push(piece);
      });

      // 可掀蓋開合的上層鑄鐵烤模（以 +Z 客人側為轉軸，往外掀開不擋老闆視線）
      const lidPivot = new THREE.Group();
      lidPivot.position.set(-0.28, yTop + 0.22, 0.66);

      const topMold = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.12, 1.12), ironMat);
      topMold.position.set(0, 0.06, -0.56);
      topMold.castShadow = true;
      lidPivot.add(topMold);

      const woodHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.45, 10), handleMat);
      woodHandle.rotation.x = Math.PI / 2;
      woodHandle.position.set(0, 0.06, -1.26);
      lidPivot.add(woodHandle);

      // 預設往客人側掀開，老闆眼前完全暢通看得到烤模內部
      lidPivot.rotation.x = Math.PI * 0.72;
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

      return { cakes, cakeMat, crispEdgeMat, lidPivot, targetLidAngle: Math.PI * 0.72, paperBag, baking: false, batterFill: 0 };
    }

    // 10. 手搖珍珠奶茶（捲邊冷飲杯＋黑糖掛壁虎紋＋24 顆珍珠＋綿密奶泡＋塑膠封膜＋斜切尖口粗吸管）
    if (stallId === 'bubble-tea') {
      const cupGroup = new THREE.Group();
      cupGroup.position.set(0, yTop + 0.30, 0.15);
      cupGroup.scale.setScalar(0.56);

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

  /** 註冊桌面可點擊的 3D 素材（罐子、水果盤、醬料瓶、配料盆、器具） */
  registerInteractiveProp(stallId, rootObj, actionType, actionValue, label, animConfig = null) {
    rootObj.userData.baseScale = rootObj.scale.clone();
    rootObj.userData.origPos = rootObj.position.clone();
    rootObj.userData.origRot = rootObj.rotation.clone();
    rootObj.userData.animConfig = animConfig;
    rootObj.traverse((c) => {
      if (c.isMesh) {
        c.userData.propAction = { stallId, actionType, actionValue, label, root: rootObj };
        this.interactiveProps.push(c);
      }
    });
  }

  /** 觸發瓶罐拿起移動到料理上方、傾斜倒醬或上下抖動灑粉動畫 */
  playPropUseAnimation(rootObj) {
    const cfg = rootObj?.userData?.animConfig;
    if (!cfg || !rootObj.userData.origPos) return;
    // 移除同物件尚未結束的舊動畫
    this.activePropAnims = this.activePropAnims.filter((a) => a.root !== rootObj);
    this.activePropAnims.push({
      root: rootObj,
      origPos: rootObj.userData.origPos.clone(),
      origRot: rootObj.userData.origRot.clone(),
      targetPos: new THREE.Vector3(...cfg.target),
      mode: cfg.mode || 'pour',
      timer: 0,
      duration: 0.78
    });
  }

  /** 為 10 大攤位桌面擺上真實可點擊的 3D 素材與器具 */
  buildTabletopInteractiveProps(stallId, parent, yTop, props) {
    const steelMat = new THREE.MeshStandardMaterial({ map: this.texSteel, metalness: 0.8, roughness: 0.25 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.42, roughness: 0.08, clearcoat: 1.0 });

    const makeJar = (colorHex, x, z, radius = 0.13, height = 0.26) => {
      const g = new THREE.Group();
      const powder = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.86, radius * 0.86, height * 0.72, 16),
        new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.65 })
      );
      powder.position.y = height * 0.38;
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 18), glassMat);
      glass.position.y = height * 0.5;
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.04, radius * 1.04, 0.045, 18), steelMat);
      lid.position.y = height + 0.02;
      g.add(powder, glass, lid);
      g.position.set(x, yTop, z);
      parent.add(g);
      return g;
    };

    const makeBottle = (colorHex, x, z) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.085, 0.26, 14),
        new THREE.MeshPhysicalMaterial({ color: colorHex, roughness: 0.25, clearcoat: 0.6 })
      );
      body.position.y = 0.13;
      const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 10), body.material);
      nozzle.position.y = 0.30;
      g.add(body, nozzle);
      g.position.set(x, yTop, z);
      parent.add(g);
      return g;
    };

    const makeTrayBowl = (colorHex, x, z, itemCount = 7) => {
      const g = new THREE.Group();
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.095, 0.055, 16), steelMat);
      dish.position.y = 0.028;
      g.add(dish);
      const itemMat = new THREE.MeshPhysicalMaterial({ color: colorHex, roughness: 0.35, clearcoat: 0.5 });
      for (let i = 0; i < itemCount; i++) {
        const ang = (i / itemCount) * Math.PI * 2;
        const r = i === 0 ? 0 : 0.056;
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), itemMat);
        m.position.set(Math.cos(ang) * r, 0.062, Math.sin(ang) * r);
        g.add(m);
      }
      g.position.set(x, yTop, z);
      parent.add(g);
      return g;
    };

    const makeIceTray = (x, z, cubeCount = 8) => {
      const g = new THREE.Group();
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.11, 0.07, 16), steelMat);
      dish.position.y = 0.035;
      g.add(dish);
      const iceMat = new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.76,
        roughness: 0.06,
        clearcoat: 1.0
      });
      for (let i = 0; i < cubeCount; i++) {
        const ang = (i / cubeCount) * Math.PI * 2;
        const r = i === 0 ? 0 : 0.065;
        const cube = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.046, 0.052), iceMat);
        cube.position.set(Math.cos(ang) * r, 0.068 + (i % 2) * 0.02, Math.sin(ang) * r);
        cube.rotation.set(i * 0.4, i * 0.6, 0.25);
        g.add(cube);
      }
      g.position.set(x, yTop, z);
      parent.add(g);
      return g;
    };

    const makeLiquidBowl = (colorHex, x, z) => {
      const g = new THREE.Group();
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.095, 0.065, 16), steelMat);
      dish.position.y = 0.032;
      const fill = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.015, 16),
        new THREE.MeshPhysicalMaterial({ color: colorHex, roughness: 0.12, clearcoat: 0.9 })
      );
      fill.position.y = 0.06;
      g.add(dish, fill);
      g.position.set(x, yTop, z);
      parent.add(g);
      return g;
    };

    const makeCustomDish = (meshNode, x, z) => {
      const g = new THREE.Group();
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.095, 0.05, 16), steelMat);
      dish.position.y = 0.025;
      meshNode.position.y = 0.055;
      g.add(dish, meshNode);
      g.position.set(x, yTop, z);
      parent.add(g);
      return g;
    };

    if (stallId === 'cotton-candy') {
      const flavors = [
        { id: 'pink', label: '倒入草莓糖粉', hex: 0xff69b4, x: 1.22, z: -0.22 },
        { id: 'blue', label: '倒入蘇打藍糖粉', hex: 0x38bdf8, x: 1.56, z: -0.22 },
        { id: 'white', label: '倒入原味白糖粉', hex: 0xf8fafc, x: 1.22, z: 0.24 },
        { id: 'green', label: '倒入哈密瓜糖粉', hex: 0x4ade80, x: 1.56, z: 0.24 }
      ];
      flavors.forEach((f) => {
        const jar = makeJar(f.hex, f.x, f.z, 0.13, 0.26);
        this.registerInteractiveProp(stallId, jar, 'flavor', f.id, f.label, { target: [0.0, yTop + 0.75, 0.08], mode: 'shake' });
      });
      if (props.candyGroup) {
        this.registerInteractiveProp(stallId, props.candyGroup, 'spin', null, '轉動竹籤捲糖絲');
      }
    } else if (stallId === 'tanghulu') {
      [
        { id: 'strawberry', label: '串上大湖草莓', x: -0.05, z: 0.58 },
        { id: 'tomato', label: '串上聖女番茄', x: 0.35, z: 0.58 },
        { id: 'grape', label: '串上巨峰葡萄', x: 0.75, z: 0.58 }
      ].forEach((f) => {
        const cluster = new THREE.Group();
        for (let i = 0; i < 4; i++) {
          const ang = (i / 4) * Math.PI * 2;
          const { group: fruitMesh } = createDetailedFruitMesh(f.id);
          fruitMesh.scale.setScalar(0.58);
          fruitMesh.position.set(Math.cos(ang) * 0.045, 0.01, Math.sin(ang) * 0.045);
          cluster.add(fruitMesh);
        }
        const tray = makeCustomDish(cluster, f.x, f.z);
        this.registerInteractiveProp(stallId, tray, 'fruit', f.id, f.label);
      });
      // 熱糖鍋熱區 + 真實冰塊冰鎮盆
      const potHit = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.25, 16), new THREE.MeshBasicMaterial({ visible: false }));
      potHit.position.set(-0.92, yTop + 0.2, 0.08);
      parent.add(potHit);
      this.registerInteractiveProp(stallId, potHit, 'glaze', null, '沾裹熱麥芽糖');

      // 真正夠大夠深的不鏽鋼大冰鎮盆（放得下整串糖葫蘆下去冰鎮）
      const chillTub = new THREE.Group();
      const tubWallMat = new THREE.MeshStandardMaterial({ map: this.texSteel, metalness: 0.8, roughness: 0.22 });
      const tubBottom = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.04, 0.58), tubWallMat);
      tubBottom.position.y = 0.02;
      chillTub.add(tubBottom);
      [
        [0, 0.14, 0.27, 0.78, 0.26, 0.04],
        [0, 0.14, -0.27, 0.78, 0.26, 0.04],
        [0.37, 0.14, 0, 0.04, 0.26, 0.50],
        [-0.37, 0.14, 0, 0.04, 0.26, 0.50]
      ].forEach(([wx, wy, wz, ww, wh, wd]) => {
        const w = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, wd), tubWallMat);
        w.position.set(wx, wy, wz);
        chillTub.add(w);
      });
      const iceWater = new THREE.Mesh(
        new THREE.BoxGeometry(0.70, 0.15, 0.50),
        new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.55, roughness: 0.06, clearcoat: 1.0 })
      );
      iceWater.position.y = 0.12;
      chillTub.add(iceWater);
      const bigIceMat = new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.82, roughness: 0.08, clearcoat: 1.0 });
      for (let i = 0; i < 14; i++) {
        const ic = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.085), bigIceMat);
        ic.position.set(((i % 5) - 2) * 0.13, 0.19 + (i % 2) * 0.025, (Math.floor(i / 5) - 1) * 0.14);
        ic.rotation.set(i * 0.5, i * 0.7, 0.2);
        chillTub.add(ic);
      }
      chillTub.position.set(1.38, yTop, 0.36);
      parent.add(chillTub);
      this.registerInteractiveProp(stallId, chillTub, 'chill', null, '放入大冰盆冰鎮定型');
    } else if (stallId === 'takoyaki') {
      const pitcher = props.tools?.getObjectByName('takoyakiPitcher');
      if (pitcher) {
        this.registerInteractiveProp(stallId, pitcher, 'batter', null, '用麵糊壺倒入麵糊', { target: [-0.1, yTop + 0.68, 0.1], mode: 'pour' });
      }
      // 切丁粉紅章魚腳段盤（非圓球丸子）
      const octoCluster = new THREE.Group();
      const octoCutMat = new THREE.MeshPhysicalMaterial({ color: 0xfb7185, roughness: 0.32, clearcoat: 0.4 });
      const octoInnerMat = new THREE.MeshStandardMaterial({ color: 0xffe4e6, roughness: 0.45 });
      for (let oi = 0; oi < 6; oi++) {
        const ang = (oi / 6) * Math.PI * 2;
        const r = oi === 0 ? 0 : 0.055;
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.036, 8), octoCutMat);
        seg.position.set(Math.cos(ang) * r, 0.022, Math.sin(ang) * r);
        seg.rotation.set(0.35 * Math.sin(oi), oi * 0.9, 0.4 * Math.cos(oi));
        const tip = new THREE.Mesh(new THREE.CircleGeometry(0.021, 8), octoInnerMat);
        tip.rotation.x = -Math.PI / 2;
        tip.position.y = 0.019;
        seg.add(tip);
        octoCluster.add(seg);
      }
      const octoTray = makeCustomDish(octoCluster, -1.42, 0.12);
      this.registerInteractiveProp(stallId, octoTray, 'octopus', null, '加入切丁章魚塊');

      // 右前方平坦檯面空位的木柄翻面鐵針（不穿進烤盤、不遮擋）
      const pickHit = new THREE.Group();
      const pickNeedle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.005, 0.34, 8), steelMat);
      pickNeedle.rotation.z = Math.PI / 2;
      pickNeedle.position.set(0.16, 0.03, 0);
      const pickHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.18, 10), new THREE.MeshStandardMaterial({ map: this.texWood, roughness: 0.7 }));
      pickHandle.rotation.z = Math.PI / 2;
      pickHandle.position.set(-0.10, 0.03, 0);
      pickHit.add(pickNeedle, pickHandle);
      pickHit.scale.setScalar(1.3);
      pickHit.position.set(-0.35, yTop + 0.025, -0.75);
      pickHit.rotation.y = 0.08;
      parent.add(pickHit);
      this.registerInteractiveProp(stallId, pickHit, 'flip', null, '用鐵針翻面煎烤');
      // 讓玩家直接點擊烤盤上的章魚丸子本體也能用鐵針翻面，不會滾來滾去
      props.balls?.forEach((b) => {
        this.registerInteractiveProp(stallId, b.mesh, 'flip', null, '用鐵針翻面煎烤');
      });

      [
        { id: 'original', label: '淋照燒美乃滋', hex: 0x92400e, x: 0.25 },
        { id: 'wasabi', label: '擠嗆辣芥末醬', hex: 0x65a30d, x: 0.48 },
        { id: 'seaweed', label: '撒特濃海苔粉', hex: 0x166534, x: 0.71 }
      ].forEach((s) => {
        const b = makeBottle(s.hex, s.x, -0.75);
        this.registerInteractiveProp(stallId, b, 'sauce', s.id, s.label, { target: [-0.1, yTop + 0.72, 0.1], mode: s.id === 'seaweed' ? 'shake' : 'pour' });
      });
    } else if (stallId === 'steak') {
      // 真實生牛排木盤
      const rawSteakCluster = new THREE.Group();
      const rawSteakMesh = createDetailedSteakMesh(this.texSteakGrill, this.texCrispyBump);
      rawSteakMesh.mat.color.setHex(0xef4444);
      rawSteakMesh.mesh.scale.set(0.42, 0.65, 0.42);
      rawSteakCluster.add(rawSteakMesh.mesh);
      const rawSteakTray = makeCustomDish(rawSteakCluster, -1.52, 0.22);
      this.registerInteractiveProp(stallId, rawSteakTray, 'grill', null, '生牛排下鐵板');

      // 真實捲曲鐵板油麵碗
      const noodleCluster = createNoodleStrandsGroup({ count: 10, radius: 0.012, spread: 0.09, height: 0.06, color: 0xfacc15, flatWide: false });
      const noodleTray = makeCustomDish(noodleCluster, -1.52, -0.28);
      this.registerInteractiveProp(stallId, noodleTray, 'noodles', null, '加上鐵板油麵');

      // 鐵板左前方檯面空位的不鏽鋼牛排翻面鐵鏟（完全平放不穿模）
      const spatula = new THREE.Group();
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.014, 0.16), steelMat);
      blade.position.set(0, 0.018, -0.06);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 8), steelMat);
      neck.rotation.x = Math.PI / 2;
      neck.position.set(0, 0.024, 0.10);
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.18, 10), new THREE.MeshStandardMaterial({ map: this.texWood, roughness: 0.7 }));
      grip.rotation.x = Math.PI / 2;
      grip.position.set(0, 0.028, 0.26);
      spatula.add(blade, neck, grip);
      spatula.scale.setScalar(1.18);
      spatula.position.set(-1.46, yTop + 0.02, -0.56);
      spatula.rotation.y = 0.22;
      parent.add(spatula);
      this.registerInteractiveProp(stallId, spatula, 'flip', null, '用鐵鏟翻面定型（停火）');

      // 橢圓雞蛋盒（真實雞蛋形狀而非圓球）
      const eggCluster = new THREE.Group();
      const eggMat = new THREE.MeshPhysicalMaterial({ color: 0xfef3c7, roughness: 0.42, clearcoat: 0.2 });
      for (let ei = 0; ei < 4; ei++) {
        const eg = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), eggMat);
        eg.scale.set(0.85, 1.25, 0.85);
        eg.position.set(((ei % 2) - 0.5) * 0.075, 0.025, (Math.floor(ei / 2) - 0.5) * 0.075);
        eggCluster.add(eg);
      }
      const eggBox = makeCustomDish(eggCluster, 1.55, -0.32);
      this.registerInteractiveProp(stallId, eggBox, 'egg', null, '拿雞蛋打荷包蛋');
      const bpBottle = makeBottle(0x3b1d0a, 1.44, 0.22);
      this.registerInteractiveProp(stallId, bpBottle, 'sauce', 'pepper', '淋黑胡椒醬', { target: [-0.32, yTop + 0.72, 0.1], mode: 'pour' });
      const mushBottle = makeBottle(0x9a3412, 1.66, 0.22);
      this.registerInteractiveProp(stallId, mushBottle, 'sauce', 'mushroom', '淋香濃蘑菇醬', { target: [-0.32, yTop + 0.72, 0.1], mode: 'pour' });
      const mixedBottle = makeBottle(0x6b2c12, 1.88, 0.22);
      this.registerInteractiveProp(stallId, mixedBottle, 'sauce', 'mixed', '淋綜合雙醬', { target: [-0.32, yTop + 0.72, 0.1], mode: 'pour' });
    } else if (stallId === 'noodles') {
      const thinStrands = createNoodleStrandsGroup({ count: 10, radius: 0.011, spread: 0.09, height: 0.06, color: 0xf8fafc, flatWide: false });
      const thinBasket = makeCustomDish(thinStrands, -1.05, -0.68);
      this.registerInteractiveProp(stallId, thinBasket, 'noodle', 'thin', '細白麵下滾水鍋');

      const wideStrands = createNoodleStrandsGroup({ count: 10, radius: 0.014, spread: 0.09, height: 0.06, color: 0xfef3c7, flatWide: true });
      const wideBasket = makeCustomDish(wideStrands, -0.58, -0.68);
      this.registerInteractiveProp(stallId, wideBasket, 'noodle', 'wide', '陽春寬麵下滾水鍋');

      if (props.basket) {
        this.registerInteractiveProp(stallId, props.basket, 'scoop', null, '撈起麵條裝碗');
      }
      const brothPot = makeJar(0xb45309, 1.48, -0.35, 0.15, 0.28);
      this.registerInteractiveProp(stallId, brothPot, 'broth', null, '淋上肉燥高湯', { target: [0.72, yTop + 0.65, 0.16], mode: 'pour' });

      // 真實對半滷蛋、燙青菜葉、十字刀花貢丸（間距 0.30 完全不重疊）
      const eggNode = createHalvedBraisedEgg();
      eggNode.scale.setScalar(0.75);
      const eggDish = makeCustomDish(eggNode, 1.22, 0.26);
      this.registerInteractiveProp(stallId, eggDish, 'topping', 'egg', '加上古早味滷蛋');

      const vegNode = createBlanchedVeggies();
      vegNode.scale.setScalar(0.62);
      const vegDish = makeCustomDish(vegNode, 1.52, 0.26);
      this.registerInteractiveProp(stallId, vegDish, 'topping', 'veggie', '加上燙青菜');

      const ballNode = createMeatballWithCrossCut();
      ballNode.scale.setScalar(0.72);
      const ballDish = makeCustomDish(ballNode, 1.82, 0.26);
      this.registerInteractiveProp(stallId, ballDish, 'topping', 'meatball', '加上彈牙貢丸');
    } else if (stallId === 'stinky-tofu') {
      // 真實方塊生臭豆腐木板（4 塊正方形生豆腐塊）
      const tofuBlocks = new THREE.Group();
      const rawTofuMat = new THREE.MeshPhysicalMaterial({ color: 0xfef3c7, roughness: 0.45, clearcoat: 0.25 });
      [
        [-0.045, -0.045],
        [0.045, -0.045],
        [-0.045, 0.045],
        [0.045, 0.045]
      ].forEach(([tx, tz]) => {
        const blk = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.046, 0.068), rawTofuMat);
        blk.position.set(tx, 0.025, tz);
        tofuBlocks.add(blk);
      });
      const rawTofu = makeCustomDish(tofuBlocks, -0.82, -0.72);
      this.registerInteractiveProp(stallId, rawTofu, 'fry', null, '生臭豆腐下油鍋');

      // 直接點擊油鍋上的可見網狀炸籃＋紅色長柄撈起臭豆腐裝盤
      if (props.tofuScoopGroup) {
        this.registerInteractiveProp(stallId, props.tofuScoopGroup, 'plate', null, '撈起臭豆腐裝盤');
      }

      const spiceMild = makeJar(0x5c260e, 1.48, -0.35, 0.12, 0.24);
      this.registerInteractiveProp(stallId, spiceMild, 'spice', 'garlic', '淋原味蒜泥醬', { target: [0.65, yTop + 0.62, 0.14], mode: 'pour' });
      const spiceHot = makeJar(0xdc2626, 1.76, -0.35, 0.12, 0.24);
      this.registerInteractiveProp(stallId, spiceHot, 'spice', 'spicy', '淋特辣蒜泥醬', { target: [0.65, yTop + 0.62, 0.14], mode: 'pour' });
      const kimchiJar = makeJar(0xf59e0b, 1.62, 0.28, 0.16, 0.28);
      this.registerInteractiveProp(stallId, kimchiJar, 'kimchi', null, '夾上臺式酸甜泡菜');
    } else if (stallId === 'fried-chicken') {
      // 真實整片粉紅生醃大雞排盤（取代 4 塊小積木）
      const rawChickenTray = new THREE.Group();
      const rawDish = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.52), steelMat);
      rawDish.position.y = 0.02;
      const rawMat = new THREE.MeshPhysicalMaterial({ color: 0xfca5a5, roughness: 0.42, clearcoat: 0.45 });
      const rawShape = new THREE.Shape();
      rawShape.moveTo(-0.22, -0.11);
      rawShape.quadraticCurveTo(0, -0.18, 0.22, -0.12);
      rawShape.quadraticCurveTo(0.24, 0.12, 0, 0.16);
      rawShape.quadraticCurveTo(-0.25, 0.12, -0.22, -0.11);
      const rawGeo = new THREE.ExtrudeGeometry(rawShape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
      rawGeo.rotateX(-Math.PI / 2);
      const rawCutlet = new THREE.Mesh(rawGeo, rawMat);
      rawCutlet.position.y = 0.04;
      rawChickenTray.add(rawDish, rawCutlet);
      // 擺在老闆正前方（油炸鍋與瀝油盤之間的前緣），確保桌機與手機視角都一眼可見、方便點擊
      rawChickenTray.position.set(-0.02, yTop, -0.82);
      rawChickenTray.scale.setScalar(0.88);
      parent.add(rawChickenTray);
      this.registerInteractiveProp(stallId, rawChickenTray, 'fry', null, '醃製雞排下油鍋');

      // 直接點擊油鍋上的可見炸籃＋紅色長柄撈起雞排瀝油
      if (props.chickenScoopGroup) {
        this.registerInteractiveProp(stallId, props.chickenScoopGroup, 'drain', null, '撈起雞排瀝油');
      }

      [
        { id: 'pepper-salt', label: '撒古早味胡椒鹽', hex: 0x9ca3af, x: 1.44 },
        { id: 'plum', label: '撒甘甜梅子粉', hex: 0xf43f5e, x: 1.66 },
        { id: 'chili', label: '撒勁辣辣椒粉', hex: 0xdc2626, x: 1.88 }
      ].forEach((p) => {
        const jar = makeJar(p.hex, p.x, -0.38, 0.085, 0.22);
        this.registerInteractiveProp(stallId, jar, 'powder', p.id, p.label, { target: [0.7, yTop + 0.68, 0.14], mode: 'shake' });
      });

      // 不鏽鋼料理剪刀造型（放於老闆這側鐵盤前方空位，顯眼好點擊）
      const scissors = new THREE.Group();
      const handleMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
      [-0.04, 0.04].forEach((offset, idx) => {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.01, 0.22), steelMat);
        blade.position.set(offset * 0.4, 0.015, -0.06);
        blade.rotation.y = idx === 0 ? 0.18 : -0.18;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.01, 6, 14), handleMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(offset * 1.1, 0.02, 0.10);
        scissors.add(blade, ring);
      });
      scissors.scale.setScalar(1.32);
      scissors.position.set(0.7, yTop + 0.04, -0.58);
      parent.add(scissors);
      this.registerInteractiveProp(stallId, scissors, 'cut', 'cut', '用剪刀切塊');

      // 牛皮紙袋疊造型（獨立擺於右側空位，整塊不切裝袋）
      const bagStack = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.06, 0.38),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 })
      );
      bagStack.position.set(1.82, yTop + 0.03, 0.25);
      parent.add(bagStack);
      this.registerInteractiveProp(stallId, bagStack, 'cut', 'no-cut', '整塊不切裝袋');
    } else if (stallId === 'tofu-pudding') {
      if (props.tofuSurface?.mesh) {
        this.registerInteractiveProp(stallId, props.tofuSurface.mesh, 'scoop', null, '用平勺舀一匙豆花');
      }
      if (props.scoop) {
        this.registerInteractiveProp(stallId, props.scoop, 'scoop', null, '用平勺舀一匙豆花');
      }
      const sugarPot = makeJar(0x78350f, 1.22, -0.4, 0.115, 0.28);
      this.registerInteractiveProp(stallId, sugarPot, 'base', 'brown-sugar', '淋古早味黑糖水', { target: [0.7, yTop + 0.62, 0.16], mode: 'pour' });
      const gingerPot = makeJar(0xb45309, 1.52, -0.4, 0.115, 0.28);
      this.registerInteractiveProp(stallId, gingerPot, 'base', 'ginger', '淋暖心薑汁糖水', { target: [0.7, yTop + 0.62, 0.16], mode: 'pour' });
      const soyPot = makeJar(0xfef9c3, 1.82, -0.4, 0.115, 0.28);
      this.registerInteractiveProp(stallId, soyPot, 'base', 'soy-milk', '淋濃醇豆漿底', { target: [0.7, yTop + 0.62, 0.16], mode: 'pour' });
      [
        { id: 'peanut', label: '加古早味花生', hex: 0xd97706, x: 1.22 },
        { id: 'redbean', label: '加蜜煮紅豆', hex: 0x991b1b, x: 1.52 },
        { id: 'boba', label: '加黑糖粉圓', hex: 0x1c1917, x: 1.82 }
      ].forEach((t) => {
        const bowl = makeTrayBowl(t.hex, t.x, 0.22, 8);
        this.registerInteractiveProp(stallId, bowl, 'topping', t.id, t.label);
      });
    } else if (stallId === 'egg-cake') {
      const batterCup = makeJar(0xfef3c7, -1.52, 0.15, 0.14, 0.28);
      this.registerInteractiveProp(stallId, batterCup, 'batter', null, '倒入濃郁麵糊', { target: [-0.28, yTop + 0.68, 0.1], mode: 'pour' });
      [
        { id: 'original', label: '做原味蛋香', hex: 0xfde047, x: 1.22 },
        { id: 'custard', label: '加香濃卡士達', hex: 0xfbbf24, x: 1.52 },
        { id: 'cheese', label: '加牽絲起司', hex: 0xf97316, x: 1.82 }
      ].forEach((f) => {
        const bowl = makeLiquidBowl(f.hex, f.x, -0.38);
        this.registerInteractiveProp(stallId, bowl, 'filling', f.id, f.label);
      });
      if (props.lidPivot) {
        this.registerInteractiveProp(stallId, props.lidPivot, 'toggleLid', null, '開合烤模蓋（烘烤/出爐）');
      }
    } else if (stallId === 'bubble-tea') {
      // 一碗滿滿黑亮珍珠的不鏽鋼大碗＋長柄洞洞撈勺
      const pearlBowl = new THREE.Group();
      const pbPts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.18, 0),
        new THREE.Vector2(0.24, 0.18),
        new THREE.Vector2(0.22, 0.19),
        new THREE.Vector2(0.16, 0.03),
        new THREE.Vector2(0, 0.03)
      ];
      const pbMesh = new THREE.Mesh(new THREE.LatheGeometry(pbPts, 24), steelMat);
      pearlBowl.add(pbMesh);
      const bobaMat = new THREE.MeshPhysicalMaterial({ color: 0x1c1917, roughness: 0.08, clearcoat: 1.0 });
      for (let i = 0; i < 36; i++) {
        const layer = Math.floor(i / 18);
        const ang = (i % 18) * 0.72 + layer * 0.35;
        const rr = ((i % 5) / 5) * 0.15;
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), bobaMat);
        b.position.set(Math.cos(ang) * rr, 0.075 + layer * 0.042, Math.sin(ang) * rr);
        pearlBowl.add(b);
      }
      // 碗裡斜插一支珍珠撈勺
      const pScoopHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 8), steelMat);
      pScoopHandle.position.set(0.08, 0.21, 0);
      pScoopHandle.rotation.z = -0.52;
      const pScoopHead = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.025, 12), steelMat);
      pScoopHead.position.set(-0.01, 0.09, 0);
      pearlBowl.add(pScoopHandle, pScoopHead);
      pearlBowl.position.set(-1.48, yTop, 0.22);
      parent.add(pearlBowl);
      this.registerInteractiveProp(stallId, pearlBowl, 'pearls', null, '用撈勺舀入一匙黑糖珍珠');
      [
        { id: 'black', label: '倒入厚實紅茶拿鐵', hex: 0xc08457, x: -1.55 },
        { id: 'green', label: '倒入茉莉奶綠', hex: 0xa3b18a, x: -1.18 },
        { id: 'taro', label: '倒入大甲芋頭奶', hex: 0xc084fc, x: -0.81 }
      ].forEach((t) => {
        const drum = makeJar(t.hex, t.x, -0.42, 0.14, 0.34);
        this.registerInteractiveProp(stallId, drum, 'tea', t.id, t.label, { target: [0.0, yTop + 1.18, 0.1], mode: 'pour' });
      });
      const iceNormal = makeIceTray(1.24, 0.15, 9);
      this.registerInteractiveProp(stallId, iceNormal, 'ice', 'normal', '加入正常冰塊');
      const iceLess = makeIceTray(1.66, 0.15, 3);
      this.registerInteractiveProp(stallId, iceLess, 'ice', 'less', '加入微冰去冰');
      if (props.cupGroup) {
        this.registerInteractiveProp(stallId, props.cupGroup, 'shake', null, '強力手搖出杯！');
      }
    }
  }

  /** 相機平滑移動至指定攤位的工作臺正面 */
  focusStall(stallId) {
    this.propHoverTip?.classList.add('hidden');
    const goal = this.stallCameraGoals.get(stallId);
    if (!goal) return;
    this.camTargetPos.copy(goal.camPos);
    this.camLookAt.copy(goal.lookPos);
    this.isCameraTransitioning = true;
  }

  /** 切換回整條臺灣夜市美食大道全景視角 */
  focusOverview() {
    this.propHoverTip?.classList.add('hidden');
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
        if (props.sugarPowderGroup) {
          props.sugarPowderGroup.visible = true;
          props.powderPileMat.color.setHex(cookState.flavor.colorNum);
        }
        if (props.cloudGroup.userData?.innerFluffMat) {
          props.cloudGroup.userData.innerFluffMat.color.setHex(cookState.flavor.colorNum);
          props.cloudGroup.userData.outerFluffMat.color
            .setHex(cookState.flavor.colorNum)
            .lerp(new THREE.Color(0xffffff), 0.24);
        }
      } else if (props.sugarPowderGroup) {
        props.sugarPowderGroup.visible = false;
      }
      const s = Math.max(0.01, (cookState.size / 100) * 1.15);
      props.cloudGroup.scale.setScalar(s);
      props.spinning = cookState.isSpinning || false;
    } else if (stallId === 'tanghulu') {
      if (cookState.glazed && !props.wasGlazed) {
        props.dipTimer = 0.85;
      }
      if (cookState.chilled && !props.wasChilled) {
        props.chillTimer = 0.78;
      }
      props.wasGlazed = cookState.glazed;
      props.wasChilled = cookState.chilled;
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
      const hadBatter = Boolean(props.hadBatter);
      const hadSauce = Boolean(props.hadSauce);
      props.hadBatter = cookState.hasBatter;
      props.hadSauce = Boolean(cookState.sauce);
      const anchor = this.stallWorldAnchors.get('takoyaki');
      if (anchor && cookState.hasBatter && !hadBatter) {
        this.physics.spawnLiquidStream({ x: anchor.x - 0.1, y: 2.38, z: anchor.z + 0.1 }, 0xfef3c7, {
          count: 68,
          spread: 0.25,
          duration: 0.42,
          preset: 'batter'
        });
      }
      if (anchor && cookState.sauce && !hadSauce) {
        this.physics.spawnLiquidStream({ x: anchor.x - 0.1, y: 2.42, z: anchor.z + 0.1 }, cookState.sauce.colorNum, {
          count: 64,
          spread: 0.22,
          duration: 0.38,
          preset: 'sauce'
        });
      }
      if (!cookState.hasBatter) {
        props.batterFill = 0;
      } else if (!hadBatter) {
        props.batterFill = 0.05;
      }
      props.cooking = cookState.hasBatter;
      const fillT = Math.min(1, Math.max(0.05, props.batterFill || 0));
      props.balls.forEach(({ mesh, mat }, idx) => {
        mesh.visible = cookState.hasBatter;
        // 剛倒麵糊時從液面慢慢漲滿，翻面後才膨脹成圓潤飽滿酥脆丸子！
        const sXZ = cookState.flipped ? 1.0 : 0.55 + fillT * 0.45;
        const sY = cookState.flipped ? 1.0 : 0.14 + fillT * 0.54;
        mesh.scale.set(sXZ, sY, sXZ);
        props.octoBits[idx].visible = cookState.hasOctopus && !cookState.flipped;
        if (cookState.cookProgress < 40) mat.color.setHex(0xfef3c7);
        else if (cookState.cookProgress < 88) mat.color.setHex(cookState.flipped ? 0xd97706 : 0xf59e0b);
        else mat.color.setHex(0x451a03);
        const hasSauce = Boolean(cookState.sauce);
        props.sauces[idx].mesh.visible = hasSauce;
        props.mayoLines[idx].visible = hasSauce;
        props.bonitoGroups[idx].group.visible = hasSauce;
        if (cookState.sauce) props.sauces[idx].mat.color.setHex(cookState.sauce.colorNum);
        if (!cookState.hasBatter) {
          this.physics.resetFood(`takoyaki-${idx}`);
        } else if (cookState.justFlipped) {
          this.physics.flipFoodImpulse(`takoyaki-${idx}`, 0.62, { keepInSlot: true });
        }
      });
      if (cookState.justFlipped) props.flipAngle = Math.PI;
    } else if (stallId === 'steak') {
      const wasOnGrill = props.steakMesh.visible;
      const hadEgg = props.eggGroup.visible;
      props.steakMesh.visible = cookState.onGrill;
      props.veggiesGroup.visible = cookState.onGrill;
      props.noodlesMesh.visible = cookState.hasNoodles;
      props.eggGroup.visible = cookState.hasEgg;
      props.sauceMesh.visible = Boolean(cookState.sauce);
      // 只要牛排在鐵板上就全程滋滋冒熱氣
      props.sizzling = cookState.onGrill;

      const hadSauce = Boolean(props.hadSauce);
      props.hadSauce = Boolean(cookState.sauce);
      const steakAnchor = this.stallWorldAnchors.get('steak');

      if (cookState.onGrill && !wasOnGrill) {
        this.physics.dropFood('steak', 0.65);
      } else if (!cookState.onGrill) {
        this.physics.resetFood('steak');
      }

      if (cookState.hasEgg && !hadEgg) {
        this.physics.dropFood('steak-egg', 0.12);
        if (steakAnchor) {
          this.physics.spawnEggCrack({ x: steakAnchor.x + 0.45, y: 2.12, z: steakAnchor.z - 0.3 });
        }
      } else if (!cookState.hasEgg) {
        this.physics.resetFood('steak-egg');
      }

      if (steakAnchor && cookState.sauce && !hadSauce) {
        this.physics.spawnLiquidStream({ x: steakAnchor.x - 0.32, y: 2.24, z: steakAnchor.z + 0.1 }, cookState.sauce.colorNum, {
          count: 72,
          spread: 0.045,
          duration: 0.4,
          preset: 'sauce'
        });
      }

      if (cookState.justFlipped) {
        this.physics.flipFoodImpulse('steak', 1.0);
      }
      if (cookState.sauce) props.sauceMat.color.setHex(cookState.sauce.colorNum);
      const p = cookState.donenessProgress;
      if (p < 45) props.steakMat.color.setHex(0xffb4a2);
      else if (p < 70) props.steakMat.color.setHex(0xd98a6c);
      else if (p <= 100) props.steakMat.color.setHex(0x9e5a3c);
      else props.steakMat.color.setHex(0x3a241c);
    } else if (stallId === 'noodles') {
      const hadBroth = Boolean(props.hadBroth);
      props.hadBroth = cookState.hasBroth;
      const noodleAnchor = this.stallWorldAnchors.get('noodles');
      if (noodleAnchor && cookState.hasBroth && !hadBroth) {
        this.physics.spawnLiquidStream({ x: noodleAnchor.x + 0.72, y: 2.38, z: noodleAnchor.z + 0.16 }, 0xd97706, {
          count: 85,
          spread: 0.05,
          duration: 0.45,
          preset: 'broth'
        });
      }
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
      const wasPlated = Boolean(props.wasPlated);
      props.tofuGroup.visible = cookState.inFryer || cookState.plated;
      props.frying = cookState.inFryer || cookState.plated;
      props.wasPlated = cookState.plated;
      if (cookState.plated && !wasPlated) {
        this.physics.dropFood('stinky-tofu', 0.55);
      } else if (!cookState.plated) {
        this.physics.resetFood('stinky-tofu');
        props.tofuGroup.position.set(-0.82, 1.51 + 0.32, 0.08);
      }
      const fp = cookState.fryProgress;
      if (fp < 40) props.tofuMat.color.setHex(0xfef3c7);
      else if (fp <= 96) props.tofuMat.color.setHex(0xd97706);
      else props.tofuMat.color.setHex(0x451a03);

      const hadSpice = Boolean(props.hadSpice);
      props.hadSpice = Boolean(cookState.spice);
      const tofuAnchor = this.stallWorldAnchors.get('stinky-tofu');
      if (tofuAnchor && cookState.spice && !hadSpice) {
        this.physics.spawnLiquidStream({ x: tofuAnchor.x + 0.65, y: 2.3, z: tofuAnchor.z + 0.14 }, cookState.spice.colorNum, {
          count: 55,
          spread: 0.05,
          duration: 0.32,
          preset: 'sauce'
        });
      }

      props.sauceDots.forEach((dot) => {
        dot.visible = Boolean(cookState.spice);
      });
      if (cookState.spice) props.sauceMat.color.setHex(cookState.spice.colorNum);
      props.kimchiGroup.visible = cookState.hasKimchi;
    } else if (stallId === 'fried-chicken') {
      const wasDrained = Boolean(props.wasDrained);
      props.chickenGroup.visible = cookState.inFryer || cookState.drained;
      props.frying = cookState.inFryer || cookState.drained;
      props.wasDrained = cookState.drained;
      if (cookState.drained && !wasDrained) {
        this.physics.dropFood('fried-chicken', 0.55);
      } else if (!cookState.drained) {
        this.physics.resetFood('fried-chicken');
        props.chickenGroup.position.set(-0.8, 1.51 + 0.34, 0.08);
      }
      const fp = cookState.fryProgress;
      if (fp < 35) props.chickenMat.color.setHex(0xfde68a);
      else if (fp <= 96) props.chickenMat.color.setHex(0xd97706);
      else props.chickenMat.color.setHex(0x451a03);

      props.powderGroup.visible = Boolean(cookState.powder);
      if (cookState.powder) props.powderMat.color.setHex(cookState.powder.colorNum);

      // 切塊 vs 整塊不切的 3D 呈現（未切前為整片大雞排，切塊後露白肉切段）
      const isCut = cookState.cutOption?.id === 'cut';
      if (props.wholeChickenMesh) props.wholeChickenMesh.visible = !isCut;
      if (props.piecesGroup) props.piecesGroup.visible = isCut;
      props.pieces.forEach((p, idx) => {
        p.mesh.position.x = p.baseX + (idx - 1.5) * (isCut ? 0.09 : 0);
      });
      props.paperBag.visible = Boolean(cookState.cutOption);
    } else if (stallId === 'tofu-pudding') {
      const hadBase = Boolean(props.hadBase);
      props.hadBase = Boolean(cookState.base);
      const puddingAnchor = this.stallWorldAnchors.get('tofu-pudding');
      if (puddingAnchor && cookState.base && !hadBase) {
        this.physics.spawnLiquidStream({ x: puddingAnchor.x + 0.62, y: 2.38, z: puddingAnchor.z + 0.14 }, cookState.base.colorNum, {
          count: 85,
          spread: 0.05,
          duration: 0.45,
          preset: 'syrup'
        });
      }

      if (!cookState.hasPudding && props.tofuSlices.length > 0) {
        props.tofuSurface?.reset();
        props.tofuSlices.forEach((s) => {
          props.puddingGroup.remove(s.mesh);
          s.dispose();
        });
        props.tofuSlices = [];
      }

      if (cookState.justScooped) {
        cookState.justScooped = false;
        props.scoopAnimTimer = 0.72;
        const idx = props.tofuSlices.length;
        const cx = ((idx % 3) - 1) * 0.14;
        const cz = (Math.floor(idx / 3) - 0.5) * 0.16;
        const shapeParams = props.tofuSurface.carve(cx, cz, { length: 0.28, width: 0.2, depth: 0.055 });
        const slice = new TofuSlice({ shapeParams, material: props.tofuMat, seed: idx + 1 });
        slice.mesh.position.set(((idx % 2) - 0.5) * 0.06, 0.02, ((idx % 3) - 1) * 0.04);
        slice.mesh.rotation.y = idx * 0.75;
        slice.land({ bowlRadius: 0.45, bowlCurvature: 0.11, stackHeight: idx * 0.036 });
        props.puddingGroup.add(slice.mesh);
        props.tofuSlices.push(slice);
      }

      props.puddingGroup.visible = cookState.hasPudding;
      props.syrupMesh.visible = Boolean(cookState.base);
      props.shavedIce.visible = Boolean(cookState.base);
      if (cookState.base) props.syrupMat.color.setHex(cookState.base.colorNum);
      props.toppings.peanut.visible = cookState.toppings.includes('peanut');
      props.toppings.redbean.visible = cookState.toppings.includes('redbean');
      props.toppings.boba.visible = cookState.toppings.includes('boba');
    } else if (stallId === 'egg-cake') {
      const hadBatter = Boolean(props.hadBatter);
      props.hadBatter = cookState.hasBatter;
      const cakeAnchor = this.stallWorldAnchors.get('egg-cake');
      if (cakeAnchor && cookState.hasBatter && !hadBatter) {
        this.physics.spawnLiquidStream({ x: cakeAnchor.x - 0.1, y: 2.35, z: cakeAnchor.z + 0.1 }, 0xfde68a, {
          count: 68,
          spread: 0.22,
          duration: 0.4,
          preset: 'batter'
        });
      }
      if (!cookState.hasBatter) {
        props.batterFill = 0;
      } else if (!hadBatter) {
        props.batterFill = 0.05;
      }
      props.baking = cookState.hasBatter;
      props.targetLidAngle = cookState.lidClosed ? 0 : Math.PI * 0.72;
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

      const cakeFillT = Math.min(1, Math.max(0.08, props.batterFill || 0));
      const isBakedForm = cookState.lidClosed || cookState.bagged || bp >= 15;
      props.cakes.forEach((piece) => {
        if (piece.batterPool) {
          piece.batterPool.visible = cookState.hasBatter && !isBakedForm;
          piece.batterPool.scale.set(cakeFillT, 0.4 + cakeFillT * 0.6, cakeFillT);
        }
        piece.group.visible = cookState.hasBatter && isBakedForm;
        const showFill = Boolean(cookState.filling && cookState.filling.id !== 'original');
        piece.fillingDot.visible = showFill;
        if (showFill) piece.fillingMat.color.setHex(cookState.filling.colorNum);
      });
    } else if (stallId === 'bubble-tea') {
      const hadTea = Boolean(props.hadTea);
      props.hadTea = Boolean(cookState.tea);
      const bobaAnchor = this.stallWorldAnchors.get('bubble-tea');
      if (bobaAnchor && cookState.tea && !hadTea) {
        this.physics.spawnLiquidStream({ x: bobaAnchor.x, y: 2.82, z: bobaAnchor.z + 0.1 }, cookState.tea.colorNum, {
          count: 72,
          spread: 0.04,
          duration: 0.4,
          preset: 'tea'
        });
      }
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

    // 區分「抓握拖曳 3D 食材」、「拖曳環視」與「點擊攤位」
    let downX = 0;
    let downY = 0;
    let isDraggingFood = false;
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.68);
    const dragHitPoint = new THREE.Vector3();

    const getVisibleFoodHit = () => {
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const foodHits = this.raycaster.intersectObjects(this.physics.interactableMeshes, false);
      return foodHits.find((h) => {
        let obj = h.object;
        while (obj) {
          if (!obj.visible) return false;
          obj = obj.parent;
        }
        return true;
      });
    };

    this.renderer.domElement.addEventListener('pointerdown', (e) => {
      downX = e.clientX;
      downY = e.clientY;
      if (e.button !== 0) return;

      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.pointer, this.camera);
      const propHitDown = this.raycaster.intersectObjects(this.interactiveProps, false).find((h) => h.object.userData?.propAction);
      if (propHitDown) return;

      const visibleHit = getVisibleFoodHit();
      if (visibleHit?.object?.userData?.physicsKey) {
        const key = visibleHit.object.userData.physicsKey;
        dragPlane.constant = -visibleHit.point.y;
        if (this.physics.startDrag(key, visibleHit.point)) {
          isDraggingFood = true;
          this.controls.enabled = false;
          this.renderer.domElement.style.cursor = 'grabbing';
        }
      }
    });

    this.renderer.domElement.addEventListener('pointermove', (e) => {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (isDraggingFood) {
        this.raycaster.setFromCamera(this.pointer, this.camera);
        if (this.raycaster.ray.intersectPlane(dragPlane, dragHitPoint)) {
          this.physics.moveDrag(dragHitPoint);
        }
        return;
      }

      // 優先檢查是否懸停於可點擊的桌上 3D 素材（罐子、水果盤、醬料瓶等）
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const propHits = this.raycaster.intersectObjects(this.interactiveProps, false);
      const propHit = propHits.find((h) => h.object.userData?.propAction);

      if (this.hoveredProp && this.hoveredProp !== propHit?.object?.userData?.propAction?.root) {
        const base = this.hoveredProp.userData.baseScale || new THREE.Vector3(1, 1, 1);
        this.hoveredProp.scale.copy(base);
        this.hoveredProp = null;
      }

      if (propHit) {
        const info = propHit.object.userData.propAction;
        this.hoveredProp = info.root;
        const base = info.root.userData.baseScale || new THREE.Vector3(1, 1, 1);
        info.root.scale.set(base.x * 1.09, base.y * 1.09, base.z * 1.09);
        this.renderer.domElement.style.cursor = 'pointer';
        if (this.propHoverTip) {
          this.propHoverTip.textContent = info.label;
          this.propHoverTip.style.left = `${e.clientX}px`;
          this.propHoverTip.style.top = `${e.clientY}px`;
          this.propHoverTip.classList.remove('hidden');
        }
        return;
      }

      if (this.propHoverTip) {
        this.propHoverTip.classList.add('hidden');
      }

      this.raycaster.setFromCamera(this.pointer, this.camera);
      const propHitDown = this.raycaster.intersectObjects(this.interactiveProps, false).find((h) => h.object.userData?.propAction);
      if (propHitDown) return;

      const visibleHit = getVisibleFoodHit();
      this.renderer.domElement.style.cursor = visibleHit ? 'grab' : '';
    });

    this.renderer.domElement.addEventListener('pointerup', (e) => {
      if (isDraggingFood) {
        this.physics.endDrag();
        isDraggingFood = false;
        this.controls.enabled = true;
        this.renderer.domElement.style.cursor = '';
        return;
      }

      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.pointer, this.camera);

      // 優先觸發點擊桌上 3D 素材（例如點桌上草莓粉罐倒糖粉！）
      const propHits = this.raycaster.intersectObjects(this.interactiveProps, false);
      const propHit = propHits.find((h) => h.object.userData?.propAction);
      if (propHit) {
        const info = propHit.object.userData.propAction;
        this.playPropUseAnimation(info.root);
        this.onPropAction?.(info.stallId, info.actionType, info.actionValue);
        return;
      }

      const hits = this.raycaster.intersectObjects(this.clickableMeshes, false);
      if (hits.length > 0 && hits[0].object.userData?.stallId) {
        this.onStallClicked?.(hits[0].object.userData.stallId);
      }
    });
  }

  handleResize() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const aspect = width / Math.max(height, 1);
    this.camera.fov = aspect < 1 ? Math.min(68, 45 / Math.pow(aspect, 0.36)) : 45;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer?.setSize(width, height);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;
    this.liquidTimeUniform.value = t;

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

    // 玩家靜止掌廚時，加入極輕微的第一人稱呼吸感，提升臨場沉浸感
    if (!this.isCameraTransitioning && this.heroShotTimer <= 0) {
      this.camera.position.y += Math.sin(t * 1.45) * 0.0008;
    }

    // 燈籠微風搖曳
    this.lanterns.forEach((item) => {
      item.mesh.rotation.z = Math.sin(t * 1.8 + item.phase) * 0.1;
    });

    // 各攤位即時動態演出
    const cotton = this.stallProps.get('cotton-candy');
    if (cotton) cotton.candyGroup.rotation.y += dt * (cotton.spinning ? 10 : 1.5);

    // 糖葫蘆裹糖沾鍋 & 大冰盆冰鎮動態演出
    const tanghulu = this.stallProps.get('tanghulu');
    if (tanghulu) {
      const yTop = 1.51;
      if (tanghulu.dipTimer > 0) {
        tanghulu.dipTimer -= dt;
        const p = Math.sin(Math.max(0, tanghulu.dipTimer / 0.85) * Math.PI);
        tanghulu.skewerGroup.position.set(0.18 - p * 1.1, yTop + 0.72 - p * 0.38, 0.16 - p * 0.08);
        tanghulu.skewerGroup.rotation.z = p * 0.55;
        tanghulu.skewerGroup.rotation.y += dt * 7.5;
      } else if (tanghulu.chillTimer > 0) {
        tanghulu.chillTimer -= dt;
        const p = Math.sin(Math.max(0, tanghulu.chillTimer / 0.78) * Math.PI);
        tanghulu.skewerGroup.position.set(0.18 + p * 1.2, yTop + 0.72 - p * 0.42, 0.16 + p * 0.2);
        tanghulu.skewerGroup.rotation.z = -p * 0.48;
      } else {
        tanghulu.skewerGroup.position.set(0.18, yTop + 0.72, 0.16);
        tanghulu.skewerGroup.rotation.z = 0;
        tanghulu.skewerGroup.rotation.y += dt * 0.8;
      }
    }

    const tako = this.stallProps.get('takoyaki');
    if (tako) {
      if (tako.cooking && tako.batterFill < 1) {
        tako.batterFill = Math.min(1, tako.batterFill + dt * 1.55);
        const fillT = Math.min(1, Math.max(0.05, tako.batterFill));
        tako.balls.forEach(({ mesh }) => {
          if (mesh.visible && mesh.scale.y < 0.72) {
            mesh.scale.set(0.55 + fillT * 0.45, 0.14 + fillT * 0.54, 0.55 + fillT * 0.45);
          }
        });
      }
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
      // 鎖定章魚丸子水平槽位，絕對不滾出烤盤亂跑；並同步配料、醬汁帽、美乃滋與柴魚片座標
      tako.balls.forEach(({ mesh, baseX, baseZ }, idx) => {
        mesh.position.x = baseX;
        mesh.position.z = baseZ;
        if (mesh.position.y < 1.51 + 0.33) mesh.position.y = 1.51 + 0.33;
        const bx = mesh.position.x;
        const by = mesh.position.y;
        const bz = mesh.position.z;
        if (tako.octoBits[idx]) tako.octoBits[idx].position.set(bx, by + 0.145, bz);
        if (tako.sauces[idx]) tako.sauces[idx].mesh.position.set(bx, by + 0.01, bz);
        if (tako.mayoLines[idx]) tako.mayoLines[idx].position.set(bx, by + 0.20, bz);
        if (tako.bonitoGroups[idx]) tako.bonitoGroups[idx].group.position.set(bx, by + 0.21, bz);
      });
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
      if (steak.sizzling && Math.random() < 0.26) {
        this.spawnSteam(this.stallWorldAnchors.get('steak'), 0xffffff);
      }
      if (steak.sauceMesh && steak.steakMesh) {
        steak.sauceMesh.position.set(
          steak.steakMesh.position.x,
          steak.steakMesh.position.y + 0.135,
          steak.steakMesh.position.z
        );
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
      if (eggCake.baking && eggCake.batterFill < 1) {
        eggCake.batterFill = Math.min(1, eggCake.batterFill + dt * 1.65);
        const cakeFillT = Math.min(1, Math.max(0.08, eggCake.batterFill));
        eggCake.cakes.forEach((piece) => {
          if (piece.batterPool && piece.batterPool.visible) {
            piece.batterPool.scale.set(cakeFillT, 0.4 + cakeFillT * 0.6, cakeFillT);
          }
        });
      }
      eggCake.lidPivot.rotation.x += (eggCake.targetLidAngle - eggCake.lidPivot.rotation.x) * Math.min(1, dt * 8);
      if (eggCake.baking && Math.random() < 0.22) {
        this.spawnSteam(this.stallWorldAnchors.get('egg-cake'), 0xfffbeb);
      }
    }

    const boba = this.stallProps.get('bubble-tea');
    if (boba && boba.shakeTimer > 0) {
      boba.shakeTimer -= dt;
      boba.cupGroup.rotation.z = Math.sin(t * 42) * 0.24;
      boba.cupGroup.position.y = 1.51 + 0.30 + Math.abs(Math.sin(t * 28)) * 0.16;
    } else if (boba) {
      boba.cupGroup.rotation.z *= 0.85;
      boba.cupGroup.position.y = 1.51 + 0.30;
    }

    // 熱食攤位持續冒出細微真實熱氣煙火氣
    this.ambientSteamTimer += dt;
    if (this.ambientSteamTimer >= 0.55) {
      this.ambientSteamTimer = 0;
      const hotStalls = ['steak', 'noodles', 'stinky-tofu', 'fried-chicken', 'takoyaki'];
      const pickedId = hotStalls[Math.floor(Math.random() * hotStalls.length)];
      const anchor = this.stallWorldAnchors.get(pickedId);
      if (anchor && this.particles.length < 45) {
        this.spawnSteam(anchor, 0xffffff);
      }
    }

    // 豆花攤：真實平頭勺弧線舀取豆花片 + 軟體木桶表面 & 碗內薄片彈晃模擬
    const puddingProps = this.stallProps.get('tofu-pudding');
    if (puddingProps && puddingProps.scoop) {
      puddingProps.tofuSurface?.update(dt);
      puddingProps.tofuSlices?.forEach((s) => s.update(dt));

      if (puddingProps.scoopAnimTimer > 0) {
        puddingProps.scoopAnimTimer = Math.max(0, puddingProps.scoopAnimTimer - dt);
        const p = 1 - puddingProps.scoopAnimTimer / 0.72;
        const arc = Math.sin(p * Math.PI);
        puddingProps.scoop.position.x = puddingProps.scoopBasePos.x + p * 1.25;
        puddingProps.scoop.position.y = puddingProps.scoopBasePos.y + arc * 0.36;
        puddingProps.scoop.position.z = puddingProps.scoopBasePos.z + p * 0.1;
        puddingProps.scoop.rotation.z = p > 0.65 ? -0.95 : -0.1;
        puddingProps.scoopSlice.visible = p > 0.1 && p < 0.78;
        if (puddingProps.scoopSoftSlice) {
          puddingProps.scoopSoftSlice.setInertia({ x: 1.5, y: (arc - 0.5) * 1.2, z: 0 });
          puddingProps.scoopSoftSlice.update(dt);
        }
      } else {
        puddingProps.scoop.position.set(
          puddingProps.scoopBasePos.x,
          puddingProps.scoopBasePos.y,
          puddingProps.scoopBasePos.z
        );
        puddingProps.scoop.rotation.z = -0.45;
        puddingProps.scoopSlice.visible = false;
      }
    }

    // 瓶罐拿起移動到料理上方、傾斜倒醬／上下抖動灑粉並歸位動畫
    for (let i = this.activePropAnims.length - 1; i >= 0; i--) {
      const a = this.activePropAnims[i];
      a.timer += dt;
      const p = Math.min(1, a.timer / a.duration);
      if (p >= 1) {
        a.root.position.copy(a.origPos);
        a.root.rotation.copy(a.origRot);
        this.activePropAnims.splice(i, 1);
        continue;
      }
      // 0~0.25 飛起移動；0.25~0.75 傾斜倒出或抖動灑粉；0.75~1.0 平順放回桌面
      let moveT = 1;
      if (p < 0.25) moveT = p / 0.25;
      else if (p > 0.75) moveT = (1 - p) / 0.25;
      const ease = moveT * moveT * (3 - 2 * moveT);

      a.root.position.lerpVectors(a.origPos, a.targetPos, ease);
      if (p >= 0.2 && p <= 0.8) {
        if (a.mode === 'shake') {
          a.root.rotation.z = a.origRot.z + Math.PI * 0.78;
          a.root.position.y += Math.sin(p * Math.PI * 10) * 0.06;
        } else {
          a.root.rotation.z = a.origRot.z + Math.PI * 0.52;
        }
      } else {
        a.root.rotation.z = a.origRot.z;
      }
    }

    // 推進 Rapier 物理世界與 PBF MarchingCubes 連續流體系統
    this.physics.step(dt);
    this.fluid.update(dt);

    // 夜市大道 14 位真人遊客逛街走路動畫（支援 Quaternius 真實骨骼蒙皮關節彎曲）
    this.walkers.forEach((w) => {
      const applyPose = (swing, isPaused) => {
        if (w.bones && this.setBoneModelAngles) {
          const { bones } = w;
          const legSwing = isPaused ? 0 : swing;
          const upLegL = bones.UpperLegL || bones['UpperLeg.L'];
          const upLegR = bones.UpperLegR || bones['UpperLeg.R'];
          const lowLegL = bones.LowerLegL || bones['LowerLeg.L'];
          const lowLegR = bones.LowerLegR || bones['LowerLeg.R'];
          const upArmL = bones.UpperArmL || bones['UpperArm.L'];
          const upArmR = bones.UpperArmR || bones['UpperArm.R'];
          const lowArmL = bones.LowerArmL || bones['LowerArm.L'];
          const lowArmR = bones.LowerArmR || bones['LowerArm.R'];
          const torso = bones.Torso;

          this.setBoneModelAngles(upLegL, legSwing, 0, 0);
          this.setBoneModelAngles(upLegR, -legSwing, 0, 0);
          this.setBoneModelAngles(lowLegL, isPaused ? 0 : Math.max(0, -legSwing) * 0.85, 0, 0);
          this.setBoneModelAngles(lowLegR, isPaused ? 0 : Math.max(0, legSwing) * 0.85, 0, 0);
          this.setBoneModelAngles(upArmL, isPaused ? 0.08 : -legSwing * 0.55, 0, -1.25);
          this.setBoneModelAngles(upArmR, isPaused ? 0.08 : legSwing * 0.55, 0, 1.25);
          this.setBoneModelAngles(lowArmL, -0.24, 0, 0);
          this.setBoneModelAngles(lowArmR, -0.24, 0, 0);
          this.setBoneModelAngles(torso, 0, isPaused ? 0 : legSwing * 0.14, 0);
          return;
        }
        const lLeg = w.group.getObjectByName('leftLegPivot');
        const rLeg = w.group.getObjectByName('rightLegPivot');
        const lArm = w.group.getObjectByName('leftArmPivot');
        const rArm = w.group.getObjectByName('rightArmPivot');
        const factor = isPaused ? 0 : 1;
        if (lLeg) lLeg.rotation.x = swing * factor;
        if (rLeg) rLeg.rotation.x = -swing * factor;
        if (lArm) lArm.rotation.x = -swing * 0.72 * factor;
        if (rArm) rArm.rotation.x = swing * 0.72 * factor;
      };

      if (w.pauseTimer > 0) {
        w.pauseTimer -= dt;
        applyPose(0, true);
        return;
      }

      const dx = w.targetX - w.group.position.x;
      const dz = w.targetZ - w.group.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.35) {
        w.targetX = (Math.random() - 0.5) * 4.0;
        w.targetZ = -15 + Math.random() * 28;
        w.pauseTimer = 0.8 + Math.random() * 2.2;
        return;
      }

      let vx = (dx / dist) * w.speed;
      let vz = (dz / dist) * w.speed;

      // 障礙物避讓：繞開圓桌、塑膠凳、路燈與攤位顧客，絕不穿模！
      for (let oi = 0; oi < this.walkObstacles.length; oi++) {
        const ob = this.walkObstacles[oi];
        const ox = w.group.position.x - ob.x;
        const oz = w.group.position.z - ob.z;
        const od = Math.hypot(ox, oz);
        const safeR = ob.r + 0.38;
        if (od < safeR && od > 0.001) {
          const push = ((safeR - od) / safeR) * 2.6;
          vx += (ox / od) * push;
          vz += (oz / od) * push;
        }
      }

      const vLen = Math.hypot(vx, vz) || 1;
      vx = (vx / vLen) * w.speed;
      vz = (vz / vLen) * w.speed;

      w.group.position.x = Math.max(-2.35, Math.min(2.35, w.group.position.x + vx * dt));
      w.group.position.z += vz * dt;

      const targetYaw = Math.atan2(vx, vz);
      let diff = targetYaw - w.group.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      w.group.rotation.y += diff * Math.min(1, dt * 6);

      w.walkPhase += dt * w.speed * 5.2;
      const swing = Math.sin(w.walkPhase) * 0.52;
      w.group.position.y = Math.abs(Math.sin(w.walkPhase)) * 0.032;
      applyPose(swing, false);
    });

    // 顧客自然呼吸與頭部張望微動
    let custIdx = 0;
    this.customers.forEach((c) => {
      custIdx += 1;
      const phase = custIdx * 1.1;
      if (c.happyTimer > 0) {
        c.happyTimer -= dt;
        c.group.position.y = Math.abs(Math.sin(t * 14)) * 0.42;
      } else {
        c.group.position.y = Math.sin(t * 2.2 + phase) * 0.018;
      }
      const head = c.group.getObjectByName('customerHead');
      if (head) {
        head.rotation.y = Math.sin(t * 1.1 + phase) * 0.14;
        head.rotation.x = Math.sin(t * 1.7 + phase) * 0.05;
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

    this.composer.render();
  }
}
