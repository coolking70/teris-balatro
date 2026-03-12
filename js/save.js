// 存档系统模块
// 使用 localStorage 保存和恢复游戏进度

const SAVE_KEY = 'tetris_roguelike_save';
const SAVE_VERSION = 1;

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
      maxJokerSlots: state.maxJokerSlots
    },
    jokers: state.jokers.map(j => ({
      id: j.id,
      name: j.name,
      rarity: j.rarity
    })),
    items: state.items ? state.items.map(i => ({
      id: i.id,
      name: i.name,
      type: i.type
    })) : [],
    board: state.board,
    currentPiece: state.currentPiece ? {
      type: state.currentPiece.type,
      x: state.currentPiece.x,
      y: state.currentPiece.y
    } : null,
    nextPiece: state.nextPiece ? {
      type: state.nextPiece.type
    } : null,
    holdPiece: state.holdPiece ? {
      type: state.holdPiece.type
    } : null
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
export function loadGame(state, PieceClass, ITEM_DEFS, createJokerFn) {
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
      state.maxJokerSlots = saveData.run.maxJokerSlots;
    }
    
    // 恢复小丑卡
    if (saveData.jokers && Array.isArray(saveData.jokers) && createJokerFn) {
      state.jokers = saveData.jokers.map(j => createJokerFn(j.id));
    }
    
    // 恢复道具
    if (saveData.items && Array.isArray(saveData.items) && ITEM_DEFS) {
      state.items = saveData.items.map(i => ({
        ...ITEM_DEFS[i.id],
        instanceId: `${i.id}_loaded_${Date.now()}`
      }));
    }
    
    // 恢复棋盘
    if (saveData.board) {
      state.board = saveData.board;
    }
    
    // 恢复当前方块
    if (saveData.currentPiece && PieceClass) {
      state.currentPiece = new PieceClass(saveData.currentPiece.type);
      state.currentPiece.x = saveData.currentPiece.x;
      state.currentPiece.y = saveData.currentPiece.y;
    }
    
    // 恢复下一个方块
    if (saveData.nextPiece && PieceClass) {
      state.nextPiece = new PieceClass(saveData.nextPiece.type);
    }
    
    // 恢复暂留方块
    if (saveData.holdPiece && PieceClass) {
      state.holdPiece = new PieceClass(saveData.holdPiece.type);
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