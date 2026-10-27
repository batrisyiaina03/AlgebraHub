"""
Verify:
  A) Drag & Drop  — a wrongly-dropped term locks the term AND turns the
                    definition box red showing which term was misplaced.
  B) Quiz         — the action button is ALWAYS "Seterusnya" (never
                    "Cuba Lagi"), and a wrong answer shows an immediate hint.

Run:  python _verify_fixes.py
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

    # ================================================================ PART A
    print("\n--- PART A: SERET & LEPAS ---")

    page.click(".nav-btn:has-text('Permainan')")
    page.wait_for_selector(".game-card")
    page.click(".game-card:has-text('Seret')")
    page.wait_for_selector(".dd-term-active")

    check("Game page loaded with draggable terms",
          page.query_selector(".dd-term-active") is not None,
          f"{page.query_selector_all('.dd-term-active').__len__()} active terms")

    # --- Drop a term onto the WRONG definition box -------------------
    # Find a (term, defIndex) pair that does NOT match, then perform the drop.
    wrong = page.evaluate("""() => {
      const gs = GameState.dragdrop;
      const term = gs.items[0].term;
      const idx = gs.defs.findIndex(d => d.term !== term);
      gs.dragged = term;
      ddDrop({ preventDefault() {} }, idx);
      return { term, idx, defTerm: gs.defs[idx].term };
    }""")
    page.wait_for_timeout(300)

    failed_box = page.query_selector(".dd-target-failed")
    check("Wrong drop turns the definition box RED", failed_box is not None,
          f"dropped '{wrong['term']}' onto box for '{wrong['defTerm']}'")

    mismatch = page.inner_text(".dd-target-mismatch") if failed_box else ""
    check("Red box shows which term was misplaced", wrong["term"] in mismatch, repr(mismatch))

    # The wrong term itself must be locked (no longer draggable)
    term_html = page.evaluate("t => GameState.dragdrop.items.find(i => i.term === t).state", wrong["term"])
    locked = page.query_selector(".dd-term-failed")
    check("Wrong term is locked (cannot be used again)", term_html == "failed" and locked is not None,
          f"state = {term_html}, .dd-term-failed present = {locked is not None}")

    # The locked term must NOT be draggable any more
    draggable = page.evaluate("""t => {
      const el = [...document.querySelectorAll('.dd-term')]
        .find(e => e.textContent.includes(t));
      return el ? el.getAttribute('draggable') : null;
    }""", wrong["term"])
    check("Locked term has draggable removed", draggable is None, f"draggable = {draggable!r}")

    page.screenshot(path=f"{SHOTS}/F1_dragdrop_red.png", full_page=True)

    # --- The red box must still accept the CORRECT term ---------------
    fixed = page.evaluate("""() => {
      const gs = GameState.dragdrop;
      const failedIdx = gs.defs.findIndex(d => d.failed);
      const def = gs.defs[failedIdx];
      gs.dragged = def.term;
      ddDrop({ preventDefault() {} }, failedIdx);
      return { matched: gs.defs[failedIdx].matched, failed: gs.defs[failedIdx].failed };
    }""")
    page.wait_for_timeout(300)
    check("Correct term on the red box turns it GREEN (not stuck red)",
          fixed["matched"] is True and fixed["failed"] is False,
          f"matched = {fixed['matched']}, failed = {fixed['failed']}")
    check("Green box is shown after the fix", page.query_selector(".dd-target-done") is not None)

    # ================================================================ PART B
    print("\n--- PART B: KUIZ ---")

    page.evaluate("startQuiz('indeks')")
    page.wait_for_selector(".quiz-page")

    def next_btn_text():
        el = page.query_selector(".quiz-actions .quiz-btn-next")
        return el.inner_text().strip() if el else None

    def has_retry_btn():
        return page.query_selector(".quiz-actions .quiz-btn-retry") is not None

    # Answer the FIRST question WRONG on purpose
    wrong_idx = page.evaluate("""() => {
      const q = QuizState.questions[QuizState.current];
      return [0,1,2,3].find(i => i !== q.ans);
    }""")
    page.click(f".quiz-option >> nth={wrong_idx}")
    page.wait_for_timeout(350)

    check("Wrong answer shows the correct option in GREEN",
          page.query_selector(".quiz-option.selected-correct") is not None)
    check("Wrong answer shows the picked option in RED",
          page.query_selector(".quiz-option.selected-wrong") is not None)
    hint = page.query_selector(".quiz-correct-hint")
    check("IMMEDIATE hint appears after a wrong answer", hint is not None)
    if hint:
        check("Hint states the correct answer",
              "Jawapan betulkan" in hint.inner_text(), repr(hint.inner_text()[:70]))
    check("Button right after a wrong answer says 'Seterusnya'",
          "Seterusnya" in (next_btn_text() or ""), repr(next_btn_text()))
    check("No 'Cuba Lagi' button in the action row", has_retry_btn() is False)

    # The question must be LOCKED — clicking another option changes nothing
    before = page.evaluate("() => QuizState.answers[QuizState.current]")
    score_before = page.evaluate("() => QuizState.score")
    page.click(".quiz-option >> nth=0")
    page.wait_for_timeout(250)
    after = page.evaluate("() => QuizState.answers[QuizState.current]")
    score_after = page.evaluate("() => QuizState.score")
    check("Question is locked after answering (2nd click ignored)",
          before == after, f"{before} -> {after}")
    check("Wrong answer awards no points", score_before == score_after,
          f"score {score_before} -> {score_after}")

    page.screenshot(path=f"{SHOTS}/F2_quiz_wrong_hint.png", full_page=True)

    # --- THE BUG: go next, then come back -----------------------------
    page.click(".quiz-actions .quiz-btn-next")
    page.wait_for_timeout(300)
    cur = page.evaluate("() => QuizState.current")
    check("Advanced to the next question", cur == 1, f"current = {cur}")

    page.click(".quiz-btn-prev")
    page.wait_for_timeout(300)
    cur = page.evaluate("() => QuizState.current")
    check("Went back to the wrongly answered question", cur == 0, f"current = {cur}")

    btn = next_btn_text()
    check("BUG FIX: button still says 'Seterusnya' after going back",
          btn is not None and "Seterusnya" in btn, repr(btn))
    check("BUG FIX: no 'Cuba Lagi' button after going back", has_retry_btn() is False)
    check("Hint is still shown after going back",
          page.query_selector(".quiz-correct-hint") is not None)
    check("Wrong answer still highlighted in RED after going back",
          page.query_selector(".quiz-option.selected-wrong") is not None)

    page.screenshot(path=f"{SHOTS}/F3_quiz_back_wrong.png", full_page=True)

    # --- A correct answer still behaves normally ----------------------
    page.click(".quiz-actions .quiz-btn-next")
    page.wait_for_timeout(300)
    right_idx = page.evaluate("() => QuizState.questions[QuizState.current].ans")
    score_before = page.evaluate("() => QuizState.score")
    page.click(f".quiz-option >> nth={right_idx}")
    page.wait_for_timeout(350)
    check("Correct answer awards a point",
          page.evaluate("() => QuizState.score") == score_before + 1)
    check("Correct answer shows GREEN", page.query_selector(".quiz-option.selected-correct") is not None)
    check("Correct answer shows NO hint", page.query_selector(".quiz-correct-hint") is None)
    check("Button after a correct answer says 'Seterusnya'",
          "Seterusnya" in (next_btn_text() or ""), repr(next_btn_text()))

    # --- Last question shows "Lihat Keputusan" ------------------------
    page.evaluate("QuizState.current = QuizState.questions.length - 1")
    page.evaluate("document.getElementById('app').innerHTML = renderQuizPage()")
    page.wait_for_timeout(200)
    btn = next_btn_text()
    check("Last question shows 'Lihat Keputusan'",
          btn is not None and "Lihat Keputusan" in btn, repr(btn))

    browser.close()

print()
print("CONSOLE_ERRORS:", console_errors if console_errors else "NONE")
failed = [c for c in checks if not c[1]]
print(f"RESULT: {len(checks) - len(failed)}/{len(checks)} checks passed")
for f in failed:
    print("  FAILED:", f[0])
print("DONE")
