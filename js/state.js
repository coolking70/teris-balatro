import { COLS, ROWS, BASE_DROP_INTERVAL } from './constants.js';
import { resetSevenBag } from './piece.js';
import { config } from './config.js';
import { getDifficultyMultiplier } from './main.js';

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
  
  return {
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
    boss: null                   // Boss 状态（null 表示非 Boss 关）
  };
}

export function resetState(state) {
  // 重置 7-bag
  resetSevenBag();
  
  const fresh = createInitialState();
  Object.keys(fresh).forEach((key) => {
    state[key] = fresh[key];
  });
}
