// ===========================================================================
// BANTUAN & KEBOLEHGUNAAN — penambahbaikan berdasarkan 10 Heuristik Nielsen
//
// Fail ini dimuatkan SEBELUM app.js. Ia menyediakan:
//   1. HELP_DATA      — formula, contoh berlangkah, petunjuk & kesilapan lazim
//                        bagi setiap topik (digunakan oleh panel formula,
//                        halaman Bantuan, pelajaran dan maklum balas jawapan)
//   2. STEP_RULES     — langkah penyelesaian mengikut jenis soalan, dan
//                        diagnoseAnswer() yang menerangkan langkah mana salah
//   3. Modal          — dialog yang sama untuk semua pengesahan
//   4. StartGuard     — peringatan "ulang kaji dahulu" sebelum cabaran
//   5. Progress       — kemajuan pelajar (localStorage)
//   6. pageToolbar()  — butang Kembali / Menu Topik / Cuba Semula / Bantuan
//                        yang sama kedudukan di setiap halaman
//   7. HelpDrawer     — panduan topik dalam dialog (tanpa keluar dari kuiz)
//   8. renderHelp()   — halaman Bantuan yang boleh dicari
//
// Semua fungsi di sini hanya merujuk DATA / TINGKATAN_DATA / App ketika
// dipanggil, jadi tidak mengapa fail ini dimuatkan sebelum app.js.
// ===========================================================================

// ---------------------------------------------------------------------------
// 1. HELP DATA — satu entri bagi setiap topik
// ---------------------------------------------------------------------------
const HELP_DATA = {
  ungkapan: {
    formulas: ["a(b + c) = ab + ac", "ax + bx = (a + b)x", "a(b − c) = ab − ac"],
    example: {
      q: "Kembangkan dan permudahkan 3(2x − 5) + 4x.",
      steps: [
        "Darab 3 dengan setiap sebutan dalam kurungan: 3 × 2x = 6x dan 3 × (−5) = −15.",
        "Tulis semula ungkapan: 6x − 15 + 4x.",
        "Gabungkan sebutan serupa: 6x + 4x = 10x.",
      ],
      ans: "10x − 15",
    },
    hints: [
      "Kenal pasti sebutan serupa (pemboleh ubah dan kuasa yang sama).",
      "Darab sebutan di luar kurungan dengan SETIAP sebutan di dalam kurungan.",
      "Tambah atau tolak pekali bagi sebutan serupa sahaja.",
    ],
    mistakes: [
      "Lupa mendarab sebutan kedua: 3(2x − 5) bukan 6x − 5.",
      "Menggabungkan sebutan tidak serupa: 2x + 3y bukan 5xy.",
    ],
  },
  persamaan_linear: {
    key: "ax + b = c  →  x = (c − b) ÷ a",
    formulas: ["ax + b = c  →  x = (c − b) ÷ a", "Operasi songsang:  + ↔ −   dan   × ↔ ÷"],
    example: {
      q: "Selesaikan 4x + 3 = 19.",
      steps: [
        "Tolak 3 daripada kedua-dua belah: 4x = 19 − 3 = 16.",
        "Bahagi kedua-dua belah dengan 4: x = 16 ÷ 4 = 4.",
        "Semak: 4(4) + 3 = 19 ✓",
      ],
      ans: "x = 4",
    },
    hints: [
      "Kumpulkan sebutan x di sebelah kiri dan nombor di sebelah kanan.",
      "Gunakan operasi songsang untuk memindahkan nombor.",
      "Semak jawapan dengan menggantikan nilai x ke dalam persamaan asal.",
    ],
    mistakes: [
      "Tidak menukar tanda ketika memindahkan sebutan: x + 4 = 10 memberi x = 10 − 4, bukan 10 + 4.",
      "Membahagi satu sebutan sahaja, bukan seluruh sisi persamaan.",
    ],
  },
  pemfaktoran: {
    formulas: [
      "ab + ac = a(b + c)",
      "a² − b² = (a + b)(a − b)",
      "x² + (p + q)x + pq = (x + p)(x + q)",
      "a/b ÷ c/d = a/b × d/c",
    ],
    example: {
      q: "Faktorkan x² − 5x + 6.",
      steps: [
        "Cari dua nombor yang hasil darabnya 6 dan hasil tambahnya −5.",
        "Nombor itu ialah −2 dan −3 kerana (−2) × (−3) = 6 dan (−2) + (−3) = −5.",
        "Tulis faktor: (x − 2)(x − 3).",
        "Semak: kembangkan (x − 2)(x − 3) = x² − 5x + 6 ✓",
      ],
      ans: "(x − 2)(x − 3)",
    },
    hints: [
      "Cari FSTB (faktor sepunya terbesar) bagi semua sebutan dahulu.",
      "Bagi x² + bx + c, cari dua nombor: darab = c, tambah = b.",
      "Kembangkan semula jawapan anda untuk menyemak.",
    ],
    mistakes: [
      "Tanda salah: x² − 5x + 6 bukan (x + 2)(x + 3).",
      "FSTB tidak dikeluarkan sepenuhnya: 6x + 9 = 3(2x + 3).",
    ],
  },
  rumus: {
    key: "A = ½bh  →  h = 2A/b",
    formulas: [
      "Perkara rumus: satu pemboleh ubah di sebelah kiri, pekali 1",
      "y = mx + c  →  x = (y − c)/m",
      "A = ½bh  →  h = 2A/b",
    ],
    example: {
      q: "Diberi A = ½bh, ungkapkan h sebagai perkara rumus.",
      steps: [
        "Darab kedua-dua belah dengan 2: 2A = bh.",
        "Bahagi kedua-dua belah dengan b: 2A ÷ b = h.",
        "Tulis h di sebelah kiri: h = 2A/b.",
      ],
      ans: "h = 2A/b",
    },
    hints: [
      "Kenal pasti pemboleh ubah yang perlu menjadi perkara rumus.",
      "Pindahkan sebutan lain dengan operasi songsang (+ ↔ −, × ↔ ÷).",
      "Pastikan pekali perkara rumus ialah 1.",
    ],
    mistakes: [
      "Tidak menukar operasi ketika memindahkan sebutan.",
      "Membahagi sebahagian sebutan sahaja.",
    ],
  },
  indeks: {
    formulas: ["aᵐ × aⁿ = aᵐ⁺ⁿ", "aᵐ ÷ aⁿ = aᵐ⁻ⁿ", "(aᵐ)ⁿ = aᵐⁿ", "a⁰ = 1   dan   a⁻ⁿ = 1/aⁿ"],
    example: {
      q: "Permudahkan 5² ÷ 5⁴.",
      steps: [
        "Asas adalah sama (5), jadi tolak indeks: 2 − 4 = −2.",
        "5² ÷ 5⁴ = 5⁻².",
        "Bentuk lain: 5⁻² = 1/5² = 1/25.",
      ],
      ans: "5⁻²",
    },
    hints: [
      "Pastikan asas adalah sama sebelum menggunakan hukum indeks.",
      "Darab → tambah indeks. Bahagi → tolak indeks. Kuasa bagi kuasa → darab indeks.",
      "Indeks negatif bermaksud salingan: a⁻ⁿ = 1/aⁿ.",
    ],
    mistakes: [
      "Mendarab indeks semasa pendaraban: a² × a³ = a⁵, bukan a⁶.",
      "Menganggap a⁰ = 0. Sebenarnya a⁰ = 1.",
    ],
  },
  linear: {
    formulas: ["y = mx + c", "m = (y₂ − y₁)/(x₂ − x₁)", "m = −(pintasan-y)/(pintasan-x)"],
    example: {
      q: "Cari kecerunan garis lurus yang melalui (1, 2) dan (3, 8).",
      steps: [
        "Kenal pasti: x₁ = 1, y₁ = 2, x₂ = 3, y₂ = 8.",
        "Gantikan ke dalam rumus: m = (8 − 2)/(3 − 1).",
        "Kira: m = 6 ÷ 2 = 3.",
      ],
      ans: "m = 3",
    },
    hints: [
      "Jadikan y perkara rumus supaya boleh dibandingkan dengan y = mx + c.",
      "Kecerunan m ialah pekali x.",
      "Pintasan-y ialah c, iaitu nilai y apabila x = 0.",
    ],
    mistakes: [
      "Susunan koordinat tidak sepadan: guna (y₂ − y₁) dengan (x₂ − x₁).",
      "Mengelirukan pintasan-y c dengan kecerunan m.",
    ],
  },
  fungsi: {
    formulas: [
      "f(x) = ax² + bx + c,   a ≠ 0",
      "(x − p)(x − q) = 0  →  x = p atau x = q",
      "Paksi simetri: x = −b/2a",
      "fg(x) = f(g(x))",
      "f⁻¹: tulis y = f(x), jadikan x perkara rumus",
    ],
    example: {
      q: "Selesaikan x² − 5x + 6 = 0.",
      steps: [
        "Faktorkan: (x − 2)(x − 3) = 0.",
        "Samakan setiap faktor dengan sifar: x − 2 = 0 atau x − 3 = 0.",
        "Punca: x = 2 atau x = 3.",
      ],
      ans: "x = 2 atau x = 3",
    },
    hints: [
      "Susun persamaan dalam bentuk am ax² + bx + c = 0.",
      "Faktorkan ungkapan kuadratik.",
      "Setiap faktor yang disamakan dengan sifar memberi satu punca.",
    ],
    mistakes: [
      "Tidak menyusun semula ke bentuk = 0 sebelum memfaktorkan.",
      "Untuk fg(x), mengira f dahulu. Sepatutnya g dahulu, kemudian f.",
    ],
  },
  quadratic: {
    formulas: [
      "f(x) = ax² + bx + c,   a ≠ 0",
      "a > 0: titik minimum   |   a < 0: titik maksimum",
      "Paksi simetri: x = −b/2a",
    ],
    example: {
      q: "Selesaikan x² − 5x + 6 = 0.",
      steps: [
        "Faktorkan: (x − 2)(x − 3) = 0.",
        "x − 2 = 0 atau x − 3 = 0.",
        "Punca: x = 2 atau x = 3.",
      ],
      ans: "x = 2 atau x = 3",
    },
    hints: [
      "Susun dalam bentuk ax² + bx + c = 0.",
      "Faktorkan, kemudian samakan setiap faktor dengan sifar.",
      "Nilai a menentukan bentuk graf: terbuka ke atas atau ke bawah.",
    ],
    mistakes: ["Lupa punca kedua.", "Tersalah membaca tanda a semasa menentukan bentuk graf."],
  },
  ketaksamaan: {
    key: "−2x > 6  →  x < −3",
    formulas: [
      "Selesaikan seperti persamaan linear",
      "Darab atau bahagi dengan nombor negatif → terbalikkan tanda",
      "≤ atau ≥ : garis penuh   |   < atau > : garis putus-putus",
    ],
    example: {
      q: "Selesaikan 3x − 6 > 9.",
      steps: [
        "Tambah 6 pada kedua-dua belah: 3x > 15.",
        "Bahagi dengan 3 (nombor positif, tanda kekal): x > 5.",
        "Semak dengan x = 6: 3(6) − 6 = 12 > 9 ✓",
      ],
      ans: "x > 5",
    },
    hints: [
      "Selesaikan langkah demi langkah seperti persamaan linear.",
      "Jika darab atau bahagi dengan nombor negatif, terbalikkan tanda ketaksamaan.",
      "Uji satu nilai untuk menyemak arah ketaksamaan.",
    ],
    mistakes: [
      "Lupa menterbalikkan tanda: −2x > 6 memberi x < −3, bukan x > −3.",
      "Mengelirukan garis penuh dengan garis putus-putus.",
    ],
  },
  ubahan: {
    key: "y = kx   |   y = k/x",
    formulas: ["Ubahan langsung: y ∝ x  →  y = kx", "Ubahan songsang: y ∝ 1/x  →  y = k/x", "Ubahan bergabung: z ∝ xy  →  z = kxy"],
    example: {
      q: "y berubah secara songsang dengan x. Jika y = 8 apabila x = 3, cari y apabila x = 6.",
      steps: [
        "Tulis hubungan: y = k/x.",
        "Cari k: k = xy = 8 × 3 = 24.",
        "Gantikan x = 6: y = 24 ÷ 6 = 4.",
      ],
      ans: "y = 4",
    },
    hints: [
      "Tulis hubungan dengan pemalar k.",
      "Cari k menggunakan pasangan nilai yang diberi.",
      "Gantikan k dan nilai baharu untuk mencari jawapan.",
    ],
    mistakes: ["Menggunakan y = kx bagi ubahan songsang.", "Tidak mencari nilai k dahulu."],
  },
  matriks: {
    key: "|A| = ad − bc",
    formulas: [
      "Peringkat matriks: baris × lajur",
      "A = [[a, b], [c, d]]  →  |A| = ad − bc",
      "A⁻¹ = 1/(ad − bc) × [[d, −b], [−c, a]]",
      "AI = IA = A",
    ],
    example: {
      q: "Cari penentu bagi matriks [[3, 1], [2, 4]].",
      steps: [
        "Kenal pasti: a = 3, b = 1, c = 2, d = 4.",
        "|A| = ad − bc = (3)(4) − (1)(2).",
        "|A| = 12 − 2 = 10.",
      ],
      ans: "10",
    },
    hints: [
      "Semak peringkat matriks sebelum menambah atau mendarab.",
      "Penentu matriks 2 × 2 ialah ad − bc.",
      "Pendaraban dua matriks: baris matriks pertama × lajur matriks kedua.",
    ],
    mistakes: ["Mengira penentu sebagai ad + bc.", "Mendarab dua matriks unsur demi unsur."],
  },
  system: {
    formulas: [
      "Penghapusan: samakan pekali, kemudian tambah atau tolak",
      "Penggantian: jadikan satu pemboleh ubah perkara rumus",
      "Kalkulator: MODE → EQN → 2 anu",
    ],
    example: {
      q: "Selesaikan x + y = 5 dan x − y = 1.",
      steps: [
        "Tambah kedua-dua persamaan: 2x = 6.",
        "Bahagi dengan 2: x = 3.",
        "Gantikan ke dalam x + y = 5: 3 + y = 5, maka y = 2.",
      ],
      ans: "x = 3, y = 2",
    },
    hints: [
      "Pilih kaedah: penghapusan atau penggantian.",
      "Hapuskan satu pemboleh ubah untuk mendapat satu persamaan.",
      "Gantikan nilai yang diperoleh untuk mencari pemboleh ubah kedua.",
    ],
    mistakes: ["Menambah apabila sepatutnya menolak persamaan.", "Lupa mencari pemboleh ubah kedua."],
  },
};

function helpFor(topic) {
  return HELP_DATA[topic] || HELP_DATA.ungkapan;
}

function tingkatanOf(topic) {
  return TINGKATAN_DATA.find(t => t.topics.includes(topic));
}

// Escape text before putting it inside an HTML attribute (search index)
function hxAttr(s) {
  return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

// ---------------------------------------------------------------------------
// 2. STEP RULES — langkah penyelesaian mengikut jenis soalan
//    `signStep` = indeks langkah yang biasanya salah jika hanya tanda (+/−)
//    jawapan pelajar yang berbeza.
// ---------------------------------------------------------------------------
const STEP_RULES = [
  {
    test: q => /^kembangkan/i.test(q),
    steps: [
      "Kenal pasti sebutan di luar kurungan.",
      "Darab sebutan itu dengan SETIAP sebutan di dalam kurungan.",
      "Semak tanda: (−) × (+) = (−) dan (−) × (−) = (+).",
      "Gabungkan sebutan serupa jika ada.",
    ],
    signStep: 2, calcStep: 1,
  },
  {
    test: q => /faktorkan/i.test(q) && /²\s*[−-]\s*\d+\s*\.?$/.test(q) && !/x\s*[+−-]\s*\d+\s*\.?$/.test(q.replace(/x²/, "")),
    steps: [
      "Kenal pasti bentuk beza kuasa dua: a² − b².",
      "Cari a dan b (punca kuasa dua setiap sebutan).",
      "Tulis faktor: (a − b)(a + b).",
    ],
    signStep: 2, calcStep: 1,
  },
  {
    test: q => /faktorkan/i.test(q) && /x²/.test(q) && /[+−-]\s*\d+\s*\.?$/.test(q),
    steps: [
      "Cari dua nombor yang hasil darabnya sama dengan sebutan pemalar.",
      "Pastikan hasil tambah dua nombor itu sama dengan pekali x.",
      "Tulis dalam bentuk (x + p)(x + q) dengan tanda yang betul.",
      "Semak dengan mengembangkan semula.",
    ],
    signStep: 2, calcStep: 0,
  },
  {
    test: q => /faktorkan/i.test(q),
    steps: [
      "Cari FSTB (faktor sepunya terbesar) bagi semua sebutan.",
      "Bahagikan setiap sebutan dengan FSTB.",
      "Tulis FSTB di luar kurungan dan baki di dalam.",
      "Semak: kembangkan semula untuk mendapat ungkapan asal.",
    ],
    signStep: 2, calcStep: 0,
  },
  {
    test: q => /[<>≤≥]/.test(q) && /selesaikan|cari/i.test(q),
    steps: [
      "Kumpulkan sebutan x di satu sisi dan nombor di sisi lain.",
      "Bahagi kedua-dua belah dengan pekali x.",
      "Jika darab atau bahagi dengan nombor negatif, terbalikkan tanda ketaksamaan.",
    ],
    signStep: 2, calcStep: 1, ineqStep: 2,
  },
  {
    test: q => /perkara rumus/i.test(q),
    steps: [
      "Kenal pasti pemboleh ubah yang perlu menjadi perkara rumus.",
      "Pindahkan sebutan lain menggunakan operasi songsang (+ ↔ −, × ↔ ÷).",
      "Pastikan perkara rumus berada di sebelah kiri dengan pekali 1.",
    ],
    signStep: 1, calcStep: 1,
  },
  {
    test: q => /x\s*\+\s*y\s*=/.test(q) && /,/.test(q),
    steps: [
      "Tambah atau tolak kedua-dua persamaan untuk menghapuskan satu pemboleh ubah.",
      "Selesaikan persamaan yang tinggal.",
      "Gantikan nilai itu ke dalam satu persamaan asal untuk mencari pemboleh ubah kedua.",
    ],
    signStep: 0, calcStep: 1,
  },
  {
    test: q => /songsang/i.test(q) && /berubah|ubahan/i.test(q),
    steps: ["Tulis hubungan y = k/x.", "Cari k = xy menggunakan nilai yang diberi.", "Gantikan k dan nilai x baharu: y = k/x."],
    signStep: 2, calcStep: 1,
  },
  {
    test: q => /berubah|ubahan|∝/i.test(q),
    steps: ["Tulis hubungan dengan pemalar k (contoh y = kx).", "Cari k menggunakan nilai yang diberi.", "Gantikan k dan nilai baharu untuk mencari jawapan."],
    signStep: 2, calcStep: 1,
  },
  {
    test: q => /penentu|matriks|\[\[/i.test(q),
    steps: ["Kenal pasti unsur a, b, c dan d.", "Gunakan |A| = ad − bc (atau operasi matriks yang diminta).", "Kira dengan teliti, jaga tanda negatif."],
    signStep: 2, calcStep: 1,
  },
  {
    test: q => /f⁻¹/.test(q),
    steps: ["Tulis y = f(x).", "Jadikan x perkara rumus.", "Tukar y kepada x untuk mendapat f⁻¹(x). Jika diminta nilai, gantikan nombor itu."],
    signStep: 1, calcStep: 1,
  },
  {
    test: q => /\bf[g(]|\bg\(/.test(q),
    steps: ["Tulis fungsi yang diberi.", "Untuk fg(x), kira g(x) dahulu, kemudian masukkan hasilnya ke dalam f.", "Gantikan nilai x dan kira dengan teliti."],
    signStep: 2, calcStep: 1,
  },
  {
    test: q => /kecerunan|cerun/i.test(q),
    steps: ["Jadikan y perkara rumus: y = mx + c.", "Kecerunan m ialah pekali x.", "Atau guna m = (y₂ − y₁)/(x₂ − x₁) jika diberi dua titik."],
    signStep: 1, calcStep: 1,
  },
  {
    test: q => /pintasan/i.test(q),
    steps: ["Pintasan-y: gantikan x = 0.", "Pintasan-x: gantikan y = 0.", "Selesaikan persamaan yang terhasil."],
    signStep: 2, calcStep: 2,
  },
  {
    test: q => /[⁰¹²³⁴⁵⁶⁷⁸⁹⁻ⁿᵐ]/.test(q) && /permudahkan|nilai|indeks|[×÷]/i.test(q),
    steps: [
      "Pastikan asas adalah sama.",
      "Darab → tambah indeks. Bahagi → tolak indeks. Kuasa bagi kuasa → darab indeks.",
      "Ingat: a⁰ = 1 dan a⁻ⁿ = 1/aⁿ.",
    ],
    signStep: 1, calcStep: 1,
  },
  {
    test: q => /punca/i.test(q),
    steps: ["Susun persamaan dalam bentuk ax² + bx + c = 0.", "Faktorkan ungkapan kuadratik.", "Samakan setiap faktor dengan sifar untuk mendapat punca."],
    signStep: 1, calcStep: 1,
  },
  {
    test: q => /=/.test(q) && /selesaikan|cari|x\s*=\s*\?/i.test(q),
    steps: [
      "Pindahkan pemalar ke sebelah kanan (tukar tanda: + ↔ −).",
      "Bahagi kedua-dua belah dengan pekali x.",
      "Semak dengan menggantikan nilai x ke dalam persamaan asal.",
    ],
    signStep: 0, calcStep: 1,
  },
];

// Langkah untuk satu soalan — guna peraturan yang sepadan, jika tiada guna
// petunjuk umum topik.
function stepsFor(qText, topic) {
  const rule = STEP_RULES.find(r => r.test(String(qText)));
  if (rule) return { steps: rule.steps, rule };
  const h = helpFor(topic);
  return { steps: h.hints, rule: { signStep: 1, calcStep: 1 } };
}

// Terangkan MENGAPA jawapan salah dan LANGKAH mana yang perlu disemak.
function diagnoseAnswer(q, chosenIdx, topic) {
  const chosen = String(q.opts[chosenIdx]);
  const correct = String(q.opts[q.ans]);
  const { steps, rule } = stepsFor(q.q, topic);
  const norm = s => s.replace(/\s+/g, "").replace(/−/g, "-");
  const a = norm(chosen), b = norm(correct);

  let stepIdx = rule.calcStep != null ? rule.calcStep : 1;
  let why = "Jawapan ini tidak memenuhi soalan. Semak semula pengiraan pada langkah di bawah.";

  if (a.replace(/[<>≤≥]/g, "?") === b.replace(/[<>≤≥]/g, "?") && a !== b) {
    stepIdx = rule.ineqStep != null ? rule.ineqStep : stepIdx;
    why = "Nilai anda betul, tetapi arah tanda ketaksamaan salah.";
  } else if (a.replace(/[+-]/g, "±") === b.replace(/[+-]/g, "±") && a !== b) {
    stepIdx = rule.signStep != null ? rule.signStep : stepIdx;
    why = "Nombor dan pemboleh ubah anda betul, tetapi ada tanda (+ atau −) yang salah.";
  } else if (/^-?\d+(\.\d+)?$/.test(a.replace(/^[a-z]=/i, "")) && /^-?\d+(\.\d+)?$/.test(b.replace(/^[a-z]=/i, ""))) {
    why = "Kaedah anda mungkin betul, tetapi nilai akhir tidak tepat. Semak semula pengiraan.";
  }
  stepIdx = Math.min(Math.max(0, stepIdx), steps.length - 1);
  return { steps, stepIdx, why };
}

// ---------------------------------------------------------------------------
// 3. MODAL — satu dialog untuk semua pengesahan (rupa & kedudukan butang
//    sentiasa sama: butang sekunder di kiri, butang utama di kanan).
// ---------------------------------------------------------------------------
const Modal = {
  _actions: [],
  _lastFocus: null,
  open({ icon = "", title, body, actions = [], wide = false }) {
    this.close(true);
    this._actions = actions;
    this._lastFocus = document.activeElement;
    const wrap = document.createElement("div");
    wrap.className = "hx-modal-overlay";
    wrap.id = "hxModal";
    wrap.innerHTML = `
      <div class="hx-modal ${wide ? "wide" : ""}" role="dialog" aria-modal="true" aria-labelledby="hxModalTitle">
        <button class="hx-modal-x" onclick="Modal.close()" aria-label="Tutup">✕</button>
        ${icon ? `<div class="hx-modal-icon">${icon}</div>` : ""}
        <h2 class="hx-modal-title" id="hxModalTitle">${title}</h2>
        <div class="hx-modal-body">${body}</div>
        ${actions.length ? `<div class="hx-modal-actions">
          ${actions.map((a, i) => `<button class="hx-btn ${a.primary ? "hx-btn-primary" : "hx-btn-secondary"}" onclick="Modal.run(${i})">${a.label}</button>`).join("")}
        </div>` : ""}
      </div>`;
    wrap.addEventListener("click", e => { if (e.target === wrap) Modal.close(); });
    document.body.appendChild(wrap);
    if (typeof applyFractionFormat === "function") applyFractionFormat(wrap);
    requestAnimationFrame(() => {
      wrap.classList.add("show");
      const primary = wrap.querySelector(".hx-btn-primary") || wrap.querySelector(".hx-modal-x");
      if (primary) primary.focus();
    });
  },
  run(i) {
    const a = this._actions[i];
    this.close();
    if (a && typeof a.onClick === "function") a.onClick();
  },
  close(instant) {
    const el = document.getElementById("hxModal");
    if (!el) return;
    el.id = "";
    if (instant) { el.remove(); return; }
    el.classList.remove("show");
    setTimeout(() => el.remove(), 180);
    if (this._lastFocus && this._lastFocus.focus) try { this._lastFocus.focus(); } catch (e) {}
  },
  isOpen() { return !!document.getElementById("hxModal"); },
};

document.addEventListener("keydown", e => {
  if (e.key === "Escape" && Modal.isOpen()) Modal.close();
});

// ---------------------------------------------------------------------------
// 4. START GUARD — peringatan sebelum latihan, kuiz, ujian atau permainan
// ---------------------------------------------------------------------------
// Two practice modes, 10 questions each:
//   objektif — multiple choice A–D (QUIZ_QUESTIONS in app.js)
//   pm       — penyelesaian masalah, typed answer (PM_QUESTIONS in latihan-pm.js)
const PRACTICE_MODES = {
  objektif: { label: "Soalan Objektif", icon: "🔘", desc: "10 soalan aneka pilihan dalam 5 minit. Pilih jawapan A, B, C atau D." },
  pm:       { label: "Penyelesaian Masalah", icon: "🧩", desc: "10 soalan cerita dalam 10 minit. Selesaikan dan taip jawapan anda." },
};

function normPracticeMode(m) {
  return m === "pm" ? "pm" : "objektif";
}
function getPracticeMode() {
  return normPracticeMode(localStorage.getItem("algebrahub_mode"));
}
function setPracticeMode(m) {
  m = normPracticeMode(m);
  localStorage.setItem("algebrahub_mode", m);
  document.querySelectorAll("[data-mode-btn]").forEach(b => {
    const on = b.getAttribute("data-mode-btn") === m;
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
  });
}

function modeSwitchHTML() {
  const cur = getPracticeMode();
  return `<div class="hx-mode-switch" role="group" aria-label="Pilih mod latihan">
    ${Object.entries(PRACTICE_MODES).map(([k, m]) => `
      <button type="button" class="hx-mode-btn ${cur === k ? "active" : ""}" data-mode-btn="${k}"
        aria-pressed="${cur === k}" onclick="setPracticeMode('${k}')">
        <span class="hx-mode-icon">${m.icon}</span>
        <span class="hx-mode-text"><strong>${m.label}</strong><small>${m.desc}</small></span>
      </button>`).join("")}
  </div>`;
}

const StartGuard = {
  // kind: 'quiz' | 'game' | 'ujian'. revise(): where "Ulang Kaji Dahulu" goes.
  ask({ kind, title, topic, onStart, revise, showModes }) {
    const d = topic && typeof DATA !== "undefined" ? DATA[topic] : null;
    Modal.open({
      icon: "📖",
      title: "Sebelum anda mula",
      body: `
        <p class="hx-remind-msg">Sila ulang kaji topik ini sebelum memulakan cabaran.</p>
        <div class="hx-remind-target">${title || (d ? d.title : "")}</div>
        ${showModes ? `<div class="hx-mini-label">Pilih mod</div>${modeSwitchHTML()}` : ""}`,
      actions: [
        { label: "📖 Ulang Kaji Dahulu", onClick: revise },
        { label: "Mula ▶", primary: true, onClick: onStart },
      ],
    });
  },
};

// Kuiz satu topik (dari halaman Latihan atau Pelajaran)
function askStartQuiz(topic) {
  StartGuard.ask({
    kind: "quiz",
    topic,
    showModes: true,
    title: `Kuiz: ${DATA[topic].title}`,
    onStart: () => startQuiz(topic, getPracticeMode()),
    revise: () => App.go("lesson", topic),
  });
}

// Permainan — permainan merangkumi pelbagai topik, jadi ulang kaji = Pelajaran
const GAME_STARTERS = {
  dragdrop:  { title: "Permainan: Seret & Lepas", run: () => { initDragDrop(); App.go("dragdrop"); } },
  wordmatch: { title: "Permainan: Padanan Kata", run: () => { initWordMatch(); App.go("wordmatch"); } },
  rocket:    { title: "Permainan: Misi Algebra Roket", run: () => { initRocketMenu(); App.go("rocket"); } },
  speedrace: { title: "Permainan: Lumba Laju Algebra", run: () => { initSpeedRaceMenu(); App.go("speedrace"); } },
};
function askStartGame(key) {
  const g = GAME_STARTERS[key];
  if (!g) return;
  StartGuard.ask({ kind: "game", title: g.title, onStart: g.run, revise: () => App.go("learning") });
}

// ---------------------------------------------------------------------------
// 5. PROGRESS — markah terbaik setiap topik + pelajaran yang telah dibaca
// ---------------------------------------------------------------------------
const MASTERY_PCT = 80;
const Progress = {
  key: "algebrahub_progress",
  data: (() => { try { return JSON.parse(localStorage.getItem("algebrahub_progress")) || {}; } catch (e) { return {}; } })(),
  save() { try { localStorage.setItem(this.key, JSON.stringify(this.data)); } catch (e) {} },
  topic(k) { return this.data[k] || { best: null, attempts: 0, lesson: false }; },
  recordQuiz(k, pct) {
    const t = this.topic(k);
    t.attempts = (t.attempts || 0) + 1;
    t.best = t.best == null ? pct : Math.max(t.best, pct);
    this.data[k] = t;
    this.save();
  },
  markLesson(k) {
    const t = this.topic(k);
    if (t.lesson) return;
    t.lesson = true;
    this.data[k] = t;
    this.save();
  },
  mastered(k) { const b = this.topic(k).best; return b != null && b >= MASTERY_PCT; },
  tingkatan(tData) {
    const total = tData.topics.length;
    const mastered = tData.topics.filter(k => this.mastered(k)).length;
    return { total, mastered };
  },
  overall() {
    const all = TINGKATAN_DATA.flatMap(t => t.topics);
    return { total: all.length, mastered: all.filter(k => this.mastered(k)).length };
  },
};

// Lencana kemajuan kecil untuk kad topik
function progressBadge(k) {
  const t = Progress.topic(k);
  if (t.best == null) return `<span class="hx-progress-badge none">Belum dicuba</span>`;
  const cls = t.best >= MASTERY_PCT ? "good" : t.best >= 50 ? "mid" : "low";
  return `<span class="hx-progress-badge ${cls}">${t.best >= MASTERY_PCT ? "✓ Dikuasai · " : ""}Terbaik ${t.best}%</span>`;
}

function progressBar(done, total, label) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return `<div class="hx-pbar" role="img" aria-label="${label || ""} ${done} daripada ${total}">
    <div class="hx-pbar-track"><div class="hx-pbar-fill" style="width:${pct}%"></div></div>
    <div class="hx-pbar-text">${label ? label + " " : ""}${done} daripada ${total}</div>
  </div>`;
}

// ---------------------------------------------------------------------------
// 6. PAGE TOOLBAR — label, ikon, warna dan kedudukan yang sama di setiap
//    halaman: [← Kembali] [▦ Menu Topik] [↻ Cuba Semula] ........ [? Bantuan]
// ---------------------------------------------------------------------------
const TB_ICONS = {
  back: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  menu: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  retry: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>',
  help: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.4-2.7 4"/><circle cx="12" cy="17.3" r="0.6" fill="currentColor"/></svg>',
};

// opts: { back, menu, retry, help } — each is an onclick JS string (or omitted)
function pageToolbar(opts) {
  const b = (cls, icon, label, js, title) => js
    ? `<button class="tb-btn ${cls}" onclick="${js}" title="${title}">${icon}<span>${label}</span></button>`
    : "";
  return `<div class="page-toolbar">
    ${b("tb-back", TB_ICONS.back, "Kembali", opts.back, "Kembali ke halaman sebelumnya")}
    ${b("tb-menu", TB_ICONS.menu, "Menu Topik", opts.menu, "Kembali ke senarai topik")}
    ${b("tb-retry", TB_ICONS.retry, opts.retryLabel || "Cuba Semula", opts.retry, "Mulakan semula dari awal")}
    <span class="tb-spacer"></span>
    ${b("tb-help", TB_ICONS.help, "Bantuan", opts.help, "Buka panduan untuk topik ini")}
  </div>`;
}

// ---------------------------------------------------------------------------
// Formula / contoh / langkah — blok kecil yang dikongsi
// ---------------------------------------------------------------------------
function formulaListHTML(topic) {
  return helpFor(topic).formulas.map(f => `<div class="hx-formula-line">${f}</div>`).join("");
}

function exampleHTML(topic, opts = {}) {
  const ex = helpFor(topic).example;
  return `<div class="hx-example">
    <div class="hx-example-q"><span class="hx-mini-label">Soalan</span>${ex.q}</div>
    <ol class="hx-steps">
      ${ex.steps.map((s, i) => `<li class="hx-step"><span class="hx-step-n">Langkah ${i + 1}</span><span class="hx-step-eq">${s}</span></li>`).join("")}
    </ol>
    <div class="hx-example-ans">Jawapan: <strong>${ex.ans}</strong></div>
  </div>`;
}

// ---------------------------------------------------------------------------
// 7. HELP DRAWER — panduan topik dalam dialog (kemajuan kuiz tidak hilang)
// ---------------------------------------------------------------------------
const HelpDrawer = {
  open(topic) {
    const d = DATA[topic];
    if (!d) { App.go("help"); return; }
    const h = helpFor(topic);
    const t = tingkatanOf(topic);
    Modal.open({
      icon: "❓",
      wide: true,
      title: `Bantuan: ${d.title}`,
      body: `
        <div class="hx-help-meta">${t ? t.banner + " · " : ""}${d.bab}</div>
        <section class="hx-help-sec">
          <h3>Formula</h3>
          <div class="hx-formula-box">${formulaListHTML(topic)}</div>
        </section>
        <section class="hx-help-sec">
          <h3>Cara menjawab</h3>
          <ol class="hx-plain-steps">${h.hints.map(x => `<li>${x}</li>`).join("")}</ol>
        </section>
        <section class="hx-help-sec">
          <h3>Contoh berlangkah</h3>
          ${exampleHTML(topic)}
        </section>
        <section class="hx-help-sec">
          <h3>Kesilapan lazim</h3>
          <ul class="hx-mistakes">${h.mistakes.map(x => `<li>${x}</li>`).join("")}</ul>
        </section>`,
      actions: [
        { label: "Buka Halaman Bantuan", onClick: () => App.go("help", topic) },
        { label: "Faham, teruskan", primary: true },
      ],
    });
  },
};

// ---------------------------------------------------------------------------
// HOME — formula penting (dipaparkan tebal di halaman utama)
// ---------------------------------------------------------------------------
function renderHomeFormulas() {
  const cards = TINGKATAN_DATA.map(t => {
    const rows = t.topics.map(k => `
      <button class="hf-row" onclick="App.go('lesson','${k}')" title="Buka pelajaran ${hxAttr(DATA[k].title)}">
        <span class="hf-topic">${DATA[k].title}</span>
        <strong class="hf-formula">${helpFor(k).key || helpFor(k).formulas[0]}</strong>
      </button>`).join("");
    return `<div class="hf-card">
      <div class="hf-badge tingkatan-page-badge ${t.colorClass}">${t.banner}</div>
      ${rows}
    </div>`;
  }).join("");
  const o = Progress.overall();
  return `
    <section class="home-formulas" aria-labelledby="hfTitle">
      <div class="hf-head">
        <h2 id="hfTitle">Formula Penting SPM</h2>
        <div class="hf-progress">${progressBar(o.mastered, o.total, "Topik dikuasai:")}</div>
      </div>
      <div class="hf-grid">${cards}</div>
      <div class="hf-foot">
        <button class="hx-btn hx-btn-secondary" onclick="App.go('help')">${TB_ICONS.help} Helaian formula penuh</button>
      </div>
    </section>`;
}

// ---------------------------------------------------------------------------
// 8. HELP PAGE — boleh dicari: panduan topik, helaian formula, contoh
// ---------------------------------------------------------------------------
const HELP_FAQ = [
  { q: "Apakah beza Soalan Objektif dan Penyelesaian Masalah?", a: "Soalan Objektif ialah 10 soalan aneka pilihan (A, B, C, D) dengan had masa 5 minit. Penyelesaian Masalah ialah 10 soalan cerita dengan had masa 10 minit; anda menyelesaikannya dan menaip jawapan dalam bentuk nombor. Pilih mod di halaman Latihan atau setiap kali memulakan kuiz." },
  { q: "Bagaimana jika jawapan saya salah?", a: "Sistem menerangkan langkah yang perlu disemak dan memberi petunjuk. Tekan Cuba Lagi untuk menjawab semula, atau Tunjuk Jawapan untuk melihat penyelesaian. Markah hanya diberi untuk jawapan betul pada cubaan pertama." },
  { q: "Bolehkah saya menukar jawapan sebelum menghantar kuiz?", a: "Gunakan nombor soalan di atas kad soalan untuk melompat ke mana-mana soalan. Sistem akan memberitahu bilangan soalan yang belum dijawab sebelum kuiz dihantar." },
  { q: "Bagaimanakah kemajuan saya dikira?", a: "Markah terbaik setiap topik disimpan dalam pelayar ini. Topik dianggap dikuasai apabila markah terbaik mencapai 80% atau lebih." },
  { q: "Butang apakah yang ada di bahagian atas setiap halaman?", a: "Kembali (halaman sebelumnya), Menu Topik (senarai topik), Cuba Semula (mula dari awal) dan Bantuan (panduan topik ini). Kedudukannya sama di setiap halaman." },
];

function renderHelp() {
  const focus = state.helpTopic || "";
  const filterChips = `
    <div class="hx-chips" role="group" aria-label="Tapis mengikut tingkatan">
      <button class="hx-chip active" data-help-filter="all" onclick="helpFilter('all')">Semua</button>
      ${TINGKATAN_DATA.map(t => `<button class="hx-chip" data-help-filter="${t.id}" onclick="helpFilter('${t.id}')">${t.banner}</button>`).join("")}
    </div>`;

  const guides = TINGKATAN_DATA.flatMap(t => t.topics.map(k => {
    const d = DATA[k], h = helpFor(k);
    const index = [d.title, d.bab, t.banner, d.intro, ...h.formulas, ...h.hints, ...h.mistakes, h.example.q].join(" ");
    return `
      <details class="hx-guide" id="help-${k}" data-search="${hxAttr(index.toLowerCase())}" data-ting="${t.id}" ${focus === k ? "open" : ""}>
        <summary>
          <span class="tingkatan-page-badge ${t.colorClass} hx-guide-badge">${t.banner}</span>
          <span class="hx-guide-title">${d.title}</span>
          <span class="hx-guide-bab">${d.bab}</span>
        </summary>
        <div class="hx-guide-body">
          <p class="hx-guide-intro">${d.intro}</p>
          <div class="hx-guide-cols">
            <div>
              <h3>Formula</h3>
              <div class="hx-formula-box">${formulaListHTML(k)}</div>
              <h3>Cara menjawab</h3>
              <ol class="hx-plain-steps">${h.hints.map(x => `<li>${x}</li>`).join("")}</ol>
              <h3>Kesilapan lazim</h3>
              <ul class="hx-mistakes">${h.mistakes.map(x => `<li>${x}</li>`).join("")}</ul>
            </div>
            <div>
              <h3>Contoh berlangkah</h3>
              ${exampleHTML(k)}
            </div>
          </div>
          <div class="hx-guide-actions">
            <button class="hx-btn hx-btn-secondary" onclick="App.go('lesson','${k}')">📖 Buka Pelajaran</button>
            <button class="hx-btn hx-btn-primary" onclick="askStartQuiz('${k}')">Berlatih Topik Ini ▶</button>
          </div>
        </div>
      </details>`;
  })).join("");

  const sheet = TINGKATAN_DATA.map(t => `
    <div class="hx-sheet-group" data-ting="${t.id}">
      <div class="tingkatan-page-badge ${t.colorClass}">${t.banner}</div>
      ${t.topics.map(k => `
        <div class="hx-sheet-item" data-search="${hxAttr((DATA[k].title + " " + t.banner + " " + helpFor(k).formulas.join(" ")).toLowerCase())}" data-ting="${t.id}">
          <div class="hx-sheet-topic">${DATA[k].title} <span>${DATA[k].bab}</span></div>
          ${formulaListHTML(k)}
        </div>`).join("")}
    </div>`).join("");

  const faq = HELP_FAQ.map(f => `
    <details class="hx-faq" data-search="${hxAttr((f.q + " " + f.a).toLowerCase())}">
      <summary>${f.q}</summary><p>${f.a}</p>
    </details>`).join("");

  return `
    <div class="help-page">
      ${pageToolbar({ back: "App.back()", menu: "App.go('learning')" })}
      <div class="section-heading">
        <h1>Pusat <span class="g">Bantuan</span></h1>
        <p>Cari panduan topik, formula dan contoh berlangkah.</p>
      </div>
      <div class="hx-search-wrap">
        <span class="hx-search-icon" aria-hidden="true">🔍</span>
        <input id="helpSearch" class="hx-search" type="search" placeholder="Cari topik atau formula, contoh: indeks, kecerunan, faktorkan"
          aria-label="Cari dalam bantuan" oninput="helpSearch(this.value)" value="">
      </div>
      ${filterChips}
      <div id="helpEmpty" class="hx-empty" hidden>Tiada hasil ditemui. Cuba perkataan lain, contohnya "rumus" atau "matriks".</div>

      <h2 class="hx-sec-title" data-sec="guides">Panduan Topik &amp; Contoh Berlangkah</h2>
      <div class="hx-guides">${guides}</div>

      <h2 class="hx-sec-title" data-sec="sheet">Helaian Formula</h2>
      <div class="hx-sheet">${sheet}</div>

      <h2 class="hx-sec-title" data-sec="faq">Soalan Lazim</h2>
      <div class="hx-faqs">${faq}</div>
    </div>`;
}

let _helpFilterTing = "all";
function helpFilter(id) {
  _helpFilterTing = id;
  document.querySelectorAll("[data-help-filter]").forEach(b => b.classList.toggle("active", b.getAttribute("data-help-filter") === id));
  helpSearch(document.getElementById("helpSearch")?.value || "");
}

function helpSearch(raw) {
  const words = String(raw || "").toLowerCase().trim().split(/\s+/).filter(Boolean);
  let shown = 0;
  document.querySelectorAll(".help-page [data-search]").forEach(el => {
    const text = el.getAttribute("data-search");
    const ting = el.getAttribute("data-ting");
    const okTing = _helpFilterTing === "all" || !ting || ting === _helpFilterTing;
    const okText = words.every(w => text.includes(w));
    const vis = okTing && okText;
    el.hidden = !vis;
    if (vis) shown++;
    if (vis && words.length && el.tagName === "DETAILS" && el.classList.contains("hx-guide")) el.open = true;
  });
  document.querySelectorAll(".hx-sheet-group").forEach(g => {
    g.hidden = !g.querySelector(".hx-sheet-item:not([hidden])");
  });
  // Hide section headings whose sections are empty
  [["guides", ".hx-guides [data-search]"], ["sheet", ".hx-sheet [data-search]"], ["faq", ".hx-faqs [data-search]"]].forEach(([sec, sel]) => {
    const h = document.querySelector(`.hx-sec-title[data-sec="${sec}"]`);
    if (h) h.hidden = ![...document.querySelectorAll(sel)].some(e => !e.hidden);
  });
  const empty = document.getElementById("helpEmpty");
  if (empty) empty.hidden = shown > 0;
}

function initHelpPage() {
  _helpFilterTing = "all";
  const k = state.helpTopic;
  if (k) {
    const el = document.getElementById("help-" + k);
    if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  }
}
