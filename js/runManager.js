// 关卡流程管理器
// 整合游戏流程：奖励选择、商店、关卡转换

import {
  createRewardPool,
  applyReward,
  checkLevelComplete,
  nextLevel,
  levelFail,
  buyItem,
  getEligibleRunItemIds,
  getItemShopCost,
  getItemSellPrice,
  getEchoSellPrice,
  sellItem,
  sellEcho
} from './run.js';
import { config } from './config.js';
import { createItem } from './item.js';

export function createRunManager(game, renderer) {
  const rewardScreen = document.getElementById('rewardScreen');
  const shopScreen = document.getElementById('shopScreen');
  const levelFailScreen = document.getElementById('levelFail');
  const gameOverScreen = document.getElementById('gameOver');
  const skipRewardBtn = document.getElementById('skipRewardBtn');
  
  const rewardOptionsEl = document.getElementById('rewardOptions');
  const shopItemsEl = document.getElementById('shopItems');
  const shopOwnedEchoesEl = document.getElementById('shopOwnedEchoes');
  const shopOwnedItemsEl = document.getElementById('shopOwnedItems');
  
  let currentRewardPool = [];
  let shopItems = [];
  let isRewardScreenShowing = false;
  let isShopScreenShowing = false;

  function syncModalState() {
    const isModalOpen = isRewardScreenShowing || isShopScreenShowing || levelFailScreen.style.display === 'block';
    document.getElementById('gameContainer')?.classList.toggle('modal-open', isModalOpen);
  }

  function refreshShopGold(state) {
    document.getElementById('shopGold').textContent = state.gold;
  }

  // 已移除分离的出售回响与出售道具渲染面板，由全局 floating-panels 复用

  function renderShop(state) {
    refreshShopGold(state);

    shopItemsEl.innerHTML = '';
    shopItems.forEach((item, index) => {
      const cost = getItemShopCost(item);
      const itemEl = document.createElement('div');
      itemEl.className = 'shop-item';
      itemEl.innerHTML = `
        <div class="item-info">
          <div class="item-name">${item.name}</div>
          <div class="item-desc">${item.description}</div>
        </div>
        <div class="shop-item-actions">
          <span class="item-cost">${cost}金</span>
          <button data-buy-item="${index}">购买</button>
        </div>
      `;
      shopItemsEl.appendChild(itemEl);
    });

    if (!shopItems.length) {
      const emptyEl = document.createElement('div');
      emptyEl.className = 'shop-item empty';
      emptyEl.textContent = '本轮商品已售空';
      shopItemsEl.appendChild(emptyEl);
    }
  }
  
  // 显示奖励选择界面
  function showRewardScreen(state) {
    isRewardScreenShowing = true;
    state.inShopOrReward = true;
    syncModalState();
    
    // 立即刷新左右两边的侧面板，让出售按钮浮现
    renderer.renderItemSlots(state);
    renderer.renderResonanceSlots(state);
    
    document.getElementById('rewardScore').textContent = state.score;
    document.getElementById('rewardTarget').textContent = state.levelTarget;
    
    // 生成奖励池
    currentRewardPool = createRewardPool(state);
    
    // 渲染奖励选项
    rewardOptionsEl.innerHTML = '';
    currentRewardPool.forEach((reward, index) => {
      const optionEl = document.createElement('div');
      optionEl.className = 'reward-option';
      optionEl.innerHTML = `
        <div class="reward-name">${reward.displayName} <span class="reward-rarity ${reward.data.rarity}">${rarityText(reward.data.rarity)}</span></div>
        <div class="reward-desc">${reward.description}</div>
      `;
      optionEl.addEventListener('click', () => selectReward(index));
      rewardOptionsEl.appendChild(optionEl);
    });
    
    rewardScreen.style.display = 'block';
  }
  
  function rarityText(rarity) {
    if (rarity === 'common') return '微响';
    if (rarity === 'uncommon') return '清响';
    if (rarity === 'rare') return '轰响';
    if (rarity === 'legendary') return '寂响';
    return rarity;
  }
  
  // 选择奖励
  function selectReward(index) {
    const state = game.getState();
    const result = applyReward(state, currentRewardPool[index]);
    
    if (result.success) {
      renderer.updateStats(state);
      renderer.renderItemSlots(state);
      renderer.renderResonanceSlots(state);
      // 显示商店
      showShop();
    } else {
      alert(result.message);
    }
  }
  
  // 显示商店
  function showShop() {
    isRewardScreenShowing = false;
    isShopScreenShowing = true;
    syncModalState();
    rewardScreen.style.display = 'none';
    
    const state = game.getState();
    state.inShopOrReward = true;
    game.pause();
    
    // 渲染，确保出售按钮出现
    renderer.renderItemSlots(state);
    renderer.renderResonanceSlots(state);
    
    // 生成商店物品（简化：随机 3 个）
    shopItems = [];
    const eligibleItemIds = getEligibleRunItemIds(state);
    for (let i = 0; i < 3; i++) {
      const randomKey = eligibleItemIds[Math.floor(Math.random() * eligibleItemIds.length)];
      const item = createItem(randomKey);
      if (item) {
        shopItems.push(item);
      }
    }
    renderShop(state);
    
    shopScreen.style.display = 'block';
  }
  
  // 购买物品
  function buyItemFromShop(index) {
    const state = game.getState();
    const item = shopItems[index];
    const result = buyItem(state, item);
    
    if (result.success) {
      renderer.updateStats(state);
      renderer.renderItemSlots(state);
      renderer.renderResonanceSlots(state);
      // 移除已售罄物品
      shopItems.splice(index, 1);
      // 重新渲染
      renderShop(state);
    } else {
      alert(result.message);
    }
  }

  function advanceToNextLevel() {
    const state = game.getState();
    
    // 清理商店状态，隐藏出售按钮
    state.inShopOrReward = false;
    renderer.renderItemSlots(state);
    renderer.renderResonanceSlots(state);

    nextLevel(state);
    
    renderer.updateStats(state);
    
    if (state.boss && state.boss.isActive) {
      const bossPanel = document.getElementById('bossPanel');
      if (bossPanel) {
        bossPanel.style.display = 'block';
        document.getElementById('bossName').textContent = state.boss.name;
        document.getElementById('bossName').style.color = state.boss.theme || '#e74c3c';
        const hpPercent = (state.boss.hp / state.boss.maxHp) * 100;
        document.getElementById('bossHpFill').style.width = `${hpPercent}%`;
        document.getElementById('bossHpText').textContent = `${state.boss.hp} / ${state.boss.maxHp}`;
      }
    }
    
    game.resume();
  }

  function skipReward() {
    isRewardScreenShowing = false;
    rewardScreen.style.display = 'none';
    syncModalState();
    showShop();
  }

  function sellEchoAt(index) {
    const state = game.getState();
    const result = sellEcho(state, index);

    if (!result.success) {
      alert(result.message);
      return;
    }

    refreshShopGold(state);
    renderer.updateStats(state);
    renderer.renderResonanceSlots(state);
  }

  function sellItemAt(index) {
    const state = game.getState();
    const result = sellItem(state, index);

    if (!result.success) {
      alert(result.message);
      return;
    }

    refreshShopGold(state);
    renderer.updateStats(state);
    renderer.renderItemSlots(state);
  }
  
  // 继续下一关
  function continueToNextLevel() {
    isShopScreenShowing = false;
    shopScreen.style.display = 'none';
    syncModalState();
    advanceToNextLevel();
  }
  
  // 显示关卡失败界面
  function showLevelFail(state) {
    // 生命已在 game.js 的 gameOver() 中扣除
    if (state.isGameOver || state.lives <= 0) {
      // 游戏结束
      document.getElementById('finalScore').textContent = state.score;
      document.getElementById('finalDepth').textContent = state.runDepth;
      gameOverScreen.style.display = 'block';
    } else {
      // 还有命可重试
      document.getElementById('failLives').textContent = '❤️'.repeat(state.lives) + '🖤'.repeat(Math.max(0, 3 - state.lives));
      levelFailScreen.style.display = 'block';
    }
    syncModalState();
  }
  
  // 隐藏关卡失败界面 - 重试当前关卡
  function hideLevelFail() {
    levelFailScreen.style.display = 'none';
    syncModalState();
    const state = game.getState();
    
    // 仅重置棋盘和本关得分，保留生命/金币/回响/道具
    state.board = Array(20).fill(null).map(() => Array(10).fill(null));
    state.score = 0;
    state.combo = 0;
    state.btb = false;
    state.isGameOver = false;
    
    renderer.updateStats(state);
    game.resume(); // 恢复游戏循环，而非完全重置
  }
  
  // 检查关卡状态
  function checkLevelState(state) {
    if (checkLevelComplete(state)) {
      // 关卡完成，暂停游戏并显示奖励
      game.pause();
      showRewardScreen(state);
      return 'complete';
    }
    return 'ongoing';
  }
  
  // 暴露给全局用于商店购买
  window.__runManager = {
    buyItem: buyItemFromShop,
    sellEcho: sellEchoAt,
    sellItem: sellItemAt
  };

  shopScreen.addEventListener('click', (event) => {
    const buyButton = event.target.closest('[data-buy-item]');
    if (buyButton) {
      buyItemFromShop(Number(buyButton.dataset.buyItem));
      return;
    }
  });

  const targetResonancePanel = document.getElementById('resonanceSlots');
  const targetItemsPanel = document.getElementById('itemSlots');

  targetResonancePanel?.addEventListener('click', (event) => {
    const sellEchoButton = event.target.closest('[data-sell-echo]');
    if (sellEchoButton) {
      sellEchoAt(Number(sellEchoButton.dataset.sellEcho));
    }
  });

  targetItemsPanel?.addEventListener('click', (event) => {
    const sellItemButton = event.target.closest('[data-sell-item]');
    if (sellItemButton) {
      sellItemAt(Number(sellItemButton.dataset.sellItem));
    }
  });
  
  // 绑定继续按钮
  document.getElementById('shopContinueBtn').addEventListener('click', continueToNextLevel);
  document.getElementById('failContinueBtn').addEventListener('click', hideLevelFail);
  skipRewardBtn?.addEventListener('click', skipReward);
  
  return {
    showRewardScreen,
    showShop,
    showLevelFail,
    hideLevelFail,
    checkLevelState,
    continueToNextLevel,
    skipReward,
    isModalOpen: () => isRewardScreenShowing || isShopScreenShowing || levelFailScreen.style.display === 'block'
  };
}

export default createRunManager;
