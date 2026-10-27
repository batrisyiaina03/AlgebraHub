"""
Broad regression sweep: make sure the quiz changes did not break the games,
the scoreboard or the fraction formatter.

Run:  python _verify_games.py
"""
import os
import sys
from playwright.sync_api import sync_playwright

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

BASE = "http://127.0.0.1:8743/index.html"
SHOTS = "C:/Users/darwi/Desktop/AlgebraHub/_shots"
os.makedirs(SHOTS, exist_ok=True)

console_errors = []
checks = []


def check(label, passed, detail=""):
    checks.append((label, passed, detail))
    print(("  PASS  " if passed else "  FAIL  ") + label + (f"  -> {detail}" if detail else ""))


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda exc: console_errors.append(f"pageerror: {exc}"))

    page.goto(BASE)
    page.wait_for_selector("#navbar button")

    # --------------------------------------------------- QUIZ: fractions
    print("\n--- KUIZ: format pecahan dalam hint ---")
    page.evaluate("startQuiz('indeks')")
    page.wait_for_selector(".quiz-page")

    # Force a question whose options contain "a/b", then answer wrongly
    page.evaluate("""() => {
      QuizState.current = 0;
      QuizState.questions[0] = {
        q: 'Uji pecahan 1/2 + 1/3 = ?',
        opts: ['5/6', '4/5', '2/3', '1/6'],
        ans: 0
      };
      QuizState.answers[0] = -1;
      document.getElementById('app').innerHTML = renderQuizPage();
    }""")
    page.wait_for_timeout(200)
    page.click(".quiz-option >> nth=1")   # wrong on purpose
    page.wait_for_timeout(350)

    stacked = page.query_selector_all(".quiz-correct-hint .frac, .quiz-correct-hint .num")
    check("Hint renders 'a/b' as a stacked fraction", len(stacked) > 0,
          f"{len(stacked)} fraction nodes inside the hint")
    hint_text = page.inner_text(".quiz-correct-hint")
    check("Hint text still readable", "Jawapan betulkan" in hint_text, repr(hint_text.replace("\n", " ")))

    # --------------------------------------------------- WORD MATCH
    print("\n--- PERMAINAN: Padanan ---")
    page.click(".nav-btn:has-text('Permainan')")
    page.wait_for_selector(".game-card")
    page.click(".game-card:has-text('Padanan')")
    page.wait_for_selector(".wm-item-term")
    check("Word Match loads its items", page.query_selector(".wm-item-term") is not None)

    # --------------------------------------------------- ROCKET
    print("\n--- PERMAINAN: Roket ---")
    page.evaluate("initRocketMission(1)")
    page.wait_for_selector(".rocket-q-card", timeout=5000)
    check("Rocket mission starts", page.query_selector(".rocket-q-card") is not None)

    r_ans = page.evaluate("() => GameState.rocket.questions[0].ans")
    page.evaluate(f"rocketSelect({r_ans})")
    page.wait_for_timeout(300)
    check("Rocket shows its own correct feedback",
          page.query_selector(".rocket-fb-correct") is not None)
    check("Rocket next button is 'Soalan Seterusnya'",
          "Seterusnya" in page.inner_text(".rocket-next-btn"), repr(page.inner_text(".rocket-next-btn")))

    # --------------------------------------------------- SPEED RACE
    print("\n--- PERMAINAN: Lumba ---")
    page.evaluate("initSpeedRace('time')")
    page.wait_for_timeout(400)
    check("Speed Race starts", page.query_selector(".speedrace-game-page, .sr-page") is not None
          or page.evaluate("() => GameState.speedrace.phase") in ("playing", "countdown"),
          f"phase = {page.evaluate('() => GameState.speedrace.phase')}")

    # --------------------------------------------------- SCOREBOARD
    print("\n--- CARTA MARKAH ---")
    page.evaluate("ScoreBoard.add('indeks', 7, 10, 42)")
    page.evaluate("App.go('scoreboard')")
    page.wait_for_timeout(400)
    check("Scoreboard renders the saved attempt",
          "Indeks" in page.inner_text("#app"), "")
    check("Scoreboard view is active", page.evaluate("state.view") == "scoreboard")

    # --------------------------------------------------- RESULTS SCREEN
    print("\n--- KEPUTUSAN ---")
    page.evaluate("startQuiz('indeks')")
    page.wait_for_selector(".quiz-page")
    page.evaluate("QuizState.current = QuizState.questions.length")
    page.evaluate("document.getElementById('app').innerHTML = renderQuizPage()")
    page.wait_for_timeout(300)
    check("Results screen shows", page.query_selector(".results-card") is not None)
    check("Results screen keeps the 'Cuba Lagi' restart button",
          page.query_selector(".quiz-btn-retry") is not None)
    check("Results screen keeps the 'Menu Latihan' button",
          page.query_selector(".quiz-btn-home") is not None)

    page.screenshot(path=f"{SHOTS}/G1_results.png", full_page=True)

    browser.close()

print()
print("CONSOLE_ERRORS:", console_errors if console_errors else "NONE")
failed = [c for c in checks if not c[1]]
print(f"RESULT: {len(checks) - len(failed)}/{len(checks)} checks passed")
for f in failed:
    print("  FAILED:", f[0])
print("DONE")
