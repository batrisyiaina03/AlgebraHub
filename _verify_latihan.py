"""
Verify the "Berlatih topik ini" button jumps straight into THAT topic's quiz.

Run:  python _verify_latihan.py
"""
import os
import sys
from playwright.sync_api import sync_playwright

# Windows consoles default to cp1252 and cannot print characters like "→"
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


def goto_lesson(page, tingkatan_idx, topic_label):
    """Walk the real UI: Pelajaran -> Tingkatan card -> topic card -> lesson page."""
    page.click(".nav-btn:has-text('Pelajaran')")
    page.wait_for_selector(".tingkatan-card")
    page.click(f".tingkatan-card >> nth={tingkatan_idx}")
    page.wait_for_selector(".topic-card")
    page.click(f".topic-card:has-text('{topic_label}')")
    page.wait_for_selector(".practice-cta")


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda exc: console_errors.append(f"pageerror: {exc}"))

    page.goto(BASE)
    page.wait_for_selector("#navbar button")

    # ---------------------------------------------------------------- TEST 1
    # Tingkatan 3 -> Indeks lesson -> "Berlatih topik ini" -> quiz for "indeks"
    page.evaluate("App.go('lesson', 'indeks')")
    page.wait_for_selector(".practice-cta")
    btn_text = page.inner_text(".practice-cta")
    check("Lesson page renders the practice CTA", "Berlatih" in btn_text, repr(btn_text))
    check("Lesson topic is Indeks", "Indeks" in page.inner_text(".lesson-title"), page.inner_text(".lesson-title"))

    page.screenshot(path=f"{SHOTS}/L1_lesson_indeks.png", full_page=True)

    page.click(".practice-cta")
    page.wait_for_selector(".quiz-page", timeout=5000)

    view = page.evaluate("state.view")
    topic = page.evaluate("QuizState.topic")
    qcount = page.evaluate("QuizState.questions.length")
    qtitle = page.inner_text(".quiz-header-title")

    check("Clicked CTA lands on QUIZ view (not the Latihan menu)", view == "quiz", f"state.view = {view}")
    check("Quiz is for the SAME topic as the lesson", topic == "indeks", f"QuizState.topic = {topic}")
    check("Quiz has questions loaded", qcount == 10, f"{qcount} questions")
    check("Quiz header shows the topic title", qtitle == "Indeks", repr(qtitle))
    check("No 'Latihan' landing menu shown", page.query_selector(".practice-section") is None)

    page.screenshot(path=f"{SHOTS}/L2_quiz_indeks.png", full_page=True)

    # ---------------------------------------------------------------- TEST 2
    # A different topic must land on ITS OWN quiz (proves it is not hardcoded)
    page.evaluate("App.go('lesson', 'matriks')")
    page.wait_for_selector(".practice-cta")
    page.click(".practice-cta")
    page.wait_for_selector(".quiz-page", timeout=5000)
    topic2 = page.evaluate("QuizState.topic")
    view2 = page.evaluate("state.view")
    title2 = page.inner_text(".quiz-header-title")
    check("2nd topic (matriks) opens ITS OWN quiz", topic2 == "matriks" and view2 == "quiz",
          f"QuizState.topic = {topic2}, state.view = {view2}")
    check("2nd topic shows its own title", title2 == "Matriks", repr(title2))

    # ---------------------------------------------------------------- TEST 3
    # Third topic reached through the REAL UI (Pelajaran -> Tingkatan 5 -> Matriks)
    goto_lesson(page, 4, "Matriks")
    lesson_title = page.inner_text(".lesson-title")
    page.click(".practice-cta")
    page.wait_for_selector(".quiz-page", timeout=5000)
    topic3 = page.evaluate("QuizState.topic")
    check("UI-driven journey (Pelajaran -> Tingkatan 5 -> Matriks) opens matriks quiz",
          topic3 == "matriks", f"lesson={lesson_title!r} -> QuizState.topic = {topic3}")

    # ---------------------------------------------------------------- TEST 4
    # Regression: the Latihan menu must still be reachable from the quiz
    page.click(".back-btn:has-text('Keluar kuiz')")
    page.wait_for_selector(".practice-section", timeout=5000)
    check("'Keluar kuiz' still returns to the Latihan menu",
          page.evaluate("state.view") == "practice", f"state.view = {page.evaluate('state.view')}")

    # Regression: clicking a topic card on the Latihan menu still starts its quiz
    page.click(".quiz-topic-card >> nth=0")
    page.wait_for_selector(".quiz-page", timeout=5000)
    topic4 = page.evaluate("QuizState.topic")
    check("Latihan menu topic card still starts its own quiz", topic4 == "ungkapan",
          f"QuizState.topic = {topic4}")

    # ---------------------------------------------------------------- TEST 5
    # Answering a question still works after the new entry point
    page.click(".quiz-option >> nth=0")
    page.wait_for_timeout(400)
    # A question counts as answered when answers[current] is no longer -1
    answered = page.evaluate("QuizState.answers[QuizState.current] !== -1")
    check("Options are clickable and register an answer", answered is True, f"answer recorded = {answered}")

    page.screenshot(path=f"{SHOTS}/L3_quiz_answered.png", full_page=True)

    browser.close()

print()
print("CONSOLE_ERRORS:", console_errors if console_errors else "NONE")
failed = [c for c in checks if not c[1]]
print(f"RESULT: {len(checks) - len(failed)}/{len(checks)} checks passed")
if failed:
    for f in failed:
        print("  FAILED:", f[0])
print("DONE")
