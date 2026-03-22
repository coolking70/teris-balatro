# 俄罗斯方块 × 小丑卡

一个把俄罗斯方块、Balatro 风格构筑、Roguelike 关卡推进和 Boss 战揉在一起的浏览器游戏原型。

## 当前状态

项目当前已经可以完整游玩以下主线流程：

- 新游戏、退出重进、Boss 挑战、奖励结算、商店购买
- 小丑卡槽、主动/被动道具、流派识别与流派专属奖励池
- Boss 血条与技能提示
- 自适应三栏布局：中间主棋盘，左右侧栏根据窗口宽度切换 2 列或 1 列
- 策略流核心能力：多预览、多暂留、拼装模式

## 最近完成的修复

- 修复退出游戏后重进时输入事件叠加，导致一次操作触发多次下落/移动的问题
- 修复布局在宽屏和常规窗口下两侧空白过大、其他窗口过大的问题
- 修复 Boss 血条信息框过高、技能提示框过大且停留过久的问题
- 修复 `行消除器`、`预览扩展`、`时间倒流`、`方块交换器`、`时间停止`、`方块炸弹` 等道具的真实生效链路
- 统一奖励/商店中的被动道具获取逻辑，被动效果获得时立即生效，不再错误进入背包
- 奖励池/商店池已按当前流派过滤，避免刷出当前流派不可用的道具
- 补全 `holdExtender` 与 `assemblyStarter` 的真实玩法，并新增拼装模式 HUD、棋盘高亮与拼装幽灵框

## 运行方式

项目目前是原生 HTML / CSS / JavaScript 结构，不依赖打包器。直接使用静态文件服务器即可：

```bash
python3 -m http.server 4173
```

然后访问：

```text
http://127.0.0.1:4173/index.html
```

## 基础操作

- `← / →`：左右移动
- `↓`：软降
- `↑`：顺时针旋转
- `Z`：逆时针旋转
- `Space`：硬降
- `C`：暂留
- `P`：暂停
- `1-5`：使用道具栏中的道具

策略流拼装模式下：

- `C`：存储当前摆好的方块
- `Space`：投放整个拼装序列

## 目录说明

- [index.html](/Users/coolking70/Documents/同步空间/teris-balatro/index.html)：页面结构与主要 HUD 容器
- [styles.css](/Users/coolking70/Documents/同步空间/teris-balatro/styles.css)：布局、面板、棋盘与视觉样式
- [js/main.js](/Users/coolking70/Documents/同步空间/teris-balatro/js/main.js)：入口、菜单、调试导出、Boss UI
- [js/game.js](/Users/coolking70/Documents/同步空间/teris-balatro/js/game.js)：核心循环、重力、锁定、暂留、拼装
- [js/item.js](/Users/coolking70/Documents/同步空间/teris-balatro/js/item.js)：道具定义与使用逻辑
- [js/run.js](/Users/coolking70/Documents/同步空间/teris-balatro/js/run.js)：奖励池、商店池、获取逻辑
- [js/runManager.js](/Users/coolking70/Documents/同步空间/teris-balatro/js/runManager.js)：关卡推进、奖励/商店 UI
- [docs/design/README.md](/Users/coolking70/Documents/同步空间/teris-balatro/docs/design/README.md)：设计文档索引
- [progress.md](/Users/coolking70/Documents/同步空间/teris-balatro/progress.md)：开发过程记录与验证摘要

## 自动化验证产物

最近一轮界面与玩法回归结果保存在 [output/web-game](/Users/coolking70/Documents/同步空间/teris-balatro/output/web-game)：

- `layout-wide.png` / `layout-normal.png`：自适应布局截图
- `item-boss-verification.json`：Boss UI 与核心道具验证
- `passive-acquire-verification.json`：奖励/商店被动道具立即生效验证
- `build-item-pool-verification.json`：流派商店/奖励池过滤验证
- `build-items-verification.json`：多暂留与拼装模式逻辑验证
- `assembly-hud-mode.png` / `assembly-hud-queue.png`：拼装 HUD 视觉验证

## 开发说明

- 仓库当前存在较多未提交的迭代改动，提交前请先看 `git status`
- `output/web-game` 中保留了最近的浏览器验证截图和 JSON，可作为回归参考
- 页面内暴露了 `window.__debugGame`、`window.render_game_to_text` 和 `window.advanceTime(ms)`，便于自动化测试
