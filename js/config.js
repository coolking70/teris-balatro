// 游戏配置模块 - MVP 配置键
// 参考文档：docs/design/11-实现清单与配置表.md

export const config = {
  // 场地配置
  board: {
    rows: 20,
    cols: 10
  },

  // 出块配置
  piece: {
    randomizer: '7bag'
  },

  // 旋转配置
  rotation: {
    system: 'SRS'
  },

  // 重力配置
  gravity: {
    baseMs: 1000,
    minMs: 100
  },

  // 等级配置
  level: {
    linesPerLevel: 10,
    targets: [0, 3000, 4500, 6500, 9000] // 索引 0 不用，1-4 关目标
  },

  // 计分配置
  score: {
    softDrop: 1,      // 软降每格加分
    hardDrop: 2,      // 硬降每格加分
    lineClear: [0, 100, 300, 500, 800], // 行消除基础分
    comboStep: 0.5,   // 连击倍率增量
    b2b: 1.5,         // 背靠背倍率
    perfectClear: 1000 // 全清固定加分
  },

  // 小丑卡配置
  joker: {
    basic: { flatPerLine: 100 },
    combo: { multiplierAdd: 0.2, threshold: 3 },
    tetris: { multiplierAdd: 0.5 },
    end: { scoreBonus: 0.1 },
    b2b: { multiplierAdd: 0.5 },
    pc: { flatBonus: 800 },
    piece: {
      I: { multiplierAdd: 0.5 },
      T: { multiplierAdd: 0.5 },
      JL: { multiplierAdd: 0.5 },
      SZ: { multiplierAdd: 0.5 }
    },
    econ: { lifeGold: 5 }
  },

  // 关卡配置（保留入口字段用于兼容，后续移除）
  // level.targets 已合并到 level 配置

  // 运行配置
  run: {
    lives: {
      start: 3,
      failPenalty: 1
    },
    maxJokerSlots: 10,
    startingJokerSlots: 5
  },

  // Boss 配置
  boss: {
    // 方块巨人 - 物理攻击型
    golem: {
      name: '方块巨人',
      description: '由无数方块组成的巨大怪物，擅长物理攻击',
      hp: 9000,
      skillMs: 20000,
      skills: ['rockStrike', 'gravityField', 'quake', 'timeWarp'],
      theme: '#8B4513'
    },
    // 时间法师 - 时间操控型
    chronomancer: {
      name: '时间法师',
      description: '掌控时间流速的神秘法师，能扭曲游戏节奏',
      hp: 10000,
      skillMs: 18000,
      skills: ['timeFreeze', 'timeAccelerate', 'rewind', 'paradox'],
      theme: '#4B0082'
    },
    // 空间扭曲者 - 空间操控型
    warper: {
      name: '空间扭曲者',
      description: '能扭曲空间的异界生物，改变棋盘形态',
      hp: 11000,
      skillMs: 22000,
      skills: ['teleport', 'mirror', 'shrink', 'gravityShift'],
      theme: '#2E8B57'
    },
    // 方块吞噬者 - 贪婪型
    devourer: {
      name: '方块吞噬者',
      description: '贪婪的怪物，吞噬方块来恢复生命',
      hp: 8000,
      skillMs: 15000,
      skills: ['devour', 'regenerate', 'hunger', 'corruption'],
      theme: '#8B0000'
    }
  },

  // 道具配置
  item: {
    bomb: { size: 3 },
    rowClear: { count: 1 },
    timeStop: { ms: 10000 },
    preview: { count: 3 },
    slotExpand: { add: 1 },
    coinBag: { add: 20 },
    comboEngine: { add: 0.2 },
    hardDrop: { add: 2 },
    swap: { enabled: true },
    rewind: { uses: 1 }
  }
};

export default config;
