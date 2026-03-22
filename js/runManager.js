// 关卡流程管理器
// 整合游戏流程：奖励选择、商店、关卡转换

import { createRewardPool, applyReward, checkLevelComplete, nextLevel, levelFail, buyItem, getEligibleRunItemIds } from './run.js';
import { config } from './config.js';
import { createItem } from './item.js';

export function createRunManager(game, renderer) {
  const rewardScreen = document.getElementById('rewardScreen');
  const shopScreen = document.getElementById('shopScreen');
  const levelFailScreen = document.getElementById('levelFail');
  const gameOverScreen = document.getElementById('gameOver');
  
  const rewardOptionsEl = document.getElementById('rewardOptions');
  const shopItemsEl = document.getElementById('shopItems');
  
  let currentRewardPool = [];
  let shopItems = [];
  let isRewardScreenShowing = false;
  let isShopScreenShowing = false;
  
  // 显示奖励选择界面
  function showRewardScreen(state) {
    isRewardScreenShowing = true;
    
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
    if (rarity === 'common') return '普通';
    if (rarity === 'uncommon') return '罕见';
    if (rarity === 'rare') return '稀有';
    return rarity;
  }
  
  // 选择奖励
  function selectReward(index) {
    const state = game.getState();
    const result = applyReward(state, currentRewardPool[index]);
    
    if (result.success) {
      renderer.updateStats(state);
      renderer.renderItemSlots(state);
      renderer.renderJokerSlots(state);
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
    rewardScreen.style.display = 'none';
    
    const state = game.getState();
    document.getElementById('shopGold').textContent = state.gold;
    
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
    
    // 渲染商店物品
    shopItemsEl.innerHTML = '';
    shopItems.forEach((item, index) => {
      const cost = item.rarity === 'uncommon' ? 50 : 30;
      const itemEl = document.createElement('div');
      itemEl.className = 'shop-item';
      itemEl.innerHTML = `
        <div class="item-info">
          <div class="item-name">${item.name}</div>
          <div class="item-desc">${item.description}</div>
        </div>
        <div>
          <span class="item-cost">${cost}金</span>
          <button onclick="window.__runManager.buyItem(${index})">购买</button>
        </div>
      `;
      shopItemsEl.appendChild(itemEl);
    });
    
    shopScreen.style.display = 'block';
  }
  
  // 购买物品
  function buyItemFromShop(index) {
    const state = game.getState();
    const item = shopItems[index];
    const result = buyItem(state, item);
    
    if (result.success) {
      document.getElementById('shopGold').textContent = state.gold;
      renderer.updateStats(state);
      renderer.renderItemSlots(state);
      renderer.renderJokerSlots(state);
      // 移除已售罄物品
      shopItems.splice(index, 1);
      // 重新渲染
      showShop();
    } else {
      alert(result.message);
    }
  }
  
  // 继续下一关
  function continueToNextLevel() {
    isShopScreenShowing = false;
    shopScreen.style.display = 'none';
    
    const state = game.getState();
    nextLevel(state);
    
    // 更新 UI
    renderer.updateStats(state);
    
    // 如果是Boss关，显示Boss面板
    if (state.boss && state.boss.isActive) {
      const bossPanel = document.getElementById('bossPanel');
      if (bossPanel) {
        bossPanel.style.display = 'block';
        // 更新Boss信息
        document.getElementById('bossName').textContent = state.boss.name;
        document.getElementById('bossName').style.color = state.boss.theme || '#e74c3c';
        const hpPercent = (state.boss.hp / state.boss.maxHp) * 100;
        document.getElementById('bossHpFill').style.width = `${hpPercent}%`;
        document.getElementById('bossHpText').textContent = `${state.boss.hp} / ${state.boss.maxHp}`;
      }
    }
    
    // 重新开始游戏循环
    game.resume();
  }
  
  // 显示关卡失败界面
  function showLevelFail(state) {
    const result = levelFail(state);
    
    if (result.gameOver) {
      // 游戏结束
      document.getElementById('finalScore').textContent = state.score;
      document.getElementById('finalDepth').textContent = state.runDepth;
      gameOverScreen.style.display = 'block';
    } else {
      // 重试当前关卡
      document.getElementById('failLives').textContent = state.lives;
      levelFailScreen.style.display = 'block';
    }
  }
  
  // 隐藏关卡失败界面
  function hideLevelFail() {
    levelFailScreen.style.display = 'none';
    const state = game.getState();
    state.score = 0;
    state.combo = 0;
    state.btb = false;
    renderer.updateStats(state);
    game.startGame();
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
    buyItem: buyItemFromShop
  };
  
  // 绑定继续按钮
  document.getElementById('shopContinueBtn').addEventListener('click', continueToNextLevel);
  document.getElementById('failContinueBtn').addEventListener('click', hideLevelFail);
  
  return {
    showRewardScreen,
    showShop,
    showLevelFail,
    hideLevelFail,
    checkLevelState,
    continueToNextLevel
  };
}

export default createRunManager;
