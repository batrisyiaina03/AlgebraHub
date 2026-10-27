"""
Verify the new "tajuk" owl voice:
  - the audio element exists and sound/tajuk.mp3 loads (no 404)
  - the topics page shows Algi saying the new line
  - the audio actually plays on that page
  - the learning (Tingkatan) page still uses its own voice
  - navigating away stops the voice
  - REGRESSION: a previous page's typewriter cannot overwrite the new page's
    message (the two-typewriters-fighting bug)

Run:  python _verify_tajuk.py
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

# The typewriter writes 1 character every 45ms, so a long message needs a
# few seconds. Wait long enough for it to finish before reading the text.
TYPE_MS = 3400

console_errors = []
checks = []
audio_requests = []


def check(label, passed, detail=""):
    checks.append((label, passed, detail))
    print(("  PASS  " if passed else "  FAIL  ") + label + (f"  -> {detail}" if detail else ""))


with sync_playwright() as p:
    browser = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda exc: console_errors.append(f"pageerror: {exc}"))
    page.on("response", lambda r: audio_requests.append((r.url, r.status))
            if "tajuk" in r.url else None)

    page.goto(BASE)
    page.wait_for_selector("#navbar button")

    # ---------------------------------------------- 1. audio element exists
    print("\n--- 1. ELEMEN AUDIO ---")
    info = page.evaluate("""() => {
      const a = document.getElementById('tajuk-audio');
      return a ? { src: a.getAttribute('src'), preload: a.getAttribute('preload') } : null;
    }""")
    check("'tajuk-audio' element exists in index.html", info is not None)
    if info:
        check("It points at sound/tajuk.mp3", info["src"] == "sound/tajuk.mp3", repr(info["src"]))
        check("It preloads like the other voices", info["preload"] == "auto", repr(info["preload"]))

    # ---------------------------------------------- 2. the file loads
    print("\n--- 2. MUAT TURUN FAIL ---")
    page.evaluate("document.getElementById('tajuk-audio').load()")
    page.wait_for_timeout(1200)
    loaded = page.evaluate("""() => {
      const a = document.getElementById('tajuk-audio');
      return { readyState: a.readyState, duration: a.duration, error: a.error ? a.error.code : null };
    }""")
    check("sound/tajuk.mp3 downloaded OK (no 404)",
          any(s == 200 for _, s in audio_requests) or loaded["readyState"] >= 2,
          f"responses={audio_requests}")
    check("Audio decoded with a real duration",
          loaded["duration"] and loaded["duration"] > 1,
          f"readyState={loaded['readyState']} duration={loaded['duration']}")
    check("No media error code", loaded["error"] is None, f"error={loaded['error']}")

    # ---------------------------------------------- 3. topics page
    print("\n--- 3. PAGINA TOPIK ---")
    page.click(".nav-btn:has-text('Pelajaran')")
    page.wait_for_selector(".tingkatan-card")
    page.wait_for_timeout(900)          # the owl starts 300ms after render
    learning_audio = page.evaluate("() => document.getElementById('belajar-audio').paused")
    check("Learning page still uses its own voice (belajar-audio plays)", learning_audio is False,
          f"belajar-audio paused = {learning_audio}")

    page.click(".tingkatan-card >> nth=2")   # Tingkatan 3
    page.wait_for_selector(".topic-card")
    page.wait_for_timeout(TYPE_MS)

    bubble = page.query_selector(".learn-owl-bubble")
    bubble_class = page.get_attribute(".learn-owl-bubble", "class") if bubble else ""
    check("Algi's speech bubble is shown on the topics page", "show" in (bubble_class or ""),
          repr(bubble_class))

    text = page.inner_text("#learnOwlText")
    check("Algi says the new line", "sekarang pilih tajuk" in text.lower(), repr(text))
    check("The full line is spelled out", text.strip() ==
          "Okay, sekarang pilih tajuk yang ingin anda belajar!", repr(text))

    playing = page.evaluate("""() => {
      const a = document.getElementById('tajuk-audio');
      return { paused: a.paused, currentTime: a.currentTime, duration: a.duration };
    }""")
    check("tajuk-audio is PLAYING on the topics page", playing["paused"] is False,
          f"paused={playing['paused']} currentTime={playing['currentTime']}")
    check("The old belajar-audio is NOT playing",
          page.evaluate("() => document.getElementById('belajar-audio').paused") is True)

    page.screenshot(path=f"{SHOTS}/T1_topik_owl.png", full_page=True)

    # ---------------------------------------------- 4. stops on navigation
    print("\n--- 4. BERHENTI SEMASA NAVIGASI ---")
    page.click(".nav-btn:has-text('Latihan')")
    page.wait_for_timeout(600)
    stopped = page.evaluate("""() => {
      const a = document.getElementById('tajuk-audio');
      return { paused: a.paused, currentTime: a.currentTime };
    }""")
    check("tajuk-audio stops when leaving the page", stopped["paused"] is True,
          f"paused={stopped['paused']}")
    check("Its position is reset to 0", stopped["currentTime"] == 0,
          f"currentTime={stopped['currentTime']}")

    # ---------------------------------------------- 5. full journey
    print("\n--- 5. PERJALANAN PENUH ---")
    page.click(".nav-btn:has-text('Pelajaran')")
    page.wait_for_selector(".tingkatan-card")
    page.click(".tingkatan-card >> nth=0")
    page.wait_for_selector(".topic-card")
    page.wait_for_timeout(TYPE_MS)
    text2 = page.inner_text("#learnOwlText")
    check("TADM 1 also uses the tajuk voice",
          "sekarang pilih tajuk" in text2.lower(), repr(text2))

    # ---------------------------------------------- 6. stale typewriter
    # Go to Latihan and IMMEDIATELY jump to a topics page, while the practice
    # message is still typing. The old typewriter must not overwrite the new
    # page's bubble.
    print("\n--- 6. REGRESSION: PENETTIP LAMA ---")
    page.click(".nav-btn:has-text('Latihan')")
    page.wait_for_selector(".practice-section")
    page.wait_for_timeout(400)                 # practice typewriter is mid-way
    page.click(".nav-btn:has-text('Pelajaran')")
    page.wait_for_selector(".tingkatan-card")
    page.click(".tingkatan-card >> nth=1")
    page.wait_for_selector(".topic-card")
    page.wait_for_timeout(TYPE_MS)
    text3 = page.inner_text("#learnOwlText")
    check("Old page's typewriter does NOT overwrite the new message",
          text3.strip() == "Okay, sekarang pilih tajuk yang ingin anda belajar!", repr(text3))
    check("No leftover 'Latihan' wording in the bubble",
          "cabaran" not in text3.lower() and "latihan" not in text3.lower(), repr(text3))

    browser.close()

print()
print("CONSOLE_ERRORS:", console_errors if console_errors else "NONE")
failed = [c for c in checks if not c[1]]
print(f"RESULT: {len(checks) - len(failed)}/{len(checks)} checks passed")
for f in failed:
    print("  FAILED:", f[0])
print("DONE")
