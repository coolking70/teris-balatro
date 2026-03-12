
## 项目概述
基于俄罗斯方块核心玩法，加入 Roguelike 元素（小丑卡、道具、关卡、Boss 战）的游戏。

## 已完成功能

### 基础框架与状态 (任务 1)
- ✅ 模块化代码结构（js/ 目录）
- ✅ 游戏状态管理（state.js）
- ✅ 配置系统（config.js）
- ✅ 棋盘系统（board.js）
- ✅ 方块系统（piece.js）
- ✅ 游戏循环（game.js）
- ✅ 渲染系统（render.js）
- ✅ 输入系统（input.js）
- ✅ 主程序入口（main.js）

### 计分与结算顺序 (任务 2)
- ✅ 基础计分系统（scoring.js）
- ✅ 消行计分逻辑
- ✅ 全清检测与奖励

### 连击与背靠背 (任务 3)
- ✅ 连击计数器（combo）
- ✅ 背靠背状态（btb）
- ✅ 连击加分机制
- ✅ B2B 加分机制（1.5 倍）

### 小丑卡最小系统 (任务 4)
- ✅ 小丑卡模块（js/joker/index.js）
- ✅ 12 张 MVP 小丑卡定义：
  - 小丑（jester）- 每行消除 +100 分
  - 连击增幅（comboBoost）- 连击时每层 +0.2 倍率
  - 四行专注（tetrisFocus）- Tetris 时 +0.5 倍率
  - 稳定收益（steadyGain）- 关卡结束时 +10% 总分
  - 连击阈值（comboThreshold）- 连击≥3 时 +1 倍率
  - 背靠背（backToBack）- B2B 时 +0.5 倍率
  - 完美主义（perfectionist）- 全清时 +800 分
  - I 祝福（iBlessing）- I 方块消行时 +0.5 倍率
  - T 祝福（tBlessing）- T 方块消行时 +0.5 倍率
  - JL 祝福（jlBlessing）- J/L 方块消行时 +0.5 倍率
  - SZ 祝福（szBlessing）- S/Z 方块消行时 +0.5 倍率
  - 守财奴（miser）- 每剩余 1 生命，关卡结束 +5 金币
- ✅ 小丑卡效果计算与集成

### 奖励与商店 (任务 5)
- ✅ 奖励池生成（createRewardPool）
- ✅ 奖励选择 UI（reward-screen）
- ✅ 商店界面（shop-screen）
- ✅ 道具购买逻辑
- ✅ 道具使用逻辑

### 关卡流程 (任务 6)
- ✅ 关卡管理器（runManager.js）
- ✅ 关卡转换逻辑（nextLevel）
- ✅ 关卡失败处理（levelFail）
- ✅ 奖励选择界面集成
- ✅ 商店界面集成

### Boss 战 (任务 7)
- ✅ Boss 模块（boss.js）
- ✅ 方块巨人 Boss 状态
- ✅ Boss 技能系统：
  - 岩石打击（rockStrike）- 添加 2 行垃圾行
  - 重力场（gravityField）- 加速方块下落
  - 方块震动（quake）- 随机移动当前方块
  - 时间扭曲（timeWarp）- 增加锁定延迟
- ✅ Boss 战触发与结束逻辑
- ✅ Boss 战集成到游戏循环

### 存档系统 (任务 9)
- ✅ 存档模块（save.js）
- ✅ localStorage 保存/加载
- ✅ 自动保存功能
- ✅ 存档信息管理

### 道具系统 (任务 8)
- ✅ 道具模块（item.js）
- ✅ 10 种道具全部实现：
  - 方块炸弹（bomb）- 消除 3x3 区域
  - 行消除器（lineClear）- 消除指定行
  - 时间停止（timeStop）- 暂停重力 10 秒
  - 预览扩展（previewExtend）- 显示更多预览方块
  - 卡槽扩展（slotExtend）- 增加小丑卡卡槽
  - 金币袋（coinBag）- 增加金币获取
  - 连击引擎（comboEngine）- 连击加成
  - 硬降专家（hardDropPro）- 硬降加分
  - 方块交换器（pieceSwap）- 交换当前和下一个方块
  - 时间倒流（timeRewind）- 回退到之前状态
- ✅ 道具使用 UI（道具栏、快捷键 1-5）
- ✅ 道具效果动画和提示

### 动画系统
- ✅ 动画模块（animation.js）
- ✅ 粒子效果系统
- ✅ 消行动画（Single/Double/Triple/Tetris）
- ✅ 连击动画（Combo）
- ✅ B2B 动画（Back-to-Back）
- ✅ T-Spin 动画
- ✅ Perfect Clear 动画
- ✅ 升级动画（Level Up）
- ✅ 浮动文字效果

### 测试 (任务 10)
- ✅ 测试脚本（test/game.test.js）
- ✅ 小丑卡系统测试
- ✅ 道具系统测试
- ✅ 配置测试

## 文件结构

```
teris machine/
├── index.html          # 主页面（含 UI 元素）
├── styles.css          # 样式文件
├── js/
│   ├── main.js         # 入口文件
│   ├── game.js         # 游戏循环与逻辑
│   ├── state.js        # 状态管理
│   ├── board.js        # 棋盘逻辑
│   ├── piece.js        # 方块定义
│   ├── render.js       # 渲染系统
│   ├── input.js        # 输入处理
│   ├── constants.js    # 常量定义
│   ├── config.js       # 游戏配置
│   ├── scoring.js      # 计分系统
│   ├── run.js          # 肉鸽关卡管理
│   ├── runManager.js   # 关卡流程管理器
│   ├── boss.js         # Boss 战模块
│   ├── save.js         # 存档系统
│   ├── item.js         # 道具系统
│   ├── animation.js    # 动画系统
│   └── joker/
│       └── index.js    # 小丑卡系统
├── test/
│   └── game.test.js    # 测试脚本
└── docs/
    └── design/         # 设计文档
```

## 待完成功能

### 道具系统集成 (任务 8) ✅
- ✅ 道具使用 UI（道具栏、快捷键 1-5）
- ✅ 道具效果实现（10 种道具全部可用）
- ✅ 道具与 Boss 战交互（时间停止、炸弹等）

### 完善与优化
- ✅ UI 美化与动画（粒子效果、浮动文字、消行动画）
- [ ] 音效系统
- [ ] 更多 Boss 类型
- [ ] 更多小丑卡
- [ ] 更多道具
- [ ] 成就系统
- [ ] 数据统计

### 技术优化
- [ ] 性能优化
- [ ] 移动端适配
- [ ] PWA 支持
- [ ] 离线游玩

## 游戏配置

### 关卡目标分数
- 第 1 关：1000
- 第 2 关：3000
- 第 3 关：6000
- 第 4 关：Boss 战（10000）

### 生命与金币
- 初始生命：3
- 初始金币：0
- 初始卡槽：5

### Boss 配置
- HP：10000
- 技能间隔：15 秒
- 技能列表：岩石打击、重力场、方块震动、时间扭曲

## 运行方式

1. 使用浏览器打开 `index.html`
2. 点击"开始游戏"按钮
3. 使用键盘控制方块：
   - ← → / A D：移动
   - ↑ / W：顺时针旋转
   - Z：逆时针旋转
   - ↓ / S：加速下落
   - 空格：直接掉落
   - C：暂留方块
   - P：暂停
   - 1-5：使用道具（对应道具栏位置）

## 测试方式

在浏览器控制台运行：
```javascript
