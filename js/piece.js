import { COLS, SHAPES, SHAPE_NAMES, getWallKicks } from './constants.js';
import { collision } from './board.js';

// 7 种方块的原始形状（rotation 0）
const ORIGINAL_SHAPES = {
  I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
  J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
  L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
  O: [[1, 1], [1, 1]],
  S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
  T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
  Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]]
};

export class Piece {
  constructor(type) {
    this.type = type;
    // 使用原始形状的深拷贝
    this.shape = ORIGINAL_SHAPES[type].map(row => [...row]);
    this.color = SHAPES[type].color;
    this.x = Math.floor(COLS / 2) - Math.floor(this.shape[0].length / 2);
    this.y = 0;
    this.rotation = 0; // 0: spawn, 1: right, 2: 180, 3: left
  }

  // 顺时针旋转形状
  rotateShape(shape) {
    const n = shape.length;
    const rotated = [];
    for (let i = 0; i < n; i++) {
      rotated[i] = [];
      for (let j = 0; j < n; j++) {
        rotated[i][j] = shape[n - 1 - j][i];
      }
    }
    return rotated;
  }

  // 获取旋转后的形状（不修改当前状态）
  getRotatedShape() {
    return this.rotateShape(this.shape);
  }

  // 获取下一个旋转状态
  getNextRotation() {
    return (this.rotation + 1) % 4;
  }

  // SRS 旋转系统，带 wall kick
  tryRotate(state) {
    const fromRotation = this.rotation;
    const toRotation = this.getNextRotation();
    const rotatedShape = this.rotateShape(this.shape);
    
    // 获取 wall kick 测试列表
    const kicks = getWallKicks(this.type, fromRotation, toRotation);
    
    // 依次测试每个 kick 偏移
    // SRS 坐标系：y 向上为正，画布坐标系：y 向下为正
    // 所以应用 kick 时：x + kickX, y - kickY
    for (const [kickX, kickY] of kicks) {
      const testX = this.x + kickX;
      const testY = this.y - kickY;
      
      if (!collision(state, this, testX - this.x, testY - this.y, rotatedShape)) {
        this.shape = rotatedShape;
        this.x = testX;
        this.y = testY;
        this.rotation = toRotation;
        return true;
      }
    }
    
    return false;
  }

  // 逆时针旋转（用于 SRS 的 reverse kick）
  tryRotateReverse(state) {
    const fromRotation = this.rotation;
    const toRotation = (this.rotation + 3) % 4; // 逆时针
    const rotatedShape = this.rotateShape(this.rotateShape(this.rotateShape(this.shape)));
    
    // 获取反向的 wall kick 测试列表
    const kicks = getWallKicks(this.type, fromRotation, toRotation);
    
    // SRS 坐标系：y 向上为正，画布坐标系：y 向下为正
    // 所以应用 kick 时：x + kickX, y - kickY
    for (const [kickX, kickY] of kicks) {
      const testX = this.x + kickX;
      const testY = this.y - kickY;
      
      if (!collision(state, this, testX - this.x, testY - this.y, rotatedShape)) {
        this.shape = rotatedShape;
        this.x = testX;
        this.y = testY;
        this.rotation = toRotation;
        return true;
      }
    }
    
    return false;
  }
}

// 7-bag 随机袋生成器
export class SevenBag {
  constructor() {
    this.bag = [];
    this.refillBag();
  }

  // 补充袋子（添加 7 种方块并打乱）
  refillBag() {
    const pieces = [...SHAPE_NAMES];
    // Fisher-Yates 洗牌算法
    for (let i = pieces.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
    }
    this.bag = pieces;
  }

  // 取出下一个方块
  next() {
    if (this.bag.length === 0) {
      this.refillBag();
    }
    return this.bag.pop();
  }

  // 预览下一个方块（不取出）
  peek() {
    if (this.bag.length === 0) {
      this.refillBag();
    }
    return this.bag[this.bag.length - 1];
  }

  // 重置袋子
  reset() {
    this.bag = [];
    this.refillBag();
  }
}

// 使用 7-bag 机制生成方块
const sevenBag = new SevenBag();

export function randomPiece() {
  const type = sevenBag.next();
  return new Piece(type);
}

// 重置 7-bag（用于新游戏）
export function resetSevenBag() {
  sevenBag.reset();
}

// 获取下一个方块类型（用于预览）
export function getNextPieceType() {
  return sevenBag.peek();
}