import { COLS, ROWS } from './constants.js';
import { createRenderer } from './render.js';
import { createGame } from './game.js';
import { Piece } from './piece.js';
import { SHAPE_NAMES } from './constants.js';
import { attachInputHandlers } from './input.js';
import { getGhostY } from './board.js';
import { createRunManager } from './runManager.js';
import { useItem } from './item.js';
import { createAnimationManager } from './animation.js';
import { initAudio, playSound } from './audio.js';
import { getBossList, BOSS_TYPES, startBossFight } from './boss.js';
import { loadGame, hasSave } from './save.js';
import { initPanelManager } from './panelManager.js';

// 初始化音频系统
initAudio();

// DOM 元素
const startMenu = document.getElementById('startMenu');
const gameContainer = document.getElementById('gameContainer');
const bossSelectScreen = document.getElementById('bossSelectScreen');
const bossPanel = document.getElementById('bossPanel');
const bossSkillEffect = document.getElementById('bossSkillEffect');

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
  // 音量滑块
  const volumeSlider = document.getElementById('volumeSlider');
  const volumeValue = document.getElementById('volumeValue');
  
  volumeSlider.addEventListener('input', (e) => {
    const value = parseInt(e.target.value);
    settings.volume = value;
    volumeValue.textContent = `${value}%`;
    // 设置全局音量
    window.gameVolume = value / 100;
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

function hideMenu() {
  startMenu.style.display = 'none';
  gameContainer.style.display = 'flex';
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

  bosses.forEach(boss => {
    const card = document.createElement('div');
    card.className = `boss-card ${boss.id}`;
    card.innerHTML = `
      <div class="boss-card-header">
        <div class="boss-card-icon">${getBossIcon(boss.id)}</div>
        <div>
          <div class="boss-card-name">${boss.name}</div>
          <div class="boss-card-hp">HP: ${boss.hp}</div>
        </div>
      </div>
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
    devourer: '👹'
  };
  return icons[bossId] || '👾';
}

function getBossSkills(bossId) {
  const skills = {
    golem: ['岩石打击', '重力场', '震动', '时间扭曲'],
    chronomancer: ['时间冻结', '时间加速', '回溯', '悖论'],
    warper: ['传送', '镜像', '收缩', '重力转移'],
    devourer: ['吞噬', '再生', '饥饿', '腐蚀']
  };
  return skills[bossId] || [];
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

function quitToMenu() {
  if (game) {
    game.pause();
  }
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
    corruption: '☠️'
  };

  document.getElementById('skillIcon').textContent = icons[skillResult.name] || '⚡';
  document.getElementById('skillText').textContent = skillResult.message || 'Boss技能发动！';

  bossSkillEffect.style.display = 'block';

  // 3秒后隐藏
  setTimeout(() => {
    bossSkillEffect.style.display = 'none';
  }, 3000);
}

// ==================== 游戏初始化 ====================

function initGame() {
  // 清理旧游戏
  if (game) {
    game.pause();
  }

  // 初始化浮动面板管理器
  initPanelManager();

  // 创建新游戏
  game = createGame({
    renderer,
    animationManager,
    onLevelComplete: handleLevelComplete,
    onBossSkill: handleBossSkill
  });

  // 创建关卡管理器
  runManager = createRunManager(game, renderer);

  // 绑定输入
  attachInputHandlers({
    getState: () => game.getState(),
    onMoveLeft: () => { game.move(-1); game.render(); },
    onMoveRight: () => { game.move(1); game.render(); },
    onSoftDrop: () => { game.softDrop(); game.render(); },
    onRotate: () => { game.rotate(); game.render(); },
    onRotateReverse: () => { game.rotateReverse(); game.render(); },
    onHardDrop: () => { game.hardDrop(); game.render(); },
    onHold: () => { game.holdCurrentPiece(); game.render(); },
    onTogglePause: () => { game.togglePause(); },
    onUseItem: handleUseItem
  });

  // 初始渲染
  renderer.drawBoard(game.getState());
  renderer.drawNextPiece(game.getState());
  renderer.drawHoldPiece(game.getState());
  renderer.renderJokerSlots(game.getState());
}

function handleLevelComplete(state) {
  game.pause();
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
    renderer.animateItemUse(itemIndex);
    renderer.showItemEffectToast(result.message, item.description || '');
    renderer.renderItemSlots(state);
    renderer.renderJokerSlots(state);
    game.render();
  } else {
    renderer.showItemEffectToast('使用失败', result.message);
  }
}

// ==================== 游戏循环更新 ====================

// 重写游戏循环以支持Boss面板更新
const originalUpdateByMs = createGame.prototype?.updateByMs;

// 定期更新Boss面板
setInterval(() => {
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

// ==================== 初始化 ====================

initMenu();
showMenu();
