// 回响系统模块
// 参考文档：docs/design/11-实现清单与配置表.md
// MVP 12 张卡

import { config } from '../config.js';

// 回响定义
export const ECHO_DEFINITIONS = {
  // 1. 回响 - 每行消除固定加分
  jester: {
    id: 'jester',
    name: '基础共鸣',
    rarity: 'common',
    description: '每次消行获得 +100 分',
    trigger: 'lineClear',
    effect: (context, level) => {
      if (context.linesCleared > 0) {
        return { flat: config.echo.basic.flatPerLine * context.linesCleared };
      }
      return {};
    }
  },

  // 2. 连击增幅 - 连击时额外加分
  comboBoost: {
    id: 'comboBoost',
    name: '动量回响',
    rarity: 'common',
    description: '连击时每层 +0.2 倍率',
    trigger: 'combo',
    effect: (context, level) => {
      if (context.combo > 0) {
        return { multiplier: 1 + (context.combo * config.echo.combo.multiplierAdd) };
      }
      return { multiplier: 1 };
    }
  },

  // 3. 四行专注 - Tetris 额外加分
  tetrisFocus: {
    id: 'tetrisFocus',
    name: 'Tetris 轰鸣',
    rarity: 'uncommon',
    description: '四行消除（Tetris）时 +0.5 倍率',
    trigger: 'tetris',
    effect: (context, level) => {
      if (context.isTetris) {
        return { multiplier: config.echo.tetris.multiplierAdd };
      }
      return {};
    }
  },

  // 4. 稳定收益 - 关卡结束加分
  steadyGain: {
    id: 'steadyGain',
    name: '稳态共振',
    rarity: 'uncommon',
    description: '关卡结束时 +10% 总分',
    trigger: 'levelEnd',
    effect: (context, level) => {
      return { multiplier: 1 + config.echo.end.scoreBonus };
    }
  },

  // 5. 连击阈值 - 连击≥3 时触发
  comboThreshold: {
    id: 'comboThreshold',
    name: '临界共振',
    rarity: 'uncommon',
    description: '连击≥3 时 +1 倍率',
    trigger: 'combo',
    effect: (context, level) => {
      if (context.combo >= config.echo.combo.threshold) {
        return { multiplier: 2 };
      }
      return {};
    }
  },

  // 6. 背靠背 - B2B 时额外加分
  backToBack: {
    id: 'backToBack',
    name: '连锁回响',
    rarity: 'uncommon',
    description: '背靠背时 +0.5 倍率',
    trigger: 'btb',
    effect: (context, level) => {
      if (context.btb) {
        return { multiplier: 1 + config.echo.b2b.multiplierAdd };
      }
      return {};
    }
  },

  // 7. 完美主义 - 全清时额外加分
  perfectionist: {
    id: 'perfectionist',
    name: '净空回响',
    rarity: 'uncommon',
    description: '全清时 +800 分',
    trigger: 'perfectClear',
    effect: (context, level) => {
      if (context.isPerfectClear) {
        return { flat: config.echo.pc.flatBonus };
      }
      return {};
    }
  },

  // 8. I 祝福 - I 方块参与消行加分
  iBlessing: {
    id: 'iBlessing',
    name: '长柱谐波',
    rarity: 'common',
    description: 'I 方块消行时 +0.5 倍率',
    trigger: 'pieceType',
    pieceType: 'I',
    effect: (context, level) => {
      if (context.pieceType === 'I' && context.linesCleared > 0) {
        return { multiplier: 1 + config.echo.piece.I.multiplierAdd };
      }
      return {};
    }
  },

  // 9. T 祝福 - T 方块参与消行加分
  tBlessing: {
    id: 'tBlessing',
    name: '旋刃谐波',
    rarity: 'common',
    description: 'T 方块消行时 +0.5 倍率',
    trigger: 'pieceType',
    pieceType: 'T',
    effect: (context, level) => {
      if (context.pieceType === 'T' && context.linesCleared > 0) {
        return { multiplier: 1 + config.echo.piece.T.multiplierAdd };
      }
      return {};
    }
  },

  // 10. JL 祝福 - J/L 方块参与消行加分
  jlBlessing: {
    id: 'jlBlessing',
    name: '钩角谐波',
    rarity: 'common',
    description: 'J/L 方块消行时 +0.5 倍率',
    trigger: 'pieceType',
    pieceType: ['J', 'L'],
    effect: (context, level) => {
      if (['J', 'L'].includes(context.pieceType) && context.linesCleared > 0) {
        return { multiplier: 1 + config.echo.piece.JL.multiplierAdd };
      }
      return {};
    }
  },

  // 11. SZ 祝福 - S/Z 方块参与消行加分
  szBlessing: {
    id: 'szBlessing',
    name: '错齿谐波',
    rarity: 'common',
    description: 'S/Z 方块消行时 +0.5 倍率',
    trigger: 'pieceType',
    pieceType: ['S', 'Z'],
    effect: (context, level) => {
      if (['S', 'Z'].includes(context.pieceType) && context.linesCleared > 0) {
        return { multiplier: 1 + config.echo.piece.SZ.multiplierAdd };
      }
      return {};
    }
  },

  // 12. 守财奴 - 关卡结束获得金币
  miser: {
    id: 'miser',
    name: '蓄能回声',
    rarity: 'common',
    description: '每剩余 1 生命，关卡结束 +5 金币',
    trigger: 'levelEnd',
    effect: (context, level, state) => {
      if (state && state.lives) {
        return { gold: config.echo.econ.lifeGold * state.lives };
      }
      return {};
    }
  },

  // 14. 结构投影 (负面/特殊)
  structuralProjection: {
    id: 'structuralProjection',
    name: '结构投影',
    rarity: 'rare',
    description: '进入下一关时保留场上方块；每次消行时，场上每存在1个方块得分+1%',
    trigger: 'lineClear',
    effect: (context, level, state) => {
      if (state && state.board) {
        let blockCount = 0;
        for (let r = 0; r < state.board.length; r++) {
          for (let c = 0; c < state.board[r].length; c++) {
            if (state.board[r][c] !== null) blockCount++;
          }
        }
        if (blockCount > 0) {
          return { multiplier: 1 + blockCount * 0.01 };
        }
      }
      return {};
    }
  },

  // 15. 贪欲结晶 (负面/特殊)
  greedCrystal: {
    id: 'greedCrystal',
    name: '贪欲结晶',
    rarity: 'rare',
    description: '常规消行不再获得金钱；关卡结束时，场上每留存1个方块获2金币',
    trigger: 'levelEnd',
    effect: (context, level, state) => {
      if (state && state.board) {
        let blockCount = 0;
        const coords = [];
        for (let r = 0; r < state.board.length; r++) {
          for (let c = 0; c < state.board[r].length; c++) {
            if (state.board[r][c] !== null) {
              blockCount++;
              coords.push({ x: c * 30 + 15, y: r * 30 + 15 });
            }
          }
        }
        if (blockCount > 0) {
          return { gold: blockCount * 2, coords };
        }
      }
      return {};
    }
  },

  // ========== 速攻流专属回响 ==========
  // 13. 极速者 - 速攻流核心卡
  speedster: {
    id: 'speedster',
    name: '极速者',
    rarity: 'rare',
    description: '速攻流：下落速度+50%，消行分数+30%',
    trigger: 'lineClear',
    buildType: 'speed',
    effect: (context, level, state) => {
      if (state && state.buildType === 'speed') {
        const multiplier = 1.3 + (level - 1) * 0.15;
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 14. 闪电连击 - 快速消行奖励
  lightningCombo: {
    id: 'lightningCombo',
    name: '闪电连击',
    rarity: 'uncommon',
    description: '3秒内连续消行，每次额外+0.3倍率',
    trigger: 'lineClear',
    buildType: 'speed',
    effect: (context, level, state) => {
      if (state && state.buildType === 'speed' && context.combo > 0) {
        const multiplier = 1 + (context.combo * (0.3 + (level - 1) * 0.1));
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 15. 硬降大师 - 硬降奖励
  hardDropMaster: {
    id: 'hardDropMaster',
    name: '硬降大师',
    rarity: 'common',
    description: '硬降消行时+0.4倍率',
    trigger: 'lineClear',
    buildType: 'speed',
    effect: (context, level, state) => {
      if (state && state.buildType === 'speed' && context.isHardDrop) {
        const multiplier = 1 + (0.4 + (level - 1) * 0.2);
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 16. 时间压缩 - 速度换分数
  timeCompression: {
    id: 'timeCompression',
    name: '时间压缩',
    rarity: 'uncommon',
    description: '下落速度越快，消行分数越高（最高+100%）',
    trigger: 'lineClear',
    buildType: 'speed',
    effect: (context, level, state) => {
      if (state && state.buildType === 'speed') {
        // 根据速度倍率计算加成
        const speedBonus = Math.min((state.speedMultiplier || 1) - 1, 1);
        const multiplier = 1 + speedBonus * (1 + (level - 1) * 0.25);
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 17. 连消专家 - 连续消行奖励
  chainExpert: {
    id: 'chainExpert',
    name: '连消专家',
    rarity: 'rare',
    description: '每次消行后5秒内再次消行，分数翻倍',
    trigger: 'lineClear',
    buildType: 'speed',
    effect: (context, level, state) => {
      if (state && state.buildType === 'speed' && context.quickClear) {
        const multiplier = 2 + (level - 1) * 0.5;
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 18. 速度狂魔 - 极限速度奖励
  speedDemon: {
    id: 'speedDemon',
    name: '速度狂魔',
    rarity: 'rare',
    description: '下落速度超过5倍时，每次消行+500分',
    trigger: 'lineClear',
    buildType: 'speed',
    effect: (context, level, state) => {
      if (state && state.buildType === 'speed' && (state.speedMultiplier || 1) >= 5) {
        const flatBonus = 500 * level;
        return { flat: flatBonus };
      }
      return {};
    }
  },

  // ========== 策略流专属回响 ==========
  // 19. 策略家 - 策略流核心卡
  strategist: {
    id: 'strategist',
    name: '策略家',
    rarity: 'rare',
    description: '策略流：思考时间+100%，T-Spin和全清分数+50%',
    trigger: 'lineClear',
    buildType: 'strategy',
    effect: (context, level, state) => {
      if (state && state.buildType === 'strategy') {
        if (context.isTSpin || context.isPerfectClear) {
          const multiplier = 1.5 + (level - 1) * 0.25;
          return { multiplier: multiplier };
        }
      }
      return {};
    }
  },

  // 20. 布局大师 - 完美布局奖励
  layoutMaster: {
    id: 'layoutMaster',
    name: '布局大师',
    rarity: 'uncommon',
    description: '使用暂留或预览后消行，+0.3倍率',
    trigger: 'lineClear',
    buildType: 'strategy',
    effect: (context, level, state) => {
      if (state && state.buildType === 'strategy' && context.usedHoldOrPreview) {
        const multiplier = 1 + (0.3 + (level - 1) * 0.15);
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 21. T-Spin专家 - T-Spin强化
  tSpinExpert: {
    id: 'tSpinExpert',
    name: 'T-Spin专家',
    rarity: 'rare',
    description: 'T-Spin消行时+1.0倍率，Mini T-Spin+0.5倍率',
    trigger: 'lineClear',
    buildType: 'strategy',
    effect: (context, level, state) => {
      if (state && state.buildType === 'strategy' && context.tSpinType !== 'none') {
        const isMini = context.tSpinType === 'tspin-mini';
        const baseMultiplier = isMini ? 0.5 : 1.0;
        const multiplier = 1 + baseMultiplier + (level - 1) * 0.25;
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 22. 深度思考 - 慢速奖励
  deepThinker: {
    id: 'deepThinker',
    name: '深度思考',
    rarity: 'common',
    description: '方块停留超过10秒后消行，+0.5倍率',
    trigger: 'lineClear',
    buildType: 'strategy',
    effect: (context, level, state) => {
      if (state && state.buildType === 'strategy' && context.pieceStayTime > 10000) {
        const multiplier = 1 + (0.5 + (level - 1) * 0.25);
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 23. 拼装大师 - 拼装模式强化
  assemblyMaster: {
    id: 'assemblyMaster',
    name: '拼装大师',
    rarity: 'uncommon',
    description: '拼装模式下消行，每次+200分',
    trigger: 'lineClear',
    buildType: 'strategy',
    effect: (context, level, state) => {
      if (state && state.buildType === 'strategy' && state.assemblyMode) {
        const flatBonus = 200 * level;
        return { flat: flatBonus };
      }
      return {};
    }
  },

  // 24. 完美规划 - 多预览奖励
  perfectPlanner: {
    id: 'perfectPlanner',
    name: '完美规划',
    rarity: 'rare',
    description: '拥有3个以上预览槽时，消行分数+40%',
    trigger: 'lineClear',
    buildType: 'strategy',
    effect: (context, level, state) => {
      if (state && state.buildType === 'strategy' && (state.extraPreviewSlots || 0) >= 3) {
        const multiplier = 1.4 + (level - 1) * 0.2;
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // ========== 传奇回响（阶段8新增） ==========
  // 25. 方块之神 - 终极传奇卡
  blockGod: {
    id: 'blockGod',
    name: '方块之神',
    rarity: 'legendary',
    description: '所有消行分数×3，连击不中断',
    trigger: 'lineClear',
    effect: (context, level, state) => {
      const multiplier = 3 + (level - 1) * 0.5;
      return { multiplier: multiplier, preserveCombo: true };
    }
  },

  // 26. 时间领主 - 控制时间流速
  timeLord: {
    id: 'timeLord',
    name: '时间领主',
    rarity: 'legendary',
    description: '可以暂停下落3次/关卡，暂停时思考时间+200%',
    trigger: 'lineClear',
    effect: (context, level, state) => {
      if (state && state.timePaused) {
        const multiplier = 1 + (2 + (level - 1) * 0.5);
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 27. 连击之王 - 连击专家
  comboKing: {
    id: 'comboKing',
    name: '连击之王',
    rarity: 'legendary',
    description: '连击层数×2计算，连击分数+100%',
    trigger: 'combo',
    effect: (context, level, state) => {
      if (context.combo > 0) {
        const effectiveCombo = context.combo * 2;
        const multiplier = 1 + (effectiveCombo * (0.5 + (level - 1) * 0.1));
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 28. 幸运星 - 随机奖励
  luckyStar: {
    id: 'luckyStar',
    name: '幸运星',
    rarity: 'legendary',
    description: '每次消行有20%概率触发幸运效果（分数×2或+500分）',
    trigger: 'lineClear',
    effect: (context, level, state) => {
      const luckyChance = 0.2 + (level - 1) * 0.05;
      if (Math.random() < luckyChance) {
        const isMultiplier = Math.random() < 0.5;
        if (isMultiplier) {
          return { multiplier: 2, lucky: true };
        } else {
          return { flat: 500 * level, lucky: true };
        }
      }
      return {};
    }
  },

  // ========== 组合效果回响（阶段8新增） ==========
  // 29. 双重祝福 - 双类型方块奖励
  doubleBlessing: {
    id: 'doubleBlessing',
    name: '双重祝福',
    rarity: 'rare',
    description: '同时消除I和T方块时，分数×2.5',
    trigger: 'lineClear',
    effect: (context, level, state) => {
      if (context.pieceTypes && context.pieceTypes.includes('I') && context.pieceTypes.includes('T')) {
        const multiplier = 2.5 + (level - 1) * 0.5;
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 30. 元素共鸣 - 多类型奖励
  elementalResonance: {
    id: 'elementalResonance',
    name: '元素共鸣',
    rarity: 'rare',
    description: '单局使用4种不同方块消行后，所有分数+60%',
    trigger: 'lineClear',
    effect: (context, level, state) => {
      if (state && state.uniquePieceTypes && state.uniquePieceTypes.size >= 4) {
        const multiplier = 1.6 + (level - 1) * 0.2;
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 31. 危机逆转 - 低生命奖励
  crisisReversal: {
    id: 'crisisReversal',
    name: '危机逆转',
    rarity: 'uncommon',
    description: '生命值为1时，消行分数+80%',
    trigger: 'lineClear',
    effect: (context, level, state) => {
      if (state && state.lives === 1) {
        const multiplier = 1.8 + (level - 1) * 0.3;
        return { multiplier: multiplier };
      }
      return {};
    }
  },

  // 32. 金币收割者 - 经济型回响
  goldReaper: {
    id: 'goldReaper',
    name: '金币收割者',
    rarity: 'uncommon',
    description: '每消行获得5金币，关卡结束额外获得50金币',
    trigger: 'lineClear',
    effect: (context, level, state) => {
      const goldPerLine = 5 * level;
      return { gold: goldPerLine * context.linesCleared };
    }
  },

  // ========== 防御流专属回响 ==========
  // 33. 壁垒回响 - 棋盘低矮奖励
  fortressEcho: {
    id: 'fortressEcho',
    name: '壁垒回响',
    rarity: 'uncommon',
    description: '棋盘最高点低于第8行时，消行分数+50%',
    trigger: 'lineClear',
    buildType: 'defense',
    effect: (context, level, state) => {
      if (state && state.buildType === 'defense' && state.board) {
        let highestRow = state.board.length;
        for (let r = 0; r < state.board.length; r++) {
          if (state.board[r].some(c => c !== null)) {
            highestRow = r;
            break;
          }
        }
        const boardHeight = state.board.length - highestRow;
        if (boardHeight < 8) {
          return { multiplier: 1.5 + (level - 1) * 0.2 };
        }
      }
      return {};
    }
  },

  // 34. 平衡和谐 - 左右均匀奖励
  balanceHarmony: {
    id: 'balanceHarmony',
    name: '平衡和谐',
    rarity: 'uncommon',
    description: '棋盘左右两侧高度差≤2格时，消行+0.8倍率',
    trigger: 'lineClear',
    buildType: 'defense',
    effect: (context, level, state) => {
      if (state && state.buildType === 'defense' && state.board) {
        const cols = state.board[0].length;
        const half = Math.floor(cols / 2);
        let leftHeight = 0, rightHeight = 0;
        for (let r = 0; r < state.board.length; r++) {
          for (let c = 0; c < half; c++) {
            if (state.board[r][c] !== null) { leftHeight = Math.max(leftHeight, state.board.length - r); }
          }
          for (let c = half; c < cols; c++) {
            if (state.board[r][c] !== null) { rightHeight = Math.max(rightHeight, state.board.length - r); }
          }
        }
        if (Math.abs(leftHeight - rightHeight) <= 2) {
          return { multiplier: 1.8 + (level - 1) * 0.15 };
        }
      }
      return {};
    }
  },

  // 35. 潮汐守护 - 消行降高奖励
  tideKeeper: {
    id: 'tideKeeper',
    name: '潮汐守护',
    rarity: 'rare',
    description: '每消除2行以上，额外+0.3倍率并获得3金币',
    trigger: 'lineClear',
    buildType: 'defense',
    effect: (context, level, state) => {
      if (state && state.buildType === 'defense' && context.linesCleared >= 2) {
        return { multiplier: 1 + 0.3 * (level), gold: 3 * level };
      }
      return {};
    }
  },

  // 36. 坚韧脉冲 - 存活时间奖励
  endurancePulse: {
    id: 'endurancePulse',
    name: '坚韧脉冲',
    rarity: 'common',
    description: '关卡结束时，每存活30秒+100分',
    trigger: 'levelEnd',
    buildType: 'defense',
    effect: (context, level, state) => {
      if (state && state.buildType === 'defense') {
        const survivalSeconds = Math.floor((state.levelPlayTime || 0) / 1000);
        const bonusUnits = Math.floor(survivalSeconds / 30);
        return { flat: bonusUnits * 100 * level };
      }
      return {};
    }
  },

  // 37. 磐石之心 - 消四回血
  stoneHeart: {
    id: 'stoneHeart',
    name: '磐石之心',
    rarity: 'legendary',
    description: '每次Tetris消四恢复1生命（上限3），分数+20%',
    trigger: 'tetris',
    buildType: 'defense',
    effect: (context, level, state) => {
      if (state && state.buildType === 'defense' && context.isTetris) {
        if (state.lives < 3) state.lives += 1;
        return { multiplier: 1.2 + (level - 1) * 0.1 };
      }
      return {};
    }
  },

  // 38. 低调蓄力 - 安静期奖励
  lowProfile: {
    id: 'lowProfile',
    name: '低调蓄力',
    rarity: 'common',
    description: '连续3次放置未触发消行后，下次消行+1.0倍率',
    trigger: 'lineClear',
    buildType: 'defense',
    effect: (context, level, state) => {
      if (state && state.buildType === 'defense' && (state.noLineClearStreak || 0) >= 3) {
        state.noLineClearStreak = 0;
        return { multiplier: 2 + (level - 1) * 0.3 };
      }
      return {};
    }
  },

  // ========== 风险/回报通用回响 ==========
  // 39. 赌徒边缘 - 高位高回报
  gamblerEdge: {
    id: 'gamblerEdge',
    name: '赌徒边缘',
    rarity: 'rare',
    description: '棋盘高度超过16行时消行分数×3，但锁定延迟减少50%',
    trigger: 'lineClear',
    effect: (context, level, state) => {
      if (state && state.board) {
        let highestRow = state.board.length;
        for (let r = 0; r < state.board.length; r++) {
          if (state.board[r].some(c => c !== null)) { highestRow = r; break; }
        }
        if (state.board.length - highestRow >= 16) {
          return { multiplier: 3 + (level - 1) * 0.5 };
        }
      }
      return {};
    }
  },

  // 40. 绝境之刃 - 最后一命翻盘
  desperateBlade: {
    id: 'desperateBlade',
    name: '绝境之刃',
    rarity: 'legendary',
    description: '仅剩1生命时所有分数×5，但不再能恢复生命',
    trigger: 'lineClear',
    effect: (context, level, state) => {
      if (state && state.lives === 1) {
        return { multiplier: 5 + (level - 1) * 1 };
      }
      return {};
    }
  },

  // 41. 饥饿螺旋 - 断连击反弹
  hungrySpiralEcho: {
    id: 'hungrySpiralEcho',
    name: '饥饿螺旋',
    rarity: 'rare',
    description: '连击中断后，下一次消行获得"中断次数×0.5"额外倍率',
    trigger: 'lineClear',
    effect: (context, level, state) => {
      if (state && (state.comboBreakCount || 0) > 0 && context.linesCleared > 0) {
        const bonus = state.comboBreakCount * (0.5 + (level - 1) * 0.1);
        state.comboBreakCount = 0;
        return { multiplier: 1 + bonus };
      }
      return {};
    }
  },

  // 42. 不稳定契约 - 随机方块赌博
  unstablePact: {
    id: 'unstablePact',
    name: '不稳定契约',
    rarity: 'rare',
    description: '每关随机选一种方块类型，消行时用该类型方块得分×3，其他方块-30%',
    trigger: 'lineClear',
    effect: (context, level, state) => {
      if (!state._pactPiece) {
        const types = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
        state._pactPiece = types[Math.floor(Math.random() * types.length)];
      }
      if (context.pieceType === state._pactPiece) {
        return { multiplier: 3 + (level - 1) * 0.5 };
      }
      return { multiplier: 0.7 };
    }
  },

  // 43. 岌岌可危 - 深渊高收益
  precariousPeak: {
    id: 'precariousPeak',
    name: '岌岌可危',
    rarity: 'legendary',
    description: '棋盘高于12行时每消行+200分×层高，但方块下落加快30%',
    trigger: 'lineClear',
    effect: (context, level, state) => {
      if (state && state.board) {
        let highestRow = state.board.length;
        for (let r = 0; r < state.board.length; r++) {
          if (state.board[r].some(c => c !== null)) { highestRow = r; break; }
        }
        const height = state.board.length - highestRow;
        if (height > 12) {
          return { flat: 200 * height * level };
        }
      }
      return {};
    }
  },

  // 44. 危流翻涌 - 高连击对赌
  dangerousFlow: {
    id: 'dangerousFlow',
    name: '危流翻涌',
    rarity: 'uncommon',
    description: '连击≥5时分数×2，但连击中断会立即失去5金币',
    trigger: 'combo',
    effect: (context, level, state) => {
      if (context.combo >= 5) {
        return { multiplier: 2 + (level - 1) * 0.3 };
      }
      return {};
    }
  }
};

/**
 * 创建回响实例
 * @param {string} echoId - 回响ID
 * @param {number} level - 初始等级（默认1）
 */
export function createEcho(echoId, level = 1) {
  const def = ECHO_DEFINITIONS[echoId];
  if (!def) {
    console.warn(`Unknown echo: ${echoId}`);
    return null;
  }
  const instance = {
    ...def,
    instanceId: `${echoId}_${Date.now()}_${Math.random()}`,
    level: level
  };

  instance.description = generateDescription(instance) || def.description;

  return {
    ...instance
  };
}

/**
 * 升级回响
 * @param {Object} echo - 回响实例
 * @returns {Object} 升级结果
 */
export function upgradeEcho(echo) {
  if (!echo) return null;
  
  const maxLevel = 3;
  if (echo.level >= maxLevel) {
    return { success: false, message: '已达到最高等级' };
  }
  
  echo.level += 1;
  echo.description = generateDescription(echo) || echo.description;
  return { 
    success: true, 
    message: `${echo.name} 升级到 Lv.${echo.level}`,
    newLevel: echo.level
  };
}

/**
 * 获取回响升级成本
 * @param {Object} echo - 回响实例
 * @returns {number} 升级所需金币
 */
export function getUpgradeCost(echo) {
  if (!echo) return 0;
  
  const baseCost = {
    common: 10,
    uncommon: 20,
    rare: 40,
    legendary: 80
  };
  
  const rarity = echo.rarity || 'common';
  const levelMultiplier = echo.level || 1;
  
  return (baseCost[rarity] || baseCost.common) * levelMultiplier;
}

/**
 * 生成动态描述
 * @param {Object} echo - 回响实例
 * @returns {string} 动态生成的描述
 */
export function generateDescription(echo) {
  if (!echo) return '';
  
  const level = echo.level || 1;
  const multiplier = 1 + (level - 1) * 0.5; // 每级提升50%
  
  switch (echo.id) {
    case 'jester':
      return `每次消行获得 +${Math.floor(100 * multiplier)} 分`;
    case 'comboBoost':
      return `连击时每层 +${(0.2 * multiplier).toFixed(1)} 倍率`;
    case 'tetrisFocus':
      return `四行消除（Tetris）时 +${(0.5 * multiplier).toFixed(1)} 倍率`;
    case 'steadyGain':
      return `关卡结束时 +${Math.floor(10 * multiplier)}% 总分`;
    case 'comboThreshold':
      return `连击≥3 时 +${(1 * multiplier).toFixed(1)} 倍率`;
    case 'backToBack':
      return `背靠背时 +${(0.5 * multiplier).toFixed(1)} 倍率`;
    case 'perfectionist':
      return `全清时 +${Math.floor(800 * multiplier)} 分`;
    case 'iBlessing':
      return `I 方块消行时 +${(0.5 * multiplier).toFixed(1)} 倍率`;
    case 'tBlessing':
      return `T 方块消行时 +${(0.5 * multiplier).toFixed(1)} 倍率`;
    case 'jlBlessing':
      return `J/L 方块消行时 +${(0.5 * multiplier).toFixed(1)} 倍率`;
    case 'szBlessing':
      return `S/Z 方块消行时 +${(0.5 * multiplier).toFixed(1)} 倍率`;
    case 'miser':
      return `每剩余 1 生命，关卡结束 +${Math.floor(5 * multiplier)} 金币`;
    // 速攻流回响
    case 'speedster':
      return `速攻流：下落速度+${Math.floor(50 * multiplier)}%，消行分数+${Math.floor(30 * multiplier)}%`;
    case 'lightningCombo':
      return `3秒内连续消行，每次额外+${(0.3 * multiplier).toFixed(1)}倍率`;
    case 'hardDropMaster':
      return `硬降消行时+${(0.4 * multiplier).toFixed(1)}倍率`;
    case 'timeCompression':
      return `下落速度越快，消行分数越高（最高+${Math.floor(100 * multiplier)}%）`;
    case 'chainExpert':
      return `每次消行后5秒内再次消行，分数翻${(2 + (level - 1) * 0.5).toFixed(1)}倍`;
    case 'speedDemon':
      return `下落速度超过5倍时，每次消行+${500 * level}分`;
    // 策略流回响
    case 'strategist':
      return `策略流：思考时间+${Math.floor(100 * multiplier)}%，T-Spin和全清分数+${Math.floor(50 * multiplier)}%`;
    case 'layoutMaster':
      return `使用暂留或预览后消行，+${(0.3 * multiplier).toFixed(1)}倍率`;
    case 'tSpinExpert':
      return `T-Spin消行时+${(1.0 + (level - 1) * 0.25).toFixed(1)}倍率，Mini T-Spin+${(0.5 + (level - 1) * 0.25).toFixed(1)}倍率`;
    case 'deepThinker':
      return `方块停留超过10秒后消行，+${(0.5 * multiplier).toFixed(1)}倍率`;
    case 'assemblyMaster':
      return `拼装模式下消行，每次+${200 * level}分`;
    case 'perfectPlanner':
      return `拥有3个以上预览槽时，消行分数+${Math.floor(40 * multiplier)}%`;
    // 传奇回响
    case 'blockGod':
      return `所有消行分数×${(3 + (level - 1) * 0.5).toFixed(1)}，连击不中断`;
    case 'timeLord':
      return `暂停时思考时间+${Math.floor(200 + (level - 1) * 50)}%`;
    case 'comboKing':
      return `连击层数×2计算，连击分数+${Math.floor(100 + (level - 1) * 25)}%`;
    case 'luckyStar':
      return `每次消行有${Math.floor(20 + (level - 1) * 5)}%概率触发幸运效果`;
    // 组合效果回响
    case 'doubleBlessing':
      return `同时消除I和T方块时，分数×${(2.5 + (level - 1) * 0.5).toFixed(1)}`;
    case 'elementalResonance':
      return `使用4种不同方块消行后，所有分数+${Math.floor(60 + (level - 1) * 20)}%`;
    case 'crisisReversal':
      return `生命值为1时，消行分数+${Math.floor(80 + (level - 1) * 30)}%`;
    case 'goldReaper':
      return `每消行获得${5 * level}金币，关卡结束额外获得${50 * level}金币`;
    default:
      return echo.description || '';
  }
}

/**
 * 获取所有回响 ID 列表
 */
export function getAllEchoIds() {
  return Object.keys(ECHO_DEFINITIONS);
}

/**
 * 根据稀有度筛选回响
 */
export function getEchoesByRarity(rarity) {
  return Object.values(ECHO_DEFINITIONS).filter(j => j.rarity === rarity);
}

/**
 * 根据流派筛选回响
 * @param {string} buildType - 流派类型：'speed' | 'strategy' | 'balanced'
 * @returns {Array} 该流派的专属回响列表
 */
export function getEchoesByBuildType(buildType) {
  if (buildType === 'balanced') {
    // 平衡流可以使用所有回响
    return Object.values(ECHO_DEFINITIONS);
  }
  return Object.values(ECHO_DEFINITIONS).filter(j => j.buildType === buildType);
}

/**
 * 获取通用回响（无流派限制）
 */
export function getGeneralEchoes() {
  return Object.values(ECHO_DEFINITIONS).filter(j => !j.buildType);
}

/**
 * 根据当前流派生成奖励池
 * @param {string} buildType - 当前流派
 * @param {number} count - 奖励数量
 * @returns {Array} 奖励回响列表
 */
export function generateBuildRewardPool(buildType, count = 3) {
  const rewards = [];
  
  // 根据流派选择回响
  const buildEchoes = getEchoesByBuildType(buildType);
  const generalEchoes = getGeneralEchoes();
  
  // 60%概率出现流派专属卡，40%概率出现通用卡
  for (let i = 0; i < count; i++) {
    const isBuildEcho = Math.random() < 0.6;
    const pool = isBuildEcho ? buildEchoes : generalEchoes;
    
    if (pool.length > 0) {
      const randomIndex = Math.floor(Math.random() * pool.length);
      const echoDef = pool[randomIndex];
      rewards.push(createEcho(echoDef.id));
    }
  }
  
  return rewards;
}

/**
 * 随机选择一个回响
 */
export function randomEcho(rarityWeights = { common: 0.6, uncommon: 0.3, rare: 0.1 }) {
  const rand = Math.random();
  let cumulative = 0;
  let selectedRarity = 'common';
  
  for (const [rarity, weight] of Object.entries(rarityWeights)) {
    cumulative += weight;
    if (rand <= cumulative) {
      selectedRarity = rarity;
      break;
    }
  }
  
  const echoes = getEchoesByRarity(selectedRarity);
  if (echoes.length === 0) {
    return createEcho('jester'); // 默认返回回响
  }
  
  const randomIndex = Math.floor(Math.random() * echoes.length);
  return createEcho(echoes[randomIndex].id);
}

/**
 * 计算回响效果
 * @param {string} triggerType 触发时机，默认 'lineClear'
 */
export function calculateEchoEffect(echoes, context, level, state, triggerType = 'lineClear') {
  let totalMultiplier = 1;
  let flatBonus = 0;
  let goldBonus = 0;
  let customData = {};

  for (const echo of echoes) {
    if (echo.trigger && echo.trigger !== triggerType) continue;
    
    if (echo.effect) {
      const effect = echo.effect(context, level, state);
      if (effect.multiplier) {
        totalMultiplier *= effect.multiplier;
      }
      if (effect.flat) {
        flatBonus += effect.flat;
      }
      if (effect.gold) {
        goldBonus += effect.gold;
      }
      if (effect.coords) {
        customData.coords = customData.coords ? customData.coords.concat(effect.coords) : effect.coords;
      }
    }
  }

  return {
    multiplier: totalMultiplier,
    flat: flatBonus,
    gold: goldBonus,
    ...customData
  };
}

export default {
  ECHO_DEFINITIONS,
  createEcho,
  upgradeEcho,
  getUpgradeCost,
  generateDescription,
  getAllEchoIds,
  getEchoesByRarity,
  getEchoesByBuildType,
  getGeneralEchoes,
  generateBuildRewardPool,
  randomEcho,
  calculateEchoEffect
};
