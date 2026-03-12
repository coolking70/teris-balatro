// 计分系统模块
// 参考文档：docs/design/11-实现清单与配置表.md
// 结算顺序：基础分 → 连击 → 背靠背 → 小丑卡 → 固定加成

import { config } from './config.js';

/**
 * 检测 T-Spin
 * T-Spin 判定条件：
 * 1. 当前方块是 T
 * 2. 方块旋转后锁定
 * 3. 旋转中心点周围有 3 个或以上的角被占据
 * 
 * @param {Object} state - 游戏状态
 * @param {Object} piece - 当前方块
 * @param {number} linesCleared - 消除行数
 * @returns {string} 'none' | 'tspin' | 'tspin-mini'
 */
export function detectTSpin(state, piece, linesCleared) {
  // 只有 T 方块才能 T-Spin
  if (piece.type !== 'T') {
    return 'none';
  }
  
  // 如果没有消行，不可能是 T-Spin
  if (linesCleared === 0) {
    return 'none';
  }
  
  // 获取 T 方块的中心点（旋转中心）
  // T 方块的形状：
  // [0,1,0]
  // [1,1,1]
  // 中心点在 (1, 1) 即第二行第二列
  const centerX = piece.x + 1;
  const centerY = piece.y + 1;
  
  // 检查 T 方块周围的 4 个角
  // 位置：左上、右上、左下、右下
  const corners = [
    { x: centerX - 1, y: centerY - 1 }, // 左上
    { x: centerX + 1, y: centerY - 1 }, // 右上
    { x: centerX - 1, y: centerY + 1 }, // 左下
    { x: centerX + 1, y: centerY + 1 }  // 右下
  ];
  
  let filledCorners = 0;
  
  for (const corner of corners) {
    // 检查角是否在棋盘范围内
    if (corner.y >= 0 && corner.y < state.board.length && 
        corner.x >= 0 && corner.x < state.board[0].length) {
      // 如果该位置有方块，算作被占据
      if (state.board[corner.y][corner.x] !== null) {
        filledCorners++;
      }
    } else {
      // 超出边界也算作被占据（墙）
      filledCorners++;
    }
  }
  
  // T-Spin 判定：需要 3 个或以上的角被占据
  if (filledCorners >= 3) {
    // T-Spin Mini 判定：
    // 如果消行数为 1，且后墙（与旋转方向相反的一侧）没有被占据
    // 这里简化处理：1 行消除且是 T-Spin 算作 Mini
    if (linesCleared === 1) {
      return 'tspin-mini';
    }
    return 'tspin';
  }
  
  return 'none';
}

/**
 * 创建计分上下文对象
 */
export function createScoreContext(linesCleared, pieceType, isPerfectClear, combo, btb, tSpinType = 'none') {
  return {
    linesCleared,           // 消除行数
    pieceType,              // 当前方块类型
    isPerfectClear,         // 是否全清
    combo,                  // 连击数
    btb,                    // 是否背靠背
    baseScore: config.score.lineClear[linesCleared] || 0,
    isTetris: linesCleared === 4,
    isTSpin: tSpinType === 'tspin',
    isTSpinMini: tSpinType === 'tspin-mini',
    tSpinType               // 'none' | 'tspin' | 'tspin-mini'
  };
}

/**
 * 检测是否全清（棋盘上没有任何方块）
 */
export function checkPerfectClear(board) {
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      if (board[r][c] !== null) {
        return false;
      }
    }
  }
  return true;
}

/**
 * 计算最终得分
 * @param {Object} context - 计分上下文
 * @param {number} level - 当前等级
 * @param {Array} jokers - 小丑卡数组
 * @returns {Object} 包含基础分、倍率、最终分等信息
 */
export function calculateScore(context, level, jokers = []) {
  let totalMultiplier = 1;
  let flatBonus = 0;
  const breakdown = [];

  // 1. 基础分（按行数）
  let baseScore = context.baseScore * level;
  breakdown.push({ name: '基础分', value: baseScore });

  // 2. 连击倍率
  if (context.combo > 0) {
    const comboMultiplier = 1 + (context.combo * config.score.comboStep);
    totalMultiplier *= comboMultiplier;
    breakdown.push({ name: '连击倍率', value: comboMultiplier.toFixed(2) + 'x' });
  }

  // 3. 背靠背倍率
  if (context.btb && (context.isTetris || context.isTSpin)) {
    totalMultiplier *= config.score.b2b;
    breakdown.push({ name: '背靠背', value: config.score.b2b + 'x' });
  }

  // 4. 小丑卡效果
  for (const joker of jokers) {
    if (joker.effect && typeof joker.effect === 'function') {
      const effect = joker.effect(context, level);
      if (effect.multiplier) {
        totalMultiplier *= effect.multiplier;
        breakdown.push({ name: joker.name, value: effect.multiplier + 'x' });
      }
      if (effect.flat) {
        flatBonus += effect.flat;
        breakdown.push({ name: joker.name, value: '+' + effect.flat });
      }
    }
  }

  // 5. 固定加成（全清）
  if (context.isPerfectClear) {
    flatBonus += config.score.perfectClear;
    breakdown.push({ name: '全清奖励', value: '+' + config.score.perfectClear });
  }

  // 计算最终得分
  const finalScore = Math.floor(baseScore * totalMultiplier) + flatBonus;

  return {
    baseScore,
    multiplier: totalMultiplier,
    flatBonus,
    finalScore,
    breakdown
  };
}

/**
 * 更新连击状态
 * @param {number} combo - 当前连击数
 * @param {number} linesCleared - 消除行数
 * @returns {number} 新的连击数
 */
export function updateCombo(combo, linesCleared) {
  if (linesCleared > 0) {
    return combo + 1;
  }
  return 0; // 未消除行则重置连击
}

/**
 * 更新背靠背状态
 * @param {boolean} btb - 当前 B2B 状态
 * @param {boolean} isTetrisOrTSpin - 是否是 Tetris 或 T-Spin
 * @param {number} linesCleared - 消除行数
 * @returns {boolean} 新的 B2B 状态
 */
export function updateBtb(btb, isTetrisOrTSpin, linesCleared) {
  if (linesCleared === 0) {
    return btb; // 未消除行不改变 B2B 状态
  }
  if (isTetrisOrTSpin) {
    return true; // Tetris/T-Spin 触发 B2B
  }
  return false; // 其他消除中断 B2B
}

export default {
  createScoreContext,
  checkPerfectClear,
  calculateScore,
  updateCombo,
  updateBtb
};
