# 15105 · AETHER GRID · 环境与实测记录

## 1. 规范环境（VM clawhunt-pg16）

| 项 | 实测 |
|---|---|
| OS/kernel | Ubuntu 22.04.3 LTS，5.15.0-78-generic，8 vCPU / 16GB / 无GPU（Phaser Canvas 2D，不依赖GPU） |
| 任务目录 | `~/b2_20261226/15105/` |
| Node | v22.24.0（`~/.local/toolchain/node-v22.24.0-linux-x64/bin`），npm 10.9.9 |
| 浏览器测试 | Python 3.10.12 + Playwright Python + Chromium **160.0.8195.19** |
| 游戏引擎 | **Phaser 3.90.0**，官方 min `vendor/phaser.min.js` 1,196,122 bytes，sha256 `e92ddef111ba42e92d316979c732311757093688ea1810591cb7aa2858eba7a7`；`vendor/PHASER_LICENSE.md` MIT |
| 安装/网络 | 无需 npm install；`vendor` 已随包（本包不联网/CDN）。游戏运行时无其它第三方库、无图片/音频/字体文件 |

## 2. 运行

```bash
cd ~/b2_20261226/15105
python3 -m http.server 8080
# 打开 http://127.0.0.1:8080/reference/   （点击 BEGIN DEFENSE）
# starter 占位： http://127.0.0.1:8080/starter/
```

## 3. 一键与分项测试

```bash
export PATH="$HOME/.local/toolchain/node-v22.24.0-linux-x64/bin:$HOME/.local/bin:$PATH"
bash tests/run_all.sh
# 或：
node --test tests/model.test.mjs      # 纯逻辑（15 node:test）
python3 tests/playwright_smoke.py    # 真实Phaser浏览器+截图（12checks）
node tools/simulate.mjs 15105        # 确定性贪心指挥自动试玩统计
```

### 最终 VM 实际输出（tests/run_all.log 原文摘要；2026-12-26 UTC13:1x / +08 21:1x）

```
RUN_ALL_EXIT=0
# tests 15
# pass 15
# fail 0
# duration_ms 622.778418

PASS Phaser 3.90.0 loaded and booted a 1280x720 canvas — {'hasPhaser': True, 'rev': '3.90.0', 'canvas': [1280, 720], 'state': None}
SHOT 01_title.png 232404
PASS mouse: BEGIN DEFENSE starts build phase with 300 gold — gold=300
PASS mouse: clicking buildable cell places Pulse Coil and deducts65g — gold=235
PASS keyboard 2/3 + mouse: frost at3,3 and mortar at4,3; gold40 — [('pulse',4,2),('frost',3,3),('mortar',4,3)]
SHOT 02_build.png 129707
PASS keyboard Space starts wave1 — combat
PASS real-time Phaser update advanced wave1 and towers dealt damage — dmg=335 enemies=7 tick=112
SHOT 03_wave_battle.png 130931
PASS greedy reference has 10 towers built and 16 upgrades total before boss — gold=38 towers=10 upg=16
PASS wave12 Leviathan Core on field, damaged to ~82% and still alive — {'phase':'combat','wave':11,'bossHp':9502,'enemies':1,'guard':392}
SHOT 04_boss.png 157351
PASS deterministic greedy reference reaches victory with published exact stats — {'phase':'victory','baseHp':9,'tick':9554}
SHOT 05_victory.png 75202
PASS no page errors
PASS no console errors
PASS all rendered PNGs exist and are > 30KB
RESULT {"passed": true, "checks": 12, "shots": ["01_title.png","02_build.png","03_wave_battle.png","04_boss.png","05_victory.png"], "browser": "160.0.8195.19", "phaser": "3.90.0"}
ALL_SUITE_DONE
```

- 原始逐项日志：`tests/model_tests_vm.tap`、`tests/playwright_smoke.log`、`tests/playwright_smoke_result.json`、`tests/run_all.log`。
- 5 张真实页面截图 `renders/*.png` 都是 1280×720（字节见上）；`page.screenshot` 来自真实 Phaser Canvas。
- 浏览器实时波1在等待5.2s的截图时刻 tick=112、伤害335、敌7，证明真实 update 循环在动；其余确定性胜利由真实 model 驱动 + 真实 redraw。

### 自动试玩（不是人类评分）

`tools/simulation.json`（`node tools/simulate.mjs 15105`）：
```
phase victory; baseHp 9/20; waveIndex 11; gold 596; kills197; leaks9只(漏伤11); damage70933; wavesCleared12; towersBuilt10; upgrades16
totalSteps/ticks 9554 (=477.7秒模拟 @20Hz)
towers: pulse.L3@4,2 / frost.L3@3,3 / mortar.L3@4,3 / pulse.L3@4,5 / frost.L3@10,5 / mortar.L2@10,4 / pulse.L2@4,6 / rail.L2@6,5 / rail.L2@6,3 / frost.L3@6,4
```
策略在 `tools/simulate.mjs` 顶部公开（不是最优/不是真人）；它从300金/20HP打到胜，掉11伤，说明专家档有压力但可通。无塔时第1波8只Scout漏完：base 20→12（test15断言）。

## 4. 依赖/license/截图中文字

- Phaser 3.90.0 MIT（原文 `vendor/PHASER_LICENSE.md`）；无其它 runtime依赖；Playwright/Chromium/Node/Python仅测试工具，不随包重新分发二进制。
- 画面通过系统字体族 Georgia / DejaVu Serif / Trebuchet MS / DejaVu Sans 呈现；未打包字体文件；跨机字体形状可略异。
- 不依赖 GPU/WebGL（Phaser Canvas 渲染器），故无GPU VM 与 headless Chromium 可运行；无外部网络请求。
