# Tests (15105 · Aether Grid)

From the task root:

```bash
export PATH="$HOME/.local/toolchain/node-v22.24.0-linux-x64/bin:$HOME/.local/bin:$PATH"
node --test tests/model.test.mjs     # 15 node:test subtests => 15 pass / 0 fail
python3 tests/playwright_smoke.py   # real Phaser 3.90.0 in Chromium => 12/12 checks, 5 real PNGs
bash tests/run_all.sh               # both + deterministic simulation
```

- `model.test.mjs` imports the real DOM-free model (and Phaser-independent content/geometry) and checks newGame/economy/cell placement restrictions, upgrade/sell/target modes, start-wave schedule, Pulse/Mortar/Frost/Rail math, armor/pierce/splash/slow/resist, priorities, Weaver heal, leak/defeat/victory, rewards/stats, data sanity, and deterministic full-run exact numbers.
- `playwright_smoke.py` serves the real `reference/index.html` + `../vendor/phaser.min.js`, asserts Phaser 3.90.0 boots a 1280×720 canvas, uses real mouse clicks (BEGIN DEFENSE, grid cells) and real keyboard (`3`,`2`,Space), lets the Phaser update loop run wave1 for 5.2 real seconds, then drives a deterministic greedy commander via `window.__GRID__` (real model actions + redraws) to a full victory and captures 5 real page screenshots. It asserts zero page/console errors. No external network or task-RNG.
- Raw VM outputs: `model_tests_vm.tap`, `playwright_smoke.log`, `playwright_smoke_result.json`, `run_all.log`; simulation in `tools/simulation.json`.
- Screenshot files: `renders/01_title.png 02_build.png 03_wave_battle.png 04_boss.png 05_victory.png` (1280×720).
- `tests/playwright_smoke.py` needs Python Playwright + Chromium (test-only; game runtime does not).
