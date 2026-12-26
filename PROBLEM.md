# 15105 · Phaser · 塔防 · 专家

> **Order**: `[客户代发] B2 Phaser·塔防·专家·#06093（平台托管 $110）` · **Difficulty**: 专家
> **Reference title**: **AETHER GRID — Last Signal Defense** · **Engine**: Phaser **3.90.0**（vendored `vendor/phaser.min.js`，npm 包原样未改）
> 题面中文；参考游戏 UI 英文；全部代码/图形/数值为本次原创或程序化生成。

## 1. 原始需求（题干）

只用 **Phaser 3** 实现一个**单机 2D 塔防**游戏（**专家档**）。参考成品 AETHER GRID：你是最后一座上行链路（uplink）的指挥官，在 16×9 网格上沿一条固定蜿蜒路径防守 12 波敌人。玩家需要**放置、升级、出售** 4 种定位不同的塔，在**金币经济**下取舍；读**波次预告**、选择**目标优先级**、利用护甲/穿甲、溅射、减速与治疗反制；基地血量归零失败，守完第 12 波 Boss 胜利，可重开。专家档要求有真实的系统深度、数值可调、建塔/升级/目标选择有效、难度不是无脑过或必输。

**必须交付**：原始需求题面、**起始工程/素材** `starter/`、**参考成品** `reference/`、可复现运行**环境**、**可执行自动测试**、**Agent 试玩方案+评分 rubric**、真实截图、来源授权、设计改版/开发轨迹（加分）、交接说明。

## 2. 运行环境与硬约束

- Phaser **3.90.0**，官方 `dist/phaser.min.js`（1,196,122 bytes，sha256 `e92ddef111ba42e92d316979c732311757093688ea1810591cb7aa2858eba7a7`）放在 `vendor/`，本地 `<script src="../vendor/phaser.min.js">` 加载，**不联网、不 CDN**。无其他第三方运行时库；无外部图片/音频/字体文件。全部画面/文字用 **Phaser Graphics + Phaser Text** 程序化绘制（Canvas 渲染器）。
- 固定逻辑 20Hz：`dt=0.05s`；纯逻辑在 `reference/js/model.js`（ES module，不 import Phaser/不碰 DOM，可直接 Node import 测试）。UI `main.js` 用 Phaser 场景、真实鼠标/键盘和 `requestAnimationFrame/update` 驱动。
- 渲染逻辑坐标 1280×720；`Phaser.Scale.FIT` 居中。桌面 Chromium（无头 Playwright Chromium160 已实测），无 GPU 要求。
- 所有随机/生成在本作均为**确定性**（无 RNG；同操作/同 seed 同结果）；不许 Math.random 影响战斗结果。`window.__GRID__` 测试钩子只调用真实 model 动作/重绘，不篡改规则。

## 3. 地图与网格

- 场地：`FIELD = {x:24, y:104, cols:16, rows:9, cell:54}` → 16列×9行，共144格，每格54px；网格世界坐标 `x=24+(col+0.5)*54, y=104+(row+0.5)*54`（col0..15,row0..8）。
- **固定路径**（按格心连线；顺序如下，不可建造）：
  `(0,1),(1,1),(2,1),(3,1),(4,1),(5,1),(5,2),(5,3),(5,4),(4,4),(3,4),(2,4),(2,5),(2,6),(2,7),(3,7),(4,7),(5,7),(6,7),(7,7),(8,7),(8,6),(8,5),(8,4),(8,3),(9,3),(10,3),(11,3),(12,3),(12,4),(12,5),(12,6),(13,6),(14,6),(15,6)`；
  最后一个格心后追加出口点 `x=24+16*54+18=906, y=104+(6+0.5)*54=455`；路径总长 **1881 px**。入口第一格中心 `(51,185)`。
- 除35个路径格以外均为可建造格；已占用不可再建。敌人沿给定路径匀速前进（受减速影响），到达出口即 **leak**，按 `leak` 扣 uplink HP，不奖励金币；敌人被击杀才给 reward。
- UI：路径画为一条厚带+中心点，入口 `IN` 绿环、出口 `UPLINK` 橙环；可建造格为深色。选中塔种后悬停合法格显示绿框+范围圈；非法/金币不足红框并拒绝。

## 4. 玩家经济与阶段

- 开局 `gold=300`，`uplink HP=20/20`，`waveIndex=0`（第1波未开始），`phase='build'`。
- **build 阶段**：可建塔/升级/出售/改目标优先级/开始下一波。**combat 阶段**：只能暂停/调速/看信息/改目标优先级；建塔/升级/出售被拒绝（不扣钱不污染状态）。`victory`/`defeat`终局只可重开。
- 至少建一塔才可能过第1波；不强制最少塔数。
- `startWave` 只在 build 且 `waveIndex<12` 可调用；设为 combat、waveTime=0、把所有塔 cooldown=0，按该波调度生成敌人。
- **波次清除**：当该波 spawn 队列已全部生成且场上敌人清空，立即发波次清除奖励 `25 + 5×当前波次索引`（第1波+25，第12波+80），`stats.wavesCleared++`；若清的是第12波 → `victory`；否则 `waveIndex++` → `phase='build'`。若清场前 uplink HP ≤0 → `defeat`（立即停止，不再清场发奖）。
- 金币来源：初始300 + 每次击杀的 reward + 波次清除奖。商店/利息/贷款不存在。金币可累积到下一波；`gold>=cost` 才允许建造/升级。
- 统计 `stats`: kills（总击杀）、killsByType、leaked（leak 的 HP 合计）、leaks（漏怪只数）、goldEarned（击杀+清波奖励，不含初始300）、damage（对敌实际扣HP合计）、wavesCleared、towersBuilt、towersSold、upgrades。

## 5. 四种塔（`TOWERS`，专家深度所在；每塔3级）

快捷键/侧栏顺序 **1=Pulse Coil，2=Arc Mortar，3=Rime Spire，4=Void Lance**（`TOWER_IDS` 顺序）。
建造成本 = L1 的 `cost`；升级费用 = 下一级条目的 `cost`。升级只提升数值，不改类型。修满 L3 后不可再升。出售返还 `floor(invested × 0.70)`（`invested` 含建造+已花费升级）。塔的 `kills/damage` 为该塔输出统计。

| id / 名称 | 定位 | 等级 | 升级费用* | 伤害 | 攻击间隔s | 射程px | 特殊 |
|---|---|---|---:|---:|---:|---:|---|
| `pulse` **Pulse Coil** | 单体速射 | L1 | 建造成本65 | 10 | 0.55 | 150 | — |
| | | L2 | 60 | 17 | 0.48 | 162 | — |
| | | L3 | 95 | 27 | 0.42 | 175 | — |
| `mortar` **Arc Mortar** | 范围溅射 | L1 | 110 | 30 | 1.65 | 210 | splash半径56px |
| | | L2 | 95 | 46 | 1.55 | 222 | splash62px |
| | | L3 | 145 | 68 | 1.45 | 234 | splash70px |
| `frost` **Rime Spire** | 群体减速 | L1 | 85 | 5 | 1.00 | 155 | 全体范围内减速×0.55持续1.6s |
| | | L2 | 70 | 9 | 0.95 | 166 | 减速×0.45持续1.8s |
| | | L3 | 110 | 14 | 0.90 | 180 | 减速×0.35持续2.1s |
| `rail` **Void Lance** | 重炮穿甲 | L1 | 150 | 72 | 2.20 | 270 | **无视护甲** |
| | | L2 | 120 | 112 | 2.10 | 282 | 无视护甲 |
| | | L3 | 170 | 168 | 2.00 | 296 | 无视护甲 |

\* L2/L3 的“升级费用”分别是从L1→L2、L2→L3 的花费；L1列是建造成本。例如 Pulse 建65，升L2再60，升L3再95，总投入220，出售得154。

**目标优先级**（每塔状态 `targetMode`，默认 `first`，可逐塔循环 `first → strongest → nearest → first`）：
- `first`：射程内**沿路径前进距离最大**（最接近出口）的敌人；
- `strongest`：射程内**当前 HP 最大**者；
- `nearest`：射程内到塔的欧氏距离最近者。
- 同值平手取先生成/数组中靠前的敌人。目标无效或无敌人不开火，冷却保持0（有目标时立即开火）。攻击间隔冷却从开火时刻重置。

**开火机制**
- `pulse`：单体选定目标；伤害 = `max(1, raw − armor)`；命中后显示光束。
- `rail`：单体选定目标；伤害 = raw（**忽略 armor**）；显示紫色光束。
- `mortar`：对优先级目标当前位置为落点，**落点半径splash内所有敌人同时**各吃一次 `max(1, raw − armor)`（不是对每个敌人单独溅射衰减）；即使主目标已死，落点按开火时位置结算。显示爆炸圈。
- `frost`：若射程内有任何敌人则对**全部**射程内敌人各造成 `max(1, raw − armor)` 并刷新/施加减速。**减速效果**：每敌人有 `slowTimer`、`slowFactor`。命中时若当前未减速则设为该塔 slowFactor；已减速则 `slowFactor=min(旧,新)`、`slowTimer=max(旧,新duration)`。实际速度倍率 = `1 − (1 − slowFactor) × (1 − slowResist)`；`slowResist=0` 时即 slowFactor（如0.55 = 减速45%）。`slowTimer` 每tick减dt，到0时 slowFactor 重置1。缓慢/控制不叠加乘法，只取更强因子并刷新时长；Dart Runner `slowResist=.5` → 对×0.55只有0.775倍速（效果减半）。
- 范围/格挡：塔射程按塔格心到敌当前坐标的欧氏距离≤range判定；无其他障碍/高地。

## 6. 五类敌人（`ENEMIES`，HP为最终值）

| id / 名称 | HP | 速度px/s | 护甲 | 击杀奖励 | leak伤害 | 半径 | 特性 |
|---|---:|---:|---:|---:|---:|---:|---|
| `scout` Scout Drone | **201** | 78 | 0 | 7 | 1 | 6.5 | 数量多、无甲；cyan三角形 |
| `runner` Dart Runner | **145** | 128 | 0 | 8 | 1 | 6 | 极快；**slowResist 0.5**（减速效果减半）；黄色飞镖 |
| `brute` Bulwark Brute | **800** | 46 | **5** | 17 | **2** | 8 | 每段伤害 `max(1, raw−5)`；红色厚方块 |
| `weaver` Mend Weaver | **400** | 70 | 1 | 14 | 1 | 7 | **支援**：每2.4秒治疗其他（不含自己）在95px内的友军10 HP（不超过maxHp，可多次）；紫色十字圆 |
| `leviathan` Leviathan Core（Boss） | **11600** | 30 | **8** | 300 | **20** | 11 | 仅第12波；slowResist0.5；重甲；红色大核心 |

- 敌人属性 `maxHp=hp`；伤害对每个敌人每次结算单独扣护甲（最低1）。装甲对Pulse/Mortar/Frost有效，Rail无视。
- Mend Weaver 的 `abilityTimer` 初始2.4s；每tick减dt，≤0时触发群体治疗并重置+2.4s（若到点无受伤友军也重置）；自身不治疗自己；不会复活已死敌人。
- 敌人每tick：支援计时/移动/漏怪；同一tick先塔开火再敌人行动。无随机闪避/暴击。
- UI 必须画出不同形状/颜色 + HP条（可显示Boss名）；可 hover/点击看信息不是必须，但颜色形状可区分。

## 7. 十二波调度（`WAVES`；`展开=每组从delay开始每interval秒生一个，共count个`，多组并行，按t排序）

| 波 | 名称 | 生成组（类型×数量 @ delay首延迟 / interval间隔 秒） |
|---:|---|---|
| 1 | First Ping | scout ×8 @0.5/0.75 |
| 2 | Sprinters | scout ×6 @0.4/0.65；runner ×4 @4.2/0.55 |
| 3 | Cross Signal | runner ×10 @0.4/0.5；scout ×6 @1.2/0.8 |
| 4 | Hard Shells | brute ×3 @0.5/1.8；scout ×6 @0.5/0.65 |
| 5 | Weaving | weaver ×2 @1.0/2.5；runner ×8 @0.5/0.5；scout ×4 @4.0/0.9 |
| 6 | Iron Rain | brute ×4 @0.5/1.6；runner ×8 @2.0/0.45 |
| 7 | Choir | weaver ×3 @0.5/2.0；scout ×8 @1.0/0.6；runner ×8 @3.0/0.45 |
| 8 | Breaker | brute ×5 @0.5/1.4；runner ×10 @1.5/0.4；weaver ×2 @4.0/2.5 |
| 9 | Signal Storm | scout ×10 @0.5/0.4；runner ×10 @2.0/0.4；brute ×3 @3.0/1.5；weaver ×2 @1.5/2.0 |
| 10 | Tide of Iron | brute ×6 @0.5/1.25；weaver ×3 @1.0/1.8；runner ×12 @2.0/0.35 |
| 11 | Blackout | runner ×16 @0.4/0.3；brute ×5 @1.5/1.3；weaver ×3 @2.5/1.7；scout ×8 @3.0/0.5 |
| 12 | LEVIATHAN (Boss) | leviathan ×1 @1.0/1；scout ×10 @0.5/0.45；runner ×10 @2.5/0.4；weaver ×2 @5.0/2.0 |

- 每波共 8,10,16,9,14,12,19,17,25,21,32,23 个敌人（合计206个生成；实际击杀数可因 leak 少）。第12波 Boss HP11600、护甲8、leak20（够大可直接结束）。
- **波次预告**：侧栏要显示当前/下一波编号、名称、各类型数量（与上表一致）；combat显示剩余场上/队列数。专家档要玩家能事先为下波配塔，不是盲打。

## 8. UI / 操作 / 呈现（参考成品）

- 1280×720 Phaser Canvas。顶部：AETHER GRID/Last Signal Defense，UPLINK INTEGRITY 条+数值、CREDITS金币、WAVE n/12、地图名/阶段。左侧16×9场地+程序化路径箭头/点/塔/敌人/特效。右侧侧栏 Tower Foundry四塔按钮（选中高亮、成本、角色）、当前选择详情（塔升级/出售/目标优先级；或建造 brief+范围/伤害/射速/说明；无选择时敌情速查）、**NEXT/CURRENT WAVE** 预告盒+清波奖金/提示。底部：START WAVE / PAUSE / SPEED、状态消息。
- **鼠标**：标题点 BEGIN DEFENSE 开始；点侧栏塔种选中（build阶段）；点可建造空格建塔（成功扣费/弹出提示）；点已有塔选中看面板；点 UPGRADE/SELL/TARGET 按钮执行；点 START WAVE/PAUSE/SPEED；结算页 DEFEND AGAIN/RETRY；点击空处取消目标（或Esc）。
- **键盘**：`1–4`选塔种（Pulse/Mortar/Rime/Void），`Space` build开始下一波 / combat暂停切换，`P`暂停，`U`升级当前塔，`X`出售当前塔，`T`循环目标优先级，`R`重开，`Esc`取消选择。鼠标与键盘都能完成整局。
- **暂停/速度**：战斗可暂停（冻结模型）；速度按钮循环×1→×2→×4→×1（UI每帧按scaled dt累积固定0.05步，最多每帧8步保证不追帧崩）；暂停时仍可点击UI看信息但模型不走。
- **结束**：victory `SIGNAL HELD` / defeat `SIGNAL LOST`；显示统计：Waves cleared、Uplink integrity left、Enemies destroyed、Leak damage taken、Gold earned in battle、Damage dealt、Towers built/upgraded/sold；有重开。屏幕无console/page错误。

## 9. 逐条验收标准（对应原始需求五项的阈值/证据）

| AC | 对应 | 达标条件（可复现验证） |
|---|---|---|
| AC-01 原始需求题面 | ① | 本 `PROBLEM.md` 写清规则/地图/塔/敌/12波/操作/AC；学习者可据此独立实现 |
| AC-02 起始工程/素材 | ① | `starter/index.html`（经静态服务器）显示 Phaser 占位+TODO；`starter/README.md`列缺口；不含参考逻辑 |
| AC-03 可复现环境 | ① | `ENVIRONMENT.md`：VM Ubuntu22.04.3 / Node22.24 / Python3.10 / Chromium160；Phaser3.90.0 vendored sha；命令真实输出 |
| AC-04 参考成品齐全可运行 | ① | `reference/index.html + js/{content,model,main}.js + vendor/phaser.min.js`；真实 Chromium 截图≥3张（本包5张1280×720） |
| AC-05 网格/路径/建塔限制 | ② | 16×9、35路径格、1881px；合法空格建扣款；路径/占用/越界/金币不足/非build阶段拒绝且不污染（tests 01/02） |
| AC-06 经济/升级/出售/目标 | ② | 初始300；三档数值/费用正确；满L3拒绝；卖返floor(invested×.7)；first/strongest/nearest可循环各选不同目标（tests 03/08） |
| AC-07 四塔独有机制 | ② | Pulse单体/射程冷却；Mortar落点splash全体；Frost全范围伤害+减速/抗性/时效；Rail无视护甲（tests 05–07） |
| AC-08 敌人与专家深度 | ② | 4普通+Boss；护甲5/8逐次减伤；runner减速抗性50%；weaver每2.4s治半径95内友军+10不超上限/不治己；leak按值扣血（tests 07/09/10/13） |
| AC-09 12波、预警、胜负 | ② | 波表/首延迟/间隔与上表一致；清场奖励25+5×index；第12波 Boss后victory；base0 defeat；重开；UI波预告（tests 04/10/11/14） |
| AC-10 确定性/完整局/难度 | ② | 同seed/操作结果完全一致；greedy参考10塔+16升级、12波胜、剩9/20HP、kills197、leaks9、damage70933、9554 ticks(=477.7s)、gold596；不建塔第1波漏8伤（tests14/15 + simulation.json） |
| AC-11 Phaser 原生呈现/交互 | ② | 实际加载 **Phaser3.90.0** Canvas1280×720；Graph2D程序化图形/文本；鼠标建塔/键盘选塔/空格开波真实冒烟通过；暂停/速度按钮；5张真实页面截图；无外部素材/网络 |
| AC-12 可执行自动测试 | ③ | `node --test tests/model.test.mjs` **15/15 PASS exit0**（VM原始 `tests/model_tests_vm.tap`）；`python3 tests/playwright_smoke.py` **12/12 checks passed、无console/page error**（`playwright_smoke_result.json/log`）；`tests/run_all.sh`一键 |
| AC-13 Agent试玩方案 | ③ | `PLAYTEST_RUBRIC.md`：操作/目标/100分P1–P6 rubric/阈值/记录模板，可独立执行 |
| AC-14 验收↔需求可追溯 | ④ | 本表每AC对应五类原始需求+阈值；`HANDOFF.md`证据映射；测试断言直接对应规则 |
| AC-15 真实/不造假 | ④ | 所有日志/截图/统计来自VM实跑；自动bot数据明确标注非真人；未完成/局限如实列在 CHANGES/HANDOFF |
| AC-16 来源授权 | ⑤ | `RIGHTS.md`：全部原创/程序化；Phaser3.90.0 MIT 许可原文 `vendor/PHASER_LICENSE.md` 随包；无外部美术/音频；授予AI训练/评测/改写加工权 |

**不合格示例**：没有真正用Phaser；静态假UI/仅一张图；塔种<3或只有一种敌人；数值不对/目标优先级不生效/伤害公式错；没有完整12波与Boss；只交设计文档没可运行代码；伪造截图或测试。**一切以可重跑的真实结果为准，本表不是自称通过。**

## 10. 加分/边界

- 加分：`CHANGES.md` 记录设计演化与**真实调参**（初版过软→加敌人数值→发现/修正测试期望→定为专家阈值）；`tools/simulate.mjs` 公开贪心指挥策略与完整JSON统计；VM原始日志。
- 无多人/联网/存档/手机触屏/音效/多地图/多角色/成就/后端。单一地图 `signal_basin` 的12波完整循环；可自行扩展但不得破坏默认规则与阈值。
- `reference/js/main.js` 的 `window.__GRID__` 仅自动化测试/截图钩子（调用真实 model）；不是作弊API。
