# 15105 · AETHER GRID — Last Signal Defense（Phaser 塔防 · 专家 · 完整题包）

Phaser **3.90.0** 原生单机2D塔防题包：完整题面+故意不完整的 starter+**可玩参考成品**+可复现环境+可执行自动测试+Agent试玩rubric+真实截图+授权/改版/交接。

**立即玩**（零 npm 安装；Phaser 已 vendored）：
```bash
cd 15105
python3 -m http.server 8080
# 打开 http://127.0.0.1:8080/reference/  点击 BEGIN DEFENSE
```

## 文件导航

| 路径 | 内容 |
|---|---|
| `PROBLEM.md` | 完整题面/规则/数值表（4塔×3级、5敌、12波、路径）、交互、AC-01…AC-16 |
| `ENVIRONMENT.md` | VM 版本/启动/测试命令/真实原始输出摘要/文件说明 |
| `PLAYTEST_RUBRIC.md` | Agent 试玩操作、目标、P0–P6 100分 rubric、阈值、记录模板 |
| `RIGHTS.md` | 全原创/程序化；Phaser 3.90.0 MIT 许可原文；AI训练/评测/改写授权 |
| `CHANGES.md` | 设计改版、平衡调参（bot 98%太软→专家阈值）、测试修正、真实机器侧反馈（非真人） |
| `HANDOFF.md` | 做了什么/实测命令/AC证据映射/局限/文件SHA-256索引 |
| `reference/` | `index.html` + `js/content.js`（表/几何） `js/model.js`（确定性逻辑） `js/main.js`（Phaser场景/UI/输入） |
| `vendor/phaser.min.js`, `vendor/PHASER_LICENSE.md` | Phaser 3.90.0 官方 dist（sha256 `e92ddef1…ba7a7`）与 MIT 原文 |
| `starter/` | 故意不完整的 Phaser 占位壳（只 TODO，无参考逻辑）；`starter/README.md` |
| `tests/` | `model.test.mjs`（15 node:test）、`playwright_smoke.py`（12 checks +5真实截图）、`run_all.sh`、VM原始日志 |
| `renders/` | 01_title,02_build,03_wave_battle,04_boss,05_victory（1280×720真实页面截图） |
| `tools/simulate.mjs`, `tools/simulation.json` | 确定性贪心指挥自动试玩与完整统计（机器侧难度参考） |

## 一句话结果（VM真实）

- `node --test tests/model.test.mjs` → **15/15 PASS，exit0**。
- `python3 tests/playwright_smoke.py` → **12/12 checks PASS**，Phaser **3.90.0**，Chromium160.0.8195.19，无 page/console error，5张真实 PNG。
- 贪心参考自动试玩：**victory，12波清完，剩 9/20 uplink HP，kills197，leaks9（漏伤11），damage70933，金币596，9554 ticks（477.7秒模拟）**；部署10塔16次升级。是自动策略统计，**非真人试玩/评分**。
- 难度是调过的：更弱/空手策略会输；正常按提示建4种塔、升级、选目标优先级可通关；详见 PROBLEM/CHANGES。

## 一键

```bash
export PATH="$HOME/.local/toolchain/node-v22.24.0-linux-x64/bin:$HOME/.local/bin:$PATH"
bash tests/run_all.sh
```
