// 小丑卡系统模块
// 参考文档：docs/design/11-实现清单与配置表.md
// MVP 12 张卡

import { config } from '../config.js';

// 小丑卡定义
export const JOKER_DEFINITIONS = {
  // 1. 小丑 - 每行消除固定加分
  jester: {
    id: 'jester',
    name: '小丑',
    rarity: 'common',
    description: '每次消行获得 +100 分',
    trigger: 'lineClear',
    effect: (context, level) => {
      if (context.linesCleared > 0) {
        return { flat: config.joker.basic.flatPerLine * context.linesCleared };
      }
      return {};
    }
  },

  // 2. 连击增幅 - 连击时额外加分
  comboBoost: {
    id: 'comboBoost',
    name: '连击增幅',
    rarity: 'common',
    description: '连击时每层 +0.2 倍率',
    trigger: 'combo',
    effect: (context, level) => {
      if (context.combo > 0) {
        return { multiplier: 1 + (context.combo * config.joker.combo.multiplierAdd) };
      }
      return { multiplier: 1 };
    }
  },

  // 3. 四行专注 - Tetris 额外加分
  tetrisFocus: {
    id: 'tetrisFocus',
    name: '四行专注',
    rarity: 'uncommon',
    description: '四行消除（Tetris）时 +0.5 倍率',
    trigger: 'tetris',
    effect: (context, level) => {
      if (context.isTetris) {
        return { multiplier: config.joker.tetris.multiplierAdd };
      }
      return {};
    }
  },

  // 4. 稳定收益 - 关卡结束加分
  steadyGain: {
    id: 'steadyGain',
    name: '稳定收益',
    rarity: 'uncommon',
    description: '关卡结束时 +10% 总分',
    trigger: 'levelEnd',
    effect: (context, level) => {
      return { multiplier: 1 + config.joker.end.scoreBonus };
    }
  },

  // 5. 连击阈值 - 连击≥3 时触发
  comboThreshold: {
    id: 'comboThreshold',
    name: '连击阈值',
    rarity: 'uncommon',
    description: '连击≥3 时 +1 倍率',
    trigger: 'combo',
    effect: (context, level) => {
      if (context.combo >= config.joker.combo.threshold) {
        return { multiplier: 2 };
      }
      return {};
    }
  },

  // 6. 背靠背 - B2B 时额外加分
  backToBack: {
    id: 'backToBack',
    name: '背靠背',
    rarity: 'uncommon',
    description: '背靠背时 +0.5 倍率',
    trigger: 'btb',
    effect: (context, level) => {
      if (context.btb) {
        return { multiplier: 1 + config.joker.b2b.multiplierAdd };
      }
      return {};
    }
  },

  // 7. 完美主义 - 全清时额外加分
  perfectionist: {
    id: 'perfectionist',
    name: '完美主义',
    rarity: 'uncommon',
    description: '全清时 +800 分',
    trigger: 'perfectClear',
    effect: (context, level) => {
      if (context.isPerfectClear) {
        return { flat: config.joker.pc.flatBonus };
      }
      return {};
    }
  },

  // 8. I 祝福 - I 方块参与消行加分
  iBlessing: {
    id: 'iBlessing',
    name: 'I 祝福',
    rarity: 'common',
    description: 'I 方块消行时 +0.5 倍率',
    trigger: 'pieceType',
    pieceType: 'I',
    effect: (context, level) => {
      if (context.pieceType === 'I' && context.linesCleared > 0) {
        return { multiplier: 1 + config.joker.piece.I.multiplierAdd };
      }
      return {};
    }
  },

  // 9. T 祝福 - T 方块参与消行加分
  tBlessing: {
    id: 'tBlessing',
    name: 'T 祝福',
    rarity: 'common',
    description: 'T 方块消行时 +0.5 倍率',
    trigger: 'pieceType',
    pieceType: 'T',
    effect: (context, level) => {
      if (context.pieceType === 'T' && context.linesCleared > 0) {
        return { multiplier: 1 + config.joker.piece.T.multiplierAdd };
      }
      return {};
    }
  },

  // 10. JL 祝福 - J/L 方块参与消行加分
  jlBlessing: {
    id: 'jlBlessing',
    name: 'JL 祝福',
    rarity: 'common',
    description: 'J/L 方块消行时 +0.5 倍率',
    trigger: 'pieceType',
    pieceType: ['J', 'L'],
    effect: (context, level) => {
      if (['J', 'L'].includes(context.pieceType) && context.linesCleared > 0) {
        return { multiplier: 1 + config.joker.piece.JL.multiplierAdd };
      }
      return {};
    }
  },

  // 11. SZ 祝福 - S/Z 方块参与消行加分
  szBlessing: {
    id: 'szBlessing',
    name: 'SZ 祝福',
    rarity: 'common',
    description: 'S/Z 方块消行时 +0.5 倍率',
    trigger: 'pieceType',
    pieceType: ['S', 'Z'],
    effect: (context, level) => {
      if (['S', 'Z'].includes(context.pieceType) && context.linesCleared > 0) {
        return { multiplier: 1 + config.joker.piece.SZ.multiplierAdd };
      }
      return {};
    }
  },

  // 12. 守财奴 - 关卡结束获得金币
  miser: {
    id: 'miser',
    name: '守财奴',
    rarity: 'common',
    description: '每剩余 1 生命，关卡结束 +5 金币',
    trigger: 'levelEnd',
    effect: (context, level, state) => {
      if (state && state.lives) {
        return { gold: config.joker.econ.lifeGold * state.lives };
      }
      return {};
    }
  }
};

/**
 * 创建小丑卡实例
 * @param {string} jokerId - 小丑卡ID
 * @param {number} level - 初始等级（默认1）
 */
export function createJoker(jokerId, level = 1) {
  const def = JOKER_DEFINITIONS[jokerId];
  if (!def) {
    console.warn(`Unknown joker: ${jokerId}`);
    return null;
  }
  return {
    ...def,
    instanceId: `${jokerId}_${Date.now()}_${Math.random()}`,
    level: level
  };
}

/**
 * 升级小丑卡
 * @param {Object} joker - 小丑卡实例
 * @returns {Object} 升级结果
 */
export function upgradeJoker(joker) {
  if (!joker) return null;
  
  const maxLevel = 3;
  if (joker.level >= maxLevel) {
    return { success: false, message: '已达到最高等级' };
  }
  
  joker.level += 1;
  return { 
    success: true, 
    message: `${joker.name} 升级到 Lv.${joker.level}`,
    newLevel: joker.level
  };
}

/**
 * 获取小丑卡升级成本
 * @param {Object} joker - 小丑卡实例
 * @returns {number} 升级所需金币
 */
export function getUpgradeCost(joker) {
  if (!joker) return 0;
  
  const baseCost = {
    common: 10,
    uncommon: 20,
    rare: 40
  };
  
  const rarity = joker.rarity || 'common';
  const levelMultiplier = joker.level || 1;
  
  return baseCost[rarity] * levelMultiplier;
}

/**
 * 生成动态描述
 * @param {Object} joker - 小丑卡实例
 * @returns {string} 动态生成的描述
 */
export function generateDescription(joker) {
  if (!joker) return '';
  
  const level = joker.level || 1;
  const multiplier = 1 + (level - 1) * 0.5; // 每级提升50%
  
  switch (joker.id) {
    case 'jester':
      return `每次消行获得 +${Math.floor(100 * multiplier)} 分`;
    case 'comboBoost':
      return `连击时每层 +${(0.2 * multiplier).toFixed(1)} 倍率`;
    case 'tetrisFocus':
      return `四行消除（Tetris）时 +${(0.5 * multiplier).toFixed(1)} 倍率`;
    case 'steadyGain':
      return `关卡结束时 +${Math.floor(10 * multiplier)}% 总分`;
    case 'comboThreshold':
      return `连击≥3 时 +${(1 * multiplier).toFixed(1)} 倍率`;
    case 'backToBack':
      return `背靠背时 +${(0.5 * multiplier).toFixed(1)} 倍率`;
    case 'perfectionist':
      return `全清时 +${Math.floor(800 * multiplier)} 分`;
    case 'iBlessing':
      return `I 方块消行时 +${(0.5 * multiplier).toFixed(1)} 倍率`;
    case 'tBlessing':
      return `T 方块消行时 +${(0.5 * multiplier).toFixed(1)} 倍率`;
    case 'jlBlessing':
      return `J/L 方块消行时 +${(0.5 * multiplier).toFixed(1)} 倍率`;
    case 'szBlessing':
      return `S/Z 方块消行时 +${(0.5 * multiplier).toFixed(1)} 倍率`;
    case 'miser':
      return `每剩余 1 生命，关卡结束 +${Math.floor(5 * multiplier)} 金币`;
    default:
      return joker.description || '';
  }
}

/**
 * 获取所有小丑卡 ID 列表
 */
export function getAllJokerIds() {
  return Object.keys(JOKER_DEFINITIONS);
}

/**
 * 根据稀有度筛选小丑卡
 */
export function getJokersByRarity(rarity) {
  return Object.values(JOKER_DEFINITIONS).filter(j => j.rarity === rarity);
}

/**
 * 随机选择一个小丑卡
 */
export function randomJoker(rarityWeights = { common: 0.6, uncommon: 0.3, rare: 0.1 }) {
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
  
  const jokers = getJokersByRarity(selectedRarity);
  if (jokers.length === 0) {
    return createJoker('jester'); // 默认返回小丑
  }
  
  const randomIndex = Math.floor(Math.random() * jokers.length);
  return createJoker(jokers[randomIndex].id);
}

/**
 * 计算小丑卡效果（用于消行时）
 */
export function calculateJokerEffect(jokers, context, level, state) {
  let totalMultiplier = 1;
  let flatBonus = 0;
  let goldBonus = 0;

  for (const joker of jokers) {
    if (joker.effect) {
      const effect = joker.effect(context, level, state);
      if (effect.multiplier) {
        totalMultiplier *= effect.multiplier;
      }
      if (effect.flat) {
        flatBonus += effect.flat;
      }
      if (effect.gold) {
        goldBonus += effect.gold;
      }
    }
  }

  return {
    multiplier: totalMultiplier,
    flat: flatBonus,
    gold: goldBonus
  };
}

export default {
  JOKER_DEFINITIONS,
  createJoker,
  upgradeJoker,
  getUpgradeCost,
  generateDescription,
  getAllJokerIds,
  getJokersByRarity,
  randomJoker,
  calculateJokerEffect
};
