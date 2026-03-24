import { COLS, ROWS, SCORE_TABLE, LEVEL_LINES, MIN_DROP_INTERVAL, BASE_DROP_INTERVAL } from './constants.js';
import { checkPerfectClear, createScoreContext, calculateScore, updateCombo, updateBtb, detectTSpin } from './scoring.js';
import { calculateEchoEffect } from './echo/index.js';
import { canClearLineRelaxed } from './build.js';

export function collision(state, piece, offsetX = 0, offsetY = 0, newShape = null) {
  const shape = newShape || piece.shape;
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c]) {
        const newX = piece.x + c + offsetX;
        const newY = piece.y + r + offsetY;
        const minBorderX = state.shrinkWalls ? 1 : 0;
        const maxBorderX = state.shrinkWalls ? COLS - 1 : COLS;
        if (newX < minBorderX || newX >= maxBorderX || newY >= ROWS) {
          return true;
        }
        if (newY >= 0 && state.board[newY][newX]) {
          return true;
        }
      }
    }
  }
  return false;
}

export function getGhostY(state, piece) {
  let ghostY = piece.y;
  while (!collision(state, piece, 0, ghostY - piece.y + 1)) {
    ghostY++;
  }
  return ghostY;
}

export function placePiece(state, piece) {
  for (let r = 0; r < piece.shape.length; r++) {
    for (let c = 0; c < piece.shape[r].length; c++) {
      if (piece.shape[r][c]) {
        const y = piece.y + r;
        const x = piece.x + c;
        if (y >= 0) {
          state.board[y][x] = piece.color;
        }
      }
    }
  }
}

export function clearLines(state, lastPiece = null) {
  let linesCleared = 0;
  const clearedLines = []; // 记录被消除的行索引
  
  let validBlocksCount = 0;
  let corruptedBlocksCount = 0;
  // 用于特效的消除方块坐标收集
  const clearedCoords = [];
  
  // 检查是否使用宽松消除（速攻流）
  const useRelaxedClear = state.relaxedClear > 0;
  
  for (let r = ROWS - 1; r >= 0; r--) {
    const canClear = useRelaxedClear 
      ? canClearLineRelaxed(state.board[r], state.relaxedClear)
      : state.board[r].every((cell) => cell !== null);
    
    if (canClear) {
      // 遍历本行统计腐蚀块
      for (let c = 0; c < COLS; c++) {
        const cell = state.board[r][c];
        if (cell !== null) {
          clearedCoords.push({ x: c * 30 + 15, y: r * 30 + 15 });
          if (cell === 'garbage') {
            corruptedBlocksCount++;
          } else {
            validBlocksCount++;
          }
        }
      }
      clearedLines.push(r); // 记录行索引
      state.board.splice(r, 1);
      state.board.unshift(Array(COLS).fill(null));
      linesCleared++;
      r++;
    }
  }

  if (linesCleared > 0) {
    // 检测 Perfect Clear
    const isPerfectClear = checkPerfectClear(state.board);

    // 检测 T-Spin
    const tSpinType = lastPiece ? detectTSpin(state, lastPiece, linesCleared) : 'none';

    // 更新连击/背靠背
    const isTetris = linesCleared === 4;
    const isTSpin = tSpinType === 'tspin' || tSpinType === 'tspin-mini';
    state.combo = updateCombo(state.combo, linesCleared);
    state.btb = updateBtb(state.btb, isTetris || isTSpin, linesCleared);

    // 计分上下文
    const context = createScoreContext(linesCleared, lastPiece ? lastPiece.type : null, isPerfectClear, state.combo, state.btb, tSpinType);

    // 回响效果 (触发类型默认 'lineClear')
    const echoEffect = calculateEchoEffect(state.echoes, context, state.level, state, 'lineClear');

    // 按设计结算顺序计算分数
    const scoreResult = calculateScore(context, state.level, [
      { name: '回响', effect: () => echoEffect }
    ]);

    let awardedScore = scoreResult.finalScore;
    if (state.combo > 0 && state.comboEngineBonus) {
      awardedScore = Math.floor(awardedScore * (1 + state.comboEngineBonus));
    }
    awardedScore = Math.floor(awardedScore * (state.scoreMultiplier || 1));

    // 应用腐蚀抑制惩罚
    const totalBlocks = validBlocksCount + corruptedBlocksCount;
    if (totalBlocks > 0 && corruptedBlocksCount > 0) {
      const validRatio = validBlocksCount / totalBlocks;
      awardedScore = Math.floor(awardedScore * validRatio);
    }

    state.score += awardedScore;
    
    // 基础金钱规则：每次消行都能按照消除的方块数量获取一定金钱 (每个有效方块 1 金币)
    let baseGold = validBlocksCount * 1;
    // 如果持有“贪欲结晶”，则消行不再获得基础金币
    if (state.echoes?.some(e => e.id === 'greedCrystal')) {
      baseGold = 0;
    }
    const totalGoldEarned = (echoEffect.gold || 0) + baseGold;
    state.gold += totalGoldEarned;

    state.lines += linesCleared;
    state.level = Math.floor(state.lines / LEVEL_LINES) + 1;
    state.dropInterval = Math.max(MIN_DROP_INTERVAL, BASE_DROP_INTERVAL - (state.level - 1) * 100);
    
    // 返回 T-Spin 信息和被消除的行索引, 以及金币坐标
    return { 
      linesCleared, 
      tSpinType, 
      isPerfectClear, 
      lines: clearedLines,
      earnedGold: totalGoldEarned,
      clearedCoords 
    };
  } else {
    // 未消除行，重置连击
    if (state.comboProtected) {
      state.comboProtected = false;
    } else {
      state.combo = updateCombo(state.combo, linesCleared);
    }
  }

  return { linesCleared, tSpinType: 'none', isPerfectClear: false, lines: [] };
}
