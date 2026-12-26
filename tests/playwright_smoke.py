#!/usr/bin/env python3
"""AETHER GRID (15105) real browser/Phaser smoke + 5 real screenshots.
Serves the task root locally; uses Python Playwright Chromium (headless) + actual Phaser canvas.
"""
import functools, http.server, json, os, pathlib, socketserver, threading, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(os.environ.get("SCREENSHOT_DIR", str(ROOT / "renders"))); OUT.mkdir(parents=True, exist_ok=True)
RESULT = pathlib.Path(os.environ.get("SMOKE_RESULT", str(ROOT / "tests" / "playwright_smoke_result.json")))

class Quiet(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".mjs": "text/javascript"}
    def log_message(self, *a): pass

BOT_JS = r"""
(() => {
  const A = window.__GRID__, E = A.model, C = A.content;
  const PLAN = [['pulse',4,2],['frost',3,3],['mortar',4,3],['pulse',4,5],['rail',6,5],['frost',10,5],['mortar',10,4],['rail',6,3],['pulse',4,6],['frost',6,4]];
  window.__BOT__ = {
    build() {
      const s = A.state; let guard = 0;
      while (guard++ < 100) {
        let acted = false;
        for (const [type,c,r] of PLAN) { if (E.towerAt(s,c,r)) continue; const res = E.placeTower(s,type,c,r); if (res.ok) { acted = true; break; } }
        if (acted) continue;
        let best = null;
        for (const t of s.towers) {
          const uc = C.upgradeCost(t.type,t.level); if (uc === null || uc > s.gold) continue;
          const roleVal = ({pulse:1.0,mortar:1.12,frost:1.18,rail:1.08})[t.type] || 1;
          const lvlVal = t.level === 0 ? 1.0 : 0.92; const score = roleVal * lvlVal;
          if (!best || score > best.score || (score === best.score && uc < best.uc)) best = {t,uc,score};
        }
        if (!best) break; const r = E.upgradeTower(s,best.t.id); if (!r.ok) break;
      }
      A.scene.redraw(); return s.gold;
    },
    startWave() { return A.startWave(); },
    finishWave() { const s = A.state; let g = 0; while (s.phase === 'combat' && g++ < 300000) E.step(s,0.05); A.scene.redraw(); return s.phase; },
    stepToBoss() {
      const s = A.state; let g = 0; let boss = null;
      while (s.phase === 'combat' && g++ < 300000) { E.step(s,0.05); boss = s.enemies.find(e => e.type === 'leviathan'); if (boss && boss.hp <= boss.maxHp * 0.82 && boss.hp > 0) break; }
      A.scene.paused = true; A.scene.redraw();
      return { phase:s.phase, wave:s.waveIndex, bossHp:boss?boss.hp:null, enemies:s.enemies.length, guard:g };
    }
  };
})();
"""

def main():
    handler = functools.partial(Quiet, directory=str(ROOT)); httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler); httpd.daemon_threads = True
    port = httpd.server_address[1]; threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{port}/reference/index.html"
    report = {"url": url, "viewport": [1280, 720], "shots": [], "checks": [], "console_errors": [], "page_errors": []}
    def check(name, cond, detail=""):
        report["checks"].append({"name": name, "passed": bool(cond), "detail": str(detail)}); print(("PASS " if cond else "FAIL ") + name + (" — " + str(detail) if detail else ""), flush=True)
        if not cond: raise AssertionError(name + " " + str(detail))
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True); report["browser_version"] = browser.version
            ctx = browser.new_context(viewport={"width": 1280, "height": 720}, device_scale_factor=1); page = ctx.new_page()
            page.on("pageerror", lambda e: report["page_errors"].append(str(e)))
            page.on("console", lambda m: report["console_errors"].append(m.text) if m.type == "error" else None)
            page.goto(url, wait_until="load")
            page.wait_for_function("window.__GRID__ && window.__GRID__.scene && window.__GRID__.scene.g && window.__GRID__.scene.texts !== undefined", timeout=30000)
            page.wait_for_timeout(700)
            info = page.evaluate("({hasPhaser:!!window.Phaser, rev:window.Phaser && window.Phaser.VERSION, canvas:document.querySelector('canvas')?[document.querySelector('canvas').width,document.querySelector('canvas').height]:null, state:window.__GRID__.state})")
            report["phaser_version"] = info.get("rev"); print("INFO", info, flush=True)
            check("Phaser 3.90.0 loaded and booted a 1280x720 canvas", bool(info.get("hasPhaser")) and info.get("rev") == "3.90.0" and info.get("canvas") == [1280, 720], info)
            box = page.locator("canvas").bounding_box(); report["canvas_box"] = box
            def click(x, y): page.mouse.click(box["x"] + x * box["width"] / 1280, box["y"] + y * box["height"] / 720)
            def shot(name):
                path = OUT / name; page.screenshot(path=str(path)); report["shots"].append({"file": name, "bytes": path.stat().st_size}); print("SHOT", name, path.stat().st_size, flush=True)
            shot("01_title.png")
            # ------------------------------------------------------------------ real mouse/keyboard smoke
            click(640, 511); page.wait_for_timeout(250)
            st = page.evaluate("window.__GRID__.snapshot()"); check("mouse: BEGIN DEFENSE starts build phase with 300 gold", st and st["phase"] == "build" and st["gold"] == 300 and len(st["towers"]) == 0, f"gold={st and st['gold']}")
            click(267, 239); page.wait_for_timeout(250)  # default selected type pulse at cell 4,2
            st = page.evaluate("window.__GRID__.snapshot()"); check("mouse: clicking buildable cell places Pulse Coil and deducts65g", len(st["towers"]) == 1 and st["towers"][0]["type"] == "pulse" and st["towers"][0]["col"] == 4 and st["towers"][0]["row"] == 2 and st["gold"] == 235, f"gold={st['gold']}")
            # TOWER_IDS order is pulse(1), mortar(2), frost(3), rail(4) — use 3 for frost, 2 for mortar.
            page.keyboard.press("3"); page.wait_for_timeout(120); click(213, 293); page.wait_for_timeout(250)
            page.keyboard.press("2"); page.wait_for_timeout(120); click(267, 293); page.wait_for_timeout(250)
            st = page.evaluate("window.__GRID__.snapshot()"); check("keyboard 2/3 + mouse: frost at3,3 and mortar at4,3; gold40", [t["type"] for t in st["towers"]] == ["pulse", "frost", "mortar"] and st["gold"] == 40, [(t["type"], t["col"], t["row"]) for t in st["towers"]])
            shot("02_build.png")
            page.keyboard.press("Space"); page.wait_for_timeout(300)
            st = page.evaluate("window.__GRID__.snapshot()"); check("keyboard Space starts wave1", st["phase"] == "combat" and st["waveIndex"] == 0, st["phase"])
            page.wait_for_timeout(5200)
            st = page.evaluate("window.__GRID__.snapshot()"); check("real-time Phaser update advanced wave1 and towers dealt damage", st["phase"] == "combat" and st["stats"]["damage"] > 0 and len(st["enemies"]) > 0, f"dmg={st['stats']['damage']} enemies={len(st['enemies'])} tick={st['tick']}")
            shot("03_wave_battle.png")
            # ------------------------------------------------------------------ deterministic full run via real model + redraw
            page.evaluate("window.__GRID__.newGame(15105); window.__GRID__.scene.paused = true")
            page.evaluate(BOT_JS); page.wait_for_timeout(200)
            for wave in range(0, 11):
                page.evaluate("window.__BOT__.build()")
                if wave == 0:
                    page.wait_for_timeout(180); shot("02b_skipped.png") if False else None
                page.evaluate("window.__BOT__.startWave()")
                page.evaluate("window.__BOT__.finishWave()")
                st = page.evaluate("window.__GRID__.snapshot()")
                if wave < 10:
                    assert st["phase"] == "build" and st["waveIndex"] == wave + 1, (wave, st["phase"], st["waveIndex"])
                else:
                    assert st["phase"] == "build" and st["waveIndex"] == 11, (st["phase"], st["waveIndex"])
            page.evaluate("window.__BOT__.build()")
            st = page.evaluate("window.__GRID__.snapshot()"); check("greedy reference has 10 towers built and 16 upgrades total before boss", len(st["towers"]) == 10 and st["stats"]["upgrades"] == 16, f"gold={st['gold']} towers={len(st['towers'])} upg={st['stats']['upgrades']}")
            page.evaluate("window.__BOT__.startWave()")
            binfo = page.evaluate("window.__BOT__.stepToBoss()")
            report["boss_snapshot"] = binfo; print("BOSS", binfo, flush=True)
            st = page.evaluate("window.__GRID__.snapshot()"); check("wave12 Leviathan Core on field, damaged to ~82% and still alive", any(e["type"] == "leviathan" and 0 < e["hp"] <= e["maxHp"] * 0.82 for e in st["enemies"]), binfo)
            page.wait_for_timeout(180); shot("04_boss.png")
            page.evaluate("window.__GRID__.scene.paused = false; window.__BOT__.finishWave()")
            page.wait_for_timeout(200)
            st = page.evaluate("window.__GRID__.snapshot()"); report["final_stats"] = st["stats"]; report["final_base_hp"] = st["baseHp"]; report["final_ticks"] = st["tick"]; report["final_towers"] = len(st["towers"])
            check("deterministic greedy reference reaches victory with published exact stats", st["phase"] == "victory" and st["baseHp"] == 9 and st["stats"]["kills"] == 197 and st["stats"]["leaks"] == 9 and st["stats"]["damage"] == 70933 and st["stats"]["upgrades"] == 16 and st["tick"] == 9554, {k: st[k] for k in ("phase", "baseHp", "tick")})
            shot("05_victory.png")
            # ------------------------------------------------------------------ no errors / files
            check("no page errors", len(report["page_errors"]) == 0, report["page_errors"])
            check("no console errors", len(report["console_errors"]) == 0, report["console_errors"])
            check("all rendered PNGs exist and are > 30KB", all((OUT / s["file"]).stat().st_size > 30000 for s in report["shots"]), [(s["file"], s["bytes"]) for s in report["shots"]])
            browser.close()
        report["passed"] = all(c["passed"] for c in report["checks"]); report["checks_total"] = len(report["checks"]); report["completed_at"] = time.strftime("%Y-%m-%dT%H:%M:%S%z")
        RESULT.write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
        print("RESULT", json.dumps({"passed": report["passed"], "checks": report["checks_total"], "shots": [s["file"] for s in report["shots"]], "browser": report.get("browser_version"), "phaser": report.get("phaser_version")}, ensure_ascii=False), flush=True)
    finally:
        httpd.shutdown()

if __name__ == "__main__":
    main()
