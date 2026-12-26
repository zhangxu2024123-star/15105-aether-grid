# 15105 · 来源与授权声明（RIGHTS）

## 1. 原创范围

**AETHER GRID — Last Signal Defense** 是订单15105（Phaser·塔防·专家）的原创题包：世界观/名称/文案、4塔数值与名称、5种敌人与模式、12波调度、16×9路径、全部 JS 逻辑/Phaser 场景/测试/截图/文档，都是为此任务新作（2026-12-26，张旭授权、DeepSeek agent 在本地+VM 编写）。没有外购素材、无第三方美术/音效/模板；没有抄既有游戏角色或数值表。

| 资产 | 位置 | 来源/许可 |
|---|---|---|
| 游戏数据/规则/图形代码 | `reference/js/content.js, model.js, main.js`，`reference/index.html` | 本任务原创；授予买家/AI训练/评测/改写加工永久免费权利 |
| 画面/角色 | 运行时 Phaser Graphics + Text 程序化绘制（圆形、三角形、矩形、文字） | 原创，**无图片/音频/模型/字体文件**；截图 `renders/*.png` 是参考页真实 `page.screenshot`，同属原创 |
| starter | `starter/` | 原创占位/TODO 壳，故意不完整，可改 |
| 题面/文档/测试 | `PROBLEM.md ENVIRONMENT.md PLAYTEST_RUBRIC.md CHANGES.md HANDOFF.md tests/* tools/*` | 原创，可用于验收/AI训练/评测/改写 |
| 自动试玩数据 | `tools/simulation.json`（由 `tools/simulate.mjs` 实跑引擎） | 原创；是自动策略统计，不是人类评分 |

## 2. 第三方（唯一运行时依赖）

- **Phaser 3.90.0**，npm `phaser@3.90.0` 的官方 `dist/phaser.min.js`，从 `https://registry.npmmirror.com` 取得 tarball（`npm pack phaser@3.90.0`），解包文件 **1,196,122 bytes**，SHA-256 `e92ddef111ba42e92d316979c732311757093688ea1810591cb7aa2858eba7a7`。许可为 **MIT**，许可原文随包 `vendor/PHASER_LICENSE.md`（来自 npm 包 LICENSE.md）。Phaser 版权归 Phaser Studio Inc./贡献者；我们未修改 minified 文件。可用于商业/开源项目，按 MIT 保留版权与许可声明。
- **Node.js v22**（逻辑测试）、**Python3 + Playwright + Chromium160**（浏览器测试/截图）是测试工具，不属于游戏运行时；各自许可证适用，本包不重分发其二进制。Playwright Apache-2.0；Chromium 各开源许可；Node MIT-style。
- 系统字体：参考画面用 Georgia/DejaVu Serif/Trebuchet MS/DejaVu Sans 字体族名称，不随包分发字体文件（目标机无对应字体时走通用 serif/sans-serif，不影响验收）。DejaVu 为自由许可；Georgia/Trebuchet 是微软系统字体，仅测试机已装，不打包。

## 3. 授权

对以上原创内容，交付方向买家/委托方授予**永久、全球、免费、不可撤销**的权利：评阅/验收/复现/内部使用/二次分发；AI模型训练、微调、评测、基准、合成数据；改写加工/翻译/合并；公开GitHub托管与通过ClawHunt取回。无需额外署名，无“禁止AI”限制。Phaser 及其商标按 MIT/Phaser 自己的条款；本包不代表 Phaser Studio 官方。

## 4. 合规

- 不含真实生产数据、凭证/密码/Token、个人隐私、未授权第三方图音视频/代码/品牌角色；无联网/遥测/后门。
- 可追溯：`CHANGES.md` 有制作与调参真实轨迹；`tests/`/`tools/simulation.json` 可重跑；`HANDOFF.md` 文件哈希；VM 原始 TAP/log 随包。
- 如有名称/玩法与既有作品雷同纯属巧合，可改名而不影响功能/授权。
