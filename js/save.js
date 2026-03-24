// 存档系统模块
// 使用 localStorage 保存和恢复游戏进度

const SAVE_KEY = 'tetris_roguelike_save';
const SAVE_VERSION = 1;

function serializePiece(piece) {
  if (!piece) return null;
  return {
    type: piece.type,
    x: piece.x,
    y: piece.y,
    rotation: piece.rotation || 0
  };
}

function serializePieceList(pieces) {
  if (!Array.isArray(pieces)) return [];
  return pieces.map((piece) => serializePiece(piece)).filter(Boolean);
}

function restorePiece(savedPiece, PieceClass) {
  if (!savedPiece || !PieceClass) return null;

  const piece = new PieceClass(savedPiece.type);
  const rotation = savedPiece.rotation || 0;

  for (let i = 0; i < rotation; i++) {
    if (typeof piece.rotateShape === 'function') {
      piece.shape = piece.rotateShape(piece.shape);
    }
  }

  piece.rotation = rotation;
  piece.x = savedPiece.x;
  piece.y = savedPiece.y;
  return piece;
}

/**
 * 保存游戏状态
 */
export function saveGame(state) {
  const saveData = {
    version: SAVE_VERSION,
    timestamp: Date.now(),
    run: {
      score: state.score,
      lines: state.lines,
      level: state.level,
      lives: state.lives,
      gold: state.gold,
      runDepth: state.runDepth,
      levelTarget: state.levelTarget,
      combo: state.combo,
      btb: state.btb,
      maxResonanceSlots: state.maxResonanceSlots,
      buildType: state.buildType,
      speedScore: state.speedScore,
      strategyScore: state.strategyScore,
      speedMultiplier: state.speedMultiplier,
      thinkTimeMultiplier: state.thinkTimeMultiplier,
      extraPreviewSlots: state.extraPreviewSlots,
      extraHoldSlots: state.extraHoldSlots,
      relaxedClear: state.relaxedClear,
      scoreMultiplier: state.scoreMultiplier,
      hardDropBonus: state.hardDropBonus,
      hardDropMultiplier: state.hardDropMultiplier,
      lockDelayMultiplier: state.lockDelayMultiplier,
      comboEngineBonus: state.comboEngineBonus,
      synthesisCores: state.synthesisCores || 0,
      energyShards: state.energyShards || 0,
      enhancementEssences: state.enhancementEssences || 0
    },
    echoes: state.echoes.map(j => ({
      id: j.id,
      level: j.level || 1
    })),
    items: state.items ? state.items.map(i => ({
      id: i.id,
      count: i.count || 1
    })) : [],
    board: state.board,
    currentPiece: serializePiece(state.currentPiece),
    nextPiece: serializePiece(state.nextPiece),
    holdPiece: serializePiece(state.holdPiece),
    holdQueue: serializePieceList(state.holdQueue),
    previewQueue: serializePieceList(state.previewQueue),
    assembledPieces: serializePieceList(state.assembledPieces),
    assemblyQueue: serializePieceList(state.assemblyQueue)
  };
  
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    return { success: true, message: '游戏已保存' };
  } catch (e) {
    console.error('Save failed:', e);
    return { success: false, message: '保存失败：' + e.message };
  }
}

/**
 * 加载游戏状态（简化版 - 仅恢复数值状态）
 */
export function loadGame(state, PieceClass, ITEM_DEFS, createEchoFn) {
  try {
    const saved = localStorage.getItem(SAVE_KEY);
    if (!saved) {
      return { success: false, message: '没有存档' };
    }
    
    const saveData = JSON.parse(saved);
    
    // 验证版本
    if (saveData.version !== SAVE_VERSION) {
      return { success: false, message: '存档版本不兼容' };
    }
    
    // 恢复 run 状态
    if (saveData.run) {
      state.score = saveData.run.score;
      state.lines = saveData.run.lines;
      state.level = saveData.run.level;
      state.lives = saveData.run.lives;
      state.gold = saveData.run.gold;
      state.runDepth = saveData.run.runDepth;
      state.levelTarget = saveData.run.levelTarget;
      state.combo = saveData.run.combo;
      state.btb = saveData.run.btb;
      state.maxResonanceSlots = saveData.run.maxResonanceSlots;
      state.buildType = saveData.run.buildType || 'balanced';
      state.speedScore = saveData.run.speedScore || 0;
      state.strategyScore = saveData.run.strategyScore || 0;
      state.speedMultiplier = saveData.run.speedMultiplier || 1;
      state.thinkTimeMultiplier = saveData.run.thinkTimeMultiplier || 1;
      state.extraPreviewSlots = saveData.run.extraPreviewSlots || 0;
      state.extraHoldSlots = saveData.run.extraHoldSlots || 0;
      state.relaxedClear = saveData.run.relaxedClear || 0;
      state.scoreMultiplier = saveData.run.scoreMultiplier || 1;
      state.hardDropBonus = saveData.run.hardDropBonus || 0;
      state.hardDropMultiplier = saveData.run.hardDropMultiplier || 1;
      state.lockDelayMultiplier = saveData.run.lockDelayMultiplier || 1;
      state.comboEngineBonus = saveData.run.comboEngineBonus || 0;
      state.synthesisCores = saveData.run.synthesisCores || 0;
      state.energyShards = saveData.run.energyShards || 0;
      state.enhancementEssences = saveData.run.enhancementEssences || 0;
    }
    
    // 恢复回响
    if (saveData.echoes && Array.isArray(saveData.echoes) && createEchoFn) {
      state.echoes = saveData.echoes.map(j => createEchoFn(j.id, j.level || 1)).filter(Boolean);
    }
    
    // 恢复道具
    if (saveData.items && Array.isArray(saveData.items) && ITEM_DEFS) {
      state.items = saveData.items.map(i => ({
        ...ITEM_DEFS[i.id],
        instanceId: `${i.id}_loaded_${Date.now()}_${Math.random()}`,
        count: i.count || 1
      })).filter(item => item && item.id);
    }
    
    // 恢复棋盘
    if (saveData.board) {
      state.board = saveData.board;
    }
    
    // 恢复当前方块
    if (saveData.currentPiece && PieceClass) {
      state.currentPiece = restorePiece(saveData.currentPiece, PieceClass);
    }
    
    // 恢复下一个方块
    if (saveData.nextPiece && PieceClass) {
      state.nextPiece = restorePiece(saveData.nextPiece, PieceClass);
    }
    
    // 恢复暂留方块
    if (saveData.holdPiece && PieceClass) {
      state.holdPiece = restorePiece(saveData.holdPiece, PieceClass);
    }

    if (Array.isArray(saveData.holdQueue) && PieceClass) {
      state.holdQueue = saveData.holdQueue.map((piece) => restorePiece(piece, PieceClass)).filter(Boolean);
      state.holdPiece = state.holdQueue[0] || state.holdPiece;
    }

    if (Array.isArray(saveData.previewQueue) && PieceClass) {
      state.previewQueue = saveData.previewQueue.map((piece) => restorePiece(piece, PieceClass)).filter(Boolean);
      state.nextPiece = state.previewQueue[0] || state.nextPiece;
    }

    if (Array.isArray(saveData.assembledPieces) && PieceClass) {
      state.assembledPieces = saveData.assembledPieces.map((piece) => restorePiece(piece, PieceClass)).filter(Boolean);
    }

    if (Array.isArray(saveData.assemblyQueue) && PieceClass) {
      state.assemblyQueue = saveData.assemblyQueue.map((piece) => restorePiece(piece, PieceClass)).filter(Boolean);
    }
    
    return { success: true, message: '游戏已加载', saveData };
  } catch (e) {
    console.error('Load failed:', e);
    return { success: false, message: '加载失败：' + e.message };
  }
}

/**
 * 删除存档
 */
export function deleteSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
    return { success: true, message: '存档已删除' };
  } catch (e) {
    console.error('Delete failed:', e);
    return { success: false, message: '删除失败：' + e.message };
  }
}

/**
 * 检查是否有存档
 */
export function hasSave() {
  return localStorage.getItem(SAVE_KEY) !== null;
}

/**
 * 获取存档信息（不加载具体内容）
 */
export function getSaveInfo() {
  try {
    const saved = localStorage.getItem(SAVE_KEY);
    if (!saved) return null;
    
    const saveData = JSON.parse(saved);
    return {
      version: saveData.version,
      timestamp: saveData.timestamp,
      runDepth: saveData.run?.runDepth,
      score: saveData.run?.score,
      lives: saveData.run?.lives,
      gold: saveData.run?.gold
    };
  } catch (e) {
    return null;
  }
}

// 自动保存（每 30 秒）
let autoSaveInterval = null;

export function startAutoSave(getState) {
  stopAutoSave();
  autoSaveInterval = setInterval(() => {
    const state = getState();
    if (state && !state.isGameOver) {
      saveGame(state);
    }
  }, 30000); // 30 秒
}

export function stopAutoSave() {
  if (autoSaveInterval) {
    clearInterval(autoSaveInterval);
    autoSaveInterval = null;
  }
}

export default {
  saveGame,
  loadGame,
  deleteSave,
  hasSave,
  getSaveInfo,
  startAutoSave,
  stopAutoSave
};
