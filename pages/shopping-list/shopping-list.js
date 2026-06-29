// pages/shopping-list/shopping-list.js

const { CATEGORY_MAP } = require('../../utils/data');
const app = getApp();

Page({
  data: {
    categoryGroups: [],
    totalCount: 0,
    checkedCount: 0,
    progressPercent: 0,
    allChecked: false,
  },

  onShow() {
    const store = app.getStore();
    const items = store.get('shoppingItems');

    // 如果还没有生成清单，自动生成
    if (items.length === 0 && store.get('selectedDishes').length > 0) {
      store.generateShoppingList();
    }

    this.buildCategoryGroups(store.get('shoppingItems'));
  },

  // 按类别分组
  buildCategoryGroups(items) {
    const groups = {};
    items.forEach((item) => {
      const cat = item.category || '其他';
      if (!groups[cat]) {
        groups[cat] = [];
      }
      groups[cat].push(item);
    });

    // 按类别排序
    const sorted = Object.entries(groups)
      .sort((a, b) => {
        const orderA = CATEGORY_MAP[a[0]]?.order || 99;
        const orderB = CATEGORY_MAP[b[0]]?.order || 99;
        return orderA - orderB;
      })
      .map(([category, items]) => ({
        category,
        emj: CATEGORY_MAP[category]?.icon || '📦',
        items,
      }));

    const checkedCount = items.filter((i) => i.checked).length;

    this.setData({
      categoryGroups: sorted,
      totalCount: items.length,
      checkedCount,
      progressPercent: items.length > 0 ? Math.round((checkedCount / items.length) * 100) : 0,
      allChecked: checkedCount === items.length && items.length > 0,
    });
  },

  // 切换勾选
  onToggle(e) {
    const { id } = e.currentTarget.dataset;
    app.getStore().toggleShoppingItem(id);
    this.buildCategoryGroups(app.getStore().get('shoppingItems'));
  },

  // 全部勾选/取消
  onToggleAll() {
    const store = app.getStore();
    const items = store.get('shoppingItems');
    const allChecked = items.every((i) => i.checked);

    items.forEach((i) => {
      if (i.checked === allChecked) {
        store.toggleShoppingItem(i.id);
      }
    });

    this.buildCategoryGroups(store.get('shoppingItems'));
  },

  // 分享清单
  onShare() {
    const store = app.getStore();
    const items = store.get('shoppingItems');
    const unchecked = items.filter((i) => !i.checked);
    if (unchecked.length > 0) {
      const names = unchecked.map((i) => i.name).join('、');
      wx.showToast({
        title: `还有${unchecked.length}项待采购`,
        icon: 'none',
        duration: 1500,
      });
    }
  },

  // 开始做菜
  onStartCooking() {
    wx.navigateTo({ url: '/pages/recipe/recipe' });
  },

  goToSelected() {
    wx.switchTab({ url: '/pages/selected/selected' });
  },

  onShareAppMessage() {
    const store = app.getStore();
    const items = store.get('shoppingItems');
    const list = items.map((i) => `${i.checked ? '✓' : '○'} ${i.name} ${i.amount}`).join('\n');
    return {
      title: '我的采购清单',
      path: '/pages/index/index',
    };
  },
});
