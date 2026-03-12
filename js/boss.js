// Boss 战模块 - 方块巨人
// 参考文档：docs/design/11-实现清单与配置表.md

import { config } from './config.js';

/**
 * 创建 Boss 状态
 */
export function createBossState() {
  return {
    isActive: false,
    hp: config.boss.golem.hp,
    maxHp: config.boss.golem.hp,
    skillTimer: 0,
    skillInterval: config.boss.golem.skillMs,
    currentSkill: null,
    isSkillActive: false
  };
}

/**
 * Boss 技能：垃圾行攻击
 * 在棋盘底部添加垃圾行（顶部行被挤出）
 */
export function skillRockStrike(state) {
  const garbageLines = 2; // 添加 2 行垃圾
  
  for (let i = 0; i < garbageLines; i++) {
    // 移除最顶部一行
    state.board.shift();

    // 在底部添加垃圾行（中间有一个空洞）
    const garbageRow = Array(10).fill('garbage');
    const holeIndex = Math.floor(Math.random() * 10);
    garbageRow[holeIndex] = null;
    state.board.push(garbageRow);
  }
  
  return {
    name: 'rockStrike',
    message: '方块巨人使用岩石打击！垃圾行来袭！',
    damage: 0
  };
}

/**
 * Boss 技能：重力场
 * 加速方块下落
 */
export function skillGravityField(state, originalDropInterval) {
  const newInterval = Math.max(100, originalDropInterval / 3); // 加速到 1/3
  
  return {
    name: 'gravityField',
    message: '方块巨人使用重力场！速度加快！',
    dropInterval: newInterval,
    duration: 10000 // 持续 10 秒
  };
}

/**
 * Boss 技能：方块震动
 * 随机移动当前方块
 */
export function skillQuake(state) {
  if (!state.currentPiece) return null;
  
  const directions = [-1, 1];
  const dx = directions[Math.floor(Math.random() * directions.length)];
  
  // 尝试移动方块
  // 注意：这里不直接修改，因为需要碰撞检测
  return {
    name: 'quake',
    message: '方块巨人引发震动！',
    dx: dx
  };
}

/**
 * Boss 技能：时间扭曲
 * 暂停方块锁定
 */
export function skillTimeWarp(state) {
  return {
    name: 'timeWarp',
    message: '方块巨人扭曲时间！锁定延迟增加！',
    lockDelayMultiplier: 2,
    duration: 8000
  };
}

/**
 * 获取 Boss 技能
 */
export function getBossSkill(skillName) {
  const skills = {
    rockStrike: skillRockStrike,
    gravityField: skillGravityField,
    quake: skillQuake,
    timeWarp: skillTimeWarp
  };
  return skills[skillName] || null;
}

/**
 * 更新 Boss 状态
 */
export function updateBoss(boss, ms, state) {
  if (!boss.isActive) return null;
  
  boss.skillTimer += ms;
  
  if (boss.skillTimer >= boss.skillInterval && !boss.isSkillActive) {
    boss.skillTimer = 0;
    
    // 随机选择技能
    const skillNames = config.boss.golem.skills;
    const randomSkill = skillNames[Math.floor(Math.random() * skillNames.length)];
    const skillFn = getBossSkill(randomSkill);
    
    if (skillFn) {
      const result = skillFn(state);
      boss.currentSkill = randomSkill;
      return result;
    }
  }
  
  return null;
}

/**
 * 检查 Boss 是否被击败
 * Boss 的 HP = 剩余目标分数
 */
export function checkBossDefeated(boss, state) {
  if (!boss.isActive) return false;
  
  // Boss 战的 HP 就是目标分数
  // 当分数达到目标时，Boss 被击败
  return state.score >= boss.hp;
}

/**
 * Boss 战开始
 */
export function startBossFight(state) {
  const boss = createBossState();
  boss.isActive = true;
  boss.hp = config.boss.golem.hp;
  state.levelTarget = boss.hp;
  return boss;
}

/**
 * Boss 战结束
 */
export function endBossFight(boss, state) {
  boss.isActive = false;
  // 给予 Boss 战奖励
  state.gold += 100;
  return {
    message: '恭喜！你击败了方块巨人！',
    goldReward: 100
  };
}

export default {
  createBossState,
  skillRockStrike,
  skillGravityField,
  skillQuake,
  skillTimeWarp,
  getBossSkill,
  updateBoss,
  checkBossDefeated,
  startBossFight,
  endBossFight
};
