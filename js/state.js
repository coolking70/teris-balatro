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
    holdPiece: null,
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
    jokers: [],                  // 小丑卡数组
    maxJokerSlots: config.run.startingJokerSlots, // 最大卡槽数
    items: [],                   // 道具数组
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
    gravityPaused: false,        // 重力是否暂停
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
