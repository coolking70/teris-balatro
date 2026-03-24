// 肉鸽关卡管理模块
// 参考文档：docs/design/11-实现清单与配置表.md

import { config } from './config.js';
import { randomEcho, createEcho } from './echo/index.js';
import { startBossFight, endBossFight, randomBossType, getAppropriateBossType, BOSS_TYPES } from './boss.js';
import { getDifficultyMultiplier } from './main.js';
import { detectBuildType } from './build.js';
import { ITEM_DEFINITIONS, createItem, getGeneralItems, getItemsByBuildType } from './item.js';

export const RUN_ITEM_POOL = [
  'bomb',
  'rowClear',
  'timeStop',
  'preview',
  'slotExpand',
  'comboEngine',
  'hardDrop',
  'swap',
  'rewind',
  'chaosOrb',
  'gravityAnchor',
  'timeCrystal',
  'volatileCore'
];

const ECHO_SELL_PRICES = {
  common: 20,
  uncommon: 35,
  rare: 55,
  legendary: 90
};

export function getItemShopCost(item) {
  if (!item) return 0;
  if (item.goldCost) return item.goldCost;
  if (item.rarity === 'legendary') return 120;
  if (item.rarity === 'rare') return 70;
  if (item.rarity === 'uncommon') return 50;
  return 30;
}

export function getItemSellPrice(item) {
  return Math.max(10, Math.floor(getItemShopCost(item) * 0.5));
}

export function getEchoSellPrice(echo) {
  if (!echo) return 0;
  return ECHO_SELL_PRICES[echo.rarity] || 20;
}

export function getEligibleRunItemIds(state) {
  const generalIds = RUN_ITEM_POOL.filter((itemId) => !ITEM_DEFINITIONS[itemId]?.buildType);
  const buildType = state?.buildType || 'balanced';

  if (buildType === 'balanced') {
    return generalIds;
  }

  const buildSpecificIds = getItemsByBuildType(buildType)
    .map((item) => item.id)
    .filter((itemId) => !generalIds.includes(itemId));

  return [...generalIds, ...buildSpecificIds];
}

function pickEligibleRunItem(state) {
  const eligibleIds = getEligibleRunItemIds(state);
  if (eligibleIds.length === 0) {
    return createItem('bomb');
  }

  const randomItemKey = eligibleIds[Math.floor(Math.random() * eligibleIds.length)];
  return createItem(randomItemKey);
}

function acquireItem(state, item) {
  if (!item) {
    return { success: false, message: '道具不存在' };
  }

  if (item.type === 'passive' || item.type === 'material') {
    if (typeof item.onAcquire === 'function') {
      return item.onAcquire(state);
    }
    return { success: true, message: `获得道具：${item.name}` };
  }

  if (!state.items) state.items = [];
  state.items.push(item);
  return { success: true, message: `获得道具：${item.name}` };
}

/**
 * 创建奖励池（3 选 1）
 */
export function createRewardPool(state) {
  const rewards = [];
  
  // 随机生成 3 个奖励
  for (let i = 0; i < 3; i++) {
    const rewardType = Math.random() < 0.7 ? 'echo' : 'item';
    
    if (rewardType === 'echo') {
      const echo = randomEcho();
      rewards.push({
        type: 'echo',
        data: echo,
        displayName: echo.name,
        description: echo.description
      });
    } else {
      const item = pickEligibleRunItem(state);
      rewards.push({
        type: 'item',
        data: item,
        displayName: item.name,
        description: item.description
      });
    }
  }
  
  return rewards;
}

/**
 * 应用奖励到状态
 */
export function applyReward(state, reward) {
  if (reward.type === 'echo') {
    if (state.echoes.length < state.maxResonanceSlots) {
      state.echoes.push(reward.data);
      return { success: true, message: `获得回响：${reward.data.name}` };
    } else {
      return { success: false, message: '共鸣槽已满！' };
    }
  } else if (reward.type === 'item') {
    return acquireItem(state, reward.data);
  }
  return { success: false, message: '未知奖励类型' };
}

/**
 * 检查关卡是否完成
 */
export function checkLevelComplete(state) {
  return state.score >= state.levelTarget;
}

/**
 * 进入下一关
 */
export function nextLevel(state) {
  state.runDepth += 1;
  state.score = 0;
  
  // 获取难度倍率
  const multiplier = getDifficultyMultiplier ? getDifficultyMultiplier() : 1;
  
  // 检查是否是 Boss 关（第 4 关）
  if (state.runDepth === 4) {
    // Boss 战 - 根据流派智能选择Boss
    const buildType = detectBuildType(state);
    const appropriateBossType = getAppropriateBossType(buildType);
    const bossResult = startBossFight(state, appropriateBossType);
    state.boss = bossResult.boss;
    // 应用难度倍率到Boss HP
    state.boss.maxHp = Math.floor(state.boss.maxHp * multiplier);
    state.boss.hp = state.boss.maxHp;
    state.levelTarget = state.boss.maxHp;
    console.log(bossResult.message);
  } else {
    // 非Boss关，隐藏Boss面板
    const bossPanel = document.getElementById('bossPanel');
    if (bossPanel) {
      bossPanel.style.display = 'none';
    }
    // 普通关卡
    state.boss = null;
    if (state.runDepth <= 4) {
      state.levelTarget = Math.floor(config.level.targets[state.runDepth] * multiplier);
    } else {
      // 超过 4 关后，目标分数递增
      state.levelTarget = Math.floor((state.levelTarget + 2000) * multiplier);
    }
  }
  
  // 检查是否持有结构投影（场上方块残留）
  const keepBoard = state.echoes && state.echoes.some(e => e.id === 'structuralProjection');
  if (!keepBoard) {
    // 正常清空棋盘
    state.board = Array(20).fill(null).map(() => Array(10).fill(null));
  }
  
  // 重置连击和 B2B
  state.combo = 0;
  state.btb = false;
  
  return state;
}

/**
 * 关卡失败处理
 */
export function levelFail(state) {
  state.lives -= 1;
  
  if (state.lives <= 0) {
    return { gameOver: true, message: '游戏结束！' };
  }
  
  // 重置当前关卡
  state.board = Array(20).fill(null).map(() => Array(10).fill(null));
  state.score = 0;
  state.combo = 0;
  state.btb = false;
  
  return { gameOver: false, message: `剩余生命：${state.lives}` };
}

/**
 * 商店购买（简化版）
 */
export function buyItem(state, item) {
  const itemCost = getItemShopCost(item);
  
  if (state.gold < itemCost) {
    return { success: false, message: '金币不足！' };
  }
  
  state.gold -= itemCost;

  const result = acquireItem(state, item);
  if (!result.success) {
    state.gold += itemCost;
    return result;
  }

  return { success: true, message: `购买成功：${item.name}` };
}

export function sellItem(state, itemIndex) {
  if (!state.items || !state.items[itemIndex]) {
    return { success: false, message: '没有可出售的道具' };
  }

  const [item] = state.items.splice(itemIndex, 1);
  const sellPrice = getItemSellPrice(item);
  state.gold += sellPrice;
  return { success: true, message: `出售成功：${item.name}`, gold: sellPrice };
}

export function sellEcho(state, echoIndex) {
  if (!state.echoes || !state.echoes[echoIndex]) {
    return { success: false, message: '没有可出售的回响' };
  }

  const [echo] = state.echoes.splice(echoIndex, 1);
  const sellPrice = getEchoSellPrice(echo);
  state.gold += sellPrice;
  return { success: true, message: `出售成功：${echo.name}`, gold: sellPrice };
}

/**
 * 使用消耗品道具
 */
export function useConsumable(state, itemIndex) {
  if (!state.items || !state.items[itemIndex]) {
    return { success: false, message: '无效道具' };
  }
  
  const item = state.items[itemIndex];
  
  if (item.type !== 'consumable') {
    return { success: false, message: '不是消耗品' };
  }
  
  // 根据道具类型生效
  switch (item.id) {
    case 'bomb':
      // 消除棋盘底部 3x3 区域
      for (let r = ROWS - 3; r < ROWS; r++) {
        for (let c = 3; c < 6; c++) {
          state.board[r][c] = null;
        }
      }
      break;
    case 'rowClear':
      // 消除最满的一行
      let maxFilledRow = -1;
      let maxFilledCount = 0;
      for (let r = 0; r < ROWS; r++) {
        const filledCount = state.board[r].filter(c => c !== null).length;
        if (filledCount > maxFilledCount) {
          maxFilledCount = filledCount;
          maxFilledRow = r;
        }
      }
      if (maxFilledRow >= 0) {
        state.board.splice(maxFilledRow, 1);
        state.board.unshift(Array(10).fill(null));
      }
      break;
    case 'timeStop':
      // 暂时减慢下落速度（简化处理：直接加分）
      state.score += 500;
      break;
    case 'preview':
      // 显示更多预览（简化处理：直接加分）
      state.score += 300;
      break;
  }
  
  // 消耗道具
  state.items.splice(itemIndex, 1);
  
  return { success: true, message: `使用了：${item.name}` };
}

// 需要 ROWS 常量
const ROWS = 20;

export default {
  createRewardPool,
  applyReward,
  checkLevelComplete,
  nextLevel,
  levelFail,
  buyItem,
  useConsumable,
  ITEM_DEFINITIONS,
  RUN_ITEM_POOL,
  getEligibleRunItemIds
};
