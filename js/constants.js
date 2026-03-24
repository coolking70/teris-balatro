export const COLS = 10;
export const ROWS = 20;
export const BLOCK_SIZE = 30;
export const NEXT_BLOCK_SIZE = 30;

export const SHAPES = {
  I: { shape: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], color: '#00f5ff' },
  J: { shape: [[1, 0, 0], [1, 1, 1], [0, 0, 0]], color: '#0066ff' },
  L: { shape: [[0, 0, 1], [1, 1, 1], [0, 0, 0]], color: '#ff9900' },
  O: { shape: [[1, 1], [1, 1]], color: '#ffff00' },
  S: { shape: [[0, 1, 1], [1, 1, 0], [0, 0, 0]], color: '#00ff00' },
  T: { shape: [[0, 1, 0], [1, 1, 1], [0, 0, 0]], color: '#9900ff' },
  Z: { shape: [[1, 1, 0], [0, 1, 1], [0, 0, 0]], color: '#ff0000' }
};

export const SHAPE_NAMES = Object.keys(SHAPES);

export const SCORE_TABLE = [0, 100, 300, 500, 800];
export const BASE_DROP_INTERVAL = 1000;
export const MIN_DROP_INTERVAL = 100;
export const LEVEL_LINES = 10;
export const LOCK_DELAY = 1000;

// SRS Wall Kick Data
// 每个方块类型的旋转状态：0=spawn, 1=right, 2=180, 3=left
export const WALL_KICKS = {
  // I 方块的 wall kick 数据
  I: {
    '0-1': [[0, 0], [-2, 0], [1, 0], [1, -1], [-2, 1]],
    '1-0': [[0, 0], [2, 0], [-1, 0], [-1, 1], [2, -1]],
    '1-2': [[0, 0], [-1, 0], [2, 0], [2, 1], [-1, -1]],
    '2-1': [[0, 0], [1, 0], [-2, 0], [-2, -1], [1, 1]],
    '2-3': [[0, 0], [2, 0], [-1, 0], [-1, 1], [2, -1]],
    '3-2': [[0, 0], [-2, 0], [1, 0], [1, -1], [-2, 1]],
    '3-0': [[0, 0], [1, 0], [-2, 0], [-2, -1], [1, 1]],
    '0-3': [[0, 0], [-1, 0], [2, 0], [2, 1], [-1, -1]]
  },
  // J, L, S, T, Z 方块的 wall kick 数据
  JLSTZ: {
    '0-1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    '1-0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    '1-2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    '2-1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    '2-3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    '3-2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    '3-0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    '0-3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]]
  },
  // O 方块不需要 wall kick
  O: {}
};

export function getWallKicks(pieceType, fromRotation, toRotation) {
  const key = `${fromRotation}-${toRotation}`;
  if (pieceType === 'I') {
    return WALL_KICKS.I[key] || [[0, 0]];
  } else if (pieceType === 'O') {
    return [[0, 0]];
  } else {
    return WALL_KICKS.JLSTZ[key] || [[0, 0]];
  }
}
