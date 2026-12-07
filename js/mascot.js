/**
 * 臺灣街頭小吃 3D 遊戲系統 - 左下角吉祥物（可自由拖曳至畫面任何地方 + 懸停霓虹彩色發光抖動）
 * 圖檔路徑：image/LiyuChillGuy.svg
 */

const CHEER_LINES = [
  '頭家加油！今天夜市生意一定強強滾！',
  '臭豆腐記得要炸酥加滿泡菜喔！',
  '香雞排不切最鎖汁，記得聽客人點餐！',
  '手工豆花加花生跟粉圓超絕配！',
  '你可以把我拖到畫面的任何地方喔！',
  '連擊越高小費越多，快升級攤位吧！'
];

class DraggableMascot {
  constructor() {
    this.el = document.getElementById('mascot-widget');
    this.bubble = document.getElementById('mascot-bubble');
    this.bubbleText = document.getElementById('mascot-bubble-text');
    if (!this.el) return;

    this.isDragging = false;
    this.moved = false;
    this.startX = 0;
    this.startY = 0;
    this.origLeft = 0;
    this.origTop = 0;
    this.bubbleTimer = null;

    this.bindEvents();
  }

  bindEvents() {
    this.el.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      this.moved = false;
      this.el.classList.add('dragging', 'neon-active');
      this.el.setPointerCapture(e.pointerId);

      const rect = this.el.getBoundingClientRect();
      this.origLeft = rect.left;
      this.origTop = rect.top;
      this.startX = e.clientX;
      this.startY = e.clientY;

      // 切換為 left/top 定位以便自由拖曳到視窗任何地方
      this.el.style.left = `${rect.left}px`;
      this.el.style.top = `${rect.top}px`;
      this.el.style.bottom = 'auto';
      this.el.style.right = 'auto';
    });

    this.el.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.startX;
      const dy = e.clientY - this.startY;

      if (Math.hypot(dx, dy) > 5) {
        this.moved = true;
      }

      const maxLeft = window.innerWidth - this.el.offsetWidth - 6;
      const maxTop = window.innerHeight - this.el.offsetHeight - 6;
      const nextLeft = Math.max(6, Math.min(maxLeft, this.origLeft + dx));
      const nextTop = Math.max(6, Math.min(maxTop, this.origTop + dy));

      this.el.style.left = `${nextLeft}px`;
      this.el.style.top = `${nextTop}px`;
    });

    const endDrag = (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.el.classList.remove('dragging');
      try {
        this.el.releasePointerCapture(e.pointerId);
      } catch {
        // 略過未捕獲狀態
      }

      if (!this.moved) {
        this.showRandomBubble();
      }
      setTimeout(() => {
        this.el.classList.remove('neon-active');
      }, 900);
    };

    this.el.addEventListener('pointerup', endDrag);
    this.el.addEventListener('pointercancel', endDrag);

    // 視窗縮放時確保吉祥物維持在可視範圍內
    window.addEventListener('resize', () => {
      if (this.el.style.top && this.el.style.top !== 'auto') {
        const rect = this.el.getBoundingClientRect();
        const maxLeft = window.innerWidth - this.el.offsetWidth - 6;
        const maxTop = window.innerHeight - this.el.offsetHeight - 6;
        this.el.style.left = `${Math.max(6, Math.min(maxLeft, rect.left))}px`;
        this.el.style.top = `${Math.max(6, Math.min(maxTop, rect.top))}px`;
      }
    });
  }

  showRandomBubble() {
    const line = CHEER_LINES[Math.floor(Math.random() * CHEER_LINES.length)];
    this.bubbleText.textContent = line;
    this.bubble.classList.remove('hidden');
    clearTimeout(this.bubbleTimer);
    this.bubbleTimer = setTimeout(() => {
      this.bubble.classList.add('hidden');
    }, 2800);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new DraggableMascot();
});
