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

const canvas = document.getElementById('gameCanvas');
const nextCanvas = document.getElementById('nextCanvas');
const holdCanvas = document.getElementById('holdCanvas');

const renderer = createRenderer({ canvas, nextCanvas, holdCanvas });

function buildSequenceFactory(sequence) {
  const list = sequence.filter((entry) => entry);
  let index = 0;
  return {
    next() {
      if (list.length === 0) return null;
      const type = list[index % list.length];
      index += 1;
      return type;
    },
    reset() {
      index = 0;
    }
  };
}

function getSequenceFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('sequence');
  if (!raw) return [];
  const allowed = new Set(SHAPE_NAMES);
  return raw
    .split(',')
    .map((entry) => entry.trim().toUpperCase())
    .filter((entry) => allowed.has(entry));
}

const sequence = getSequenceFromUrl();
const factory = buildSequenceFactory(sequence);

// 创建动画管理器
const animationManager = createAnimationManager({ canvas });

// 先创建 game 对象（不带回调）
const game = sequence.length > 0
  ? createGame({
      renderer,
      animationManager,
      nextPieceFactory: () => {
        const type = factory.next();
        return type ? new Piece(type) : null;
      },
      resetPieceSource: () => {
        factory.reset();
      }
    })
  : createGame({ renderer, animationManager });

// 创建关卡管理器（需要 game 对象）
const runManager = createRunManager(game, renderer);

// 关卡完成回调
function handleLevelComplete(state) {
  game.pause();
  runManager.showRewardScreen(state);
}

// 设置关卡完成回调
game.setOnLevelComplete(handleLevelComplete);

// 道具使用处理函数
function handleUseItem(itemIndex) {
  const state = game.getState();

  // 检查是否有该道具
  if (itemIndex >= state.items.length) {
    return;
  }

  const item = state.items[itemIndex];
  if (!item) {
    return;
  }

  // 使用道具
  const result = useItem(state, itemIndex);

  if (result.success) {
    // 播放使用动画
    renderer.animateItemUse(itemIndex);

    // 显示效果提示
    renderer.showItemEffectToast(result.message, result.description);

    // 更新道具栏显示
    renderer.renderItemSlots(state);

    // 重新渲染游戏
    game.render();
  } else {
    // 显示失败提示
    renderer.showItemEffectToast('使用失败', result.message);
  }
}

attachInputHandlers({
  getState: game.getState,
  onMoveLeft: () => {
    game.move(-1);
    game.render();
  },
  onMoveRight: () => {
    game.move(1);
    game.render();
  },
  onSoftDrop: () => {
    game.softDrop();
    game.render();
  },
  onRotate: () => {
    game.rotate();
    game.render();
  },
  onRotateReverse: () => {
    game.rotateReverse();
    game.render();
  },
  onHardDrop: () => {
    game.hardDrop();
    game.render();
  },
  onHold: () => {
    game.holdCurrentPiece();
    game.render();
  },
  onTogglePause: () => {
    game.togglePause();
  },
  onUseItem: handleUseItem
});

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
    lock: { active: state.isLocking, elapsedMs: state.lockElapsed }
  };
  return JSON.stringify(payload);
};

window.advanceTime = (ms) => {
  const safeMs = Number.isFinite(ms) ? ms : 0;
  game.advanceTime(Math.max(0, safeMs));
};

// Buttons
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');

startBtn.addEventListener('click', () => {
  game.startGame();
  // 隐藏所有界面
  document.getElementById('gameOver').style.display = 'none';
  document.getElementById('rewardScreen').style.display = 'none';
  document.getElementById('shopScreen').style.display = 'none';
  document.getElementById('levelFail').style.display = 'none';
});
restartBtn.addEventListener('click', () => {
  game.startGame();
  document.getElementById('gameOver').style.display = 'none';
});

// Initial draw
renderer.drawBoard(game.getState());
renderer.drawNextPiece(game.getState());
renderer.drawHoldPiece(game.getState());
