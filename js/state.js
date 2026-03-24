import { COLS, ROWS, BASE_DROP_INTERVAL } from './constants.js';
import { resetSevenBag } from './piece.js';
import { config } from './config.js';
import { getDifficultyMultiplier } from './main.js';
import { initBuildSystem } from './build.js';

export function createBoard() {
  const board = [];
  for (let r = 0; r < ROWS; r++) {
    const row = [];
    for (let c = 0; c < COLS; c++) {
      row.push(null);
    }
    board.push(row);
  }
  return board;
}

export function createInitialState() {
  // 获取难度倍率
  const multiplier = getDifficultyMultiplier ? getDifficultyMultiplier() : 1;
  
  const state = {
    board: createBoard(),
    currentPiece: null,
    nextPiece: null,
    previewQueue: [],
    holdPiece: null,
    holdQueue: [],
    canHold: true,
    score: 0,
    lines: 0,
    level: 1,
    isPaused: false,
    isGameOver: false,
    dropInterval: BASE_DROP_INTERVAL,
    dropAccumulator: 0,
    isLocking: false,
    lockElapsed: 0,
    // 任务 1.2: 新增 Roguelike 状态字段
    combo: 0,                    // 连击数
    btb: false,                  // 背靠背状态
    lives: config.run.lives.start, // 生命值
    levelTarget: Math.floor(config.level.targets[1] * multiplier), // 当前关卡目标分数（应用难度倍率）
    gold: 0,                     // 金币
    runDepth: 1,                 // 当前关卡数（第几关）
    echoes: [],                  // 回响数组
    maxResonanceSlots: config.run.startingResonanceSlots, // 最大共鸣槽数
    items: [],                   // 道具数组
    boardHistory: [],            // 棋盘历史（用于时间倒流）
    // Boss 战字段
    boss: null,                  // Boss 状态（null 表示非 Boss 关）
    // 流派系统字段
    buildType: 'balanced',       // 当前流派：speed, strategy, balanced
    speedScore: 0,               // 速攻流分数
    strategyScore: 0,            // 策略流分数
    speedMultiplier: 1.0,        // 速度倍率
    thinkTimeMultiplier: 1.0,    // 思考时间倍率
    extraPreviewSlots: 0,        // 额外预览槽位
    extraHoldSlots: 0,           // 额外暂留槽位
    relaxedClear: 0,             // 宽松消除等级（0=正常，1=空1格，2=空2格）
    assemblyMode: false,         // 是否处于拼装模式
    assembledPieces: [],         // 拼装的方块队列
    assemblyQueue: [],           // 待依次投放的拼装方块
    gravityPaused: false,        // 重力是否暂停
    timeStopActive: false,       // 时间停止是否生效
    timeStopEndTime: null,       // 时间停止结束时间
    extraPreviewCount: 0,        // 额外预览数量（来自消耗品）
    previewBlocked: false,       // Boss技能导致的预览封锁
    comboEngineBonus: 0,         // 连击倍率额外增益
    hardDropBonus: 0,            // 硬降额外分数
    hardDropMultiplier: 1,       // 硬降分数倍率
    lockDelayMultiplier: 1,      // 锁定延迟倍率
    scoreMultiplier: 1,          // 全局得分倍率
    comboProtected: false,       // 一次性连击保护
    shiftGravityDirection: 0,    // 重力转移方向：-1左，1右，0正常
    rushModeLinesLeft: 0,        // 冲刺模式剩余需求
    usedHoldOrPreview: false,    // 当前方块周期中是否使用过暂留/预览
    lastActionWasHardDrop: false,// 上次锁定是否硬降
    currentPieceSpawnTime: 0,    // 当前方块生成时间
    lastClearTime: 0,            // 最近一次消行时间
    synthesisCores: 0,
    energyShards: 0,
    enhancementEssences: 0,
    buildEffects: {              // 流派效果缓存
      speed: { timeFactor: 1.0, scoreMultiplier: 1.0 },
      strategy: { speedFactor: 1.0, extraPreview: 0 }
    }
  };
  
  // 初始化流派系统
  initBuildSystem(state);
  
  return state;
}

export function resetState(state) {
  // 重置 7-bag
  resetSevenBag();
  
  const fresh = createInitialState();
  
  // 深拷贝所有状态字段，确保完全重置
  Object.keys(fresh).forEach((key) => {
    const value = fresh[key];
    if (Array.isArray(value)) {
      // 数组需要深拷贝
      state[key] = JSON.parse(JSON.stringify(value));
    } else if (value !== null && typeof value === 'object') {
      // 对象需要深拷贝
      state[key] = JSON.parse(JSON.stringify(value));
    } else {
      // 基本类型直接赋值
      state[key] = value;
    }
  });
}
