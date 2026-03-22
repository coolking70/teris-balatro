import { LOCK_DELAY } from './constants.js';
import { resetState, createInitialState } from './state.js';
import { Piece, randomPiece, resetSevenBag } from './piece.js';
import { collision, clearLines, placePiece } from './board.js';
import { updateBoss, checkBossDefeated, endBossFight, startBossFight } from './boss.js';
import { playSound } from './audio.js';
import { applyBuildEffects, canClearLineRelaxed } from './build.js';
import { checkTimeStop, saveBoardHistory } from './item.js';

export function createGame({ renderer, nextPieceFactory = randomPiece, resetPieceSource = resetSevenBag, onLevelComplete = null, animationManager = null, onBossSkill = null }) {
  const state = createInitialState();
  let rafId = null;
  let lastTime = 0;
  let frameAccumulator = 0;
  let isPausedExternally = false; // 外部暂停（奖励界面等）
  let levelCompleteCallback = onLevelComplete;
  let bossSkillCallback = onBossSkill;
  const pendingTimeouts = new Set();

  function scheduleTimeout(callback, delay) {
    const timeoutId = setTimeout(() => {
      pendingTimeouts.delete(timeoutId);
      callback();
    }, delay);
    pendingTimeouts.add(timeoutId);
    return timeoutId;
  }

  function clearPendingTimeouts() {
    pendingTimeouts.forEach((timeoutId) => clearTimeout(timeoutId));
    pendingTimeouts.clear();
  }

  function resetLoopTiming() {
    lastTime = 0;
    frameAccumulator = 0;
  }

  function isOnGround() {
    return collision(state, state.currentPiece, 0, 1);
  }

  function clonePiece(piece, { preservePosition = false } = {}) {
    if (!piece) return null;
    const cloned = new Piece(piece.type);
    const rotation = piece.rotation || 0;
    for (let i = 0; i < rotation; i++) {
      cloned.shape = cloned.rotateShape(cloned.shape);
    }
    cloned.rotation = rotation;
    if (preservePosition) {
      cloned.x = piece.x;
      cloned.y = piece.y;
    }
    return cloned;
  }

  function syncHoldState() {
    const holdCapacity = Math.max(1, 1 + (state.extraHoldSlots || 0));
    if (!Array.isArray(state.holdQueue)) {
      state.holdQueue = [];
    }
    if (state.holdQueue.length === 0 && state.holdPiece) {
      state.holdQueue.push(clonePiece(state.holdPiece));
    }
    if (state.holdQueue.length > holdCapacity) {
      state.holdQueue = state.holdQueue.slice(0, holdCapacity);
    }
    state.holdPiece = state.holdQueue[0] || null;
  }

  function getAssemblyCapacity() {
    return Math.max(3, 1 + Math.floor((state.strategyScore || 0) / 5));
  }

  function syncAssemblyState() {
    if (!Array.isArray(state.assembledPieces)) {
      state.assembledPieces = [];
    }
    if (!Array.isArray(state.assemblyQueue)) {
      state.assemblyQueue = [];
    }
  }

  function getPreviewCount() {
    return Math.max(1, 1 + (state.extraPreviewSlots || 0) + (state.extraPreviewCount || 0));
  }

  function syncPreviewState() {
    const targetCount = getPreviewCount();
    if (!Array.isArray(state.previewQueue)) {
      state.previewQueue = [];
    }
    while (state.previewQueue.length < targetCount) {
      state.previewQueue.push(nextPieceFactory());
    }
    if (state.previewQueue.length > targetCount) {
      state.previewQueue = state.previewQueue.slice(0, targetCount);
    }
    state.nextPiece = state.previewQueue[0] || null;
  }

  function takeNextPiece() {
    syncPreviewState();
    const next = state.previewQueue.shift() || nextPieceFactory();
    syncPreviewState();
    return next;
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
    saveBoardHistory(state);
    placePiece(state, state.currentPiece);
    playSound('lock');
    
    const result = clearLines(state, state.currentPiece);
    if (result.linesCleared > 0) {
      renderer.updateStats(state);
      
      // 播放消行音效
      playSound('clear', { lines: result.linesCleared });
      
      // 播放连击音效
      if (state.combo > 0) {
        playSound('combo', { combo: state.combo });
      }
      
      // 播放 B2B 音效
      if (state.btb) {
        playSound('btb');
      }
      
      // 播放 T-Spin 音效
      if (result.tSpinType !== 'none') {
        playSound('tspin');
      }
      
      // 播放 Perfect Clear 音效
      if (result.isPerfectClear) {
        playSound('perfectClear');
      }
      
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

    syncAssemblyState();
    const queuedAssemblyPiece = state.assemblyQueue.shift() || null;
    state.currentPiece = queuedAssemblyPiece || takeNextPiece();
    state.canHold = true;
    resetLock();
    syncHoldState();

    renderer.drawNextPiece(state);
    renderer.drawHoldPiece(state);

    if (collision(state, state.currentPiece)) {
      gameOver();
    }
  }

  function updateLock(ms) {
    if (!state.isLocking) return;
    state.lockElapsed += ms;
    // 应用锁定延迟倍率（Boss技能影响）
    const lockDelayMultiplier = state.lockDelayMultiplier || 1;
    if (state.lockElapsed >= LOCK_DELAY * lockDelayMultiplier) {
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

    if (checkTimeStop(state)) {
      updateLock(ms);
      return;
    }
    
    // 检查重力是否暂停（策略流拼装模式）
    if (state.gravityPaused) {
      resetLock();
      return;
    }
    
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
        playSound('skill');
        // 触发Boss技能回调（用于UI显示）
        if (bossSkillCallback) {
          bossSkillCallback(skillResult);
        }
        // 处理技能效果
        handleBossSkillEffects(skillResult);
      }
    }
    
    // 应用流派效果到重力系统
    // 速攻流：速度倍率影响下落速度
    // 策略流：思考时间倍率影响下落速度
    let adjustedDropInterval = state.dropInterval;
    if (state.buildType === 'speed' && state.buildEffects) {
      const speedEffect = state.buildEffects.speed;
      if (speedEffect) {
        adjustedDropInterval = state.dropInterval / (state.speedMultiplier || 1);
      }
    } else if (state.buildType === 'strategy' && state.buildEffects) {
      const strategyEffect = state.buildEffects.strategy;
      if (strategyEffect) {
        adjustedDropInterval = state.dropInterval / (strategyEffect.speedFactor || 1);
      }
    }
    
    // 应用思考时间修正（策略流）
    let adjustedMs = ms;
    if (state.thinkTimeMultiplier > 1) {
      adjustedMs = ms / state.thinkTimeMultiplier;
    }
    
    state.dropAccumulator += adjustedMs;

    if (isOnGround()) {
      startLock();
    }

    while (state.dropAccumulator >= adjustedDropInterval) {
      state.dropAccumulator -= adjustedDropInterval;
      if (!stepGravity()) {
        break;
      }
    }

    updateLock(ms);
  }

  // 帧率限制配置
  const TARGET_FPS = 60;
  const FRAME_INTERVAL = 1000 / TARGET_FPS;

  function loop(now) {
    const delta = now - lastTime;
    lastTime = now;
    
    // 限制最大delta时间，防止在后台运行后突然跳变
    const clampedDelta = Math.min(delta, 100);
    
    frameAccumulator += clampedDelta;
    
    // 固定时间步长更新
    while (frameAccumulator >= FRAME_INTERVAL) {
      updateByMs(FRAME_INTERVAL);
      frameAccumulator -= FRAME_INTERVAL;
    }
    
    renderer.draw(state);
    rafId = requestAnimationFrame(loop);
  }

  function startLoop() {
    stopLoop();
    resetLoopTiming();
    lastTime = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    resetLoopTiming();
  }

  function gameOver() {
    state.isGameOver = true;
    stopLoop();
    playSound('gameOver');
    renderer.showGameOver(state);
  }

  function startGame() {
    // 确保停止旧的游戏循环
    stopLoop();
    clearPendingTimeouts();
    
    // 完全重置游戏状态
    resetState(state);
    resetPieceSource();
    
    // 重置动画管理器
    if (animationManager) {
      animationManager.reset();
    }
    
    state.previewQueue = [];
    state.holdQueue = [];
    state.assemblyQueue = [];
    syncPreviewState();
    syncHoldState();
    state.currentPiece = takeNextPiece();
    saveBoardHistory(state);

    renderer.hideGameOver();
    renderer.updateStats(state);
    renderer.drawNextPiece(state);
    renderer.drawHoldPiece(state);
    renderer.renderItemSlots(state);
    renderer.renderJokerSlots(state);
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
    state.score += 1 * (state.scoreMultiplier || 1);
    renderer.updateStats(state);
    resetLock();
    if (isOnGround()) startLock();
    return true;
  }

  function hardDrop() {
    if (state.assemblyMode) {
      deployAssemblySequence(true);
      return;
    }

    while (!collision(state, state.currentPiece, 0, 1)) {
      state.currentPiece.y++;
      state.score += (2 * (state.hardDropMultiplier || 1)) + (state.hardDropBonus || 0);
    }
    renderer.updateStats(state);
    resetLock();
    performLock();
  }

  function holdCurrentPiece() {
    if (!state.canHold || state.holdLocked) return;
    if (state.assemblyMode) {
      storeCurrentPieceForAssembly();
      return;
    }

    syncHoldState();
    const holdCapacity = Math.max(1, 1 + (state.extraHoldSlots || 0));
    const currentHoldPiece = clonePiece(state.currentPiece);

    if (state.holdQueue.length >= holdCapacity && state.holdQueue.length > 0) {
      const swapPiece = state.holdQueue.shift();
      state.currentPiece = clonePiece(swapPiece);
      state.holdQueue.push(currentHoldPiece);
    } else {
      state.holdQueue.push(currentHoldPiece);
      state.currentPiece = takeNextPiece();
      renderer.drawNextPiece(state);
    }

    state.canHold = false;
    resetLock();
    syncHoldState();
    renderer.drawHoldPiece(state);
  }

  function storeCurrentPieceForAssembly() {
    if (!state.assemblyMode || !state.currentPiece) return false;

    syncAssemblyState();
    if (state.assembledPieces.length >= getAssemblyCapacity()) {
      return false;
    }

    state.assembledPieces.push(clonePiece(state.currentPiece, { preservePosition: true }));

    if (state.assembledPieces.length >= getAssemblyCapacity()) {
      return deployAssemblySequence(false);
    }

    state.currentPiece = takeNextPiece();
    state.canHold = true;
    resetLock();
    syncHoldState();
    renderer.drawNextPiece(state);
    renderer.drawHoldPiece(state);
    return true;
  }

  function deployAssemblySequence(includeCurrentPiece = true) {
    if (!state.assemblyMode) return false;

    syncAssemblyState();
    if (includeCurrentPiece && state.currentPiece && state.assembledPieces.length < getAssemblyCapacity()) {
      state.assembledPieces.push(clonePiece(state.currentPiece, { preservePosition: true }));
    }

    if (state.assembledPieces.length === 0) {
      return false;
    }

    state.assemblyQueue = state.assembledPieces.map((piece) => clonePiece(piece, { preservePosition: true }));
    state.assembledPieces = [];
    state.assemblyMode = false;
    state.gravityPaused = false;
    state.currentPiece = state.assemblyQueue.shift() || takeNextPiece();
    state.canHold = true;
    resetLock();
    syncHoldState();
    renderer.drawNextPiece(state);
    renderer.drawHoldPiece(state);
    renderer.updateStats(state);
    return true;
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

  function refreshDerivedState() {
    syncPreviewState();
    syncHoldState();
    syncAssemblyState();
    renderer.updateStats(state);
    renderer.drawNextPiece(state);
    renderer.drawHoldPiece(state);
  }

  function getState() {
    return state;
  }
  
  function setOnLevelComplete(callback) {
    levelCompleteCallback = callback;
  }

  /**
   * 处理Boss技能效果
   */
  function handleBossSkillEffects(skillResult) {
    if (!skillResult) return;

    // 处理下落速度变化
    if (skillResult.dropInterval) {
      const originalInterval = state.dropInterval;
      state.dropInterval = skillResult.dropInterval;
      // 技能持续后恢复
      scheduleTimeout(() => {
        state.dropInterval = originalInterval;
      }, skillResult.duration || 10000);
    }

    // 处理传送效果
    if (skillResult.teleportX !== undefined && state.currentPiece) {
      state.currentPiece.x = skillResult.teleportX;
    }

    // 处理震动效果（随机移动）
    if (skillResult.dx !== undefined && state.currentPiece) {
      const newX = state.currentPiece.x + skillResult.dx;
      if (newX >= 0 && newX < 10 - state.currentPiece.shape[0].length) {
        state.currentPiece.x = newX;
      }
    }

    // 处理时间冻结（暂停当前方块）
    if (skillResult.freezePiece) {
      state.isPaused = true;
      scheduleTimeout(() => {
        state.isPaused = false;
      }, skillResult.duration || 5000);
    }

    // 处理锁定延迟变化
    if (skillResult.lockDelayMultiplier) {
      // 锁定延迟在 updateLock 中使用，这里可以添加状态标记
      state.lockDelayMultiplier = skillResult.lockDelayMultiplier;
      scheduleTimeout(() => {
        state.lockDelayMultiplier = 1;
      }, skillResult.duration || 8000);
    }

    // 处理下一个方块变化
    if (skillResult.changeNextPiece) {
      syncPreviewState();
      state.previewQueue[0] = nextPieceFactory();
      syncPreviewState();
      renderer.drawNextPiece(state);
    }

    if (skillResult.previewBlocked) {
      state.previewBlocked = true;
      renderer.drawNextPiece(state);
      scheduleTimeout(() => {
        state.previewBlocked = false;
        renderer.drawNextPiece(state);
      }, skillResult.duration || 12000);
    }

    if (skillResult.lockDelay) {
      const originalDelayMultiplier = state.lockDelayMultiplier || 1;
      state.lockDelayMultiplier = skillResult.lockDelay / LOCK_DELAY;
      scheduleTimeout(() => {
        state.lockDelayMultiplier = originalDelayMultiplier;
      }, skillResult.duration || 8000);
    }

    if (skillResult.duration && skillResult.name === 'holdLock') {
      scheduleTimeout(() => {
        state.holdLocked = false;
      }, skillResult.duration);
    }

    if (skillResult.rushMode) {
      scheduleTimeout(() => {
        state.rushMode = false;
      }, skillResult.duration);
    }

    if (skillResult.shiftGravity) {
      scheduleTimeout(() => {
        state.shiftGravity = false;
      }, skillResult.duration);
    }

    if (skillResult.name === 'holdLock') {
      state.holdLocked = true;
    }

    if (skillResult.name === 'rushMode') {
      state.rushMode = true;
    }

    if (skillResult.name === 'gravityShift') {
      state.shiftGravity = true;
      renderer.drawNextPiece(state);
    }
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
    refreshDerivedState,
    getState,
    setOnLevelComplete,
    render: () => renderer.draw(state),
    destroy: () => {
      stopLoop();
      clearPendingTimeouts();
      isPausedExternally = true;
      state.isPaused = false;
      state.currentPiece = null;
    }
  };
}
