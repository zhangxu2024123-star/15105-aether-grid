// AETHER GRID — Phaser 3 presentation / input. All art is procedural Phaser Graphics + Text.
const Phaser = window.Phaser;
import { TITLE, SUBTITLE, FIELD, WIDE, HIGH, MAPS, GEOMETRY, ENEMIES, TOWERS, TOWER_IDS, TARGET_MODES, TARGET_LABEL, WAVES, WAVE_COUNT, waveClearBonus, towerStats, upgradeCost, sellValue, MAX_TOWER_LEVEL } from './content.js';
import * as M from './model.js';

const FSERIF = 'Georgia, "DejaVu Serif", serif';
const FSANS = '"Trebuchet MS", "DejaVu Sans", sans-serif';
const C = { bg: 0x07111b, panel: 0x0c1a28, panelLight: 0x12263a, line: 0x27435a, gold: 0xffce85, cream: 0xf7ead4, muted: 0x8fa5b8, teal: 0x58e1d0, red: 0xff737d, green: 0x75e6a4, purple: 0xcd9bff, blue: 0x5bc8ff };
const SB = { x: 916, y: 94, w: 340, h: 600 };
const BTN = { h: 48, gap: 10 };

class AetherScene extends Phaser.Scene {
  constructor() { super('aether'); }
  create() {
    this.g = this.add.graphics(); this.texts = []; this.hits = [];
    this.state = null; this.title = true; this.buildType = 'pulse'; this.selectedTowerId = null;
    this.paused = false; this.speed = 1; this.acc = 0; this.drawAcc = 1; this.toast = ''; this.toastUntil = 0; this.clock = 0;
    this.input.on('pointerdown', (p) => this.onClick(p.x, p.y));
    const k = this.input.keyboard;
    if (k) {
      k.addCapture(['SPACE','UP','DOWN','LEFT','RIGHT']);
      k.on('keydown', (ev) => this.onKey(ev));
    }
    this.redraw();
  }
  // ------------------------------------------------------------------ helper UI
  T(x, y, text, size, color, o = {}) {
    const t = this.add.text(x, y, text, { fontFamily: o.serif ? FSERIF : FSANS, fontSize: size + 'px', fontStyle: o.bold ? 'bold' : 'normal', color: color || '#f7ead4', align: o.align || 'left', lineSpacing: o.lineSpacing || 0, wordWrap: o.wrap ? { width: o.wrap } : undefined });
    t.setOrigin(o.origin ? o.origin[0] : 0, o.origin ? o.origin[1] : 0);
    if (o.shadow) t.setShadow(0, 0, o.shadowColor || '#ff9b3d', 18, true, true);
    t.setDepth(o.depth || 5); this.texts.push(t); return t;
  }
  hit(x, y, w, h, action, payload = null, disabled = false) { this.hits.push({ x, y, w, h, action, payload, disabled }); }
  hover(x, y, w, h) { const p = this.input.activePointer; return p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h; }
  button(x, y, w, h, label, action, payload = null, o = {}) {
    const disabled = !!o.disabled, hov = !disabled && this.hover(x, y, w, h); const col = o.color || C.gold; const base = o.base || 0x2a1b10;
    this.g.fillStyle(disabled ? 0x1d2632 : (hov ? 0x4a2f18 : base), 1); this.g.fillRoundedRect(x, y, w, h, 11);
    this.g.lineStyle(hov ? 2.5 : 1.5, disabled ? 0x3c4858 : (hov ? 0xfff1c9 : col), 1); this.g.strokeRoundedRect(x, y, w, h, 11);
    this.T(x + w / 2, y + h / 2 - Math.round(h * 0.19), label, o.size || Math.min(20, Math.round(h * 0.40)), disabled ? '#6b7889' : (hov ? '#fff5dd' : (o.text || '#ffe1a8')), { origin: [0.5, 0], bold: true });
    if (!disabled) this.hit(x, y, w, h, action, payload);
  }
  toastMsg(msg) { this.toast = msg || ''; this.toastUntil = this.time.now + 2000; }
  currentTower() { return this.state ? this.state.towers.find((t) => t.id === this.selectedTowerId) || null : null; }

  // ------------------------------------------------------------------ lifecycle / input
  startGame(seed) {
    this.state = M.newGame(seed ?? ((Date.now() % 900000000) + 1)); this.title = false; this.buildType = 'pulse'; this.selectedTowerId = null; this.paused = false; this.speed = 1; this.acc = 0; this.toast = ''; this.redraw();
  }
  onClick(x, y) {
    for (let i = this.hits.length - 1; i >= 0; i--) {
      const h = this.hits[i]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) { if (h.disabled) return; return this.action(h.action, h.payload); }
    }
    if (this.state) {
      const col = Math.floor((x - FIELD.x) / FIELD.cell), row = Math.floor((y - FIELD.y) / FIELD.cell);
      if (col >= 0 && row >= 0 && col < FIELD.cols && row < FIELD.rows) { const t = M.towerAt(this.state, col, row); if (t) { this.selectedTowerId = t.id; this.buildType = null; } else if (this.buildType) this.tryPlace(col, row); }
    }
  }
  tryPlace(col, row) {
    if (!this.buildType) return; const r = M.placeTower(this.state, this.buildType, col, row);
    if (!r.ok) this.toastMsg(r.error); else { this.selectedTowerId = null; this.toastMsg(`${TOWERS[this.buildType].name} online.`); }
    this.redraw();
  }
  action(a, p) {
    if (a === 'begin') { this.startGame(); return; }
    if (a === 'restart') { this.startGame(); return; }
    if (a === 'title') { this.state = null; this.title = true; this.redraw(); return; }
    if (!this.state) return; const s = this.state; let r;
    if (a === 'wave') r = M.startWave(s);
    else if (a === 'type') { this.buildType = p; this.selectedTowerId = null; }
    else if (a === 'tower') { this.selectedTowerId = p; this.buildType = null; }
    else if (a === 'upgrade') r = M.upgradeTower(s, this.selectedTowerId);
    else if (a === 'sell') { r = M.sellTower(s, this.selectedTowerId); if (r.ok) this.selectedTowerId = null; }
    else if (a === 'mode') r = M.cycleTargetMode(s, this.selectedTowerId);
    else if (a === 'pause') { if (s.phase === 'combat') this.paused = !this.paused; }
    else if (a === 'speed') this.speed = this.speed === 1 ? 2 : this.speed === 2 ? 4 : 1;
    if (r && r.ok === false) this.toastMsg(r.error);
    this.redraw();
  }
  onKey(ev) {
    if (ev.code === 'Space') { ev.preventDefault && ev.preventDefault(); if (this.title) this.startGame(); else if (this.state.phase === 'build') this.action('wave'); else if (this.state.phase === 'combat') this.action('pause'); return; }
    if (ev.key === '1' || ev.key === '2' || ev.key === '3' || ev.key === '4') { this.action('type', TOWER_IDS[Number(ev.key) - 1]); return; }
    if (ev.key === 'p' || ev.key === 'P') { this.action('pause'); return; }
    if (ev.key === 'u' || ev.key === 'U') { this.action('upgrade'); return; }
    if (ev.key === 'x' || ev.key === 'X') { this.action('sell'); return; }
    if (ev.key === 't' || ev.key === 'T') { this.action('mode'); return; }
    if (ev.key === 'r' || ev.key === 'R') { this.startGame(); return; }
    if (ev.key === 'Escape') { this.selectedTowerId = null; this.buildType = null; }
  }
  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.1); this.clock += dt;
    if (this.state && this.state.phase === 'combat' && !this.paused) {
      this.acc += dt * this.speed; let guard = 0;
      while (this.acc >= 0.05 && guard < 20) { M.step(this.state, 0.05); this.acc -= 0.05; guard += 1; if (this.state.phase !== 'combat') { this.acc = 0; break; } }
    }
    this.drawAcc += delta;
    if (this.drawAcc >= 45) { this.drawAcc = 0; this.redraw(); }
  }

  // ------------------------------------------------------------------ render
  redraw() {
    if (!this.g) return; const g = this.g; g.clear();
    for (const t of this.texts) t.destroy(); this.texts = []; this.hits = [];
    g.fillGradientStyle(0x081624, 0x10172b, 0x08111d, 0x140d19, 1); g.fillRect(0, 0, WIDE, HIGH);
    // ambient glow circles
    g.fillStyle(0x2b6580, 0.10); g.fillCircle(980, 120, 330); g.fillStyle(0xff9a5c, 0.045); g.fillCircle(180, 620, 380);
    if (!this.state) this.drawTitle(); else this.drawGame();
    if (this.toast && this.time.now < this.toastUntil) {
      const w = Math.min(720, this.toast.length * 8 + 44); g.fillStyle(0x07101c, 0.96); g.fillRoundedRect(WIDE / 2 - w / 2, 80, w, 34, 10); g.lineStyle(1.5, C.gold, 0.8); g.strokeRoundedRect(WIDE / 2 - w / 2, 80, w, 34, 10);
      this.T(WIDE / 2, 97, this.toast, 15, '#ffe2a8', { origin: [0.5, 0.5] });
    }
  }
  drawTitle() {
    const g = this.g, t = this.clock;
    // decorative concentric signal rings
    for (let i = 0; i < 10; i++) { g.lineStyle(1.5, i % 2 ? 0x3ac7d2 : 0xffb05c, 0.06 + i * 0.008); g.strokeCircle(640, 300, 150 + i * 42); }
    for (let i = 0; i < 38; i++) { const x = 90 + ((i * 331) % 1120), y = 80 + ((i * 173 + t * (8 + i % 5) * 2) % 590); g.fillStyle(i % 3 ? 0x5bd9df : 0xffc879, 0.12 + (i % 4) * 0.04); g.fillCircle(x, y, 1 + i % 2); }
    // central sigil
    g.fillStyle(0x10283a, 0.85); g.fillCircle(640, 268, 92); g.lineStyle(3, 0x5bd9df, 0.7); g.strokeCircle(640, 268, 92); g.lineStyle(1.5, 0xffbd6a, 0.6); g.strokeCircle(640, 268, 110); g.lineStyle(2, 0x5bd9df, 0.45); g.strokeCircle(640, 268, 128); g.fillStyle(C.gold, 1); g.fillTriangle(640, 204, 686, 288, 594, 288); g.fillStyle(0x10283a, 1); g.fillCircle(640, 274, 24); g.fillStyle(C.teal, 0.95); g.fillCircle(640, 274, 11);
    this.T(640, 92, 'AETHER GRID', 86, '#ffe3a3', { origin: [0.5, 0], serif: true, bold: true, shadow: true });
    this.T(640, 202, 'L A S T   S I G N A L   D E F E N S E', 24, '#a9d6dc', { origin: [0.5, 0], serif: true });
    this.T(640, 382, 'The last uplink dish is dark. Twelve inbound waves are on the way.', 19, '#d8c9b0', { origin: [0.5, 0] });
    this.T(640, 412, 'Build coils, mortars, rimes and lances. Read the wave. Hold the line.', 19, '#d8c9b0', { origin: [0.5, 0] });
    this.button(500, 478, 280, 66, 'BEGIN DEFENSE', 'begin', null, { color: C.gold, base: 0x4e2f16, size: 24 });
    this.T(640, 576, 'Phaser 3.90.0  ·  procedural vector art  ·  deterministic 20 Hz simulation  ·  12 waves', 14, '#849bb2', { origin: [0.5, 0] });
    this.T(640, 604, 'Mouse: click tower type → click a green cell → START WAVE.  Keys 1–4 select tower · Space wave/pause · P pause · U upgrade · X sell · T target mode', 13, '#6f879e', { origin: [0.5, 0] });
    // small legend badges
    const bx = 420, by = 658; TOWER_IDS.forEach((id, i) => { const def = TOWERS[id]; g.fillStyle(defColor(def), 0.9); g.fillCircle(bx + i * 120, by, 8); this.T(bx + i * 120 + 16, by, def.name, 13, '#9fb6c7', { origin: [0, 0.5] }); });
  }
  drawGame() {
    const s = this.state, g = this.g, t = this.clock, phase = s.phase;
    if (phase === 'victory' || phase === 'defeat') { this.drawEndOverlay(); return; }
    // ---------- header
    g.fillStyle(0x06101b, 0.91); g.fillRect(0, 0, WIDE, 88); g.lineStyle(1.5, C.line, 0.8); g.lineBetween(0, 88, WIDE, 88);
    this.T(24, 15, TITLE, 32, '#ffe0a3', { serif: true, bold: true }); this.T(26, 55, SUBTITLE.toUpperCase(), 12, '#7fa6b1', { bold: true });
    const hpRatio = s.baseHp / s.maxBaseHp; g.fillStyle(0x000000, 0.5); g.fillRoundedRect(330, 21, 228, 16, 8); g.fillStyle(hpRatio > 0.5 ? 0x51d6a0 : hpRatio > 0.25 ? 0xffc65c : 0xff6b6b, 1); g.fillRoundedRect(332, 23, Math.max(0, 224 * hpRatio), 12, 6); this.T(330, 43, 'UPLINK INTEGRITY  ' + s.baseHp + ' / ' + s.maxBaseHp, 12, '#b9d7d8', { bold: true });
    this.T(604, 20, 'CREDITS', 11, '#8ea5b6', { bold: true }); this.T(604, 35, '◆ ' + s.gold + ' g', 25, '#ffe09f', { serif: true, bold: true });
    this.T(786, 20, 'WAVE', 11, '#8ea5b6', { bold: true }); this.T(786, 36, (s.phase === 'victory' ? WAVE_COUNT : s.waveIndex + 1) + ' / ' + WAVE_COUNT, 25, '#ffe09f', { serif: true, bold: true });
    this.T(930, 22, MAPS[s.mapId].name, 14, '#a7c9d4', { bold: true }); this.T(930, 44, MAPS[s.mapId].tag + ' · ' + (s.phase === 'build' ? 'BUILD PHASE' : s.phase === 'combat' ? 'COMBAT' : s.phase.toUpperCase()), 12, s.phase === 'combat' ? '#ffb771' : '#72d9c8', { bold: true });
    // ---------- field board
    g.fillStyle(0x04101a, 0.85); g.fillRoundedRect(FIELD.x - 6, FIELD.y - 6, FIELD.cols * FIELD.cell + 12, FIELD.rows * FIELD.cell + 12, 14);
    const pointer = this.input.activePointer; const hoverCol = Math.floor((pointer.x - FIELD.x) / FIELD.cell), hoverRow = Math.floor((pointer.y - FIELD.y) / FIELD.cell);
    const geom = GEOMETRY[s.mapId];
    for (let r = 0; r < FIELD.rows; r++) for (let c = 0; c < FIELD.cols; c++) {
      const x = FIELD.x + c * FIELD.cell, y = FIELD.y + r * FIELD.cell;
      g.fillStyle(geom.pathSet.has(c + ',' + r) ? 0x182b3c : ((c + r) % 2 ? 0x102131 : 0x0d1c2a), 1); g.fillRect(x + 1, y + 1, FIELD.cell - 2, FIELD.cell - 2);
      g.lineStyle(1, 0x22394c, 0.45); g.strokeRect(x + 1, y + 1, FIELD.cell - 2, FIELD.cell - 2);
    }
    // path ribbon (rounded corners via circles)
    const pts = geom.points; g.lineStyle(FIELD.cell - 12, 0x243b52, 1); g.beginPath(); g.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y); g.strokePath();
    for (let i = 0; i < pts.length; i++) { g.fillStyle(0x243b52, 1); g.fillCircle(pts[i].x, pts[i].y, (FIELD.cell - 12) / 2); }
    g.lineStyle(3, 0x5db6c5, 0.36); g.beginPath(); g.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y); g.strokePath();
    for (const [c, r] of MAPS[s.mapId].pathCells) { const p = M.cellCenter(c, r); g.fillStyle(0x8de6df, 0.25); g.fillCircle(p.x, p.y, 2.5); }
    // entrance & exit markers
    const start = pts[0], end = pts[pts.length - 1]; g.lineStyle(3, 0x70e6b5, 0.9); g.strokeCircle(start.x, start.y, 16); this.T(start.x, start.y, 'IN', 11, '#96ffd0', { origin: [0.5, 0.5], bold: true }); g.lineStyle(3, 0xffbd6a, 0.9); g.strokeCircle(end.x - 4, end.y, 14); this.T(end.x - 4, end.y + 31, 'UPLINK', 9, '#ffd58d', { origin: [0.5, 0.5], bold: true });
    // hover/build preview
    let hoverTower = null;
    if (this.state.phase !== 'victory' && this.state.phase !== 'defeat' && pointer.x >= FIELD.x && pointer.x < FIELD.x + FIELD.cols * FIELD.cell && pointer.y >= FIELD.y && pointer.y < FIELD.y + FIELD.rows * FIELD.cell) {
      const cellObj = M.towerAt(s, hoverCol, hoverRow); if (cellObj) hoverTower = cellObj;
    }
    if (this.buildType && s.phase === 'build' && hoverCol >= 0 && hoverRow >= 0 && hoverCol < FIELD.cols && hoverRow < FIELD.rows) {
      const p = M.cellCenter(hoverCol, hoverRow); const ok = M.isBuildable(s, hoverCol, hoverRow) && s.gold >= TOWERS[this.buildType].levels[0].cost; const st = TOWERS[this.buildType].levels[0];
      g.lineStyle(2.5, ok ? 0x7ff0b6 : 0xff7070, 0.95); g.strokeRoundedRect(FIELD.x + hoverCol * FIELD.cell + 4, FIELD.y + hoverRow * FIELD.cell + 4, FIELD.cell - 8, FIELD.cell - 8, 8);
      g.fillStyle(ok ? 0x65e3a1 : 0xff5d6c, ok ? 0.13 : 0.16); g.fillRect(FIELD.x + hoverCol * FIELD.cell + 5, FIELD.y + hoverRow * FIELD.cell + 5, FIELD.cell - 10, FIELD.cell - 10);
      g.lineStyle(1.5, defColor(TOWERS[this.buildType]), 0.3); g.strokeCircle(p.x, p.y, st.range);
    }
    // selected/hover range
    const selT = this.currentTower();
    if (selT) { const st = towerStats(selT.type, selT.level); g.lineStyle(2, defColor(TOWERS[selT.type]), 0.65); g.strokeCircle(selT.x, selT.y, st.range); g.fillStyle(defColor(TOWERS[selT.type]), 0.055); g.fillCircle(selT.x, selT.y, st.range); }
    else if (hoverTower) { const st = towerStats(hoverTower.type, hoverTower.level); g.lineStyle(1.5, defColor(TOWERS[hoverTower.type]), 0.35); g.strokeCircle(hoverTower.x, hoverTower.y, st.range); }
    // towers
    for (const tw of s.towers) {
      const def = TOWERS[tw.type], col = defColor(def), st = towerStats(tw.type, tw.level); const sel = tw.id === this.selectedTowerId;
      if (sel) { g.fillStyle(0xffffff, 0.12); g.fillCircle(tw.x, tw.y, 25); g.lineStyle(2.5, 0xffe6a2, 1); g.strokeCircle(tw.x, tw.y, 25); }
      g.fillStyle(0x08131d, 1); g.fillRoundedRect(tw.x - 20, tw.y - 20, 40, 40, 10); g.lineStyle(2.5, col, 0.95); g.strokeRoundedRect(tw.x - 20, tw.y - 20, 40, 40, 10);
      g.fillStyle(col, 0.23); g.fillCircle(tw.x, tw.y - 2, 14); g.lineStyle(1.5, col, 0.9); g.strokeCircle(tw.x, tw.y - 2, 14);
      this.T(tw.x, tw.y - 3, def.glyph, 19, '#ffffff', { origin: [0.5, 0.5], serif: true, bold: true });
      for (let i = 0; i <= tw.level; i++) { g.fillStyle(0xffe29a, 1); g.fillCircle(tw.x - 9 + i * 9, tw.y + 24, 2.6); }
    }
    // enemies
    for (const e of s.enemies) this.drawEnemy(e);
    // fx
    for (const f of s.fx) this.drawFx(f);
    // overlay end
    if (s.phase === 'victory' || s.phase === 'defeat') { this.drawEndOverlay(); return; }
    // ---------- sidebar
    g.fillStyle(0x091622, 0.94); g.fillRoundedRect(SB.x, SB.y, SB.w, SB.h, 16); g.lineStyle(1.5, C.line, 0.9); g.strokeRoundedRect(SB.x, SB.y, SB.w, SB.h, 16);
    this.T(SB.x + 18, SB.y + 12, 'TOWER FOUNDRY', 17, '#ffdd9f', { serif: true, bold: true }); this.T(SB.x + SB.w - 18, SB.y + 16, 'click or 1–4', 11, '#7591a6', { origin: [1, 0] });
    const bw = 154, bh = 64, bx0 = SB.x + 10, by0 = SB.y + 40, gapx = 10, gapy = 8;
    TOWER_IDS.forEach((id, i) => {
      const def = TOWERS[id], col = defColor(def); const x = bx0 + (i % 2) * (bw + gapx), y = by0 + Math.floor(i / 2) * (bh + gapy); const active = this.buildType === id && !this.selectedTowerId; const hov = this.hover(x, y, bw, bh);
      g.fillStyle(active ? def.ink || 0x17364a : (hov ? 0x132b3e : 0x0e1e2f), active ? 0.95 : 1); g.fillRoundedRect(x, y, bw, bh, 10); g.lineStyle(active ? 2.5 : 1.2, active ? col : (hov ? 0x93abbf : 0x263d51), 1); g.strokeRoundedRect(x, y, bw, bh, 10);
      g.fillStyle(col, 0.22); g.fillCircle(x + 27, y + bh / 2, 18); g.lineStyle(2, col, 0.9); g.strokeCircle(x + 27, y + bh / 2, 18); this.T(x + 27, y + bh / 2 - 1, def.glyph, 20, '#ffffff', { origin: [0.5, 0.5], bold: true, serif: true });
      this.T(x + 51, y + 9, def.name, 13, active ? '#fff4d9' : '#dbcdb8', { bold: true }); this.T(x + 51, y + 29, def.levels[0].cost + ' g', 15, s.gold >= def.levels[0].cost ? '#ffe09d' : '#d0686e', { bold: true, serif: true }); this.T(x + 109, y + 30, ['bolt', 'splash', 'slow', 'pierce'][i], 10, '#7c97ad', {});
      this.hit(x, y, bw, bh, 'type', id, s.phase !== 'build');
    });
    const inspY = by0 + 2 * (bh + gapy) + 12;
    g.lineStyle(1, 0x244257, 0.9); g.lineBetween(SB.x + 14, inspY, SB.x + SB.w - 14, inspY);
    this.T(SB.x + 18, inspY + 10, selT ? 'SELECTED TOWER' : (this.buildType ? 'PLACEMENT BRIEF' : 'COMMANDER'), 12, '#7da6b9', { bold: true });
    if (selT) this.drawTowerInspector(selT, inspY + 32); else this.drawBrief(inspY + 32);
    // wave preview box bottom of sidebar
    const wy = SB.y + SB.h - 158; g.fillStyle(0x0b1b2b, 1); g.fillRoundedRect(SB.x + 12, wy, SB.w - 24, 146, 11); g.lineStyle(1.2, 0x27465d, 1); g.strokeRoundedRect(SB.x + 12, wy, SB.w - 24, 146, 11);
    const wv = WAVES[Math.min(s.waveIndex, WAVE_COUNT - 1)]; this.T(SB.x + 24, wy + 10, (s.phase === 'combat' ? 'CURRENT WAVE ' : 'NEXT WAVE ') + (Math.min(s.waveIndex, WAVE_COUNT - 1) + 1) + ' / ' + WAVE_COUNT, 12, '#ffb86b', { bold: true }); this.T(SB.x + SB.w - 24, wy + 10, wv.name, 12, '#e7d5b5', { origin: [1, 0], bold: true });
    const parts = wv.groups.map((gr) => ENEMIES[gr.type].glyph + ' ×' + gr.count + ' ' + ENEMIES[gr.type].name.replace('Drone', '').replace('Runner', '').replace('Brute', '').trim()).join('  ·  '); this.T(SB.x + 24, wy + 34, parts, 12, '#b8d0d7', { wrap: SB.w - 48, lineSpacing: 3 });
    this.T(SB.x + 24, wy + 76, wv.boss ? 'BOSS WAVE — armor 8, slow resist 50%. Save a Void Lance.' : s.phase === 'build' ? 'Clear bonus after wave: +' + waveClearBonus(Math.min(s.waveIndex, WAVE_COUNT - 1)) + ' g' : 'Enemies on grid: ' + s.enemies.length + '  ·  Queued: ' + (s.spawnQueue.length - s.spawnCursor), 11, '#8ca5b8', { wrap: SB.w - 48, lineSpacing: 2 });
    // ---------- bottom controls
    const cy = 606, ch = 48, by = 642;
    this.button(24, cy, 210, ch, phase === 'build' ? '▶ START WAVE  [Space]' : phase === 'combat' ? (this.paused ? '▶ RESUME  [P]' : 'Ⅱ PAUSE  [P]') : 'RESTART  [R]', phase === 'build' ? 'wave' : phase === 'combat' ? 'pause' : 'restart', null, { color: C.teal, base: 0x143a3d, text: '#d1fff7', disabled: phase === 'victory' || phase === 'defeat', size: 17 });
    if (phase === 'combat' || phase === 'build') {
      this.button(246, cy, 118, ch, this.paused ? 'PAUSED' : 'PAUSE [P]', 'pause', null, { disabled: phase !== 'combat', color: 0x8caaff, base: 0x172841, text: '#d8e5ff', size: 16 });
      this.button(374, cy, 122, ch, 'SPEED x' + this.speed, 'speed', null, { color: C.gold, base: 0x2a2318, text: '#ffe7b1', size: 16 });
    }
    const msg = this.state.message || ''; this.T(512, 617, msg, 13, '#b8ccd7', { wrap: 370, lineSpacing: 2 });
    this.T(512, 662, 'click a tower to inspect / upgrade / sell', 11, '#647e92', {});
  }
  drawTowerInspector(tw, y) {
    const s = this.state, def = TOWERS[tw.type], col = defColor(def), st = towerStats(tw.type, tw.level), next = tw.level < MAX_TOWER_LEVEL ? towerStats(tw.type, tw.level + 1) : null, uc = upgradeCost(tw.type, tw.level);
    this.T(SB.x + 18, y, def.name + '  ·  L' + (tw.level + 1) + ' / 3', 20, colorStr(col), { serif: true, bold: true });
    const lines = ['DMG ' + st.damage + (next ? '  →  ' + next.damage : '') + '     RATE ' + (1 / st.interval).toFixed(2) + '/s', 'RANGE ' + st.range + ' px' + (next ? ' → ' + next.range : ''), def.role === 'splash' ? 'SPLASH ' + st.splash + ' px' + (next ? ' → ' + next.splash : '') : def.role === 'pulse' ? 'SLOW ×' + st.slowFactor + ' for ' + st.slowDuration + 's' + (next ? ' → ×' + next.slowFactor + '/' + next.slowDuration + 's' : '') : def.role === 'rail' ? 'ARMOR PIERCE — ignores armor' : 'Single target rapid bolt'];
    lines.forEach((l, i) => this.T(SB.x + 18, y + 30 + i * 20, l, 13, '#bdd0d9'));
    this.T(SB.x + 18, y + 112, 'kills ' + tw.kills + '  ·  dmg ' + Math.round(tw.damage) + '  ·  spent ' + tw.invested + 'g', 12, '#829caf');
    // target mode button
    this.button(SB.x + 18, y + 138, 304, 34, 'TARGET: ' + TARGET_LABEL[tw.targetMode] + '  [T]', 'mode', null, { color: 0xa9c3ff, base: 0x17263b, text: '#d6e4ff', size: 13 });
    this.button(SB.x + 18, y + 180, 180, 40, tw.level < MAX_TOWER_LEVEL ? 'UPGRADE ' + uc + 'g [U]' : 'MAX LEVEL', 'upgrade', null, { disabled: tw.level >= MAX_TOWER_LEVEL || s.gold < (uc || 0) || s.phase !== 'build', color: C.green, base: 0x163728, text: '#ceffe3', size: 14 });
    this.button(SB.x + 206, y + 180, 116, 40, 'SELL +' + sellValue(tw) + 'g', 'sell', null, { disabled: s.phase !== 'build', color: C.red, base: 0x371a21, text: '#ffd0d4', size: 13 });
  }
  drawBrief(y) {
    if (this.buildType) {
      const def = TOWERS[this.buildType], st = def.levels[0], col = defColor(def);
      this.T(SB.x + 18, y, def.name + '  ·  ' + st.cost + ' g', 20, colorStr(col), { serif: true, bold: true });
      this.T(SB.x + 18, y + 30, def.desc, 13, '#bdd0d9', { wrap: 300, lineSpacing: 3 });
      this.T(SB.x + 18, y + 86, 'DMG ' + st.damage + '   RATE ' + (1 / st.interval).toFixed(2) + '/s   RANGE ' + st.range + ' px', 14, '#ffe0a2', { bold: true });
      this.T(SB.x + 18, y + 112, def.role === 'splash' ? 'Splash radius ' + st.splash + ' px' : def.role === 'pulse' ? 'Slow ×' + st.slowFactor + ' for ' + st.slowDuration + 's' : def.role === 'rail' ? 'Armor piercing' : 'Single target', 13, '#9ccbd6');
      this.T(SB.x + 18, y + 146, '→ Click any empty dark cell to build.', 14, '#9fe7c4', { bold: true });
      this.T(SB.x + 18, y + 170, 'Right now: ' + this.state.towers.length + ' towers · wave ' + Math.min(this.state.waveIndex + 1, WAVE_COUNT) + ' next', 12, '#7f99ad', {});
    } else {
      this.T(SB.x + 18, y, 'Pick a tower above.', 20, '#e5d7bb', { serif: true, bold: true });
      this.T(SB.x + 18, y + 34, 'Each tower has 3 levels, 3 target priorities and can be sold for 70% of gold invested.', 14, '#a9c0cd', { wrap: 300, lineSpacing: 4 });
      this.T(SB.x + 18, y + 112, 'Enemy intel', 13, '#ffb86b', { bold: true });
      const lines = ['S Scout Drone — fast swarm fodder', 'R Dart Runner — speed 128, slow resist 50%', 'B Bulwark Brute — armor 5, 2 leak damage', 'W Mend Weaver — heals nearby allies', 'L Leviathan Core — boss, armor 8, leak 20'];
      lines.forEach((l, i) => this.T(SB.x + 18, y + 134 + i * 19, l, 12, i === 4 ? '#ff9ba8' : '#9db7c9'));
    }
  }
  drawEnemy(e) {
    const g = this.g, def = ENEMIES[e.type], col = defColor(def), r = def.radius + 2; const x = e.x, y = e.y;
    if (e.slowTimer > 0) { g.lineStyle(1.5, 0xa9edff, 0.8); g.strokeCircle(x, y, r + 4); }
    if (e.type === 'scout') { g.fillStyle(col, 1); g.fillTriangle(x + r, y, x - r * 0.8, y - r, x - r * 0.8, y + r); g.lineStyle(1.5, 0xeaffff, 0.7); g.strokeTriangle(x + r, y, x - r * 0.8, y - r, x - r * 0.8, y + r); }
    else if (e.type === 'runner') { g.fillStyle(col, 1); g.fillTriangle(x + r * 1.25, y, x - r * 0.9, y - r * 0.9, x - r * 0.4, y); g.fillTriangle(x + r * 1.25, y, x - r * 0.9, y + r * 0.9, x - r * 0.4, y); g.fillStyle(0x3f2d09, 1); g.fillCircle(x - 1, y, 1.4); }
    else if (e.type === 'brute') { g.fillStyle(col, 1); g.fillRoundedRect(x - r * 1.1, y - r, r * 2.2, r * 2, 4); g.lineStyle(2, 0x2b0c13, 0.9); g.strokeRoundedRect(x - r * 1.1, y - r, r * 2.2, r * 2, 4); g.fillStyle(0xffd0a1, 0.9); g.fillRect(x - r * 0.7, y - r * 0.35, r * 1.4, r * 0.26); g.fillRect(x - r * 0.7, y + r * 0.15, r * 1.4, r * 0.26); }
    else if (e.type === 'weaver') { g.fillStyle(col, 1); g.fillCircle(x, y, r + 1); g.lineStyle(2, 0x2c174a, 0.95); g.lineBetween(x - r * 0.6, y, x + r * 0.6, y); g.lineBetween(x, y - r * 0.6, x, y + r * 0.6); g.lineStyle(1.5, 0xeadcff, 0.8); g.strokeCircle(x, y, r + 1); }
    else if (e.type === 'leviathan') { const pulse = 1 + Math.sin(this.clock * 4) * 0.06; g.fillStyle(0x7c1d37, 0.85); g.fillCircle(x, y, r * 2 * pulse); g.fillStyle(col, 0.9); g.fillCircle(x, y, r * 1.5 * pulse); g.lineStyle(2.5, 0xffe1e1, 0.85); g.strokeCircle(x, y, r * 1.5 * pulse); g.lineStyle(2, 0xffd580, 0.8); g.strokeCircle(x, y, r * 1.05); g.fillStyle(0x2b0a16, 1); g.fillTriangle(x, y - r * 0.8, x + r * 0.75, y + r * 0.55, x - r * 0.75, y + r * 0.55); g.fillStyle(C.gold, 1); g.fillCircle(x, y + 1, r * 0.3); }
    // HP bar
    const bw = e.type === 'leviathan' ? 48 : 24, by = y - r - (e.type === 'leviathan' ? 18 : 12); g.fillStyle(0x02060b, 0.82); g.fillRect(x - bw / 2 - 1, by - 1, bw + 2, 6); g.fillStyle(e.hp / e.maxHp > 0.5 ? 0x63e2a2 : e.hp / e.maxHp > 0.25 ? 0xffc65c : 0xff6b6b, 1); g.fillRect(x - bw / 2, by, Math.max(0, bw * e.hp / e.maxHp), 4);
    if (e.type === 'leviathan') { this.T(x, by - 17, 'LEVIATHAN', 11, '#ffd5d9', { origin: [0.5, 0], bold: true }); }
  }
  drawFx(f) {
    const g = this.g, a = Math.max(0, Math.min(1, f.ttl / (f.maxTtl || 0.3)));
    if (f.type === 'beam') { g.lineStyle(3, f.color || 0x6fe8ff, a); g.lineBetween(f.x1, f.y1, f.x2, f.y2); g.lineStyle(1, 0xffffff, a * 0.8); g.lineBetween(f.x1, f.y1, f.x2, f.y2); }
    else if (f.type === 'burst') { g.lineStyle(3, f.color || 0xffab4d, a); g.strokeCircle(f.x, f.y, f.r); g.fillStyle(f.color || 0xffab4d, a * 0.2); g.fillCircle(f.x, f.y, f.r); }
    else if (f.type === 'ring') { g.lineStyle(2.5, f.color || 0x8fe8ff, a * 0.8); g.strokeCircle(f.x, f.y, f.r * (0.4 + 0.6 * (1 - a))); }
    else if (f.type === 'heal') { g.lineStyle(2, 0x8dffb0, a); g.lineBetween(f.x - 4, f.y, f.x + 4, f.y); g.lineBetween(f.x, f.y - 4, f.x, f.y + 4); g.strokeCircle(f.x, f.y, 8); }
    else if (f.type === 'death') { g.lineStyle(2, f.color || 0xffd0a0, a); g.strokeCircle(f.x, f.y, (1 - a) * 18 + 4); }
    else if (f.type === 'support') { g.lineStyle(2, 0xb58cff, a * 0.75); g.strokeCircle(f.x, f.y, f.r); }
    else if (f.type === 'leak') { g.lineStyle(4, 0xff596a, a); g.lineBetween(f.x - 10, f.y - 10, f.x + 10, f.y + 10); g.lineBetween(f.x - 10, f.y + 10, f.x + 10, f.y - 10); }
  }
  drawEndOverlay() {
    const s = this.state, g = this.g, win = s.phase === 'victory';
    g.fillStyle(0x030912, 0.79); g.fillRect(0, 0, WIDE, HIGH);
    g.fillStyle(0x0a1826, 1); g.fillRoundedRect(280, 132, 720, 456, 22); g.lineStyle(2.5, win ? C.gold : C.red, 0.9); g.strokeRoundedRect(280, 132, 720, 456, 22);
    this.T(640, 164, win ? 'SIGNAL HELD' : 'SIGNAL LOST', 62, win ? '#ffe2a1' : '#ff9aa3', { origin: [0.5, 0], serif: true, bold: true, shadow: true, shadowColor: win ? '#ff9c46' : '#ff304f' });
    this.T(640, 242, win ? `All ${WAVE_COUNT} waves survived. The Aether Grid burns bright again.` : `The uplink fell at wave ${s.waveIndex + 1} / ${WAVE_COUNT}. Recalibrate and try again.`, 20, '#d9cbb4', { origin: [0.5, 0] });
    const st = s.stats; const rows = [['Waves cleared', st.wavesCleared + ' / ' + WAVE_COUNT], ['Uplink integrity left', s.baseHp + ' / ' + s.maxBaseHp], ['Enemies destroyed', st.kills], ['Leak damage taken', st.leaked], ['Gold earned in battle', st.goldEarned + ' g'], ['Damage dealt', Math.round(st.damage)], ['Towers built / upgraded / sold', st.towersBuilt + ' / ' + st.upgrades + ' / ' + st.towersSold]];
    rows.forEach(([k, v], i) => { const col = i % 2, row = Math.floor(i / 2); const x = 326 + col * 342, y = 300 + row * 36; this.T(x, y, k, 13, '#92aec0'); this.T(x + 310, y, String(v), 15, win ? '#ffe2a2' : '#ffd0d5', { origin: [1, 0], bold: true }); });
    this.button(535, 512, 210, 52, win ? 'DEFEND AGAIN  [R]' : 'RETRY  [R]', 'restart', null, { color: win ? C.gold : C.red, base: win ? 0x483218 : 0x36171f, text: win ? '#fff1cd' : '#ffe0e4', size: 19 });
    this.T(640, 572, 'R  new run   ·   every number is from the deterministic engine', 12, '#6f899e', { origin: [0.5, 0] });
  }
}
function defColor(def) { return parseInt((def.color || '#ffffff').replace('#', ''), 16); }
function colorStr(col) { return '#' + col.toString(16).padStart(6, '0'); }

const game = new Phaser.Game({ type: Phaser.CANVAS, width: WIDE, height: HIGH, parent: 'game', backgroundColor: '#07111b', scene: AetherScene, scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, audio: { noAudio: true }, render: { antialias: true } });

// ---------------------------------------------------------------- test / automation hook (real model actions only)
window.__GRID__ = {
  get state() { const sc = game.scene.getScene('aether'); return sc ? sc.state : null; },
  get scene() { return game.scene.getScene('aether'); },
  snapshot() { const s = this.state; return s ? JSON.parse(JSON.stringify(s)) : null; },
  newGame(seed = 15105) { const sc = this.scene; sc.startGame(seed); return sc.state; },
  startWave() { const sc = this.scene; const r = M.startWave(sc.state); sc.redraw(); return r; },
  place(type, col, row) { const sc = this.scene; const r = M.placeTower(sc.state, type, col, row); sc.redraw(); return r.ok ? { ok: true, id: r.tower.id } : r; },
  upgrade(id) { const sc = this.scene; const r = M.upgradeTower(sc.state, id); sc.redraw(); return r; },
  sell(id) { const sc = this.scene; const r = M.sellTower(sc.state, id); sc.redraw(); return r; },
  mode(id) { const sc = this.scene; const r = M.cycleTargetMode(sc.state, id); sc.redraw(); return r; },
  step(n = 1, dt = 0.05) { const sc = this.scene; for (let i = 0; i < n; i++) M.step(sc.state, dt); sc.redraw(); return sc.state.phase; },
  finishWaveInstant() { const sc = this.scene; let guard = 0; while (sc.state.phase === 'combat' && guard++ < 20000) M.step(sc.state, 0.05); sc.redraw(); return sc.state.phase; },
  model: M, content: { TOWERS, ENEMIES, WAVES, TOWER_IDS, TARGET_MODES, towerStats, upgradeCost, sellValue },
};
