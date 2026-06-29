// pages/recipe/recipe.js

const app = getApp();

Page({
  data: {
    dishes: [],
    currentIndex: 0,
    timerSeconds: 0,
    timerInterval: null,
  },

  onLoad() {
    const store = app.getStore();
    const dishes = store.get('selectedDishes');
    this.setData({ dishes });
  },

  onUnload() {
    this.stopTimer();
  },

  // 滑动切菜
  onSwiperChange(e) {
    this.stopTimer();
    this.setData({ currentIndex: e.detail.current });
  },

  // 启动计时器
  onStartTimer(e) {
    const seconds = e.currentTarget.dataset.seconds;
    if (this.data.timerInterval) {
      this.stopTimer();
      return;
    }

    this.setData({ timerSeconds: seconds });
    wx.showToast({ title: `计时 ${seconds} 秒开始`, icon: 'none', duration: 1000 });

    this.data.timerInterval = setInterval(() => {
      if (this.data.timerSeconds <= 0) {
        this.stopTimer();
        wx.showModal({
          title: '时间到!',
          content: '这一步已经完成，继续下一步吧',
          showCancel: false,
        });
        return;
      }
      this.setData({ timerSeconds: this.data.timerSeconds - 1 });
    }, 1000);
  },

  stopTimer() {
    if (this.data.timerInterval) {
      clearInterval(this.data.timerInterval);
      this.setData({ timerInterval: null, timerSeconds: 0 });
    }
  },

  onShareAppMessage() {
    const dish = this.data.dishes[this.data.currentIndex];
    return {
      title: `我在学做「${dish?.name || '美味佳肴'}」，来看看！`,
      path: '/pages/index/index',
    };
  },
});
