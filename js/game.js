/**
 * 臺灣街頭小吃 3D 遊戲系統 - 核心遊戲邏輯與九大攤位頭家互動系統
 * 全介面僅使用 Font Awesome 6 圖示，不使用一般 emoji
 */

import { STALLS, getStallById, getChefStampForCombo, generateOrderForStall } from './stallsData.js';
import { NightMarket3DScene } from './scene3d.js';
import { sound } from './sound.js';

const SAVE_KEY = 'tw_street_food_3d_save_v2';

class StreetFoodGame {
  constructor() {
    // 玩家經營資料（自動存檔至 localStorage）
    this.save = this.loadSave();

    // 遊戲當前視角與攤位
    this.isOverview = false;
    this.currentStallId = 'cotton-candy';

    // 各攤位目前的顧客訂單與料理台即時狀態
    this.orders = new Map();
    this.cookStates = new Map();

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
      btnOverview: document.getElementById('btn-overview'),
      btnCultureModal: document.getElementById('btn-culture-modal'),
      btnUpgradeModal: document.getElementById('btn-upgrade-modal'),
      btnSound: document.getElementById('btn-sound'),
      btnHelp: document.getElementById('btn-help'),
      btnResetSave: document.getElementById('btn-reset-save'),
      stampOverlay: document.getElementById('stamp-overlay'),
      stampIcon: document.getElementById('stamp-icon'),
      stampTitle: document.getElementById('stamp-title'),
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
      customerName: document.getElementById('customer-name'),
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
      helpModal: document.getElementById('help-modal')
    };

    // 啟動 3D 夜市引擎
    this.scene3d = new NightMarket3DScene(this.dom.canvasContainer, (stallId) => {
      sound.playClick(600);
      this.selectStall(stallId);
    });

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
          levels: parsed.levels ?? {},
          servedByStall: parsed.servedByStall ?? {}
        };
      }
    } catch {
      // 略過讀取錯誤
    }
    return { money: 100, served: 0, combo: 0, stars: 5.0, levels: {}, servedByStall: {} };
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

  /** 建立各攤位初始料理台狀態 */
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
        return { hasPudding: false, base: null, toppings: [] };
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

    // 左側訂單卡一鍵收合／展開
    this.dom.btnToggleOrder?.addEventListener('click', () => {
      sound.playClick(480);
      const isHidden = this.dom.orderCollapsibleBody?.classList.toggle('hidden');
      this.dom.btnToggleOrder.classList.toggle('collapsed', Boolean(isHidden));
    });

    // Esc 鍵快速關閉彈窗
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        [this.dom.cultureModal, this.dom.upgradeModal, this.dom.helpModal].forEach((m) => m?.classList.add('hidden'));
      }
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
    [this.dom.cultureModal, this.dom.upgradeModal, this.dom.helpModal].forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.add('hidden');
      });
    });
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
      statusHtml = `碗內狀態：<strong>${state.hasPudding ? '已舀入豆花' : '空碗'}</strong>｜湯底：<strong>${state.base ? state.base.label : '未加湯底'}</strong>`;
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

    if (stall.id === 'cotton-candy') {
      this.dom.dockHintText.textContent = '1. 選擇指定糖粉 → 2. 連點「捲動糖絲」至綠色區間 → 3. 交付客人！';
      stall.flavors.forEach((f) => {
        addBtn(
          `<span class="color-dot" style="background:${f.hex}"></span> ${f.label}`,
          state.flavor?.id === f.id ? 'selected' : '',
          () => {
            sound.playClick(560);
            state.flavor = f;
            this.syncVisual(stall.id);
            this.renderOrderCard();
            this.renderControlDock();
          }
        );
      });
      addBtn(
        '<i class="fa-solid fa-arrows-spin"></i> 捲動糖絲 (+14%)',
        'primary',
        () => {
          if (!state.flavor) {
            this.showToast('請先選擇一種糖粉口味！', 'warn', 'fa-solid fa-triangle-exclamation');
            return;
          }
          sound.playSpin();
          state.size = Math.min(115, state.size + 14);
          state.isSpinning = true;
          this.syncVisual(stall.id);
          setTimeout(() => {
            state.isSpinning = false;
            this.syncVisual(stall.id);
          }, 300);
          this.renderOrderCard();
        }
      );
    } else if (stall.id === 'tanghulu') {
      this.dom.dockHintText.textContent = '1. 依順序串上 3 顆水果 → 2. 裹熱麥芽糖 → 3. 冰鎮脆化 → 4. 交付客人！';
      stall.fruits.forEach((f) => {
        addBtn(
          `<span class="color-dot" style="background:${f.hex}"></span> 串${f.label}`,
          '',
          () => {
            if (state.skewered.length >= 3) return;
            sound.playPop();
            state.skewered.push(f);
            this.syncVisual(stall.id);
            this.renderOrderCard();
            this.renderControlDock();
          },
          state.skewered.length >= 3 || state.glazed
        );
      });
      addBtn(
        '<i class="fa-solid fa-droplet"></i> 裹熱麥芽糖',
        state.glazed ? 'selected' : 'primary',
        () => {
          sound.playSizzle(0.2);
          state.glazed = true;
          this.syncVisual(stall.id);
          this.renderOrderCard();
          this.renderControlDock();
        },
        state.skewered.length < 3 || state.glazed
      );
      addBtn(
        '<i class="fa-solid fa-snowflake"></i> 冰鎮定型',
        state.chilled ? 'selected' : 'primary',
        () => {
          sound.playClick(760);
          state.chilled = true;
          this.syncVisual(stall.id);
          this.renderOrderCard();
          this.renderControlDock();
        },
        !state.glazed || state.chilled
      );
    } else if (stall.id === 'takoyaki') {
      this.dom.dockHintText.textContent = '1. 倒麵糊 → 2. 加章魚塊 → 3. 煎至半熟按翻面 → 4. 淋指定醬汁出餐！';
      addBtn(
        '<i class="fa-solid fa-fill-drip"></i> 倒入麵糊',
        state.hasBatter ? 'selected' : 'primary',
        () => {
          sound.playSizzle(0.25);
          state.hasBatter = true;
          this.syncVisual(stall.id);
          this.renderOrderCard();
          this.renderControlDock();
        },
        state.hasBatter
      );
      addBtn(
        '<i class="fa-solid fa-circle-dot"></i> 加章魚塊',
        state.hasOctopus ? 'selected' : 'primary',
        () => {
          sound.playPop();
          state.hasOctopus = true;
          this.renderOrderCard();
          this.renderControlDock();
        },
        !state.hasBatter || state.hasOctopus
      );
      addBtn(
        '<i class="fa-solid fa-arrows-rotate"></i> 翻面煎烤',
        state.flipped ? 'selected' : 'primary',
        () => {
          sound.playPop();
          state.flipped = true;
          state.justFlipped = true;
          this.syncVisual(stall.id);
          this.renderOrderCard();
          this.renderControlDock();
        },
        !state.hasOctopus || state.flipped
      );
      stall.sauces.forEach((s) => {
        addBtn(
          `<span class="color-dot" style="background:${s.hex}"></span> ${s.label}`,
          state.sauce?.id === s.id ? 'selected' : '',
          () => {
            sound.playClick(640);
            state.sauce = s;
            this.syncVisual(stall.id);
            this.renderOrderCard();
            this.renderControlDock();
          },
          !state.flipped
        );
      });
    } else if (stall.id === 'steak') {
      this.dom.dockHintText.textContent = '1. 牛排下鐵板 → 2. 到達目標熟度按「翻面定型」 → 3. 加麵與蛋 → 4. 淋醬出餐！';
      addBtn(
        '<i class="fa-solid fa-fire"></i> 下鐵板煎烤',
        state.onGrill ? 'selected' : 'primary',
        () => {
          sound.playSizzle(0.4);
          state.onGrill = true;
          this.syncVisual(stall.id);
          this.renderOrderCard();
          this.renderControlDock();
        },
        state.onGrill
      );
      addBtn(
        '<i class="fa-solid fa-hand"></i> 翻面定型（停火）',
        state.stopped ? 'selected' : 'primary',
        () => {
          sound.playSizzle(0.32);
          state.stopped = true;
          state.justFlipped = true;
          this.syncVisual(stall.id);
          this.renderOrderCard();
          this.renderControlDock();
        },
        !state.onGrill || state.stopped
      );
      addBtn(
        '<i class="fa-solid fa-bacon"></i> 加鐵板麵',
        state.hasNoodles ? 'selected' : '',
        () => {
          sound.playPop();
          state.hasNoodles = true;
          this.syncVisual(stall.id);
          this.renderOrderCard();
          this.renderControlDock();
        },
        !state.onGrill || state.hasNoodles
      );
      addBtn(
        '<i class="fa-solid fa-egg"></i> 打荷包蛋',
        state.hasEgg ? 'selected' : '',
        () => {
          sound.playSizzle(0.22);
          state.hasEgg = true;
          this.syncVisual(stall.id);
          this.renderOrderCard();
          this.renderControlDock();
        },
        !state.onGrill || state.hasEgg
      );
      stall.sauces.forEach((s) => {
        addBtn(
          `<span class="color-dot" style="background:${s.hex}"></span> ${s.label}`,
          state.sauce?.id === s.id ? 'selected' : '',
          () => {
            sound.playSizzle(0.3);
            state.sauce = s;
            this.syncVisual(stall.id);
            this.renderOrderCard();
            this.renderControlDock();
          },
          !state.onGrill
        );
      });
    } else if (stall.id === 'noodles') {
      this.dom.dockHintText.textContent = '1. 選麵條下鍋 → 2. 達綠色 Q 彈區間按「撈起裝碗」 → 3. 加高湯與指定配料！';
      stall.noodleTypes.forEach((nt) => {
        addBtn(
          `<i class="fa-solid fa-wheat-awn"></i> 下${nt.label}`,
          state.noodleType?.id === nt.id ? 'selected' : 'primary',
          () => {
            sound.playSizzle(0.24);
            state.noodleType = nt;
            state.inPot = true;
            this.syncVisual(stall.id);
            this.renderOrderCard();
            this.renderControlDock();
          },
          state.inPot || state.inBowl
        );
      });
      addBtn(
        '<i class="fa-solid fa-arrow-up-from-water-pump"></i> 撈起裝碗',
        state.inBowl ? 'selected' : 'primary',
        () => {
          sound.playPop();
          state.inPot = false;
          state.inBowl = true;
          this.syncVisual(stall.id);
          this.renderOrderCard();
          this.renderControlDock();
        },
        !state.inPot
      );
      addBtn(
        '<i class="fa-solid fa-mug-saucer"></i> 淋肉燥高湯',
        state.hasBroth ? 'selected' : '',
        () => {
          sound.playLadleSplash();
          state.hasBroth = true;
          this.syncVisual(stall.id);
          this.renderOrderCard();
          this.renderControlDock();
        },
        !state.inBowl || state.hasBroth
      );
      stall.toppings.forEach((tp) => {
        const added = state.toppings.includes(tp.id);
        addBtn(
          `<i class="${tp.icon}"></i> 加${tp.label}`,
          added ? 'selected' : '',
          () => {
            if (added) return;
            sound.playPop();
            state.toppings.push(tp.id);
            this.syncVisual(stall.id);
            this.renderOrderCard();
            this.renderControlDock();
          },
          !state.inBowl || added
        );
      });
    } else if (stall.id === 'stinky-tofu') {
      this.dom.dockHintText.textContent = '1. 臭豆腐下油鍋 → 2. 炸至綠色酥脆區間起鍋裝盤 → 3. 戳洞淋指定醬汁 + 夾泡菜！';
      addBtn(
        '<i class="fa-solid fa-fire"></i> 下油鍋酥炸',
        state.inFryer ? 'selected' : 'primary',
        () => {
          sound.playDeepFry(0.55);
          state.inFryer = true;
          this.syncVisual(stall.id);
          this.renderOrderCard();
          this.renderControlDock();
        },
        state.inFryer || state.plated
      );
      addBtn(
        '<i class="fa-solid fa-utensils"></i> 起鍋裝盤',
        state.plated ? 'selected' : 'primary',
        () => {
          sound.playPop();
          state.inFryer = false;
          state.plated = true;
          this.syncVisual(stall.id);
          this.renderOrderCard();
          this.renderControlDock();
        },
        !state.inFryer
      );
      stall.spiceLevels.forEach((sp) => {
        addBtn(
          `<span class="color-dot" style="background:${sp.hex}"></span> 戳洞加${sp.label}`,
          state.spice?.id === sp.id ? 'selected' : '',
          () => {
            sound.playClick(620);
            state.spice = sp;
            this.syncVisual(stall.id);
            this.renderOrderCard();
            this.renderControlDock();
          },
          !state.plated
        );
      });
      addBtn(
        '<i class="fa-solid fa-leaf"></i> 夾滿臺式泡菜',
        state.hasKimchi ? 'selected' : '',
        () => {
          sound.playPop();
          state.hasKimchi = true;
          this.syncVisual(stall.id);
          this.renderOrderCard();
          this.renderControlDock();
        },
        !state.plated || state.hasKimchi
      );
    } else if (stall.id === 'fried-chicken') {
      this.dom.dockHintText.textContent = '1. 雞排下油鍋 → 2. 炸至黃金酥脆撈起瀝油 → 3. 撒指定調味粉 → 4. 依需求切或不切！';
      addBtn(
        '<i class="fa-solid fa-fire-flame-curved"></i> 下鍋酥炸雞排',
        state.inFryer ? 'selected' : 'primary',
        () => {
          sound.playDeepFry(0.6);
          state.inFryer = true;
          this.syncVisual(stall.id);
          this.renderOrderCard();
          this.renderControlDock();
        },
        state.inFryer || state.drained
      );
      addBtn(
        '<i class="fa-solid fa-arrow-up"></i> 撈起瀝油',
        state.drained ? 'selected' : 'primary',
        () => {
          sound.playPop();
          state.inFryer = false;
          state.drained = true;
          this.syncVisual(stall.id);
          this.renderOrderCard();
          this.renderControlDock();
        },
        !state.inFryer
      );
      stall.powders.forEach((p) => {
        addBtn(
          `<span class="color-dot" style="background:${p.hex}"></span> 撒${p.label}`,
          state.powder?.id === p.id ? 'selected' : '',
          () => {
            sound.playPowderShake();
            state.powder = p;
            this.syncVisual(stall.id);
            this.renderOrderCard();
            this.renderControlDock();
          },
          !state.drained
        );
      });
      stall.cutOptions.forEach((c) => {
        addBtn(
          `<i class="fa-solid fa-scissors"></i> ${c.label}`,
          state.cutOption?.id === c.id ? 'selected' : '',
          () => {
            sound.playClick(660);
            state.cutOption = c;
            this.syncVisual(stall.id);
            this.renderOrderCard();
            this.renderControlDock();
          },
          !state.drained
        );
      });
    } else if (stall.id === 'tofu-pudding') {
      this.dom.dockHintText.textContent = '1. 從木桶舀入滑嫩豆花 → 2. 淋上指定糖水或豆漿 → 3. 加上客人指定的配料！';
      addBtn(
        '<i class="fa-solid fa-spoon"></i> 木桶舀豆花',
        state.hasPudding ? 'selected' : 'primary',
        () => {
          sound.playLadleSplash();
          state.hasPudding = true;
          this.syncVisual(stall.id);
          this.renderOrderCard();
          this.renderControlDock();
        },
        state.hasPudding
      );
      stall.bases.forEach((b) => {
        addBtn(
          `<span class="color-dot" style="background:${b.hex}"></span> ${b.label}`,
          state.base?.id === b.id ? 'selected' : '',
          () => {
            sound.playClick(580);
            state.base = b;
            this.syncVisual(stall.id);
            this.renderOrderCard();
            this.renderControlDock();
          },
          !state.hasPudding
        );
      });
      stall.toppings.forEach((tp) => {
        const added = state.toppings.includes(tp.id);
        addBtn(
          `<i class="${tp.icon}"></i> 加${tp.label}`,
          added ? 'selected' : '',
          () => {
            if (added) return;
            sound.playPop();
            state.toppings.push(tp.id);
            this.syncVisual(stall.id);
            this.renderOrderCard();
            this.renderControlDock();
          },
          !state.hasPudding || added
        );
      });
    } else if (stall.id === 'egg-cake') {
      this.dom.dockHintText.textContent = '1. 倒入蛋香麵糊 → 2. 加指定內餡 → 3. 蓋模烘烤至綠色區間 → 4. 掀蓋裝袋出餐！';
      addBtn(
        '<i class="fa-solid fa-fill-drip"></i> 倒入蛋香麵糊',
        state.hasBatter ? 'selected' : 'primary',
        () => {
          sound.playLadleSplash();
          state.hasBatter = true;
          this.syncVisual(stall.id);
          this.renderOrderCard();
          this.renderControlDock();
        },
        state.hasBatter
      );
      stall.fillings.forEach((f) => {
        addBtn(
          `<span class="color-dot" style="background:${f.hex}"></span> ${f.label}`,
          state.filling?.id === f.id ? 'selected' : '',
          () => {
            sound.playPop();
            state.filling = f;
            this.syncVisual(stall.id);
            this.renderOrderCard();
            this.renderControlDock();
          },
          !state.hasBatter || state.lidClosed || state.bagged
        );
      });
      addBtn(
        '<i class="fa-solid fa-fire"></i> 蓋模翻轉烘烤',
        state.lidClosed ? 'selected' : 'primary',
        () => {
          sound.playSizzle(0.32);
          state.lidClosed = true;
          this.syncVisual(stall.id);
          this.renderOrderCard();
          this.renderControlDock();
        },
        !state.filling || state.lidClosed || state.bagged
      );
      addBtn(
        '<i class="fa-solid fa-bag-shopping"></i> 掀蓋裝紙袋',
        state.bagged ? 'selected' : 'primary',
        () => {
          sound.playPop();
          state.lidClosed = false;
          state.bagged = true;
          this.syncVisual(stall.id);
          this.renderOrderCard();
          this.renderControlDock();
        },
        !state.lidClosed
      );
    } else if (stall.id === 'bubble-tea') {
      this.dom.dockHintText.textContent = '1. 加黑糖珍珠 → 2. 倒指定茶底 → 3. 選冰塊 → 4. 強力手搖封膜出杯！';
      addBtn(
        '<i class="fa-solid fa-braille"></i> 加黑糖珍珠',
        state.hasPearls ? 'selected' : 'primary',
        () => {
          sound.playPop();
          state.hasPearls = true;
          this.syncVisual(stall.id);
          this.renderOrderCard();
          this.renderControlDock();
        },
        state.hasPearls
      );
      stall.teas.forEach((t) => {
        addBtn(
          `<span class="color-dot" style="background:${t.hex}"></span> ${t.label}`,
          state.tea?.id === t.id ? 'selected' : '',
          () => {
            sound.playClick(560);
            state.tea = t;
            this.syncVisual(stall.id);
            this.renderOrderCard();
            this.renderControlDock();
          },
          !state.hasPearls
        );
      });
      stall.iceLevels.forEach((ice) => {
        addBtn(
          `<i class="fa-solid fa-cubes"></i> ${ice.label}`,
          state.ice?.id === ice.id ? 'selected' : '',
          () => {
            sound.playClick(680);
            state.ice = ice;
            this.syncVisual(stall.id);
            this.renderOrderCard();
            this.renderControlDock();
          },
          !state.tea
        );
      });
      addBtn(
        '<i class="fa-solid fa-hand-fist"></i> 強力手搖',
        state.shaken ? 'selected' : 'primary',
        () => {
          sound.playSpin();
          state.shaken = true;
          state.justShaken = true;
          this.syncVisual(stall.id);
          this.renderOrderCard();
          this.renderControlDock();
        },
        !state.ice || state.shaken
      );
    }

    // 分隔線與共用「重做」「交付出餐」按鈕
    const divider = document.createElement('span');
    divider.className = 'dock-divider';
    box.appendChild(divider);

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

  /** 即時評估目前料理台是否已達成顧客訂單條件 */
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

  /** 驗證目前攤位的餐點是否符合顧客訂單並結算獎金 */
  serveCurrentOrder() {
    const stallId = this.currentStallId;
    const order = this.orders.get(stallId);
    const { ok, failReason } = this.evaluateOrder(stallId);

    if (ok) {
      sound.playCashRegister();
      this.save.combo += 1;
      this.save.served += 1;
      this.save.servedByStall[stallId] = (this.save.servedByStall[stallId] || 0) + 1;
      const tipBonus = Math.round((order.patience / order.maxPatience) * 20) + Math.min(this.save.combo * 5, 50);
      const earned = order.reward + tipBonus;
      this.save.money += earned;
      this.save.stars = Math.min(5.0, this.save.stars + 0.05);
      this.persistSave();

      this.scene3d.triggerSuccessEffect(stallId);
      this.showChefStamp(this.save.combo);
      this.showToast(
        `完美出餐！獲得 NT$ ${earned}（含小費與連擊 +${tipBonus}）`,
        'success',
        'fa-solid fa-coins'
      );

      this.updateHUD();
      // HUD 資金與連擊彈跳回饋
      [this.dom.hudMoney?.parentElement, this.dom.hudCombo?.parentElement].forEach((pill) => {
        if (!pill) return;
        pill.classList.remove('stat-bump');
        void pill.offsetWidth;
        pill.classList.add('stat-bump');
      });
      // 保留 0.85 秒讓玩家欣賞剛出爐的 3D 美食特寫，再切換下一位顧客
      setTimeout(() => {
        this.cookStates.set(stallId, this.createInitialCookState(stallId));
        this.orders.set(stallId, generateOrderForStall(stallId, this.getStallLevel(stallId)));
        this.syncVisual(stallId);
        if (this.currentStallId === stallId) {
          this.renderOrderCard();
          this.renderControlDock();
        }
      }, 850);
    } else {
      sound.playError();
      this.save.combo = 0;
      this.updateHUD();
      this.showToast(failReason, 'error', 'fa-solid fa-circle-xmark');
    }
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

    if (!this.isOverview) {
      const stallId = this.currentStallId;
      const state = this.cookStates.get(stallId);
      const order = this.orders.get(stallId);
      let visualDirty = false;

      // 推動需要火候/時間掌控的料理進度
      if (stallId === 'takoyaki' && state.hasBatter && state.cookProgress < 105) {
        state.cookProgress += dt * 13;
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

window.addEventListener('DOMContentLoaded', () => {
  new StreetFoodGame();
});
