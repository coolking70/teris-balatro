import { COLS, ROWS } from './constants.js';
import { createRenderer } from './render.js';
import { createGame } from './game.js';
import { Piece } from './piece.js';
import { SHAPE_NAMES } from './constants.js';
import { attachInputHandlers } from './input.js';
import { getGhostY } from './board.js';
import { createRunManager } from './runManager.js';
import { useItem, createItem } from './item.js';
import { createAnimationManager } from './animation.js';
import { calculateEchoEffect } from './echo/index.js';
import { 
  initAudio, 
  playSound, 
  setMasterVolume, 
  setBGMVolume, 
  setAudioPreset,
  playBGM,
  stopBGM,
  AUDIO_CONFIG
} from './audio.js';
import { getBossList, getBossSkill, BOSS_TYPES, startBossFight } from './boss.js';
import { loadGame, hasSave } from './save.js';
import { initPanelManager } from './panelManager.js';

// 初始化音频系统
initAudio();
// 启动背景音乐
playBGM();

// DOM 元素
const startMenu = document.getElementById('startMenu');
const gameContainer = document.getElementById('gameContainer');
const bossSelectScreen = document.getElementById('bossSelectScreen');
const bossPanel = document.getElementById('bossPanel');
const bossSkillEffect = document.getElementById('bossSkillEffect');
let bossSkillEffectTimeout = null;

// Canvas 元素
const canvas = document.getElementById('gameCanvas');
const nextCanvas = document.getElementById('nextCanvas');
const holdCanvas = document.getElementById('holdCanvas');

// 创建渲染器和动画管理器
const renderer = createRenderer({ canvas, nextCanvas, holdCanvas });
const animationManager = createAnimationManager({ canvas });

// 游戏状态
let game = null;
let runManager = null;
let currentGameMode = 'normal'; // 'normal' | 'boss_challenge'
let detachInputHandlers = null;

// 设置
const settings = {
  volume: 50,
  difficulty: 'normal', // test, novice, normal, hard
  difficultyMultiplier: 1
};

// 难度系数
const DIFFICULTY_MULTIPLIERS = {
  test: 0.1,
  novice: 0.5,
  normal: 1,
  hard: 2
};

// ==================== 菜单系统 ====================

function initMenu() {
  // 新游戏按钮
  document.getElementById('newGameBtn').addEventListener('click', () => {
    playSound('click');
    startNewGame();
  });

  // 读取存档按钮
  document.getElementById('loadGameBtn').addEventListener('click', () => {
    playSound('click');
    loadSavedGame();
  });

  // Boss挑战按钮
  document.getElementById('bossChallengeBtn').addEventListener('click', () => {
    playSound('click');
    showBossSelectScreen();
  });

  // 设置按钮
  document.getElementById('settingsBtn').addEventListener('click', () => {
    playSound('click');
    showSettingsScreen();
  });

  // 返回菜单按钮
  document.getElementById('backToMenuBtn').addEventListener('click', () => {
    playSound('click');
    hideBossSelectScreen();
  });

  // 从设置返回按钮
  document.getElementById('backFromSettingsBtn').addEventListener('click', () => {
    playSound('click');
    hideSettingsScreen();
  });

  // 暂停按钮
  document.getElementById('pauseBtn').addEventListener('click', () => {
    if (game) {
      game.togglePause();
    }
  });

  // 退出按钮
  document.getElementById('quitBtn').addEventListener('click', () => {
    playSound('click');
    quitToMenu();
  });

  // 重新开始按钮
  document.getElementById('restartBtn').addEventListener('click', () => {
    playSound('click');
    if (currentGameMode === 'boss_challenge') {
      // Boss挑战模式直接返回菜单
      quitToMenu();
    } else {
      game.startGame();
      document.getElementById('gameOver').style.display = 'none';
    }
  });

  // 返回菜单按钮（游戏结束界面）
  document.getElementById('menuBtn').addEventListener('click', () => {
    playSound('click');
    quitToMenu();
  });

  // 初始化设置界面
  initSettings();
}

// ==================== 设置系统 ====================

function initSettings() {
  // 主音量滑块
  const volumeSlider = document.getElementById('volumeSlider');
  const volumeValue = document.getElementById('volumeValue');
  
  volumeSlider.addEventListener('input', (e) => {
    const value = parseInt(e.target.value);
    settings.volume = value;
    volumeValue.textContent = `${value}%`;
    // 设置主音量
    setMasterVolume(value / 100);
  });

  // 背景音乐音量滑块
  const bgmSlider = document.getElementById('bgmSlider');
  const bgmValue = document.getElementById('bgmValue');
  
  bgmSlider.addEventListener('input', (e) => {
    const value = parseInt(e.target.value);
    settings.bgmVolume = value;
    bgmValue.textContent = `${value}%`;
    // 设置背景音乐音量
    setBGMVolume(value / 100);
  });

  // 音效音量滑块
  const sfxSlider = document.getElementById('sfxSlider');
  const sfxValue = document.getElementById('sfxValue');
  
  sfxSlider.addEventListener('input', (e) => {
    const value = parseInt(e.target.value);
    settings.sfxVolume = value;
    sfxValue.textContent = `${value}%`;
    // 设置音效音量（通过调整主音量相对值）
    AUDIO_CONFIG.masterVolume = value / 100;
  });

  // 音效预设按钮
  const presetBtns = document.querySelectorAll('.preset-btn');
  presetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      playSound('click');
      
      // 移除所有active类
      presetBtns.forEach(b => b.classList.remove('active'));
      // 添加active类到当前按钮
      btn.classList.add('active');
      
      // 更新音效预设
      const preset = btn.dataset.preset;
      setAudioPreset(preset);
      
      console.log(`音效预设设置为: ${preset}`);
    });
  });

  // 难度选择按钮
  const difficultyBtns = document.querySelectorAll('.difficulty-btn');
  difficultyBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      playSound('click');
      
      // 移除所有active类
      difficultyBtns.forEach(b => b.classList.remove('active'));
      // 添加active类到当前按钮
      btn.classList.add('active');
      
      // 更新设置
      const difficulty = btn.dataset.difficulty;
      settings.difficulty = difficulty;
      settings.difficultyMultiplier = DIFFICULTY_MULTIPLIERS[difficulty];
      
      console.log(`难度设置为: ${difficulty}, 倍率: ${settings.difficultyMultiplier}`);
    });
  });
}

function showSettingsScreen() {
  document.getElementById('startMenu').style.display = 'none';
  document.getElementById('settingsScreen').style.display = 'flex';
  
  // 更新UI显示当前设置
  document.getElementById('volumeSlider').value = settings.volume;
  document.getElementById('volumeValue').textContent = `${settings.volume}%`;
  
  // 更新背景音乐音量
  document.getElementById('bgmSlider').value = settings.bgmVolume || 30;
  document.getElementById('bgmValue').textContent = `${settings.bgmVolume || 30}%`;
  
  // 更新音效音量
  document.getElementById('sfxSlider').value = settings.sfxVolume || 70;
  document.getElementById('sfxValue').textContent = `${settings.sfxVolume || 70}%`;
  
  // 更新音效预设按钮状态
  const currentPreset = AUDIO_CONFIG.preset || 'modern';
  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.preset === currentPreset);
  });
  
  // 更新难度按钮状态
  document.querySelectorAll('.difficulty-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.difficulty === settings.difficulty);
  });
}

function hideSettingsScreen() {
  document.getElementById('settingsScreen').style.display = 'none';
  document.getElementById('startMenu').style.display = 'flex';
}

// 获取难度倍率
export function getDifficultyMultiplier() {
  return settings.difficultyMultiplier;
}

function showMenu() {
  startMenu.style.display = 'flex';
  gameContainer.style.display = 'none';
  bossSelectScreen.style.display = 'none';
  bossPanel.style.display = 'none';
}

function resetGameViewScroll() {
  gameContainer.scrollTop = 0;
  gameContainer.scrollLeft = 0;
  window.scrollTo(0, 0);
}

function hideMenu() {
  startMenu.style.display = 'none';
  gameContainer.style.display = 'flex';
  resetGameViewScroll();
}

function showBossSelectScreen() {
  startMenu.style.display = 'none';
  bossSelectScreen.style.display = 'flex';
  renderBossList();
}

function hideBossSelectScreen() {
  bossSelectScreen.style.display = 'none';
  startMenu.style.display = 'flex';
}

function renderBossList() {
  const bossListEl = document.getElementById('bossList');
  const bosses = getBossList();

  bossListEl.innerHTML = '';

  // 添加标题说明
  const titleInfo = document.createElement('div');
  titleInfo.className = 'boss-list-info';
  titleInfo.innerHTML = `
    <p>💡 提示：在普通游戏中，Boss会根据你的流派自动匹配</p>
    <p>⚡ 速攻流玩家将面对极速者 | 🧠 策略流玩家将面对策略大师</p>
  `;
  bossListEl.appendChild(titleInfo);

  bosses.forEach(boss => {
    const difficulty = getBossDifficulty(boss.id);
    const buildType = getBossBuildType(boss.id);
    const buildTag = buildType ? `
      <span class="boss-build-tag ${buildType}">
        ${buildType === 'speed' ? '⚡ 速攻流专属' : '🧠 策略流专属'}
      </span>
    ` : '';
    
    const card = document.createElement('div');
    card.className = `boss-card ${boss.id} ${buildType ? 'build-boss' : ''}`;
    card.innerHTML = `
      <div class="boss-card-header">
        <div class="boss-card-icon">${getBossIcon(boss.id)}</div>
        <div class="boss-card-info">
          <div class="boss-card-name">${boss.name}</div>
          <div class="boss-card-meta">
            <span class="boss-difficulty">${difficulty.stars} ${difficulty.level}</span>
            <span class="boss-hp">HP: ${boss.hp}</span>
          </div>
        </div>
      </div>
      ${buildTag}
      <div class="boss-card-desc">${boss.description}</div>
      <div class="boss-card-skills">
        ${getBossSkills(boss.id).map(skill => `<span class="boss-skill-tag">${skill}</span>`).join('')}
      </div>
    `;
    card.addEventListener('click', () => startBossChallenge(boss.id));
    bossListEl.appendChild(card);
  });
}

function getBossIcon(bossId) {
  const icons = {
    golem: '🗿',
    chronomancer: '⏰',
    warper: '🌀',
    devourer: '👹',
    speedster: '⚡',
    strategist: '🧠'
  };
  return icons[bossId] || '👾';
}

function getBossSkills(bossId) {
  const skills = {
    golem: ['岩石打击', '重力场', '震动', '时间扭曲'],
    chronomancer: ['时间冻结', '时间加速', '回溯', '悖论'],
    warper: ['传送', '镜像', '收缩', '重力转移'],
    devourer: ['吞噬', '再生', '饥饿', '腐蚀'],
    speedster: ['极限速度', '连击破坏', '速度吸取', '冲刺模式'],
    strategist: ['预览封锁', '暂留锁定', '思考限制', '模式干扰']
  };
  return skills[bossId] || [];
}

function getBossDifficulty(bossId) {
  const difficulties = {
    golem: { level: '普通', stars: '⭐⭐' },
    chronomancer: { level: '困难', stars: '⭐⭐⭐' },
    warper: { level: '困难', stars: '⭐⭐⭐' },
    devourer: { level: '普通', stars: '⭐⭐' },
    speedster: { level: '极难', stars: '⭐⭐⭐⭐' },
    strategist: { level: '极难', stars: '⭐⭐⭐⭐' }
  };
  return difficulties[bossId] || { level: '未知', stars: '?' };
}

function getBossBuildType(bossId) {
  const buildTypes = {
    speedster: 'speed',
    strategist: 'strategy'
  };
  return buildTypes[bossId] || null;
}

// ==================== 游戏启动 ====================

function startNewGame() {
  currentGameMode = 'normal';
  hideMenu();
  initGame();
  game.startGame();
}

function loadSavedGame() {
  if (!hasSave()) {
    alert('没有找到存档！');
    return;
  }

  currentGameMode = 'normal';
  hideMenu();
  initGame();

  // 加载存档
  const saveData = loadGame();
  if (saveData) {
    const state = game.getState();
    Object.assign(state, saveData);
    game.render();
  }
}

function startBossChallenge(bossType) {
  currentGameMode = 'boss_challenge';
  
  // 隐藏所有菜单，直接显示游戏
  startMenu.style.display = 'none';
  bossSelectScreen.style.display = 'none';
  gameContainer.style.display = 'flex';
  resetGameViewScroll();
  
  initGame();

  // 先启动游戏（这会重置状态）
  game.startGame();
  
  // 然后再设置Boss战状态
  const state = game.getState();
  state.runDepth = 4; // Boss关

  // 启动Boss战
  const bossResult = startBossFight(state, bossType);
  state.boss = bossResult.boss;

  // 显示Boss面板
  showBossPanel(state.boss);
  
  console.log('Boss战开始:', bossResult.message);
}

function destroyCurrentSession() {
  stopBossPanelUpdate();

  if (detachInputHandlers) {
    detachInputHandlers();
    detachInputHandlers = null;
  }

  if (game) {
    game.destroy?.();
    game = null;
  }

  if (animationManager) {
    animationManager.reset();
  }

  runManager = null;
  hideBossPanel();
  bossSkillEffect.style.display = 'none';
}

function quitToMenu() {
  destroyCurrentSession();
  currentGameMode = 'normal';
  showMenu();
}

// ==================== Boss战UI ====================

function showBossPanel(boss) {
  bossPanel.style.display = 'block';
  updateBossPanel(boss);
}

function hideBossPanel() {
  bossPanel.style.display = 'none';
}

function updateBossPanel(boss) {
  if (!boss || !boss.isActive) {
    hideBossPanel();
    return;
  }

  document.getElementById('bossName').textContent = boss.name;
  document.getElementById('bossName').style.color = boss.theme || '#e74c3c';

  const hpPercent = (boss.hp / boss.maxHp) * 100;
  document.getElementById('bossHpFill').style.width = `${hpPercent}%`;
  document.getElementById('bossHpText').textContent = `${boss.hp} / ${boss.maxHp}`;
}

function showBossSkillEffect(skillResult) {
  if (!skillResult) return;

  const icons = {
    rockStrike: '🪨',
    gravityField: '⬇️',
    quake: '〰️',
    timeWarp: '⏳',
    timeFreeze: '❄️',
    timeAccelerate: '⚡',
    rewind: '⏪',
    paradox: '🔀',
    teleport: '✨',
    mirror: '🪞',
    shrink: '📏',
    gravityShift: '🔄',
    devour: '🍽️',
    regenerate: '❤️',
    hunger: '😈',
    corruption: '☠️',
    // 极速者技能
    extremeSpeed: '💨',
    comboBreaker: '💥',
    speedDrain: '🧲',
    rushMode: '🏃',
    // 策略大师技能
    previewBlock: '🚫',
    holdLock: '🔒',
    thinkLimit: '⏱️',
    patternDisrupt: '🔄'
  };

  document.getElementById('skillIcon').textContent = icons[skillResult.name] || '⚡';
  document.getElementById('skillText').textContent = skillResult.message || 'Boss技能发动！';

  if (bossSkillEffectTimeout) {
    clearTimeout(bossSkillEffectTimeout);
    bossSkillEffectTimeout = null;
  }

  bossSkillEffect.style.display = 'block';

  // 更短地显示，减少遮挡
  bossSkillEffectTimeout = setTimeout(() => {
    bossSkillEffect.style.display = 'none';
    bossSkillEffectTimeout = null;
  }, 1600);
}

// ==================== 游戏初始化 ====================

function initGame() {
  destroyCurrentSession();

  // 初始化浮动面板管理器
  initPanelManager();

  // 创建新游戏
  game = createGame({
    renderer,
    animationManager,
    onLevelComplete: handleLevelComplete,
    onBossSkill: handleBossSkill,
    onDeath: (state) => {
      if (state.isGameOver) {
        // 生命耗尽，显示最终游戏结束界面
        renderer.showGameOver(state);
      } else if (runManager) {
        // 还有生命，显示失败/重试界面
        runManager.showLevelFail(state);
      }
    }
  });

  // 创建关卡管理器
  runManager = createRunManager(game, renderer);

  // 绑定输入
  detachInputHandlers = attachInputHandlers({
    getState: () => game?.getState() || {},
    shouldBlockInput: () => runManager?.isModalOpen?.() || game?.getState()?.bossFrozen || false,
    onMoveLeft: () => { if (game) { game.move(-1); game.render(); } },
    onMoveRight: () => { if (game) { game.move(1); game.render(); } },
    onSoftDrop: () => { if (game) { game.softDrop(); game.render(); } },
    onRotate: () => { if (game) { game.rotate(); game.render(); } },
    onRotateReverse: () => { if (game) { game.rotateReverse(); game.render(); } },
    onHardDrop: () => { if (game) { game.hardDrop(); game.render(); } },
    onHold: () => { if (game) { game.holdCurrentPiece(); game.render(); } },
    onTogglePause: () => { if (game) { game.togglePause(); } },
    onUseItem: handleUseItem
  });

  // 初始渲染
  renderer.drawBoard(game.getState());
  renderer.drawNextPiece(game.getState());
  renderer.drawHoldPiece(game.getState());
  renderer.renderResonanceSlots(game.getState());

  // 启动Boss面板同步更新
  startBossPanelUpdate();
}

function handleLevelComplete(state) {
  game.pause();
  
  // 触发关卡结束的回响特效（由于游戏本身暂停，在这里触动最安全）
  if (state.echoes) {
    const echoEffect = calculateEchoEffect(state.echoes, {}, state.level, state, 'levelEnd');
    if (echoEffect.gold > 0) {
      state.gold += echoEffect.gold;
      renderer.updateStats(state);
      
      // 播放结算金币飞行动画 (贪欲结晶等)
      if (echoEffect.coords && animationManager) {
        if (typeof animationManager.playGoldFlight === 'function') {
          animationManager.playGoldFlight(echoEffect.coords, echoEffect.gold);
        }
      }
    }
  }

  runManager.showRewardScreen(state);
}

function handleBossSkill(skillResult) {
  showBossSkillEffect(skillResult);
}

function handleUseItem(itemIndex) {
  const state = game.getState();

  if (!state.items || itemIndex >= state.items.length) {
    return;
  }

  const item = state.items[itemIndex];
  if (!item) {
    return;
  }

  const result = useItem(state, itemIndex);

  if (result.success) {
    game.refreshDerivedState?.();
    renderer.animateItemUse(itemIndex);
    renderer.showItemEffectToast(result.message, item.description || '');
    renderer.renderItemSlots(state);
    renderer.renderResonanceSlots(state);
    game.render();
  } else {
    renderer.showItemEffectToast('使用失败', result.message);
  }
}

// ==================== 游戏循环更新 ====================

// 重写游戏循环以支持Boss面板更新
const originalUpdateByMs = createGame.prototype?.updateByMs;

// 定期更新Boss面板
let bossPanelInterval = null;

function startBossPanelUpdate() {
  if (bossPanelInterval) {
    clearInterval(bossPanelInterval);
  }
  bossPanelInterval = setInterval(() => {
    if (game) {
      const state = game.getState();
      if (state.boss && state.boss.isActive) {
        // 同步Boss HP与剩余分数需求
        const remainingHp = Math.max(0, state.levelTarget - state.score);
        state.boss.hp = remainingHp;
        updateBossPanel(state.boss);
      }
    }
  }, 100);
}

function stopBossPanelUpdate() {
  if (bossPanelInterval) {
    clearInterval(bossPanelInterval);
    bossPanelInterval = null;
  }
}

// ==================== 导出API ====================

function collectLockedCells(board) {
  const cells = [];
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      if (board[r][c]) {
        cells.push({ x: c, y: r, color: board[r][c] });
      }
    }
  }
  return cells;
}

window.render_game_to_text = () => {
  if (!game) return JSON.stringify({ mode: 'not_started' });

  const state = game.getState();
  const current = state.currentPiece;
  const payload = {
    mode: state.isGameOver ? 'game_over' : state.isPaused ? 'paused' : current ? 'playing' : 'idle',
    board: {
      cols: COLS,
      rows: ROWS,
      origin: 'top-left, x right, y down, units = grid cells',
      lockedCells: collectLockedCells(state.board)
    },
    currentPiece: current
      ? {
          type: current.type,
          x: current.x,
          y: current.y,
          shape: current.shape,
          color: current.color,
          ghostY: getGhostY(state, current)
        }
      : null,
    nextPiece: state.nextPiece ? { type: state.nextPiece.type } : null,
    holdPiece: state.holdPiece ? { type: state.holdPiece.type, canHold: state.canHold } : null,
    holdQueue: Array.isArray(state.holdQueue) ? state.holdQueue.map((piece) => ({ type: piece.type })) : [],
    assembly: {
      active: !!state.assemblyMode,
      stored: Array.isArray(state.assembledPieces) ? state.assembledPieces.map((piece) => ({ type: piece.type, x: piece.x, y: piece.y })) : [],
      queued: Array.isArray(state.assemblyQueue) ? state.assemblyQueue.map((piece) => ({ type: piece.type, x: piece.x, y: piece.y })) : []
    },
    score: state.score,
    level: state.level,
    lines: state.lines,
    dropInterval: state.dropInterval,
    lock: { active: state.isLocking, elapsedMs: state.lockElapsed },
    boss: state.boss ? { name: state.boss.name, hp: state.boss.hp, maxHp: state.boss.maxHp } : null
  };
  return JSON.stringify(payload);
};

window.advanceTime = (ms) => {
  if (!game) return;
  const safeMs = Number.isFinite(ms) ? ms : 0;
  game.advanceTime(Math.max(0, safeMs));
};

window.__debugGame = {
  getState: () => game?.getState() || null,
  render: () => game?.render?.(),
  startBossPanelUpdate,
  stopBossPanelUpdate,
  showBossSkillEffect,
  triggerBossSkill: (skillName, overrides = {}) => {
    if (!game) return null;
    const skillFn = getBossSkill(skillName);
    if (!skillFn) return null;
    const result = skillFn(game.getState(), {
      boss: game.getState().boss,
      originalDropInterval: game.getState().dropInterval
    });
    if (!result) return null;
    const finalResult = { ...result, ...overrides };
    game.applyBossSkillEffect?.(finalResult);
    game.render?.();
    return finalResult;
  },
  giveItem: (itemId) => {
    if (!game) return false;
    const item = createItem(itemId);
    if (!item) return false;
    game.getState().items.push(item);
    renderer.renderItemSlots(game.getState());
    return true;
  },
  useItemAt: (index, ...args) => {
    if (!game) return { success: false, message: 'no_game' };
    const state = game.getState();
    const result = useItem(state, index, ...args);
    game.refreshDerivedState?.();
    renderer.renderItemSlots(state);
    game.render();
    return result;
  }
};

// ==================== 初始化 ====================

initMenu();
showMenu();
