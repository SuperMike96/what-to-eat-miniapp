// components/swipe-card/swipe-card.js
// 探探风格滑动卡片 — 核心交互逻辑

const app = getApp();

Component({
  properties: {
    dishes: {
      type: Array,
      value: [],
    },
  },

  data: {
    visibleCards: [],
    totalCards: 0,
    cardState: '',
    cardAnimation: null,
    selectedCount: 0,

    // 内部状态
    _touchStartX: 0,
    _touchStartY: 0,
    _touchStartTime: 0,
    _isAnimating: false,
    _screenWidth: 375,
    _screenHeight: 667,
  },

  lifetimes: {
    attached() {
      let width = 375;
      let height = 667;
      try {
        if (wx.getWindowInfo) {
          const info = wx.getWindowInfo();
          width = info.windowWidth;
          height = info.windowHeight;
        } else {
          const info = wx.getSystemInfoSync();
          width = info.windowWidth;
          height = info.windowHeight;
        }
      } catch (e) { /* default */ }

      this.data._screenWidth = width;
      this.data._screenHeight = height;
    },
  },

  observers: {
    dishes(newVal) {
      if (newVal && newVal.length > 0) {
        this.setData({
          visibleCards: newVal.slice(0, 5),
          totalCards: newVal.length,
        });
      }
    },
  },

  methods: {
    onTouchStart(e) {
      if (this.data._isAnimating) return;
      const touch = e.touches[0];
      this.data._touchStartX = touch.clientX;
      this.data._touchStartY = touch.clientY;
      this.data._touchStartTime = Date.now();
    },

    onTouchMove(e) {
      if (this.data._isAnimating) return;
      const touch = e.touches[0];
      const deltaX = touch.clientX - this.data._touchStartX;
      const deltaY = touch.clientY - this.data._touchStartY;

      const threshold = this.data._screenWidth * 0.12;
      let newState = '';
      if (deltaX > threshold) {
        newState = 'like';
      } else if (deltaX < -threshold) {
        newState = 'nope';
      } else if (deltaY < -threshold * 2 && Math.abs(deltaX) < threshold) {
        newState = 'maybe';
      }

      if (this.data.cardState !== newState) {
        this.setData({ cardState: newState });
      }

      const rotation = deltaX * 0.08;
      this._applyTransform(deltaX, deltaY, rotation);
    },

    onTouchEnd(e) {
      if (this.data._isAnimating) return;

      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - this.data._touchStartX;
      const deltaY = touch.clientY - this.data._touchStartY;
      const elapsed = (Date.now() - this.data._touchStartTime) / 1000;
      const velocityX = deltaX / Math.max(elapsed, 0.001);

      const swipeThreshold = this.data._screenWidth * 0.25;
      const upThreshold = this.data._screenHeight * 0.18;
      const velocityThreshold = 0.5;

      const isRightSwipe = deltaX > swipeThreshold || velocityX > velocityThreshold;
      const isLeftSwipe = deltaX < -swipeThreshold || velocityX < -velocityThreshold;
      const isUpSwipe = deltaY < -upThreshold && Math.abs(deltaX) < swipeThreshold;

      if (isRightSwipe) {
        this._handleSwipe('like', deltaX, deltaY);
      } else if (isLeftSwipe) {
        this._handleSwipe('nope', deltaX, deltaY);
      } else if (isUpSwipe) {
        this._handleSwipe('maybe', deltaX, deltaY);
      } else {
        this._handleCancel();
      }
    },

    _handleSwipe(action) {
      if (this.data._isAnimating) return;
      this.data._isAnimating = true;

      const currentCard = this.data.visibleCards[0];
      if (!currentCard) {
        this.data._isAnimating = false;
        return;
      }

      this.setData({ cardState: action });

      const flyX = action === 'like' ? this.data._screenWidth * 1.5
        : action === 'nope' ? -this.data._screenWidth * 1.5 : 0;
      const flyY = action === 'maybe' ? -this.data._screenHeight * 1.2 : 0;
      const rotation = action === 'like' ? 25 : action === 'nope' ? -25 : 0;

      const animation = wx.createAnimation({
        duration: 350,
        timingFunction: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
      });
      animation.translate(flyX, flyY).rotate(rotation).opacity(0).step();
      this.setData({ cardAnimation: animation.export() });

      if (action === 'like') {
        app.getStore().selectDish(currentCard);
        this.setData({ selectedCount: app.getStore().get('selectedDishes').length });
      } else if (action === 'maybe') {
        app.getStore().pendDish(currentCard);
      } else {
        app.getStore().skipDish(currentCard);
      }

      setTimeout(() => { this._advanceCard(); }, 360);
    },

    _advanceCard() {
      const newCards = this.data.visibleCards.slice(1);
      const allDishes = this.properties.dishes;
      const usedCount = this.data.totalCards - newCards.length;

      if (newCards.length < 3 && usedCount < allDishes.length) {
        newCards.push(allDishes[usedCount]);
      }

      const resetAnimation = wx.createAnimation({ duration: 0 });
      resetAnimation.translate(0, 0).rotate(0).opacity(1).step();

      this.setData({
        visibleCards: newCards,
        cardState: '',
        cardAnimation: resetAnimation.export(),
        _isAnimating: false,
      });
    },

    _handleCancel() {
      const animation = wx.createAnimation({
        duration: 300,
        timingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      });
      animation.translate(0, 0).rotate(0).opacity(1).step();
      this.setData({
        cardState: '',
        cardAnimation: animation.export(),
      });
    },

    _applyTransform(deltaX, deltaY, rotation) {
      const animation = wx.createAnimation({
        duration: 0,
        timingFunction: 'linear',
      });
      animation.translate(deltaX, deltaY).rotate(rotation).step();
      this.setData({ cardAnimation: animation.export() });
    },

    // ========== 按钮操作 ==========

    onManualLike() {
      this._handleSwipe('like');
    },
    onManualNope() {
      this._handleSwipe('nope');
    },

    onUndo() {
      const lastDish = app.getStore().undo();
      if (lastDish) {
        // 避免重复 key：去重后再插入
        const existing = new Set(this.data.visibleCards.map(c => c.id));
        const newCards = existing.has(lastDish.id)
          ? this.data.visibleCards
          : [lastDish, ...this.data.visibleCards];
        this.setData({
          visibleCards: newCards,
          selectedCount: app.getStore().get('selectedDishes').length,
        });
        wx.showToast({ title: '已撤销', icon: 'none', duration: 1000 });
      } else {
        wx.showToast({ title: '没有可撤销的操作', icon: 'none', duration: 1000 });
      }
    },

    onFinish() {
      const count = app.getStore().get('selectedDishes').length;
      if (count === 0) {
        wx.showToast({ title: '请至少选一道菜', icon: 'none' });
        return;
      }
      app.getStore().finishPicking();
      this.triggerEvent('finish', {
        selectedCount: count,
        pendingCount: app.getStore().get('pendingDishes').length,
      });
    },

    onReset() {
      app.getStore().reset();
      this.setData({
        visibleCards: this.properties.dishes.slice(0, 5),
        totalCards: this.properties.dishes.length,
        cardState: '',
        cardAnimation: null,
        selectedCount: 0,
        _isAnimating: false,
      });
    },
  },
});
