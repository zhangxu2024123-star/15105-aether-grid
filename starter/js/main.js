// AETHER GRID starter shell — deliberately incomplete. NOT the reference solution.
// It only proves Phaser loads and paints a placeholder. You implement the game.
const Phaser = window.Phaser;
class StarterScene extends Phaser.Scene {
  constructor() { super('starter'); }
  create() {
    this.add.rectangle(640, 360, 1280, 720, 0x07111b);
    this.add.text(640, 150, 'AETHER GRID', { fontFamily: 'Georgia', fontSize: '72px', fontStyle: 'bold', color: '#ffe0a3' }).setOrigin(0.5);
    this.add.text(640, 220, 'STARTER SHELL — not implemented', { fontFamily: 'Trebuchet MS', fontSize: '24px', color: '#ffb08a' }).setOrigin(0.5);
    const todo = [
      'TODO 1  deterministic model: newGame, fixed-step update, build/combat/victory/defeat phases',
      'TODO 2  16x9 grid + 35-cell winding path; build only on dark buildable cells',
      'TODO 3  4 towers × 3 levels: Pulse Coil, Arc Mortar (splash), Rime Spire (slow pulse), Void Lance (armor pierce)',
      'TODO 4  enemy intel: Scout Drone, Dart Runner (slow resist), Bulwark Brute (armor), Mend Weaver (heals), Leviathan Core (boss)',
      'TODO 5  12 waves, telegraphed wave preview, clear bonus, starting 300g / 20 uplink HP',
      'TODO 6  upgrade / sell 70% / 3 target priorities (first, strongest, nearest)',
      'TODO 7  Phaser 3.90.0 procedural Canvas visuals, mouse + keyboard, start/pause/speed',
      'TODO 8  real Node model tests + Playwright browser smoke + at least 3 real screenshots + docs/rights',
    ];
    todo.forEach((t, i) => this.add.text(150, 290 + i * 38, t, { fontFamily: 'Trebuchet MS', fontSize: '19px', color: '#d8cbb3' }));
    this.add.text(640, 660, 'Read ../PROBLEM.md and ../PLAYTEST_RUBRIC.md. Do not copy hidden reference code — implement your own.', { fontFamily: 'Trebuchet MS', fontSize: '15px', color: '#7e9eb2' }).setOrigin(0.5);
  }
}
new Phaser.Game({ type: Phaser.CANVAS, width: 1280, height: 720, parent: 'game', backgroundColor: '#07111b', scene: StarterScene, scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, audio: { noAudio: true } });
