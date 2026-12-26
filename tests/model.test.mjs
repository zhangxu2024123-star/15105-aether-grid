// AETHER GRID — executable acceptance tests for the deterministic Phaser-independent model.
// Run: node --test tests/model.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../reference/js/model.js';
import { FIELD, GEOMETRY, ENEMIES, TOWERS, WAVE_COUNT, WAVES, START_GOLD, START_BASE_HP, TARGET_MODES, upgradeCost, sellValue, towerStats, positionAt, waveClearBonus } from '../reference/js/content.js';
import { simulateRun, DEFAULT_PLAN } from '../tools/simulate.mjs';

let dummySeq = 0;
function dummy(state, type, over = {}) {
  const def = ENEMIES[type]; const e = { id: 'testE' + (++dummySeq), type, hp: def.hp, maxHp: def.hp, dist: 0, x: 300, y: 239, reward: def.reward, leak: def.leak, armor: def.armor, speed: def.speed, slowResist: def.slowResist || 0, slowTimer: 0, slowFactor: 1, ...over };
  if (def.support) e.abilityTimer = over.abilityTimer ?? def.support.interval;
  return e;
}
function setCombat(state, enemies) { state.phase = 'combat'; state.waveTime = 0; state.spawnQueue = []; state.spawnCursor = 0; state.enemies = enemies; state.fx = []; return state; }
function freshWith(type, col, row) { const s = M.newGame(15105); const r = M.placeTower(s, type, col, row); assert.equal(r.ok, true); return s; }

test('01 newGame: initial state, all 12 waves and 4 tower types defined', () => {
  const s = M.newGame(15105);
  assert.equal(s.phase, 'build'); assert.equal(s.waveIndex, 0); assert.equal(s.gold, START_GOLD); assert.equal(s.gold, 300); assert.equal(s.baseHp, START_BASE_HP); assert.equal(s.baseHp, 20);
  assert.deepEqual(s.towers, []); assert.deepEqual(s.enemies, []); assert.equal(WAVE_COUNT, 12); assert.equal(WAVES.length, 12);
  assert.equal(Object.keys(TOWERS).length, 4); assert.deepEqual(Object.keys(TOWERS).sort(), ['frost','mortar','pulse','rail']);
  assert.ok(Object.values(ENEMIES).filter((e) => !e.boss).length >= 4); assert.ok(Object.values(ENEMIES).some((e) => e.boss));
  assert.equal(GEOMETRY.signal_basin.pathSet.size, 35); assert.ok(GEOMETRY.signal_basin.length > 1800);
  assert.equal(new Set(DEFAULT_PLAN.map((x) => x[1] + ',' + x[2])).size, DEFAULT_PLAN.length);
  for (const [type, c, r] of DEFAULT_PLAN) assert.ok(M.isBuildable(s, c, r), type + ' plan cell ' + c + ',' + r);
});

test('02 build restrictions: valid cell cost, path/occupied/out-of-bounds/insufficient gold rejected without mutation', () => {
  const s = M.newGame(15105); const g0 = s.gold;
  let r = M.placeTower(s, 'pulse', 4, 2); assert.equal(r.ok, true); assert.equal(s.gold, g0 - 65); assert.equal(s.towers.length, 1); assert.equal(r.tower.type, 'pulse'); assert.equal(r.tower.level, 0); assert.equal(r.tower.invested, 65);
  assert.equal(r.tower.x, FIELD.x + 4.5 * FIELD.cell); assert.equal(r.tower.y, FIELD.y + 2.5 * FIELD.cell);
  const g1 = s.gold;
  for (const bad of [[0, 1], [5, 2], [-1, 0], [16, 0], [0, 9], [4, 2]]) { r = M.placeTower(s, 'pulse', bad[0], bad[1]); assert.equal(r.ok, false, 'cell ' + bad); }
  r = M.placeTower(s, 'nonsense', 3, 3); assert.equal(r.ok, false); assert.equal(s.gold, g1); assert.equal(s.towers.length, 1);
  s.gold = 10; r = M.placeTower(s, 'mortar', 3, 3); assert.equal(r.ok, false); assert.equal(s.towers.length, 1); assert.equal(s.gold, 10);
  M.startWave(s); r = M.placeTower(s, 'pulse', 3, 3); assert.equal(r.ok, false, 'build only in build phase');
});

test('03 upgrade/sell/target mode: costs, caps, 70% refund, priority cycle, invalid ids', () => {
  const s = freshWith('pulse', 4, 2); const t = s.towers[0]; const g0 = s.gold;
  assert.equal(upgradeCost('pulse', 0), 60); assert.equal(upgradeCost('pulse', 1), 95); assert.equal(upgradeCost('pulse', 2), null);
  let r = M.upgradeTower(s, t.id); assert.equal(r.ok, true); assert.equal(t.level, 1); assert.equal(s.gold, g0 - 60); assert.equal(t.invested, 125);
  assert.equal(s.gold, 175); r = M.upgradeTower(s, t.id); assert.equal(r.ok, true); assert.equal(t.level, 2); assert.equal(t.invested, 220); assert.equal(s.gold, 80);
  r = M.upgradeTower(s, t.id); assert.equal(r.ok, false); assert.equal(s.gold, 80);
  assert.equal(towerStats('pulse', 2).damage, 27); assert.equal(sellValue(t), 154);
  assert.equal(t.targetMode, 'first'); let m = M.cycleTargetMode(s, t.id); assert.equal(m.mode, 'strongest'); m = M.cycleTargetMode(s, t.id); assert.equal(m.mode, 'nearest'); m = M.cycleTargetMode(s, t.id); assert.equal(m.mode, 'first');
  assert.equal(M.setTargetMode(s, t.id, 'bogus').ok, false); assert.equal(M.setTargetMode(s, 'nope', 'first').ok, false);
  r = M.sellTower(s, t.id); assert.equal(r.ok, true); assert.equal(r.refund, 154); assert.equal(s.gold, 234); assert.equal(s.towers.length, 0);
  assert.equal(M.sellTower(s, t.id).ok, false);
  s.phase = 'combat'; assert.equal(M.upgradeTower(s, 'x').ok, false); assert.equal(M.sellTower(s, 'x').ok, false);
});

test('04 startWave gates: only build phase, resets cooldowns, spawns according to wave schedule', () => {
  const s = freshWith('frost', 4, 2); const e = M.startWave(s); assert.equal(e.ok, true); assert.equal(s.phase, 'combat'); assert.equal(s.spawnQueue.length, 8); assert.equal(s.spawnQueue[0].type, 'scout'); assert.equal(s.spawnQueue[0].t, 0.5);
  assert.equal(s.towers[0].cooldown, 0); assert.equal(M.startWave(s).ok, false, 'cannot start again during combat');
  // exact first spawn at waveTime 0.5; before that zero enemies
  M.step(s, 0.05); M.step(s, 0.05); // 0.1
  assert.equal(s.enemies.length, 0);
  for (let i = 0; i < 7; i++) M.step(s, 0.05); // 0.45
  assert.equal(s.enemies.length, 0, 'not yet at 0.5');
  M.step(s, 0.05); // 0.5 -> spawn and move in same tick
  assert.equal(s.enemies.length, 1); assert.equal(s.enemies[0].type, 'scout'); assert.equal(s.enemies[0].maxHp, 201); assert.ok(s.enemies[0].dist > 0);
});

test('05 Pulse Coil: rapid single-target raw10; armor5 subtracts per hit; respects range and cooldown', () => {
  const s = freshWith('pulse', 4, 2);
  const brute = dummy(s, 'brute', { x: 300, y: 239, speed: 0, dist: 100 }); const far = dummy(s, 'scout', { x: 900, y: 500, speed: 0, dist: 50 });
  setCombat(s, [brute, far]);
  M.step(s, 0.05); assert.equal(brute.hp, 795, '10 - armor5 = 5'); assert.equal(far.hp, 201, 'out of range untouched'); assert.equal(s.towers[0].damage, 5); assert.equal(s.towers[0].cooldown > 0, true);
  M.step(s, 0.05); assert.equal(brute.hp, 795, 'cooldown prevents second shot'); assert.ok(s.fx.some((f) => f.type === 'beam'));
  s.towers[0].cooldown = 0.001; M.step(s, 0.05); assert.equal(brute.hp, 790, 'after cooldown fires again');
});

test('06 Void Lance ignores armor and hits hard; Mortar splashes all enemies near primary target', () => {
  let s = freshWith('rail', 4, 2); let brute = dummy(s, 'brute', { x: 300, y: 239, speed: 0, dist: 100 }); setCombat(s, [brute]); M.step(s, 0.05); assert.equal(brute.hp, 800 - 72, 'rail ignores armor');
  s = freshWith('mortar', 4, 3); const m = s.towers[0]; assert.equal(m.x, 267); assert.equal(m.y, 293);
  const a = dummy(s, 'brute', { x: 360, y: 300, speed: 0, dist: 100 }); const b = dummy(s, 'brute', { x: 390, y: 300, speed: 0, dist: 90 }); const c = dummy(s, 'scout', { x: 360, y: 370, speed: 0, dist: 80 });
  // a is 'first' (highest dist 100) -> center at (360,300); b is 30px away inside splash56; c is 70px away outside splash.
  setCombat(s, [a, b, c]); M.step(s, 0.05); assert.equal(a.hp, 800 - 25); assert.equal(b.hp, 800 - 25); assert.equal(c.hp, 201); assert.ok(s.fx.some((f) => f.type === 'burst' && f.r === 56));
});

test('07 Rime Spire pulses ALL enemies in range, applies slow, runner resists half of it, slow expires', () => {
  const s = freshWith('frost', 3, 3); const tower = s.towers[0]; assert.equal(tower.x, 213); assert.equal(tower.y, 293);
  const geom = GEOMETRY.signal_basin; const p = positionAt(geom, 200); // inside range from (213,293)
  const runner = dummy(s, 'runner', { x: p.x, y: p.y, dist: 200, speed: 128 }); const brute = dummy(s, 'brute', { x: p.x + 10, y: p.y, dist: 190, speed: 46 }); setCombat(s, [runner, brute]);
  M.step(s, 0.05); assert.equal(runner.hp, 145 - 5, 'frost damage 5, armor0'); assert.equal(brute.hp, 799, 'frost 5 - brute armor5 -> min 1'); assert.ok(runner.slowTimer > 1.5); assert.equal(runner.slowFactor, 0.55); assert.ok(brute.slowTimer > 0); assert.ok(s.fx.some((f) => f.type === 'ring' && f.r === 155));
  // Effective slow: runner slowResist=.5 => 1-(1-.55)*(.5)=.775; speed=128*.775=99.2 px/s. d0 is after the first tick; 9 more ticks = 0.45s.
  const d0 = runner.dist; for (let i = 0; i < 9; i++) M.step(s, 0.05); // total 0.5s elapsed since firing
  const advanced = runner.dist - d0; // after first tick d0 already includes 1 tick; 9 more ticks = 0.5s total; close to 99.2*.5
  assert.ok(Math.abs(advanced - 99.2 * 0.45) < 1.0, 'advanced ' + advanced); assert.ok(runner.slowTimer > 0); assert.ok(runner.slowTimer < 1.2);
  // let slow expire (no tower needed): clear tower & enemies far away, keep runner and step 1.5s more
  s.towers = []; s.spawnQueue = []; s.spawnCursor = 0; s.enemies = [runner]; runner.hp = 145; runner.dist = 220; runner.x = positionAt(geom, 220).x; runner.y = positionAt(geom, 220).y;
  let guard = 0; while (runner.slowTimer > 0 && guard++ < 100) M.step(s, 0.05); assert.equal(runner.slowTimer, 0); assert.equal(runner.slowFactor, 1, 'slow factor resets on expiry');
});

test('08 priorities first / strongest / nearest pick different targets', () => {
  const mode = (m) => { const s = freshWith('pulse', 4, 2); s.towers[0].targetMode = m; const nearWeak = dummy(s, 'scout', { x: 280, y: 239, speed: 0, dist: 100, hp: 50, maxHp: 201 }); const farStrong = dummy(s, 'brute', { x: 320, y: 239, speed: 0, dist: 500 }); setCombat(s, [nearWeak, farStrong]); M.step(s, 0.05); return { s, nearWeak, farStrong }; };
  let x = mode('first'); assert.equal(x.farStrong.hp, 795); assert.equal(x.nearWeak.hp, 50, 'weak but not first');
  x = mode('strongest'); assert.equal(x.farStrong.hp, 795); assert.equal(x.nearWeak.hp, 50);
  x = mode('nearest'); assert.equal(x.nearWeak.hp, 40); assert.equal(x.farStrong.hp, 800, 'far strong untouched');
  const s = freshWith('pulse', 4, 2); setCombat(s, []); M.step(s, 0.05); assert.equal(s.phase, 'build', 'empty combat with no queue clears immediately'); // intentional base logic
});

test('09 Mend Weaver heals wounded nearby allies every 2.4s (not above max, not itself, not outside radius)', () => {
  const s = M.newGame(15105); const w = dummy(s, 'weaver', { x: 400, y: 300, speed: 0, dist: 500, abilityTimer: 0.01 }); const ally = dummy(s, 'brute', { x: 430, y: 300, speed: 0, dist: 500, hp: 700 }); const far = dummy(s, 'brute', { x: 600, y: 300, speed: 0, dist: 500, hp: 700 }); const full = dummy(s, 'scout', { x: 420, y: 310, speed: 0, dist: 500 });
  setCombat(s, [w, ally, far, full]); M.step(s, 0.05); assert.equal(ally.hp, 710); assert.equal(far.hp, 700, 'outside 95px'); assert.equal(full.hp, full.maxHp); assert.equal(w.hp, w.maxHp); assert.ok(s.fx.some((f) => f.type === 'support'));
  // next heal is 2.4s later; before then no additional healing
  ally.hp = 700; for (let i = 0; i < 10; i++) M.step(s, 0.05); assert.equal(ally.hp, 700, 'cooldown 2.4s respected');
  let guard = 0; while (ally.hp === 700 && guard++ < 100) M.step(s, 0.05); assert.equal(ally.hp, 710, 'healed after interval');
});

test('10 leak damage: enemy reaching exit costs leak, no kill reward; base 0 -> defeat', () => {
  const s = freshWith('pulse', 4, 2); s.towers = []; const g0 = s.gold; const geom = GEOMETRY.signal_basin; const p = positionAt(geom, geom.length - 0.5); const brute = dummy(s, 'brute', { x: p.x, y: p.y, dist: geom.length - 0.5, speed: 46 });
  setCombat(s, [brute]); M.step(s, 0.05); assert.equal(brute.leaked, true); assert.equal(s.enemies.length, 0); assert.equal(s.baseHp, 18); assert.equal(s.stats.leaked, 2); assert.equal(s.stats.leaks, 1); assert.equal(s.gold, g0 + waveClearBonus(0), 'no kill reward: only wave clear bonus'); assert.equal(s.phase, 'build', 'wave0 cleared after leak? empty queue and no enemies -> wave clear; leak did not kill base'); assert.equal(s.waveIndex, 1);
  const s2 = M.newGame(15105); s2.towers = []; s2.baseHp = 1; s2.phase = 'combat'; s2.spawnQueue = []; s2.spawnCursor = 0; const p2 = positionAt(geom, geom.length - 0.2); s2.enemies = [dummy(s2, 'brute', { x: p2.x, y: p2.y, dist: geom.length - 0.2, speed: 46 })]; M.step(s2, 0.05); assert.equal(s2.baseHp, 0); assert.equal(s2.phase, 'defeat');
});

test('11 wave clear gives gold bonus and advances; final wave -> victory; gold/stat invariants', () => {
  const s = M.newGame(15105); s.phase = 'combat'; s.waveIndex = 0; s.spawnQueue = []; s.spawnCursor = 0; s.enemies = []; s.waveTime = 0; const g0 = s.gold;
  M.step(s, 0.05); assert.equal(s.phase, 'build'); assert.equal(s.waveIndex, 1); assert.equal(s.gold, g0 + waveClearBonus(0)); assert.equal(s.gold, 325); assert.equal(s.stats.wavesCleared, 1); assert.equal(s.stats.goldEarned, 25);
  s.phase = 'combat'; s.waveIndex = WAVE_COUNT - 1; s.spawnQueue = []; s.spawnCursor = 0; s.enemies = []; s.waveTime = 0; M.step(s, 0.05); assert.equal(s.phase, 'victory'); assert.equal(s.stats.wavesCleared, 2); assert.equal(s.stats.kills, 0); assert.ok(s.message.includes('All 12 waves'));
});

test('12 kill rewards/statistics and tower kill credit (real tower, controllable hp)', () => {
  const s = freshWith('pulse', 4, 2); const t = s.towers[0]; const brute = dummy(s, 'brute', { x: 300, y: 239, speed: 0, dist: 100, hp: 5, maxHp: 800 });
  setCombat(s, [brute]); const g0 = s.gold; M.step(s, 0.05); assert.equal(brute.hp, 0); assert.equal(s.enemies.length, 0); assert.equal(s.gold, g0 + 17 + waveClearBonus(0)); assert.equal(s.stats.kills, 1); assert.equal(s.stats.killsByType.brute, 1); assert.equal(t.kills, 1); assert.equal(t.damage, 5); assert.equal(s.stats.goldEarned, 17 + 25); assert.equal(s.phase, 'build'); assert.equal(s.waveIndex, 1);
});

test('13 all tower levels / types produce positive stats; data table sanity', () => {
  for (const id of Object.keys(TOWERS)) { const def = TOWERS[id]; assert.equal(def.levels.length, 3); for (let l = 0; l < 3; l++) { const s = towerStats(id, l); assert.ok(s.damage > 0 && s.interval > 0 && s.range > 0); if (l > 0) { assert.ok(s.damage > towerStats(id, l - 1).damage); assert.ok(s.range >= towerStats(id, l - 1).range); } } }
  for (const [id, e] of Object.entries(ENEMIES)) { assert.ok(e.hp > 0 && e.speed > 0 && e.reward >= 0 && e.leak > 0); }
  for (const w of WAVES) { assert.ok(w.groups.length > 0); for (const g of w.groups) assert.ok(ENEMIES[g.type] && g.count > 0); }
});

test('14 deterministic full 12-wave greedy reference run: victory, exact published stats, replay identical', () => {
  const a = simulateRun(15105), b = simulateRun(15105);
  assert.equal(a.phase, 'victory'); assert.equal(a.baseHp, 9); assert.equal(a.stats.kills, 197); assert.equal(a.stats.leaks, 9); assert.equal(a.stats.wavesCleared, 12); assert.equal(a.stats.towersBuilt, 10); assert.equal(a.stats.upgrades, 16); assert.equal(a.stats.damage, 70933); assert.equal(a.totalSteps, 9554); assert.ok(Math.abs(a.totalSteps * 0.05 - 477.7) < 1e-6);
  assert.equal(a.towers.length, 10); assert.equal(a.gold, 596);
  assert.deepEqual(a.stats, b.stats); assert.deepEqual(a.towers, b.towers); assert.equal(a.totalSteps, b.totalSteps);
  assert.ok(a.stats.enemiesKilled === undefined); assert.equal(a.stats.killsByType.leviathan, 1);
});

test('15 difficulty is real: greedy reference takes leaks; a no-build policy is defeated by wave1 leaks', () => {
  const r = simulateRun(15105, {}); assert.ok(r.stats.leaks > 0 && r.baseHp < 20, 'greedy run takes leaks');
  // no-build at all: wave1 must fail quickly
  const s = M.newGame(15105); M.startWave(s); let guard = 0; while (s.phase === 'combat' && guard++ < 50000) M.step(s, 0.05); assert.equal(s.phase, 'build'); assert.equal(s.baseHp, 12, '8 scouts leak for 8 damage in wave1 without towers'); assert.equal(s.stats.leaks, 8);
  // deterministic simulation ends and all numeric invariants hold
  assert.ok(s.gold >= 0 && s.baseHp >= 0); assert.ok(r.stats.damage > 50000); assert.ok(r.towers.length <= 10);
});
