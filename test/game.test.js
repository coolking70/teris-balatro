// 游戏功能测试脚本
// 在浏览器控制台运行这些测试

import { JOKER_DEFINITIONS, createJoker, calculateJokerEffect } from '../js/joker/index.js';
import { ITEM_DEFINITIONS } from '../js/run.js';
import { config } from '../js/config.js';

// 测试小丑卡系统
function testJokerSystem() {
  console.log('=== 小丑卡系统测试 ===');
  
  // 测试 1: 检查所有小丑卡定义
  const jokerIds = Object.keys(JOKER_DEFINITIONS);
  console.log(`小丑卡数量：${jokerIds.length}`);
  console.log('小丑卡列表:', jokerIds);
  
  // 测试 2: 创建小丑卡实例
  const jester = createJoker('jester');
  console.log('创建小丑:', jester);
  
  // 测试 3: 计算小丑卡效果
  const jokers = [jester];
  const context = { linesCleared: 2, pieceType: 'I', isPerfectClear: false, combo: 3, btb: true, isTetris: false };
  const effect = calculateJokerEffect(jokers, context, 1, { lives: 2 });
  console.log('小丑卡效果:', effect);
  
  // 测试 4: 稀有度筛选
  const commonJokers = Object.values(JOKER_DEFINITIONS).filter(j => j.rarity === 'common');
  const uncommonJokers = Object.values(JOKER_DEFINITIONS).filter(j => j.rarity === 'uncommon');
  console.log(`普通卡：${commonJokers.length}, 罕见卡：${uncommonJokers.length}`);
  
  console.log('小丑卡系统测试完成\n');
}

// 测试道具系统
function testItemSystem() {
  console.log('=== 道具系统测试 ===');
  
  const itemIds = Object.keys(ITEM_DEFINITIONS);
  console.log(`道具数量：${itemIds.length}`);
  console.log('道具列表:', itemIds);
  
  // 按类型分类
  const consumables = Object.values(ITEM_DEFINITIONS).filter(i => i.type === 'consumable');
  const passives = Object.values(ITEM_DEFINITIONS).filter(i => i.type === 'passive');
  const actives = Object.values(ITEM_DEFINITIONS).filter(i => i.type === 'active');
  
  console.log(`消耗品：${consumables.length}, 被动：${passives.length}, 主动：${actives.length}`);
  
  console.log('道具系统测试完成\n');
}

// 测试配置
function testConfig() {
  console.log('=== 配置测试 ===');
  
  console.log('关卡目标:', config.level.targets);
  console.log('生命配置:', config.run.lives);
  console.log('小丑配置:', config.joker);
  console.log('Boss 配置:', config.boss);
  
  console.log('配置测试完成\n');
}

// 运行所有测试
function runAllTests() {
  console.log('开始运行游戏功能测试...\n');
  
  testConfig();
  testJokerSystem();
  testItemSystem();
  
  console.log('所有测试完成！');
}

// 导出测试函数
export { testJokerSystem, testItemSystem, testConfig, runAllTests };

// 如果在浏览器中直接运行
if (typeof window !== 'undefined') {
  window.runAllTests = runAllTests;
  window.testJokerSystem = testJokerSystem;
  window.testItemSystem = testItemSystem;
  window.testConfig = testConfig;
}

export default runAllTests;