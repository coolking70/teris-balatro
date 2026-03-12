// 道具系统模块
// 参考文档：docs/design/11-实现清单与配置表.md

import { config } from './config.js';
import { Piece } from './piece.js';

// 道具定义
export const ITEM_DEFINITIONS = {
  // 消耗品
  bomb: {
    id: 'bomb',
    name: '方块炸弹',
    type: 'consumable',
    rarity: 'common',
    description: '消除 3x3 范围内的方块',
    icon: '💣',
    use: (state, targetX, targetY) => {
      const size = config.item.bomb.size;
      const halfSize = Math.floor(size / 2);
      let destroyed = 0;
      
      for (let r = targetY - halfSize; r <= targetY + halfSize; r++) {
        for (let c = targetX - halfSize; c <= targetX + halfSize; c++) {
          if (r >= 0 && r < state.board.length && c >= 0 && c < state.board[0].length) {
            if (state.board[r][c] !== null) {
              state.board[r][c] = null;
              destroyed++;
            }
          }
        }
      }
      
      // 下落填补空洞
      compactBoard(state.board);
      
      return { success: true, message: `炸弹消除了 ${destroyed} 个方块`, destroyed };
    }
  },
  
  rowClear: {
    id: 'rowClear',
    name: '行消除器',
    type: 'consumable',
    rarity: 'uncommon',
    description: '消除最满的一行',
    icon: '➖',
    use: (state) => {
      let maxFilledRow = -1;
      let maxFilledCount = 0;
      
      for (let r = 0; r < state.board.length; r++) {
        const filledCount = state.board[r].filter(c => c !== null).length;
        if (filledCount > maxFilledCount) {
          maxFilledCount = filledCount;
          maxFilledRow = r;
        }
      }
      
      if (maxFilledRow >= 0) {
        state.board.splice(maxFilledRow, 1);
        state.board.unshift(Array(state.board[0].length).fill(null));
        return { success: true, message: '消除了一行', row: maxFilledRow };
      }
      
      return { success: false, message: '没有可消除的行' };
    }
  },
  
  timeStop: {
    id: 'timeStop',
    name: '时间停止',
    type: 'consumable',
    rarity: 'uncommon',
    description: '停止方块下落 10 秒',
    icon: '⏱️',
    duration: config.item.timeStop.ms,
    use: (state) => {
      state.timeStopActive = true;
      state.timeStopEndTime = Date.now() + config.item.timeStop.ms;
      return { success: true, message: '时间停止！', duration: config.item.timeStop.ms };
    }
  },
  
  preview: {
    id: 'preview',
    name: '预览扩展',
    type: 'consumable',
    rarity: 'common',
    description: '显示下 3 个方块',
    icon: '👁️',
    use: (state) => {
      state.extraPreviewCount = (state.extraPreviewCount || 0) + config.item.preview.count;
      return { success: true, message: '预览扩展已激活', extraCount: config.item.preview.count };
    }
  },
  
  // 被动道具
  slotExpand: {
    id: 'slotExpand',
    name: '卡槽扩展',
    type: 'passive',
    rarity: 'uncommon',
    description: '增加 1 个小丑卡槽',
    icon: '🎴',
    onAcquire: (state) => {
      state.maxJokerSlots += config.item.slotExpand.add;
      return { success: true, message: '卡槽扩展已生效' };
    }
  },
  
  coinBag: {
    id: 'coinBag',
    name: '金币袋',
    type: 'passive',
    rarity: 'common',
    description: '获得 20 金币',
    icon: '💰',
    onAcquire: (state) => {
      state.gold += config.item.coinBag.add;
      return { success: true, message: `获得 ${config.item.coinBag.add} 金币` };
    }
  },
  
  comboEngine: {
    id: 'comboEngine',
    name: '连击引擎',
    type: 'passive',
    rarity: 'uncommon',
    description: '连击倍率 +0.2',
    icon: '⚡',
    onAcquire: (state) => {
      state.comboEngineBonus = (state.comboEngineBonus || 0) + config.item.comboEngine.add;
      return { success: true, message: '连击引擎已生效' };
    }
  },
  
  hardDrop: {
    id: 'hardDrop',
    name: '硬降专家',
    type: 'passive',
    rarity: 'common',
    description: '硬降每格 +2 分',
    icon: '⬇️',
    onAcquire: (state) => {
      state.hardDropBonus = (state.hardDropBonus || 0) + config.item.hardDrop.add;
      return { success: true, message: '硬降专家已生效' };
    }
  },
  
  // 主动道具
  swap: {
    id: 'swap',
    name: '方块交换器',
    type: 'active',
    rarity: 'common',
    description: '交换当前方块和下一个',
    icon: '🔄',
    use: (state) => {
      if (!state.nextPiece) {
        return { success: false, message: '没有下一个方块' };
      }
      
      const temp = state.currentPiece;
      state.currentPiece = state.nextPiece;
      state.nextPiece = temp;
      
      // 重置位置
      state.currentPiece.x = Math.floor((state.board[0].length - state.currentPiece.shape[0].length) / 2);
      state.currentPiece.y = 0;
      
      return { success: true, message: '方块已交换' };
    }
  },
  
  rewind: {
    id: 'rewind',
    name: '时间倒流',
    type: 'active',
    rarity: 'uncommon',
    description: '回到上一步',
    icon: '⏪',
    uses: config.item.rewind.uses,
    use: (state) => {
      if (state.boardHistory && state.boardHistory.length > 0) {
        const previousState = state.boardHistory.pop();
        state.board = previousState.board;
        state.currentPiece = previousState.currentPiece;
        state.score = previousState.score;
        return { success: true, message: '时间倒流！' };
      }
      return { success: false, message: '没有可恢复的历史' };
    }
  }
};

/**
 * 创建道具实例
 */
export function createItem(itemId) {
  const def = ITEM_DEFINITIONS[itemId];
  if (!def) {
    console.warn(`Unknown item: ${itemId}`);
    return null;
  }
  return {
    ...def,
    instanceId: `${itemId}_${Date.now()}_${Math.random()}`
  };
}

/**
 * 使用消耗品/主动道具
 */
export function useItem(state, itemIndex, ...args) {
  if (!state.items || !state.items[itemIndex]) {
    return { success: false, message: '无效道具' };
  }
  
  const item = state.items[itemIndex];
  
  if (item.type === 'passive') {
    return { success: false, message: '被动道具无法使用' };
  }
  
  if (!item.use) {
    return { success: false, message: '道具无使用效果' };
  }
  
  const result = item.use(state, ...args);
  
  if (result.success) {
    // 消耗道具
    state.items.splice(itemIndex, 1);
  }
  
  return result;
}

/**
 * 获取道具成本
 */
export function getItemCost(item) {
  const costs = {
    common: 30,
    uncommon: 50,
    rare: 80,
    legendary: 150
  };
  return costs[item.rarity] || 30;
}

/**
 * 随机生成道具
 */
export function randomItem(rarityWeights = { common: 0.6, uncommon: 0.3, rare: 0.1 }) {
  const rand = Math.random();
  let cumulative = 0;
  let selectedRarity = 'common';
  
  for (const [rarity, weight] of Object.entries(rarityWeights)) {
    cumulative += weight;
    if (rand <= cumulative) {
      selectedRarity = rarity;
      break;
    }
  }
  
  const items = Object.values(ITEM_DEFINITIONS).filter(i => i.rarity === selectedRarity);
  if (items.length === 0) {
    return createItem('bomb');
  }
  
  const randomIndex = Math.floor(Math.random() * items.length);
  return createItem(items[randomIndex].id);
}

/**
 * 压缩棋盘（消除空洞）
 */
function compactBoard(board) {
  const cols = board[0].length;
  
  for (let c = 0; c < cols; c++) {
    const column = [];
    for (let r = 0; r < board.length; r++) {
      if (board[r][c] !== null) {
        column.push(board[r][c]);
      }
    }
    
    // 从底部重新填充
    for (let r = board.length - 1; r >= 0; r--) {
      if (column.length > 0) {
        board[r][c] = column.pop();
      } else {
        board[r][c] = null;
      }
    }
  }
}

/**
 * 保存棋盘历史（用于时间倒流）
 */
export function saveBoardHistory(state) {
  if (!state.boardHistory) {
    state.boardHistory = [];
  }
  
  // 只保留最近 3 个历史
  if (state.boardHistory.length >= 3) {
    state.boardHistory.shift();
  }
  
  state.boardHistory.push({
    board: state.board.map(row => [...row]),
    currentPiece: state.currentPiece ? { ...state.currentPiece } : null,
    score: state.score,
    timestamp: Date.now()
  });
}

/**
 * 检查时间停止状态
 */
export function checkTimeStop(state) {
  if (state.timeStopActive) {
    if (Date.now() >= state.timeStopEndTime) {
      state.timeStopActive = false;
      state.timeStopEndTime = null;
      return false;
    }
    return true;
  }
  return false;
}

export default {
  ITEM_DEFINITIONS,
  createItem,
  useItem,
  getItemCost,
  randomItem,
  saveBoardHistory,
  checkTimeStop
};
