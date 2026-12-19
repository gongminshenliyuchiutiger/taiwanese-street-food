/**
 * 臺灣街頭小吃 3D 遊戲系統 - 核心遊戲邏輯與九大攤位頭家互動系統
 * 全介面僅使用 Font Awesome 6 圖示，不使用一般 emoji
 */

import {
  STALLS,
  getStallById,
  getChefStampForCombo,
  generateOrderForStall,
  buildTasteReview,
  getDailySummaryReport
} from './stallsData.js?v=24';
import { NightMarket3DScene } from './scene3d.js?v=37';
import { sound } from './sound.js?v=24';

const SAVE_KEY = 'tw_street_food_3d_save_v2';

class StreetFoodGame {
  constructor() {
    // 玩家經營資料（自動存檔至 localStorage）
    this.save = this.loadSave();

    // 遊戲當前視角與攤位
    this.isOverview = false;
    this.currentStallId = 'cotton-candy';

    // 各攤位目前的顧客訂單、料理臺即時狀態與熟客老樣子記憶
    this.orders = new Map();
    this.cookStates = new Map();
    this.regularMemories = new Map();

    // 今日營業進度（每 5 單自動打烊結算，也可隨時手動結算）
    this.shiftTarget = 5;
    this.dailyLogs = [];
    this.isServingTransition = false;

    // 初始化所有攤位狀態
    STALLS.forEach((stall) => {
      this.cookStates.set(stall.id, this.createInitialCookState(stall.id));
      this.orders.set(stall.id, generateOrderForStall(stall.id, this.getStallLevel(stall.id)));
    });

    // DOM 元素參照
    this.dom = {
      canvasContainer: document.getElementById('canvas-container'),
      toastLayer: document.getElementById('floating-toast-layer'),
      stallNavViewport: document.getElementById('stall-nav-viewport'),
      stallNavPrev: document.getElementById('stall-nav-prev'),
      stallNavNext: document.getElementById('stall-nav-next'),
      stallNavList: document.getElementById('stall-nav-list'),
      btnRecenterCam: document.getElementById('btn-recenter-cam'),
      btnToggleOrder: document.getElementById('btn-toggle-order'),
      orderCollapsibleBody: document.getElementById('order-collapsible-body'),
      hudMoney: document.getElementById('hud-money'),
      hudServed: document.getElementById('hud-served'),
      hudCombo: document.getElementById('hud-combo'),
      hudStars: document.getElementById('hud-stars'),
      hudDayLabel: document.getElementById('hud-day-label'),
      hudShift: document.getElementById('hud-shift'),
      gameStage: document.querySelector('.game-stage'),
      btnCloseDay: document.getElementById('btn-close-day'),
      btnOverview: document.getElementById('btn-overview'),
      btnCultureModal: document.getElementById('btn-culture-modal'),
      btnUpgradeModal: document.getElementById('btn-upgrade-modal'),
      btnSound: document.getElementById('btn-sound'),
      btnHelp: document.getElementById('btn-help'),
      btnResetSave: document.getElementById('btn-reset-save'),
      stampOverlay: document.getElementById('stamp-overlay'),
      stampIcon: document.getElementById('stamp-icon'),
      stampTitle: document.getElementById('stamp-title'),
      reviewOverlay: document.getElementById('review-overlay'),
      reviewCard: document.getElementById('review-card'),
      reviewDishTitle: document.getElementById('review-dish-title'),
      reviewStars: document.getElementById('review-stars'),
      reviewComment: document.getElementById('review-comment'),
      reviewMeta: document.getElementById('review-meta'),
      orderPanel: document.getElementById('order-panel'),
      overviewBanner: document.getElementById('overview-banner'),
      overviewQuickActions: document.getElementById('overview-quick-actions'),
      controlDock: document.getElementById('control-dock'),
      dockHintText: document.getElementById('dock-hint-text'),
      dockControls: document.getElementById('dock-controls'),
      currentStallIcon: document.getElementById('current-stall-icon'),
      currentStallName: document.getElementById('current-stall-name'),
      currentStallLevel: document.getElementById('current-stall-level'),
      currentStallPrice: document.getElementById('current-stall-price'),
      currentStallDesc: document.getElementById('current-stall-desc'),
      customerAvatar: document.getElementById('customer-avatar'),
      customerName: document.getElementById('customer-name'),
      customerTypeBadge: document.getElementById('customer-type-badge'),
      btnPeekRegular: document.getElementById('btn-peek-regular'),
      customerMood: document.getElementById('customer-mood'),
      customerQuote: document.getElementById('customer-quote'),
      orderReward: document.getElementById('order-reward'),
      patiencePercent: document.getElementById('patience-percent'),
      patienceFill: document.getElementById('patience-fill'),
      orderRequirements: document.getElementById('order-requirements'),
      cookingStatusContent: document.getElementById('cooking-status-content'),
      cultureModal: document.getElementById('culture-modal'),
      cultureGrid: document.getElementById('culture-grid'),
      upgradeModal: document.getElementById('upgrade-modal'),
      upgradeList: document.getElementById('upgrade-list'),
      helpModal: document.getElementById('help-modal'),
      dailySummaryModal: document.getElementById('daily-summary-modal'),
      summaryDayBadge: document.getElementById('summary-day-badge'),
      summaryStamp: document.getElementById('summary-stamp'),
      summaryQuote: document.getElementById('summary-quote'),
      summaryServed: document.getElementById('summary-served'),
      summaryRate: document.getElementById('summary-rate'),
      summaryDisasters: document.getElementById('summary-disasters'),
      summaryEarned: document.getElementById('summary-earned'),
      summaryHighlights: document.getElementById('summary-highlights'),
      btnDownloadCert: document.getElementById('btn-download-certificate'),
      btnNextDay: document.getElementById('btn-next-day')
    };

    // 啟動 3D 夜市引擎（支援點擊攤位與直接點擊桌上 3D 素材互動）
    this.scene3d = new NightMarket3DScene(
      this.dom.canvasContainer,
      (stallId) => {
        sound.playClick(600);
        this.selectStall(stallId);
      },
      (stallId, actionType, actionValue) => {
        this.handlePropAction(stallId, actionType, actionValue);
      }
    );

    this.renderStallNav();
    this.renderOverviewQuickButtons();
    this.bindGlobalUI();
    this.updateHUD();
    this.selectStall(this.currentStallId);

    // 啟動即時烹飪與顧客耐心迴圈 (每 100ms)
    this.lastTick = performance.now();
    this.tickLoop();
  }

  /** 載入存檔 */
  loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          money: parsed.money ?? 100,
          served: parsed.served ?? 0,
          combo: parsed.combo ?? 0,
          stars: parsed.stars ?? 5.0,
          day: parsed.day ?? 1,
          levels: parsed.levels ?? {},
          servedByStall: parsed.servedByStall ?? {}
        };
      }
    } catch {
      // 略過讀取錯誤
    }
    return { money: 100, served: 0, combo: 0, stars: 5.0, day: 1, levels: {}, servedByStall: {} };
  }

  /** 儲存進度 */
  persistSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.save));
    } catch {
      // 略過儲存錯誤
    }
  }

  getStallLevel(stallId) {
    return this.save.levels[stallId] || 1;
  }

  /** 建立各攤位初始料理臺狀態 */
  createInitialCookState(stallId) {
    switch (stallId) {
      case 'cotton-candy':
        return { flavor: null, size: 0, isSpinning: false };
      case 'tanghulu':
        return { skewered: [], glazed: false, chilled: false };
      case 'takoyaki':
        return { hasBatter: false, hasOctopus: false, cookProgress: 0, flipped: false, sauce: null, justFlipped: false };
      case 'steak':
        return { onGrill: false, donenessProgress: 0, stopped: false, hasNoodles: false, hasEgg: false, sauce: null, justFlipped: false };
      case 'noodles':
        return { noodleType: null, inPot: false, boilProgress: 0, inBowl: false, hasBroth: false, toppings: [] };
      case 'stinky-tofu':
        return { inFryer: false, fryProgress: 0, plated: false, spice: null, hasKimchi: false };
      case 'fried-chicken':
        return { inFryer: false, fryProgress: 0, drained: false, powder: null, cutOption: null };
      case 'tofu-pudding':
        return { hasPudding: false, scoops: 0, base: null, toppings: [] };
      case 'egg-cake':
        return { hasBatter: false, filling: null, lidClosed: false, bakeProgress: 0, bagged: false };
      case 'bubble-tea':
        return { hasPearls: false, tea: null, ice: null, shaken: false, justShaken: false };
      default:
        return {};
    }
  }

  /** 渲染上方攤位切換導覽列 */
  renderStallNav() {
    this.dom.stallNavList.innerHTML = STALLS.map((stall) => {
      const lv = this.getStallLevel(stall.id);
      const active = !this.isOverview && this.currentStallId === stall.id ? 'active' : '';
      return `
        <button class="stall-tab-btn ${active}" data-stall-id="${stall.id}">
          <i class="${stall.icon}"></i>
          <span>${stall.shortName}</span>
          <span class="stall-tab-lv">Lv.${lv}</span>
        </button>
      `;
    }).join('');

    this.dom.stallNavList.querySelectorAll('.stall-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick(540);
        this.selectStall(btn.dataset.stallId);
      });
    });

    // 讓目前選中的攤位按鈕平滑捲動至導覽列置中
    const activeBtn = this.dom.stallNavList.querySelector('.stall-tab-btn.active');
    if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }

  /** 渲染全景模式下的快速進攤按鈕 */
  renderOverviewQuickButtons() {
    this.dom.overviewQuickActions.innerHTML = STALLS.map((stall) => `
      <button class="action-btn" data-overview-stall="${stall.id}">
        <i class="${stall.icon}"></i> ${stall.shortName}
      </button>
    `).join('');

    this.dom.overviewQuickActions.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick(580);
        this.selectStall(btn.dataset.overviewStall);
      });
    });
  }

  /** 綁定頂部按鈕與彈窗事件 */
  bindGlobalUI() {
    // 攤位列左右快捷滑動按鈕
    this.dom.stallNavPrev?.addEventListener('click', () => {
      this.dom.stallNavViewport?.scrollBy({ left: -240, behavior: 'smooth' });
    });
    this.dom.stallNavNext?.addEventListener('click', () => {
      this.dom.stallNavViewport?.scrollBy({ left: 240, behavior: 'smooth' });
    });

    // 右上角「回正視角」按鈕
    this.dom.btnRecenterCam?.addEventListener('click', () => {
      sound.playClick(500);
      if (this.isOverview) {
        this.scene3d.focusOverview();
      } else {
        this.scene3d.focusStall(this.currentStallId);
      }
    });

    // 左側訂單卡一鍵收合／展開（點擊整個標題列或按鈕皆可切換，方便手機操作）
    const toggleOrderPanel = () => {
      sound.playClick(480);
      const isHidden = this.dom.orderCollapsibleBody?.classList.toggle('hidden');
      this.dom.btnToggleOrder?.classList.toggle('collapsed', Boolean(isHidden));
    };
    const stallCompactBar = this.dom.btnToggleOrder?.closest('.stall-compact-bar');
    if (stallCompactBar) {
      stallCompactBar.style.cursor = 'pointer';
      stallCompactBar.addEventListener('click', toggleOrderPanel);
    } else {
      this.dom.btnToggleOrder?.addEventListener('click', toggleOrderPanel);
    }

    // Esc 鍵快速關閉彈窗
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        [this.dom.cultureModal, this.dom.upgradeModal, this.dom.helpModal, this.dom.dailySummaryModal].forEach((m) =>
          m?.classList.add('hidden')
        );
      }
    });

    // 今日收攤結算按鈕
    this.dom.btnCloseDay?.addEventListener('click', () => {
      sound.playClosingBell();
      this.openDailySummary();
    });

    // 熟客「老樣子」偷看小抄按鈕
    this.dom.btnPeekRegular?.addEventListener('click', () => {
      const order = this.orders.get(this.currentStallId);
      if (!order || !order.isRegularMystery) return;
      sound.playClick(540);
      order.peekedHint = true;
      this.renderOrderCard();
      this.showToast('偷偷瞄了一眼熟客筆記本！（過關少拿記憶加成）', 'warn', 'fa-solid fa-note-sticky');
    });

    // 結算單：直接下載分數證書 PNG
    this.dom.btnDownloadCert?.addEventListener('click', () => {
      sound.playClick(620);
      this.downloadScoreCertificate();
      this.showToast('已下載今日夜市分數證書！', 'success', 'fa-solid fa-award');
    });

    // 結算單：開張下一天
    this.dom.btnNextDay?.addEventListener('click', () => {
      sound.playCashRegister();
      this.startNextDay();
    });

    this.dom.btnOverview.addEventListener('click', () => {
      sound.playClick(460);
      if (this.isOverview) {
        this.selectStall(this.currentStallId);
      } else {
        this.enterOverview();
      }
    });

    this.dom.btnCultureModal.addEventListener('click', () => {
      sound.playClick(580);
      this.renderCultureModal();
      this.dom.cultureModal.classList.remove('hidden');
    });

    this.dom.btnUpgradeModal.addEventListener('click', () => {
      sound.playClick(560);
      this.renderUpgradeModal();
      this.dom.upgradeModal.classList.remove('hidden');
    });

    this.dom.btnHelp.addEventListener('click', () => {
      sound.playClick(520);
      this.dom.helpModal.classList.remove('hidden');
    });

    this.dom.btnSound.addEventListener('click', () => {
      const enabled = sound.toggle();
      this.dom.btnSound.innerHTML = enabled
        ? '<i class="fa-solid fa-volume-high"></i>'
        : '<i class="fa-solid fa-volume-xmark"></i>';
      if (enabled) sound.playClick(620);
    });

    this.dom.btnResetSave.addEventListener('click', () => {
      if (window.confirm('確定要重置所有夜市資金與攤位等級嗎？')) {
        localStorage.removeItem(SAVE_KEY);
        this.save = { money: 100, served: 0, combo: 0, stars: 5.0, levels: {}, servedByStall: {} };
        this.updateHUD();
        this.renderStallNav();
        this.renderUpgradeModal();
        this.showToast('已重置存檔，重新開始夜市創業！', 'warn', 'fa-solid fa-rotate-left');
      }
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick(420);
        const modalId = btn.getAttribute('data-close-modal');
        document.getElementById(modalId)?.classList.add('hidden');
      });
    });

    // 點擊背景遮罩關閉彈窗
    [this.dom.cultureModal, this.dom.upgradeModal, this.dom.helpModal, this.dom.dailySummaryModal].forEach((backdrop) => {
      backdrop?.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.add('hidden');
      });
    });
  }

  /** 處理玩家直接點擊 3D 攤位桌上的罐子、配料盤與器具 */
  handlePropAction(stallId, actionType, actionValue) {
    if (this.isOverview || this.currentStallId !== stallId) {
      this.selectStall(stallId);
    }
    const stall = getStallById(stallId);
    const state = this.cookStates.get(stallId);
    if (!stall || !state) return;

    if (stallId === 'cotton-candy') {
      if (actionType === 'flavor') {
        const f = stall.flavors.find((x) => x.id === actionValue);
        if (!f) return;
        sound.playPowderShake();
        state.flavor = f;
        this.showToast(`從糖粉罐倒入「${f.label}」！`, 'success', 'fa-solid fa-jar');
      } else if (actionType === 'spin') {
        if (!state.flavor) {
          sound.playError();
          this.showToast('請先點右邊的糖粉罐選口味喔！', 'warn', 'fa-solid fa-jar');
          return;
        }
        sound.playSpin();
        state.size = Math.min(115, state.size + 14);
        state.isSpinning = true;
        setTimeout(() => { state.isSpinning = false; this.syncVisual(stallId); }, 280);
      }
    } else if (stallId === 'tanghulu') {
      if (actionType === 'fruit' && state.skewered.length < 3) {
        const f = stall.fruits.find((x) => x.id === actionValue);
        if (f) { sound.playPop(); state.skewered.push(f); }
      } else if (actionType === 'glaze' && state.skewered.length === 3 && !state.glazed) {
        sound.playSizzle(0.28);
        state.glazed = true;
      } else if (actionType === 'chill' && state.glazed && !state.chilled) {
        sound.playClick(760);
        state.chilled = true;
      }
    } else if (stallId === 'takoyaki') {
      if (actionType === 'batter' && !state.hasBatter) {
        sound.playSizzle(0.25); state.hasBatter = true;
      } else if (actionType === 'octopus' && state.hasBatter && !state.hasOctopus) {
        sound.playPop(); state.hasOctopus = true;
      } else if (actionType === 'flip' && state.hasBatter && state.hasOctopus && !state.flipped) {
        sound.playPop(); state.flipped = true; state.justFlipped = true;
      } else if (actionType === 'sauce') {
        if (!state.flipped) {
          this.showToast('請先用鐵針翻面煎烤，再淋上醬料！', 'warn', 'fa-solid fa-fire');
        } else {
          const s = stall.sauces.find((x) => x.id === actionValue);
          if (s) { sound.playPowderShake(); state.sauce = s; }
        }
      }
    } else if (stallId === 'steak') {
      if (actionType === 'grill' && !state.onGrill) {
        sound.playSizzle(0.42); state.onGrill = true;
      } else if (actionType === 'flip' && state.onGrill && !state.stopped) {
        sound.playSizzle(0.32); state.stopped = true; state.justFlipped = true;
      } else if (actionType === 'noodles' && state.onGrill && !state.hasNoodles) {
        sound.playPop(); state.hasNoodles = true;
      } else if (actionType === 'egg' && state.onGrill && !state.hasEgg) {
        sound.playSizzle(0.28); state.hasEgg = true;
      } else if (actionType === 'sauce') {
        if (!state.onGrill) {
          this.showToast('請先把生牛排放上鐵板煎烤再淋醬！', 'warn', 'fa-solid fa-fire');
        } else {
          const s = stall.sauces.find((x) => x.id === actionValue);
          if (s) { sound.playSizzle(0.32); state.sauce = s; }
        }
      }
    } else if (stallId === 'noodles') {
      if (actionType === 'noodle' && !state.inPot && !state.inBowl) {
        const n = stall.noodleTypes.find((x) => x.id === actionValue);
        if (n) { sound.playLadleSplash(); state.noodleType = n; state.inPot = true; }
      } else if (actionType === 'scoop' && state.inPot && !state.inBowl) {
        sound.playLadleSplash(); state.inPot = false; state.inBowl = true;
      } else if (actionType === 'broth' && state.inBowl && !state.hasBroth) {
        sound.playLadleSplash(); state.hasBroth = true;
      } else if (actionType === 'topping' && state.inBowl && !state.toppings.includes(actionValue)) {
        sound.playPop(); state.toppings.push(actionValue);
      }
    } else if (stallId === 'stinky-tofu') {
      if (actionType === 'fry' && !state.inFryer && !state.plated) {
        sound.playDeepFry(0.5); state.inFryer = true;
      } else if (actionType === 'plate' && state.inFryer && !state.plated) {
        sound.playClick(620); state.inFryer = false; state.plated = true;
      } else if (actionType === 'spice' && state.plated) {
        const sp = stall.spiceLevels.find((x) => x.id === actionValue);
        if (sp) { sound.playClick(600); state.spice = sp; }
      } else if (actionType === 'kimchi' && state.plated && !state.hasKimchi) {
        sound.playPop(); state.hasKimchi = true;
      }
    } else if (stallId === 'fried-chicken') {
      if (actionType === 'fry' && !state.inFryer && !state.drained) {
        sound.playDeepFry(0.55); state.inFryer = true;
      } else if (actionType === 'drain' && state.inFryer && !state.drained) {
        sound.playClick(620); state.inFryer = false; state.drained = true;
      } else if (actionType === 'powder' && state.drained) {
        const pw = stall.powders.find((x) => x.id === actionValue);
        if (pw) { sound.playPowderShake(); state.powder = pw; }
      } else if (actionType === 'cut' && state.drained) {
        const co = stall.cutOptions.find((x) => x.id === actionValue);
        if (co) { sound.playClick(640); state.cutOption = co; }
      }
    } else if (stallId === 'tofu-pudding') {
      if (actionType === 'scoop' && (state.scoops || 0) < 5) {
        sound.playLadleSplash();
        state.scoops = (state.scoops || 0) + 1;
        state.hasPudding = true;
        state.justScooped = true;
      } else if (actionType === 'base' && state.hasPudding) {
        const b = stall.bases.find((x) => x.id === actionValue);
        if (b) { sound.playLadleSplash(); state.base = b; }
      } else if (actionType === 'topping' && state.hasPudding && !state.toppings.includes(actionValue)) {
        sound.playPop(); state.toppings.push(actionValue);
      }
    } else if (stallId === 'egg-cake') {
      if (actionType === 'batter' && !state.hasBatter) {
        sound.playLadleSplash(); state.hasBatter = true;
      } else if (actionType === 'filling' && state.hasBatter && !state.lidClosed && !state.bagged) {
        const fl = stall.fillings.find((x) => x.id === actionValue);
        if (fl) { sound.playPop(); state.filling = fl; }
      } else if (actionType === 'toggleLid' && state.hasBatter) {
        if (!state.lidClosed && !state.bagged) {
          sound.playSizzle(0.32); state.lidClosed = true;
        } else if (state.lidClosed) {
          sound.playPop(); state.lidClosed = false; state.bagged = true;
        }
      }
    } else if (stallId === 'bubble-tea') {
      if (actionType === 'pearls' && !state.hasPearls) {
        sound.playPop(); state.hasPearls = true;
      } else if (actionType === 'tea') {
        const t = stall.teas.find((x) => x.id === actionValue);
        if (t) { sound.playLadleSplash(); state.tea = t; }
      } else if (actionType === 'ice') {
        const ic = stall.iceLevels.find((x) => x.id === actionValue);
        if (ic) { sound.playClick(640); state.ice = ic; }
      } else if (actionType === 'shake' && state.hasPearls && state.tea && state.ice && !state.shaken) {
        sound.playSpin(); state.shaken = true; state.justShaken = true;
      }
    }

    this.syncVisual(stallId);
    this.renderOrderCard();
    this.renderControlDock();
  }

  /** 切換到夜市全景視角 */
  enterOverview() {
    this.isOverview = true;
    this.scene3d.focusOverview();
    this.dom.btnOverview.classList.add('active');
    this.dom.orderPanel.classList.add('hidden');
    this.dom.controlDock.classList.add('hidden');
    this.dom.overviewBanner.classList.remove('hidden');
    this.renderStallNav();
  }

  /** 切換到指定攤位當老闆 */
  selectStall(stallId) {
    this.isOverview = false;
    this.currentStallId = stallId;
    this.scene3d.focusStall(stallId);
    this.dom.btnOverview.classList.remove('active');
    this.dom.overviewBanner.classList.add('hidden');
    this.dom.orderPanel.classList.remove('hidden');
    this.dom.controlDock.classList.remove('hidden');

    this.renderStallNav();
    this.renderCurrentStallInfo();
    this.renderOrderCard();
    this.renderControlDock();
    this.syncVisual(stallId);
  }

  /** 更新頂部經營數據 HUD */
  updateHUD() {
    this.dom.hudMoney.textContent = `NT$ ${this.save.money.toLocaleString()}`;
    this.dom.hudServed.textContent = `${this.save.served}`;
    this.dom.hudCombo.textContent = `x${this.save.combo}`;
    this.dom.hudStars.textContent = this.save.stars.toFixed(1);
    if (this.dom.hudDayLabel) {
      this.dom.hudDayLabel.textContent = `第${this.save.day || 1}天`;
    }
    if (this.dom.hudShift) {
      this.dom.hudShift.textContent = `${this.dailyLogs.length}/${this.shiftTarget}`;
    }
  }

  /** 顯示浮動遊戲提示（使用 Font Awesome） */
  showToast(message, type = 'success', iconClass = 'fa-solid fa-circle-check') {
    const el = document.createElement('div');
    el.className = `game-toast ${type}`;
    el.innerHTML = `<i class="${iconClass}"></i><span>${message}</span>`;
    this.dom.toastLayer.appendChild(el);
    setTimeout(() => el.remove(), 2200);
  }

  /** 同步 3D 攤位視覺模型 */
  syncVisual(stallId) {
    const state = this.cookStates.get(stallId);
    this.scene3d.updateStallVisual(stallId, state);
    if (state.justFlipped) state.justFlipped = false;
    if (state.justShaken) state.justShaken = false;
  }

  /** 渲染左側攤位簡介卡 */
  renderCurrentStallInfo() {
    const stall = getStallById(this.currentStallId);
    const lv = this.getStallLevel(stall.id);
    const price = Math.round(stall.basePrice * (1 + (lv - 1) * 0.35));

    this.dom.currentStallIcon.innerHTML = `<i class="${stall.icon}"></i>`;
    this.dom.currentStallName.textContent = stall.name;
    this.dom.currentStallLevel.innerHTML = `<i class="fa-solid fa-award"></i> Lv.${lv}`;
    this.dom.currentStallPrice.innerHTML = `<i class="fa-solid fa-tag"></i> NT$ ${price}`;
    if (this.dom.currentStallDesc) {
      this.dom.currentStallDesc.textContent = stall.desc;
    }
  }

  /** 渲染顧客訂單卡片與即時製作進度 */
  renderOrderCard() {
    const stallId = this.currentStallId;
    const order = this.orders.get(stallId);
    const state = this.cookStates.get(stallId);
    if (!order) return;

    this.dom.customerName.textContent = order.customerName;
    if (this.dom.customerAvatar && order.customerAvatar) {
      this.dom.customerAvatar.innerHTML = `<i class="${order.customerAvatar}"></i>`;
    }
    if (this.dom.customerTypeBadge) {
      if (order.customerBadge) {
        this.dom.customerTypeBadge.textContent = order.customerBadge;
        this.dom.customerTypeBadge.className = `customer-type-badge type-${order.customerType || 'normal'}`;
      } else {
        this.dom.customerTypeBadge.className = 'customer-type-badge hidden';
      }
    }
    if (this.dom.btnPeekRegular) {
      const showPeek = Boolean(order.isRegularMystery && !order.peekedHint);
      this.dom.btnPeekRegular.classList.toggle('hidden', !showPeek);
    }
    if (this.dom.customerQuote) {
      this.dom.customerQuote.textContent = order.customerQuote || '頭家，來一份招牌小吃！';
    }
    this.dom.orderReward.innerHTML = `<i class="fa-solid fa-sack-dollar"></i> +NT$ ${order.reward}`;

    // 耐心進度條
    const pct = Math.max(0, Math.round((order.patience / order.maxPatience) * 100));
    this.dom.patiencePercent.textContent = `${pct}%`;
    this.dom.patienceFill.style.width = `${pct}%`;
    this.dom.patienceFill.classList.remove('warn', 'danger');
    if (pct < 30) {
      this.dom.patienceFill.classList.add('danger');
      this.dom.customerMood.innerHTML = '<i class="fa-solid fa-face-angry"></i> 快等不及囉！';
    } else if (pct < 60) {
      this.dom.patienceFill.classList.add('warn');
      this.dom.customerMood.innerHTML = '<i class="fa-solid fa-face-meh"></i> 肚子好餓呀';
    } else {
      this.dom.customerMood.innerHTML = '<i class="fa-solid fa-face-smile"></i> 期待美食中';
    }

    // 訂單需求標籤 & 料理進度條
    let chipsHtml = '';
    let statusHtml = '';

    if (stallId === 'cotton-candy') {
      const fMatch = state.flavor?.id === order.flavor.id;
      const sMatch = state.size >= order.targetMin && state.size <= order.targetMax;
      chipsHtml = `
        <span class="req-chip ${fMatch ? 'matched' : ''}">
          <span class="color-dot" style="background:${order.flavor.hex}"></span>${order.flavor.label}
        </span>
        <span class="req-chip ${sMatch ? 'matched' : ''}">
          <i class="fa-solid fa-expand"></i> 大小 ${order.targetMin}%~${order.targetMax}%
        </span>
      `;
      statusHtml = `
        目前大小：<strong>${Math.round(state.size)}%</strong>
        ${this.buildMeterHTML(state.size, order.targetMin, order.targetMax)}
      `;
    } else if (stallId === 'tanghulu') {
      chipsHtml = order.sequence.map((fruit, idx) => {
        const matched = state.skewered[idx]?.id === fruit.id;
        return `
          <span class="req-chip ${matched ? 'matched' : ''}">
            <span class="color-dot" style="background:${fruit.hex}"></span>第${idx + 1}顆：${fruit.label}
          </span>
        `;
      }).join('') + `
        <span class="req-chip ${state.glazed ? 'matched' : ''}">
          <i class="fa-solid fa-droplet"></i> 裹麥芽糖
        </span>
        <span class="req-chip ${state.chilled ? 'matched' : ''}">
          <i class="fa-solid fa-snowflake"></i> 冰鎮脆化
        </span>
      `;
      statusHtml = `已串水果：<strong>${state.skewered.length} / 3 顆</strong>｜糖衣：<strong>${state.chilled ? '冰脆完成' : state.glazed ? '已裹糖漿' : '尚未裹糖'}</strong>`;
    } else if (stallId === 'takoyaki') {
      const sMatch = state.sauce?.id === order.sauce.id;
      chipsHtml = `
        <span class="req-chip ${state.hasBatter && state.hasOctopus ? 'matched' : ''}">
          <i class="fa-solid fa-circle-dot"></i> 麵糊 + 章魚塊
        </span>
        <span class="req-chip ${state.flipped ? 'matched' : ''}">
          <i class="fa-solid fa-arrows-rotate"></i> 翻面煎至金黃
        </span>
        <span class="req-chip ${sMatch ? 'matched' : ''}">
          <span class="color-dot" style="background:${order.sauce.hex}"></span>${order.sauce.label}
        </span>
      `;
      statusHtml = `
        烘烤熟度：<strong>${Math.round(state.cookProgress)}%</strong>（建議 40%~85% 翻面並出鍋）
        ${this.buildMeterHTML(state.cookProgress, 60, 88)}
      `;
    } else if (stallId === 'steak') {
      const dOk = state.donenessProgress >= order.doneness.min && state.donenessProgress <= order.doneness.max;
      const sOk = state.sauce?.id === order.sauce.id;
      chipsHtml = `
        <span class="req-chip ${dOk ? 'matched' : ''}">
          <i class="fa-solid fa-temperature-high"></i> ${order.doneness.label} (${order.doneness.min}~${order.doneness.max}%)
        </span>
        <span class="req-chip ${state.hasNoodles && state.hasEgg ? 'matched' : ''}">
          <i class="fa-solid fa-utensils"></i> 鐵板麵 + 荷包蛋
        </span>
        <span class="req-chip ${sOk ? 'matched' : ''}">
          <span class="color-dot" style="background:${order.sauce.hex}"></span>${order.sauce.label}
        </span>
      `;
      statusHtml = `
        牛排熟度：<strong>${Math.round(state.donenessProgress)}%</strong> ${state.stopped ? '（已定型離火）' : state.onGrill ? '（滋滋煎烤中）' : '（尚未下板）'}
        ${this.buildMeterHTML(state.donenessProgress, order.doneness.min, order.doneness.max)}
      `;
    } else if (stallId === 'noodles') {
      const nOk = state.noodleType?.id === order.noodleType.id && state.inBowl;
      chipsHtml = `
        <span class="req-chip ${nOk ? 'matched' : ''}">
          <i class="fa-solid fa-wheat-awn"></i> ${order.noodleType.label}
        </span>
        <span class="req-chip ${state.hasBroth ? 'matched' : ''}">
          <i class="fa-solid fa-mug-saucer"></i> 肉燥高湯
        </span>
      ` + order.requiredToppings.map((t) => {
        const has = state.toppings.includes(t.id);
        return `<span class="req-chip ${has ? 'matched' : ''}"><i class="${t.icon}"></i> ${t.label}</span>`;
      }).join('');
      statusHtml = `
        煮麵熟度：<strong>${Math.round(state.boilProgress)}%</strong>（70%~95% 最 Q 彈）
        ${this.buildMeterHTML(state.boilProgress, 70, 95)}
      `;
    } else if (stallId === 'stinky-tofu') {
      const fryOk = state.plated && state.fryProgress >= order.targetMin && state.fryProgress <= order.targetMax;
      const spOk = state.spice?.id === order.spice.id;
      chipsHtml = `
        <span class="req-chip ${fryOk ? 'matched' : ''}">
          <i class="fa-solid fa-fire"></i> 金黃酥炸 (${order.targetMin}~${order.targetMax}%)
        </span>
        <span class="req-chip ${spOk ? 'matched' : ''}">
          <span class="color-dot" style="background:${order.spice.hex}"></span>${order.spice.label}
        </span>
        <span class="req-chip ${state.hasKimchi ? 'matched' : ''}">
          <i class="fa-solid fa-leaf"></i> 臺式酸甜泡菜
        </span>
      `;
      statusHtml = `
        油炸酥脆度：<strong>${Math.round(state.fryProgress)}%</strong> ${state.plated ? '（已起鍋裝盤）' : state.inFryer ? '（高溫酥炸中）' : '（等待下油鍋）'}
        ${this.buildMeterHTML(state.fryProgress, order.targetMin, order.targetMax)}
      `;
    } else if (stallId === 'fried-chicken') {
      const fryOk = state.drained && state.fryProgress >= order.targetMin && state.fryProgress <= order.targetMax;
      const powOk = state.powder?.id === order.powder.id;
      const cutOk = state.cutOption?.id === order.cutOption.id;
      chipsHtml = `
        <span class="req-chip ${fryOk ? 'matched' : ''}">
          <i class="fa-solid fa-fire-flame-curved"></i> 黃金炸脆 (${order.targetMin}~${order.targetMax}%)
        </span>
        <span class="req-chip ${powOk ? 'matched' : ''}">
          <span class="color-dot" style="background:${order.powder.hex}"></span>${order.powder.label}
        </span>
        <span class="req-chip ${cutOk ? 'matched' : ''}">
          <i class="fa-solid fa-scissors"></i> ${order.cutOption.label}
        </span>
      `;
      statusHtml = `
        雞排炸熟度：<strong>${Math.round(state.fryProgress)}%</strong> ${state.drained ? '（已撈起瀝油）' : state.inFryer ? '（滾油酥炸中）' : '（等待下油鍋）'}
        ${this.buildMeterHTML(state.fryProgress, order.targetMin, order.targetMax)}
      `;
    } else if (stallId === 'tofu-pudding') {
      const bOk = state.base?.id === order.base.id;
      chipsHtml = `
        <span class="req-chip ${state.hasPudding ? 'matched' : ''}">
          <i class="fa-solid fa-spoon"></i> 手工滑嫩豆花
        </span>
        <span class="req-chip ${bOk ? 'matched' : ''}">
          <span class="color-dot" style="background:${order.base.hex}"></span>${order.base.label}
        </span>
      ` + order.requiredToppings.map((t) => {
        const has = state.toppings.includes(t.id);
        return `<span class="req-chip ${has ? 'matched' : ''}"><i class="${t.icon}"></i> ${t.label}</span>`;
      }).join('');
      statusHtml = `碗內狀態：<strong>${state.hasPudding ? `已舀 ${state.scoops || 1} 匙滑嫩豆花` : '空碗'}</strong>｜湯底：<strong>${state.base ? state.base.label : '未加湯底'}</strong>`;
    } else if (stallId === 'egg-cake') {
      const fOk = state.filling?.id === order.filling.id;
      const bOk = state.bagged && state.bakeProgress >= order.targetMin && state.bakeProgress <= order.targetMax;
      chipsHtml = `
        <span class="req-chip ${state.hasBatter ? 'matched' : ''}">
          <i class="fa-solid fa-fill-drip"></i> 濃郁蛋香麵糊
        </span>
        <span class="req-chip ${fOk ? 'matched' : ''}">
          <span class="color-dot" style="background:${order.filling.hex}"></span>${order.filling.label}
        </span>
        <span class="req-chip ${bOk ? 'matched' : ''}">
          <i class="fa-solid fa-fire"></i> 金黃脆邊 (${order.targetMin}~${order.targetMax}%)
        </span>
      `;
      statusHtml = `
        烘烤熟度：<strong>${Math.round(state.bakeProgress)}%</strong> ${state.bagged ? '（已掀蓋裝袋）' : state.lidClosed ? '（蓋模翻烤香氣四溢）' : '（烤模開啟中）'}
        ${this.buildMeterHTML(state.bakeProgress, order.targetMin, order.targetMax)}
      `;
    } else if (stallId === 'bubble-tea') {
      const tOk = state.tea?.id === order.tea.id;
      const iOk = state.ice?.id === order.ice.id;
      chipsHtml = `
        <span class="req-chip ${state.hasPearls ? 'matched' : ''}">
          <i class="fa-solid fa-braille"></i> 黑糖珍珠
        </span>
        <span class="req-chip ${tOk ? 'matched' : ''}">
          <span class="color-dot" style="background:${order.tea.hex}"></span>${order.tea.label}
        </span>
        <span class="req-chip ${iOk ? 'matched' : ''}">
          <i class="fa-solid fa-cubes"></i> ${order.ice.label}
        </span>
        <span class="req-chip ${state.shaken ? 'matched' : ''}">
          <i class="fa-solid fa-hand-fist"></i> 手搖封膜
        </span>
      `;
      statusHtml = `手搖進度：<strong>${state.shaken ? '已搖勻出杯！' : '調配飲品中'}</strong>`;
    }

    if (order.isRegularMystery && !order.peekedHint) {
      chipsHtml = `
        <span class="req-chip mystery-chip">
          <i class="fa-solid fa-user-secret"></i> 熟客「老樣子」神秘配方（靠記憶做可拿雙倍小費！）
        </span>
      `;
    }

    this.dom.orderRequirements.innerHTML = chipsHtml;
    this.dom.cookingStatusContent.innerHTML = statusHtml;

    // 同步更新「交付出餐」按鈕的呼吸發光脈衝提示
    const serveBtn = this.dom.dockControls?.querySelector('.action-btn.serve');
    if (serveBtn) {
      const { ok } = this.evaluateOrder(stallId);
      serveBtn.classList.toggle('serve-ready', ok);
    }
  }

  /** 建構目標區間計量條 HTML（進入完美區間時發出綠光提示） */
  buildMeterHTML(value, min, max) {
    const clamped = Math.max(0, Math.min(100, value));
    const inZone = value >= min && value <= max;
    return `
      <div class="meter-wrap">
        <div class="meter-track ${inZone ? 'in-zone' : ''}">
          <div class="meter-target-zone" style="left:${min}%;width:${max - min}%"></div>
          <div class="meter-bar" style="width:${clamped}%"></div>
        </div>
      </div>
    `;
  }

  /** 依目前攤位動態渲染底部操作按鍵 */
  renderControlDock() {
    const stall = getStallById(this.currentStallId);
    const state = this.cookStates.get(stall.id);
    const box = this.dom.dockControls;
    box.innerHTML = '';

    const addBtn = (html, cls, onClick, disabled = false) => {
      const b = document.createElement('button');
      b.className = `action-btn ${cls}`;
      b.innerHTML = html;
      b.disabled = disabled;
      b.addEventListener('click', onClick);
      box.appendChild(b);
      return b;
    };

    this.dom.dockHintText.textContent = '請直接點擊 3D 檯面上的罐子、配料盤與器具完成料理！';

    const divider = document.createElement('span');
    // 已精簡控制臺：移除空分隔線，直接渲染重做與交付出餐
    void divider;

    addBtn('<i class="fa-solid fa-trash-can"></i> 重做', 'danger', () => {
      sound.playClick(340);
      this.cookStates.set(stall.id, this.createInitialCookState(stall.id));
      this.syncVisual(stall.id);
      this.renderOrderCard();
      this.renderControlDock();
    });

    const { ok } = this.evaluateOrder(stall.id);
    addBtn('<i class="fa-solid fa-bell-concierge"></i> 交付出餐', `serve ${ok ? 'serve-ready' : ''}`, () => {
      this.serveCurrentOrder();
    });
  }

  /** 即時評估目前料理臺是否已達成顧客訂單條件 */
  evaluateOrder(stallId) {
    const order = this.orders.get(stallId);
    const state = this.cookStates.get(stallId);
    if (!order || !state) return { ok: false, failReason: '餐點還沒製作完成喔！' };

    let ok = false;
    let failReason = '餐點還沒製作完成喔！';

    if (stallId === 'cotton-candy') {
      if (state.flavor?.id !== order.flavor.id) failReason = `客人要的是「${order.flavor.label}」口味喔！`;
      else if (state.size < order.targetMin) failReason = '棉花糖還太小顆，再多捲一點糖絲！';
      else if (state.size > order.targetMax) failReason = '棉花糖捲太大顆了，重做一枝吧！';
      else ok = true;
    } else if (stallId === 'tanghulu') {
      const seqOk =
        state.skewered.length === 3 &&
        state.skewered.every((f, idx) => f.id === order.sequence[idx].id);
      if (!seqOk) failReason = '水果串的順序與客人訂單不符！';
      else if (!state.glazed) failReason = '還沒裹上熱麥芽糖漿！';
      else if (!state.chilled) failReason = '還沒冰鎮定型喔！';
      else ok = true;
    } else if (stallId === 'takoyaki') {
      if (!state.hasBatter || !state.hasOctopus) failReason = '麵糊與章魚塊還沒放齊！';
      else if (!state.flipped) failReason = '章魚燒還沒翻面煎熟！';
      else if (state.cookProgress < 55) failReason = '裡面還沒熟透，再烤一下！';
      else if (state.cookProgress > 94) failReason = '章魚燒烤焦了，請按重做！';
      else if (state.sauce?.id !== order.sauce.id) failReason = `客人要淋「${order.sauce.label}」！`;
      else ok = true;
    } else if (stallId === 'steak') {
      if (!state.onGrill) failReason = '牛排還沒放上鐵板煎！';
      else if (state.donenessProgress < order.doneness.min) failReason = `牛排還太生，客人要「${order.doneness.label}」！`;
      else if (state.donenessProgress > order.doneness.max) failReason = `牛排太老超過「${order.doneness.label}」了！`;
      else if (!state.hasNoodles || !state.hasEgg) failReason = '夜市牛排一定要附鐵板麵和荷包蛋！';
      else if (state.sauce?.id !== order.sauce.id) failReason = `客人點的是「${order.sauce.label}」！`;
      else ok = true;
    } else if (stallId === 'noodles') {
      const topOk =
        state.toppings.length === order.requiredToppings.length &&
        order.requiredToppings.every((t) => state.toppings.includes(t.id));
      if (!state.inBowl) failReason = '麵條還沒撈起裝碗！';
      else if (state.noodleType?.id !== order.noodleType.id) failReason = `客人要的是「${order.noodleType.label}」！`;
      else if (state.boilProgress < 65) failReason = '麵條還沒煮熟！';
      else if (state.boilProgress > 98) failReason = '麵條煮太爛了！';
      else if (!state.hasBroth) failReason = '忘記淋上肉燥高湯囉！';
      else if (!topOk) failReason = '配料與客人點的不一致！';
      else ok = true;
    } else if (stallId === 'stinky-tofu') {
      if (!state.plated) failReason = '臭豆腐還沒炸好起鍋裝盤！';
      else if (state.fryProgress < order.targetMin) failReason = '炸得不夠酥脆，再多炸一下！';
      else if (state.fryProgress > order.targetMax) failReason = '臭豆腐炸焦了，請重做一份！';
      else if (state.spice?.id !== order.spice.id) failReason = `客人要的是「${order.spice.label}」！`;
      else if (!state.hasKimchi) failReason = '臭豆腐的靈魂「臺式泡菜」還沒夾上去！';
      else ok = true;
    } else if (stallId === 'fried-chicken') {
      if (!state.drained) failReason = '香雞排還沒炸好撈起瀝油！';
      else if (state.fryProgress < order.targetMin) failReason = '雞排裡面還沒全熟！';
      else if (state.fryProgress > order.targetMax) failReason = '雞排炸過頭變焦黑了！';
      else if (state.powder?.id !== order.powder.id) failReason = `客人指定撒「${order.powder.label}」！`;
      else if (state.cutOption?.id !== order.cutOption.id) failReason = `客人要求「${order.cutOption.label}」！`;
      else ok = true;
    } else if (stallId === 'tofu-pudding') {
      const topOk =
        state.toppings.length === order.requiredToppings.length &&
        order.requiredToppings.every((t) => state.toppings.includes(t.id));
      if (!state.hasPudding) failReason = '還沒從木桶舀入豆花！';
      else if (state.base?.id !== order.base.id) failReason = `客人要的是「${order.base.label}」！`;
      else if (!topOk) failReason = '豆花配料與客人訂單不符！';
      else ok = true;
    } else if (stallId === 'egg-cake') {
      if (!state.bagged) failReason = '雞蛋糕還沒掀蓋裝入紙袋喔！';
      else if (state.filling?.id !== order.filling.id) failReason = `客人點的是「${order.filling.label}」內餡！`;
      else if (state.bakeProgress < order.targetMin) failReason = '裡面還沒烤熟膨脹，再烤一下！';
      else if (state.bakeProgress > order.targetMax) failReason = '雞蛋糕烤太焦黑了，重烤一爐吧！';
      else ok = true;
    } else if (stallId === 'bubble-tea') {
      if (!state.hasPearls) failReason = '忘記加黑糖珍珠了！';
      else if (state.tea?.id !== order.tea.id) failReason = `客人點的是「${order.tea.label}」！`;
      else if (state.ice?.id !== order.ice.id) failReason = `冰塊量應為「${order.ice.label}」！`;
      else if (!state.shaken) failReason = '還沒強力手搖均勻喔！';
      else ok = true;
    }

    return { ok, failReason };
  }

  /** 詳細評估目前料理狀態（支援「只要有動工即可硬出餐」並分析失誤標籤） */
  evaluateOrderDetailed(stallId) {
    const order = this.orders.get(stallId);
    const state = this.cookStates.get(stallId);
    const base = this.evaluateOrder(stallId);
    if (!order || !state) {
      return { hasStarted: false, isPerfect: false, issueTags: ['missing'], failReason: base.failReason };
    }

    let hasStarted = false;
    const issueTags = [];

    if (stallId === 'cotton-candy') {
      hasStarted = Boolean(state.flavor || state.size > 0);
      if (state.flavor?.id !== order.flavor.id) issueTags.push('wrongFlavor');
      if (state.size < order.targetMin) issueTags.push('raw');
      else if (state.size > order.targetMax) issueTags.push('oversized');
    } else if (stallId === 'tanghulu') {
      hasStarted = state.skewered.length > 0 || state.glazed || state.chilled;
      const seqOk =
        state.skewered.length === 3 &&
        state.skewered.every((f, idx) => f.id === order.sequence[idx].id);
      if (!seqOk) issueTags.push('wrongFlavor');
      if (!state.glazed || !state.chilled) issueTags.push('missing');
    } else if (stallId === 'takoyaki') {
      hasStarted = Boolean(state.hasBatter || state.hasOctopus || state.cookProgress > 0);
      if (!state.hasBatter || !state.hasOctopus) issueTags.push('missing');
      if (!state.flipped || state.cookProgress < 55) issueTags.push('raw');
      else if (state.cookProgress > 94) issueTags.push('burnt');
      if (state.sauce?.id !== order.sauce.id) issueTags.push('wrongFlavor');
    } else if (stallId === 'steak') {
      hasStarted = Boolean(state.onGrill || state.hasNoodles || state.hasEgg);
      if (state.donenessProgress < order.doneness.min) issueTags.push('raw');
      else if (state.donenessProgress > order.doneness.max) issueTags.push('burnt');
      if (!state.hasNoodles || !state.hasEgg) issueTags.push('missing');
      if (state.sauce?.id !== order.sauce.id) issueTags.push('wrongFlavor');
    } else if (stallId === 'noodles') {
      hasStarted = Boolean(state.noodleType || state.inPot || state.inBowl);
      const topOk =
        state.toppings.length === order.requiredToppings.length &&
        order.requiredToppings.every((t) => state.toppings.includes(t.id));
      if (!state.inBowl || state.boilProgress < 65) issueTags.push('raw');
      else if (state.boilProgress > 98) issueTags.push('burnt');
      if (state.noodleType?.id !== order.noodleType.id || !topOk) issueTags.push('wrongFlavor');
      if (!state.hasBroth) issueTags.push('missing');
    } else if (stallId === 'stinky-tofu') {
      hasStarted = Boolean(state.inFryer || state.plated || state.fryProgress > 0);
      if (!state.plated || state.fryProgress < order.targetMin) issueTags.push('raw');
      else if (state.fryProgress > order.targetMax) issueTags.push('burnt');
      if (state.spice?.id !== order.spice.id) issueTags.push('wrongFlavor');
      if (!state.hasKimchi) issueTags.push('missing');
    } else if (stallId === 'fried-chicken') {
      hasStarted = Boolean(state.inFryer || state.drained || state.fryProgress > 0);
      if (!state.drained || state.fryProgress < order.targetMin) issueTags.push('raw');
      else if (state.fryProgress > order.targetMax) issueTags.push('burnt');
      if (state.powder?.id !== order.powder.id || state.cutOption?.id !== order.cutOption.id) {
        issueTags.push('wrongFlavor');
      }
    } else if (stallId === 'tofu-pudding') {
      hasStarted = Boolean(state.hasPudding || state.base || state.toppings.length > 0);
      const topOk =
        state.toppings.length === order.requiredToppings.length &&
        order.requiredToppings.every((t) => state.toppings.includes(t.id));
      if (!state.hasPudding) issueTags.push('missing');
      if (state.base?.id !== order.base.id || !topOk) issueTags.push('wrongFlavor');
    } else if (stallId === 'egg-cake') {
      hasStarted = Boolean(state.hasBatter || state.filling || state.bakeProgress > 0);
      if (!state.bagged || state.bakeProgress < order.targetMin) issueTags.push('raw');
      else if (state.bakeProgress > order.targetMax) issueTags.push('burnt');
      if (state.filling?.id !== order.filling.id) issueTags.push('wrongFlavor');
    } else if (stallId === 'bubble-tea') {
      hasStarted = Boolean(state.hasPearls || state.tea || state.ice);
      if (!state.hasPearls || !state.shaken) issueTags.push('missing');
      if (state.tea?.id !== order.tea.id || state.ice?.id !== order.ice.id) issueTags.push('wrongFlavor');
    }

    return {
      hasStarted,
      isPerfect: base.ok,
      issueTags,
      failReason: base.failReason
    };
  }

  /** 驗證目前攤位的餐點並結算獎金（支援硬出餐＋爆笑評語） */
  serveCurrentOrder() {
    if (this.isServingTransition) return;
    const stallId = this.currentStallId;
    const order = this.orders.get(stallId);
    const { hasStarted, isPerfect, issueTags, failReason } = this.evaluateOrderDetailed(stallId);

    if (!hasStarted) {
      sound.playError();
      this.showToast('頭家，客人的碗／鍋子還是空的啦！先動手做吧', 'error', 'fa-solid fa-triangle-exclamation');
      return;
    }

    this.isServingTransition = true;

    // 記住此攤位最近一次非神秘單配方，供未來熟客「老樣子」考驗使用
    if (!order.isRegularMystery) {
      this.regularMemories.set(stallId, { ...order });
    }

    const review = buildTasteReview(isPerfect, issueTags, order);
    const stall = getStallById(stallId);
    let earned = 0;

    if (isPerfect) {
      sound.playCashRegister();
      this.save.combo += 1;
      this.save.served += 1;
      this.save.servedByStall[stallId] = (this.save.servedByStall[stallId] || 0) + 1;

      const baseTip = Math.round((order.patience / order.maxPatience) * 20) + Math.min(this.save.combo * 5, 50);
      const regularBonus = order.isRegularMystery && !order.peekedHint ? 2.0 : 1.0;
      const tipBonus = Math.round(baseTip * (order.tipMult || 1.0) * regularBonus);
      earned = order.reward + tipBonus;

      this.save.money += earned;
      this.save.stars = Math.min(5.0, this.save.stars + 0.05);
      this.triggerScreenShake(false);
      this.scene3d.triggerSuccessEffect(stallId);
      this.showChefStamp(this.save.combo);
      this.showToast(
        `完美出餐！實收 NT$ ${earned}（含小費與連擊 +${tipBonus}）`,
        'success',
        'fa-solid fa-coins'
      );
    } else {
      // 硬出餐：照樣收部分餐費，但連擊歸零並扣名聲，且播放滑稽音效與毒舌評語
      sound.playDisaster();
      this.save.combo = 0;
      this.save.served += 1;
      const ratio = review.stars >= 3.0 ? 0.65 : review.stars >= 2.0 ? 0.4 : 0.2;
      earned = Math.max(10, Math.round(order.reward * ratio));
      this.save.money += earned;
      this.save.stars = Math.max(1.0, Number((this.save.stars - (review.stars <= 2.0 ? 0.15 : 0.05)).toFixed(2)));
      this.triggerScreenShake(true);
      this.showToast(
        `${review.dishTitle}！${failReason}（客人勉強付了 NT$ ${earned}）`,
        'warn',
        'fa-solid fa-face-dizzy'
      );
    }

    this.dailyLogs.push({
      stallName: stall.shortName,
      customerName: order.customerName,
      dishTitle: review.dishTitle,
      comment: review.comment,
      stars: review.stars,
      tier: review.tier,
      earned
    });

    this.persistSave();
    this.updateHUD();
    this.showTasteReview(review, order.customerName, earned);

    // HUD 資金與連擊彈跳回饋
    [this.dom.hudMoney?.parentElement, this.dom.hudCombo?.parentElement].forEach((pill) => {
      if (!pill) return;
      pill.classList.remove('stat-bump');
      void pill.offsetWidth;
      pill.classList.add('stat-bump');
    });

    // 保留 1.25 秒讓玩家欣賞 3D 美食與試吃幹話評語
    setTimeout(() => {
      this.isServingTransition = false;
      this.cookStates.set(stallId, this.createInitialCookState(stallId));
      const memory = this.regularMemories.get(stallId) || null;
      this.orders.set(stallId, generateOrderForStall(stallId, this.getStallLevel(stallId), memory));
      this.syncVisual(stallId);
      if (this.currentStallId === stallId) {
        this.renderOrderCard();
        this.renderControlDock();
      }

      if (this.dailyLogs.length >= this.shiftTarget) {
        sound.playClosingBell();
        this.openDailySummary();
      }
    }, 1250);
  }

  /** 顯示顧客試吃一口後的即時幹話評語氣泡卡 */
  showTasteReview(review, customerName, earned) {
    if (!this.dom.reviewOverlay || !this.dom.reviewCard) return;
    const filled = Math.round(review.stars);
    const starsStr = '★'.repeat(filled) + '☆'.repeat(5 - filled) + ` ${review.stars.toFixed(1)}`;

    this.dom.reviewCard.className = `review-card tier-${review.tier}`;
    this.dom.reviewDishTitle.textContent = review.dishTitle;
    this.dom.reviewStars.textContent = starsStr;
    this.dom.reviewComment.textContent = `「${review.comment}」`;
    this.dom.reviewMeta.textContent = `${customerName}・實付 NT$ ${earned}`;

    this.dom.reviewOverlay.classList.remove('hidden');
    clearTimeout(this.reviewTimer);
    this.reviewTimer = setTimeout(() => {
      this.dom.reviewOverlay.classList.add('hidden');
    }, 2200);
  }

  /** 開啟今日夜市打烊結算單 */
  openDailySummary() {
    const servedCount = this.dailyLogs.length;
    const perfectCount = this.dailyLogs.filter((l) => l.tier === 'perfect').length;
    const disasterCount = this.dailyLogs.filter((l) => l.tier === 'disaster').length;
    const totalEarned = this.dailyLogs.reduce((acc, l) => acc + l.earned, 0);
    const avgStars = servedCount > 0 ? this.dailyLogs.reduce((acc, l) => acc + l.stars, 0) / servedCount : 5.0;

    const report = getDailySummaryReport({
      servedCount,
      perfectCount,
      disasterCount,
      totalEarned,
      avgStars
    });

    this.dom.summaryDayBadge.textContent = `第 ${this.save.day || 1} 天營業報告`;
    this.dom.summaryStamp.textContent = report.stamp;
    this.dom.summaryQuote.textContent = `「${report.summaryQuote}」`;
    this.dom.summaryServed.textContent = `${servedCount} 份`;
    this.dom.summaryRate.textContent = `${report.perfectRate}%`;
    this.dom.summaryDisasters.textContent = `${disasterCount} 份`;
    this.dom.summaryEarned.textContent = `NT$ ${totalEarned.toLocaleString()}`;

    if (servedCount === 0) {
      this.dom.summaryHighlights.innerHTML = `<li class="empty-log">今天還沒開張接單喔，快去挑一個攤位大顯身手！</li>`;
    } else {
      this.dom.summaryHighlights.innerHTML = this.dailyLogs
        .map(
          (log) => `
          <li class="highlight-item tier-${log.tier}">
            <div class="hi-top">
              <strong>[${log.stallName}] ${log.dishTitle}</strong>
              <span>★${log.stars.toFixed(1)}・+NT$ ${log.earned}</span>
            </div>
            <p>${log.customerName}：「${log.comment}」</p>
          </li>
        `
        )
        .join('');
    }

    this.dom.dailySummaryModal?.classList.remove('hidden');
  }

  /** 產生可複製發 Threads/IG 的戰績文字 */
  /** 生成並直接下載「臺灣夜市大頭家」分數證書 PNG */
  downloadScoreCertificate() {
    const servedCount = this.dailyLogs.length;
    const perfectCount = this.dailyLogs.filter((l) => l.tier === 'perfect').length;
    const disasterCount = this.dailyLogs.filter((l) => l.tier === 'disaster').length;
    const totalEarned = this.dailyLogs.reduce((acc, l) => acc + l.earned, 0);
    const avgStars = servedCount > 0 ? this.dailyLogs.reduce((acc, l) => acc + l.stars, 0) / servedCount : 5.0;
    const report = getDailySummaryReport({ servedCount, perfectCount, disasterCount, totalEarned, avgStars });
    const day = this.save.day || 1;

    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 800;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 1200, 800);
    bg.addColorStop(0, '#2a120a');
    bg.addColorStop(0.5, '#1f0d08');
    bg.addColorStop(1, '#3b180b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1200, 800);

    // 證書雙層暖金邊框
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 8;
    ctx.strokeRect(32, 32, 1136, 736);
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, 1104, 704);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 28px "Noto Sans TC", sans-serif';
    ctx.fillText('TAIWANESE STREET FOOD NIGHT MARKET', 600, 115);

    ctx.fillStyle = '#fffbeb';
    ctx.font = '900 54px "Noto Sans TC", sans-serif';
    ctx.fillText('臺灣夜市大頭家・分數證書', 600, 185);

    ctx.fillStyle = '#fb923c';
    ctx.font = 'bold 30px "Noto Sans TC", sans-serif';
    ctx.fillText(`第 ${day} 天營業結算 ｜ 獲得稱號：『${report.stamp}』`, 600, 245);

    // 分數與戰績區塊
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fillRect(110, 290, 980, 250);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
    ctx.lineWidth = 2;
    ctx.strokeRect(110, 290, 980, 250);

    const stats = [
      { label: '今日實收營業額', val: `NT$ ${totalEarned.toLocaleString()}` },
      { label: '服務顧客總數', val: `${servedCount} 份` },
      { label: '料理完美率', val: `${report.perfectRate}%` },
      { label: '夜市口碑評分', val: `${avgStars.toFixed(1)} ★` }
    ];
    stats.forEach((st, idx) => {
      const sx = 232 + idx * 245;
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 22px "Noto Sans TC", sans-serif';
      ctx.fillText(st.label, sx, 365);
      ctx.fillStyle = '#fbbf24';
      ctx.font = '900 40px "Noto Sans TC", sans-serif';
      ctx.fillText(st.val, sx, 435);
    });

    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 26px "Noto Sans TC", sans-serif';
    ctx.fillText(`「${report.summaryQuote}」`, 600, 610);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 20px "Noto Sans TC", sans-serif';
    ctx.fillText(`累計總資產：NT$ ${this.save.money.toLocaleString()} ｜ 總出餐數：${this.save.served} 份 ｜ 最高連擊：x${this.save.combo}`, 600, 680);

    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 18px "Noto Sans TC", sans-serif';
    ctx.fillText('Copyright © Liyuchiutiger Gongminshen', 600, 725);

    const link = document.createElement('a');
    link.download = `taiwan-night-market-certificate-day${day}.png`;
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  /** 開張下一天 */
  startNextDay() {
    this.save.day = (this.save.day || 1) + 1;
    this.dailyLogs = [];
    this.persistSave();
    this.updateHUD();
    this.dom.dailySummaryModal?.classList.add('hidden');
    this.showToast(`第 ${this.save.day} 天夜市開張！頭家繼續賺大錢！`, 'success', 'fa-solid fa-store');
  }

  /** 觸發 3D 舞臺物理微震動／強烈震動 */
  triggerScreenShake(heavy = false) {
    const stage = this.dom.gameStage;
    if (!stage) return;
    const cls = heavy ? 'screen-shake-heavy' : 'screen-shake-soft';
    stage.classList.remove('screen-shake-soft', 'screen-shake-heavy');
    void stage.offsetWidth;
    stage.classList.add(cls);
  }

  /** 顯示出餐評價紅金印章動畫 */
  showChefStamp(combo) {
    const stamp = getChefStampForCombo(combo);
    if (!this.dom.stampOverlay) return;
    this.dom.stampIcon.className = stamp.icon;
    this.dom.stampTitle.textContent = stamp.title;
    this.dom.stampOverlay.classList.remove('hidden');
    // 重新觸發動畫
    const badge = this.dom.stampOverlay.querySelector('.chef-stamp-badge');
    if (badge) {
      badge.style.animation = 'none';
      void badge.offsetWidth;
      badge.style.animation = '';
    }
    clearTimeout(this.stampTimer);
    this.stampTimer = setTimeout(() => {
      this.dom.stampOverlay.classList.add('hidden');
    }, 950);
  }

  /** 渲染臺灣小吃文化圖鑑彈窗 */
  renderCultureModal() {
    this.dom.cultureGrid.innerHTML = STALLS.map((stall) => {
      const count = this.save.servedByStall?.[stall.id] || 0;
      let rank = '尚未出餐';
      if (count >= 10) rank = '夜市傳奇名店';
      else if (count >= 5) rank = '人氣排隊攤位';
      else if (count >= 1) rank = `在地好評（已售 ${count} 份）`;

      return `
        <article class="culture-card">
          <div class="culture-photo-wrap">
            <img class="culture-photo" src="image/culture/${stall.id}.jpg" alt="${stall.name}" loading="lazy" />
          </div>
          <div class="culture-card-head">
            <div class="culture-title">
              <i class="${stall.icon}"></i>
              <span>${stall.name}</span>
            </div>
            <span class="culture-rank">${rank}</span>
          </div>
          <div class="culture-meta">
            <span><i class="fa-solid fa-language"></i> 臺語：${stall.culture.taiwanese}</span>
            <span><i class="fa-solid fa-location-dot"></i> ${stall.culture.nightMarket}</span>
          </div>
          <p class="culture-story">${stall.culture.story}</p>
          <div class="culture-tip">
            <i class="fa-solid fa-lightbulb"></i>
            <span>老饕秘訣：${stall.culture.tip}</span>
          </div>
        </article>
      `;
    }).join('');
  }

  /** 渲染攤位升級彈窗 */
  renderUpgradeModal() {
    this.dom.upgradeList.innerHTML = STALLS.map((stall) => {
      const lv = this.getStallLevel(stall.id);
      const cost = Math.round(stall.upgradeBaseCost * Math.pow(1.55, lv - 1));
      const curPrice = Math.round(stall.basePrice * (1 + (lv - 1) * 0.35));
      const nextPrice = Math.round(stall.basePrice * (1 + lv * 0.35));
      const canAfford = this.save.money >= cost;

      return `
        <div class="upgrade-item">
          <div class="upgrade-item-top">
            <div class="upgrade-item-title">
              <i class="${stall.icon}"></i>
              <span>${stall.name}</span>
            </div>
            <span class="badge-tag">Lv.${lv}</span>
          </div>
          <div class="upgrade-item-meta">
            <span>單價：NT$ ${curPrice} → NT$ ${nextPrice}</span>
          </div>
          <button
            class="action-btn ${canAfford ? 'primary' : ''}"
            data-upgrade-stall="${stall.id}"
            data-upgrade-cost="${cost}"
            ${canAfford ? '' : 'disabled'}
          >
            <i class="fa-solid fa-circle-arrow-up"></i>
            升級設備（NT$ ${cost}）
          </button>
        </div>
      `;
    }).join('');

    this.dom.upgradeList.querySelectorAll('[data-upgrade-stall]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sid = btn.dataset.upgradeStall;
        const cost = Number(btn.dataset.upgradeCost);
        if (this.save.money < cost) return;

        this.save.money -= cost;
        this.save.levels[sid] = this.getStallLevel(sid) + 1;
        this.persistSave();
        sound.playUpgrade();

        this.updateHUD();
        this.renderStallNav();
        this.renderCurrentStallInfo();
        this.renderUpgradeModal();
        this.showToast(`${getStallById(sid).name} 升級至 Lv.${this.save.levels[sid]}！`, 'success', 'fa-solid fa-trophy');
      });
    });
  }

  /** 即時烹飪熟度推進 & 顧客耐心倒數主迴圈 */
  tickLoop() {
    const now = performance.now();
    const dt = Math.min((now - this.lastTick) / 1000, 0.2);
    this.lastTick = now;

    const isAnyModalOpen = [
      this.dom.cultureModal,
      this.dom.upgradeModal,
      this.dom.helpModal,
      this.dom.dailySummaryModal
    ].some((m) => m && !m.classList.contains('hidden'));

    if (!this.isOverview && !isAnyModalOpen) {
      const stallId = this.currentStallId;
      const state = this.cookStates.get(stallId);
      const order = this.orders.get(stallId);
      let visualDirty = false;

      // 推動需要火候/時間掌控的料理進度
      if (stallId === 'takoyaki' && state.hasBatter && state.cookProgress < 105) {
        state.cookProgress += dt * 8.5;
        visualDirty = true;
      } else if (stallId === 'steak' && state.onGrill && !state.stopped && state.donenessProgress < 108) {
        state.donenessProgress += dt * 15;
        visualDirty = true;
      } else if (stallId === 'noodles' && state.inPot && state.boilProgress < 108) {
        state.boilProgress += dt * 18;
        visualDirty = true;
      } else if (stallId === 'stinky-tofu' && state.inFryer && state.fryProgress < 108) {
        state.fryProgress += dt * 16;
        visualDirty = true;
      } else if (stallId === 'fried-chicken' && state.inFryer && state.fryProgress < 108) {
        state.fryProgress += dt * 15;
        visualDirty = true;
      } else if (stallId === 'egg-cake' && state.lidClosed && state.bakeProgress < 108) {
        state.bakeProgress += dt * 16;
        visualDirty = true;
      }

      if (visualDirty) this.syncVisual(stallId);

      // 顧客耐心倒數
      if (order) {
        order.patience -= dt;
        if (order.patience <= 0) {
          sound.playError();
          this.save.combo = 0;
          this.save.stars = Math.max(1.0, this.save.stars - 0.2);
          this.persistSave();
          this.updateHUD();
          this.showToast(`${order.customerName} 等太久先走了，下一位客人馬上來！`, 'warn', 'fa-solid fa-hourglass-end');
          this.orders.set(stallId, generateOrderForStall(stallId, this.getStallLevel(stallId)));
          this.cookStates.set(stallId, this.createInitialCookState(stallId));
          this.syncVisual(stallId);
          this.renderControlDock();
        }
        this.renderOrderCard();
      }
    }

    setTimeout(() => this.tickLoop(), 100);
  }
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', () => {
    new StreetFoodGame();
  });
} else {
  new StreetFoodGame();
}
