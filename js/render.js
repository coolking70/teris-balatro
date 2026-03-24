import { BLOCK_SIZE, NEXT_BLOCK_SIZE, COLS, ROWS } from './constants.js';
import { getGhostY } from './board.js';
import { ITEM_DEFINITIONS } from './item.js';
import { getEchoSellPrice, getItemSellPrice } from './run.js';

const ITEMS = ITEM_DEFINITIONS;


function drawBlock(ctx, x, y, color, size = BLOCK_SIZE, isGhost = false) {
  // 修复 garbage 方块的颜色
  if (color === 'garbage') {
    color = '#555555';
  }
  
  if (isGhost) {
    // 幽灵方块样式
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(x * size + 1, y * size + 1, size - 3, size - 3);
    ctx.fillStyle = color + '22';
    ctx.fillRect(x * size + 2, y * size + 2, size - 4, size - 4);
    return;
  }

  // 主色块
  ctx.fillStyle = color;
  ctx.fillRect(x * size, y * size, size - 1, size - 1);

  // 高光效果
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.fillRect(x * size, y * size, size - 1, 3);
  ctx.fillRect(x * size, y * size, 3, size - 1);

  // 阴影效果
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.fillRect(x * size + size - 4, y * size, 3, size - 1);
  ctx.fillRect(x * size, y * size + size - 4, size - 1, 3);

  // 内部高光点
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.fillRect(x * size + 4, y * size + 4, 3, 3);

  // 如果是炸弹属性的方块，额外贴一个炸弹图标标识
  if (color === '#444444') {
    ctx.fillStyle = '#fff';
    ctx.font = `${Math.floor(size * 0.65)}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💣', x * size + size / 2, y * size + size / 2 + 1);
  }
}

// 绘制带发光效果的方块
function drawGlowingBlock(ctx, x, y, color, size = BLOCK_SIZE, glowIntensity = 0) {
  // 发光效果
  if (glowIntensity > 0) {
    const gradient = ctx.createRadialGradient(
      x * size + size / 2, y * size + size / 2, 0,
      x * size + size / 2, y * size + size / 2, size
    );
    gradient.addColorStop(0, color + Math.floor(glowIntensity * 255).toString(16).padStart(2, '0'));
    gradient.addColorStop(1, color + '00');
    ctx.fillStyle = gradient;
    ctx.fillRect(x * size - size / 2, y * size - size / 2, size * 2, size * 2);
  }

  drawBlock(ctx, x, y, color, size);
}

function colorWithAlpha(hexColor, alpha) {
  const normalized = hexColor.replace('#', '');
  const safeAlpha = Math.max(0, Math.min(1, alpha));
  if (normalized.length !== 6) {
    return hexColor;
  }
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${safeAlpha})`;
}

export function createRenderer({ canvas, nextCanvas, holdCanvas }) {
  const ctx = canvas.getContext('2d');
  const nextCtx = nextCanvas.getContext('2d');
  const holdCtx = holdCanvas.getContext('2d');
  const gameBoardContent = document.querySelector('.game-board-content');
  const assemblyHud = document.getElementById('assemblyHud');
  const assemblyCountEl = document.getElementById('assemblyCount');
  const assemblyProgressFillEl = document.getElementById('assemblyProgressFill');
  const assemblyHelpEl = document.getElementById('assemblyHelp');
  const assemblyStoredListEl = document.getElementById('assemblyStoredList');
  const assemblyQueuedListEl = document.getElementById('assemblyQueuedList');
  const bossStatusHud = document.getElementById('bossStatusHud');
  const bossStatusListEl = document.getElementById('bossStatusList');

  const scoreEl = document.getElementById('score');
  const levelEl = document.getElementById('level');
  const linesEl = document.getElementById('lines');
  const gameOverEl = document.getElementById('gameOver');
  const finalScoreEl = document.getElementById('finalScore');

  function getAssemblyCapacity(state) {
    return Math.max(3, 1 + Math.floor((state.strategyScore || 0) / 5));
  }

  function getVisiblePreviewPieces(state) {
    if (state.previewBlocked) {
      return state.previewQueue?.slice(0, 1) || [];
    }
    return state.previewQueue || (state.nextPiece ? [state.nextPiece] : []);
  }

  function createAssemblyChip(piece, index, type = 'stored') {
    const chip = document.createElement('div');
    chip.className = 'assembly-piece-chip';

    const dot = document.createElement('span');
    dot.className = 'assembly-piece-dot';
    dot.style.background = piece.color;
    dot.style.color = piece.color;

    const text = document.createElement('span');
    const positionLabel = typeof piece.x === 'number' ? `x${piece.x + 1}` : '-';
    const prefix = type === 'queued' ? `${index + 1}.` : `${index + 1}`;
    text.textContent = `${prefix} ${piece.type} ${positionLabel}`;

    chip.append(dot, text);
    return chip;
  }

  function renderAssemblyList(container, pieces, type) {
    if (!container) return;
    container.replaceChildren();
    if (!pieces || pieces.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'assembly-piece-chip empty';
      empty.textContent = type === 'queued' ? '等待投放' : '暂无';
      container.append(empty);
      return;
    }

    pieces.forEach((piece, index) => {
      container.append(createAssemblyChip(piece, index, type));
    });
  }

  function updateAssemblyHud(state) {
    if (!assemblyHud || !gameBoardContent) return;

    const capacity = getAssemblyCapacity(state);
    const storedPieces = Array.isArray(state.assembledPieces) ? state.assembledPieces : [];
    const queuedPieces = Array.isArray(state.assemblyQueue) ? state.assemblyQueue : [];
    const isVisible = state.assemblyMode || queuedPieces.length > 0;

    assemblyHud.style.display = isVisible ? 'block' : 'none';
    gameBoardContent.classList.toggle('assembly-active', isVisible);

    if (!isVisible) {
      return;
    }

    const count = state.assemblyMode ? storedPieces.length : queuedPieces.length + (state.currentPiece ? 1 : 0);
    assemblyCountEl.textContent = `${count} / ${capacity}`;
    const progress = capacity > 0 ? Math.min(100, (count / capacity) * 100) : 0;
    assemblyProgressFillEl.style.width = `${progress}%`;
    assemblyHelpEl.textContent = state.assemblyMode
      ? 'C 存储当前摆位，空格投放整个拼装序列'
      : '拼装序列正在依次投放，棋盘幽灵框显示后续落点';

    renderAssemblyList(assemblyStoredListEl, storedPieces, 'stored');
    renderAssemblyList(assemblyQueuedListEl, queuedPieces, 'queued');
  }

  function renderBossStatusChip({ label, value, variant }) {
    const chip = document.createElement('div');
    chip.className = `boss-status-chip ${variant}`;
    const labelEl = document.createElement('span');
    labelEl.textContent = label;
    const valueEl = document.createElement('strong');
    valueEl.textContent = value;
    chip.append(labelEl, valueEl);
    return chip;
  }

  function updateBossStatusHud(state) {
    if (!bossStatusHud || !bossStatusListEl) return;

    const chips = [];
    if (state.shiftGravity) {
      chips.push(renderBossStatusChip({
        label: '重力转移',
        value: state.shiftGravityDirection < 0 ? '← 左吸附' : '→ 右吸附',
        variant: 'gravity'
      }));
    }
    if (state.rushMode) {
      chips.push(renderBossStatusChip({
        label: '冲刺模式',
        value: `剩余 ${state.rushModeLinesLeft || 0} 行`,
        variant: 'rush'
      }));
    }
    if (state.previewBlocked) {
      chips.push(renderBossStatusChip({
        label: '预览封锁',
        value: '仅显示首个',
        variant: 'preview'
      }));
    }
    if (state.holdLocked) {
      chips.push(renderBossStatusChip({
        label: '暂留锁定',
        value: 'C 已禁用',
        variant: 'hold'
      }));
    }
    if (state.isPaused && state.boss?.isActive) {
      chips.push(renderBossStatusChip({
        label: '时间冻结',
        value: '当前块静止',
        variant: 'time'
      }));
    }

    bossStatusHud.style.display = chips.length > 0 ? 'block' : 'none';
    bossStatusListEl.replaceChildren(...chips);
  }

  function drawBoard(state) {
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (state.shiftGravity) {
      const isLeft = state.shiftGravityDirection < 0;
      const gradient = ctx.createLinearGradient(
        isLeft ? 0 : canvas.width,
        0,
        isLeft ? canvas.width * 0.4 : canvas.width * 0.6,
        0
      );
      gradient.addColorStop(0, isLeft ? 'rgba(86, 181, 255, 0.24)' : 'rgba(86, 181, 255, 0.24)');
      gradient.addColorStop(1, 'rgba(86, 181, 255, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = 'rgba(142, 208, 255, 0.5)';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      const arrow = isLeft ? '← ← ←' : '→ → →';
      for (let y = 40; y < canvas.height; y += 90) {
        ctx.fillText(arrow, isLeft ? 34 : canvas.width - 34, y);
      }
    }

    if (state.rushMode) {
      const rushGlow = ctx.createRadialGradient(
        canvas.width / 2,
        canvas.height / 2,
        30,
        canvas.width / 2,
        canvas.height / 2,
        canvas.height * 0.7
      );
      rushGlow.addColorStop(0, 'rgba(255, 60, 60, 0)');
      rushGlow.addColorStop(1, 'rgba(255, 60, 60, 0.14)');
      ctx.fillStyle = rushGlow;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        ctx.strokeRect(c * BLOCK_SIZE, r * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
      }
    }

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (state.shrinkWalls && (c === 0 || c === COLS - 1)) {
          drawBlock(ctx, c, r, '#333333');
          continue;
        }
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
          if (state.rushMode) {
            drawGlowingBlock(ctx, state.currentPiece.x + c, state.currentPiece.y + r, state.currentPiece.color, BLOCK_SIZE, 0.42);
          } else {
            drawBlock(ctx, state.currentPiece.x + c, state.currentPiece.y + r, state.currentPiece.color);
          }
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
          drawBlock(ctx, state.currentPiece.x + c, ghostY + r, state.currentPiece.color, BLOCK_SIZE, true);
        }
      }
    }
  }

  function drawAssemblyBlueprints(state) {
    const stagedPieces = state.assemblyMode
      ? (Array.isArray(state.assembledPieces) ? state.assembledPieces : [])
      : (Array.isArray(state.assemblyQueue) ? state.assemblyQueue : []);

    if (!stagedPieces.length) return;

    stagedPieces.forEach((piece, index) => {
      const alpha = state.assemblyMode ? 0.85 - (index * 0.12) : 0.6 - (index * 0.08);
      if (!piece.shape) return;
      for (let r = 0; r < piece.shape.length; r++) {
        for (let c = 0; c < piece.shape[r].length; c++) {
          if (!piece.shape[r][c]) continue;
          const cellX = (piece.x + c) * BLOCK_SIZE;
          const cellY = (piece.y + r) * BLOCK_SIZE;
          ctx.strokeStyle = colorWithAlpha(piece.color, Math.max(0.4, alpha));
          ctx.lineWidth = 2;
          ctx.strokeRect(cellX + 2, cellY + 2, BLOCK_SIZE - 5, BLOCK_SIZE - 5);
          ctx.fillStyle = colorWithAlpha(piece.color, Math.max(0.08, alpha * 0.16));
          ctx.fillRect(cellX + 3, cellY + 3, BLOCK_SIZE - 7, BLOCK_SIZE - 7);
        }
      }
    });
  }

  function drawNextPiece(state) {
    const previews = getVisiblePreviewPieces(state);
    const previewCount = Math.max(1, previews.length);
    const sectionHeight = NEXT_BLOCK_SIZE * 4;
    nextCanvas.height = previewCount * sectionHeight;

    nextCtx.fillStyle = '#0a0a1a';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    if (previews.length === 0) return;

    previews.forEach((piece, index) => {
      const shape = piece.shape;
      const offsetX = Math.floor((nextCanvas.width / NEXT_BLOCK_SIZE - shape[0].length) / 2);
      const offsetY = Math.floor((sectionHeight / NEXT_BLOCK_SIZE - shape.length) / 2) + index * Math.floor(sectionHeight / NEXT_BLOCK_SIZE);

      for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
          if (shape[r][c]) {
            drawBlock(nextCtx, offsetX + c, offsetY + r, piece.color, NEXT_BLOCK_SIZE);
          }
        }
      }
    });
  }

  function drawHoldPiece(state) {
    holdCtx.fillStyle = '#0a0a1a';
    holdCtx.fillRect(0, 0, holdCanvas.width, holdCanvas.height);
    const holdPieces = Array.isArray(state.holdQueue) && state.holdQueue.length > 0
      ? state.holdQueue
      : (state.holdPiece ? [state.holdPiece] : []);
    if (holdPieces.length === 0) return;

    const primaryHold = holdPieces[0];
    const shape = primaryHold.shape;
    const offsetX = Math.floor((holdCanvas.width / NEXT_BLOCK_SIZE - shape[0].length) / 2);
    const offsetY = Math.floor((holdCanvas.height / NEXT_BLOCK_SIZE - shape.length) / 2);

    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (shape[r][c]) {
          const color = state.canHold ? primaryHold.color : '#555';
          drawBlock(holdCtx, offsetX + c, offsetY + r, color, NEXT_BLOCK_SIZE);
        }
      }
    }

    if (holdPieces.length > 1) {
      holdCtx.fillStyle = 'rgba(9, 20, 48, 0.92)';
      holdCtx.fillRect(holdCanvas.width - 44, 8, 34, 24);
      holdCtx.strokeStyle = '#4da3ff';
      holdCtx.lineWidth = 1.5;
      holdCtx.strokeRect(holdCanvas.width - 44, 8, 34, 24);
      holdCtx.fillStyle = '#8ed0ff';
      holdCtx.font = 'bold 14px sans-serif';
      holdCtx.textAlign = 'center';
      holdCtx.textBaseline = 'middle';
      holdCtx.fillText(`+${holdPieces.length - 1}`, holdCanvas.width - 27, 20);
    }

    if (state.assemblyMode) {
      holdCtx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      holdCtx.fillRect(8, holdCanvas.height - 28, holdCanvas.width - 16, 20);
      holdCtx.fillStyle = '#7fffd4';
      holdCtx.font = '12px sans-serif';
      holdCtx.textAlign = 'left';
      holdCtx.textBaseline = 'middle';
      const storedCount = Array.isArray(state.assembledPieces) ? state.assembledPieces.length : 0;
      holdCtx.fillText(`拼装 ${storedCount}  C存储 空格投放`, 12, holdCanvas.height - 18);
    }
  }

  function updateStats(state) {
    // 更新分数（带动画效果）
    const currentScore = parseInt(scoreEl.textContent) || 0;
    if (currentScore !== state.score) {
      animateNumber(scoreEl, currentScore, state.score, 500);
    }
    
    levelEl.textContent = state.level;
    linesEl.textContent = state.lines;
    
    // 任务 1.3: 新增 Roguelike 字段显示
    const livesEl = document.getElementById('lives');
    const goldEl = document.getElementById('gold');
    const targetEl = document.getElementById('target');
    const runDepthEl = document.getElementById('runDepth');
    const comboEl = document.getElementById('combo');
    const btbEl = document.getElementById('btb');
    
    if (livesEl) {
      livesEl.textContent = '❤️'.repeat(state.lives) + '🖤'.repeat(Math.max(0, 3 - state.lives));
    }
    if (goldEl) {
      const currentGold = parseInt(goldEl.textContent) || 0;
      if (currentGold !== state.gold) {
        animateNumber(goldEl, currentGold, state.gold, 300);
      }
    }
    if (targetEl) targetEl.textContent = state.levelTarget.toLocaleString();
    if (runDepthEl) runDepthEl.textContent = state.runDepth;
    
    // 更新连击和B2B显示
    if (comboEl) {
      comboEl.textContent = state.combo > 0 ? `🔥${state.combo}` : '-';
      comboEl.classList.toggle('active', state.combo > 0);
    }
    if (btbEl) {
      btbEl.textContent = state.btb ? '⚡B2B' : '-';
      btbEl.classList.toggle('active', state.btb);
    }
  }

  // 数字动画
  function animateNumber(element, from, to, duration) {
    const startTime = performance.now();
    const diff = to - from;
    
    function update(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeProgress = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      const current = Math.round(from + diff * easeProgress);
      element.textContent = current.toLocaleString();
      
      if (progress < 1) {
        requestAnimationFrame(update);
      }
    }
    
    requestAnimationFrame(update);
  }

  function draw(state) {
    drawBoard(state);
    drawAssemblyBlueprints(state);
    drawGhostPiece(state);
    drawPiece(state);
    updateAssemblyHud(state);
    updateBossStatusHud(state);
  }

  function showGameOver(state) {
    finalScoreEl.textContent = state.score;
    gameOverEl.style.display = 'block';
  }

  function hideGameOver() {
    gameOverEl.style.display = 'none';
    updateAssemblyHud({
      assemblyMode: false,
      assembledPieces: [],
      assemblyQueue: [],
      strategyScore: 0,
      currentPiece: null
    });
    updateBossStatusHud({});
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
          ${state.inShopOrReward ? `
            <div style="margin-top: 6px; text-align: right;">
              <button class="sell-btn" data-sell-item="${i}" style="background:#e74c3c;color:#fff;border:none;border-radius:4px;padding:3px 8px;cursor:pointer;font-size:12px;">出售 +${getItemSellPrice(item)}金</button>
            </div>
          ` : ''}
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

    // 回响槽渲染
    function renderResonanceSlots(state) {
      const container = document.getElementById('resonanceSlots');
      const countEl = document.getElementById('resonanceSlotsCount');
      if (!container) return;

      container.innerHTML = '';

      // 更新数量显示
      if (countEl) {
        countEl.textContent = `${state.echoes.length}/${state.maxResonanceSlots}`;
      }

      // 显示所有共鸣槽（包括空的）
      for (let i = 0; i < state.maxResonanceSlots; i++) {
        const slot = document.createElement('div');
        slot.className = 'echo-slot';

        const echo = state.echoes[i];
        if (echo) {
          // 获取回响的图标（根据稀有度）
          const rarityIcons = {
            common: '🃏',
            uncommon: '🎴',
            rare: '🃟',
            legendary: '👑'
          };
          const icon = rarityIcons[echo.rarity] || '🃏';
          
          slot.innerHTML = `
            <div class="echo-icon">${icon}</div>
            <div class="echo-info">
              <div class="echo-name">${echo.name}</div>
              <div class="echo-desc">${echo.description}</div>
            </div>
            ${echo.level > 1 ? `<div class="echo-level">Lv.${echo.level}</div>` : ''}
            ${state.inShopOrReward ? `
              <div style="margin-top: 6px; text-align: right;">
                <button class="sell-btn" data-sell-echo="${i}" style="background:#e74c3c;color:#fff;border:none;border-radius:4px;padding:3px 8px;cursor:pointer;font-size:12px;">出售 +${getEchoSellPrice(echo)}金</button>
              </div>
            ` : ''}
          `;
        } else {
          slot.classList.add('empty');
          slot.innerHTML = `
            <div class="echo-icon">⬜</div>
            <div class="echo-info">
              <div class="echo-name">空共鸣槽</div>
              <div class="echo-desc">通关获得回响</div>
            </div>
          `;
        }

        container.appendChild(slot);
      }
    }

    // 流派显示渲染
    function renderBuildType(state) {
      const buildDisplay = document.getElementById('buildDisplay');
      const buildTypeEl = document.getElementById('buildType');
      
      if (!buildDisplay || !buildTypeEl) return;
      
      if (state.buildType && state.buildType !== 'balanced') {
        const buildNames = {
          speed: '⚡速攻流',
          strategy: '🧠策略流',
          defense: '🛡️防御流'
        };
        const buildColors = {
          speed: '#ff6b35',
          strategy: '#4ecdc4',
          defense: '#4a90e2'
        };
        
        buildTypeEl.textContent = buildNames[state.buildType] || state.buildType;
        buildTypeEl.style.color = buildColors[state.buildType] || '#fff';
        buildDisplay.style.display = 'flex';
      } else {
        buildDisplay.style.display = 'none';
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
    renderResonanceSlots,
    renderBuildType
  };
}
