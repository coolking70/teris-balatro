// Boss 战模块 - 多Boss系统
// 参考文档：docs/design/11-实现清单与配置表.md

import { config } from './config.js';

// ==================== Boss 技能定义 ====================

/**
 * 方块巨人技能：岩石打击 - 添加垃圾行
 */
export function skillRockStrike(state) {
  const garbageLines = 2;
  
  for (let i = 0; i < garbageLines; i++) {
    state.board.shift();
    const garbageRow = Array(10).fill('garbage');
    const holeIndex = Math.floor(Math.random() * 10);
    garbageRow[holeIndex] = null;
    state.board.push(garbageRow);
  }
  
  return {
    name: 'rockStrike',
    message: '方块巨人使用岩石打击！垃圾行来袭！',
    visual: 'shake',
    damage: 0
  };
}

/**
 * 方块巨人技能：重力场 - 加速下落
 */
export function skillGravityField(state, originalDropInterval) {
  const newInterval = Math.max(100, originalDropInterval / 3);
  
  return {
    name: 'gravityField',
    message: '方块巨人使用重力场！速度加快！',
    visual: 'speedLines',
    dropInterval: newInterval,
    duration: 10000
  };
}

/**
 * 方块巨人技能：方块震动 - 随机移动
 */
export function skillQuake(state) {
  if (!state.currentPiece) return null;
  
  const directions = [-1, 1];
  const dx = directions[Math.floor(Math.random() * directions.length)];
  
  return {
    name: 'quake',
    message: '方块巨人引发震动！',
    visual: 'shake',
    dx: dx
  };
}

/**
 * 方块巨人技能：时间扭曲 - 增加锁定延迟
 */
export function skillTimeWarp(state) {
  return {
    name: 'timeWarp',
    message: '方块巨人扭曲时间！锁定延迟增加！',
    visual: 'clock',
    lockDelayMultiplier: 2,
    duration: 8000
  };
}

// ==================== 时间法师技能 ====================

/**
 * 时间法师技能：时间冻结 - 暂停当前方块
 */
export function skillTimeFreeze(state) {
  return {
    name: 'timeFreeze',
    message: '时间法师冻结了时间！当前方块被锁定！',
    visual: 'freeze',
    freezePiece: true,
    duration: 5000
  };
}

/**
 * 时间法师技能：时间加速 - 极快下落
 */
export function skillTimeAccelerate(state) {
  return {
    name: 'timeAccelerate',
    message: '时间法师加速时间！方块极速下落！',
    visual: 'speedLines',
    dropInterval: 50,
    duration: 6000
  };
}

/**
 * 时间法师技能：回溯 - 撤销最近操作
 */
export function skillRewind(state) {
  // 移除最上面3行非空行
  let rowsRemoved = 0;
  for (let y = state.board.length - 1; y >= 0 && rowsRemoved < 3; y--) {
    if (state.board[y].some(cell => cell !== null)) {
      state.board[y] = Array(10).fill(null);
      rowsRemoved++;
    }
  }
  
  return {
    name: 'rewind',
    message: '时间法师回溯时间！你的努力被抹除！',
    visual: 'rewind',
    rowsRemoved: rowsRemoved
  };
}

/**
 * 时间法师技能：悖论 - 随机交换预览
 */
export function skillParadox(state) {
  return {
    name: 'paradox',
    message: '时间法师制造悖论！下一个方块被改变！',
    visual: 'glitch',
    changeNextPiece: true
  };
}

// ==================== 空间扭曲者技能 ====================

/**
 * 空间扭曲者技能：传送 - 随机传送当前方块
 */
export function skillTeleport(state) {
  if (!state.currentPiece) return null;
  
  const newX = Math.floor(Math.random() * 8) + 1;
  
  return {
    name: 'teleport',
    message: '空间扭曲者传送了你的方块！',
    visual: 'teleport',
    teleportX: newX
  };
}

/**
 * 空间扭曲者技能：镜像 - 水平翻转棋盘
 */
export function skillMirror(state) {
  // 镜像每一行
  for (let y = 0; y < state.board.length; y++) {
    state.board[y] = state.board[y].reverse();
  }
  
  // 镜像当前方块位置
  if (state.currentPiece) {
    state.currentPiece.x = 9 - state.currentPiece.x - (state.currentPiece.shape[0].length - 1);
  }
  
  return {
    name: 'mirror',
    message: '空间扭曲者镜像了空间！',
    visual: 'mirror'
  };
}

/**
 * 空间扭曲者技能：收缩 - 缩小可用空间
 */
export function skillShrink(state) {
  // 在左右各添加一列障碍
  for (let y = 0; y < state.board.length; y++) {
    state.board[y][0] = 'wall';
    state.board[y][9] = 'wall';
  }
  
  return {
    name: 'shrink',
    message: '空间扭曲者收缩了空间！',
    visual: 'shrink',
    duration: 12000
  };
}

/**
 * 空间扭曲者技能：重力转移 - 改变重力方向
 */
export function skillGravityShift(state) {
  return {
    name: 'gravityShift',
    message: '空间扭曲者改变了重力！小心侧向移动！',
    visual: 'rotate',
    shiftGravity: true,
    duration: 8000
  };
}

// ==================== 方块吞噬者技能 ====================

/**
 * 方块吞噬者技能：吞噬 - 吃掉已放置的方块
 */
export function skillDevour(state) {
  // 随机吃掉一些已放置的方块
  let devoured = 0;
  for (let y = 15; y < state.board.length; y++) {
    for (let x = 0; x < 10; x++) {
      if (state.board[y][x] !== null && state.board[y][x] !== 'garbage' && Math.random() < 0.3) {
        state.board[y][x] = null;
        devoured++;
      }
    }
  }
  
  return {
    name: 'devour',
    message: '方块吞噬者吞噬了你的方块！',
    visual: 'devour',
    devoured: devoured
  };
}

/**
 * 方块吞噬者技能：再生 - 恢复HP
 */
export function skillRegenerate(state, boss) {
  const healAmount = 500;
  boss.hp = Math.min(boss.maxHp, boss.hp + healAmount);
  
  return {
    name: 'regenerate',
    message: '方块吞噬者吞噬方块恢复生命！',
    visual: 'heal',
    healAmount: healAmount
  };
}

/**
 * 方块吞噬者技能：饥饿 - 加速技能释放
 */
export function skillHunger(state, boss) {
  boss.skillInterval = Math.max(5000, boss.skillInterval - 3000);
  
  return {
    name: 'hunger',
    message: '方块吞噬者更加饥饿了！技能释放加快！',
    visual: 'rage'
  };
}

/**
 * 方块吞噬者技能：腐蚀 - 将方块变成垃圾
 */
export function skillCorruption(state) {
  // 将一些已放置方块变成垃圾
  let corrupted = 0;
  for (let y = 10; y < state.board.length; y++) {
    for (let x = 0; x < 10; x++) {
      if (state.board[y][x] !== null && state.board[y][x] !== 'garbage' && Math.random() < 0.2) {
        state.board[y][x] = 'garbage';
        corrupted++;
      }
    }
  }
  
  return {
    name: 'corruption',
    message: '方块吞噬者腐蚀了你的方块！',
    visual: 'corrupt',
    corrupted: corrupted
  };
}

// ==================== 技能注册表 ====================

const SKILL_REGISTRY = {
  // 方块巨人
  rockStrike: skillRockStrike,
  gravityField: skillGravityField,
  quake: skillQuake,
  timeWarp: skillTimeWarp,
  // 时间法师
  timeFreeze: skillTimeFreeze,
  timeAccelerate: skillTimeAccelerate,
  rewind: skillRewind,
  paradox: skillParadox,
  // 空间扭曲者
  teleport: skillTeleport,
  mirror: skillMirror,
  shrink: skillShrink,
  gravityShift: skillGravityShift,
  // 方块吞噬者
  devour: skillDevour,
  regenerate: skillRegenerate,
  hunger: skillHunger,
  corruption: skillCorruption
};

/**
 * 获取 Boss 技能
 */
export function getBossSkill(skillName) {
  return SKILL_REGISTRY[skillName] || null;
}

// ==================== Boss 工厂 ====================

/**
 * Boss 类型枚举
 */
export const BOSS_TYPES = {
  GOLEM: 'golem',
  CHRONOMANCER: 'chronomancer',
  WARPER: 'warper',
  DEVOURER: 'devourer'
};

/**
 * 创建 Boss 状态
 * @param {string} bossType - Boss类型
 */
export function createBossState(bossType = BOSS_TYPES.GOLEM) {
  const bossConfig = config.boss[bossType];
  if (!bossConfig) {
    console.warn(`Unknown boss type: ${bossType}, using default`);
    bossType = BOSS_TYPES.GOLEM;
  }
  
  const config_data = config.boss[bossType];
  
  return {
    type: bossType,
    isActive: false,
    hp: config_data.hp,
    maxHp: config_data.hp,
    skillTimer: 0,
    skillInterval: config_data.skillMs,
    currentSkill: null,
    isSkillActive: false,
    name: config_data.name,
    description: config_data.description,
    theme: config_data.theme,
    skills: config_data.skills
  };
}

/**
 * 随机选择 Boss 类型
 */
export function randomBossType() {
  const types = Object.values(BOSS_TYPES);
  return types[Math.floor(Math.random() * types.length)];
}

/**
 * 获取 Boss 列表（用于选择）
 */
export function getBossList() {
  return Object.entries(config.boss).map(([key, data]) => ({
    id: key,
    name: data.name,
    description: data.description,
    hp: data.hp,
    theme: data.theme
  }));
}

// ==================== Boss 战斗逻辑 ====================

/**
 * 更新 Boss 状态
 */
export function updateBoss(boss, ms, state) {
  if (!boss.isActive) return null;
  
  boss.skillTimer += ms;
  
  if (boss.skillTimer >= boss.skillInterval && !boss.isSkillActive) {
    boss.skillTimer = 0;
    
    // 从Boss的技能列表中随机选择
    const skillNames = boss.skills || config.boss[boss.type].skills;
    const randomSkill = skillNames[Math.floor(Math.random() * skillNames.length)];
    const skillFn = getBossSkill(randomSkill);
    
    if (skillFn) {
      const result = skillFn(state, boss);
      boss.currentSkill = randomSkill;
      return result;
    }
  }
  
  return null;
}

/**
 * 检查 Boss 是否被击败
 */
export function checkBossDefeated(boss, state) {
  if (!boss.isActive) return false;
  return state.score >= boss.hp;
}

/**
 * Boss 战开始
 */
export function startBossFight(state, bossType = null) {
  const type = bossType || randomBossType();
  const boss = createBossState(type);
  boss.isActive = true;
  state.levelTarget = boss.hp;
  
  return {
    boss: boss,
    message: `${boss.name} 出现了！${boss.description}`
  };
}

/**
 * Boss 战结束
 */
export function endBossFight(boss, state) {
  boss.isActive = false;
  const goldReward = 100 + Math.floor(boss.maxHp / 100);
  state.gold += goldReward;
  
  return {
    message: `恭喜！你击败了 ${boss.name}！`,
    goldReward: goldReward,
    bossName: boss.name
  };
}

export default {
  BOSS_TYPES,
  createBossState,
  randomBossType,
  getBossList,
  getBossSkill,
  updateBoss,
  checkBossDefeated,
  startBossFight,
  endBossFight,
  // 导出所有技能函数（用于测试）
  skillRockStrike,
  skillGravityField,
  skillQuake,
  skillTimeWarp,
  skillTimeFreeze,
  skillTimeAccelerate,
  skillRewind,
  skillParadox,
  skillTeleport,
  skillMirror,
  skillShrink,
  skillGravityShift,
  skillDevour,
  skillRegenerate,
  skillHunger,
  skillCorruption
};
