// 道具系统模块
// 参考文档：docs/design/11-实现清单与配置表.md

import { config } from './config.js';
import { Piece } from './piece.js';

function clonePiece(pieceData) {
  if (!pieceData || !pieceData.type) return null;
  const piece = new Piece(pieceData.type);
  piece.shape = pieceData.shape ? pieceData.shape.map((row) => [...row]) : piece.shape;
  piece.color = pieceData.color || piece.color;
  piece.x = pieceData.x ?? piece.x;
  piece.y = pieceData.y ?? piece.y;
  piece.rotation = pieceData.rotation ?? piece.rotation;
  return piece;
}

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
      
      if (maxFilledRow >= 0 && maxFilledCount > 0) {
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
      if (!state.nextPiece && (!state.previewQueue || state.previewQueue.length === 0)) {
        return { success: false, message: '没有下一个方块' };
      }

      const queuedNextPiece = state.previewQueue && state.previewQueue.length > 0
        ? state.previewQueue[0]
        : state.nextPiece;
      const temp = state.currentPiece;
      state.currentPiece = queuedNextPiece;
      state.nextPiece = temp;
      if (state.previewQueue && state.previewQueue.length > 0) {
        state.previewQueue[0] = temp;
      }
      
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
        state.board = previousState.board.map((row) => [...row]);
        state.currentPiece = clonePiece(previousState.currentPiece);
        state.score = previousState.score;
        return { success: true, message: '时间倒流！' };
      }
      return { success: false, message: '没有可恢复的历史' };
    }
  },

  // ========== 速攻流专属道具 ==========
  // 1. 速度药水 - 临时提升下落速度
  speedPotion: {
    id: 'speedPotion',
    name: '速度药水',
    type: 'consumable',
    rarity: 'uncommon',
    buildType: 'speed',
    description: '速攻流：下落速度翻倍，持续15秒',
    icon: '⚡',
    use: (state) => {
      if (state.buildType !== 'speed') {
        return { success: false, message: '只有速攻流可以使用' };
      }
      const originalMultiplier = state.speedMultiplier || 1;
      state.speedMultiplier = (state.speedMultiplier || 1) * 2;
      
      // 15秒后恢复
      setTimeout(() => {
        state.speedMultiplier = originalMultiplier;
      }, 15000);
      
      return { success: true, message: '速度药水生效！下落速度翻倍', duration: 15000 };
    }
  },

  // 2. 连击加速器 - 快速进入连击状态
  comboAccelerator: {
    id: 'comboAccelerator',
    name: '连击加速器',
    type: 'consumable',
    rarity: 'rare',
    buildType: 'speed',
    description: '速攻流：立即获得5层连击',
    icon: '🔥',
    use: (state) => {
      if (state.buildType !== 'speed') {
        return { success: false, message: '只有速攻流可以使用' };
      }
      state.combo = Math.max(state.combo, 5);
      return { success: true, message: '连击加速器生效！当前连击：5' };
    }
  },

  // 3. 硬降强化器 - 硬降得分翻倍
  hardDropEnhancer: {
    id: 'hardDropEnhancer',
    name: '硬降强化器',
    type: 'passive',
    rarity: 'common',
    buildType: 'speed',
    description: '速攻流：硬降得分×3',
    icon: '⬇️',
    onAcquire: (state) => {
      if (state.buildType !== 'speed') {
        return { success: false, message: '只有速攻流可以使用' };
      }
      state.hardDropMultiplier = (state.hardDropMultiplier || 1) * 3;
      return { success: true, message: '硬降强化器已生效' };
    }
  },

  // 4. 时间压缩器 - 减少锁定延迟
  lockReducer: {
    id: 'lockReducer',
    name: '时间压缩器',
    type: 'passive',
    rarity: 'uncommon',
    buildType: 'speed',
    description: '速攻流：锁定延迟减少50%',
    icon: '⏱️',
    onAcquire: (state) => {
      if (state.buildType !== 'speed') {
        return { success: false, message: '只有速攻流可以使用' };
      }
      state.lockDelayMultiplier = (state.lockDelayMultiplier || 1) * 0.5;
      return { success: true, message: '时间压缩器已生效' };
    }
  },

  // 5. 极速冲刺 - 立即消除底部3行
  speedRush: {
    id: 'speedRush',
    name: '极速冲刺',
    type: 'active',
    rarity: 'rare',
    buildType: 'speed',
    description: '速攻流：立即消除底部3行',
    icon: '🚀',
    use: (state) => {
      if (state.buildType !== 'speed') {
        return { success: false, message: '只有速攻流可以使用' };
      }
      
      const rows = state.board.length;
      let cleared = 0;
      
      for (let i = 0; i < 3 && rows - 1 - i >= 0; i++) {
        const rowIndex = rows - 1 - i;
        if (state.board[rowIndex].some(cell => cell !== null)) {
          state.board.splice(rowIndex, 1);
          state.board.unshift(Array(state.board[0].length).fill(null));
          cleared++;
        }
      }
      
      return { success: true, message: `极速冲刺！消除了 ${cleared} 行`, cleared };
    }
  },

  // ========== 策略流专属道具 ==========
  // 6. 思考时间延长 - 增加思考时间
  thinkTimeExtend: {
    id: 'thinkTimeExtend',
    name: '思考时间延长',
    type: 'consumable',
    rarity: 'uncommon',
    buildType: 'strategy',
    description: '策略流：思考时间倍率+1，持续20秒',
    icon: '🧠',
    use: (state) => {
      if (state.buildType !== 'strategy') {
        return { success: false, message: '只有策略流可以使用' };
      }
      const originalMultiplier = state.thinkTimeMultiplier || 1;
      state.thinkTimeMultiplier = (state.thinkTimeMultiplier || 1) + 1;
      
      // 20秒后恢复
      setTimeout(() => {
        state.thinkTimeMultiplier = originalMultiplier;
      }, 20000);
      
      return { success: true, message: '思考时间延长！', duration: 20000 };
    }
  },

  // 7. 预览扩展器 - 增加预览槽位
  previewExtender: {
    id: 'previewExtender',
    name: '预览扩展器',
    type: 'passive',
    rarity: 'common',
    buildType: 'strategy',
    description: '策略流：永久增加2个预览槽位',
    icon: '👁️',
    onAcquire: (state) => {
      if (state.buildType !== 'strategy') {
        return { success: false, message: '只有策略流可以使用' };
      }
      state.extraPreviewSlots = (state.extraPreviewSlots || 0) + 2;
      return { success: true, message: '预览扩展器已生效' };
    }
  },

  // 8. 暂留扩展器 - 增加暂留槽位
  holdExtender: {
    id: 'holdExtender',
    name: '暂留扩展器',
    type: 'passive',
    rarity: 'uncommon',
    buildType: 'strategy',
    description: '策略流：永久增加1个暂留槽位',
    icon: '📦',
    onAcquire: (state) => {
      if (state.buildType !== 'strategy') {
        return { success: false, message: '只有策略流可以使用' };
      }
      state.extraHoldSlots = (state.extraHoldSlots || 0) + 1;
      return { success: true, message: '暂留扩展器已生效' };
    }
  },

  // 9. T-Spin辅助器 - 帮助完成T-Spin
  tSpinHelper: {
    id: 'tSpinHelper',
    name: 'T-Spin辅助器',
    type: 'active',
    rarity: 'rare',
    buildType: 'strategy',
    description: '策略流：自动将当前方块变成T型并旋转到T-Spin位置',
    icon: '🔧',
    use: (state) => {
      if (state.buildType !== 'strategy') {
        return { success: false, message: '只有策略流可以使用' };
      }
      
      // 将当前方块变成T型
      if (state.currentPiece) {
        state.currentPiece.type = 'T';
        state.currentPiece.shape = [
          [0, 1, 0],
          [1, 1, 1],
          [0, 0, 0]
        ];
        state.currentPiece.color = '#800080';
        
        // 尝试找到T-Spin位置（简化实现）
        // 实际应该搜索最佳T-Spin位置
        return { success: true, message: 'T-Spin辅助器生效！当前方块已变为T型' };
      }
      
      return { success: false, message: '没有当前方块' };
    }
  },

  // 10. 拼装模式启动器 - 进入拼装模式
  assemblyStarter: {
    id: 'assemblyStarter',
    name: '拼装模式启动器',
    type: 'active',
    rarity: 'rare',
    buildType: 'strategy',
    description: '策略流：进入拼装模式，可以预拼装3个方块',
    icon: '🧩',
    use: (state) => {
      if (state.buildType !== 'strategy') {
        return { success: false, message: '只有策略流可以使用' };
      }
      
      if (state.assemblyMode) {
        return { success: false, message: '已经在拼装模式中' };
      }
      
      // 启动拼装模式
      state.assemblyMode = true;
      state.gravityPaused = true;
      state.assembledPieces = [];
      state.assemblyQueue = [];
      
      return { success: true, message: '拼装模式启动！可用C存储方块，空格投放拼装序列' };
    }
  },

  // ========== 传奇道具（阶段8新增） ==========
  // 11. 万能方块 - 变成任意方块
  universalPiece: {
    id: 'universalPiece',
    name: '万能方块',
    type: 'active',
    rarity: 'legendary',
    description: '将当前方块变成任意类型（按数字键1-7选择）',
    icon: '🔮',
    use: (state, pieceType) => {
      if (!state.currentPiece) {
        return { success: false, message: '没有当前方块' };
      }
      
      const validTypes = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
      if (!validTypes.includes(pieceType)) {
        return { success: false, message: '无效的方块类型' };
      }
      
      // 创建新方块
      const newPiece = new Piece(pieceType);
      newPiece.x = state.currentPiece.x;
      newPiece.y = state.currentPiece.y;
      
      state.currentPiece = newPiece;
      
      return { success: true, message: `当前方块已变成 ${pieceType} 型` };
    }
  },

  // 12. 生命药水 - 恢复生命
  lifePotion: {
    id: 'lifePotion',
    name: '生命药水',
    type: 'consumable',
    rarity: 'legendary',
    description: '恢复1点生命（最多恢复到3点）',
    icon: '❤️',
    use: (state) => {
      if (state.lives >= 3) {
        return { success: false, message: '生命已满' };
      }
      
      state.lives = Math.min(state.lives + 1, 3);
      
      return { success: true, message: '生命恢复！当前生命：' + state.lives };
    }
  },

  // 13. 分数翻倍器 - 临时分数翻倍
  scoreDoubler: {
    id: 'scoreDoubler',
    name: '分数翻倍器',
    type: 'consumable',
    rarity: 'legendary',
    description: '接下来10秒内所有分数×3',
    icon: '💎',
    use: (state) => {
      state.scoreMultiplier = (state.scoreMultiplier || 1) * 3;
      
      // 10秒后恢复
      setTimeout(() => {
        state.scoreMultiplier = (state.scoreMultiplier || 1) / 3;
      }, 10000);
      
      return { success: true, message: '分数翻倍器生效！10秒内分数×3', duration: 10000 };
    }
  },

  // 14. 连击保护器 - 防止连击中断
  comboProtector: {
    id: 'comboProtector',
    name: '连击保护器',
    type: 'passive',
    rarity: 'legendary',
    description: '连击不会因未消行而中断（每局限1次）',
    icon: '🛡️',
    onAcquire: (state) => {
      state.comboProtected = true;
      return { success: true, message: '连击保护器已生效' };
    }
  },

  // 15. 完美消除 - 全清道具
  perfectClear: {
    id: 'perfectClear',
    name: '完美消除',
    type: 'active',
    rarity: 'legendary',
    description: '立即清空整个棋盘（视为全清）',
    icon: '✨',
    use: (state) => {
      let clearedCount = 0;
      
      for (let r = 0; r < state.board.length; r++) {
        if (state.board[r].some(cell => cell !== null)) {
          clearedCount++;
        }
        state.board[r] = Array(state.board[0].length).fill(null);
      }
      
      // 触发全清效果
      state.isPerfectClear = true;
      
      return { success: true, message: `完美消除！清空了 ${clearedCount} 行`, cleared: clearedCount };
    }
  },

  // ========== 道具合成材料（阶段8新增） ==========
  // 16. 合成核心 - 用于合成传奇道具
  synthesisCore: {
    id: 'synthesisCore',
    name: '合成核心',
    type: 'material',
    rarity: 'rare',
    description: '用于合成传奇道具的稀有材料',
    icon: '🔷',
    onAcquire: (state) => {
      state.synthesisCores = (state.synthesisCores || 0) + 1;
      return { success: true, message: '获得合成核心' };
    }
  },

  // 17. 能量碎片 - 用于合成消耗品
  energyShard: {
    id: 'energyShard',
    name: '能量碎片',
    type: 'material',
    rarity: 'uncommon',
    description: '用于合成消耗品的材料',
    icon: '💠',
    onAcquire: (state) => {
      state.energyShards = (state.energyShards || 0) + 1;
      return { success: true, message: '获得能量碎片' };
    }
  },

  // 18. 强化精华 - 用于升级道具
  enhancementEssence: {
    id: 'enhancementEssence',
    name: '强化精华',
    type: 'material',
    rarity: 'common',
    description: '用于强化道具效果的材料',
    icon: '💧',
    onAcquire: (state) => {
      state.enhancementEssences = (state.enhancementEssences || 0) + 1;
      return { success: true, message: '获得强化精华' };
    }
  }
};

// ========== 道具合成配方（阶段8新增） ==========
export const CRAFTING_RECIPES = {
  // 合成万能方块
  universalPiece: {
    result: 'universalPiece',
    ingredients: [
      { id: 'synthesisCore', count: 2 },
      { id: 'energyShard', count: 3 },
      { id: 'swap', count: 1 }
    ],
    goldCost: 100
  },
  
  // 合成生命药水
  lifePotion: {
    result: 'lifePotion',
    ingredients: [
      { id: 'synthesisCore', count: 1 },
      { id: 'energyShard', count: 2 },
      { id: 'timeStop', count: 1 }
    ],
    goldCost: 150
  },
  
  // 合成分数翻倍器
  scoreDoubler: {
    result: 'scoreDoubler',
    ingredients: [
      { id: 'synthesisCore', count: 2 },
      { id: 'comboEngine', count: 1 },
      { id: 'coinBag', count: 2 }
    ],
    goldCost: 200
  },
  
  // 合成连击保护器
  comboProtector: {
    result: 'comboProtector',
    ingredients: [
      { id: 'synthesisCore', count: 3 },
      { id: 'comboEngine', count: 2 },
      { id: 'enhancementEssence', count: 5 }
    ],
    goldCost: 250
  },
  
  // 合成完美消除
  perfectClear: {
    result: 'perfectClear',
    ingredients: [
      { id: 'synthesisCore', count: 3 },
      { id: 'rowClear', count: 2 },
      { id: 'bomb', count: 3 }
    ],
    goldCost: 300
  },
  
  // 合成速度药水（速攻流）
  speedPotion: {
    result: 'speedPotion',
    ingredients: [
      { id: 'energyShard', count: 2 },
      { id: 'enhancementEssence', count: 3 }
    ],
    goldCost: 50,
    buildType: 'speed'
  },
  
  // 合成思考时间延长（策略流）
  thinkTimeExtend: {
    result: 'thinkTimeExtend',
    ingredients: [
      { id: 'energyShard', count: 2 },
      { id: 'enhancementEssence', count: 3 }
    ],
    goldCost: 50,
    buildType: 'strategy'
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
 * 根据流派筛选道具
 * @param {string} buildType - 流派类型：'speed' | 'strategy' | 'balanced'
 * @returns {Array} 该流派的专属道具列表
 */
export function getItemsByBuildType(buildType) {
  if (buildType === 'balanced') {
    // 平衡流可以使用所有道具
    return Object.values(ITEM_DEFINITIONS);
  }
  return Object.values(ITEM_DEFINITIONS).filter(i => i.buildType === buildType);
}

/**
 * 获取通用道具（无流派限制）
 */
export function getGeneralItems() {
  return Object.values(ITEM_DEFINITIONS).filter(i => !i.buildType);
}

/**
 * 根据当前流派生成道具奖励池
 * @param {string} buildType - 当前流派
 * @param {number} count - 奖励数量
 * @returns {Array} 奖励道具列表
 */
export function generateBuildItemPool(buildType, count = 3) {
  const rewards = [];
  
  // 根据流派选择道具
  const buildItems = getItemsByBuildType(buildType);
  const generalItems = getGeneralItems();
  
  // 50%概率出现流派专属道具，50%概率出现通用道具
  for (let i = 0; i < count; i++) {
    const isBuildItem = Math.random() < 0.5;
    const pool = isBuildItem ? buildItems : generalItems;
    
    if (pool.length > 0) {
      const randomIndex = Math.floor(Math.random() * pool.length);
      const itemDef = pool[randomIndex];
      rewards.push(createItem(itemDef.id));
    }
  }
  
  return rewards;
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

/**
 * 检查是否可以合成道具
 * @param {Object} state - 游戏状态
 * @param {string} recipeId - 配方ID
 * @returns {Object} 合成结果
 */
export function canCraft(state, recipeId) {
  const recipe = CRAFTING_RECIPES[recipeId];
  if (!recipe) {
    return { canCraft: false, message: '未知配方' };
  }
  
  // 检查流派限制
  if (recipe.buildType && state.buildType !== recipe.buildType) {
    return { canCraft: false, message: `只有${recipe.buildType}流可以合成` };
  }
  
  // 检查金币
  if (state.gold < recipe.goldCost) {
    return { canCraft: false, message: `金币不足，需要${recipe.goldCost}金币` };
  }
  
  // 检查材料
  const missingMaterials = [];
  for (const ingredient of recipe.ingredients) {
    let hasEnough = false;
    
    // 检查材料数量
    if (ingredient.id === 'synthesisCore') {
      hasEnough = (state.synthesisCores || 0) >= ingredient.count;
    } else if (ingredient.id === 'energyShard') {
      hasEnough = (state.energyShards || 0) >= ingredient.count;
    } else if (ingredient.id === 'enhancementEssence') {
      hasEnough = (state.enhancementEssences || 0) >= ingredient.count;
    } else {
      // 检查道具栏中是否有足够数量的该道具
      const itemCount = state.items.filter(item => item.id === ingredient.id).length;
      hasEnough = itemCount >= ingredient.count;
    }
    
    if (!hasEnough) {
      const itemDef = ITEM_DEFINITIONS[ingredient.id];
      missingMaterials.push(`${itemDef?.name || ingredient.id} x${ingredient.count}`);
    }
  }
  
  if (missingMaterials.length > 0) {
    return { canCraft: false, message: `缺少材料: ${missingMaterials.join(', ')}` };
  }
  
  return { canCraft: true, message: '可以合成' };
}

/**
 * 合成道具
 * @param {Object} state - 游戏状态
 * @param {string} recipeId - 配方ID
 * @returns {Object} 合成结果
 */
export function craftItem(state, recipeId) {
  const check = canCraft(state, recipeId);
  if (!check.canCraft) {
    return { success: false, message: check.message };
  }
  
  const recipe = CRAFTING_RECIPES[recipeId];
  
  // 扣除金币
  state.gold -= recipe.goldCost;
  
  // 扣除材料
  for (const ingredient of recipe.ingredients) {
    if (ingredient.id === 'synthesisCore') {
      state.synthesisCores -= ingredient.count;
    } else if (ingredient.id === 'energyShard') {
      state.energyShards -= ingredient.count;
    } else if (ingredient.id === 'enhancementEssence') {
      state.enhancementEssences -= ingredient.count;
    } else {
      // 从道具栏中移除
      let removed = 0;
      state.items = state.items.filter(item => {
        if (item.id === ingredient.id && removed < ingredient.count) {
          removed++;
          return false;
        }
        return true;
      });
    }
  }
  
  // 创建新道具
  const newItem = createItem(recipe.result);
  if (newItem) {
    state.items.push(newItem);
    
    // 如果是被动道具，立即生效
    if (newItem.type === 'passive' && newItem.onAcquire) {
      newItem.onAcquire(state);
    }
  }
  
  return { 
    success: true, 
    message: `成功合成 ${newItem.name}`,
    item: newItem
  };
}

/**
 * 获取所有可用配方
 * @param {Object} state - 游戏状态
 * @returns {Array} 可用配方列表
 */
export function getAvailableRecipes(state) {
  return Object.entries(CRAFTING_RECIPES)
    .map(([id, recipe]) => {
      const canCraftResult = canCraft(state, id);
      const resultItem = ITEM_DEFINITIONS[recipe.result];
      return {
        id,
        ...recipe,
        resultName: resultItem?.name || recipe.result,
        resultIcon: resultItem?.icon || '❓',
        resultRarity: resultItem?.rarity || 'common',
        canCraft: canCraftResult.canCraft,
        message: canCraftResult.message
      };
    });
}

/**
 * 获取材料数量
 * @param {Object} state - 游戏状态
 * @param {string} materialId - 材料ID
 * @returns {number} 材料数量
 */
export function getMaterialCount(state, materialId) {
  switch (materialId) {
    case 'synthesisCore':
      return state.synthesisCores || 0;
    case 'energyShard':
      return state.energyShards || 0;
    case 'enhancementEssence':
      return state.enhancementEssences || 0;
    default:
      return state.items.filter(item => item.id === materialId).length;
  }
}

export default {
  ITEM_DEFINITIONS,
  CRAFTING_RECIPES,
  createItem,
  useItem,
  getItemCost,
  randomItem,
  getItemsByBuildType,
  getGeneralItems,
  generateBuildItemPool,
  saveBoardHistory,
  checkTimeStop,
  canCraft,
  craftItem,
  getAvailableRecipes,
  getMaterialCount
};
