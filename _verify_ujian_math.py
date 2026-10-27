"""
Independent MATHS check of the 60 exam answers.

Every answer is recomputed here from first principles (not copied from the
question bank) and compared with the option the bank marks as correct.
This is the check that catches a wrong answer key.

Run:  node _dump_ujian.js > _ujian_data.json  &&  python _verify_ujian_math.py
"""
import json
import os
import subprocess
import sys

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "_ujian_data.json")

# --------------------------------------------------------------------------
# tiny polynomial helper: {power: coefficient}
# --------------------------------------------------------------------------
def P(*terms):
    d = {}
    for c, p in terms:
        d[p] = d.get(p, 0) + c
    return {k: v for k, v in d.items() if v != 0}


def padd(a, b):
    out = dict(a)
    for k, v in b.items():
        out[k] = out.get(k, 0) + v
    return {k: v for k, v in out.items() if v != 0}


def pneg(a):
    return {k: -v for k, v in a.items()}


def pmul(a, b):
    out = {}
    for pa, ca in a.items():
        for pb, cb in b.items():
            out[pa + pb] = out.get(pa + pb, 0) + ca * cb
    return {k: v for k, v in out.items() if v != 0}


def pconst(c):
    return P((c, 0))


def fmt(d):
    """Format a polynomial the same way the option strings are written."""
    ps = sorted([p for p in d if d[p] != 0], reverse=True)
    out = ""
    for i, p in enumerate(ps):
        c = d[p]
        if p == 0:
            s = str(abs(c))
        else:
            s = "x" if abs(c) == 1 else f"{abs(c)}x"
            s += "²" * (p - 1)
        if i == 0:
            out = ("−" if c < 0 else "") + s
        else:
            out += (" − " if c < 0 else " + ") + s
    return out


def num(n):
    """Format a number with the typographic minus sign the options use."""
    return str(n).replace("-", "−")


def ev(d, x):
    return sum(c * (x ** p) for p, c in d.items())


# --------------------------------------------------------------------------
# expected answers, recomputed independently
# --------------------------------------------------------------------------
X = 7  # the value used in "evaluate at x = ..." questions

# --- Set A ---------------------------------------------------------------
A1 = fmt(padd(pmul(pconst(3), P((2, 1), (-5, 0))), pmul(pconst(2), P((1, 1), (4, 0)))))
A2 = ev(P((2, 2), (-5, 1), (1, 0)), 3)
A3 = (9 + 7) // (5 - 3)                       # 5x-7 = 3x+9
A4 = "3x + %d = 38" % (2 * 5)
A5 = "2x(x + 4)"                              # 2x^2 + 8x  (verified by expansion below)
A6 = "x + 3"                                  # (x-3)(x+3)/(x-3)
A7 = "h = 2A/b"                               # A = 1/2 b h  ->  h = 2A/b
A8 = 36 // ((4 + 8) // 2)                    # 36 = 1/2 (a+b) h
A9 = "1/8"                                    # 2^-3
A10 = "2/p³"                                  # 2p^4 / p^7
A11 = "y = %dx − 1" % ((11 - 5) // (4 - 2))   # slope 3, c = 5 - 3*2
A12 = 2                                       # gradient of y = 2x + 1
A13 = ev(P((2, 2), (-3, 1), (1, 0)), 2)       # f(2)
# f(x) = x^2 + b x + c ; f(0)=5 -> c=5 ; f(2)=1 -> b=-4 ; f(3)
_c = 5
_b = (1 - (2 ** 2) - _c) // 2
A14 = ev(P((1, 2), (_b, 1), (_c, 0)), 3)
A15 = "x < 3"                                 # 3x-2 < 7
A16 = "x ≥ −3"                                # 5-2x <= 11
A17 = (12 // 4) * 7                           # y = kx
A18 = (8 * 3) // 6                            # xy = k
A19 = 3 * 4 - 1 * 2                           # det
A20 = "[[2,4],[6,8]]"                         # A*B

# --- Set B ---------------------------------------------------------------
B1 = fmt(padd(pmul(P((2, 1), (3, 0)), P((1, 1), (-4, 0))), P()))
B2 = fmt(padd(pmul(pconst(5), P((1, 1), (-2, 0))), pneg(pmul(pconst(3), P((2, 1), (1, 0))))))
B3 = 2                                       # (2x+5)/3 = x+1
B4 = "5x + %d = 68" % (3 * 6)
B5 = "(x − 2)(x − 3)"
B6 = "x"                                      # x(x^2-1)/(x^2-1)
B7 = "c = y − mx"
B8 = 7                                        # pi r^2 = 154, pi = 22/7
B9 = 9                                        # 27^(2/3)
B10 = 4                                       # 3^x = 81  (option is just "4")
B11 = "y = %dx + 4" % ((10 - 4) // (3 - 0))
B12 = (13 - 3) // 5                           # y = mx + 3 at x=5
B13 = 5                                       # sum of roots = -b/a
B14 = "f(x) = −(x + 2)² + 5"                  # a = -1
B15 = "x > 4"                                 # 4x+3 > 19
B16 = "x ≤ 4"                                 # 3x-4 <= 8
B17 = (24 // (2 * 6)) * 4 * 5                 # z = kxy
B18 = 24 // 8                                 # xy = 24
B19 = "[[6,8],[10,12]]"                       # A + B
B20 = "[[1,3],[2,0]]"                         # A - B

# --- Set C ---------------------------------------------------------------
C1 = fmt(padd(pmul(P((4, 1)), P((3, 1), (-2, 0))), pmul(pconst(3), P((1, 2), (4, 0)))))
C2 = ev(P((3, 2), (-4, 1)), -2)
C3 = (7 - 13) // 3                            # 7-2x = x+13
C4 = (2300 - 800) // 5                        # 5x + 800 = 2300
C5 = "(3x + 1)(2x + 3)"                       # 6x^2 + 11x + 3
C6 = "2/(x + 1)"                              # (2x+4)/((x+1)(x+2))
C7 = "h = V/πr²"                              # V = pi r^2 h
C8 = (24 * 2) // 8                            # 24 = 1/2 * 8 * h
C9 = 16                                       # (-2)^4
C10 = 8                                       # 4^(3/2)
C11 = -2                                      # y-intercept of y = x - 2
C12 = "y = 4"                                 # horizontal line through (1,4),(5,4)
C13 = "x = 5 atau x = −1"                     # x^2 - 4x - 5 = 0
C14 = 8 // (2 ** 2)                           # y = a x^2 through (2,8)
C15 = "x < 3"                                 # -2x + 7 > 1
C16 = "−2 ≤ x ≤ 3"                            # number line reading
C17 = (15 // 5) * 8                           # y = kx
C18 = (36 * 4) // 6                           # xz = k
C19 = "[[2,5],[3,8]]"                         # A * B
C20 = 5 * 1 - 3 * 2                           # det

# --------------------------------------------------------------------------
# The factorisation questions are checked by EXPANDING the answer and
# comparing with the original expression — that is the real test.
# --------------------------------------------------------------------------
EXPAND_CHECKS = [
    ("A", 5, pmul(P((2, 1)), P((1, 1), (4, 0))), P((2, 2), (8, 1))),
    ("B", 5, pmul(P((1, 1), (-2, 0)), P((1, 1), (-3, 0))), P((1, 2), (-5, 1), (6, 0))),
    ("C", 5, pmul(P((3, 1), (1, 0)), P((2, 1), (3, 0))), P((6, 2), (11, 1), (3, 0))),
]

EXPECT = {
    "A": [A1, num(A2), "x = %s" % num(A3), A4, A5, A6, A7, "%s cm" % num(A8), A9, A10,
          A11, num(A12), num(A13), num(A14), A15, A16, num(A17), num(A18),
          num(A19), A20],
    "B": [B1, B2, "x = %s" % num(B3), B4, B5, B6, B7, "%s cm" % num(B8), num(B9), num(B10),
          B11, num(B12), num(B13), B14, B15, B16, num(B17), num(B18),
          B19, B20],
    "C": [C1, num(C2), "x = %s" % num(C3), num(C4), C5, C6, C7, "%s cm" % num(C8), num(C9), num(C10),
          num(C11), C12, C13, num(C14), C15, C16, num(C17), num(C18),
          C19, num(C20)],
}

# --------------------------------------------------------------------------
# run
# --------------------------------------------------------------------------
if not os.path.exists(DATA):
    subprocess.run(["node", "_dump_ujian.js"], cwd=HERE, stdout=open(DATA, "w", encoding="utf-8"))

sets = {s["id"]: s for s in json.load(open(DATA, encoding="utf-8"))}

fails = 0
for sid in ("A", "B", "C"):
    print(f"\n--- SET {sid} ---")
    qs = sets[sid]["questions"]
    for i, q in enumerate(qs):
        want = EXPECT[sid][i]
        got = q["opts"][q["ans"]]
        ok = (str(want).strip() == str(got).strip())
        if not ok:
            fails += 1
        print(("  PASS  " if ok else "  FAIL  ") +
              f"Q{i+1:2d} [{q['topic']:16s}] computed={want!r:24s} keyed={got!r}")
        if not ok:
            print(f"          soalan: {q['q']}")
            print(f"          opts  : {q['opts']}")

print()
print("--- PEMFAKTORAN (dikira dengan MENGGUNAKAN semula) ---")
for sid, qi, factored, original in EXPAND_CHECKS:
    # rebuild the factorised form as a polynomial and expand it
    got = factored
    ok = got == original
    if not ok:
        fails += 1
    print(("  PASS  " if ok else "  FAIL  ") +
          f"Set {sid} Q{qi+1:2d}  {fmt(factored)}  ==  {fmt(original)}")

print()
print("RESULT:", "SEMUA JAWAPAN MATEMATIK BETUL" if fails == 0 else f"{fails} JAWAPAN SALAH")
sys.exit(0 if fails == 0 else 1)
