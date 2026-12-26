// AETHER GRID — content/tuning tables and path geometry (original work for order 15105).
export const TITLE = 'AETHER GRID';
export const SUBTITLE = 'Last Signal Defense';

export const FIELD = { x: 24, y: 104, cols: 16, rows: 9, cell: 54 };
export const WIDE = 1280, HIGH = 720;
export const START_GOLD = 300;
export const START_BASE_HP = 20;

export const MAPS = {
  signal_basin: {
    name: 'SIGNAL BASIN', tag: 'Sector K-7',
    note: 'The last uplink dish. Hold the line for twelve inbound waves.',
    pathCells: [
      [0,1],[1,1],[2,1],[3,1],[4,1],[5,1],
      [5,2],[5,3],[5,4],
      [4,4],[3,4],[2,4],
      [2,5],[2,6],[2,7],
      [3,7],[4,7],[5,7],[6,7],[7,7],[8,7],
      [8,6],[8,5],[8,4],[8,3],
      [9,3],[10,3],[11,3],[12,3],
      [12,4],[12,5],[12,6],
      [13,6],[14,6],[15,6],
    ],
  },
};

export function buildGeometry(mapId = 'signal_basin') {
  const map = MAPS[mapId]; const cell = FIELD.cell;
  const points = map.pathCells.map(([c, r]) => ({ x: FIELD.x + (c + 0.5) * cell, y: FIELD.y + (r + 0.5) * cell }));
  const last = map.pathCells[map.pathCells.length - 1];
  points.push({ x: FIELD.x + FIELD.cols * cell + 18, y: FIELD.y + (last[1] + 0.5) * cell });
  const segments = []; let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1]; const len = Math.hypot(b.x - a.x, b.y - a.y);
    segments.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, len, start: total }); total += len;
  }
  const pathSet = new Set(map.pathCells.map(([c, r]) => c + ',' + r));
  return { points, segments, length: total, pathSet };
}
export const GEOMETRY = Object.fromEntries(Object.keys(MAPS).map((id) => [id, buildGeometry(id)]));
export function positionAt(geom, dist) {
  const d = Math.max(0, Math.min(dist, geom.length));
  for (const s of geom.segments) { if (d <= s.start + s.len + 1e-9) { const t = s.len === 0 ? 0 : (d - s.start) / s.len; return { x: s.ax + (s.bx - s.ax) * t, y: s.ay + (s.by - s.ay) * t }; } }
  const p = geom.points[geom.points.length - 1]; return { x: p.x, y: p.y };
}

// ---------------------------------------------------------------- enemies
export const ENEMIES = {
  scout: { name: 'Scout Drone', hp: 201, speed: 78, armor: 0, reward: 7, leak: 1, radius: 6.5, color: '#5ce1d0', ink: '#0c5c63', glyph: 'S', desc: 'Light, plentiful, surprisingly stubborn.' },
  runner: { name: 'Dart Runner', hp: 145, speed: 128, armor: 0, reward: 8, leak: 1, radius: 6, color: '#ffd166', ink: '#6b4b10', glyph: 'R', slowResist: 0.5, desc: 'Fast; resists 50% of slow effects.' },
  brute: { name: 'Bulwark Brute', hp: 800, speed: 46, armor: 5, reward: 17, leak: 2, radius: 8, color: '#e06c75', ink: '#5b1824', glyph: 'B', desc: 'Armor 5 reduces every damage instance by 5 (min 1).' },
  weaver: { name: 'Mend Weaver', hp: 400, speed: 70, armor: 1, reward: 14, leak: 1, radius: 7, color: '#b58cff', ink: '#3b216e', glyph: 'W', support: { interval: 2.4, radius: 95, heal: 10 }, desc: 'Every 2.4s heals other enemies within 95px for 10 HP. Kill it early.' },
  leviathan: { name: 'Leviathan Core', hp: 11600, speed: 30, armor: 8, reward: 300, leak: 20, radius: 11, color: '#ff6b81', ink: '#611126', glyph: 'L', slowResist: 0.5, boss: true, desc: 'WAVE 12 BOSS — heavy armor, slow resist, enormous integrity.' },
};

// ---------------------------------------------------------------- towers (levels[0] is build cost; levels[1..2] are upgrade costs)
export const TOWERS = {
  pulse: {
    name: 'Pulse Coil', role: 'single', glyph: 'P', color: '#42d7ff', ink: '#0a3044',
    desc: 'Rapid single-target bolts. Cheap, reliable, weak against heavy armor.',
    levels: [
      { cost: 65, damage: 10, interval: 0.55, range: 150 },
      { cost: 60, damage: 17, interval: 0.48, range: 162 },
      { cost: 95, damage: 27, interval: 0.42, range: 175 },
    ],
  },
  mortar: {
    name: 'Arc Mortar', role: 'splash', glyph: 'M', color: '#ffab4d', ink: '#4d2a0b',
    desc: 'Lobs a charged shell at the priority target; splashes all enemies near impact.',
    levels: [
      { cost: 110, damage: 30, interval: 1.65, range: 210, splash: 56 },
      { cost: 95, damage: 46, interval: 1.55, range: 222, splash: 62 },
      { cost: 145, damage: 68, interval: 1.45, range: 234, splash: 70 },
    ],
  },
  frost: {
    name: 'Rime Spire', role: 'pulse', glyph: 'F', color: '#8fe8ff', ink: '#13384a',
    desc: 'Pulses all enemies in range with cold damage and a slow. Core support tower.',
    levels: [
      { cost: 85, damage: 5, interval: 1.0, range: 155, slowFactor: 0.55, slowDuration: 1.6 },
      { cost: 70, damage: 9, interval: 0.95, range: 166, slowFactor: 0.45, slowDuration: 1.8 },
      { cost: 110, damage: 14, interval: 0.9, range: 180, slowFactor: 0.35, slowDuration: 2.1 },
    ],
  },
  rail: {
    name: 'Void Lance', role: 'rail', glyph: 'V', color: '#cc8cff', ink: '#331b54',
    desc: 'Long-range armor-piercing shot on the priority target. Slow but final.',
    levels: [
      { cost: 150, damage: 72, interval: 2.2, range: 270 },
      { cost: 120, damage: 112, interval: 2.1, range: 282 },
      { cost: 170, damage: 168, interval: 2.0, range: 296 },
    ],
    armorPierce: true,
  },
};
export const TOWER_IDS = Object.keys(TOWERS);
export const TARGET_MODES = ['first', 'strongest', 'nearest'];
export const TARGET_LABEL = { first: 'FIRST → exit', strongest: 'STRONGEST', nearest: 'NEAREST' };
export const MAX_TOWER_LEVEL = 2; // levels index 0..2 = L1..L3
export const SELL_REFUND = 0.70;

// ---------------------------------------------------------------- 12 waves (groups spawn in parallel unless delay/interval separate)
// delay: seconds from wave start to first spawn; interval: seconds between spawns of this group; count: enemies.
export const WAVES = [
  { name: 'First Ping', groups: [ { type: 'scout', count: 8, delay: 0.5, interval: 0.75 } ] },
  { name: 'Sprinters', groups: [ { type: 'scout', count: 6, delay: 0.4, interval: 0.65 }, { type: 'runner', count: 4, delay: 4.2, interval: 0.55 } ] },
  { name: 'Cross Signal', groups: [ { type: 'runner', count: 10, delay: 0.4, interval: 0.5 }, { type: 'scout', count: 6, delay: 1.2, interval: 0.8 } ] },
  { name: 'Hard Shells', groups: [ { type: 'brute', count: 3, delay: 0.5, interval: 1.8 }, { type: 'scout', count: 6, delay: 0.5, interval: 0.65 } ] },
  { name: 'Weaving', groups: [ { type: 'weaver', count: 2, delay: 1.0, interval: 2.5 }, { type: 'runner', count: 8, delay: 0.5, interval: 0.5 }, { type: 'scout', count: 4, delay: 4.0, interval: 0.9 } ] },
  { name: 'Iron Rain', groups: [ { type: 'brute', count: 4, delay: 0.5, interval: 1.6 }, { type: 'runner', count: 8, delay: 2.0, interval: 0.45 } ] },
  { name: 'Choir', groups: [ { type: 'weaver', count: 3, delay: 0.5, interval: 2.0 }, { type: 'scout', count: 8, delay: 1.0, interval: 0.6 }, { type: 'runner', count: 8, delay: 3.0, interval: 0.45 } ] },
  { name: 'Breaker', groups: [ { type: 'brute', count: 5, delay: 0.5, interval: 1.4 }, { type: 'runner', count: 10, delay: 1.5, interval: 0.4 }, { type: 'weaver', count: 2, delay: 4.0, interval: 2.5 } ] },
  { name: 'Signal Storm', groups: [ { type: 'scout', count: 10, delay: 0.5, interval: 0.4 }, { type: 'runner', count: 10, delay: 2.0, interval: 0.4 }, { type: 'brute', count: 3, delay: 3.0, interval: 1.5 }, { type: 'weaver', count: 2, delay: 1.5, interval: 2.0 } ] },
  { name: 'Tide of Iron', groups: [ { type: 'brute', count: 6, delay: 0.5, interval: 1.25 }, { type: 'weaver', count: 3, delay: 1.0, interval: 1.8 }, { type: 'runner', count: 12, delay: 2.0, interval: 0.35 } ] },
  { name: 'Blackout', groups: [ { type: 'runner', count: 16, delay: 0.4, interval: 0.3 }, { type: 'brute', count: 5, delay: 1.5, interval: 1.3 }, { type: 'weaver', count: 3, delay: 2.5, interval: 1.7 }, { type: 'scout', count: 8, delay: 3.0, interval: 0.5 } ] },
  { name: 'LEVIATHAN', boss: true, groups: [ { type: 'leviathan', count: 1, delay: 1.0, interval: 1 }, { type: 'scout', count: 10, delay: 0.5, interval: 0.45 }, { type: 'runner', count: 10, delay: 2.5, interval: 0.4 }, { type: 'weaver', count: 2, delay: 5.0, interval: 2.0 } ] },
];
export const WAVE_COUNT = WAVES.length;
export function waveClearBonus(index) { return 25 + index * 5; }
export function expandWave(index) {
  const events = [];
  for (const g of WAVES[index].groups) for (let i = 0; i < g.count; i++) events.push({ t: +(g.delay + i * g.interval).toFixed(4), type: g.type });
  events.sort((a, b) => a.t - b.t || (a.type < b.type ? -1 : 1));
  return events;
}
export function towerStats(type, level) { return TOWERS[type].levels[level]; }
export function upgradeCost(type, level) { return level < MAX_TOWER_LEVEL ? TOWERS[type].levels[level + 1].cost : null; }
export function sellValue(tower) { return Math.floor(tower.invested * SELL_REFUND); }
