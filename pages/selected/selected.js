// pages/selected/selected.js

const app = getApp();

Page({
  data: {
    selectedDishes: [],
    totalTime: 0,
    difficultyText: '',
    _unsubscribe: null,
  },

  onLoad() {
    this.loadData();
  },

  onShow() {
    this.loadData();
  },

  onUnload() {
    if (this.data._unsubscribe) {
      this.data._unsubscribe();
    }
  },

  loadData() {
    const store = app.getStore();
    const dishes = store.get('selectedDishes');
    const totalTime = dishes.reduce((sum, d) => sum + d.duration, 0);
    const maxDiff = dishes.reduce((max, d) => Math.max(max, d.difficulty || 1), 1);

    this.setData({
      selectedDishes: dishes,
      totalTime,
      difficultyText: maxDiff === 1 ? '整体简单' : maxDiff === 2 ? '中等难度' : '有挑战性',
    });
  },

  // 删除菜品
  onDelete(e) {
    const { id } = e.currentTarget.dataset;
    wx.showModal({
      title: '移除菜品',
      content: '确定要移除这道菜吗？',
      success: (res) => {
        if (res.confirm) {
          app.getStore().removeSelected(id);
          this.loadData();
        }
      },
    });
  },

  // 份量减少
  onPortionMinus(e) {
    const { id } = e.currentTarget.dataset;
    const dish = this.data.selectedDishes.find((d) => d.id === id);
    if (dish && dish.portions > 1) {
      app.getStore().updatePortions(id, dish.portions - 1);
      this.loadData();
    }
  },

  // 份量增加
  onPortionPlus(e) {
    const { id } = e.currentTarget.dataset;
    const dish = this.data.selectedDishes.find((d) => d.id === id);
    if (dish && dish.portions < 4) {
      app.getStore().updatePortions(id, dish.portions + 1);
      this.loadData();
    }
  },

  // 生成采购清单
  onGenerate() {
    app.getStore().generateShoppingList();
    wx.navigateTo({ url: '/pages/shopping-list/shopping-list' });
  },

  // 回到首页
  goBack() {
    wx.switchTab({ url: '/pages/index/index' });
  },

  onShareAppMessage() {
    const dishes = this.data.selectedDishes;
    const names = dishes.map((d) => d.name).join('、');
    return {
      title: `我今天要吃：${names}`,
      path: '/pages/index/index',
    };
  },
});
