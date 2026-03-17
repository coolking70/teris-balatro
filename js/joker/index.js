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
  },

  // ========== 速攻流专属卡牌 ==========
  // 13. 极速者 - 速攻流核心卡
  speedster: {
    id: 'speedster',
    name: '极速者',
    rarity: 'rare',
    description: '速攻流：下落速度+50%，消行分数+30%',
    trigger: 'lineClear',
    buildType: 'speed',
    effect: (context, level, state) => {
      if (state && state.buildType === 'speed') {
        const multiplier = 1.3 + (level - 1) * 0.15;
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 14. 闪电连击 - 快速消行奖励
  lightningCombo: {
    id: 'lightningCombo',
    name: '闪电连击',
    rarity: 'uncommon',
    description: '3秒内连续消行，每次额外+0.3倍率',
    trigger: 'lineClear',
    buildType: 'speed',
    effect: (context, level, state) => {
      if (state && state.buildType === 'speed' && context.combo > 0) {
        const multiplier = 1 + (context.combo * (0.3 + (level - 1) * 0.1));
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 15. 硬降大师 - 硬降奖励
  hardDropMaster: {
    id: 'hardDropMaster',
    name: '硬降大师',
    rarity: 'common',
    description: '硬降消行时+0.4倍率',
    trigger: 'lineClear',
    buildType: 'speed',
    effect: (context, level, state) => {
      if (state && state.buildType === 'speed' && context.isHardDrop) {
        const multiplier = 1 + (0.4 + (level - 1) * 0.2);
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 16. 时间压缩 - 速度换分数
  timeCompression: {
    id: 'timeCompression',
    name: '时间压缩',
    rarity: 'uncommon',
    description: '下落速度越快，消行分数越高（最高+100%）',
    trigger: 'lineClear',
    buildType: 'speed',
    effect: (context, level, state) => {
      if (state && state.buildType === 'speed') {
        // 根据速度倍率计算加成
        const speedBonus = Math.min((state.speedMultiplier || 1) - 1, 1);
        const multiplier = 1 + speedBonus * (1 + (level - 1) * 0.25);
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 17. 连消专家 - 连续消行奖励
  chainExpert: {
    id: 'chainExpert',
    name: '连消专家',
    rarity: 'rare',
    description: '每次消行后5秒内再次消行，分数翻倍',
    trigger: 'lineClear',
    buildType: 'speed',
    effect: (context, level, state) => {
      if (state && state.buildType === 'speed' && context.quickClear) {
        const multiplier = 2 + (level - 1) * 0.5;
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 18. 速度狂魔 - 极限速度奖励
  speedDemon: {
    id: 'speedDemon',
    name: '速度狂魔',
    rarity: 'rare',
    description: '下落速度超过5倍时，每次消行+500分',
    trigger: 'lineClear',
    buildType: 'speed',
    effect: (context, level, state) => {
      if (state && state.buildType === 'speed' && (state.speedMultiplier || 1) >= 5) {
        const flatBonus = 500 * level;
        return { flat: flatBonus };
      }
      return {};
    }
  },

  // ========== 策略流专属卡牌 ==========
  // 19. 策略家 - 策略流核心卡
  strategist: {
    id: 'strategist',
    name: '策略家',
    rarity: 'rare',
    description: '策略流：思考时间+100%，T-Spin和全清分数+50%',
    trigger: 'lineClear',
    buildType: 'strategy',
    effect: (context, level, state) => {
      if (state && state.buildType === 'strategy') {
        if (context.isTSpin || context.isPerfectClear) {
          const multiplier = 1.5 + (level - 1) * 0.25;
          return { multiplier: multiplier };
        }
      }
      return {};
    }
  },

  // 20. 布局大师 - 完美布局奖励
  layoutMaster: {
    id: 'layoutMaster',
    name: '布局大师',
    rarity: 'uncommon',
    description: '使用暂留或预览后消行，+0.3倍率',
    trigger: 'lineClear',
    buildType: 'strategy',
    effect: (context, level, state) => {
      if (state && state.buildType === 'strategy' && context.usedHoldOrPreview) {
        const multiplier = 1 + (0.3 + (level - 1) * 0.15);
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 21. T-Spin专家 - T-Spin强化
  tSpinExpert: {
    id: 'tSpinExpert',
    name: 'T-Spin专家',
    rarity: 'rare',
    description: 'T-Spin消行时+1.0倍率，Mini T-Spin+0.5倍率',
    trigger: 'lineClear',
    buildType: 'strategy',
    effect: (context, level, state) => {
      if (state && state.buildType === 'strategy' && context.tSpinType !== 'none') {
        const isMini = context.tSpinType === 'tspin-mini';
        const baseMultiplier = isMini ? 0.5 : 1.0;
        const multiplier = 1 + baseMultiplier + (level - 1) * 0.25;
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 22. 深度思考 - 慢速奖励
  deepThinker: {
    id: 'deepThinker',
    name: '深度思考',
    rarity: 'common',
    description: '方块停留超过10秒后消行，+0.5倍率',
    trigger: 'lineClear',
    buildType: 'strategy',
    effect: (context, level, state) => {
      if (state && state.buildType === 'strategy' && context.pieceStayTime > 10000) {
        const multiplier = 1 + (0.5 + (level - 1) * 0.25);
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 23. 拼装大师 - 拼装模式强化
  assemblyMaster: {
    id: 'assemblyMaster',
    name: '拼装大师',
    rarity: 'uncommon',
    description: '拼装模式下消行，每次+200分',
    trigger: 'lineClear',
    buildType: 'strategy',
    effect: (context, level, state) => {
      if (state && state.buildType === 'strategy' && state.assemblyMode) {
        const flatBonus = 200 * level;
        return { flat: flatBonus };
      }
      return {};
    }
  },

  // 24. 完美规划 - 多预览奖励
  perfectPlanner: {
    id: 'perfectPlanner',
    name: '完美规划',
    rarity: 'rare',
    description: '拥有3个以上预览槽时，消行分数+40%',
    trigger: 'lineClear',
    buildType: 'strategy',
    effect: (context, level, state) => {
      if (state && state.buildType === 'strategy' && (state.extraPreviewSlots || 0) >= 3) {
        const multiplier = 1.4 + (level - 1) * 0.2;
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // ========== 传奇卡牌（阶段8新增） ==========
  // 25. 方块之神 - 终极传奇卡
  blockGod: {
    id: 'blockGod',
    name: '方块之神',
    rarity: 'legendary',
    description: '所有消行分数×3，连击不中断',
    trigger: 'lineClear',
    effect: (context, level, state) => {
      const multiplier = 3 + (level - 1) * 0.5;
      return { multiplier: multiplier, preserveCombo: true };
    }
  },

  // 26. 时间领主 - 控制时间流速
  timeLord: {
    id: 'timeLord',
    name: '时间领主',
    rarity: 'legendary',
    description: '可以暂停下落3次/关卡，暂停时思考时间+200%',
    trigger: 'lineClear',
    effect: (context, level, state) => {
      if (state && state.timePaused) {
        const multiplier = 1 + (2 + (level - 1) * 0.5);
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 27. 连击之王 - 连击专家
  comboKing: {
    id: 'comboKing',
    name: '连击之王',
    rarity: 'legendary',
    description: '连击层数×2计算，连击分数+100%',
    trigger: 'combo',
    effect: (context, level, state) => {
      if (context.combo > 0) {
        const effectiveCombo = context.combo * 2;
        const multiplier = 1 + (effectiveCombo * (0.5 + (level - 1) * 0.1));
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 28. 幸运星 - 随机奖励
  luckyStar: {
    id: 'luckyStar',
    name: '幸运星',
    rarity: 'legendary',
    description: '每次消行有20%概率触发幸运效果（分数×2或+500分）',
    trigger: 'lineClear',
    effect: (context, level, state) => {
      const luckyChance = 0.2 + (level - 1) * 0.05;
      if (Math.random() < luckyChance) {
        const isMultiplier = Math.random() < 0.5;
        if (isMultiplier) {
          return { multiplier: 2, lucky: true };
        } else {
          return { flat: 500 * level, lucky: true };
        }
      }
      return {};
    }
  },

  // ========== 组合效果卡牌（阶段8新增） ==========
  // 29. 双重祝福 - 双类型方块奖励
  doubleBlessing: {
    id: 'doubleBlessing',
    name: '双重祝福',
    rarity: 'rare',
    description: '同时消除I和T方块时，分数×2.5',
    trigger: 'lineClear',
    effect: (context, level, state) => {
      if (context.pieceTypes && context.pieceTypes.includes('I') && context.pieceTypes.includes('T')) {
        const multiplier = 2.5 + (level - 1) * 0.5;
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 30. 元素共鸣 - 多类型奖励
  elementalResonance: {
    id: 'elementalResonance',
    name: '元素共鸣',
    rarity: 'rare',
    description: '单局使用4种不同方块消行后，所有分数+60%',
    trigger: 'lineClear',
    effect: (context, level, state) => {
      if (state && state.uniquePieceTypes && state.uniquePieceTypes.size >= 4) {
        const multiplier = 1.6 + (level - 1) * 0.2;
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 31. 危机逆转 - 低生命奖励
  crisisReversal: {
    id: 'crisisReversal',
    name: '危机逆转',
    rarity: 'uncommon',
    description: '生命值为1时，消行分数+80%',
    trigger: 'lineClear',
    effect: (context, level, state) => {
      if (state && state.lives === 1) {
        const multiplier = 1.8 + (level - 1) * 0.3;
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 32. 金币收割者 - 经济型卡牌
  goldReaper: {
    id: 'goldReaper',
    name: '金币收割者',
    rarity: 'uncommon',
    description: '每消行获得5金币，关卡结束额外获得50金币',
    trigger: 'lineClear',
    effect: (context, level, state) => {
      const goldPerLine = 5 * level;
      return { gold: goldPerLine * context.linesCleared };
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
  const instance = {
    ...def,
    instanceId: `${jokerId}_${Date.now()}_${Math.random()}`,
    level: level
  };

  instance.description = generateDescription(instance) || def.description;

  return {
    ...instance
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
  joker.description = generateDescription(joker) || joker.description;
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
    rare: 40,
    legendary: 80
  };
  
  const rarity = joker.rarity || 'common';
  const levelMultiplier = joker.level || 1;
  
  return (baseCost[rarity] || baseCost.common) * levelMultiplier;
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
    // 速攻流卡牌
    case 'speedster':
      return `速攻流：下落速度+${Math.floor(50 * multiplier)}%，消行分数+${Math.floor(30 * multiplier)}%`;
    case 'lightningCombo':
      return `3秒内连续消行，每次额外+${(0.3 * multiplier).toFixed(1)}倍率`;
    case 'hardDropMaster':
      return `硬降消行时+${(0.4 * multiplier).toFixed(1)}倍率`;
    case 'timeCompression':
      return `下落速度越快，消行分数越高（最高+${Math.floor(100 * multiplier)}%）`;
    case 'chainExpert':
      return `每次消行后5秒内再次消行，分数翻${(2 + (level - 1) * 0.5).toFixed(1)}倍`;
    case 'speedDemon':
      return `下落速度超过5倍时，每次消行+${500 * level}分`;
    // 策略流卡牌
    case 'strategist':
      return `策略流：思考时间+${Math.floor(100 * multiplier)}%，T-Spin和全清分数+${Math.floor(50 * multiplier)}%`;
    case 'layoutMaster':
      return `使用暂留或预览后消行，+${(0.3 * multiplier).toFixed(1)}倍率`;
    case 'tSpinExpert':
      return `T-Spin消行时+${(1.0 + (level - 1) * 0.25).toFixed(1)}倍率，Mini T-Spin+${(0.5 + (level - 1) * 0.25).toFixed(1)}倍率`;
    case 'deepThinker':
      return `方块停留超过10秒后消行，+${(0.5 * multiplier).toFixed(1)}倍率`;
    case 'assemblyMaster':
      return `拼装模式下消行，每次+${200 * level}分`;
    case 'perfectPlanner':
      return `拥有3个以上预览槽时，消行分数+${Math.floor(40 * multiplier)}%`;
    // 传奇卡牌
    case 'blockGod':
      return `所有消行分数×${(3 + (level - 1) * 0.5).toFixed(1)}，连击不中断`;
    case 'timeLord':
      return `暂停时思考时间+${Math.floor(200 + (level - 1) * 50)}%`;
    case 'comboKing':
      return `连击层数×2计算，连击分数+${Math.floor(100 + (level - 1) * 25)}%`;
    case 'luckyStar':
      return `每次消行有${Math.floor(20 + (level - 1) * 5)}%概率触发幸运效果`;
    // 组合效果卡牌
    case 'doubleBlessing':
      return `同时消除I和T方块时，分数×${(2.5 + (level - 1) * 0.5).toFixed(1)}`;
    case 'elementalResonance':
      return `使用4种不同方块消行后，所有分数+${Math.floor(60 + (level - 1) * 20)}%`;
    case 'crisisReversal':
      return `生命值为1时，消行分数+${Math.floor(80 + (level - 1) * 30)}%`;
    case 'goldReaper':
      return `每消行获得${5 * level}金币，关卡结束额外获得${50 * level}金币`;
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
 * 根据流派筛选小丑卡
 * @param {string} buildType - 流派类型：'speed' | 'strategy' | 'balanced'
 * @returns {Array} 该流派的专属卡牌列表
 */
export function getJokersByBuildType(buildType) {
  if (buildType === 'balanced') {
    // 平衡流可以使用所有卡牌
    return Object.values(JOKER_DEFINITIONS);
  }
  return Object.values(JOKER_DEFINITIONS).filter(j => j.buildType === buildType);
}

/**
 * 获取通用卡牌（无流派限制）
 */
export function getGeneralJokers() {
  return Object.values(JOKER_DEFINITIONS).filter(j => !j.buildType);
}

/**
 * 根据当前流派生成奖励池
 * @param {string} buildType - 当前流派
 * @param {number} count - 奖励数量
 * @returns {Array} 奖励卡牌列表
 */
export function generateBuildRewardPool(buildType, count = 3) {
  const rewards = [];
  
  // 根据流派选择卡牌
  const buildJokers = getJokersByBuildType(buildType);
  const generalJokers = getGeneralJokers();
  
  // 60%概率出现流派专属卡，40%概率出现通用卡
  for (let i = 0; i < count; i++) {
    const isBuildJoker = Math.random() < 0.6;
    const pool = isBuildJoker ? buildJokers : generalJokers;
    
    if (pool.length > 0) {
      const randomIndex = Math.floor(Math.random() * pool.length);
      const jokerDef = pool[randomIndex];
      rewards.push(createJoker(jokerDef.id));
    }
  }
  
  return rewards;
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
  getJokersByBuildType,
  getGeneralJokers,
  generateBuildRewardPool,
  randomJoker,
  calculateJokerEffect
};
