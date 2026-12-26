// AETHER GRID — deterministic auto-play / balance simulation for the real model (no Phaser/UI).
// Usage: node tools/simulate.mjs [seed] [--verbose|--json]
import * as M from '../reference/js/model.js';
import { TOWERS, ENEMIES, WAVES, WAVE_COUNT, upgradeCost, sellValue, towerStats } from '../reference/js/content.js';
import { pathToFileURL } from 'node:url';

// A deliberately readable "greedy commander" reference policy. It is NOT an optimum or a human.
export const DEFAULT_PLAN = [
  ['pulse', 4, 2], ['frost', 3, 3], ['mortar', 4, 3],
  ['pulse', 4, 5], ['rail', 6, 5], ['frost', 10, 5], ['mortar', 10, 4],
  ['rail', 6, 3], ['pulse', 4, 6], ['frost', 6, 4],
];

// Spend gold in the build phase: build next planned tower if affordable, else pick the most valuable affordable upgrade.
export function buildPhase(state, plan = DEFAULT_PLAN, opts = {}) {
  let guard = 0;
  while (guard++ < 100) {
    let acted = false;
    for (const [type, c, r] of plan) {
      if (M.towerAt(state, c, r)) continue;
      const res = M.placeTower(state, type, c, r);
      if (res.ok) { acted = true; break; }
    }
    if (acted) continue;
    if (opts.noUpgrade) break;
    let best = null;
    for (const t of state.towers) {
      const uc = upgradeCost(t.type, t.level); if (uc === null || uc > state.gold) continue;
      const roleVal = { pulse: 1.0, mortar: 1.12, frost: 1.18, rail: 1.08 }[t.type] || 1;
      const lvlVal = t.level === 0 ? 1.0 : 0.92;
      const score = roleVal * lvlVal;
      if (!best || score > best.score || (score === best.score && uc < best.uc)) best = { t, uc, score };
    }
    if (!best) break;
    const r = M.upgradeTower(state, best.t.id); if (!r.ok) break;
  }
}

export function simulateRun(seed = 15105, opts = {}) {
  const state = M.newGame(seed); const log = []; let outer = 0, totalSteps = 0;
  while (outer++ < 80 && state.phase !== 'victory' && state.phase !== 'defeat') {
    if (state.phase !== 'build') throw new Error('unexpected phase ' + state.phase);
    buildPhase(state, opts.plan || DEFAULT_PLAN, opts);
    const goldBefore = state.gold, t0 = state.tick;
    const r = M.startWave(state); if (!r.ok) throw new Error(r.error);
    let inner = 0;
    while (state.phase === 'combat' && inner++ < 300000 && totalSteps < 2000000) { M.step(state, 0.05); totalSteps++; }
    if (opts.verbose) log.push({ cleared: state.stats.wavesCleared, duringWave: state.waveIndex + (state.phase === 'victory' ? 0 : 1), phase: state.phase, baseHp: state.baseHp, goldBefore, goldAfter: state.gold, towers: state.towers.map((t) => `${t.type}.L${t.level + 1}@${t.col},${t.row}`), kills: state.stats.kills });
    if (inner >= 300000) throw new Error('wave did not finish');
  }
  return { seed, phase: state.phase, wave: Math.min(state.waveIndex + 1, WAVE_COUNT), baseHp: state.baseHp, gold: state.gold, stats: state.stats, towers: state.towers.map((t) => ({ type: t.type, level: t.level + 1, col: t.col, row: t.row, damage: Math.round(t.damage), kills: t.kills })), log: opts.verbose ? log : undefined, ticks: state.tick, totalSteps };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const seed = Number(process.argv[2] || 15105); const verbose = process.argv.includes('--verbose');
  const r = simulateRun(seed, { verbose });
  console.log(JSON.stringify(r, null, 2));
}
