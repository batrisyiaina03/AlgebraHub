"""
Browser test for the new "Ujian" (exam) feature.

Run:  python _verify_ujian.py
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
    page = browser.new_page(viewport={"width": 1280, "height": 950})
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda exc: console_errors.append(f"pageerror: {exc}"))

    page.goto(BASE)
    page.wait_for_selector("#navbar button")

    # ------------------------------------------------ 1. nav
    print("\n--- 1. BUTANG NAV ---")
    nav_texts = page.eval_on_selector_all("#navbar .nav-btn", "els => els.map(e => e.textContent.trim())")
    check("Nav mengandungi butang 'Ujian'", any("Ujian" in t for t in nav_texts), str(nav_texts))

    page.click(".nav-btn:has-text('Ujian')")
    page.wait_for_selector(".ujian-set-card")
    check("Halaman Ujian boleh dibuka", page.is_visible(".ujian-page"))

    # ------------------------------------------------ 2. menu
    print("\n--- 2. MENU KUMPULAN KERTAS ---")
    cards = page.query_selector_all(".ujian-set-card")
    check("Ada 3 kad kertas (Set A, B, C)", len(cards) == 3, str(len(cards)))
    letters = page.eval_on_selector_all(".ujian-set-letter", "els => els.map(e => e.textContent.trim())")
    check("Kad ditanda A, B, C", letters == ["A", "B", "C"], str(letters))
    check("Setiap kad menyebut 20 soalan",
          page.eval_on_selector_all(".ujian-set-meta", "els => els.every(e => e.textContent.includes('20 soalan'))"))
    check("Setiap kad menyebut 30 minit",
          page.eval_on_selector_all(".ujian-set-meta", "els => els.every(e => e.textContent.includes('30 minit'))"))
    check("Kad menyebut 10 topik",
          page.eval_on_selector_all(".ujian-set-meta", "els => els.every(e => e.textContent.includes('10 topik'))"))
    page.screenshot(path=f"{SHOTS}/U1_menu.png", full_page=True)

    # ------------------------------------------------ 3. mula ujian
    print("\n--- 3. MULA UJIAN SET A ---")
    page.click(".ujian-set-card >> nth=0")
    page.wait_for_selector(".ujian-question-card")
    check("Kad soalan dipaparkan", page.is_visible(".ujian-question-card"))
    check("Lembaran jawapan ada 20 butang",
          len(page.query_selector_all(".ujian-sheet-btn")) == 20,
          str(len(page.query_selector_all(".ujian-sheet-btn"))))
    check("Terdapat 4 pilihan jawapan",
          len(page.query_selector_all(".ujian-option")) == 4,
          str(len(page.query_selector_all(".ujian-option"))))
    check("Jam bermula pada 30:00",
          page.inner_text("#ujianTimer") == "30:00", page.inner_text("#ujianTimer"))

    # the clock really counts down
    page.wait_for_timeout(2200)
    t1 = page.inner_text("#ujianTimer")
    check("Jam menurun dengan masa", t1 != "30:00", t1)

    # ------------------------------------------------ 4. TIADA PETUNUK
    print("\n--- 4. TIADA PETUNUK SEMASA PEPERIKSAAN ---")
    check("Tiada blok petunjuk di halaman",
          len(page.query_selector_all(".quiz-correct-hint, .quiz-hint-title")) == 0)
    check("Tiada gaya hijau/merah pada pilihan",
          len(page.query_selector_all(".selected-correct, .selected-wrong")) == 0)
    check("Tiada butang 'Cuba Lagi' semasa peperiksaan",
          "Cuba Lagi" not in page.inner_text(".ujian-page"))

    # The answer key must NOT be revealed. All four options are on screen
    # (that is how MCQ works) but nothing may MARK which one is correct.
    leak = page.evaluate("""() => {
      const opts = Array.from(document.querySelectorAll('.ujian-option'));
      const marking = opts.filter(o =>
        /correct|wrong|right|answer|benar|salah/i.test(o.className)).length;
      const review = document.querySelectorAll('.ujian-review, .ujian-review-item, .ujian-correct-hint').length;
      const html = document.getElementById('app').innerHTML;
      return {
        marking: marking,
        review: review,
        hasAnsAttr: /data-ans|\\bans\\b\\s*[:=]/.test(html),
        // the option that IS correct must look exactly like the others
        classes: opts.map(o => o.className),
      };
    }""")
    check("Tiada pilihan jawapan ditanda betul/salah semasa peperiksaan",
          leak["marking"] == 0, f"marked={leak['marking']}")
    check("Tiada skrin semakan muncul semasa peperiksaan", leak["review"] == 0)
    check("Tiada atribut kunci jawapan dalam HTML", not leak["hasAnsAttr"])
    check("Semua pilihan kelihatan sama (hanya .selected bezanya)",
          all(c in ("ujian-option", "ujian-option selected") for c in leak["classes"]),
          str(leak["classes"]))

    # ------------------------------------------------ 5. menjawab
    print("\n--- 5. MENJAWAB ---")
    page.click(".ujian-option >> nth=0")
    page.wait_for_timeout(250)
    check("Pilihan yang diklik bertukar .selected",
          len(page.query_selector_all(".ujian-option.selected")) == 1)
    check("Lembaran jawapan menandakan soalan itu dijawab",
          len(page.query_selector_all(".ujian-sheet-btn.answered")) == 1,
          str(len(page.query_selector_all(".ujian-sheet-btn.answered"))))
    check("Pembilang 'dijawab' dikemas kini",
          "1 / 20 dijawab" in page.inner_text("#ujianAnsweredCount"),
          page.inner_text("#ujianAnsweredCount"))

    # changing an answer is allowed (like a real paper)
    page.click(".ujian-option >> nth=2")
    page.wait_for_timeout(200)
    sel_idx = page.evaluate("() => Array.from(document.querySelectorAll('.ujian-option')).findIndex(e => e.classList.contains('selected'))")
    check("Jawapan boleh ditukar (seperti kertas sebenar)", sel_idx == 2, f"index={sel_idx}")
    check("Hanya satu pilihan_selected",
          len(page.query_selector_all(".ujian-option.selected")) == 1)

    # ------------------------------------------------ 6. navigasi
    print("\n--- 6. NAVIGASI BEBAS + LEMBARAN JAWAPAN ---")
    q1_text = page.inner_text(".ujian-q-text")
    page.click(".ujian-sheet-btn >> nth=4")       # go to question 5
    page.wait_for_timeout(300)
    check("Melompat ke soalan 5",
          "soalan 5" in page.inner_text(".ujian-q-number").lower(), page.inner_text(".ujian-q-number"))
    check("Teks soalan berubah", page.inner_text(".ujian-q-text") != q1_text)
    check("Butang 5 ditanda sebagai semasa",
          "current" in (page.get_attribute(".ujian-sheet-btn >> nth=4", "class") or ""))

    page.click("button:has-text('Seterusnya')")
    page.wait_for_timeout(300)
    check("Butang 'Seterusnya' ke soalan 6",
          "soalan 6" in page.inner_text(".ujian-q-number").lower(), page.inner_text(".ujian-q-number"))
    page.click("button:has-text('Sebelumnya')")
    page.wait_for_timeout(300)
    check("Butang 'Sebelumnya' kembali ke soalan 5",
          "soalan 5" in page.inner_text(".ujian-q-number").lower(), page.inner_text(".ujian-q-number"))

    # ------------------------------------------------ 7. gambar rajah
    print("\n--- 7. GAMBAR RAJAH (SVG) ---")
    page.goto(BASE)
    page.wait_for_selector("#navbar button")
    page.click(".nav-btn:has-text('Ujian')")
    page.wait_for_selector(".ujian-set-card")
    page.click(".ujian-set-card >> nth=0")
    page.wait_for_selector(".ujian-question-card")
    # question 8 of set A has a trapezium diagram
    page.click(".ujian-sheet-btn >> nth=7")
    page.wait_for_timeout(300)
    has_svg = page.evaluate("() => !!document.querySelector('.ujian-figure svg')")
    check("Soalan bergambar memaparkan SVG", has_svg)
    check("SVG berada dalam bekas .no-frac",
          page.evaluate("() => !!document.querySelector('.ujian-figure.no-frac')"))
    # the fraction formatter must not have broken the SVG
    svg_text = page.evaluate("() => { const t = document.querySelector('.ujian-figure svg').textContent; return t; }")
    check("Teks SVG masih utuh (tiada span pecahan di dalamnya)",
          "frac" not in page.evaluate("() => document.querySelector('.ujian-figure svg').innerHTML"))
    check("Label trapezium kelihatan ('4 cm', '8 cm')",
          "4 cm" in svg_text and "8 cm" in svg_text, repr(svg_text[:120]))
    page.screenshot(path=f"{SHOTS}/U2_soalan_gambar.png", full_page=True)

    # a text question must show a stacked fraction (fracFmt still works)
    page.click(".ujian-sheet-btn >> nth=8")   # Q9 = 2^-3 -> 1/8
    page.wait_for_timeout(300)
    frac_ok = page.evaluate("() => document.querySelectorAll('.ujian-option .frac').length > 0")
    check("Pecahan bertindan dipaparkan dalam pilihan (fracFmt berfungsi)", frac_ok)
    page.screenshot(path=f"{SHOTS}/U3_soalan_teks.png", full_page=True)

    # ------------------------------------------------ 8. serah jawapan
    print("\n--- 8. SERAH JAWAPAN + SEMAKAN ---")
    # answer everything correctly by reading the answer key from the page
    page.evaluate("""() => {
      // NOTE: UJIAN_SETS is a top-level `const`, so it lives in the global
      // LEXICAL scope — `window.UJIAN_SETS` is undefined. Use the bare name.
      const s = UJIAN_SETS[0];
      UjianState.answers = s.questions.map(q => q.ans);
      UjianState.current = 0;
      render();
    }""")
    page.wait_for_timeout(300)
    page.on("dialog", lambda d: d.accept())
    page.click(".ujian-submit-btn")
    page.wait_for_selector(".ujian-results-page", timeout=5000)
    check("Skrin keputusan dipaparkan", page.is_visible(".ujian-results-page"))
    score_text = page.inner_text(".ujian-result-num")
    check("Skor 20/20 (semua betul)", score_text.replace(" ", "").startswith("20/20"), score_text)
    check("Peratus 100%", "100%" in page.inner_text(".ujian-result-pct"))
    check("Tiada soalan dilangkau", "Tiada jawapan" not in page.inner_text(".ujian-review"))

    review_items = page.query_selector_all(".ujian-review-item")
    check("Semakan ada 20 item", len(review_items) == 20, str(len(review_items)))
    check("Semua item ditanda betul",
          len(page.query_selector_all(".ujian-review-item.correct")) == 20,
          str(len(page.query_selector_all(".ujian-review-item.correct"))))
    check("Setiap soalan ada penjelasan",
          len(page.query_selector_all(".ujian-review-exp")) == 20,
          str(len(page.query_selector_all(".ujian-review-exp"))))
    topic_rows = page.query_selector_all(".ujian-topic-row")
    check("Pecahan mengikut topik ada 10 baris", len(topic_rows) == 10, str(len(topic_rows)))
    page.screenshot(path=f"{SHOTS}/U4_keputusan.png", full_page=True)

    # ------------------------------------------------ 9. carta markah
    print("\n--- 9. CARTA MARKAH ---")
    page.click(".ujian-result-actions .ujian-submit-btn")
    page.wait_for_selector(".sb-row")
    sb_topics = page.eval_on_selector_all(".sb-topic", "els => els.map(e => e.textContent.trim())")
    check("Keputusan ujian tersimpan di carta markah",
          any("Ujian Set A" in t for t in sb_topics), str(sb_topics[:3]))

    # ------------------------------------------------ 10. hantar automatik
    print("\n--- 10. HANTARAN AUTOMATIK WHEN THE CLOCK HITS ZERO ---")
    page.goto(BASE)
    page.wait_for_selector("#navbar button")
    page.click(".nav-btn:has-text('Ujian')")
    page.wait_for_selector(".ujian-set-card")
    page.click(".ujian-set-card >> nth=1")     # Set B
    page.wait_for_selector(".ujian-question-card")
    # force the clock to 1 second, then let it run out
    page.evaluate("() => { UjianState.deadline = Date.now() + 1200; }")
    page.wait_for_selector(".ujian-results-page", timeout=8000)
    check("Kertas dihantar automatik apabila masa tamat", page.is_visible(".ujian-results-page"))
    check("Skrin keputusan menunjukkan amaran masa tamat",
          "masa tamat" in page.inner_text(".ujian-result-meta"),
          page.inner_text(".ujian-result-meta"))

    # ------------------------------------------------ 11. amaran keluar
    print("\n--- 11. AMARAN KELUAR SEMASA UJIAN ---")
    # NOTE: Playwright only uses the FIRST "dialog" listener on a page, and
    # step 8 already registered an "accept" handler on this page. Use a
    # fresh page so the dismiss/accept behaviour is unambiguous.
    page2 = browser.new_page(viewport={"width": 1280, "height": 950})
    page2.on("pageerror", lambda exc: console_errors.append(f"pageerror: {exc}"))
    page2.goto(BASE)
    page2.wait_for_selector("#navbar button")
    page2.click(".nav-btn:has-text('Ujian')")
    page2.wait_for_selector(".ujian-set-card")
    page2.click(".ujian-set-card >> nth=2")     # Set C
    page2.wait_for_selector(".ujian-question-card")

    seen = []
    # ONE dialog handler for the whole step: Playwright only uses the first
    # "dialog" listener on a page, so the behaviour has to be stateful.
    def on_dialog(d):
        seen.append(d.message)
        d.dismiss() if len(seen) == 1 else d.accept()

    page2.on("dialog", on_dialog)
    page2.click(".nav-btn:has-text('Latihan')")
    page2.wait_for_timeout(700)
    check("Amaran keluar dipaparkan", len(seen) == 1, str(seen[:1]))
    check("Amaran memberitahu kertas akan hilang",
          bool(seen) and "hilang" in seen[0], str(seen[:1]))
    check("Menolak amaran mengekalkan kertas ujian",
          page2.is_visible(".ujian-question-card"),
          page2.inner_text("#app")[:60].replace("\n", " "))
    check("Jam masih berjalan selepas menolak",
          page2.inner_text("#ujianTimer") != "30:00", page2.inner_text("#ujianTimer"))

    # now accept the warning and leave
    page2.click(".nav-btn:has-text('Latihan')")
    page2.wait_for_timeout(700)
    check("Meneruskan navigasi selepas sahkan", page2.is_visible(".practice-section"))
    check("Amaran kedua muncul", len(seen) == 2, str(len(seen)))
    page2.close()

    browser.close()

print()
print("CONSOLE_ERRORS:", console_errors if console_errors else "NONE")
failed = [c for c in checks if not c[1]]
print(f"RESULT: {len(checks) - len(failed)}/{len(checks)} checks passed")
for f in failed:
    print("  FAILED:", f[0], f"->", f[2])
print("DONE")
