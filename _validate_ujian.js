/* ===========================================================================
   Data validator for the exam papers.  Run:  node _validate_ujian.js
   Checks the STRUCTURE of the question bank (not the maths — the maths was
   checked by hand and by the Playwright review in _verify_ujian.py).

   NOTE: everything runs inside ONE eval() call. A direct eval() creates its
   own `const` scope, so `UJIAN_SVG` would not be visible to a second
   eval() — that is why the sources and the checks are concatenated here.
   =========================================================================== */
const fs = require("fs");
const path = require("path");

const here = __dirname;
const svgSrc = fs.readFileSync(path.join(here, "ujian-svg.js"), "utf8");
const dataSrc = fs.readFileSync(path.join(here, "ujian-data.js"), "utf8");

const checks = `
const TOPICS = [
  "ungkapan", "persamaan_linear", "pemfaktoran", "rumus", "indeks",
  "linear", "fungsi", "ketaksamaan", "ubahan", "matriks",
];

let fail = 0;
const ok = (label, cond, extra) => {
  console.log((cond ? "  PASS  " : "  FAIL  ") + label + (extra ? "  -> " + extra : ""));
  if (!cond) fail++;
};

console.log("--- STRUKTUR KUMPULAN SOALAN ---");
ok("Terdapat tepat 3 set", UJIAN_SETS.length === 3, "found " + UJIAN_SETS.length);
ok("Setiap set ada id A, B, C", JSON.stringify(UJIAN_SETS.map(s => s.id)) === '["A","B","C"]');
ok("Setiap set ada 20 soalan", UJIAN_SETS.every(s => s.questions.length === 20),
   UJIAN_SETS.map(s => s.questions.length).join(", "));

console.log("\\n--- SOALAN INDIVIDU ---");
for (const set of UJIAN_SETS) {
  set.questions.forEach((q, i) => {
    const n = "Set " + set.id + " soalan " + (i + 1);
    if (q.opts.length !== 4) { ok(n + " ada 4 pilihan", false, q.opts.length); return; }
    if (!(q.ans >= 0 && q.ans <= 3)) { ok(n + " ans dalam julat 0-3", false, q.ans); return; }
    if (!q.exp || !q.exp.trim()) { ok(n + " ada penjelasan", false); return; }
    if (!q.q || !q.q.trim()) { ok(n + " ada teks soalan", false); return; }
    if (!TOPICS.includes(q.topic)) { ok(n + " topik sah", false, q.topic); return; }
    const clean = q.opts.map(o => String(o).replace(/\\s+/g, " ").trim());
    if (new Set(clean).size !== 4) { ok(n + " pilihan unik", false, JSON.stringify(q.opts)); }
  });
}

console.log("\\n--- LIPUTAN TOPIK (2 soalan bagi setiap topik, setiap set) ---");
for (const set of UJIAN_SETS) {
  const counts = {};
  set.questions.forEach(q => { counts[q.topic] = (counts[q.topic] || 0) + 1; });
  const missing = TOPICS.filter(t => !counts[t]);
  const wrong = TOPICS.filter(t => counts[t] !== 2);
  ok("Set " + set.id + " merangkumi kesemua 10 topik", missing.length === 0, missing.join(","));
  ok("Set " + set.id + " ada tepat 2 soalan bagi setiap topik", wrong.length === 0,
     wrong.map(t => t + "=" + counts[t]).join(","));
}

console.log("\\n--- SOALAN UNIK ---");
const all = UJIAN_SETS.flatMap(s => s.questions);
const texts = all.map(q => q.q.trim());
ok("Terdapat 60 soalan", all.length === 60, String(all.length));
ok("Tiada soalan bertulang (teks)", new Set(texts).size === 60, String(new Set(texts).size));

console.log("\\n--- GAMBAR SVG ---");
const withSvg = all.filter(q => q.svg);
ok("Ada sekurang-kurangnya 12 soalan bergambar", withSvg.length >= 12, String(withSvg.length));
ok("Tiap SVG ialah string <svg>", withSvg.every(q => typeof q.svg === "string" && q.svg.includes("<svg")));
ok("Tiada teks SVG mengandungi tanda '/'",
   withSvg.every(q => !/<text[^>]*>[^<]*\\/[^<]*<\\/text>/.test(q.svg)));

console.log("\\n--- PENJELASAN ---");
ok("Setiap penjelasan ada nombor atau ekspresi", all.every(q => /[0-9a-zA-Z]/.test(q.exp)));

console.log("\\n--- AKSA KEMASUKAN ---");
const bad = [];
for (const set of UJIAN_SETS) {
  set.questions.forEach((q, i) => {
    [q.q, q.exp].concat(q.opts).forEach(t => {
      if (/[\\u3000-\\u9FFF\\uAC00-\\uD7AF]/.test(t)) bad.push("Set " + set.id + " Q" + (i + 1));
    });
  });
}
ok("Tiada aksara CJK/Hangul yang tertinggal", bad.length === 0, bad.join(", "));

console.log("\\n" + (fail === 0 ? "SEMUA SEMAKAN LULUS" : fail + " SEMAKAN GAGAL"));
process.exit(fail === 0 ? 0 : 1);
`;

eval(svgSrc + "\n" + dataSrc + "\n" + checks);
