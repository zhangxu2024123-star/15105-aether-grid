// AETHER GRID — deterministic tower-defense simulation. Pure ES module (no DOM, no Phaser import).
import {
  MAPS, GEOMETRY, FIELD, ENEMIES, TOWERS, TOWER_IDS, TARGET_MODES, MAX_TOWER_LEVEL,
  WAVES, WAVE_COUNT, START_GOLD, START_BASE_HP, expandWave, waveClearBonus, towerStats,
  upgradeCost, sellValue, positionAt,
} from './content.js';

export const MODEL_VERSION = '1.0.0';

export function newGame(seed = 15105, mapId = 'signal_basin') {
  if (!MAPS[mapId]) throw new Error('Unknown map ' + mapId);
  return {
    version: 1, seed: Number(seed) >>> 0, mapId,
    gold: START_GOLD, baseHp: START_BASE_HP, maxBaseHp: START_BASE_HP,
    waveIndex: 0, phase: 'build', // build | combat | victory | defeat
    tick: 0, waveTime: 0, spawnCursor: 0, spawnQueue: [], enemies: [], towers: [],
    nextEnemyId: 1, nextTowerId: 1, fx: [], message: 'Build phase — place towers, then start wave 1.',
    stats: { kills: 0, killsByType: {}, leaked: 0, leaks: 0, goldEarned: 0, damage: 0, wavesCleared: 0, towersBuilt: 0, towersSold: 0, upgrades: 0 },
  };
}
export function getGeometry(state) { return GEOMETRY[state.mapId]; }
export function cellCenter(col, row) { return { x: FIELD.x + (col + 0.5) * FIELD.cell, y: FIELD.y + (row + 0.5) * FIELD.cell }; }
export function towerAt(state, col, row) { return state.towers.find((t) => t.col === col && t.row === row) || null; }
export function isBuildable(state, col, row) {
  if (!Number.isInteger(col) || !Number.isInteger(row) || col < 0 || row < 0 || col >= FIELD.cols || row >= FIELD.rows) return false;
  if (getGeometry(state).pathSet.has(col + ',' + row)) return false;
  if (towerAt(state, col, row)) return false;
  return true;
}

export function placeTower(state, type, col, row) {
  if (state.phase !== 'build') return { ok: false, error: 'Towers can only be built in the build phase.' };
  const def = TOWERS[type]; if (!def) return { ok: false, error: 'Unknown tower type.' };
  if (!isBuildable(state, col, row)) return { ok: false, error: 'That cell cannot hold a tower.' };
  const cost = def.levels[0].cost; if (state.gold < cost) return { ok: false, error: 'Not enough gold.' };
  const c = cellCenter(col, row); state.gold -= cost;
  const tower = { id: 't' + state.nextTowerId++, type, col, row, x: c.x, y: c.y, level: 0, cooldown: 0, invested: cost, targetMode: 'first', kills: 0, damage: 0 };
  state.towers.push(tower); state.stats.towersBuilt += 1; state.message = `${def.name} built at ${col},${row} for ${cost}g.`;
  return { ok: true, tower };
}
function findTower(state, id) { return state.towers.find((t) => t.id === id || String(t.id) === String(id)) || null; }
export function upgradeTower(state, id) {
  if (state.phase !== 'build') return { ok: false, error: 'Upgrades only in the build phase.' };
  const t = findTower(state, id); if (!t) return { ok: false, error: 'Tower not found.' };
  if (t.level >= MAX_TOWER_LEVEL) return { ok: false, error: 'Tower is already level 3.' };
  const cost = upgradeCost(t.type, t.level); if (state.gold < cost) return { ok: false, error: 'Not enough gold.' };
  state.gold -= cost; t.level += 1; t.invested += cost; t.cooldown = 0; state.stats.upgrades += 1; state.message = `${TOWERS[t.type].name} upgraded to L${t.level + 1} for ${cost}g.`;
  return { ok: true, tower: t, level: t.level };
}
export function sellTower(state, id) {
  if (state.phase !== 'build') return { ok: false, error: 'Selling only in the build phase.' };
  const t = findTower(state, id); if (!t) return { ok: false, error: 'Tower not found.' };
  const refund = sellValue(t); state.gold += refund; state.towers = state.towers.filter((x) => x.id !== t.id); state.stats.towersSold += 1; state.message = `${TOWERS[t.type].name} sold for ${refund}g (70% of ${t.invested}g invested).`;
  return { ok: true, refund };
}
export function setTargetMode(state, id, mode) {
  if (state.phase === 'victory' || state.phase === 'defeat') return { ok: false, error: 'Run is over.' };
  if (!TARGET_MODES.includes(mode)) return { ok: false, error: 'Unknown target mode.' };
  const t = findTower(state, id); if (!t) return { ok: false, error: 'Tower not found.' };
  t.targetMode = mode; return { ok: true, mode };
}
export function cycleTargetMode(state, id) {
  const t = findTower(state, id); if (!t) return { ok: false, error: 'Tower not found.' };
  return setTargetMode(state, id, TARGET_MODES[(TARGET_MODES.indexOf(t.targetMode) + 1) % TARGET_MODES.length]);
}

export function startWave(state) {
  if (state.phase !== 'build') return { ok: false, error: 'Can only start a wave during build phase.' };
  if (state.waveIndex >= WAVE_COUNT) return { ok: false, error: 'All waves already cleared.' };
  state.phase = 'combat'; state.waveTime = 0; state.spawnCursor = 0; state.spawnQueue = expandWave(state.waveIndex);
  for (const t of state.towers) t.cooldown = 0;
  state.message = `Wave ${state.waveIndex + 1}/${WAVE_COUNT} — ${WAVES[state.waveIndex].name} incoming!`;
  return { ok: true, wave: state.waveIndex };
}

function enemyCountIn(state) { return state.enemies.filter((e) => e.hp > 0).length; }
function spawnEnemy(state, type) {
  const def = ENEMIES[type]; const geom = getGeometry(state); const p = positionAt(geom, 0);
  const e = { id: 'e' + state.nextEnemyId++, type, hp: def.hp, maxHp: def.hp, dist: 0, x: p.x, y: p.y, reward: def.reward, leak: def.leak, armor: def.armor, speed: def.speed, slowResist: def.slowResist || 0, slowTimer: 0, slowFactor: 1 };
  if (def.support) e.abilityTimer = def.support.interval;
  state.enemies.push(e); return e;
}

function findTarget(state, tower, range) {
  let best = null; const r2 = range * range;
  for (const e of state.enemies) {
    if (e.hp <= 0) continue; const dx = e.x - tower.x, dy = e.y - tower.y; if (dx * dx + dy * dy > r2) continue;
    let better = false;
    if (!best) better = true;
    else if (tower.targetMode === 'first') better = e.dist > best.dist;
    else if (tower.targetMode === 'strongest') better = e.hp > best.hp;
    else if (tower.targetMode === 'nearest') better = (dx * dx + dy * dy) < ((best.x - tower.x) ** 2 + (best.y - tower.y) ** 2);
    if (better) best = e;
  }
  return best;
}
function applySlow(e, stats) {
  if (e.slowTimer <= 0) { e.slowFactor = stats.slowFactor; e.slowTimer = stats.slowDuration; }
  else { e.slowFactor = Math.min(e.slowFactor, stats.slowFactor); e.slowTimer = Math.max(e.slowTimer, stats.slowDuration); }
}
function effectiveSlow(e) { return 1 - (1 - e.slowFactor) * (1 - (e.slowResist || 0)); }

// Returns hp lost; kills immediately grant reward and update stats.
function damageEnemy(state, tower, e, rawDamage, ignoreArmor = false) {
  if (e.hp <= 0) return 0;
  let dmg = ignoreArmor ? rawDamage : Math.max(1, rawDamage - (e.armor || 0));
  dmg = Math.min(e.hp, dmg); e.hp -= dmg; state.stats.damage += dmg; if (tower) tower.damage += dmg;
  if (e.hp <= 0) {
    state.gold += e.reward; state.stats.goldEarned += e.reward; state.stats.kills += 1; state.stats.killsByType[e.type] = (state.stats.killsByType[e.type] || 0) + 1;
    if (tower) tower.kills += 1;
    state.fx.push({ type: 'death', x: e.x, y: e.y, color: ENEMIES[e.type].color, ttl: 0.28, maxTtl: 0.28 });
  }
  return dmg;
}

// One fixed simulation step. UI calls this at 20 Hz equivalent (dt=0.05) scaled by speed.
export function step(state, dt = 0.05) {
  if (!(dt > 0)) return state;
  // fade old visual fx
  if (state.fx.length) { state.fx = state.fx.filter((f) => { f.ttl -= dt; return f.ttl > 0; }); }
  if (state.phase !== 'combat') return state;
  state.tick += 1; state.waveTime += dt;
  // 1) spawn due enemies
  while (state.spawnCursor < state.spawnQueue.length && state.spawnQueue[state.spawnCursor].t <= state.waveTime + 1e-9) {
    spawnEnemy(state, state.spawnQueue[state.spawnCursor].type); state.spawnCursor += 1;
  }
  // 2) towers act in stable build order
  for (const tower of state.towers) {
    if (tower.cooldown > 0) tower.cooldown = Math.max(0, tower.cooldown - dt);
    if (tower.cooldown > 0) continue;
    const def = TOWERS[tower.type]; const s = towerStats(tower.type, tower.level);
    if (def.role === 'pulse') {
      // Frost/Rime pulse: all enemies in range
      const hit = state.enemies.filter((e) => e.hp > 0 && (e.x - tower.x) ** 2 + (e.y - tower.y) ** 2 <= s.range * s.range);
      if (!hit.length) continue;
      for (const e of hit) { damageEnemy(state, tower, e, s.damage, false); if (e.hp > 0) applySlow(e, s); }
      state.fx.push({ type: 'ring', x: tower.x, y: tower.y, r: s.range, color: def.color, ttl: 0.24, maxTtl: 0.24 });
      tower.cooldown = s.interval;
    } else {
      const target = findTarget(state, tower, s.range); if (!target) continue;
      if (def.role === 'single' || def.role === 'rail') {
        damageEnemy(state, tower, target, s.damage, !!def.armorPierce);
        state.fx.push({ type: 'beam', x1: tower.x, y1: tower.y, x2: target.x, y2: target.y, color: def.color, ttl: 0.14, maxTtl: 0.14 });
      } else if (def.role === 'splash') {
        const bx = target.x, by = target.y;
        for (const e of state.enemies) { if (e.hp > 0 && (e.x - bx) ** 2 + (e.y - by) ** 2 <= s.splash * s.splash) damageEnemy(state, tower, e, s.damage, false); }
        state.fx.push({ type: 'burst', x: bx, y: by, r: s.splash, color: def.color, ttl: 0.3, maxTtl: 0.3 });
      }
      tower.cooldown = s.interval;
    }
  }
  // 3) remove kills after tower fire
  state.enemies = state.enemies.filter((e) => e.hp > 0);
  // 4) enemy support abilities + movement
  const geom = getGeometry(state);
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const def = ENEMIES[e.type];
    if (def.support) {
      e.abilityTimer -= dt;
      if (e.abilityTimer <= 0) {
        e.abilityTimer += def.support.interval; let healed = false;
        for (const other of state.enemies) {
          if (other === e || other.hp <= 0 || other.hp >= other.maxHp) continue;
          if ((other.x - e.x) ** 2 + (other.y - e.y) ** 2 <= def.support.radius * def.support.radius) {
            const before = other.hp; other.hp = Math.min(other.maxHp, other.hp + def.support.heal); if (other.hp > before) { healed = true; state.fx.push({ type: 'heal', x: other.x, y: other.y, ttl: 0.4, maxTtl: 0.4 }); }
          }
        }
        if (healed) state.fx.push({ type: 'support', x: e.x, y: e.y, r: def.support.radius, ttl: 0.45, maxTtl: 0.45 });
      }
    }
    if (e.slowTimer > 0) { e.slowTimer = Math.max(0, e.slowTimer - dt); if (e.slowTimer === 0) e.slowFactor = 1; }
    const mult = e.slowTimer > 0 ? effectiveSlow(e) : 1;
    e.dist += e.speed * mult * dt; const p = positionAt(geom, e.dist); e.x = p.x; e.y = p.y;
    if (e.dist >= geom.length) {
      e.hp = 0; e.leaked = true; state.baseHp = Math.max(0, state.baseHp - e.leak); state.stats.leaked += e.leak; state.stats.leaks += 1;
      state.fx.push({ type: 'leak', x: FIELD.x + FIELD.cols * FIELD.cell, y: e.y, ttl: 0.4, maxTtl: 0.4 });
    }
  }
  state.enemies = state.enemies.filter((e) => e.hp > 0 && !e.leaked);
  // 5) defeat / wave clear
  if (state.baseHp <= 0) { state.phase = 'defeat'; state.baseHp = 0; state.message = 'The uplink is dark. The signal is lost.'; return state; }
  if (state.spawnCursor >= state.spawnQueue.length && state.enemies.length === 0) {
    const bonus = waveClearBonus(state.waveIndex); state.gold += bonus; state.stats.goldEarned += bonus; state.stats.wavesCleared += 1;
    if (state.waveIndex >= WAVE_COUNT - 1) { state.phase = 'victory'; state.message = `Leviathan Core destroyed. All ${WAVE_COUNT} waves held — the signal endures.`; }
    else { state.waveIndex += 1; state.phase = 'build'; state.spawnQueue = []; state.spawnCursor = 0; state.waveTime = 0; state.message = `Wave ${state.waveIndex} cleared! +${bonus}g. Build phase — start wave ${state.waveIndex + 1} when ready.`; }
  }
  return state;
}

export function countActive(state) { return enemyCountIn(state); }
export function towerRangeCircle(t) { return towerStats(t.type, t.level).range; }
