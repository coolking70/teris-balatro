import { LOCK_DELAY } from './constants.js';
import { resetState, createInitialState } from './state.js';
import { Piece, randomPiece, resetSevenBag } from './piece.js';
import { collision, clearLines, placePiece } from './board.js';
import { updateBoss, checkBossDefeated, endBossFight } from './boss.js';

export function createGame({ renderer, nextPieceFactory = randomPiece, resetPieceSource = resetSevenBag, onLevelComplete = null, animationManager = null }) {
  const state = createInitialState();
  let rafId = null;
  let lastTime = 0;
  let isPausedExternally = false; // 外部暂停（奖励界面等）
  let levelCompleteCallback = onLevelComplete;

  function isOnGround() {
    return collision(state, state.currentPiece, 0, 1);
  }

  function startLock() {
    if (state.isLocking) return;
    state.isLocking = true;
    state.lockElapsed = 0;
  }

  function resetLock() {
    state.isLocking = false;
    state.lockElapsed = 0;
  }

  function performLock() {
    placePiece(state, state.currentPiece);
    const result = clearLines(state, state.currentPiece);
    if (result.linesCleared > 0) {
      renderer.updateStats(state);
      
      // 播放消行动画
      if (animationManager) {
        const lineTypes = ['single', 'double', 'triple', 'tetris'];
        const type = lineTypes[result.linesCleared - 1] || 'single';
        const isTSpin = result.tSpinType !== 'none';
        animationManager.playLineClear(result.lines, type, isTSpin, result.isPerfectClear);
        animationManager.recordClear(result.linesCleared, isTSpin || result.linesCleared === 4);
      }
      
      // 显示 T-Spin 或 Perfect Clear 信息
      if (result.tSpinType !== 'none') {
        console.log(`T-Spin ${result.tSpinType === 'tspin-mini' ? 'Mini' : ''}!`);
      }
      if (result.isPerfectClear) {
        console.log('Perfect Clear!');
      }
    }

    state.currentPiece = state.nextPiece;
    state.nextPiece = nextPieceFactory();
    state.canHold = true;
    resetLock();

    renderer.drawNextPiece(state);
    renderer.drawHoldPiece(state);

    if (collision(state, state.currentPiece)) {
      gameOver();
    }
  }

  function updateLock(ms) {
    if (!state.isLocking) return;
    state.lockElapsed += ms;
    if (state.lockElapsed >= LOCK_DELAY) {
      performLock();
    }
  }

  function stepGravity() {
    if (collision(state, state.currentPiece, 0, 1)) {
      startLock();
      return false;
    }
    state.currentPiece.y++;
    if (collision(state, state.currentPiece, 0, 1)) {
      startLock();
    }
    return true;
  }

  function updateByMs(ms) {
    if (state.isPaused || state.isGameOver || isPausedExternally || !state.currentPiece) return;
    
    // 检查 Boss 战是否被击败
    if (state.boss && checkBossDefeated(state.boss, state)) {
      const result = endBossFight(state.boss, state);
      console.log(result.message);
      state.boss = null; // Boss 战结束
      // 触发关卡完成
      if (levelCompleteCallback) {
        levelCompleteCallback(state);
        return;
      }
    }
    
    // 检查关卡完成
    if (levelCompleteCallback && state.score >= state.levelTarget) {
      levelCompleteCallback(state);
      return;
    }
    
    // 更新 Boss 状态
    if (state.boss) {
      const skillResult = updateBoss(state.boss, ms, state);
      if (skillResult) {
        console.log('Boss 技能:', skillResult);
        // 处理技能效果
        if (skillResult.dropInterval) {
          const originalInterval = state.dropInterval;
          state.dropInterval = skillResult.dropInterval;
          // 技能持续后恢复（简化处理：10 秒后恢复）
          setTimeout(() => {
            state.dropInterval = originalInterval;
          }, skillResult.duration || 10000);
        }
      }
    }
    
    state.dropAccumulator += ms;

    if (isOnGround()) {
      startLock();
    }

    while (state.dropAccumulator >= state.dropInterval) {
      state.dropAccumulator -= state.dropInterval;
      if (!stepGravity()) {
        break;
      }
    }

    updateLock(ms);
  }

  function loop(now) {
    const delta = now - lastTime;
    lastTime = now;
    updateByMs(delta);
    renderer.draw(state);
    rafId = requestAnimationFrame(loop);
  }

  function startLoop() {
    stopLoop();
    lastTime = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function gameOver() {
    state.isGameOver = true;
    stopLoop();
    renderer.showGameOver(state);
  }

  function startGame() {
    resetState(state);
    resetPieceSource();
    state.currentPiece = nextPieceFactory();
    state.nextPiece = nextPieceFactory();

    renderer.hideGameOver();
    renderer.updateStats(state);
    renderer.drawNextPiece(state);
    renderer.drawHoldPiece(state);
    renderer.renderItemSlots(state);
    renderer.draw(state);

    startLoop();
  }

  function move(dx) {
    if (collision(state, state.currentPiece, dx, 0)) return false;
    state.currentPiece.x += dx;
    if (state.isLocking) {
      resetLock();
      if (isOnGround()) startLock();
    }
    return true;
  }

  function rotate() {
    // 使用 SRS 旋转系统
    const success = state.currentPiece.tryRotate(state);
    if (success) {
      if (state.isLocking) {
        resetLock();
        if (isOnGround()) startLock();
      }
      return true;
    }
    return false;
  }

  function rotateReverse() {
    const success = state.currentPiece.tryRotateReverse(state);
    if (success) {
      if (state.isLocking) {
        resetLock();
        if (isOnGround()) startLock();
      }
      return true;
    }
    return false;
  }

  function softDrop() {
    if (collision(state, state.currentPiece, 0, 1)) {
      startLock();
      return false;
    }
    state.currentPiece.y++;
    state.score += 1;
    renderer.updateStats(state);
    resetLock();
    if (isOnGround()) startLock();
    return true;
  }

  function hardDrop() {
    while (!collision(state, state.currentPiece, 0, 1)) {
      state.currentPiece.y++;
      state.score += 2;
    }
    renderer.updateStats(state);
    resetLock();
    performLock();
  }

  function holdCurrentPiece() {
    if (!state.canHold) return;
    const currentType = state.currentPiece.type;

    if (state.holdPiece) {
      state.currentPiece = new Piece(state.holdPiece.type);
      state.holdPiece = new Piece(currentType);
    } else {
      state.holdPiece = new Piece(currentType);
      state.currentPiece = state.nextPiece;
      state.nextPiece = nextPieceFactory();
      renderer.drawNextPiece(state);
    }

    state.canHold = false;
    resetLock();
    renderer.drawHoldPiece(state);
  }

  function togglePause() {
    state.isPaused = !state.isPaused;
  }
  
  function pause() {
    isPausedExternally = true;
    stopLoop();
  }
  
  function resume() {
    isPausedExternally = false;
    if (!state.isPaused && !state.isGameOver) {
      startLoop();
    }
  }

  function advanceTime(ms) {
    updateByMs(ms);
    renderer.draw(state);
  }

  function getState() {
    return state;
  }
  
  function setOnLevelComplete(callback) {
    levelCompleteCallback = callback;
  }

  return {
    startGame,
    move,
    rotate,
    rotateReverse,
    softDrop,
    hardDrop,
    holdCurrentPiece,
    togglePause,
    pause,
    resume,
    advanceTime,
    getState,
    setOnLevelComplete,
    render: () => renderer.draw(state)
  };
}