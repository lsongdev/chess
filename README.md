# 中国象棋 · Xiangqi

轻量的网页中国象棋，原生 ES Modules + SVG + CSS，无第三方运行时依赖，无构建流程。设置控件使用公共样式库的固定版本副本。

## 功能

- 默认红方对电脑（黑方），可切换双人同屏对弈并记住选择；四种难度。
- 马腿、象眼、九宫、过河、炮架、将帅照面、自陷将军检查。
- 将死、困毙均判负；长将、长捉等正式循环裁决暂未实现，重复三次提示协商。
- 悔棋、翻转棋盘、合法落点、走法提示、棋谱及本地自动存档。
- 固定视口棋盘，适配横竖屏与安全区；设置使用独立弹窗；棋谱采用固定高度的打印纸带：竖屏默认隐藏，通过工具栏按钮展开；横屏及宽屏默认显示在左侧，纸带独立滚动。
- 面对面双人模式，棋子、河界及上方玩家状态文字朝向各自；可关闭。
- 对局结束后，在最终棋子动画结束时显示醒目的胜负提示，不遮挡棋盘。
- 原生 Web Animations 棋子滑动，AI 最短 750 ms 思考节奏；支持系统减少动态效果设置。

- 内置短促的木质落子、吃子、将军、胜负与操作音效；设置中可关闭，首次用户操作激活音频，无需网络。
- 支持安装到主屏幕、独立窗口和首次在线缓存完成后的离线游玩。

## 安装到主屏幕

在 iOS Safari 中选择「分享 → 添加到主屏幕」，Android Chrome 可通过菜单安装。应用支持独立窗口，首次联网加载并完成 Service Worker 缓存后可离线使用。浏览器清除网站数据可能移除缓存与存档。

## 运行

```sh
python3 -m http.server 8000
# 浏览 http://localhost:8000
npm test
```

可将整个仓库作为静态站点发布。电脑棋力为自主实现的纯 JavaScript 引擎，通过 Web Worker 与界面隔离，无外部棋力依赖。

## 结构

- engine.js：稳定的公共 API
- rules.js：走法生成与合法性检查
- evaluation.js：子力、位置、机动性、兵形、将帅安全评估
- search.js：迭代加深、Negamax/PVS、Alpha-Beta、静态搜索、Zobrist 双哈希置换表、杀手走法、历史启发
- worker.js：独立线程搜索
- sound.js：Web Audio 合成及游戏音效
- app.js：对局状态、棋谱、存档与交互
- index.html / style.css：页面与棋盘
- test/：Node.js 内置测试

中文棋谱以常见简化记法显示；同路四枚以上兵卒的完整赛事记谱尚未实现。

资源更新时同步修改 index.html、app.js、engine.js、evaluation.js、search.js、worker.js、manifest.webmanifest 和 sw.js 中的 `?v=` 版本号，避免浏览器缓存旧模块。

## 自研 AI 难度

| 难度 | 最大搜索层数 | 搜索预算 |
| --- | ---: | ---: |
| 入门 | 1 | 180 ms（不做静态延伸） |
| 普通 | 3 | 650 ms |
| 进阶 | 7 | 1500 ms |
| 大师 | 14 | 3500 ms |

达到时间预算后返回最近完整迭代的最佳走法；实际深度依赖设备和局面，不代表棋手等级。搜索内将三次重复暂按和棋估计，正式长将、长捉裁决仍待实现。

## 公共样式

`vendor/stylesheets/93e3231/` 中的 input.css、base.css、color.css 来自 [lsongdev/stylesheets@93e3231](https://github.com/lsongdev/stylesheets/tree/93e3231a50c4b61c72e984c83b319aebd683d9f1)（MIT），本地固定版本用于 Switch 和 Segmented，随 PWA 一起离线缓存。升级时复制同一提交的三个文件，并更新 HTML、Service Worker 的目录引用。普通按钮保留游戏自身的轻量样式。
