/**
 * 流派系统模块
 * 实现速攻流和策略流的检测与效果应用
 */

// 流派配置
export const BUILD_CONFIG = {
  // 速攻流回响ID列表
  speedCards: [
    'speedster',
    'lightningCombo',
    'hardDropMaster',
    'timeCompression',
    'chainExpert',
    'speedDemon'
  ],
  
  // 策略流回响ID列表
  strategyCards: [
    'strategist',
    'layoutMaster',
    'tSpinExpert',
    'deepThinker',
    'assemblyMaster',
    'perfectPlanner'
  ],
  
  // 防御流回响ID列表
  defenseCards: [
    'fortressEcho',
    'balanceHarmony',
    'tideKeeper',
    'endurancePulse',
    'stoneHeart',
    'lowProfile'
  ],
  
  // 速攻流道具ID列表
  speedItems: [
    'speedPotion',
    'comboAccelerator',
    'hardDropEnhancer',
    'lockReducer',
    'speedRush'
  ],
  
  // 策略流道具ID列表
  strategyItems: [
    'thinkTimeExtend',
    'previewExtender',
    'holdExtender',
    'tSpinHelper',
    'assemblyStarter'
  ],
  
  // 防御流道具ID列表
  defenseItems: [
    'stabilityCore',
    'heightGuard',
    'patienceGem',
    'fortressShield'
  ],
  
  // 稀有度分数
  rarityScores: {
    common: 1,
    uncommon: 2,
    rare: 3,
    legendary: 5
  },
  
  // 流派判定阈值
  buildThreshold: 1.5,  // 分数比例超过此值判定为某流派
  
  // 速攻流速度倍率表
  speedMultipliers: [
    { speed: 1.0, timeFactor: 1.0, scoreMultiplier: 1.0 },
    { speed: 1.5, timeFactor: 0.85, scoreMultiplier: 1.3 },
    { speed: 2.0, timeFactor: 0.70, scoreMultiplier: 1.6 },
    { speed: 3.0, timeFactor: 0.50, scoreMultiplier: 2.2 },
    { speed: 5.0, timeFactor: 0.30, scoreMultiplier: 3.0 },
    { speed: 10.0, timeFactor: 0.15, scoreMultiplier: 5.0 }
  ],
  
  // 策略流思考时间倍率表
  thinkTimeMultipliers: [
    { thinkTime: 1.0, speedFactor: 1.0, extraPreview: 0 },
    { thinkTime: 1.5, speedFactor: 0.8, extraPreview: 1 },
    { thinkTime: 2.0, speedFactor: 0.6, extraPreview: 1 },
    { thinkTime: 3.0, speedFactor: 0.4, extraPreview: 2 },
    { thinkTime: 5.0, speedFactor: 0.2, extraPreview: 3 },
    { thinkTime: Infinity, speedFactor: 0, extraPreview: 5 }  // 回合制
  ]
};

/**
 * 计算流派分数
 * @param {Object} state - 游戏状态
 * @returns {Object} { speedScore, strategyScore }
 */
export function calculateBuildScores(state) {
  let speedScore = 0;
  let strategyScore = 0;
  let defenseScore = 0;
  
  // 计算回响分数
  if (state.echoes && state.echoes.length > 0) {
    state.echoes.forEach(echo => {
      const rarityScore = BUILD_CONFIG.rarityScores[echo.rarity] || 1;
      const levelBonus = echo.level || 1;
      
      if (BUILD_CONFIG.speedCards.includes(echo.id)) {
        speedScore += rarityScore * levelBonus;
      }
      if (BUILD_CONFIG.strategyCards.includes(echo.id)) {
        strategyScore += rarityScore * levelBonus;
      }
      if (BUILD_CONFIG.defenseCards.includes(echo.id)) {
        defenseScore += rarityScore * levelBonus;
      }
    });
  }
  
  // 计算道具分数
  if (state.items && state.items.length > 0) {
    state.items.forEach(item => {
      if (BUILD_CONFIG.speedItems.includes(item.id)) {
        speedScore += 1;
      }
      if (BUILD_CONFIG.strategyItems.includes(item.id)) {
        strategyScore += 1;
      }
      if (BUILD_CONFIG.defenseItems.includes(item.id)) {
        defenseScore += 1;
      }
    });
  }
  
  return { speedScore, strategyScore, defenseScore };
}

/**
 * 检测当前流派类型
 * @param {Object} state - 游戏状态
 * @returns {string} 'speed' | 'strategy' | 'balanced'
 */
export function detectBuildType(state) {
  const { speedScore, strategyScore, defenseScore } = calculateBuildScores(state);
  const threshold = BUILD_CONFIG.buildThreshold;
  const maxScore = Math.max(speedScore, strategyScore, defenseScore);
  
  if (maxScore === 0) return 'balanced';
  
  if (speedScore === maxScore && speedScore > strategyScore * threshold && speedScore > defenseScore * threshold) {
    return 'speed';
  } else if (strategyScore === maxScore && strategyScore > speedScore * threshold && strategyScore > defenseScore * threshold) {
    return 'strategy';
  } else if (defenseScore === maxScore && defenseScore > speedScore * threshold && defenseScore > strategyScore * threshold) {
    return 'defense';
  }
  return 'balanced';
}

/**
 * 获取速攻流倍率
 * @param {number} speedMultiplier - 当前速度倍率
 * @returns {Object} { timeFactor, scoreMultiplier }
 */
export function getSpeedBuildEffect(speedMultiplier) {
  const multipliers = BUILD_CONFIG.speedMultipliers;
  
  // 找到对应的速度档位
  for (let i = multipliers.length - 1; i >= 0; i--) {
    if (speedMultiplier >= multipliers[i].speed) {
      return {
        timeFactor: multipliers[i].timeFactor,
        scoreMultiplier: multipliers[i].scoreMultiplier
      };
    }
  }
  
  return { timeFactor: 1.0, scoreMultiplier: 1.0 };
}

/**
 * 获取策略流效果
 * @param {number} thinkTimeMultiplier - 思考时间倍率
 * @returns {Object} { speedFactor, extraPreview }
 */
export function getStrategyBuildEffect(thinkTimeMultiplier) {
  const multipliers = BUILD_CONFIG.thinkTimeMultipliers;
  
  // 找到对应的思考时间档位
  for (let i = multipliers.length - 1; i >= 0; i--) {
    if (thinkTimeMultiplier >= multipliers[i].thinkTime) {
      return {
        speedFactor: multipliers[i].speedFactor,
        extraPreview: multipliers[i].extraPreview
      };
    }
  }
  
  return { speedFactor: 1.0, extraPreview: 0 };
}

/**
 * 应用流派效果到游戏状态
 * @param {Object} state - 游戏状态
 */
export function applyBuildEffects(state) {
  const buildType = detectBuildType(state);
  state.buildType = buildType;
  
  const { speedScore, strategyScore, defenseScore } = calculateBuildScores(state);
  state.speedScore = speedScore;
  state.strategyScore = strategyScore;
  state.defenseScore = defenseScore;
  
  // 重置流派效果
  state.speedMultiplier = 1.0;
  state.thinkTimeMultiplier = 1.0;
  state.extraPreviewSlots = 0;
  state.extraHoldSlots = 0;
  state.relaxedClear = 0;
  state.defenseHeightThreshold = 0;
  state.defenseDropSlowdown = 1.0;
  
  switch (buildType) {
    case 'speed':
      // 速攻流效果
      state.speedMultiplier = 1 + (speedScore * 0.05);
      
      // 宽松消除等级
      if (speedScore >= 5) {
        state.relaxedClear = 2;  // 允许空2格
      } else if (speedScore >= 3) {
        state.relaxedClear = 1;  // 允许空1格
      }
      break;
      
    case 'strategy':
      // 策略流效果
      state.thinkTimeMultiplier = 1 + (strategyScore * 0.1);
      state.extraPreviewSlots = Math.floor(strategyScore / 3);
      state.extraHoldSlots = Math.floor(strategyScore / 4);
      break;
      
    case 'defense':
      // 防御流效果：降低下落速度，根据棋盘高度提供收益
      state.defenseDropSlowdown = 1 + (defenseScore * 0.08); // 速度减慢
      state.defenseHeightThreshold = 8 + Math.floor(defenseScore / 2); // 安全线
      break;
      
    default:
      // 平衡流无特殊效果
      break;
  }
  
  // 应用具体效果
  const speedEffect = getSpeedBuildEffect(state.speedMultiplier);
  const strategyEffect = getStrategyBuildEffect(state.thinkTimeMultiplier);
  
  state.buildEffects = {
    speed: speedEffect,
    strategy: strategyEffect
  };
}

/**
 * 检查是否可以进入拼装模式
 * @param {Object} state - 游戏状态
 * @returns {boolean}
 */
export function canEnterAssemblyMode(state) {
  return state.buildType === 'strategy' && 
         state.thinkTimeMultiplier >= 5.0 &&
         !state.assemblyMode;
}

/**
 * 进入拼装模式
 * @param {Object} state - 游戏状态
 * @returns {boolean} 是否成功进入
 */
export function enterAssemblyMode(state) {
  if (!canEnterAssemblyMode(state)) {
    return false;
  }
  
  state.assemblyMode = true;
  state.gravityPaused = true;
  state.assembledPieces = [];
  
  return true;
}

/**
 * 退出拼装模式
 * @param {Object} state - 游戏状态
 */
export function exitAssemblyMode(state) {
  state.assemblyMode = false;
  state.gravityPaused = false;
  state.assembledPieces = [];
}

/**
 * 添加方块到拼装队列
 * @param {Object} state - 游戏状态
 * @param {Object} piece - 方块信息
 * @returns {boolean} 是否成功添加
 */
export function addToAssembly(state, piece) {
  if (!state.assemblyMode) {
    return false;
  }
  
  const maxAssemblyCount = 1 + Math.floor(state.strategyScore / 5);
  
  if (state.assembledPieces.length >= maxAssemblyCount) {
    return false;
  }
  
  state.assembledPieces.push({
    type: piece.type,
    x: piece.x,
    y: piece.y,
    rotation: piece.rotation || 0,
    timestamp: Date.now()
  });
  
  return true;
}

/**
 * 执行拼装（一次性落下所有方块）
 * @param {Object} state - 游戏状态
 * @returns {Array} 拼装的方块列表
 */
export function executeAssembly(state) {
  if (!state.assemblyMode || state.assembledPieces.length === 0) {
    return [];
  }
  
  const pieces = [...state.assembledPieces];
  
  exitAssemblyMode(state);
  
  return pieces;
}

/**
 * 检查宽松消除条件
 * @param {Array} row - 行数据
 * @param {number} relaxedClear - 允许空格数
 * @returns {boolean} 是否可以消除
 */
export function canClearLineRelaxed(row, relaxedClear) {
  if (relaxedClear <= 0) {
    // 正常消除：必须填满
    return row.every(cell => cell !== null && cell !== undefined);
  }
  
  // 宽松消除：允许空 relaxedClear 个格子
  const filledCount = row.filter(cell => cell !== null && cell !== undefined).length;
  const threshold = row.length - relaxedClear;
  return filledCount >= threshold;
}

/**
 * 获取流派描述
 * @param {string} buildType - 流派类型
 * @returns {Object} { name, description, icon }
 */
export function getBuildDescription(buildType) {
  const descriptions = {
    speed: {
      name: '速攻流',
      description: '追求速度与激情，高风险高回报',
      icon: '⚡',
      color: '#ff6b6b'
    },
    strategy: {
      name: '策略流',
      description: '深思熟虑，规划每一步',
      icon: '🧠',
      color: '#4ecdc4'
    },
    defense: {
      name: '防御流',
      description: '稳扎稳打，以不变应万变',
      icon: '🛡️',
      color: '#4a90e2'
    },
    balanced: {
      name: '平衡流',
      description: '均衡发展，适应各种情况',
      icon: '⚖️',
      color: '#95a5a6'
    }
  };
  
  return descriptions[buildType] || descriptions.balanced;
}

/**
 * 初始化流派系统状态
 * @param {Object} state - 游戏状态
 */
export function initBuildSystem(state) {
  state.buildType = 'balanced';
  state.speedScore = 0;
  state.strategyScore = 0;
  state.defenseScore = 0;
  state.speedMultiplier = 1.0;
  state.thinkTimeMultiplier = 1.0;
  state.extraPreviewSlots = 0;
  state.extraHoldSlots = 0;
  state.relaxedClear = 0;
  state.defenseHeightThreshold = 0;
  state.defenseDropSlowdown = 1.0;
  state.assemblyMode = false;
  state.assembledPieces = [];
  state.gravityPaused = false;
  state.buildEffects = {
    speed: { timeFactor: 1.0, scoreMultiplier: 1.0 },
    strategy: { speedFactor: 1.0, extraPreview: 0 }
  };
}

export default {
  calculateBuildScores,
  detectBuildType,
  applyBuildEffects,
  getSpeedBuildEffect,
  getStrategyBuildEffect,
  canEnterAssemblyMode,
  enterAssemblyMode,
  exitAssemblyMode,
  addToAssembly,
  executeAssembly,
  canClearLineRelaxed,
  getBuildDescription,
  initBuildSystem,
  BUILD_CONFIG
};
