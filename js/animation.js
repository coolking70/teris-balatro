/**
 * 动画系统模块
 * 提供各种游戏动画效果
 */

// 动画配置
const ANIMATION_CONFIG = {
  lineClear: {
    duration: 300,      // 消行动画持续时间(ms)
    flashColor: '#ffffff',
    particleCount: 20   // 每行粒子数量
  },
  combo: {
    duration: 1000,     // 连击提示持续时间(ms)
    scale: 1.5          // 缩放比例
  },
  btb: {
    duration: 1500,     // B2B 提示持续时间(ms)
    shakeIntensity: 5   // 震动强度
  },
  tSpin: {
    duration: 2000,     // T-Spin 提示持续时间(ms)
    rotation: 360       // 旋转角度
  },
  perfectClear: {
    duration: 2500,     // Perfect Clear 持续时间(ms)
    particleCount: 50   // 粒子数量
  },
  levelUp: {
    duration: 2000,     // 升级动画持续时间(ms)
    scale: 2            // 缩放比例
  }
};

/**
 * 创建粒子效果
 * @param {number} x - 起始 X 坐标
 * @param {number} y - 起始 Y 坐标
 * @param {string} color - 粒子颜色
 * @param {number} count - 粒子数量
 * @returns {Array} 粒子数组
 */
function createParticles(x, y, color, count) {
  const particles = [];
  for (let i = 0; i < count; i++) {
    particles.push({
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 10,
      vy: (Math.random() - 0.5) * 10 - 5,
      life: 1.0,
      decay: 0.02 + Math.random() * 0.03,
      color: color,
      size: 3 + Math.random() * 5
    });
  }
  return particles;
}

/**
 * 更新粒子
 * @param {Array} particles - 粒子数组
 * @param {number} deltaTime - 时间增量(ms)
 */
function updateParticles(particles, deltaTime) {
  // 限制最大粒子数量，防止内存泄漏
  const MAX_PARTICLES = 500;
  if (particles.length > MAX_PARTICLES) {
    // 移除最老的粒子
    particles.splice(0, particles.length - MAX_PARTICLES);
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * deltaTime / 16;
    p.y += p.vy * deltaTime / 16;
    p.vy += 0.5; // 重力
    p.life -= p.decay * deltaTime / 16;

    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }
}

/**
 * 绘制粒子
 * @param {CanvasRenderingContext2D} ctx - Canvas 上下文
 * @param {Array} particles - 粒子数组
 */
function drawParticles(ctx, particles) {
  particles.forEach(p => {
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });
}

/**
 * 创建动画管理器
 * @param {Object} options - 配置选项
 * @returns {Object} 动画管理器
 */
export function createAnimationManager(options = {}) {
  const { canvas, onAnimationComplete } = options;
  const ctx = canvas ? canvas.getContext('2d') : null;

  // 动画状态
  const state = {
    particles: [],
    activeAnimations: [],
    comboCount: 0,
    btbActive: false,
    lastClearTime: 0
  };

  /**
   * 播放消行动画
   * @param {Array} lines - 消除的行索引
   * @param {string} type - 消除类型 ('single', 'double', 'triple', 'tetris')
   * @param {boolean} isTSpin - 是否是 T-Spin
   * @param {boolean} isPerfectClear - 是否是 Perfect Clear
   */
  function playLineClear(lines, type, isTSpin = false, isPerfectClear = false) {
    if (!ctx) return;
    
    // 确保 lines 是数组
    if (!lines || !Array.isArray(lines) || lines.length === 0) return;

    const config = ANIMATION_CONFIG.lineClear;

    // 创建粒子效果
    lines.forEach(lineY => {
      const y = lineY * 30 + 15; // 假设 BLOCK_SIZE = 30
      for (let x = 15; x < 300; x += 30) { // 假设画布宽度 300
        const particles = createParticles(x, y, config.flashColor, 3);
        state.particles.push(...particles);
      }
    });

    // 添加动画记录
    state.activeAnimations.push({
      type: 'lineClear',
      lines: lines,
      startTime: Date.now(),
      duration: config.duration
    });

    // 播放连击动画
    if (state.comboCount > 1) {
      playComboAnimation(state.comboCount);
    }

    // 播放 B2B 动画
    if (state.btbActive) {
      playBtbAnimation();
    }

    // 播放 T-Spin 动画
    if (isTSpin) {
      playTSpinAnimation();
    }

    // 播放 Perfect Clear 动画
    if (isPerfectClear) {
      playPerfectClearAnimation();
    }
  }

  /**
   * 播放连击动画
   * @param {number} combo - 连击数
   */
  function playComboAnimation(combo) {
    const config = ANIMATION_CONFIG.combo;

    state.activeAnimations.push({
      type: 'combo',
      combo: combo,
      startTime: Date.now(),
      duration: config.duration,
      scale: config.scale
    });

    // 显示连击文字
    showFloatingText(`${combo} COMBO!`, 'combo');
  }

  /**
   * 播放 B2B 动画
   */
  function playBtbAnimation() {
    const config = ANIMATION_CONFIG.btb;

    state.activeAnimations.push({
      type: 'btb',
      startTime: Date.now(),
      duration: config.duration,
      shakeIntensity: config.shakeIntensity
    });

    showFloatingText('BACK-TO-BACK!', 'btb');
  }

  /**
   * 播放 T-Spin 动画
   */
  function playTSpinAnimation() {
    const config = ANIMATION_CONFIG.tSpin;

    state.activeAnimations.push({
      type: 'tSpin',
      startTime: Date.now(),
      duration: config.duration,
      rotation: config.rotation
    });

    showFloatingText('T-SPIN!', 'tspin');
  }

  /**
   * 播放 Perfect Clear 动画
   */
  function playPerfectClearAnimation() {
    const config = ANIMATION_CONFIG.perfectClear;

    // 创建大量粒子
    for (let i = 0; i < config.particleCount; i++) {
      const x = Math.random() * 300;
      const y = Math.random() * 600;
      const color = `hsl(${Math.random() * 360}, 100%, 50%)`;
      const particles = createParticles(x, y, color, 1);
      state.particles.push(...particles);
    }

    state.activeAnimations.push({
      type: 'perfectClear',
      startTime: Date.now(),
      duration: config.duration
    });

    showFloatingText('PERFECT CLEAR!', 'perfect');
  }

  /**
   * 播放升级动画
   * @param {number} level - 新等级
   */
  function playLevelUpAnimation(level) {
    const config = ANIMATION_CONFIG.levelUp;

    state.activeAnimations.push({
      type: 'levelUp',
      level: level,
      startTime: Date.now(),
      duration: config.duration,
      scale: config.scale
    });

    showFloatingText(`LEVEL UP! ${level}`, 'levelup');
  }

  /**
   * 显示浮动文字
   * @param {string} text - 文字内容
   * @param {string} type - 文字类型
   */
  function showFloatingText(text, type) {
    const container = document.getElementById('animationOverlay');
    if (!container) return;

    const el = document.createElement('div');
    el.className = `floating-text ${type}`;
    el.textContent = text;
    container.appendChild(el);

    // 动画结束后移除
    setTimeout(() => {
      el.style.animation = 'floatUp 0.5s ease-out reverse';
      setTimeout(() => el.remove(), 500);
    }, 1500);
  }

  /**
   * 更新动画
   * @param {number} deltaTime - 时间增量(ms)
   */
  function update(deltaTime) {
    // 更新粒子
    updateParticles(state.particles, deltaTime);

    // 清理完成的动画
    const now = Date.now();
    state.activeAnimations = state.activeAnimations.filter(anim => {
      return now - anim.startTime < anim.duration;
    });

    // 更新连击计数
    if (now - state.lastClearTime > 2000) {
      state.comboCount = 0;
      state.btbActive = false;
    }
  }

  /**
   * 绘制动画
   * @param {CanvasRenderingContext2D} ctx - Canvas 上下文
   */
  function draw(ctx) {
    // 绘制粒子
    drawParticles(ctx, state.particles);

    // 绘制动画效果
    const now = Date.now();
    state.activeAnimations.forEach(anim => {
      const progress = (now - anim.startTime) / anim.duration;

      switch (anim.type) {
        case 'lineClear':
          drawLineClearEffect(ctx, anim, progress);
          break;
        case 'combo':
          // 连击效果由浮动文字处理
          break;
        case 'btb':
          drawBtbEffect(ctx, anim, progress);
          break;
        case 'tSpin':
          // T-Spin 效果由浮动文字处理
          break;
        case 'perfectClear':
          drawPerfectClearEffect(ctx, anim, progress);
          break;
        case 'levelUp':
          drawLevelUpEffect(ctx, anim, progress);
          break;
      }
    });
  }

  /**
   * 绘制消行效果
   */
  function drawLineClearEffect(ctx, anim, progress) {
    const alpha = 1 - progress;
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.5})`;

    anim.lines.forEach(lineY => {
      const y = lineY * 30;
      ctx.fillRect(0, y, ctx.canvas.width, 30);
    });
  }

  /**
   * 绘制 B2B 效果
   */
  function drawBtbEffect(ctx, anim, progress) {
    const shake = Math.sin(progress * Math.PI * 4) * anim.shakeIntensity * (1 - progress);
    ctx.save();
    ctx.translate(shake, 0);
    ctx.restore();
  }

  /**
   * 绘制 Perfect Clear 效果
   */
  function drawPerfectClearEffect(ctx, anim, progress) {
    const alpha = 1 - progress;
    ctx.fillStyle = `rgba(255, 215, 0, ${alpha * 0.3})`;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }

  /**
   * 绘制升级效果
   */
  function drawLevelUpEffect(ctx, anim, progress) {
    const scale = 1 + (anim.scale - 1) * Math.sin(progress * Math.PI);
    const alpha = 1 - progress;

    ctx.save();
    ctx.translate(ctx.canvas.width / 2, ctx.canvas.height / 2);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;

    // 绘制光环
    ctx.beginPath();
    ctx.arc(0, 0, 100, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.restore();
  }

  /**
   * 记录消行
   * @param {number} lines - 消除行数
   * @param {boolean} isDifficult - 是否是困难消除（T-Spin 或 Tetris）
   */
  function recordClear(lines, isDifficult = false) {
    state.lastClearTime = Date.now();

    if (lines > 0) {
      state.comboCount++;
    }

    if (isDifficult || lines === 4) {
      state.btbActive = true;
    } else if (lines > 0) {
      state.btbActive = false;
    }
  }

  /**
   * 清除所有动画
   */
  function clear() {
    state.particles = [];
    state.activeAnimations = [];
    state.comboCount = 0;
    state.btbActive = false;
  }

  /**
   * 重置动画管理器（新游戏时调用）
   */
  function reset() {
    clear();
    state.lastClearTime = 0;
  }

  /**
   * 播放金币飞行动画
   * @param {Array} coords - 方块坐标集合
   * @param {number} totalGold - 获取的金币总数（主要控制特效华丽度或最后漂浮的加减字）
   */
  function playGoldFlight(coords, totalGold) {
    const goldCounter = document.getElementById('gold');
    if (!goldCounter || !coords || coords.length === 0) return;
    
    const goldRect = goldCounter.getBoundingClientRect();
    const targetX = goldRect.left + goldRect.width / 2;
    const targetY = goldRect.top + goldRect.height / 2;
    const canvasRect = ctx.canvas.getBoundingClientRect();
    
    // 控制生成的金币数量，避免过多导致卡顿
    const spawnCount = Math.min(coords.length, 15);
    
    for (let i = 0; i < spawnCount; i++) {
      const coord = coords[i];
      const startX = canvasRect.left + (coord.x * (canvasRect.width / 300));
      const startY = canvasRect.top + (coord.y * (canvasRect.height / 600));
      
      const coin = document.createElement('div');
      coin.textContent = '+1';
      coin.style.position = 'fixed';
      coin.style.zIndex = '9999';
      coin.style.pointerEvents = 'none';
      coin.style.fontSize = '20px';
      coin.style.fontWeight = 'bold';
      coin.style.color = '#f1c40f';
      coin.style.textShadow = '0 0 8px rgba(241, 196, 15, 0.6)';
      coin.style.left = startX + 'px';
      coin.style.top = startY + 'px';
      coin.style.transform = 'translate(-50%, -50%)';
      document.body.appendChild(coin);
      
      const duration = 600 + Math.random() * 400; // 600-1000ms
      
      coin.animate([
        { left: startX + 'px', top: startY + 'px', transform: 'translate(-50%, -50%) scale(0.5)', opacity: 0 },
        { transform: 'translate(-50%, -50%) scale(1.2)', opacity: 1, offset: 0.2 },
        { left: targetX + 'px', top: targetY + 'px', transform: 'translate(-50%, -50%) scale(0.6)', opacity: 0.8 }
      ], {
        duration: duration,
        easing: 'cubic-bezier(0.25, 0.1, 0.25, 1)',
        fill: 'forwards'
      });
      
      setTimeout(() => coin.remove(), duration);
    }
  }

  return {
    playLineClear,
    playComboAnimation,
    playBtbAnimation,
    playTSpinAnimation,
    playPerfectClearAnimation,
    playLevelUpAnimation,
    playGoldFlight,
    showFloatingText,
    update,
    draw,
    recordClear,
    clear,
    reset,
    getState: () => state
  };
}

export default createAnimationManager;
