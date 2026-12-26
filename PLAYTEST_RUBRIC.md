# 15105 · Agent 试玩方案与评分 Rubric（AETHER GRID）

> 适用：独立验收/试玩 Agent 在真实浏览器里玩参考成品（也可用于评估学员实现的类似塔防）。与 `tests/model.test.mjs`（15逻辑测试）、`tests/playwright_smoke.py`（12 checks）互补。

## 1. 操作说明

1. 在 `15105/`：`python3 -m http.server 8080`，打开 `http://127.0.0.1:8080/reference/`。
2. 标题页点 **BEGIN DEFENSE**（或 Enter/Space）。进入 build 阶段，初始 300 金币、20 UPLINK、第1/12波。
3. 选塔：点右侧 Tower Foundry（或键 **1=Pulse Coil,2=Arc Mortar,3=Rime Spire,4=Void Lance**）。鼠标移到场地：合法空格绿框+射程圈，红框/不可建无效；点击空格建塔并扣费；点已有塔查看/升级/出售/切目标优先级。
4. 键/按钮：**Space**（build=开始下一波；combat=暂停切换）· **P**暂停 · **U**升级选中塔 · **X**卖选中塔（返70%）· **T**循环 FIRST→STRONGEST→NEAREST · **R**重开 · **Esc**取消选择。底部 START WAVE / PAUSE / SPEED(x1/x2/x4)。
5. 波次间为 build：用击杀金币+清波奖励（25+5×波次索引）考虑建造/升级/出售/目标模式，再开始下一波。塔只能在 build 建/升/卖；战斗可暂停调速和改target。
6. 目标：守完12波并击杀 **Leviathan Core**（wave12）；UPLINK 20归零即失败。通关看 `SIGNAL HELD`统计。

**建议试玩路线（非唯一）**：先在高覆盖的中央格建 Pulse(4,2)+Rime(3,3)+Arc Mortar(4,3) 起步；中后期加 Void Lance 对付高甲/Boss、Frost升级提高减速、Mortar升级清群；击杀 Mend Weaver 以免它治疗友军；目标优先级按需要切换。参考贪心bot用10塔/16升级通关剩9/20HP（见 tools/simulation.json），你可以用不同策略。

## 2. Agent 要做的

- 真实 Chromium（headless 可）完成 **1整局**：从标题点到victory或defeat，不刷新/改状态作弊；推荐跑12波，至少打到第8波看系统是否撑；如果1局太长可按 ×4 速或试玩前8波+分析。
- 记录：每波开始前金币/塔种等级/目标模式、关键建/升/卖操作、漏怪/HP、最终统计；保存≥3张自截真实图；报告任何规则不一致、UI遮挡、数值描述不符、console/page error。
- 核对：①建塔扣费/路径不可建/占格拒绝；②升级费用/三级封顶/出售70%；③4塔各自机制（Pulse单体、Mortar落点范围、Rime群缓+Runner抗性、Void穿甲）；④至少用/见3种敌人与Weaver治疗、Boss；⑤目标优先级切换效果；⑥波次预告与清波奖励；⑦victory/defeat/重开。

## 3. 分项评分 rubric（100分；建议另一Agent/人工按记录评）

| 项 | 分 | Pass 锚点 | 满分锚点 | 典型扣分 |
|---|---:|---|---|---|
| P1 启动/读图 | 10 | 页面载入，能说出金币/HP/波/4塔4角色 | 不看源码解释全部UI/状态/预告 | 打不开/点错/读不懂 |
| P2 建塔与经济 | 20 | 真实建≥2种塔；会升级或出售；金币扣减正确；路径不可建 | 规划4种塔、按经济升级，正确用出售回收/目标模式 | 乱点/亏钱不自知/不会升级 |
| P3 战斗与专家机制 | 25 | 能指出护甲/穿甲/溅射/减速/治疗中至少3项并在局中利用/验证 | 针对Brute用Void穿甲、Rime减速、Mortar清群、优先杀Weaver、切优先级应对Boss | 只会堆Pulse/不会读预告；数值说错 |
| P4 全12波与胜负 | 25 | 完成到至少第8波且无规则矛盾；或完整一局胜负并复盘 | **守完第12波击败Boss胜利**（reference贪心bot可做，剩9HP）；记录统计与关键时刻 | 中途摆烂/谎报/第3波就崩且无分析 |
| P5 界面与输入 | 10 | 用鼠标完成建塔/开波；暂停或调速至少一个有效 | 键盘1–4/U/X/T/Space/P/R与鼠标都用过且反馈正确 | 点击无效/状态乱/严重UI错误 |
| P6 证据与诚实 | 10 | ≥3张真实截图、种子/波次/统计、如实报告失败/局限 | 完整动作与数值记录可复现；指出真实bug/局限并区分设计 | 没截图/伪造/隐瞒console error |

**通过阈值**：total≥80；且 P1≥6、P2≥12、P3≥15、P4≥15、P5≥6、P6≥6；**硬性否决**（无论分）：改引擎状态/绕过规则冒充、伪造日志/截图/分数、把 bot 统计说成真人、看到控制台/页面错误仍宣称通过、未实际跑12波却称最终胜利。
**优秀≥90**；**部分60–79**；**不通过<60**。自动引擎15/15 + 浏览器12/12的通过是“参考可验收”证据，不替代本试玩。

## 4. 记录模板

```json
{
  "agent":"name/model","date":"YYYY-MM-DDTHH:mm:ss+08:00","environment":"VM Ubuntu22.04 / Chromium160 / Phaser3.90.0",
  "result":"victory|defeat","waves_cleared":0,"base_hp_left":0,"kills":0,"gold_final":0,
  "tower_lineup":["pulse L3 @4,2","..."],"target_modes_used":["first","strongest","nearest"],
  "checks":{"armor_vs_pierce":true,"mortar_splash":true,"rime_slow":true,"weaver_heal":true,"boss":true,"pause_speed":true},
  "screenshots":["tester_01.png","tester_02.png","tester_03.png"],
  "observations":["..."],"score":{"P1":0,"P2":0,"P3":0,"P4":0,"P5":0,"P6":0,"total":0,"pass":false}
}
```

## 5. 反馈边界

- `tools/simulation.json` 是**确定性贪心指挥脚本**（见 CHANGES.md 策略、`tools/simulate.mjs`）：不是人类/LLM试玩，也不是最终买家验收分。同 seed 无随机，同动作同结果。
- 已知局限：单地图（signal_basin）12波、单模式、英文UI、程序化几何Style、无音效/存档/触屏/多人/多角色/成就；难度为 bot 调参非真人校准；starter deliberately incomplete。欢迎真实Agent试玩反馈补入设计改版记录（加分），但不要伪造。
