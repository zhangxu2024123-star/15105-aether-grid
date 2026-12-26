#!/usr/bin/env bash
# Run the complete 15105 acceptance suite on the VM (Node 22 + Python Playwright Chromium).
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/toolchain/node-v22.24.0-linux-x64/bin:$HOME/.local/bin:$PATH"
echo "== node $(node --version) =="
node --test tests/model.test.mjs | tee tests/model_tests_vm.tap
echo "== real Phaser browser smoke + screenshots =="
python3 tests/playwright_smoke.py | tee tests/playwright_smoke.log
echo "== deterministic greedy reference simulation =="
node tools/simulate.mjs 15105 > tools/simulation.json
echo "ALL_SUITE_DONE"
