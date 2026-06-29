// app.js - 全局应用生命周期与状态初始化
const Store = require('./utils/store');

App({
  onLaunch() {
    // 初始化全局状态
    this.globalData = {
      store: new Store(),
      userInfo: null,
      windowInfo: null,
      deviceInfo: null,
    };

    // 获取系统信息（使用新 API 替代已废弃的 getSystemInfoSync）
    try {
      this.globalData.windowInfo = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
      this.globalData.deviceInfo = wx.getDeviceInfo ? wx.getDeviceInfo() : {};
    } catch (e) {
      this.globalData.windowInfo = { windowWidth: 375, windowHeight: 667, statusBarHeight: 20 };
      this.globalData.deviceInfo = {};
    }

    // 检查更新
    if (wx.canIUse('getUpdateManager')) {
      const updateManager = wx.getUpdateManager();
      updateManager.onUpdateReady(() => {
        wx.showModal({
          title: '更新提示',
          content: '新版本已就绪，是否重启应用？',
          success: (res) => {
            if (res.confirm) updateManager.applyUpdate();
          },
        });
      });
    }
  },

  // 获取全局 Store 实例
  getStore() {
    return this.globalData.store;
  },

  // 获取窗口信息
  getWindowInfo() {
    return this.globalData.windowInfo;
  },
});
