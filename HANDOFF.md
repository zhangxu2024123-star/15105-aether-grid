# HANDOFF · 15105 · AETHER GRID — Last Signal Defense（Phaser · 塔防 · 专家）

## 0. 一句话

今日新中5个可做B2题的第2单 **15105 Phaser·塔防·专家** 已完成完整题包：原始需求/PROBLEM + starter占位 + **可玩参考成品** + 环境 + 可执行测试（Node15/15、真实Phaser浏览器12/12、5张真实截图） + Agent rubric + 授权 + 改版记录/自动试玩（非真人）。VM：`~/b2_20261226/15105/`；本地副本 `b2_20261226/15105/`。**尚未提交平台**，待本地审核→公开仓库/Release→POST/买家留言→飞书。

## 1. 交付内容

- **参考成品** `reference/index.html` + `js/content.js`（4塔×3级/5敌/12波/路径几何/权重）+ `js/model.js`（纯ESM确定性20Hz塔防模型，无DOM/无Phaser import）+ `js/main.js`（Phaser3.90.0场景/Canvas程序化图形+文字/鼠标键盘/暂停速度/响应式FIT）；`vendor/phaser.min.js`官方min1,196,122B sha `e92ddef1…ba7a7` + `vendor/PHASER_LICENSE.md` MIT。
- **starter** `starter/index.html`+`starter/js/main.js`（只 Phaser 占位/TODO列表，无答案逻辑）+`starter/README.md`。
- **文档** `README.md`,`PROBLEM.md`（地图路径、精确数值表、12波表、交互、AC-01…16、阈值）、`ENVIRONMENT.md`、`PLAYTEST_RUBRIC.md`（P1–P6 100分+阈值+模板）、`RIGHTS.md`、`CHANGES.md`、`HANDOFF.md`、`SHA256SUMS.txt`。
- **测试** `tests/model.test.mjs` 15 node:test；`tests/playwright_smoke.py` 真实Phaser浏览器12checks+5截图；`tests/run_all.sh`；VM原始 `tests/model_tests_vm.tap`、`playwright_smoke.log`、`playwright_smoke_result.json`、`run_all.log`。
- **真实截图** `renders/01_title.png`232,404B、`02_build.png`129,707、`03_wave_battle.png`130,931、`04_boss.png`157,351、`05_victory.png`75,202；全1280×720。
- **自动试玩** `tools/simulate.mjs`+`simulation.json`（真实model的确定性贪心指挥策略）。

## 2. VM 实测环境

Ubuntu 22.04.3 LTS / kernel5.15.0-78-generic / 8vCPU16GB无GPU；Node v22.24.0、Python3.10.12、Playwright Python、Chromium160.0.8195.19；Phaser3.90.0仅本地vendor；无npm安装/无联网。

## 3. 真实命令与结果（全文 tests/）

```bash
export PATH="$HOME/.local/toolchain/node-v22.24.0-linux-x64/bin:$HOME/.local/bin:$PATH"
cd ~/b2_20261226/15105
bash tests/run_all.sh      # RUN_ALL_EXIT=0; ALL_SUITE_DONE
```
- `node --test tests/model.test.mjs` → **15 tests / 15 pass / 0 fail，exit0**（VM duration约623ms；final `tests/model_tests_vm.tap`）。
- `python3 tests/playwright_smoke.py` → **passed=true，12/12 checks**，Phaser3.90.0，Chromium160.0.8195.19，0 page error/0 console error。真实鼠标：BEGIN DEFENSE→build300g；点格(4,2)建Pulse扣65→235g；键盘3→点(3,3)建Frost85；键盘2→点(4,3)建Mortar110→40g；键盘Space开第1波；真实timeout5.2s后 tick112、伤害335、7敌在场；随后确定性贪心由真实模型/重绘跑到victory（tick9554、baseHp9、kills197、leaks9、damage70933、10塔16升级、金币596）。截图字节见上。
- `node tools/simulate.mjs 15105` → `tools/simulation.json`：victory，baseHp9/20，kills197，leaks9（漏伤11），damage70933，gold596，wavesCleared12，towers10，upgrades16，ticks9554（477.7s sim）。
- 无塔：第1波8 Scout 全漏 → base20→12（model test15）。
- 参考贪心策略公开；不是人类/LLM试玩分。

## 4. 验收要求 → 证据映射（订单五项 / PROBLEM AC）

| 要求 | 证据 |
|---|---|
| ①完整题：原始需求/起始素材/环境/参考成品 | PROBLEM.md 全文；starter/可开占位TODO；ENVIRONMENT.md；reference/可玩；renders5张真实；Phaser vendor+MIT |
| ②参考可运行可玩可验收 | VM真实 Node15/15 + Playwright12/12 + 完整12波Boss victory；mouse/keyboard真实；Phaser3.90.0 Canvas1280×720；无console/page错误 |
| ③至少一种验收材料，两种更佳 | 自动：node:test 15子测试 + Playwright 12 checks；Agent试玩：PLAYTEST_RUBRIC.md 100分/阈值/记录模板 |
| ④每项验收对应原始需求有明确达标条件 | PROBLEM.md §9 AC-01…16逐条（阈值/证据）；本节映射；tests断言规则；自动仿真真实数字 |
| ⑤来源与授权 | RIGHTS.md：原创数据/代码/画面/文档；Phaser3.90.0 MIT原文随包；AI训练/评测/改写授权；无外部素材 |
| 加分：改版/轨迹/试玩反馈 | CHANGES.md：过软98%→HP扫参→终值201/145/800/400/11600→专家临界；测试期望修正（护甲/Frost/冷却/weaver/清波）真实记录；截图层叠修复；自动bot统计（标非真人） |
| 真实验证记录/命令/版本 | ENVIRONMENT §3、tests原始日志、本HANDOFF §3；SHA256SUMS.txt |

## 5. 局限/诚实披露

- 单地图 signal_basin、12波单模式；英文UI、中文题面；Phaser Canvas2D程序化抽象几何/文本美术；无音效/存档/触屏/多角色/成就/多人/后端。
- 难度由确定性贪心bot调参，**非真人试玩校准**；bot可通关剩9HP掉11伤，但无塔/乱打会失败；不宣称其他策略一定通关。
- 单机固定塔位10处策略只代表一种可行玩法，不代表最优；自动仿真不是人类分数；未编造真人反馈或专家评价。
- **平台提交尚未进行**：需要本地打包公开 GitHub repo + Release + POST /api/v1/problems/15105/solution + 买家说明 + 飞书；不要重复造未实测声明。
