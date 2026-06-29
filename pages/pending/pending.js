// pages/pending/pending.js

const app = getApp();

Page({
  data: {
    pendingDishes: [],
    selectedCount: 0,
  },

  onShow() {
    this.loadData();
  },

  loadData() {
    const store = app.getStore();
    this.setData({
      pendingDishes: store.get('pendingDishes'),
      selectedCount: store.get('selectedDishes').length,
    });
  },

  // 将单个待定菜品加入已选
  onAdd(e) {
    const { id } = e.currentTarget.dataset;
    app.getStore().movePendingToSelected(id);
    wx.showToast({ title: '已加入菜单', icon: 'success', duration: 1000 });
    this.loadData();
  },

  // 跳过某个待定菜品（从待定中移除）
  onSkip(e) {
    const { id } = e.currentTarget.dataset;
    const dish = this.data.pendingDishes.find((d) => d.id === id);
    if (!dish) return;

    // 从待定列表移除（通过 filter 更新 store）
    const store = app.getStore();
    const updated = store.get('pendingDishes').filter((d) => d.id !== id);
    store.set('pendingDishes', updated);
    this.loadData();
  },

  // 全部加入已选
  onAddAll() {
    const store = app.getStore();
    const pending = [...store.get('pendingDishes')];
    pending.forEach((dish) => {
      store.movePendingToSelected(dish.id);
    });
    wx.showToast({ title: '已全部加入菜单', icon: 'success' });
    this.loadData();
  },

  // 清空待定
  onClearAll() {
    wx.showModal({
      title: '清空待定',
      content: '确定要清空所有待定菜品吗？',
      success: (res) => {
        if (res.confirm) {
          app.getStore().set('pendingDishes', []);
          this.loadData();
        }
      },
    });
  },

  // 进入已选菜单页
  onNext() {
    wx.navigateTo({ url: '/pages/selected/selected' });
  },

  onShareAppMessage() {
    return {
      title: '今天吃什么？来看看我的待选菜单',
      path: '/pages/index/index',
    };
  },
});
