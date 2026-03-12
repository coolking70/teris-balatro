import { BLOCK_SIZE, NEXT_BLOCK_SIZE, COLS, ROWS } from './constants.js';
import { getGhostY } from './board.js';
import { ITEM_DEFINITIONS } from './item.js';

const ITEMS = ITEM_DEFINITIONS;


function drawBlock(ctx, x, y, color, size = BLOCK_SIZE) {
  ctx.fillStyle = color;
  ctx.fillRect(x * size, y * size, size - 1, size - 1);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.fillRect(x * size, y * size, size - 1, 4);
  ctx.fillRect(x * size, y * size, 4, size - 1);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.fillRect(x * size + size - 5, y * size, 4, size - 1);
  ctx.fillRect(x * size, y * size + size - 5, size - 1, 4);
}

export function createRenderer({ canvas, nextCanvas, holdCanvas }) {
  const ctx = canvas.getContext('2d');
  const nextCtx = nextCanvas.getContext('2d');
  const holdCtx = holdCanvas.getContext('2d');

  const scoreEl = document.getElementById('score');
  const levelEl = document.getElementById('level');
  const linesEl = document.getElementById('lines');
  const gameOverEl = document.getElementById('gameOver');
  const finalScoreEl = document.getElementById('finalScore');

  function drawBoard(state) {
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        ctx.strokeRect(c * BLOCK_SIZE, r * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
      }
    }

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (state.board[r][c]) {
          drawBlock(ctx, c, r, state.board[r][c]);
        }
      }
    }
  }

  function drawPiece(state) {
    if (!state.currentPiece) return;
    for (let r = 0; r < state.currentPiece.shape.length; r++) {
      for (let c = 0; c < state.currentPiece.shape[r].length; c++) {
        if (state.currentPiece.shape[r][c]) {
          drawBlock(ctx, state.currentPiece.x + c, state.currentPiece.y + r, state.currentPiece.color);
        }
      }
    }
  }

  function drawGhostPiece(state) {
    if (!state.currentPiece) return;
    const ghostY = getGhostY(state, state.currentPiece);
    for (let r = 0; r < state.currentPiece.shape.length; r++) {
      for (let c = 0; c < state.currentPiece.shape[r].length; c++) {
        if (state.currentPiece.shape[r][c]) {
          ctx.strokeStyle = state.currentPiece.color;
          ctx.lineWidth = 2;
          ctx.strokeRect(
            (state.currentPiece.x + c) * BLOCK_SIZE,
            (ghostY + r) * BLOCK_SIZE,
            BLOCK_SIZE - 1,
            BLOCK_SIZE - 1
          );
          ctx.fillStyle = state.currentPiece.color + '33';
          ctx.fillRect(
            (state.currentPiece.x + c) * BLOCK_SIZE,
            (ghostY + r) * BLOCK_SIZE,
            BLOCK_SIZE - 1,
            BLOCK_SIZE - 1
          );
        }
      }
    }
  }

  function drawNextPiece(state) {
    nextCtx.fillStyle = '#0a0a1a';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    if (!state.nextPiece) return;

    const shape = state.nextPiece.shape;
    const offsetX = Math.floor((nextCanvas.width / NEXT_BLOCK_SIZE - shape[0].length) / 2);
    const offsetY = Math.floor((nextCanvas.height / NEXT_BLOCK_SIZE - shape.length) / 2);

    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (shape[r][c]) {
          drawBlock(nextCtx, offsetX + c, offsetY + r, state.nextPiece.color, NEXT_BLOCK_SIZE);
        }
      }
    }
  }

  function drawHoldPiece(state) {
    holdCtx.fillStyle = '#0a0a1a';
    holdCtx.fillRect(0, 0, holdCanvas.width, holdCanvas.height);
    if (!state.holdPiece) return;

    const shape = state.holdPiece.shape;
    const offsetX = Math.floor((holdCanvas.width / NEXT_BLOCK_SIZE - shape[0].length) / 2);
    const offsetY = Math.floor((holdCanvas.height / NEXT_BLOCK_SIZE - shape.length) / 2);

    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (shape[r][c]) {
          const color = state.canHold ? state.holdPiece.color : '#555';
          drawBlock(holdCtx, offsetX + c, offsetY + r, color, NEXT_BLOCK_SIZE);
        }
      }
    }
  }

  function updateStats(state) {
    scoreEl.textContent = state.score;
    levelEl.textContent = state.level;
    linesEl.textContent = state.lines;
    // 任务 1.3: 新增 Roguelike 字段显示
    const livesEl = document.getElementById('lives');
    const goldEl = document.getElementById('gold');
    const targetEl = document.getElementById('target');
    const runDepthEl = document.getElementById('runDepth');
    if (livesEl) livesEl.textContent = state.lives;
    if (goldEl) goldEl.textContent = state.gold;
    if (targetEl) targetEl.textContent = state.levelTarget;
    if (runDepthEl) runDepthEl.textContent = state.runDepth;
  }

  function draw(state) {
    drawBoard(state);
    drawGhostPiece(state);
    drawPiece(state);
  }

  function showGameOver(state) {
    finalScoreEl.textContent = state.score;
    gameOverEl.style.display = 'block';
  }

  function hideGameOver() {
    gameOverEl.style.display = 'none';
  }

  // 道具栏渲染
  function renderItemSlots(state) {
    const container = document.getElementById('itemSlots');
    if (!container) return;

    container.innerHTML = '';

    // 显示最多 5 个道具槽
    const maxSlots = 5;
    for (let i = 0; i < maxSlots; i++) {
      const slot = document.createElement('div');
      slot.className = 'item-slot';

      const item = state.items[i];
      if (item) {
        const itemDef = ITEMS[item.id];
        slot.classList.add('active');
        slot.innerHTML = `
          <div class="item-key">${i + 1}</div>
          <div class="item-icon">${itemDef.icon}</div>
          <div class="item-info">
            <div class="item-name">${itemDef.name}</div>
            <div class="item-desc">${itemDef.description}</div>
          </div>
          ${item.count > 1 ? `<div class="item-count">x${item.count}</div>` : ''}
        `;
      } else {
        slot.classList.add('empty');
        slot.innerHTML = `
          <div class="item-key">${i + 1}</div>
          <div class="item-icon">-</div>
          <div class="item-info">
            <div class="item-name">空</div>
            <div class="item-desc">按数字键使用</div>
          </div>
        `;
      }

      container.appendChild(slot);
    }
  }

  // 显示道具效果提示
  function showItemEffectToast(title, description) {
    // 移除已有的提示
    const existingToast = document.querySelector('.item-effect-toast');
    if (existingToast) {
      existingToast.remove();
    }

    const toast = document.createElement('div');
    toast.className = 'item-effect-toast';
    toast.innerHTML = `
      <div class="toast-title">${title}</div>
      <div class="toast-desc">${description}</div>
    `;
    document.body.appendChild(toast);

    // 3 秒后自动移除
    setTimeout(() => {
      toast.style.animation = 'slideIn 0.3s ease reverse';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // 道具使用动画
  function animateItemUse(slotIndex) {
    const container = document.getElementById('itemSlots');
    if (!container) return;

    const slots = container.querySelectorAll('.item-slot');
    if (slots[slotIndex]) {
      slots[slotIndex].classList.add('using');
      setTimeout(() => {
        slots[slotIndex].classList.remove('using');
      }, 300);
    }
  }

  // 小丑卡槽渲染
  function renderJokerSlots(state) {
    const container = document.getElementById('jokerSlots');
    const countEl = document.getElementById('jokerSlotsCount');
    if (!container) return;

    container.innerHTML = '';

    // 更新数量显示
    if (countEl) {
      countEl.textContent = `${state.jokers.length}/${state.maxJokerSlots}`;
    }

    // 显示所有卡槽（包括空的）
    for (let i = 0; i < state.maxJokerSlots; i++) {
      const slot = document.createElement('div');
      slot.className = 'joker-slot';

      const joker = state.jokers[i];
      if (joker) {
        // 获取小丑卡的图标（根据稀有度）
        const rarityIcons = {
          common: '🃏',
          uncommon: '🎴',
          rare: '🃟',
          legendary: '👑'
        };
        const icon = rarityIcons[joker.rarity] || '🃏';
        
        slot.innerHTML = `
          <div class="joker-icon">${icon}</div>
          <div class="joker-info">
            <div class="joker-name">${joker.name}</div>
            <div class="joker-desc">${joker.description}</div>
          </div>
          ${joker.level > 1 ? `<div class="joker-level">Lv.${joker.level}</div>` : ''}
        `;
      } else {
        slot.classList.add('empty');
        slot.innerHTML = `
          <div class="joker-icon">⬜</div>
          <div class="joker-info">
            <div class="joker-name">空卡槽</div>
            <div class="joker-desc">通关获得小丑卡</div>
          </div>
        `;
      }

      container.appendChild(slot);
    }
  }

  return {
    draw,
    drawBoard,
    drawPiece,
    drawGhostPiece,
    drawNextPiece,
    drawHoldPiece,
    updateStats,
    showGameOver,
    hideGameOver,
    renderItemSlots,
    showItemEffectToast,
    animateItemUse,
    renderJokerSlots
  };
}
