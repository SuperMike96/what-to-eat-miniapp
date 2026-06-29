// utils/store.js - 全局状态管理
// 简易响应式 Store，支持数据订阅

class Store {
  constructor() {
    // 核心数据
    this._state = {
      // 所有可用菜品
      allDishes: [],
      // 已选菜品（右滑收集）
      selectedDishes: [],
      // 待定菜品（上滑收集）
      pendingDishes: [],
      // 已跳过菜品 ID 集合
      skippedIds: new Set(),
      // 当前卡片索引
      currentIndex: 0,
      // 操作历史（用于撤销）
      actionHistory: [],
      // 采购清单
      shoppingItems: [],
      // 是否已完成挑选
      isFinished: false,
    };

    // 订阅者列表
    this._listeners = {};
  }

  // ========== 数据读取 ==========
  get(key) {
    return this._state[key];
  }

  getState() {
    return { ...this._state };
  }

  // ========== 数据更新 ==========
  set(key, value) {
    this._state[key] = value;
    this._notify(key);
  }

  // 批量更新，减少通知次数
  batchUpdate(updates) {
    const keys = Object.keys(updates);
    keys.forEach((key) => {
      this._state[key] = updates[key];
    });
    keys.forEach((key) => this._notify(key));
  }

  // ========== 订阅机制 ==========
  subscribe(key, callback) {
    if (!this._listeners[key]) {
      this._listeners[key] = [];
    }
    this._listeners[key].push(callback);
    // 返回取消订阅函数
    return () => {
      this._listeners[key] = this._listeners[key].filter(
        (cb) => cb !== callback
      );
    };
  }

  _notify(key) {
    const listeners = this._listeners[key] || [];
    listeners.forEach((cb) => cb(this._state[key]));
  }

  // ========== 核心业务操作 ==========

  // 右滑：加入已选
  selectDish(dish) {
    this._state.selectedDishes.push({ ...dish, portions: 1 });
    this._state.skippedIds.add(dish.id);
    this._state.actionHistory.push({ action: 'select', dish, timestamp: Date.now() });
    this._afterAction();
  }

  // 上滑：加入待定
  pendDish(dish) {
    this._state.pendingDishes.push(dish);
    this._state.skippedIds.add(dish.id);
    this._state.actionHistory.push({ action: 'pending', dish, timestamp: Date.now() });
    this._afterAction();
  }

  // 左滑：跳过
  skipDish(dish) {
    this._state.skippedIds.add(dish.id);
    this._state.actionHistory.push({ action: 'skip', dish, timestamp: Date.now() });
    this._afterAction();
  }

  _afterAction() {
    this._notify('actionHistory');
    this._notify('selectedDishes');
    this._notify('pendingDishes');
  }

  // 撤销最近操作
  undo() {
    const history = this._state.actionHistory;
    if (history.length === 0) return null;

    const lastAction = history.pop();
    this._state.skippedIds.delete(lastAction.dish.id);

    if (lastAction.action === 'select') {
      this._state.selectedDishes = this._state.selectedDishes.filter(
        (d) => d.id !== lastAction.dish.id
      );
    } else if (lastAction.action === 'pending') {
      this._state.pendingDishes = this._state.pendingDishes.filter(
        (d) => d.id !== lastAction.dish.id
      );
    }

    this._afterAction();
    return lastAction.dish;
  }

  // 将待定菜品移入已选
  movePendingToSelected(dishId) {
    const index = this._state.pendingDishes.findIndex((d) => d.id === dishId);
    if (index === -1) return;
    const [dish] = this._state.pendingDishes.splice(index, 1);
    this._state.selectedDishes.push({ ...dish, portions: 1 });
    this._state.actionHistory.push({
      action: 'select',
      dish,
      timestamp: Date.now(),
    });
    this._afterAction();
  }

  // 删除已选菜品
  removeSelected(dishId) {
    this._state.selectedDishes = this._state.selectedDishes.filter(
      (d) => d.id !== dishId
    );
    this._notify('selectedDishes');
  }

  // 调整份量
  updatePortions(dishId, portions) {
    const dish = this._state.selectedDishes.find((d) => d.id === dishId);
    if (dish) {
      dish.portions = Math.max(1, Math.min(4, portions));
      this._notify('selectedDishes');
    }
  }

  // 生成采购清单
  generateShoppingList() {
    const ingredientMap = {};

    this._state.selectedDishes.forEach((dish) => {
      const multiplier = dish.portions || 1;

      // 处理食材
      const allItems = [
        ...(dish.ingredients || []),
        ...(dish.seasonings || []),
      ];

      allItems.forEach((item) => {
        const key = `${item.name}_${item.category}`;
        if (!ingredientMap[key]) {
          ingredientMap[key] = {
            id: key,
            name: item.name,
            amount: this._multiplyAmount(item.amount, multiplier),
            category: item.category,
            checked: false,
            sourceDishes: [dish.name],
          };
        } else {
          ingredientMap[key].amount = this._mergeAmounts(
            ingredientMap[key].amount,
            this._multiplyAmount(item.amount, multiplier)
          );
          if (!ingredientMap[key].sourceDishes.includes(dish.name)) {
            ingredientMap[key].sourceDishes.push(dish.name);
          }
        }
      });
    });

    this._state.shoppingItems = Object.values(ingredientMap);
    this._notify('shoppingItems');
  }

  // 切换采购项勾选状态
  toggleShoppingItem(id) {
    const item = this._state.shoppingItems.find((i) => i.id === id);
    if (item) {
      item.checked = !item.checked;
      this._notify('shoppingItems');
    }
  }

  // 标注完成挑选
  finishPicking() {
    this._state.isFinished = true;
    this._notify('isFinished');
  }

  // 重置状态
  reset() {
    this._state = {
      ...this._state,
      selectedDishes: [],
      pendingDishes: [],
      skippedIds: new Set(),
      currentIndex: 0,
      actionHistory: [],
      shoppingItems: [],
      isFinished: false,
    };
  }

  // ========== 辅助方法 ==========
  _multiplyAmount(amount, multiplier) {
    if (!amount || multiplier === 1) return amount;
    // 简单处理数字部分
    const match = amount.match(/^([\d.]+)\s*(.*)$/);
    if (match) {
      const num = parseFloat(match[1]) * multiplier;
      // 保留合理精度
      const formatted = num % 1 === 0 ? num : parseFloat(num.toFixed(1));
      return `${formatted}${match[2]}`;
    }
    return amount;
  }

  _mergeAmounts(a, b) {
    if (!a || !b) return a || b;
    // 简单合并逻辑 - 实际项目中可能需要更智能的处理
    return `${a} + ${b}`;
  }
}

module.exports = Store;
