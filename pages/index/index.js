// pages/index/index.js

const { MOCK_DISHES } = require('../../utils/data');
const app = getApp();

Page({
  data: {
    dishes: [],
    statusBarHeight: 20,
    navBarHeight: 44,
  },

  onLoad() {
    // 使用新 API 获取系统信息
    try {
      let statusBarHeight = 20;
      if (wx.getWindowInfo) {
        statusBarHeight = wx.getWindowInfo().statusBarHeight;
      } else {
        statusBarHeight = wx.getSystemInfoSync().statusBarHeight;
      }

      const menuButton = wx.getMenuButtonBoundingClientRect();
      const navBarHeight = Math.max(
        menuButton.height + (menuButton.top - statusBarHeight) * 2,
        44
      );

      this.setData({
        statusBarHeight,
        navBarHeight,
      });
    } catch (e) {
      this.setData({
        statusBarHeight: 20,
        navBarHeight: 44,
      });
    }

    app.getStore().reset();
    this.loadDishes();
  },

  onShow() {
    const store = app.getStore();
    if (store.get('isFinished')) {
      wx.switchTab({ url: '/pages/selected/selected' });
    }
  },

  loadDishes() {
    const shuffled = [...MOCK_DISHES].sort(() => Math.random() - 0.5);
    this.setData({ dishes: shuffled });
  },

  onPickFinish(e) {
    const { pendingCount } = e.detail;
    if (pendingCount > 0) {
      wx.navigateTo({ url: '/pages/pending/pending' });
    } else {
      wx.navigateTo({ url: '/pages/selected/selected' });
    }
  },

  onShareAppMessage() {
    return {
      title: '今天吃什么？来滑动挑选吧！',
      path: '/pages/index/index',
    };
  },
});
