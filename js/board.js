import { COLS, ROWS, SCORE_TABLE, LEVEL_LINES, MIN_DROP_INTERVAL, BASE_DROP_INTERVAL } from './constants.js';
import { checkPerfectClear, createScoreContext, calculateScore, updateCombo, updateBtb, detectTSpin } from './scoring.js';
import { calculateJokerEffect } from './joker/index.js';
import { canClearLineRelaxed } from './build.js';

export function collision(state, piece, offsetX = 0, offsetY = 0, newShape = null) {
  const shape = newShape || piece.shape;
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c]) {
        const newX = piece.x + c + offsetX;
        const newY = piece.y + r + offsetY;
        if (newX < 0 || newX >= COLS || newY >= ROWS) {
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
  
  // 检查是否使用宽松消除（速攻流）
  const useRelaxedClear = state.relaxedClear > 0;
  
  for (let r = ROWS - 1; r >= 0; r--) {
    const canClear = useRelaxedClear 
      ? canClearLineRelaxed(state.board[r], state.relaxedClear)
      : state.board[r].every((cell) => cell !== null);
    
    if (canClear) {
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

    // 小丑卡效果
    const jokerEffect = calculateJokerEffect(state.jokers, context, state.level, state);

    // 按设计结算顺序计算分数
    const scoreResult = calculateScore(context, state.level, [
      { name: '小丑卡', effect: () => jokerEffect }
    ]);

    let awardedScore = scoreResult.finalScore;
    if (state.combo > 0 && state.comboEngineBonus) {
      awardedScore = Math.floor(awardedScore * (1 + state.comboEngineBonus));
    }
    awardedScore = Math.floor(awardedScore * (state.scoreMultiplier || 1));

    state.score += awardedScore;
    state.gold += jokerEffect.gold || 0;
    
    state.lines += linesCleared;
    state.level = Math.floor(state.lines / LEVEL_LINES) + 1;
    state.dropInterval = Math.max(MIN_DROP_INTERVAL, BASE_DROP_INTERVAL - (state.level - 1) * 100);
    
    // 返回 T-Spin 信息和被消除的行索引
    return { linesCleared, tSpinType, isPerfectClear, lines: clearedLines };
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
