/**
 * AlgebraHub — vanilla JS single-page app.
 *
 * How this works (for learning purposes):
 *  - `state` holds the current "page" (view), the selected topic, and the
 *    selected tingkatan (form/year group).
 *  - `go(view, param)` updates state and calls `render()`.
 *  - `render()` looks at state.view and builds the right HTML, then drops
 *    it into the #app element.
 *  - Buttons use inline `onclick="App.go(...)"` so every click is traceable.
 */

// ---------------------------------------------------------------------------
// FRACTION FORMATTER — converts inline "a/b" text into proper stacked
// fractions. The CSS for `.frac` lives in styles.css.
//   "2A/b"            -> <span class="frac"><span class="num">2A</span><span class="den">b</span></span>
//   "(y − c)/x"       -> a fraction with paren-wrapped num/den
//   "((x+1)(x+2))"    -> grouped paren-wrapped num/den (depth 2)
// Multi-pass regex so nested parentheses match the deepest level first.
// ---------------------------------------------------------------------------
function fracFmt(text) {
  if (text == null) return text;
  let s = String(text);

  // ---- Mask URLs / file paths so we never slice them up ----
  // Replace them with invisible placeholders that contain no slash, run the
  // fraction passes, then restore them at the end.
  const MASK = [];
  const MASK_TOKEN = (i) => `\u0001URL${i}\u0001`;
  s = s.replace(
    /\bhttps?:\/\/[^\s)<>]+/gi,
    (m) => { MASK.push(m); return MASK_TOKEN(MASK.length - 1); }
  );
  s = s.replace(
    /\b[a-z0-9][a-z0-9_\-./]*\.(?:png|jpg|jpeg|svg|mp3|wav|gif|webp|css|js|html|json|ico|woff2?|ttf|otf)(?:\?[^\s)<>]*)?/gi,
    (m) => { MASK.push(m); return MASK_TOKEN(MASK.length - 1); }
  );

  // Pass 1: deeply nested parens on both sides  ((a)(b)) / ((c)(d))
  s = s.replace(
    /\(\(([^()]+)\)\)\s*\/\s*\(\(([^()]+)\)\)/g,
    (_, n, d) => `<span class="frac"><span class="num">(${n})</span><span class="den">(${d})</span></span>`
  );

  // Pass 1b: paren-wrapped fraction with slash INSIDE  (a/b)
  //   Lets us turn "(1/det)" into a stacked fraction instead of leaving it
  //   as the ambiguous "1/det" inside parens.
  s = s.replace(
    /\(([^()]+)\/([^()]+)\)/g,
    (m, n, d) => {
      if (/^(https?|ftp|file|data)$/i.test(n) || /^(https?|ftp|file|data)$/i.test(d)) return m;
      return `<span class="frac"><span class="num">${n}</span><span class="den">${d}</span></span>`;
    }
  );

  // Pass 2: single parens on BOTH sides  (a + b) / (c - d)
  s = s.replace(
    /\(([^()]+)\)\s*\/\s*\(([^()]+)\)/g,
    (_, n, d) => `<span class="frac"><span class="num">${n}</span><span class="den">${d}</span></span>`
  );

  // Pass 3: paren on one side only  (a + b) / c  or  c / (a + b)
  s = s.replace(
    /\(([^()]+)\)\s*\/\s*([A-Za-z0-9⁻⁰¹²³ⁿᵐⁱπ]+)\??\)?/g,
    (_, n, d) => `<span class="frac"><span class="num">${n}</span><span class="den">${d}</span></span>`
  );
  s = s.replace(
    /([A-Za-z0-9⁻⁰¹²³ⁿᵐⁱπ]+)\s*\/\s*\(([^()]+)\)/g,
    (_, n, d) => `<span class="frac"><span class="num">${n}</span><span class="den">${d}</span></span>`
  );

  // Pass 4: simple a/b with letters, digits, and Unicode math symbols.
  s = s.replace(
    /([A-Za-z][A-Za-z0-9⁻⁰¹²³ⁿᵐⁱπ₀-₉_\-]*|[0-9]+[A-Za-z0-9⁻⁰¹²³ⁿᵐⁱπ_\-]*)\s*\/\s*([A-Za-z0-9⁻⁰¹²³ⁿᵐⁱπ₀-₉][A-Za-z0-9⁻⁰¹²³ⁿᵐⁱπ₀-₉._\-]*)/g,
    (m, n, d) => {
      // Mask tokens like " URL0 " should never be converted
      if (m.includes('\u0001')) return m;
      return `<span class="frac"><span class="num">${n}</span><span class="den">${d}</span></span>`;
    }
  );

  // ---- Restore the masked URLs / paths ----
  s = s.replace(/\u0001URL(\d+)\u0001/g, (_, i) => MASK[parseInt(i, 10)]);

  return s;
}

// ---------------------------------------------------------------------------
// applyFractionFormat — walks every text node inside `root` and runs
// fracFmt() on it. After running, inner text like "2A/b" is replaced by
// <span class="frac"><span class="num">2A</span><span class="den">b</span></span>.
// We collect text nodes first so we can mutate the DOM safely.
// ---------------------------------------------------------------------------
function applyFractionFormat(root) {
  if (!root) return;
  const walker = document.createTreeWalker(
    root,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        const parent = node.parentNode;
        if (!parent) return NodeFilter.FILTER_REJECT;
        const tag = parent.nodeName;
        if (tag === 'SCRIPT' || tag === 'STYLE') return NodeFilter.FILTER_REJECT;
        // Skip text already inside a stacked fraction (defensive — fracFmt's
        // output has no slash, so this is a no-op in practice).
        if (parent.classList && (parent.classList.contains('num') || parent.classList.contains('den'))) {
          return NodeFilter.FILTER_REJECT;
        }
        // Skip anything explicitly marked "no-frac" — e.g. a date like
        // "26/10/2026" must never be turned into a stacked fraction.
        if (parent.nodeType === 1 && parent.closest && parent.closest('.no-frac')) {
          return NodeFilter.FILTER_REJECT;
        }
        if (!node.nodeValue || !node.nodeValue.includes('/')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    }
  );
  const targets = [];
  let n;
  while ((n = walker.nextNode())) targets.push(n);
  for (const node of targets) {
    const parent = node.parentNode;
    if (!parent) continue;
    const converted = fracFmt(node.nodeValue);
    if (converted === node.nodeValue) continue;
    const tmp = document.createElement('span');
    tmp.innerHTML = converted;
    while (tmp.firstChild) parent.insertBefore(tmp.firstChild, node);
    parent.removeChild(node);
  }
}

// ---------------------------------------------------------------------------
// DATA — one entry per topic, organised by Tingkatan below in TINGKATAN_DATA
// ---------------------------------------------------------------------------
const DATA = {
  ungkapan: {
    title: "Ungkapan Algebra",
    bab: "Bab 5",
    tag: "ax + b",
    intro:
      "Ungkapan algebra ialah gabungan nombor, pemboleh ubah (huruf) dan operasi matematik seperti tambah, tolak, darab dan bahagi. Ungkapan algebra digunakan untuk mewakili nilai yang tidak diketahui.",
    formula: "ax+bx=(a+b)x",
    concepts: [
      {
        n: "1",
        title: "Pemboleh Ubah, Pekali dan Pemalar",
        body: "Pemboleh ubah ialah huruf yang mewakili nilai, seperti x dan y. Pekali ialah nombor yang mendarab pemboleh ubah. Pemalar ialah nombor tanpa pemboleh ubah. Contoh: Dalam 3x+5, pekali ialah 3 dan pemalar ialah 5.",
      },
      {
        n: "2",
        title: "Sebutan Serupa dan Sebutan Tidak Serupa",
        body: "Sebutan serupa mempunyai pemboleh ubah dan kuasa yang sama. Contoh: 2x+4x=6x. Sebutan tidak serupa tidak boleh digabungkan, contohnya 2x+3y.",
      },
      {
        n: "3",
        title: "Operasi Asas Ungkapan Algebra",
        body: "Ungkapan algebra boleh ditambah, ditolak, didarab dan dibahagi mengikut peraturan matematik. Contoh: 5x-2x=3x dan 3(x+2)=3x+6.",
      },
    ],
    question: "Kembangkan 3(2x − 5).",
    opts: ["6x + 15", "6x − 15", "5x − 15", "6x − 8"],
    icon: "ax",
    iconClass: "blue-bg",
  },
  rumus: {
    title: "Rumus Algebra",
    bab: "Bab 3",
    tag: "S = ...",
    intro:
      "Rumus algebra ialah persamaan yang menghubungkan beberapa pemboleh ubah. Perkara rumus ialah pemboleh ubah yang bersendirian di satu sisi dengan pekali 1. Menukar perkara rumus bermaksud mengasingkan pemboleh ubah berbeza sebagai subjek baharu.",
    formula: "p= mx + c",
    concepts: [
      {
        n: "1",
        title: "Perkara Rumus",
        body: "Perkara rumus: hanya ada 1 pemboleh ubah di hadapan, pekalinya ialah 1. Contoh: dalam y = mx + c, y ialah perkara rumus.",
      },
      {
        n: "2",
        title: "Kaedah 'Pindah'",
        body: "Pindahkan semua sebutan lain menjauhi perkara rumus baharu. Apabila pindah kawasan, mesti tukar operasi: (+↔−) dan (×↔÷).",
      },
      {
        n: "3",
        title: "Menentukan Nilai Pemboleh Ubah",
        body: "Setelah mendapat rumus, gantikan nilai yang diberi untuk mendapat jawapan. Semak dengan gantikan semula ke rumus asal.",
      },
    ],
    question: "Diberi A = ½bh, ungkapkan h sebagai perkara rumus.",
    opts: ["h = A/2b", "h = 2A/b", "h = Ab/2", "h = 2b/A"],
    icon: "S=",
    iconClass: "blue-bg",
  },
  linear: {
    title: "Garis Lurus",
    bab: "Bab 9",
    tag: "y = mx + c",
    intro:
      "Garis lurus boleh diwakilkan pada satah Cartesan menggunakan persamaan yang menghubungkan koordinat x dan y.",
    formula: "y = mx + c  ,  m = (y₂ − y₁) / (x₂ − x₁)",
    concepts: [
      {
        n: "1",
        title: "Persamaan Garis Lurus",
        body: "Persamaan garis lurus boleh ditulis dalam bentuk y=mx+c, dengan m ialah kecerunan dan c ialah pintasan paksi-y",
      },
      {
        n: "2",
        title: "Kecerunan Garis Lurus",
        body: "Pintasan-y ialah nilai y apabila x = 0 — tempat garis memotong paksi-y. Pintasan-x ialah nilai x apabila y = 0 — tempat garis memotong paksi-x.",
      },
      {
        n: "3",
        title: "Melukis dan Mentafsir Graf Garis Lurus",
        body: "Gunakan beberapa pasangan koordinat yang memenuhi persamaan, plot titik pada satah Cartesan dan sambungkan titik menggunakan garis lurus.",
      },
    ],
    question: "Apakah kecerunan garis y = 4x − 7?",
    opts: ["−7", "4", "7", "−4"],
    icon: "📈",
    iconClass: "purple-bg",
  },
  ketaksamaan: {
    title: "Ketaksamaan Linear",
    bab: "Bab 6",
    tag: "a < x < b",
    intro:
      "Ketaksamaan linear menunjukkan julat nilai yang mungkin bagi pemboleh ubah. Diselesaikan dengan kaedah 'pindah'  sama seperti persamaan linear  tetapi ada 1 peraturan istimewa: tanda TERBALIK apabila darab atau bahagi dengan nombor NEGATIF.",
    formula: "ax + by ≤ c",
    concepts: [
      {
        n: "1",
        title: "Mewakilkan ketaksamaan Linear",
        body: "Ketaksamaan linear menggunakan simbol seperti &lt;, &gt;, ≤ dan ≥. Contoh: y ≤ 2x + 3.",
      },
      {
        n: "2",
        title: "Melukis Garis Sempadan dan Rantau",
        body: "Garis penuh digunakan bagi simbol ≤ atau ≥, manakala garis putus-putus digunakan bagi simbol &lt; atau &gt;. Lorek rantau yang memenuhi ketaksamaan.",
      },
      {
        n: "3",
        title: "Sistem Ketaksamaan Linear",
        body: "Sistem ketaksamaan linear menggabungkan dua atau lebih ketaksamaan. Rantau penyelesaian ialah kawasan yang memenuhi semua ketaksamaan tersebut.",
      },
    ],
    question: "Selesaikan 3x − 6 > 9.",
    opts: ["x > 1", "x > 5", "x > 3", "x < 5"],
    icon: "<>",
    iconClass: "green-bg",
  },
  indeks: {
    title: "Indeks",
    bab: "Bab 1",
    tag: "aᵐ × aⁿ",
    intro:
      "Indeks ialah cara ringkas untuk menulis pendaraban berulang bagi nombor yang sama. Indeks terdiri daripada asas dan kuasa.",
    formula: "aᵐ × aⁿ = aᵐ⁺ⁿ  |  aᵐ ÷ aⁿ = aᵐ⁻ⁿ  |  (aᵐ)ⁿ = aᵐⁿ",
    concepts: [
      {
        n: "1",
        title: "Asas dan Indeks",
        body: "Asas ialah nombor yang didarab berulang kali, manakala indeks menunjukkan bilangan pendaraban. Contoh: 2³=2×2×2=8.",
      },
      {
        n: "2",
        title: "Hukum Indeks",
        body: "a⁰ = 1 untuk semua a ≠ 0. a⁻ⁿ = 1/aⁿ — indeks negatif bermaksud songsang (pecahan). Contoh: 2⁻³ = 1/2³ = 1/8.",
      },
      {
        n: "3",
        title: "Indeks sifar dan Indeks Negatif",
        body: "a<sup>1/n</sup> = ⁿ√a (punca ke-n). a<sup>m/n</sup> = ⁿ√aᵐ. Contoh: 8<sup>2/3</sup> = ³√8² = ³√64 = 4. Indeks pecahan bermaksud punca dan kuasa.",
      },
    ],
    question: "Permudahkan 5² ÷ 5⁴.",
    opts: ["5⁶", "5⁻²", "5²", "25"],
    icon: "aⁿ",
    iconClass: "green-bg",
  },
  quadratic: {
    title: "Fungsi Kuadratik",
    bab: "Bab 1",
    tag: "ax² + bx + c",
    intro:
      "Fungsi kuadratik ialah f(x) = ax² + bx + c di mana a ≠ 0. Grafnya berbentuk parabola. Nilai a menentukan bentuk graf, nilai b menentukan kedudukan paksi simetri, dan nilai c menentukan pintasan-y.",
    formula: "f(x) = ax² + bx + c  ,  ax² + bx + c = 0",
    concepts: [
      {
        n: "1",
        title: "Bentuk Graf & Titik Pusingan",
        body: "a > 0: parabola terbuka ke ATAS, ada titik MINIMUM. a < 0: parabola terbuka ke BAWAH, ada titik MAKSIMUM. Nilai c ialah pintasan-y (titik persilangan dengan paksi-y).",
      },
      {
        n: "2",
        title: "Paksi Simetri",
        body: "Paksi simetri membelah parabola menjadi dua bahagian sama. Kedudukan paksi simetri ditentukan oleh nilai b. Titik pusingan (minimum/maksimum) terletak pada paksi simetri.",
      },
      {
        n: "3",
        title: "Mencari Punca (Penyelesaian)",
        body: "Punca ialah nilai x di mana f(x) = 0. Kaedah: (1) Pemfaktoran — cari dua nombor yang darab = c dan tambah = b. (2) Kalkulator: tekan MODE → EQN → DEGREE 2.",
      },
    ],
    question: "Berapa banyak punca nyata bagi x² − 5x + 6 = 0?",
    opts: ["0", "1", "2", "3"],
    icon: "⌣",
    iconClass: "gold-bg",
  },
  fungsi: {
    title: "Fungsi dan Persamaan Kuadratik dalam Satu Pemboleh Ubah",
    bab: "Bab 1",
    tag: "f(x), f⁻¹(x)",
    intro:
      "Fungsi dan persamaan kuadratik melibatkan ungkapan yang mempunyai kuasa tertinggi dua bagi pemboleh ubah. Graf fungsi kuadratik berbentuk parabola.",
    formula: "ax² + bx + c = 0",
    concepts: [
      {
        n: "1",
        title: "Bentuk Am Fungsi Kuadratik",
        body: "Bentuk am fungsi kuadratik ialah f(x)=ax² + bx + c, dengan a ≠ 0. Nilai a, b dan c ialah pemalar.",
      },
      {
        n: "2",
        title: "Graf Fungsi Kuadratik",
        body: "Graf fungsi kuadratik berbentuk parabola. Jika a>0, graf membuka ke atas. Jika a<0, graf membuka ke bawah.",
      },
      {
        n: "3",
        title: "Menyelesaikan Persamaan Kuadratik",
        body: "f⁻¹(x) membalikkan tindakan f. Cara cari: (1) Tulis y = f(x). (2) Ungkapkan x sebagai perkara rumus. (3) Tukar simbol x dan y. Semak: ff⁻¹(x) = x.",
      },
    ],
    question: "Diberi f(x) = x + 3, cari f⁻¹(x).",
    opts: ["x + 3", "x − 3", "3 − x", "3x"],
    icon: "f(x)",
    iconClass: "purple-bg",
  },
  system: {
    title: "Persamaan Linear Serentak",
    bab: "—",
    tag: "{ x , y }",
    intro:
      "Persamaan linear serentak ialah dua persamaan yang mempunyai dua pemboleh ubah (x dan y). Terdapat 3 kaedah penyelesaian: kaedah penghapusan, kaedah penggantian, dan kalkulator (EQN, Unknowns 2).",
    formula: "3 Kaedah: Penghapusan | Penggantian | Kalkulator EQN",
    concepts: [
      {
        n: "1",
        title: "Kaedah Penghapusan",
        body: "Darab salah satu persamaan supaya pekali satu pemboleh ubah menjadi sama. Kemudian tambah atau tolak kedua-dua persamaan untuk menghapuskan pemboleh ubah tersebut.",
      },
      {
        n: "2",
        title: "Kaedah Penggantian",
        body: "Pilih salah satu persamaan dan jadikannya perkara rumus untuk satu pemboleh ubah. Kemudian gantikan ke dalam persamaan yang satu lagi.",
      },
      {
        n: "3",
        title: "Kalkulator: EQN, Unknowns 2",
        body: "Tekan MODE → EQN → Unknowns? pilih 2. Masukkan nilai a₁, b₁, c₁ (baris pertama) dan a₂, b₂, c₂ (baris kedua). Kalkulator beri jawapan x dan y terus.",
      },
    ],
    question: "Selesaikan: x + y = 5, x − y = 1. Apakah nilai x?",
    opts: ["2", "3", "4", "5"],
    icon: "{ }",
    iconClass: "green-bg",
  },
  ubahan: {
    title: "Ubahan",
    bab: "Bab 1",
    tag: "y ∝ x",
    intro:
      "Ubahan menerangkan hubungan antara dua atau lebih kuantiti, iaitu bagaimana perubahan satu kuantiti mempengaruhi kuantiti yang lain.",
    formula: "y = kx  (ubahan langsung)  |  y = k/x  (ubahan songsang)",
    concepts: [
      {
        n: "1",
        title: "Ubahan Langsung",
        body: "y ∝ x → y = kx. Graf: garis lurus melalui asalan. Apabila x bertambah, y bertambah pada kadar yang sama. Cari k dengan menggantikan nilai y dan x yang diberi.",
      },
      {
        n: "2",
        title: "Ubahan Songsang",
        body: "y ∝ 1/x → y = k/x → xy = k (sentiasa). Apabila x bertambah, y berkurang. Graf: lengkung hiperbola. Cari k: k = xy.",
      },
      {
        n: "3",
        title: "Ubahan Tercantum & Bergabung",
        body: "Tercantum: y ∝ xⁿ → y = kxⁿ. Bergabung: melibatkan dua pemboleh ubah atau lebih. Contoh: z ∝ xy → z = kxy. Sentiasa cari k dahulu, kemudian selesaikan.",
      },
    ],
    question: "y berubah songsang dengan x. Jika y = 8 apabila x = 3, cari y apabila x = 6.",
    opts: ["16", "4", "24", "6"],
    icon: "∝",
    iconClass: "red-bg",
  },
  matriks: {
    title: "Matriks",
    bab: "Bab 2",
    tag: "[A][B]",
    intro:
      "Matriks ialah susunan nombor dalam baris dan lajur. Matriks digunakan untuk menyusun maklumat dan menyelesaikan masalah matematik dengan lebih sistematik.",
    formula: "AI = IA = A",
    concepts: [
      {
        n: "1",
        title: "Pengenalan kepada Matriks",
        body: "Matriks mempunyai baris dan lajur. Peringkat matriks ditulis sebagai bilangan baris × bilangan lajur.",
      },
      {
        n: "2",
        title: "Penambahan dan Penolakan Matriks",
        body: "Matriks boleh ditambah atau ditolak jika mempunyai peringkat yang sama. Operasi dilakukan terhadap unsur yang sepadan.",
      },
      {
        n: "3",
        title: "Pendaraban Matriks",
        body: "Pendaraban matriks dengan nombor melibatkan pendaraban setiap unsur dengan nombor tersebut. Pendaraban dua matriks pula memerlukan bilangan lajur matriks pertama sama dengan bilangan baris matriks kedua.",
      },
    ],
    question: "Cari penentu matriks [[3, 1], [2, 4]].",
    opts: ["12", "10", "14", "8"],
    icon: "[]",
    iconClass: "red-bg",
  },
  persamaan_linear: {
    title: "Persamaan Linear",
    bab: "Bab 6",
    tag: "ax = b",
    intro:
      "Persamaan linear ialah persamaan matematik yang mengandungi pemboleh ubah dengan kuasa tertinggi satu. Persamaan ini diselesaikan dengan mencari nilai pemboleh ubah yang menjadikan kedua-dua belah persamaan sama.",
    formula: "ax + b = c  →  x = (c − b) / a",
    concepts: [
      {
        n: "1",
        title: "Memahami Persamaan Linear",
        body: "Persamaan linear mempunyai tanda sama dengan (=) dan pemboleh ubah. Contoh: 2x+3=9. Matlamatnya ialah mencari nilai x yang memenuhi persamaan tersebut.",
      },
      {
        n: "2",
        title: "Menyelesaikan Persamaan Linear",
        body: "Gunakan operasi songsang untuk mencari nilai pemboleh ubah, contohnya x+4=10, maka x=10-4=6.",
      },
      {
        n: "3",
        title: "Menyelesaikan Persamaan dengan Operasi Darab dan Bahagi",
        body: "Asingkan pemboleh ubah menggunakan operasi songsang, contohnya 3x=12, maka x=12/3=4.",
      },
    ],
    question: "Selesaikan 4x + 3 = 19.",
    opts: ["x = 3", "x = 4", "x = 5", "x = 6"],
    icon: "ax=c",
    iconClass: "blue-bg",
  },
  pemfaktoran: {
    title: "Pemfaktoran & Pecahan Algebra",
    bab: "Bab 2",
    tag: "FST, 1/x",
    intro:
      "Pemfaktoran ialah proses mencari faktor ungkapan. Pecahan algebra pula menggunakan prinsip yang sama seperti pecahan nombor — keluar masuk faktor sepunya untuk mudahkan.",
    formula: "ab + ac = a(b + c)   |   (a/b) ÷ (c/d) = ad / bc",
    concepts: [
      {
        n: "1",
        title: "Faktor Sepunya Terbesar (FST)",
        body: "Cari nombor atau pemboleh ubah terbesar yang boleh membahagikan semua sebutan. Contoh: 6x² + 9x → FST = 3x. Faktorkan: 3x(2x + 3).",
      },
      {
        n: "2",
        title: "Pemfaktoran Kuadratik",
        body: "Untuk ax² + bx + c, cari dua nombor yang darab = ac dan tambah = b. Tulis semula, kemudian kumpulkan dan faktorkan. Contoh: x² − 7x + 12 = (x − 3)(x − 4).",
      },
      {
        n: "3",
        title: "Pecahan Algebra — Tambah & Tolak",
        body: "Cari LCM penyebut, darab untuk samakan, kemudian gabungkan pengangka. Contoh: 2/(x+1) + 3/(x+2) = [2(x+2) + 3(x+1)] / [(x+1)(x+2)].",
      },
    ],
    question: "Faktorkan x² − 5x + 6.",
    opts: ["(x − 1)(x − 6)", "(x − 2)(x − 3)", "(x + 2)(x + 3)", "(x − 3)(x + 2)"],
    icon: "FST",
    iconClass: "blue-bg",
  },
};

// ---------------------------------------------------------------------------
// TINGKATAN — maps each school year group to its list of topics
// ---------------------------------------------------------------------------
const TINGKATAN_DATA = [
  {
    id: "1",
    label: "Ungkapan Algebra & Persamaan Linear",
    subtitle: "Bab 5 & 6",
    banner: "Tingkatan 1",
    colorClass: "blue",
    topics: ["ungkapan", "persamaan_linear"],
  },
  {
    id: "2",
    label: "Pemfaktoran Algebra & Rumus Algebra",
    subtitle: "Bab 2 & 3",
    banner: "Tingkatan 2",
    colorClass: "blue",
    topics: ["pemfaktoran", "rumus"],
  },
  {
    id: "3",
    label: "Indeks & Garis Lurus",
    subtitle: "Bab 1 & 9",
    banner: "Tingkatan 3",
    colorClass: "green",
    topics: ["indeks", "linear"],
  },
  {
    id: "4",
    label: "Fungsi dan Persamaan Kuadratik & Ketaksamaan Linear",
    subtitle: "Bab 1 & 6",
    banner: "Tingkatan 4",
    colorClass: "purple",
    // Bab 1 = Fungsi & Persamaan Kuadratik (both `quadratic` & `fungsi`)
    // Bab 6 = Ketaksamaan Linear
    topics: [ "fungsi", "ketaksamaan"],
  },
  {
    id: "5",
    label: "Ubahan & Matriks",
    subtitle: "Bab 1 & 2",
    banner: "Tingkatan 5",
    colorClass: "red",
    topics: ["ubahan", "matriks"],
  },
];

// ---------------------------------------------------------------------------
// VIDEO DATA — fail video tempatan dalam folder "video/"
// (null = belum ada video untuk topik ini)
// ---------------------------------------------------------------------------
const VIDEO_DATA = {
  ungkapan:         "ungkapan algebra.mp4",
  persamaan_linear: "persamaan linear (1).mp4",
  pemfaktoran:      "Pemfaktoran dan Pecahan Algebra.mp4",
  rumus:            "rumus algebra.mp4",
  linear:           "garis lurus.mp4",
  ketaksamaan:      "Ketaksamaan Linear dalam Dua Pemboleh Ubah.mp4",
  indeks:           "indeks.mp4",
  quadratic:        "Fungsi & Persamaan Kuadratik dalam 1 Pemboleh Ubah.mp4",
  fungsi:           "Fungsi & Persamaan Kuadratik dalam 1 Pemboleh Ubah.mp4",
  system:           "persamaan linear (1).mp4",
  ubahan:           "ubahan.mp4",
  matriks:          "matriks.mp4",
};

// Membina URL fail video (nama fail di-encode supaya aksara seperti "&" dan
// ruang tidak rosak dalam atribut HTML)
function videoSrc(fileName) {
  return "video/" + encodeURIComponent(fileName);
}

// ---------------------------------------------------------------------------
// SOUND FX — Web Audio API synthesizer (no external files needed)
// ---------------------------------------------------------------------------
const SFX = (() => {
  let ctx = null;
  const getCtx = () => {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    return ctx;
  };
  return {
    correct() {
      const c = getCtx();
      const o = c.createOscillator();
      const g = c.createGain();
      o.connect(g); g.connect(c.destination);
      o.type = 'sine';
      o.frequency.setValueAtTime(523, c.currentTime);
      o.frequency.setValueAtTime(659, c.currentTime + 0.1);
      o.frequency.setValueAtTime(784, c.currentTime + 0.2);
      g.gain.setValueAtTime(0.35, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.5);
      o.start(c.currentTime); o.stop(c.currentTime + 0.5);
    },
    wrong() {
      const c = getCtx();
      const o = c.createOscillator();
      const g = c.createGain();
      o.connect(g); g.connect(c.destination);
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(200, c.currentTime);
      o.frequency.setValueAtTime(150, c.currentTime + 0.15);
      g.gain.setValueAtTime(0.25, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.4);
      o.start(c.currentTime); o.stop(c.currentTime + 0.4);
    },
    success() {
      const c = getCtx();
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, i) => {
        const o = c.createOscillator();
        const g = c.createGain();
        o.connect(g); g.connect(c.destination);
        o.type = 'sine';
        o.frequency.value = freq;
        const t = c.currentTime + i * 0.18;
        g.gain.setValueAtTime(0.35, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
        o.start(t); o.stop(t + 0.4);
      });
    }
  };
})();

// ---------------------------------------------------------------------------
// HOVER SOUND — bunyi ringan apabila mouse hovering atas BUTANG sahaja
// Navbar dikecualikan kerana ia berada di luar #app.
// ---------------------------------------------------------------------------
const HoverSound = (() => {
  const VOLUME = 1;
  let audio = null;
  let lastBtn = null;   // butang terakhir yang sudah berbunyi

  function getAudio() {
    if (!audio) {
      audio = document.getElementById("hover-audio");
      if (audio) audio.volume = VOLUME;
    }
    return audio;
  }

  function play() {
    const a = getAudio();
    if (!a) return;
    a.currentTime = 0;
    // Pelayar mungkin memblok bunyi sehingga pengguna klik sesuatu dahulu
    a.play().catch(() => {});
  }

  function init() {
    const app = document.getElementById("app");
    if (!app) return;

    // Delegasi peristiwa: SATU pendengar sahaja untuk semua butang —
    // termasuk butang yang dicipta semula setiap kali halaman dilukis.
    app.addEventListener("mouseover", (e) => {
      const btn = e.target.closest ? e.target.closest("button") : null;
      if (!btn || btn.disabled) { lastBtn = null; return; }
      if (btn === lastBtn) return;          // masih pada butang yang sama
      lastBtn = btn;
      play();
    });

    app.addEventListener("mouseout", (e) => {
      // Reset bila keluar dari butang, supaya masuk semula akan berbunyi
      const to = (e.relatedTarget && e.relatedTarget.closest)
        ? e.relatedTarget.closest("button") : null;
      if (to !== lastBtn) lastBtn = null;
    });
  }

  return { init, play };
})();

HoverSound.init();

// ---------------------------------------------------------------------------
// QUIZ DATA — extra questions per topic beyond what's in DATA.opts
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// QUIZ DATA — based on user's 10-page notes (2026)
// Page 1: Ungkapan Algebra + Kuasa Dua + Nisbah Kadaran
// Pages 2-10: full topic questions
// ---------------------------------------------------------------------------
const QUIZ_QUESTIONS = {
  // PAGE 1: Ungkapan Algebra (Bab 5)
  ungkapan: [
    { q: "Kembangkan 3(2x − 5).", opts: ["6x + 15","6x − 15","5x − 15","6x − 8"], ans: 1 },
    { q: "Kembangkan 4(x + 3).", opts: ["4x + 12","4x + 7","x + 12","4x + 3"], ans: 0 },
    { q: "Faktorkan 6x + 9.", opts: ["3(2x + 3)","2(3x + 4)","6(x + 9)","3(2x − 3)"], ans: 0 },
    { q: "Kembangkan 2(5x − 1).", opts: ["10x + 2","10x − 2","7x − 1","10x − 1"], ans: 1 },
    { q: "Faktorkan 8x + 12.", opts: ["4(2x + 3)","2(4x + 6)","8(x + 1)","4(2x − 3)"], ans: 0 },
    { q: "Kembangkan 5(2x + 3y).", opts: ["10x + 3y","10x + 15y","7x + 3y","10x − 15y"], ans: 1 },
    { q: "Faktorkan 12x − 18.", opts: ["6(2x − 3)","3(4x − 6)","4(3x − 4)","12(x − 2)"], ans: 0 },
    { q: "Kembangkan 3(4x + 2).", opts: ["12x + 6","7x + 2","12x + 2","12x − 6"], ans: 0 },
    { q: "Faktorkan 5x + 10.", opts: ["5(x + 2)","5(x + 10)","x(x + 10)","5(x − 2)"], ans: 0 },
    { q: "Kembangkan −2(3x + 4).", opts: ["−6x + 8","−6x − 8","6x − 8","−6x + 4"], ans: 1 },
    { q: "Faktorkan 6x² + 9x.", opts: ["3x(2x + 3)","3(2x² + 3x)","6x(x + 9)","x(6x + 9)"], ans: 0 },
    { q: "Kembangkan 7(2x − 3).", opts: ["14x − 21","14x + 21","9x − 21","14x − 3"], ans: 0 },
    { q: "Faktorkan 14x + 21.", opts: ["7(2x + 3)","7(2x − 3)","14(x + 21)","3(4x + 7)"], ans: 0 },
    { q: "Kembangkan x(x + 4).", opts: ["x² + 4x","x² + 4","2x + 4","x² + x + 4"], ans: 0 },
    { q: "Faktorkan x² + 7x + 12.", opts: ["(x+3)(x+4)","(x+2)(x+5)","(x+1)(x+12)","(x+6)(x+2)"], ans: 0 },
    { q: "Kembangkan 2x(x − 5).", opts: ["2x² − 10x","2x² + 10x","2x − 10x","x² − 10x"], ans: 0 },
    { q: "Faktorkan 4x + 8.", opts: ["4(x + 2)","2(2x + 4)","4(x + 8)","8(x + 1)"], ans: 0 },
    { q: "Kembangkan 3(2x + 5) − x.", opts: ["5x + 15","6x + 15","5x − 15","6x − 5"], ans: 0 },
  ],

  // PAGE 2: Persamaan Linear (Bab 6) — satu pemboleh ubah
  persamaan_linear: [
    { q: "Selesaikan: x − 8 = 2.", opts: ["x = 6","x = 10","x = −6","x = 16"], ans: 1 },
    { q: "Selesaikan: 5x + 3 = 18.", opts: ["x = 2","x = 3","x = 4","x = 5"], ans: 1 },
    { q: "Selesaikan: 3x − 2 = 5x.", opts: ["x = −1","x = 1","x = 2","x = −2"], ans: 0 },
    { q: "Selesaikan: 2(x + 3) = 10.", opts: ["x = 2","x = 4","x = 1","x = 5"], ans: 0 },
    { q: "Lily beli 5 pen RM y sebatang dan buku RM3. Jumlah RM7. Bentukkan.", opts: ["5y + 3 = 7","y + 3 = 7","5y = 7","5 + 3y = 7"], ans: 0 },
    { q: "Selesaikan: (5x + 8)/2 = 9.", opts: ["x = 2","x = 10","x = 1","x = 5"], ans: 0 },
    { q: "Selesaikan: 4x − 7 = 3x + 5.", opts: ["x = 12","x = −12","x = 2","x = 1"], ans: 0 },
    { q: "Selesaikan: 7 − 2x = 3.", opts: ["x = 2","x = −2","x = 5","x = −5"], ans: 0 },
    { q: "Selesaikan: 6x + 1 = 4x + 9.", opts: ["x = 4","x = 3","x = 2","x = 1"], ans: 0 },
    { q: "Selesaikan: x/3 + 2 = 7.", opts: ["x = 12","x = 15","x = 9","x = 6"], ans: 0 },
    { q: "Selesaikan: 5x = 35.", opts: ["x = 7","x = 5","x = 6","x = 8"], ans: 0 },
    { q: "Selesaikan: 8 − 3x = 2.", opts: ["x = 2","x = −2","x = 3","x = 1"], ans: 0 },
    { q: "Selesaikan: 2x + 4 = x − 3.", opts: ["x = −7","x = 7","x = −3","x = 3"], ans: 0 },
    { q: "Selesaikan: 3(x − 2) = 12.", opts: ["x = 6","x = 4","x = 2","x = 8"], ans: 0 },
    { q: "Selesaikan: 4x + 5 = 2x + 11.", opts: ["x = 3","x = 2","x = 4","x = 1"], ans: 0 },
    { q: "Suatu nombor ditolak dengan 8, bakinya 2. Bentukkan.", opts: ["x − 8 = 2","8 − x = 2","x + 8 = 2","x/8 = 2"], ans: 0 },
    { q: "Selesaikan: 2x − 3 = 5.", opts: ["x = 4","x = 3","x = 2","x = 1"], ans: 0 },
    { q: "Selesaikan: 9x − 2 = 7x + 4.", opts: ["x = 3","x = 2","x = 1","x = 4"], ans: 0 },
    { q: "Selesaikan: 3(x + 1) = 2(x + 4).", opts: ["x = 5","x = 3","x = 2","x = 1"], ans: 0 },
  ],

  // PAGE 2: Persamaan Linear Serentak
  system: [
    { q: "Selesaikan: x + y = 5, x − y = 1. Nilai x?", opts: ["2","3","4","5"], ans: 1 },
    { q: "Selesaikan: x − 3y = 7 dan 5x + 2y = 1. Nilai y?", opts: ["−2","2","−1","1"], ans: 0 },
    { q: "Selesaikan: 2x + y = 7 dan x − y = 2.", opts: ["x=3, y=1","x=2, y=3","x=1, y=5","x=4, y=−1"], ans: 0 },
    { q: "Kaedah ketiga selesaikan persamaan linear serentak?", opts: ["Kalkulator EQN","Pemfaktoran","Graf","Substitusi"], ans: 0 },
    { q: "Selesaikan: x + 2y = 6 dan 2x − y = 3.", opts: ["x=3, y=1.5","x=2, y=2","x=4, y=1","x=1, y=2"], ans: 0 },
    { q: "Sistem x + y = 5 dan 2x + 2y = 10 mempunyai...", opts: ["Infiniti penyelesaian","Satu penyelesaian","Tiada penyelesaian","Dua penyelesaian"], ans: 0 },
    { q: "Selesaikan: 3x + 4y = 16 dan x = 2y.", opts: ["x=4, y=2","x=6, y=3","x=2, y=4","x=8, y=1"], ans: 0 },
    { q: "Darab persamaan pertama dengan 5 untuk selesaikan: 2x − 3y = 7 dan 5x + 2y = 1.", opts: ["10x − 15y = 35","10x + 15y = 35","10x − 15y = −35","7x − 15y = 35"], ans: 0 },
    { q: "Kaedah penghapusan digunakan untuk...", opts: ["Hapuskan satu pemboleh ubah","Darab kedua-dua persamaan","Faktorkan persamaan","Lukis graf"], ans: 0 },
    { q: "Kaedah penggantian — langkah pertama...", opts: ["Jadikan satu pemboleh ubah perkara rumus","Darab kedua-dua persamaan","Tolak kedua-dua persamaan","Cari pintasan"], ans: 0 },
    { q: "Selesaikan: 4x + 3y = 17 dan x = 3.", opts: ["x=3, y=1.67","x=3, y=2","x=3, y=5","x=3, y=3"], ans: 0 },
    { q: "Jika x = 7 + 3y, gantikan ke 2x + y = 1. Nilai y?", opts: ["y = −2","y = 2","y = −1","y = 1"], ans: 0 },
    { q: "Selesaikan: x + y = 8 dan x − y = 4.", opts: ["x=6, y=2","x=5, y=3","x=4, y=4","x=7, y=1"], ans: 0 },
    { q: "Selesaikan: 3x + 2y = 12 dan x = 2.", opts: ["x=2, y=3","x=2, y=2","x=2, y=6","x=2, y=1"], ans: 0 },
    { q: "Kalkulator EQN Unknowns 2 — cara masukkan?", opts: ["MODE → EQN → Unknowns 2","MODE → CALC → 2","MODE → GRAPH → 2","SHIFT → SOLVE → 2"], ans: 0 },
  ],

  // PAGE 3: Pemfaktoran & Pecahan Algebra (Bab 2)
  pemfaktoran: [
    { q: "Faktorkan x² − 5x + 6.", opts: ["(x−2)(x−3)","(x−1)(x−6)","(x+2)(x+3)","(x−3)(x+2)"], ans: 0 },
    { q: "Faktorkan x² − 9.", opts: ["(x−3)(x+3)","(x−9)(x+1)","(x−3)²","(x+3)²"], ans: 0 },
    { q: "Faktorkan 2x² + 6x.", opts: ["2x(x+3)","x(2x+6)","2(x²+3x)","(2x+6)(x)"], ans: 0 },
    { q: "Faktorkan x² + 4x + 4.", opts: ["(x+2)²","(x+1)(x+4)","(x+2)(x−2)","(x+4)(x+1)"], ans: 0 },
    { q: "FST bagi 12x + 18.", opts: ["6","3","2","12"], ans: 0 },
    { q: "Faktorkan x² − 4x − 12.", opts: ["(x−6)(x+2)","(x−3)(x+4)","(x+6)(x−2)","(x−2)(x+6)"], ans: 0 },
    { q: "Faktorkan 3x² + 9x.", opts: ["3x(x+3)","3(x²+3x)","x(3x+9)","(3x+3)(x+3)"], ans: 0 },
    { q: "Faktorkan x² + 6x + 8.", opts: ["(x+2)(x+4)","(x+1)(x+8)","(x+3)(x+3)","(x+8)(x−1)"], ans: 0 },
    { q: "FST bagi 8x² − 12x.", opts: ["4x","4","2x","8"], ans: 0 },
    { q: "Faktorkan x² − 1.", opts: ["(x−1)(x+1)","(x−1)²","(x+1)²","(x−1)(x−1)"], ans: 0 },
    { q: "Faktorkan x² + 7x + 12.", opts: ["(x+3)(x+4)","(x+2)(x+5)","(x+1)(x+12)","(x+6)(x+2)"], ans: 0 },
    { q: "Faktorkan 18 + 24x (FSTB).", opts: ["6(3+4x)","3(6+8x)","12(1.5+2x)","2(9+12x)"], ans: 0 },
    { q: "Faktorkan 5x² − 80 (FSTB dulu).", opts: ["5(x²−16)","5(x−4)(x+4)","5(x−4)²","5x(x−16)"], ans: 0 },
    { q: "Faktorkan x² + 2x.", opts: ["x(x+2)","x(x−2)","(x+1)(x+1)","2(x+x²)"], ans: 0 },
    { q: "Faktorkan 25 − x².", opts: ["(5−x)(5+x)","(x−5)(x+5)","(5−x)²","(x−25)(x+1)"], ans: 0 },
    { q: "Kembangkan (3x + 2)².", opts: ["9x² + 12x + 4","6x² + 12x + 4","9x² + 4","3x² + 12x + 4"], ans: 0 },
    { q: "Kembangkan (x − 4)².", opts: ["x² − 8x + 16","x² − 8x − 16","x² − 4x + 16","x² − 16"], ans: 0 },
    { q: "Faktorkan x² + 8x + 15.", opts: ["(x+3)(x+5)","(x+1)(x+15)","(x+3)(x+3)","(x+8)(x+7)"], ans: 0 },
    { q: "FST bagi 6x² − 9x.", opts: ["3x","3","6x","9x"], ans: 0 },
    { q: "Kembangkan 4(3x − 5).", opts: ["12x − 20","12x + 20","7x − 5","12x − 5"], ans: 0 },
  ],

  // PAGE 3: Pecahan Algebra
  pecahan: [
    { q: "Permudahkan: 2/(x+1) + 3/(x+2)", opts: ["(5x+7)/((x+1)(x+2))","(5x+5)/((x+1)(x+2))","(2x+3)/((x+1)(x+2))","(5x+7)/(x²+3x+2)"], ans: 0 },
    { q: "Permudahkan: (7x+2)/(2x) − (x−5)/(2x)", opts: ["(6x+7)/(2x)","(6x−3)/(2x)","(8x−3)/(2x)","(6x+7)/(4x)"], ans: 0 },
    { q: "Permudahkan: (x²−9)/(x−3)", opts: ["x+3","x−3","x²−9","x"], ans: 0 },
    { q: "Darab: (x/2) × (4/x)", opts: ["2","x/2","4","2/x"], ans: 0 },
    { q: "Bahagi: (x²−4) ÷ (x−2)", opts: ["x+2","x−2","x²−4","x"], ans: 0 },
    { q: "Permudahkan: (3x+6)/3", opts: ["x+2","3x+2","x+6","3x+6"], ans: 0 },
    { q: "Faktorkan dan permudahkan: (x²−4)/(x+2)", opts: ["x−2","x+2","x²−4","x"], ans: 0 },
    { q: "Permudahkan: 4/(x+1) + 2/(x+1)", opts: ["6/(x+1)","6x+6","2/(x+1)","6x/(x+1)"], ans: 0 },
  ],

  // PAGE 4: Rumus Algebra (Bab 3)
  rumus: [
    { q: "Diberi A = ½bh, ungkapkan h sebagai perkara rumus.", opts: ["h = 2A/b","h = A/2b","h = Ab/2","h = 2b/A"], ans: 0 },
    { q: "Diberi y = mx + c, ungkapkan m sebagai perkara rumus.", opts: ["m = (y − c)/x","m = y − c/x","m = y/x − c","m = (y + c)/x"], ans: 0 },
    { q: "Diberi v = u + at, ungkapkan t sebagai perkara rumus.", opts: ["t = (v − u)/a","t = v + u − a","t = v/a − u","t = v − u + a"], ans: 0 },
    { q: "Diberi K = 2πr, ungkapkan r sebagai perkara rumus.", opts: ["r = K/2π","r = 2π/K","r = Kπ/2","r = 2K/π"], ans: 0 },
    { q: "Diberi P = 2(L + W), ungkapkan L sebagai perkara rumus.", opts: ["L = P/2 − W","L = P − 2W","L = P/(2W)","L = 2P − W"], ans: 0 },
    { q: "Diberi V = πr²h, ungkapkan h sebagai perkara rumus.", opts: ["h = V/πr²","h = πr²/V","h = Vπr²","h = V − πr²"], ans: 0 },
    { q: "Diberi E = mc², ungkapkan m sebagai perkara rumus.", opts: ["m = E/c²","m = c²/E","m = Ec²","m = E + c²"], ans: 0 },
    { q: "Diberi s = ut + ½at², ungkapkan a sebagai perkara rumus.", opts: ["a = 2(s − ut)/t²","a = s/t − u","a = 2s/t²","a = (s − u)/t"], ans: 0 },
    { q: "Diberi d = vt, ungkapkan v sebagai perkara rumus.", opts: ["v = d/t","v = dt","v = t/d","v = d + t"], ans: 0 },
    { q: "Diberi A = πr², ungkapkan r sebagai perkara rumus.", opts: ["r = √(A/π)","r = A/π","r = √Aπ","r = π/√A"], ans: 0 },
    { q: "Perkara rumus ialah pemboleh ubah yang...", opts: ["Hanya ada 1 di hadapan dengan pekali 1","Mempunyai pekali terbesar","Berada di penyebut","Mempunyai kuasa 2"], ans: 0 },
    { q: "Kaedah pindah: + ↔ − dan × ↔ ÷. Betul atau salah?", opts: ["Betul","Salah","Bergantung","Hanya × ↔ ÷"], ans: 0 },
    { q: "Rumus algebra menghubungkan...", opts: ["Beberapa pemboleh ubah","Hanya satu pemboleh ubah","Nombor sahaja","Tiada pemboleh ubah"], ans: 0 },
    { q: "Diberi K = 3a + 2b, ungkapkan a sebagai perkara rumus.", opts: ["a = (K − 2b)/3","a = K/3 − 2b","a = K − 2b/3","a = 3K − 2b"], ans: 0 },
    { q: "Diberi s = ut + ½at², cari s apabila u = 5, t = 2, a = 3.", opts: ["s = 16","s = 14","s = 10","s = 12"], ans: 0 },
    { q: "Diberi y = 7t − 5, cari y apabila t = 3.", opts: ["y = 16","y = 26","y = 7","y = 11"], ans: 0 },
    { q: "Diberi 3z = 4t + u, cari z apabila t = −1 dan u = −11.", opts: ["z = 2","z = −2","z = 1","z = −1"], ans: 0 },
    { q: "Kaedah pindah: apabila pindah kawasan, operasi bertukar.", opts: ["+ ↔ − dan × ↔ ÷","+ ↔ × dan − ↔ ÷","Semua tetap","Hanya + ↔ −"], ans: 0 },
  ],

  // PAGE 5: Indeks (Bab 1)
  indeks: [
    { q: "Nilai 2⁴.", opts: ["8","16","6","4"], ans: 1 },
    { q: "Permudahkan x⁶ × x².", opts: ["x⁸","x⁴","x¹²","x³"], ans: 0 },
    { q: "Permudahkan (x³)².", opts: ["x⁵","x⁶","x⁹","x¹"], ans: 1 },
    { q: "Nilai 3⁰.", opts: ["0","1","3","9"], ans: 1 },
    { q: "Permudahkan y⁷ ÷ y³.", opts: ["y⁴","y¹⁰","y²","y⁻⁴"], ans: 0 },
    { q: "Nilai 2⁻³.", opts: ["−8","1/8","8","−1/8"], ans: 1 },
    { q: "Permudahkan a² × a⁴ ÷ a³.", opts: ["a³","a⁵","a²","a⁴"], ans: 0 },
    { q: "Nilai 5¹.", opts: ["1","5","0","25"], ans: 1 },
    { q: "Permudahkan 10⁶ ÷ 10².", opts: ["10⁴","10³","10⁸","10⁻⁴"], ans: 0 },
    { q: "Permudahkan m⁵ × m.", opts: ["m⁶","m⁵","2m⁵","m⁴"], ans: 0 },
    { q: "Nilai 4².", opts: ["8","16","6","4"], ans: 1 },
    { q: "Permudahkan (p³)⁴.", opts: ["p⁷","p¹²","p⁸⁴","p³⁴"], ans: 1 },
    { q: "Nilai 7⁰.", opts: ["0","1","7","14"], ans: 1 },
    { q: "Permudahkan x⁸ ÷ x³.", opts: ["x⁵","x¹¹","x³","x⁻⁵"], ans: 0 },
    { q: "Nilai 3⁻².", opts: ["−9","1/9","9","−1/9"], ans: 1 },
    { q: "Permudahkan 5² × 5³.", opts: ["5⁵","5⁶","25⁵","5²⁺³"], ans: 0 },
    { q: "Nilai 10⁰ + 2³.", opts: ["9","11","8","10"], ans: 0 },
    { q: "Permudahkan (2x)³.", opts: ["8x³","6x³","2x³","8x"], ans: 0 },
    { q: "Nilai √144.", opts: ["11","12","13","14"], ans: 1 },
    { q: "Nilai 3³.", opts: ["9","27","6","12"], ans: 1 },
  ],

  // PAGE 6: Garis Lurus (Bab 9)
  linear: [
    { q: "Apakah kecerunan garis y = 4x − 7?", opts: ["−7","4","7","−4"], ans: 1 },
    { q: "Apakah pintasan-y bagi garis y = 3x + 5?", opts: ["3","5","−3","−5"], ans: 1 },
    { q: "Cari kecerunan garis melalui (1,2) dan (3,8).", opts: ["2","3","1","4"], ans: 1 },
    { q: "Garis y = 2x + c melalui (1,5). Cari c.", opts: ["3","2","5","1"], ans: 0 },
    { q: "Apakah kecerunan garis x = 7?", opts: ["0","1","7","tak terdefinisi"], ans: 3 },
    { q: "Garis selari dengan y = 3x + 1 mestilah mempunyai kecerunan...", opts: ["1","3","−3","0"], ans: 1 },
    { q: "Cari kecerunan garis melalui (−2,3) dan (2,11).", opts: ["2","1","4","3"], ans: 0 },
    { q: "Persamaan garis dengan kecerunan 2 dan pintasan-y −3.", opts: ["y = 2x − 3","y = −2x + 3","y = 3x − 2","y = 2x + 3"], ans: 0 },
    { q: "Kecerunan garis 2y = 6x + 4.", opts: ["2","3","6","4"], ans: 1 },
    { q: "Titik persilangan y = x + 1 dan y = 2x − 2.", opts: ["(3, 4)","(1, 2)","(2, 3)","(−3, −2)"], ans: 0 },
    { q: "Pintasan-y bagi garis 3x + 2y = 12.", opts: ["6","4","3","2"], ans: 0 },
    { q: "Kecerunan garis melalui (0,0) dan (5,15).", opts: ["3","5","1","2"], ans: 0 },
    { q: "Persamaan garis selari dengan y = −2x + 3 melalui (0,5).", opts: ["y = −2x + 5","y = −2x − 5","y = 2x + 5","y = −2x + 3"], ans: 0 },
    { q: "Jika dua garis selari, maka...", opts: ["m₁ = m₂","m₁ × m₂ = −1","m₁ + m₂ = 0","m₁ = −m₂"], ans: 0 },
    { q: "Cari pintasan-x bagi garis 2x + y = 8.", opts: ["4","2","8","−4"], ans: 0 },
    { q: "Graf y = mx + c, c ialah...", opts: ["Pintasan-y","Pintasan-x","Kecerunan","Titik asalan"], ans: 0 },
    { q: "Titik (2,5) pada garis y = 3x − 1?", opts: ["Betul","Salah","Bergantung","Tak tentu"], ans: 0 },
    { q: "Kecerunan garis mendatar.", opts: ["0","1","∞","−1"], ans: 0 },
    { q: "Cari m jika garis melalui (2,3) dan (4,7).", opts: ["2","1","4","3"], ans: 0 },
  ],

  // PAGE 7: Fungsi & Persamaan Kuadratik (Bab 1)
  quadratic: [
    { q: "Bentuk am fungsi kuadratik.", opts: ["f(x) = ax² + bx + c","f(x) = ax + b","f(x) = ax³ + bx","f(x) = a/x"], ans: 0 },
    { q: "Faktorkan x² − 5x + 6.", opts: ["(x−2)(x−3)","(x−1)(x−6)","(x+2)(x+3)","(x−3)(x+2)"], ans: 0 },
    { q: "Selesaikan x² = 9.", opts: ["x = 3","x = ±3","x = 9","x = ±9"], ans: 1 },
    { q: "Punca x² − 3x + 2 = 0.", opts: ["1, 2","1, −2","−1, 2","0, 2"], ans: 0 },
    { q: "Faktorkan x² + 5x + 6.", opts: ["(x+2)(x+3)","(x+1)(x+5)","(x−2)(x−3)","(x+6)(x−1)"], ans: 0 },
    { q: "Selesaikan x² − 4 = 0.", opts: ["x = 2","x = ±2","x = 4","x = ±4"], ans: 1 },
    { q: "Faktorkan 2x² + 5x + 3.", opts: ["(2x+3)(x+1)","(2x+1)(x+3)","(x+3)(2x+1)","(2x−1)(x−3)"], ans: 0 },
    { q: "Punca x² − 9 = 0.", opts: ["3","±3","9","±9"], ans: 1 },
    { q: "Faktorkan x² − 7x + 10.", opts: ["(x−2)(x−5)","(x−1)(x−10)","(x+2)(x+5)","(x−2)(x+5)"], ans: 0 },
    { q: "Selesaikan x² − x = 6.", opts: ["x = 3 atau x = −2","x = 2 atau x = −3","x = 6 atau x = −1","x = 1 atau x = 6"], ans: 0 },
    { q: "Jika a > 0, parabola terbuka ke...", opts: ["Atas","Bawah","Kiri","Kanan"], ans: 0 },
    { q: "Jika a < 0, parabola mempunyai...", opts: ["Titik maksimum","Titik minimum","Pintasan-x","Pintasan-y"], ans: 0 },
    { q: "Persamaan paksi simetri bagi x² + 4x + 3 = 0.", opts: ["x = −2","x = 2","x = −4","x = 4"], ans: 0 },
    { q: "Faktorkan x² + 6x + 8.", opts: ["(x+2)(x+4)","(x+1)(x+8)","(x+3)(x+3)","(x−2)(x−4)"], ans: 0 },
    { q: "Selesaikan x² + 4x + 3 = 0.", opts: ["x = −1 atau x = −3","x = 1 atau x = 3","x = −1 atau x = 3","x = 1 atau x = −3"], ans: 0 },
    { q: "Punca bagi x² − 4x + 4 = 0.", opts: ["x = 2 (punca sama)","x = 4","x = −2","tiada punca"], ans: 0 },
    { q: "Cari punca x² − 2x − 8 = 0.", opts: ["x = 4 atau x = −2","x = 2 atau x = −4","x = 8 atau x = −1","x = 1 atau x = −8"], ans: 0 },
    { q: "MODE → EQN → DEGREE 2 untuk...", opts: ["Persamaan kuadratik","Persamaan linear","3 pemboleh ubah","Matriks 2×2"], ans: 0 },
    { q: "Bentuk am persamaan kuadratik.", opts: ["ax² + bx + c = 0","ax + b = 0","ax³ + bx² + c = 0","ax² + bx = 0"], ans: 0 },
  ],

  // PAGE 8: Ketaksamaan Linear (Bab 6) — dua pemboleh ubah
  ketaksamaan: [
    { q: "Rantau > (lebih daripada) menggunakan garis...", opts: ["Sempang (putus-putus)","Padu","Lurus","Lengkung"], ans: 0 },
    { q: "Rantau ≥ (lebih daripada atau sama dengan) menggunakan garis...", opts: ["Padu (penuh)","Sempang (putus-putus)","Lengkung","Tiada garis"], ans: 0 },
    { q: "Titik (2,5) pada y > 2x + 1?", opts: ["5 > 5 ✓ (memuaskan)","5 < 5 ✗","5 = 5","Tak boleh tentukan"], ans: 0 },
    { q: "Titik (0,8) pada y < −3x + 6?", opts: ["8 < 6 ✓ (memuaskan)","8 > 6 ✗","8 = 6","Tak boleh tentukan"], ans: 0 },
    { q: "Ketaksamaan linear dalam 2 pemboleh ubahä¸€å®šæœ‰...", opts: ["2 pemboleh ubah","3 pemboleh ubah","Tiada pemboleh ubah","1 pemboleh ubah"], ans: 0 },
    { q: "Rantau besar > atau kecil <?", opts: ["Besar = > (lebih daripada)","Besar = < (kurang daripada)","Sama saja","Bergantung pada nilai"], ans: 0 },
    { q: "Titik (−1,9) pada y ≥ −3x + 6?", opts: ["9 ≥ 9 ✓ (memuaskan)","9 < 9 ✗","9 > 9 ✗","9 = 9"], ans: 0 },
    { q: "Rantau penyelesaian sistem ketaksamaan ialah...", opts: ["Titik yang memuaskan semua","Mana-mana titik","Hanya titik pada garis","Tiada titik"], ans: 0 },
    { q: "Jika titik pada garis penuh (padu), maka simbol...", opts: ["≥ atau ≤","> atau <","≠","Semua"], ans: 0 },
    { q: "Selesaikan: 3x + 2 < 11.", opts: ["x < 3","x < 5","x > 3","x ≤ 3"], ans: 0 },
    { q: "Selesaikan: 5x − 4 ≥ 11.", opts: ["x ≥ 3","x ≤ 3","x > 3","x < 3"], ans: 0 },
    { q: "Selesaikan: 4x + 1 > 9.", opts: ["x > 2","x < 2","x ≥ 2","x = 2"], ans: 0 },
    { q: "Nilai x yang memenuhi 2x < 6?", opts: ["x < 3","x < 6","x > 3","x = 3"], ans: 0 },
    { q: "Tanda inequality yang bermaksud \"lebih besar atau sama dengan\"?", opts: ["≥","≤","≠","<"], ans: 0 },
    { q: "Tanda inequality yang bermaksud \"kurang daripada atau sama dengan\"?", opts: ["≤","≥",">","<"], ans: 0 },
    { q: "Tanda inequality yang bermaksud \"tidak sama dengan\"?", opts: ["≠","=","<","≥"], ans: 0 },
    { q: "Nilai x yang memenuhi x ≤ 5 dan x > 1?", opts: ["1 < x ≤ 5","1 ≤ x < 5","x > 5","x < 1"], ans: 0 },
    { q: "Lorek rantau besar >: garis origo atau bukan?", opts: ["Jauh dari asalan","Dekati asalan","Mana-mana","Tiada lorekan"], ans: 0 },
  ],

  // PAGE 9: Ubahan (Bab 1)
  ubahan: [
    { q: "y berubah langsung dengan x (y ∝ x). Jika y = 12 apabila x = 4, cari k.", opts: ["3","48","4","8"], ans: 0 },
    { q: "y ∝ x. Jika y = 15 apabila x = 3, cari y apabila x = 7.", opts: ["35","30","21","25"], ans: 0 },
    { q: "y berubah songsang dengan x. Jika y = 8 apabila x = 3, cari y apabila x = 6.", opts: ["16","4","24","6"], ans: 1 },
    { q: "y ∝ 1/x. Jika y = 5 apabila x = 2, cari k.", opts: ["10","2.5","5","7"], ans: 0 },
    { q: "y berubah langsung dengan x². Jika y = 36 apabila x = 3, cari y apabila x = 2.", opts: ["16","12","24","8"], ans: 0 },
    { q: "z ∝ xy. Jika z = 12, x = 3, y = 4, cari k.", opts: ["1","2","3","4"], ans: 0 },
    { q: "y berubah songsang dengan x. Jika y = 3 apabila x = 4, cari y apabila x = 6.", opts: ["2","4.5","1.5","3"], ans: 0 },
    { q: "y ∝ x. Jika y = 8 apabila x = 2, cari y apabila x = 5.", opts: ["20","16","12","10"], ans: 0 },
    { q: "y berubah langsung dengan √x. Jika y = 6 apabila x = 9, cari y apabila x = 4.", opts: ["4","3","2","8"], ans: 0 },
    { q: "Pemalar ubahan songsang xy = k. Jika x = 2 dan y = 7, nilai k = ?", opts: ["14","3.5","9","5"], ans: 0 },
    { q: "Graf ubahan langsung berbentuk...", opts: ["Garis lurus melalui asalan","Lengkung hiperbola","Parabola","Garis mendatar"], ans: 0 },
    { q: "Graf ubahan songsang berbentuk...", opts: ["Lengkung hiperbola","Garis lurus","Parabola","Garis mendatar"], ans: 0 },
    { q: "Ubahan tercantum: y ∝ xⁿ, rumus ialah...", opts: ["y = kxⁿ","y = k/x","y = kx + c","y = x/k"], ans: 0 },
    { q: "Ubahan bergabung: z ∝ xy, rumus ialah...", opts: ["z = kxy","z = kx/y","z = x + y","z = xy/k"], ans: 0 },
    { q: "Cari k bagi y = kx. Jika y = 20 dan x = 4, k = ?", opts: ["5","4","20","0.2"], ans: 0 },
  ],

  // PAGE 10: Matriks (Bab 2)
  matriks: [
    { q: "Peringkat matriks [[1,2],[3,4],[5,6]].", opts: ["3×2","2×3","2×2","3×3"], ans: 0 },
    { q: "Cari penentu [[3, 1], [2, 4]].", opts: ["12","10","14","8"], ans: 1 },
    { q: "Cari penentu [[5, 2], [1, 4]].", opts: ["22","18","20","16"], ans: 0 },
    { q: "Matriks songsang wujud jika penentu...", opts: ["≠ 0","= 0","< 0","> 0"], ans: 0 },
    { q: "[[2,0],[0,3]] + [[1,0],[0,1]] = ?", opts: ["[[3,0],[0,4]]","[[1,0],[0,2]]","[[2,0],[0,3]]","[[3,0],[0,2]]"], ans: 0 },
    { q: "Cari penentu [[4, 3], [2, 1]].", opts: ["−2","2","10","−10"], ans: 0 },
    { q: "3 × [[2, 1], [4, 3]] = ?", opts: ["[[6,3],[12,9]]","[[5,4],[7,6]]","[[2,1],[4,3]]","[[6,1],[4,3]]"], ans: 0 },
    { q: "Penentu matriks 2×2 [[a,b],[c,d]] ialah...", opts: ["ad − bc","ad + bc","ab + cd","ac + bd"], ans: 0 },
    { q: "Jika det = 0, matriks songsang...", opts: ["Tidak wujud","Wujud","Sama dengan 0","Merge"], ans: 0 },
    { q: "Matriks identiti I mempunyai...", opts: ["Unsur 1 pada pepenjuru, 0 elsewhere","Semua 1","Semua 0","Simetri"], ans: 0 },
    { q: "Matriks A × songsang A⁻¹ = ?", opts: ["I (matriks identiti)","A","0","A²"], ans: 0 },
    { q: "Unsur a₂₂ dalam [[1,5],[8,4],[2,9]].", opts: ["4","9","2","8"], ans: 0 },
    { q: "A = B jika...", opts: ["Sama peringkat dan unsur sepadan sama","Mempunyai penentu sama","Kedua-duanya matriks 2×2","Mempunyai songsang"], ans: 0 },
    { q: "2 matriks boleh ditambah jika...", opts: ["Sama peringkat","Songsang antara satu sama lain","Determinan sama","Kuasa dua"], ans: 0 },
    { q: "Peringkat [[a,b],[c,d]].", opts: ["2×2","2×1","1×2","1×1"], ans: 0 },
    { q: "Cari penentu [[2, 4], [1, 3]].", opts: ["2","6","10","−2"], ans: 0 },
    { q: "Matriks segi empat sama mempunyai...", opts: ["Bil. baris = bil. lajur","Semua unsur sama","det = 1","Tiada songsang"], ans: 0 },
    { q: "A⁻¹ = (1/det A) × [[d, −b],[−c, a]] untuk [[3,1],[2,4]].", opts: ["1/10 × [[4,−1],[−2,3]]","1/10 × [[3,−1],[−2,4]]","1/10 × [[4,1],[2,3]]","1/12 × [[4,−1],[−2,3]]"], ans: 0 },
  ],

  // PAGE 1: Kuasa Dua & Kuasa Tiga Sempurna
  kuasa: [
    { q: "Kuasa dua sempurna: 1, 4, 9, 16, 25, ?", opts: ["36","35","32","49"], ans: 0 },
    { q: "Kuasa tiga sempurna: 1, 8, 27, 64, ?", opts: ["125","100","121","216"], ans: 0 },
    { q: "1² = ?", opts: ["1","2","0","−1"], ans: 0 },
    { q: "3² = ?", opts: ["9","6","12","3"], ans: 0 },
    { q: "4³ = ?", opts: ["64","12","43","48"], ans: 0 },
    { q: "5² = ?", opts: ["25","10","15","20"], ans: 0 },
    { q: "√144 = ?", opts: ["12","11","14","13"], ans: 0 },
    { q: "³√27 = ?", opts: ["3","9","6","2"], ans: 0 },
    { q: "2³ = ?", opts: ["8","6","12","4"], ans: 0 },
    { q: "6² = ?", opts: ["36","12","63","6"], ans: 0 },
    { q: "7² = ?", opts: ["49","14","42","7"], ans: 0 },
    { q: "3³ = ?", opts: ["27","9","6","12"], ans: 1 },
    { q: "Punca kuasa dua bagi 144.", opts: ["12","14","11","13"], ans: 0 },
    { q: "Punca kuasa tiga bagi 125.", opts: ["5","25","15","3"], ans: 0 },
    { q: "3² + 4² = ?", opts: ["25","7","12","49"], ans: 0 },
    { q: "Kuasa dua sempurna yang seterusnya selepas 36.", opts: ["49","45","48","50"], ans: 0 },
  ],

  // PAGE 1: Nisbah, Kadar dan Kadaran
  nisbah: [
    { q: "Nisbah x : y = 3 : 5 dan x = 9, cari y.", opts: ["15","5","10","3"], ans: 0 },
    { q: "Nisbah a : b = 2 : 3 dan jumlah a + b = 25, cari a.", opts: ["10","15","8","12"], ans: 0 },
    { q: "Kadar = nilai perubahan bagi setiap...", opts: ["1 unit","10 unit","100 unit","Perubahan itu sendiri"], ans: 0 },
    { q: "Jika nisbah 4 : 7 dan nilai pertama = 20, nilai kedua = ?", opts: ["35","28","14","7"], ans: 0 },
    { q: "Kadaran: a/b = c/d. Apakah bentuk silang?", opts: ["ad = bc","ac = bd","ab = cd","a + b = c + d"], ans: 0 },
    { q: "Nisbah 1 : 4 sama dengan 25% ?", opts: ["Betul","Salah","Bergantung","50%"], ans: 0 },
    { q: "Jika x : y = 3 : 4 dan x + y = 28, cari y.", opts: ["16","12","20","8"], ans: 0 },
    { q: "Perkadaran: a:b = c:d bermaksud...", opts: ["a/b = c/d","a×b = c×d","a + b = c + d","a − b = c − d"], ans: 0 },
    { q: "Nisbah perimeter : Jejari = ?, untuk bulatan.", opts: ["2π : 1","π : 1","1 : 2π","π : 2"], ans: 0 },
    { q: "Jika kadar = 60 km/j, maka dalam 2 jam perjalanan = ?", opts: ["120 km","30 km","62 km","58 km"], ans: 0 },
  ],

  // PAGE 4: Fungsi (bab 1 Ting 4)
  fungsi: [
    { q: "Diberi f(x) = x + 3, cari f⁻¹(x).", opts: ["x − 3","x + 3","3 − x","3x"], ans: 0 },
    { q: "Diberi f(x) = 2x − 1, cari f(3).", opts: ["5","7","4","6"], ans: 0 },
    { q: "fg(x) bermaksud...", opts: ["f(g(x))","f(x) + g(x)","f(x) × g(x)","f(x) − g(x)"], ans: 0 },
    { q: "Diberi f(x) = 3x + 2, cari f⁻¹(8).", opts: ["2","3","1","4"], ans: 0 },
    { q: "f⁻¹(x) dipanggil...", opts: ["Fungsi songsang","Fungsi darab","Fungsi tambah","Fungsi kuadratik"], ans: 0 },
    { q: "fg(2) jika f(x) = x + 1 dan g(x) = 3x.", opts: ["7","9","6","5"], ans: 0 },
    { q: "Diberi f(x) = 5x, nilai f⁻¹(25).", opts: ["5","25","125","1"], ans: 0 },
    { q: "ff⁻¹(x) sentiasa sama dengan...", opts: ["x","1","0","f(x)"], ans: 0 },
    { q: "Diberi g(x) = x², cari g(4).", opts: ["16","8","4","2"], ans: 0 },
    { q: "fg(3) jika f(x) = 2x dan g(x) = x + 4.", opts: ["14","10","12","8"], ans: 0 },
    { q: "Cari gubahan fg(x) jika f(x) = x + 2 dan g(x) = 3x.", opts: ["3x + 2","2x + 3","4x","x + 5"], ans: 0 },
    { q: "fg(x) = f(g(x)). Kira dalam urutan...", opts: ["g dulu, kemudian f","f dulu, kemudian g","Serentak","Mana-mana"], ans: 0 },
    { q: "f⁻¹(f(x)) = ?", opts: ["x","1","0","f(x)"], ans: 0 },
    { q: "Jika f(x) = 4x + 1, cari f(2).", opts: ["9","8","7","6"], ans: 0 },
    { q: "Diberi f(x) = x − 5, maka f⁻¹(x) = x + 5. Betul atau salah?", opts: ["Betul","Salah","Bergantung","Tak pasti"], ans: 0 },
  ],
};

// ---------------------------------------------------------------------------
// ROCKET MISSION — algebra question bank by difficulty
// ---------------------------------------------------------------------------
const ROCKET_QUESTIONS = {
  // Level 1 — Beginner Orbit: simplifying, like terms, basic substitution
  1: [
    { q: "3x + 2x = ?", opts: ["5x","6x","5","5x²"], ans: 0, exp: "3x dan 2x ialah sebutan serupa. Tambah pekali: 3+2=5. Jadi 5x." },
    { q: "4y − 2y = ?", opts: ["2y","6y","2","2y²"], ans: 0, exp: "4y tolak 2y = 2y (sebutan serupa)." },
    { q: "Ringkaskan 3a + 5 + 2a.", opts: ["5a + 5","10a","5a","3a + 7"], ans: 0, exp: "Kumpulkan sebutan serupa: 3a + 2a = 5a. Jadi 5a + 5." },
    { q: "7x − 3x = ?", opts: ["4x","10x","4","3x"], ans: 0, exp: "7x − 3x = 4x." },
    { q: "2 × 3x = ?", opts: ["6x","5x","6","3x"], ans: 0, exp: "2 × 3x = 6x." },
    { q: "x + x + x = ?", opts: ["3x","3","x³","1x"], ans: 0, exp: "x + x + x = 3x." },
    { q: "8y ÷ 2 = ?", opts: ["4y","6y","4","10y"], ans: 0, exp: "8y ÷ 2 = 4y." },
    { q: "Jika x = 4, cari 2x.", opts: ["8","6","2","4"], ans: 0, exp: "2x = 2 × 4 = 8." },
    { q: "Jika y = 5, cari 3y − 4.", opts: ["11","15","19","8"], ans: 0, exp: "3y − 4 = 3(5) − 4 = 15 − 4 = 11." },
    { q: "5x + x = ?", opts: ["6x","5x²","5","4x"], ans: 0, exp: "5x + x = 6x." },
    { q: "Ringkaskan 4m + 3n − m.", opts: ["3m + 3n","5m + 3n","6mn","4m + 2n"], ans: 0, exp: "4m − m = 3m. Sebutan 3n tiada sebutan serupa. Jadi 3m + 3n." },
    { q: "4 × 2x = ?", opts: ["8x","6x","8","2x"], ans: 0, exp: "4 × 2x = 8x." },
    { q: "7y − y = ?", opts: ["6y","8y","7","6"], ans: 0, exp: "7y − y = 6y." },
    { q: "Jika a = 3, cari 2a + 1.", opts: ["7","8","6","9"], ans: 0, exp: "2a + 1 = 2(3) + 1 = 6 + 1 = 7." },
    { q: "10x ÷ 5 = ?", opts: ["2x","5x","2","15x"], ans: 0, exp: "10x ÷ 5 = 2x." },
  ],
  // Level 2 — Planet Explorer: linear equations, expanding brackets
  2: [
    { q: "2x + 4 = 10. Cari x.", opts: ["3","2","5","4"], ans: 0, exp: "2x + 4 = 10 → 2x = 6 → x = 3." },
    { q: "Kembangkan 3(x + 2).", opts: ["3x + 6","3x + 2","3x − 6","x + 6"], ans: 0, exp: "3(x + 2) = 3x + 6 (darab setiap sebutan)." },
    { q: "x + 5 = 12. Cari x.", opts: ["7","17","6","5"], ans: 0, exp: "x + 5 = 12 → x = 12 − 5 = 7." },
    { q: "Kembangkan 2(3x − 4).", opts: ["6x − 8","6x + 8","5x − 4","6x − 4"], ans: 0, exp: "2(3x − 4) = 6x − 8." },
    { q: "5x − 3 = 22. Cari x.", opts: ["5","25","4","6"], ans: 0, exp: "5x − 3 = 22 → 5x = 25 → x = 5." },
    { q: "Faktorkan 6x + 9.", opts: ["3(2x+3)","3(2x−3)","6(x+9)","2(3x+4)"], ans: 0, exp: "FST = 3. Jadi 6x + 9 = 3(2x + 3)." },
    { q: "3(x − 1) = 12. Cari x.", opts: ["5","4","3","6"], ans: 0, exp: "3(x − 1) = 12 → x − 1 = 4 → x = 5." },
    { q: "4x + 6 = 30. Cari x.", opts: ["6","7","5","8"], ans: 0, exp: "4x + 6 = 30 → 4x = 24 → x = 6." },
    { q: "Kembangkan −2(x + 3).", opts: ["−2x − 6","−2x + 6","2x − 6","−2x + 3"], ans: 0, exp: "−2(x + 3) = −2x − 6." },
    { q: "x − 7 = 3. Cari x.", opts: ["10","4","−4","7"], ans: 0, exp: "x − 7 = 3 → x = 3 + 7 = 10." },
    { q: "Faktorkan 8x + 12.", opts: ["4(2x+3)","2(4x+6)","8(x+1)","4(2x−3)"], ans: 0, exp: "FST = 4. Jadi 8x + 12 = 4(2x + 3)." },
    { q: "2x + 8 = 20. Cari x.", opts: ["6","10","5","4"], ans: 0, exp: "2x + 8 = 20 → 2x = 12 → x = 6." },
    { q: "Kembangkan 5(2x − 1).", opts: ["10x − 5","10x + 5","7x − 1","10x − 1"], ans: 0, exp: "5(2x − 1) = 10x − 5." },
    { q: "3x = 15. Cari x.", opts: ["5","18","3","12"], ans: 0, exp: "3x = 15 → x = 15 ÷ 3 = 5." },
    { q: "x/3 = 4. Cari x.", opts: ["12","7","3","1/3"], ans: 0, exp: "x/3 = 4 → x = 4 × 3 = 12." },
  ],
  // Level 3 — Galactic Challenge: harder equations, factorisation, fractions
  3: [
    { q: "2(x + 3) = 18. Cari x.", opts: ["6","7","5","9"], ans: 0, exp: "2(x+3)=18 → x+3=9 → x=6." },
    { q: "Faktorkan x² − 9.", opts: ["(x−3)(x+3)","(x−9)(x+1)","(x−3)²","(x+3)²"], ans: 0, exp: "x² − 9 = (x−3)(x+3) — beza kuasa dua." },
    { q: "3x + 7 = 22. Cari x.", opts: ["5","15","6","4"], ans: 0, exp: "3x + 7 = 22 → 3x = 15 → x = 5." },
    { q: "Faktorkan x² + 5x + 6.", opts: ["(x+2)(x+3)","(x+1)(x+5)","(x−2)(x−3)","(x+6)(x−1)"], ans: 0, exp: "x²+5x+6: dua nombor darab=6, tambah=5 → (x+2)(x+3)." },
    { q: "(2x + 4)/2 = 7. Cari x.", opts: ["5","3","7","2"], ans: 0, exp: "(2x+4)/2=7 → 2x+4=14 → 2x=10 → x=5." },
    { q: "Faktorkan x² − 4x − 12.", opts: ["(x−6)(x+2)","(x−3)(x+4)","(x+6)(x−2)","(x−2)(x+6)"], ans: 0, exp: "x²−4x−12: dua nombor darab=−12, tambah=−4 → (x−6)(x+2)." },
    { q: "4x − 3 = 2x + 9. Cari x.", opts: ["6","4","5","3"], ans: 0, exp: "4x−3=2x+9 → 2x=12 → x=6." },
    { q: "Faktorkan 2x² + 6x.", opts: ["2x(x+3)","2(x²+3x)","x(2x+6)","(2x+3)(x+2)"], ans: 0, exp: "FST = 2x. Jadi 2x²+6x = 2x(x+3)." },
    { q: "5(x − 2) = 3x + 10. Cari x.", opts: ["10","5","8","6"], ans: 0, exp: "5x−10=3x+10 → 2x=20 → x=10." },
    { q: "Faktorkan x² + 7x + 12.", opts: ["(x+3)(x+4)","(x+2)(x+5)","(x+1)(x+12)","(x+6)(x+2)"], ans: 0, exp: "x²+7x+12: dua nombor darab=12, tambah=7 → (x+3)(x+4)." },
    { q: "3(x + 4) = 2(x + 8). Cari x.", opts: ["4","8","2","6"], ans: 0, exp: "3x+12=2x+16 → x=4." },
    { q: "Faktorkan 12x² − 8x.", opts: ["4x(3x−2)","4(3x²−2x)","2x(6x−4)","8x(x−1)"], ans: 0, exp: "FST = 4x. Jadi 12x²−8x = 4x(3x−2)." },
    { q: "(x+3)/2 = 5. Cari x.", opts: ["7","10","3","5"], ans: 0, exp: "(x+3)/2=5 → x+3=10 → x=7." },
    { q: "Faktorkan x² − 25.", opts: ["(x−5)(x+5)","(x−25)(x+1)","(x−5)²","(x+5)²"], ans: 0, exp: "x²−25 = (x−5)(x+5) — beza kuasa dua." },
    { q: "4x + 1 = 3x + 8. Cari x.", opts: ["7","3","5","4"], ans: 0, exp: "4x+1=3x+8 → x=7." },
  ],
};

// Nama misi untuk Misi Algebra Roket (used by the menu and the HUD)
const ROCKET_MISSION_NAMES = ['Orbit Pemula', 'Peneroka Planet', 'Cabaran Galaktik'];

// ---------------------------------------------------------------------------
// SPEED RACE — algebra question bank
// ---------------------------------------------------------------------------
const RACE_QUESTIONS = [
  // Easy
  { q: "3x + 2x = ?", opts: ["5x","6x","5","5x²"], ans: 0, exp: "Tambah pekali: 3+2=5. Jadi 5x." },
  { q: "4y − 2y = ?", opts: ["2y","6y","2","2y²"], ans: 0, exp: "4y − 2y = 2y." },
  { q: "2 × 4x = ?", opts: ["8x","6x","8","2x"], ans: 0, exp: "2 × 4x = 8x." },
  { q: "Jika x = 5, cari 2x.", opts: ["10","7","12","6"], ans: 0, exp: "2x = 2 × 5 = 10." },
  { q: "9 − 4 = ?", opts: ["5","13","36","2"], ans: 0, exp: "9 − 4 = 5." },
  { q: "x + x = ?", opts: ["2x","x²","2","x"], ans: 0, exp: "x + x = 2x." },
  { q: "8 ÷ 2 = ?", opts: ["4","10","16","6"], ans: 0, exp: "8 ÷ 2 = 4." },
  { q: "3 × 3 = ?", opts: ["9","6","27","12"], ans: 0, exp: "3 × 3 = 9." },
  // Medium
  { q: "2x + 4 = 10. x = ?", opts: ["3","5","7","2"], ans: 0, exp: "2x+4=10 → 2x=6 → x=3." },
  { q: "3(x + 2) = ?", opts: ["3x+6","3x+2","x+6","3x−6"], ans: 0, exp: "3(x+2) = 3x+6." },
  { q: "x + 7 = 15. x = ?", opts: ["8","22","6","7"], ans: 0, exp: "x+7=15 → x=8." },
  { q: "5x − 3 = 22. x = ?", opts: ["5","19","4","25"], ans: 0, exp: "5x−3=22 → 5x=25 → x=5." },
  { q: "Faktorkan 6x + 9.", opts: ["3(2x+3)","3(2x−3)","6(x+9)","2(3x+4)"], ans: 0, exp: "FST=3 → 3(2x+3)." },
  { q: "3(x − 1) = 12. x = ?", opts: ["5","4","3","13"], ans: 0, exp: "3(x−1)=12 → x−1=4 → x=5." },
  { q: "4x + 6 = 30. x = ?", opts: ["6","7","5","36"], ans: 0, exp: "4x+6=30 → 4x=24 → x=6." },
  { q: "Faktorkan 8x + 12.", opts: ["4(2x+3)","2(4x+6)","8(x+1)","4(2x−3)"], ans: 0, exp: "FST=4 → 4(2x+3)." },
  // Hard
  { q: "2(x + 3) = 18. x = ?", opts: ["6","5","9","7"], ans: 0, exp: "2(x+3)=18 → x+3=9 → x=6." },
  { q: "Faktorkan x² − 9.", opts: ["(x−3)(x+3)","(x−9)(x+1)","(x−3)²","(x+3)²"], ans: 0, exp: "x²−9 = (x−3)(x+3)." },
  { q: "3x + 7 = 22. x = ?", opts: ["5","29","15","3"], ans: 0, exp: "3x+7=22 → 3x=15 → x=5." },
  { q: "Faktorkan x²+5x+6.", opts: ["(x+2)(x+3)","(x+1)(x+5)","(x−2)(x−3)","(x+6)(x−1)"], ans: 0, exp: "x²+5x+6 = (x+2)(x+3)." },
  { q: "(2x+4)/2 = 7. x = ?", opts: ["5","3","7","10"], ans: 0, exp: "(2x+4)/2=7 → 2x+4=14 → 2x=10 → x=5." },
  { q: "Faktorkan x²−4x−12.", opts: ["(x−6)(x+2)","(x−3)(x+4)","(x+6)(x−2)","(x−2)(x+6)"], ans: 0, exp: "x²−4x−12 = (x−6)(x+2)." },
  { q: "4x − 3 = 2x + 9. x = ?", opts: ["6","4","5","3"], ans: 0, exp: "4x−3=2x+9 → 2x=12 → x=6." },
  { q: "5(x − 2) = 3x + 10. x = ?", opts: ["10","5","8","6"], ans: 0, exp: "5x−10=3x+10 → 2x=20 → x=10." },
];

// ---------------------------------------------------------------------------
// APP STATE
// ---------------------------------------------------------------------------
const state = {
  view: "home",        // home | learning | topics | lesson | practice | quiz | ujian | game | dragdrop | wordmatch | scoreboard
  topic: "linear",    // key into DATA
  tingkatan: "3",     // id from TINGKATAN_DATA
  history: [],        // previous pages, used by App.back()
  lessonStep: 0,      // which concept the lesson stepper is showing
  exampleStep: 0,     // how many worked-example steps are revealed
  helpTopic: "",      // topic to open on the Help page
  practiceFilter: "all", // Tingkatan filter on the Latihan page
};

const App = {
  go(view, param) {
    // Stop ALL owl voice audios on every navigation.
    // Without this, the previous page's voice keeps playing until it finishes
    // (e.g. you click "Latihan" while "Pelajaran" voice is still playing).
    ["welcome-audio", "belajar-audio", "latihan-audio", "tajuk-audio", "main-audio"].forEach((id) => {
      const audio = document.getElementById(id);
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
        audio.onended = null;
      }
    });

    // Hide the home page's owl speech bubble + speaking animation
    const wrap = document.getElementById("owlWrap");
    if (wrap) wrap.classList.remove("speaking");
    const bubble = document.getElementById("owlBubble");
    if (bubble) { bubble.classList.remove("show", "bobbing"); bubble.classList.add("hide"); }

    // Hide any page-level owl bubbles (learning / topics / practice / game)
    document.querySelectorAll(".learn-owl-bubble").forEach((b) => {
      b.classList.remove("show", "bobbing");
      b.classList.add("hide");
    });

    // Stop the quiz stopwatch when leaving the quiz view
    if (view !== "quiz") stopTimer();

    // An exam paper in progress must not be lost by accident. Leaving the
    // "ujian" view stops the clock, so we warn the student first.
    if (state.view === "ujian" && UjianState.phase === "exam" && view !== "ujian") {
      const ok = confirm(
        "Ujian sedang berjalan. Halaman ini akan ditutup dan masa akan berhenti. " +
        "Kertas yang sedang dikerjakan akan hilang. Teruskan?"
      );
      if (!ok) return;
      stopUjianTimer();
    }

    // Remember where we came from so every "Kembali" button can return to
    // the previous page (heuristic 3: user control and freedom).
    if (!App._goingBack && state.view !== view) {
      const prevParam = state.view === "topics" ? state.tingkatan
        : (state.view === "lesson" ? state.topic : (state.view === "help" ? state.helpTopic : undefined));
      // A finished or abandoned quiz cannot be resumed, so never return to it
      if (state.view !== "quiz") {
        state.history.push({ view: state.view, param: prevParam });
        if (state.history.length > 30) state.history.shift();
      }
    }
    App._goingBack = false;

    if (view === "lesson" && (state.view !== "lesson" || param !== state.topic)) {
      state.lessonStep = 0;     // one concept at a time, start from the first
      state.exampleStep = 0;    // worked example revealed one step at a time
    }
    if (view === "help") state.helpTopic = param || "";

    state.view = view;

    if (view === "topics" && param) {
      // param = tingkatan id
      state.tingkatan = param;
    } else if ((view === "lesson" || view === "quiz") && param) {
      // param = topic key; also remember which tingkatan this topic belongs to
      state.topic = param;
      const t = TINGKATAN_DATA.find(t => t.topics.includes(param));
      if (t) state.tingkatan = t.id;
    }

    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
    const appEl = document.getElementById("app");
    if (appEl) appEl.scrollTop = 0;
  },

  // Go to the previous page in the history (falls back to `fallback`/home)
  back(fallback) {
    let prev = state.history.pop();
    while (prev && prev.view === state.view) prev = state.history.pop();
    App._goingBack = true;
    if (prev) App.go(prev.view, prev.param);
    else App.go(fallback || "home");
  },
};

// ---------------------------------------------------------------------------
// ICON SET
// ---------------------------------------------------------------------------
const ICONS = {
  home: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></svg>',
  learning:
    '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v15a1.5 1.5 0 0 0-1.5-1.5H2z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v15a1.5 1.5 0 0 1 1.5-1.5H22z"/></svg>',
  practice:
    '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1"/><path d="m8.5 13 2 2 4-4.5"/></svg>',
  game: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 9.5h2M8 8.5v2"/><circle cx="15.5" cy="9" r="0.6" fill="currentColor"/><circle cx="17" cy="11" r="0.6" fill="currentColor"/><path d="M5.5 7h11a3.5 3.5 0 0 1 3.4 4.3l-1 4.5A2.6 2.6 0 0 1 14.6 16l-1.4-1.5h-2.4L9.4 16a2.6 2.6 0 0 1-4.3-0.2l-1-4.5A3.5 3.5 0 0 1 5.5 7z"/></svg>',
  exam: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9.5 13.5h5M9.5 17h3"/></svg>',
  arrowRight:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  arrowLeft:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  bigArrowRight:
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  trophy:
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M6 4h12v5a6 6 0 0 1-12 0z"/><path d="M9 16h6M10 20h4M12 16v4"/></svg>',
};

// ---------------------------------------------------------------------------
// NAV BAR
// ---------------------------------------------------------------------------
function renderNav() {
  const v = state.view;
  const isActive = (names) => names.includes(v);

  const navBtn = (label, icon, view, activeWhen) => `
    <button class="nav-btn ${isActive(activeWhen) ? "active" : ""}" onclick="App.go('${view}')">
      ${icon} ${label}
    </button>`;

  document.getElementById("navbar").innerHTML = `
    <button class="nav-brand" onclick="App.go('home')">
      <div class="nav-brand-icon">
        <img src="image/svg.png" width="90" height="70" alt="AlgebraHub">
      </div>
      <div class="nav-brand-text">
        <div class="nav-brand-title"><span class="p">Algebra</span><span class="g">Hub</span></div>
        <div class="nav-brand-tagline">Belajar Algebra dengan Cara Menyenangkan</div>
      </div>
    </button>
    ${navBtn("Utama",     ICONS.home,     "home",     ["home"])}
    ${navBtn("Pelajaran", ICONS.learning, "learning", ["learning", "topics", "lesson"])}
    ${navBtn("Latihan",   ICONS.practice, "practice", ["practice", "quiz"])}
    ${navBtn("Ujian",     ICONS.exam,     "ujian",    ["ujian"])}
    ${navBtn("Permainan", ICONS.game,     "game",     ["game", "dragdrop", "wordmatch", "scoreboard", "rocket", "speedrace"])}
    ${navBtn("Bantuan",   TB_ICONS.help,  "help",     ["help"])}
  `;
}

// ---------------------------------------------------------------------------
// HOME
// ---------------------------------------------------------------------------
function renderHome() {
  return `
    <section class="hero">
      <div class="hero-art">
        <div class="hero-art-glow"></div>
        <div class="owl-frame">
          ${renderOwlSlot()}
        </div>
      </div>
      <div>
        <div class="hero-eyebrow">Selamat Datang ke</div>
        <div class="hero-title"><span class="p">Algebra</span><span class="g">Hub!</span></div>
        <div class="hero-underline"></div>
        <div class="hero-subtitle">Belajar Algebra dengan Cara Menyenangkan!</div>
        <p class="hero-desc"><strong class="hero-desc-lead">Khas untuk pelajar </strong> yang ingin mengulang kaji  topik Algebra terpilih dari Tingkatan 1 hingga Tingkatan 5 di satu tempat. Terokai pelajaran interaktif, latihan, ujian dan permainan yang menarik untuk menguasai Algebra langkah demi langkah dan bersedia menghadapi SPM.</p>
        <div class="hero-actions">
          <button class="btn btn-purple" onclick="App.go('learning')">
            Mula Belajar
            <span class="btn-icon-circle">${ICONS.bigArrowRight}</span>
          </button>
        </div>
      </div>
    </section>
    ${renderHomeFormulas()}
  `;
}

function renderOwlSlot() {
  return `
    <div class="owl-speaking-wrap" id="owlWrap">
      <div class="owl-ring"></div>
      <div class="owl-ring"></div>
      <div class="owl-ring"></div>
      <div class="owl-bubble" id="owlBubble">
        <div class="owl-bubble-header">
          <span class="owl-bubble-dot"></span>
          Algi 🦉
        </div>
        <div class="owl-bubble-text" id="owlBubbleText"></div>
      </div>
      <img src="image/owl.png" alt="Maskot Algi" class="owl-img" style="width:400px;height:400px;object-fit:cover;position:relative;z-index:1;">
    </div>
  `;
}

function initOwlGreeting() {
  const bubble = document.getElementById("owlBubble");
  const textEl = document.getElementById("owlBubbleText");
  if (!bubble || !textEl) return;
  textEl.innerHTML = 'Siapakah saya! 👋<span class="owl-tap-hint">Klik untuk dengar!</span>';
  bubble.classList.add("show");
  setTimeout(() => bubble.classList.add("bobbing"), 500);
  bubble.addEventListener("click", playGreeting, { once: true });
}

function playGreeting() {
  const wrap   = document.getElementById("owlWrap");
  const bubble = document.getElementById("owlBubble");
  const textEl = document.getElementById("owlBubbleText");
  const audio  = document.getElementById("welcome-audio");
  if (!wrap || !bubble || !textEl || !audio) return;

  bubble.classList.remove("bobbing");

  const message = "Hi, saya Algi! Selamat datang ke AlgebraHub!";

  const cleanup = () => {
    audio.onended = null;
    const w = document.getElementById("owlWrap");
    const b = document.getElementById("owlBubble");
    if (!w || !b) return;
    w.classList.remove("speaking");
    setTimeout(() => { b.classList.remove("show"); b.classList.add("hide"); }, 1800);
  };

  wrap.classList.add("speaking");

  let i = 0;
  textEl.innerHTML = '<span class="owl-cursor"></span>';
  const type = () => {
    const el = document.getElementById("owlBubbleText");
    if (!el) return;
    if (i < message.length) {
      el.innerHTML = message.slice(0, ++i) + '<span class="owl-cursor"></span>';
      setTimeout(type, 45);
    } else {
      setTimeout(() => {
        const el2 = document.getElementById("owlBubbleText");
        if (el2) el2.innerHTML = message;
      }, 500);
    }
  };
  setTimeout(type, 300);

  audio.currentTime = 0;
  audio.onended = cleanup;
  audio.play().catch(() => {});

  setTimeout(() => {
    if (document.getElementById("owlWrap")?.classList.contains("speaking")) cleanup();
  }, 8000);
}

// ---------------------------------------------------------------------------
// LEARNING — Tingkatan selection landing
// ---------------------------------------------------------------------------
function renderLearning() {
  const cards = TINGKATAN_DATA.map(t => `
    <button class="tingkatan-card" onclick="App.go('topics', '${t.id}')">
      <div class="tingkatan-card-banner ${t.colorClass}">${t.banner}</div>
      <div class="tingkatan-card-body">
        <div class="tingkatan-card-label">${t.label}</div>
        <div class="tingkatan-card-subtitle">${t.subtitle}</div>
        <div class="tingkatan-card-count">${t.topics.length} topik</div>
        ${(() => { const p = Progress.tingkatan(t); return progressBar(p.mastered, p.total, "Dikuasai:"); })()}
        <div class="topic-card-link">Pilih Topik ${ICONS.arrowRight}</div>
      </div>
    </button>
  `).join("");

  return `
    <div class="section-heading">
      <h1>Pelajaran</h1>
      <p>Pilih tingkatan anda, kemudian pilih topik untuk belajar.</p>
    </div>
    <div class="tingkatan-grid">${cards}</div>

    <div class="learn-owl-wrap" id="learnOwlWrap">
      <div class="learn-owl-base">
        <img src="image/owl.png" class="learn-owl-img owl-img" alt="Algi">
      </div>
      <div class="learn-owl-bubble" id="learnOwlBubble">
        <div class="learn-owl-bubble-header">
          <span class="owl-bubble-dot"></span>
          Algi 🦉
        </div>
        <div class="learn-owl-bubble-text" id="learnOwlText"></div>
      </div>
    </div>
  `;
}

// ---------------------------------------------------------------------------
// TOPICS — topic cards within a chosen Tingkatan
// ---------------------------------------------------------------------------
function renderTopics() {
  const tData = TINGKATAN_DATA.find(t => t.id === state.tingkatan);
  if (!tData) return renderLearning();

  const colsClass = tData.topics.length === 2 ? "cols-2" : "";

  const cards = tData.topics.map(key => {
    const d = DATA[key];
    const shortDesc = d.intro.length > 90 ? d.intro.slice(0, 90) + "…" : d.intro;
    // Chapter label shown as the card title — skip "—" placeholders
    const bab = d.bab && d.bab !== "—" ? d.bab : "Bab —";
    return `
      <button class="topic-card" onclick="App.go('lesson', '${key}')">
        <div class="topic-card-banner ${key}">${d.title}</div>
        <div class="topic-card-body">
          <div class="topic-card-title">${bab}</div>
          <div class="topic-card-desc">${shortDesc}</div>
          <div class="topic-card-progress">${progressBadge(key)}</div>
          <div class="topic-card-link">Mula pelajaran ${ICONS.arrowRight}</div>
        </div>
      </button>
    `;
  }).join("");

  return `
    ${pageToolbar({ back: "App.back('learning')", menu: "App.go('learning')", help: "App.go('help')" })}
    <div class="section-heading">
      <div class="tingkatan-page-badge ${tData.colorClass}">${tData.banner}</div>
      <h1>${tData.label}</h1>
      <p>Pilih topik di bawah untuk memulakan pelajaran.</p>
    </div>
    <div class="topics-grid ${colsClass}">${cards}</div>

    <div class="learn-owl-wrap" id="learnOwlWrap">
      <div class="learn-owl-base">
        <img src="image/owl.png" class="learn-owl-img owl-img" alt="Algi">
      </div>
      <div class="learn-owl-bubble" id="learnOwlBubble">
        <div class="learn-owl-bubble-header">
          <span class="owl-bubble-dot"></span>
          Algi 🦉
        </div>
        <div class="learn-owl-bubble-text" id="learnOwlText"></div>
      </div>
    </div>
  `;
}

// Each owl message gets its own token. The typewriter looks the bubble up
// again on every tick, so without this an old page's typewriter would keep
// writing its message into the NEW page's bubble (two typewriters fighting
// over the same element). A newer owl invalidates the older token and the
// stale typewriter stops immediately.
let owlTypingToken = 0;

function initPageOwl(message, audioId) {
  const bubble = document.getElementById("learnOwlBubble");
  const textEl = document.getElementById("learnOwlText");
  const audio  = document.getElementById(audioId);
  if (!bubble || !textEl || !audio) return;

  bubble.classList.remove("hide");
  bubble.classList.add("show");

  const token = ++owlTypingToken;
  let i = 0;
  textEl.innerHTML = '<span class="owl-cursor"></span>';
  const type = () => {
    if (token !== owlTypingToken) return;  // a newer owl has taken over
    const el = document.getElementById("learnOwlText");
    if (!el) return;
    if (i < message.length) {
      el.innerHTML = message.slice(0, ++i) + '<span class="owl-cursor"></span>';
      setTimeout(type, 45);
    } else {
      setTimeout(() => {
        if (token !== owlTypingToken) return;
        const el2 = document.getElementById("learnOwlText");
        if (el2) el2.innerHTML = message;
      }, 500);
    }
  };
  setTimeout(type, 300);

  audio.currentTime = 0;
  audio.play().catch(() => {});
}

function initLearningOwl() {
  initPageOwl("Jom Belajar! Pilih Topik yang anda!", "belajar-audio");
}

function initTopicOwl() {
  initPageOwl("Okay, sekarang pilih tajuk yang ingin anda belajar!", "tajuk-audio");
}

function initPracticeOwl() {
  initPageOwl("Sukakan Cabaran? Jom buat latihan!", "latihan-audio");
}

// ---------------------------------------------------------------------------
// LESSON — individual lesson detail page
// ---------------------------------------------------------------------------
function renderLesson() {
  const t = DATA[state.topic];
  const tData = TINGKATAN_DATA.find(x => x.id === state.tingkatan);

  return `
    <div class="lesson-page">
      ${pageToolbar({
        back: `App.back('topics')`,
        menu: `App.go('topics', '${state.tingkatan}')`,
        retry: "lessonRestart()",
        help: `HelpDrawer.open('${state.topic}')`,
      })}
      <div class="lesson-meta">${tData ? `<span class="tingkatan-page-badge ${tData.colorClass}">${tData.banner}</span>` : ""}<span class="lesson-bab">${t.bab}</span></div>
      <div class="lesson-tag">${t.tag}</div>
      <h1 class="lesson-title">${t.title}</h1>
      <p class="lesson-intro">${t.intro}</p>

      <div class="formula-card">
        <div class="formula-label">Formula utama</div>
        <div class="formula-list">${formulaListHTML(state.topic)}</div>
      </div>

      <div class="card lesson-step-card" id="conceptStepper">${renderConceptStep()}</div>

      <div class="card lesson-step-card" id="exampleStepper">${renderExampleStep()}</div>

      ${renderVideoSection(state.topic)}

      ${renderEbookCard(state.topic)}

      <button class="practice-cta" onclick="askStartQuiz('${state.topic}')">Berlatih topik ini →</button>
    </div>
  `;
}

// One concept at a time (heuristic 8: aesthetic & minimalist design)
function renderConceptStep() {
  const t = DATA[state.topic];
  const n = t.concepts.length;
  const i = Math.min(state.lessonStep, n - 1);
  const c = t.concepts[i];
  const dots = t.concepts.map((_, j) => `
    <button class="step-dot ${j === i ? "active" : ""} ${j < i ? "done" : ""}" onclick="lessonGo(${j})" aria-label="Konsep ${j + 1}"></button>`).join("");
  return `
    <div class="step-head">
      <div class="card-heading">Konsep ${i + 1} daripada ${n}</div>
      <div class="step-dots">${dots}</div>
    </div>
    <div class="concept-focus">
      <div class="concept-num">${c.n}</div>
      <div>
        <h2 class="concept-focus-title">${c.title}</h2>
        <p class="concept-focus-body">${c.body}</p>
      </div>
    </div>
    <div class="step-nav">
      <button class="quiz-btn-prev" ${i === 0 ? "disabled" : ""} onclick="lessonGo(${i - 1})">← Sebelumnya</button>
      ${i < n - 1
        ? `<button class="quiz-btn-next" onclick="lessonGo(${i + 1})">Konsep seterusnya →</button>`
        : `<button class="quiz-btn-next" onclick="document.getElementById('exampleStepper').scrollIntoView({behavior:'smooth',block:'start'})">Lihat contoh berlangkah ↓</button>`}
    </div>`;
}

// Worked example — reveal one step at a time
function renderExampleStep() {
  const ex = helpFor(state.topic).example;
  const shown = Math.min(state.exampleStep, ex.steps.length);
  const steps = ex.steps.slice(0, shown).map((s, i) => `
    <li class="hx-step reveal"><span class="hx-step-n">Langkah ${i + 1}</span><span class="hx-step-eq">${s}</span></li>`).join("");
  const done = shown >= ex.steps.length;
  return `
    <div class="step-head">
      <div class="card-heading">Contoh berlangkah</div>
      <div class="step-count">${shown} daripada ${ex.steps.length} langkah</div>
    </div>
    <div class="hx-example-q"><span class="hx-mini-label">Soalan</span>${ex.q}</div>
    <ol class="hx-steps">${steps}</ol>
    ${done ? `<div class="hx-example-ans">Jawapan: <strong>${ex.ans}</strong></div>` : ""}
    <div class="step-nav">
      <button class="quiz-btn-prev" ${shown === 0 ? "disabled" : ""} onclick="exampleGo(0)">↻ Sembunyi semula</button>
      ${done
        ? `<button class="quiz-btn-next" onclick="askStartQuiz('${state.topic}')">Cuba soalan sendiri →</button>`
        : `<button class="quiz-btn-next" onclick="exampleGo(${shown + 1})">${shown === 0 ? "Tunjuk langkah 1" : "Langkah seterusnya"} →</button>`}
    </div>`;
}

function lessonGo(i) {
  const n = DATA[state.topic].concepts.length;
  state.lessonStep = Math.max(0, Math.min(i, n - 1));
  if (state.lessonStep === n - 1) Progress.markLesson(state.topic);
  const el = document.getElementById("conceptStepper");
  if (!el) return;
  el.innerHTML = renderConceptStep();
  applyFractionFormat(el);
}

function exampleGo(i) {
  state.exampleStep = Math.max(0, i);
  const el = document.getElementById("exampleStepper");
  if (!el) return;
  el.innerHTML = renderExampleStep();
  applyFractionFormat(el);
}

function lessonRestart() {
  state.lessonStep = 0;
  state.exampleStep = 0;
  lessonGo(0);
  exampleGo(0);
  const app = document.getElementById("app");
  if (app) app.scrollTo({ top: 0, behavior: "smooth" });
}

function renderVideoSection(topicKey) {
  const file = VIDEO_DATA[topicKey];
  return `
    <div class="card video-card">
      <div class="card-heading video-card-heading">
        <span class="video-card-icon">▶</span>
        Tonton Video
      </div>
      ${file
        ? `<div class="video-wrapper">
             <video class="video-player" controls preload="metadata" playsinline
               src="${videoSrc(file)}">
               Browser anda tidak menyokong main video. <a href="${videoSrc(file)}">Muat turun video</a>.
             </video>
           </div>`
        : `<div class="video-placeholder">
             <div class="video-play-ring">
               <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="5,3 19,12 5,21"/></svg>
             </div>
             <p class="video-placeholder-title">Video akan ditambah tidak lama lagi</p>
             <p class="video-placeholder-sub">Semak semula kemudian! 🦉</p>
           </div>`
      }
    </div>
  `;
}

// ---------------------------------------------------------------------------
// PRACTICE — landing with all topics grouped by Tingkatan
// ---------------------------------------------------------------------------
function renderPractice() {
  const filter = state.practiceFilter || "all";
  const chips = `
    <div class="hx-chips" role="group" aria-label="Tapis mengikut tingkatan">
      <button class="hx-chip ${filter === "all" ? "active" : ""}" onclick="setPracticeFilter('all')">Semua</button>
      ${TINGKATAN_DATA.map(t => `<button class="hx-chip ${filter === t.id ? "active" : ""}" onclick="setPracticeFilter('${t.id}')">${t.banner}</button>`).join("")}
    </div>`;

  const sections = TINGKATAN_DATA.map(tData => {
    const colsClass = tData.topics.length === 2 ? "cols-2" : "";

    const cards = tData.topics.map(key => {
      const d = DATA[key];
      // The icon tile shows the chapter (Bab) instead of a formula
      const bab = d.bab && d.bab !== "—" ? d.bab : "—";
      const countObj = Math.min(QUIZ_QUESTION_COUNT, getQuizPool(key).length);
      const countPm = Math.min(QUIZ_QUESTION_COUNT, getPmPool(key).length);
      return `
        <div class="quiz-topic-card-wrap">
          <button class="quiz-topic-card" onclick="askStartQuiz('${key}')">
            <div class="quiz-topic-icon ${d.iconClass} bab">${bab}</div>
            <div class="quiz-topic-title">${d.title}</div>
            <div class="quiz-topic-meta">🔘 ${countObj} soalan objektif · 🧩 ${countPm} soalan penyelesaian masalah</div>
            <div class="quiz-topic-progress">${progressBadge(key)}</div>
            <div class="pill-badge">Mula kuiz</div>
          </button>
          <button class="tb-btn tb-help card-help-btn" onclick="HelpDrawer.open('${key}')" title="Panduan topik ${d.title}">${TB_ICONS.help}<span>Bantuan</span></button>
        </div>
      `;
    }).join("");

    return `
      <div class="practice-section" data-ting="${tData.id}" ${filter !== "all" && filter !== tData.id ? "hidden" : ""}>
        <div class="practice-section-header">
          <span class="tingkatan-page-badge ${tData.colorClass}">${tData.banner}</span>
          <span class="practice-section-title">${tData.label}</span>
          <span class="practice-section-subtitle">${tData.subtitle}</span>
        </div>
        <div class="topics-grid ${colsClass}">${cards}</div>
      </div>
    `;
  }).join("");

  return `
    <div class="section-heading">
      <h1><span class="p"></span> Latihan</h1>
      <p>Pilih mod latihan, kemudian pilih topik. Soalan Objektif: 10 soalan dalam 5 minit. Penyelesaian Masalah: 10 soalan dalam 10 minit.</p>
    </div>
    <div class="practice-controls">
      <div class="practice-control">
        <div class="hx-mini-label">Tapis mengikut tingkatan</div>
        ${chips}
      </div>
      <div class="practice-control">
        <div class="hx-mini-label">Mod latihan</div>
        ${modeSwitchHTML()}
      </div>
    </div>
    ${sections}

    <div class="learn-owl-wrap" id="learnOwlWrap">
      <div class="learn-owl-base">
        <img src="image/owl.png" class="learn-owl-img owl-img" alt="Algi">
      </div>
      <div class="learn-owl-bubble" id="learnOwlBubble">
        <div class="learn-owl-bubble-header">
          <span class="owl-bubble-dot"></span>
          Algi 🦉
        </div>
        <div class="learn-owl-bubble-text" id="learnOwlText"></div>
      </div>
    </div>
  `;
}

// ---------------------------------------------------------------------------
// QUIZ STATE
// ---------------------------------------------------------------------------
const QuizState = {
  questions: [],
  current: 0,
  score: 0,      // first-try correct answers (recomputed by quizScore())
  answers: [],   // -1 = never answered, else the option picked last
                 // (in 'pm' mode: the text the student submitted last)
  drafts: [],    // 'pm' mode: what is typed in the answer box, not yet checked
  status: [],    // 'new' | 'wrong' | 'correct' | 'revealed'
  attempts: [],  // how many times each question was tried
  wrongPicks: [],// options already tried and wrong (crossed out on retry)
  hints: [],     // how many step-by-step hints are revealed per question
  mode: 'objektif', // 'objektif' (Soalan Objektif) | 'pm' (Penyelesaian Masalah)
  panelOpen: true,  // formula & hint panel beside the question
  topic: '',
  started: false,
  finished: false,
  startTime: 0,  // ms timestamp when the stopwatch started
  elapsed: 0,    // seconds elapsed (frozen once the quiz ends)
  timerId: null, // setInterval handle for the stopwatch
  saved: false,   // true once this attempt has been written to the scoreboard
};

// How many questions each quiz serves
const QUIZ_QUESTION_COUNT = 10;

// Some topics cover more than one sub-section of the same Bab.
// Their question sets are merged so every served question matches the Bab.
const QUIZ_POOL_EXTRA = {
  pemfaktoran: ["pecahan"],   // Bab 2: Pemfaktoran & Pecahan Algebra
};

// All questions belonging to a topic's Bab
function getQuizPool(topic) {
  const base = QUIZ_QUESTIONS[topic] || [];
  const extra = (QUIZ_POOL_EXTRA[topic] || []).flatMap(k => QUIZ_QUESTIONS[k] || []);
  return base.concat(extra);
}

// ---------------------------------------------------------------------------
// QUIZ STOPWATCH — counts up from 00:00 for the whole quiz
// ---------------------------------------------------------------------------
function formatTime(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function stopTimer() {
  if (QuizState.timerId) {
    clearInterval(QuizState.timerId);
    QuizState.timerId = null;
  }
}

// Had masa latihan: Soalan Objektif 5 minit, Penyelesaian Masalah 10 minit.
const QUIZ_TIME_LIMIT = { objektif: 5 * 60, pm: 10 * 60 };
const QUIZ_ALERT_SECONDS = 60;   // minit terakhir: masa merah & berkelip

function quizTimeLimit() {
  return QUIZ_TIME_LIMIT[QuizState.mode] || QUIZ_TIME_LIMIT.objektif;
}
function quizTimeLeft() {
  return Math.max(0, quizTimeLimit() - QuizState.elapsed);
}

function startTimer() {
  stopTimer();
  QuizState.startTime = Date.now();
  QuizState.elapsed = 0;
  QuizState.timeUp = false;
  QuizState.timerId = setInterval(quizTick, 500);
}

// Kira detik: masa baki dipaparkan; bila habis, kuiz dihantar automatik.
function quizTick() {
  QuizState.elapsed = Math.min(quizTimeLimit(), Math.floor((Date.now() - QuizState.startTime) / 1000));
  const el = document.getElementById("quizTimerText");
  // Element gone means we left the quiz page — stop the interval
  if (!el) { stopTimer(); return; }
  const left = quizTimeLeft();
  el.textContent = formatTime(left);
  const box = el.closest(".quiz-timer");
  if (box) box.classList.toggle("quiz-timer-alert", left <= QUIZ_ALERT_SECONDS);
  if (left <= 0 && !QuizState.finished) quizTimeUp();
}

function quizTimeUp() {
  stopTimer();
  QuizState.timeUp = true;
  if (typeof Modal !== "undefined" && Modal.isOpen && Modal.isOpen()) Modal.close(true);
  quizFinish();
  Modal.open({
    icon: "⏰",
    title: "Masa tamat!",
    body: `<p class="hx-remind-msg">Masa ${Math.round(quizTimeLimit() / 60)} minit telah tamat. Jawapan anda telah dihantar secara automatik.</p>
      <p class="hx-modal-note">Soalan yang belum dijawab dikira salah.</p>`,
    actions: [{ label: "Lihat Keputusan", primary: true }],
  });
}

// Fisher-Yates shuffle
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function startQuiz(topic, mode) {
  initQuizState(topic, mode);
  if (state.view === 'quiz') {
    // Retry from inside the quiz — just redraw
    state.topic = topic;
    rerenderQuiz();
  } else {
    App.go('quiz', topic);
  }
}

// Problem-solving questions of a topic (latihan-pm.js)
function getPmPool(topic) {
  return (typeof PM_QUESTIONS !== 'undefined' && PM_QUESTIONS[topic]) || [];
}

function initQuizState(topic, mode) {
  QuizState.mode = normPracticeMode(mode || getPracticeMode());
  const pool = QuizState.mode === 'pm' ? getPmPool(topic) : getQuizPool(topic);
  // Serve QUIZ_QUESTION_COUNT questions, all drawn from this topic's Bab
  const picked = shuffle(pool).slice(0, QUIZ_QUESTION_COUNT);
  const n = picked.length;
  QuizState.panelOpen = true;
  QuizState.questions = picked;
  QuizState.current = 0;
  QuizState.score = 0;
  QuizState.answers = new Array(n).fill(-1);
  QuizState.drafts = new Array(n).fill('');
  QuizState.status = new Array(n).fill('new');
  QuizState.attempts = new Array(n).fill(0);
  QuizState.wrongPicks = picked.map(() => []);
  QuizState.hints = new Array(n).fill(0);
  QuizState.topic = topic;
  QuizState.started = true;
  QuizState.finished = false;
  QuizState.saved = false;
  startTimer();
}

// ---- Penyelesaian Masalah helpers ----
function quizIsPm() {
  return QuizState.mode === 'pm';
}
// Read the number out of a typed answer ("RM 9", "x = 9", "1,5" all work)
function pmParse(text) {
  const s = String(text).replace(/−/g, '-').replace(/(\d),(\d)/g, '$1.$2');
  const m = s.match(/-?\d+(?:\.\d+)?/);
  return m ? parseFloat(m[0]) : NaN;
}
function pmAnswerText(q, value) {
  return [q.before, value, q.after].filter(x => x !== undefined && x !== '').join(' ');
}
function pmEsc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}
// Hints shown in the side panel: rule-based steps for objective questions,
// the topic's general method for problem solving (so the panel never
// gives the worked answer away).
function quizHintSteps(q) {
  return quizIsPm() ? helpFor(QuizState.topic).hints : stepsFor(q.q, QuizState.topic).steps;
}

// Score = questions answered correctly on the FIRST try
function quizScore() {
  return QuizState.status.filter((s, i) => s === 'correct' && QuizState.attempts[i] === 1).length;
}
function quizUnanswered() {
  return QuizState.attempts.filter(a => a === 0).length;
}

// Write the attempt to the scoreboard — but only once per attempt, so the
// same result is never counted twice (finished quiz + later navigation).
function saveQuizResult() {
  if (QuizState.saved || !QuizState.started) return;
  if (QuizState.questions.length === 0) return;
  // If the stopwatch is still ticking, freeze it now so the stored time is exact
  if (QuizState.timerId) {
    QuizState.elapsed = Math.min(quizTimeLimit(), Math.floor((Date.now() - QuizState.startTime) / 1000));
    stopTimer();
  }
  QuizState.score = quizScore();
  ScoreBoard.add(QuizState.topic, QuizState.score, QuizState.questions.length, QuizState.elapsed);
  QuizState.saved = true;
}

function rerenderQuiz() {
  const app = document.getElementById("app");
  app.innerHTML = renderQuizPage();
  applyFractionFormat(app);
}

// ---------------------------------------------------------------------------
// QUIZ PAGE
// ---------------------------------------------------------------------------
const QUIZ_LETTERS = ['A', 'B', 'C', 'D'];

function quizToolbar() {
  return pageToolbar({
    back: "quizExit('back')",
    menu: "quizExit('menu')",
    retry: "quizRetry()",
    help: `HelpDrawer.open('${QuizState.topic}')`,
  });
}

function renderQuizPage() {
  if (QuizState.finished) return renderQuizResults();

  const { questions, current, status, attempts } = QuizState;
  const q = questions[current];
  const st = status[current];
  const topicTitle = DATA[QuizState.topic]?.title || 'Kuiz';
  const answeredCount = attempts.filter(a => a > 0).length;
  const pct = Math.round((answeredCount / questions.length) * 100);
  const isLast = current === questions.length - 1;
  const mode = PRACTICE_MODES[QuizState.mode];

  // ---- answer area: A–D options, or a typed answer for problem solving ----
  const options = quizIsPm() ? '' : q.opts.map((opt, i) => {
    let cls = 'quiz-option';
    let clickable = false;
    const triedWrong = QuizState.wrongPicks[current].includes(i);
    if (st === 'new') {
      if (triedWrong) cls += ' tried-wrong';
      else clickable = true;
    } else if (st === 'correct') {
      cls += i === q.ans ? ' selected-correct' : ' dimmed';
    } else if (st === 'wrong') {
      cls += i === QuizState.answers[current] ? ' selected-wrong' : ' dimmed';
    } else if (st === 'revealed') {
      if (i === q.ans) cls += ' selected-correct';
      else if (i === QuizState.answers[current]) cls += ' selected-wrong';
      else cls += ' dimmed';
    }
    const tag = clickable ? 'button' : 'div';
    return `<${tag} class="${cls}" ${clickable ? `type="button" onclick="selectOption(${i})"` : 'aria-disabled="true"'}>
      <div class="quiz-option-letter">${QUIZ_LETTERS[i]}</div>
      <div class="quiz-option-text">${opt}</div>
      ${triedWrong && st === 'new' ? '<div class="quiz-option-note">sudah dicuba</div>' : ''}
    </${tag}>`;
  }).join('');

  // ---- question navigator (shows which questions are unanswered) ----
  const nav = questions.map((_, i) => {
    const s = status[i];
    const cls = ['qnav-btn'];
    if (i === current) cls.push('current');
    if (s === 'correct') cls.push(attempts[i] === 1 ? 'ok' : 'ok-retry');
    else if (s === 'wrong' || s === 'revealed') cls.push('bad');
    else if (attempts[i] > 0) cls.push('bad');
    const label = s === 'new' && attempts[i] === 0 ? 'belum dijawab' : (s === 'correct' ? 'betul' : 'salah');
    return `<button class="${cls.join(' ')}" onclick="quizJump(${i})" aria-label="Soalan ${i + 1}, ${label}">${i + 1}</button>`;
  }).join('');

  return `
    <div class="quiz-page quiz-page-wide">
      ${quizToolbar()}
      <div class="quiz-header-row">
        <div>
          <div class="quiz-header-title">${topicTitle}</div>
          <div class="quiz-mode-row">
            <span class="quiz-mode-chip ${QuizState.mode}">${mode.icon} ${mode.label}</span>
          </div>
        </div>
        <div class="quiz-header-meta">
          <div class="quiz-timer${!QuizState.finished && quizTimeLeft() <= QUIZ_ALERT_SECONDS ? ' quiz-timer-alert' : ''}" title="Had masa: ${Math.round(quizTimeLimit() / 60)} minit"><span class="quiz-timer-icon">⏱</span><span id="quizTimerText">${formatTime(quizTimeLeft())}</span></div>
          <div class="quiz-header-count">Soalan ${current + 1} daripada ${questions.length}</div>
        </div>
      </div>
      <div class="progress-track" title="${answeredCount} daripada ${questions.length} soalan dijawab"><div class="progress-fill" style="width:${pct}%"></div></div>
      <div class="quiz-status-row">
        <div class="quiz-score-display">⭐ Markah: ${quizScore()}</div>
        <div class="quiz-status-text">${answeredCount} dijawab · ${quizUnanswered()} belum dijawab</div>
      </div>
      <div class="qnav" aria-label="Lompat ke soalan">${nav}</div>

      <div class="quiz-layout ${QuizState.panelOpen ? 'panel-open' : 'panel-closed'}">
        <div class="quiz-card">
          <div class="quiz-question-label">Soalan ${current + 1}</div>
          <div class="quiz-question">${q.q}</div>
          ${quizIsPm() ? renderPmAnswerBox(q, st) : `<div class="quiz-options">${options}</div>`}
          ${renderQuizFeedback(q, st)}
          <div class="quiz-actions">
            <button class="quiz-btn-prev" ${current === 0 ? 'disabled' : ''} onclick="prevQuestion()">← Sebelumnya</button>
            <div class="quiz-actions-right">
              ${!isLast ? `<button class="quiz-btn-submit-ghost" onclick="quizSubmit()">Hantar Kuiz</button>` : ''}
              ${isLast
                ? `<button class="quiz-btn-next" onclick="quizSubmit()">Hantar Kuiz ✓</button>`
                : `<button class="quiz-btn-next" onclick="advanceQuestion()">Seterusnya →</button>`}
            </div>
          </div>
        </div>
        ${renderQuizPanel(q)}
      </div>
    </div>`;
}

// Typed answer box (Penyelesaian Masalah mode)
function renderPmAnswerBox(q, st) {
  const i = QuizState.current;
  const locked = st !== 'new';
  const value = st === 'new' ? QuizState.drafts[i] : (QuizState.answers[i] === -1 ? '' : QuizState.answers[i]);
  const cls = st === 'correct' ? 'ok' : (st === 'wrong' || st === 'revealed') ? 'bad' : '';
  return `
    <div class="pm-answer">
      <label class="pm-answer-label" for="pmInput">Jawapan anda</label>
      <div class="pm-answer-row">
        ${q.before ? `<span class="pm-answer-unit">${q.before}</span>` : ''}
        <input id="pmInput" class="pm-answer-input ${cls}" type="text" inputmode="decimal" autocomplete="off"
          placeholder="Taip nombor" value="${pmEsc(value)}" ${locked ? 'readonly' : ''}
          oninput="pmDraft(this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault();pmCheck();}">
        ${q.after ? `<span class="pm-answer-unit">${q.after}</span>` : ''}
        ${locked ? '' : `<button class="quiz-btn-next pm-check-btn" onclick="pmCheck()">Semak Jawapan</button>`}
      </div>
      <div class="pm-answer-note">Tulis jawapan akhir dalam bentuk nombor. Gunakan titik untuk perpuluhan (contoh 1.5).</div>
    </div>`;
}

function pmStepsHTML(q) {
  return `<ol class="qfb-steps">${q.steps.map((s, j) => `<li class="qfb-step"><span class="qfb-step-n">Langkah ${j + 1}</span><span class="qfb-step-text">${s}</span></li>`).join('')}</ol>`;
}

// Feedback for a problem-solving answer
function renderPmFeedback(q, st) {
  const i = QuizState.current;
  if (st === 'correct') {
    const tries = QuizState.attempts[i];
    return `
      <div class="qfb qfb-ok" role="status">
        <div class="qfb-title">✅ Betul! Jawapannya ${pmAnswerText(q, q.ans)}.</div>
        <div class="qfb-text">${tries === 1
          ? '+1 markah. Semak cara penyelesaian di bawah.'
          : `Betul selepas ${tries} cubaan. Markah hanya diberi untuk cubaan pertama, tetapi anda sudah faham caranya!`}</div>
        ${pmStepsHTML(q)}
      </div>`;
  }
  if (st === 'wrong') {
    const n = pmParse(QuizState.answers[i]);
    let why = 'Nilai jawapan anda belum tepat. Semak semula persamaan dan pengiraan anda.';
    if (isNaN(n)) why = 'Jawapan mesti dalam bentuk nombor, contohnya 12 atau 1.5.';
    else if (n === -q.ans) why = 'Nombor anda betul, tetapi tandanya (+ atau −) salah.';
    return `
      <div class="qfb qfb-bad" role="alert">
        <div class="qfb-title">❌ Belum tepat</div>
        <div class="qfb-text">${why}</div>
        <div class="qfb-hint"><strong>💡 Petunjuk — Langkah 1:</strong> ${q.steps[0]}</div>
        <div class="qfb-actions">
          <button class="hx-btn hx-btn-secondary" onclick="quizReveal()">Tunjuk Jawapan</button>
          <button class="hx-btn hx-btn-primary" onclick="quizTryAgain()">↻ Cuba Lagi</button>
        </div>
      </div>`;
  }
  if (st === 'revealed') {
    return `
      <div class="qfb qfb-reveal" role="status">
        <div class="qfb-title">💡 Jawapan betul: ${pmAnswerText(q, q.ans)}</div>
        <div class="qfb-text">Cara penyelesaian:</div>
        ${pmStepsHTML(q)}
      </div>`;
  }
  if (QuizState.attempts[i] > 0) {
    return `<div class="qfb qfb-retry" role="status">↻ Cuba sekali lagi. Ikut petunjuk Langkah 1, kemudian semak jawapan.</div>`;
  }
  return '';
}

// Feedback under the options (heuristic 9: help users recover from errors)
function renderQuizFeedback(q, st) {
  if (quizIsPm()) return renderPmFeedback(q, st);
  const i = QuizState.current;
  if (st === 'correct') {
    const tries = QuizState.attempts[i];
    return `
      <div class="qfb qfb-ok" role="status">
        <div class="qfb-title">✅ Betul!</div>
        <div class="qfb-text">${tries === 1
          ? '+1 markah. Teruskan ke soalan seterusnya.'
          : `Betul selepas ${tries} cubaan. Markah hanya diberi untuk cubaan pertama, tetapi anda sudah faham caranya!`}</div>
        ${q.exp ? `<div class="qfb-exp">${q.exp}</div>` : ''}
      </div>`;
  }
  if (st === 'wrong') {
    const d = diagnoseAnswer(q, QuizState.answers[i], QuizState.topic);
    const steps = d.steps.map((s, j) => `
      <li class="qfb-step ${j === d.stepIdx ? 'flag' : ''}">
        <span class="qfb-step-n">Langkah ${j + 1}</span>
        <span class="qfb-step-text">${s}</span>
        ${j === d.stepIdx ? '<span class="qfb-step-flag">⚠ Semak langkah ini</span>' : ''}
      </li>`).join('');
    return `
      <div class="qfb qfb-bad" role="alert">
        <div class="qfb-title">❌ Belum tepat — semak Langkah ${d.stepIdx + 1}</div>
        <div class="qfb-text">${d.why}</div>
        <ol class="qfb-steps">${steps}</ol>
        <div class="qfb-hint"><strong>💡 Petunjuk:</strong> ${d.steps[d.stepIdx]} Ulang semula dari Langkah 1 dan beri perhatian pada Langkah ${d.stepIdx + 1}.</div>
        <div class="qfb-actions">
          <button class="hx-btn hx-btn-secondary" onclick="quizReveal()">Tunjuk Jawapan</button>
          <button class="hx-btn hx-btn-primary" onclick="quizTryAgain()">↻ Cuba Lagi</button>
        </div>
      </div>`;
  }
  if (st === 'revealed') {
    const { steps } = stepsFor(q.q, QuizState.topic);
    return `
      <div class="qfb qfb-reveal" role="status">
        <div class="qfb-title">💡 Jawapan betul: ${QUIZ_LETTERS[q.ans]}. ${q.opts[q.ans]}</div>
        ${q.exp ? `<div class="qfb-exp">${q.exp}</div>` : ''}
        <div class="qfb-text">Cara penyelesaian:</div>
        <ol class="qfb-steps">${steps.map((s, j) => `<li class="qfb-step"><span class="qfb-step-n">Langkah ${j + 1}</span><span class="qfb-step-text">${s}</span></li>`).join('')}</ol>
      </div>`;
  }
  if (QuizState.attempts[i] > 0) {
    return `<div class="qfb qfb-retry" role="status">↻ Cuba sekali lagi. Pilihan yang sudah dicuba telah dipangkah.</div>`;
  }
  return '';
}

// Collapsible formula / worked example / hint panel (heuristic 6)
function renderQuizPanel(q) {
  const topic = QuizState.topic;
  if (!QuizState.panelOpen) {
    return `
      <aside class="quiz-panel collapsed">
        <button class="quiz-panel-toggle" onclick="quizTogglePanel()" aria-expanded="false">
          📐 <span>Formula &amp; Petunjuk</span>
        </button>
      </aside>`;
  }
  const steps = quizHintSteps(q);
  const shown = Math.min(QuizState.hints[QuizState.current], steps.length);
  const hintList = steps.slice(0, shown).map((s, j) => `
    <li class="qp-hint reveal"><span class="qp-hint-n">${j + 1}</span><span>${s}</span></li>`).join('');
  return `
    <aside class="quiz-panel" aria-label="Formula dan petunjuk">
      <div class="quiz-panel-head">
        <div class="quiz-panel-title">📐 Formula &amp; Petunjuk</div>
        <button class="quiz-panel-close" onclick="quizTogglePanel()" aria-expanded="true" title="Sembunyikan panel">Sembunyi ✕</button>
      </div>
      <details class="qp-sec" open>
        <summary>Formula berkaitan</summary>
        <div class="hx-formula-box">${formulaListHTML(topic)}</div>
      </details>
      <details class="qp-sec" open>
        <summary>Petunjuk langkah demi langkah</summary>
        ${shown ? `<ol class="qp-hints">${hintList}</ol>` : '<p class="qp-empty">Cuba dahulu. Buka petunjuk satu demi satu jika perlu.</p>'}
        ${shown < steps.length
          ? `<button class="hx-btn hx-btn-secondary qp-hint-btn" onclick="quizHint()">Tunjuk petunjuk ${shown + 1} daripada ${steps.length}</button>`
          : '<p class="qp-empty">Semua petunjuk telah dipaparkan.</p>'}
      </details>
      <details class="qp-sec">
        <summary>Contoh berlangkah</summary>
        ${exampleHTML(topic)}
      </details>
      <button class="tb-btn tb-help qp-help" onclick="HelpDrawer.open('${topic}')">${TB_ICONS.help}<span>Bantuan topik ini</span></button>
    </aside>`;
}

// ---------------------------------------------------------------------------
// RESULTS (heuristic 1: clear feedback — score, right/wrong, progress)
// ---------------------------------------------------------------------------
function renderQuizResults() {
  const { questions, status, attempts, answers } = QuizState;
  const score = quizScore();
  const total = questions.length;
  const pct = Math.round((score / total) * 100);
  const topic = DATA[QuizState.topic];
  let emoji = '😢';
  let msg = 'Cuba lagi!';
  if (pct >= 80) { emoji = '🎉'; msg = 'Hebat!'; }
  else if (pct >= 60) { emoji = '😊'; msg = 'Bagus!'; }
  else if (pct >= 40) { emoji = '🙂'; msg = 'Hampir berjaya!'; }

  const firstTry = score;
  const retryOk = status.filter((s, i) => s === 'correct' && attempts[i] > 1).length;
  const wrong = status.filter((s, i) => (s === 'wrong' || s === 'revealed' || (s === 'new' && attempts[i] > 0))).length;
  const skipped = attempts.filter(a => a === 0).length;

  const tp = Progress.topic(QuizState.topic);
  const tData = TINGKATAN_DATA.find(t => t.topics.includes(QuizState.topic));
  const tProg = tData ? Progress.tingkatan(tData) : null;

  const review = questions.map((q, i) => {
    const s = status[i];
    let kind = 'skip', icon = '—', label = 'Tidak dijawab';
    if (s === 'correct' && attempts[i] === 1) { kind = 'ok'; icon = '✓'; label = 'Betul'; }
    else if (s === 'correct') { kind = 'ok-retry'; icon = '↻'; label = `Betul selepas ${attempts[i]} cubaan`; }
    else if (attempts[i] > 0) { kind = 'bad'; icon = '✗'; label = 'Salah'; }
    const pm = quizIsPm();
    const yours = answers[i] === -1 ? '—'
      : (pm ? pmEsc(answers[i]) : `${QUIZ_LETTERS[answers[i]]}. ${q.opts[answers[i]]}`);
    const right = pm ? pmAnswerText(q, q.ans) : `${QUIZ_LETTERS[q.ans]}. ${q.opts[q.ans]}`;
    return `
      <li class="rv-item ${kind}">
        <div class="rv-icon" aria-hidden="true">${icon}</div>
        <div class="rv-body">
          <div class="rv-q"><span class="rv-num">S${i + 1}.</span> ${q.q}</div>
          <div class="rv-meta">
            <span class="rv-label">${label}</span>
            ${kind !== 'ok' ? `<span>Jawapan anda: <strong>${yours}</strong></span>` : ''}
            <span>Jawapan betul: <strong>${right}</strong></span>
          </div>
        </div>
      </li>`;
  }).join('');

  return `
    <div class="quiz-page">
      ${quizToolbar()}
      <div class="results-card results-card-wide">
        <div class="results-emoji">${emoji}</div>
        <div class="results-title">${msg}</div>
        <div class="results-score">
          <span class="results-correct">${score}</span>
          <span class="results-div">/</span>
          <span class="results-total">${total}</span>
        </div>
        <div class="results-pct">${pct}%</div>
        <div class="results-topic">${topic?.title || 'Kuiz'} · ${PRACTICE_MODES[QuizState.mode].label}</div>
        <div class="results-time">${QuizState.timeUp ? '⏰ Masa tamat — jawapan dihantar automatik' : `⏱ Masa digunakan: ${formatTime(QuizState.elapsed)} / ${formatTime(quizTimeLimit())}`}</div>

        <div class="rs-stats">
          <div class="rs-stat ok"><strong>${firstTry}</strong><span>Betul</span></div>
          <div class="rs-stat ok-retry"><strong>${retryOk}</strong><span>Betul selepas cubaan</span></div>
          <div class="rs-stat bad"><strong>${wrong}</strong><span>Salah</span></div>
          <div class="rs-stat skip"><strong>${skipped}</strong><span>Tidak dijawab</span></div>
        </div>

        <div class="rs-progress">
          <div class="hx-mini-label">Kemajuan anda</div>
          <div class="rs-progress-line">Markah terbaik topik ini: <strong>${tp.best != null ? tp.best : pct}%</strong>${(tp.best != null ? tp.best : pct) >= MASTERY_PCT ? ' · ✓ Dikuasai' : ` · Capai ${MASTERY_PCT}% untuk menguasai topik`}</div>
          ${tProg ? progressBar(tProg.mastered, tProg.total, `${tData.banner} — topik dikuasai:`) : ''}
        </div>

        <div class="results-actions">
          <button class="quiz-btn-retry" onclick="startQuiz('${QuizState.topic}', '${QuizState.mode}')">🔄 Cuba Semula</button>
          <button class="quiz-btn-home" onclick="App.go('lesson', '${QuizState.topic}')">📖 Ulang Kaji Topik</button>
          <button class="quiz-btn-home" onclick="App.go('practice')">▦ Menu Topik</button>
        </div>
        <button class="btn-trophy" onclick="App.go('scoreboard')">🏆 Carta Markah</button>
      </div>

      <div class="card rv-card">
        <div class="card-heading">Semakan jawapan</div>
        <ol class="rv-list">${review}</ol>
      </div>
    </div>`;
}

// ---------------------------------------------------------------------------
// QUIZ ACTIONS
// ---------------------------------------------------------------------------
// Pick an answer for the current question
function selectOption(idx) {
  const i = QuizState.current;
  const q = QuizState.questions[i];
  if (!q || QuizState.status[i] !== 'new') return;
  if (QuizState.wrongPicks[i].includes(idx)) return;
  QuizState.answers[i] = idx;
  QuizState.attempts[i]++;

  if (idx === q.ans) {
    QuizState.status[i] = 'correct';
    SFX.correct();
    showPopup('✅ Betul!', 'tahniah');
    setTimeout(() => {
      const card = document.querySelector('.quiz-card');
      if (card) card.classList.add('card-wiggle');
    }, 50);
  } else {
    QuizState.status[i] = 'wrong';
    QuizState.wrongPicks[i].push(idx);
    SFX.wrong();
    showPopup('❌ Belum tepat. Lihat penerangan.', 'salah');
    setTimeout(() => {
      const card = document.querySelector('.quiz-card');
      if (card) card.classList.add('card-shake');
    }, 50);
  }
  QuizState.score = quizScore();
  rerenderQuiz();
}

// Problem solving: keep what is typed, without redrawing (keeps focus)
function pmDraft(value) {
  QuizState.drafts[QuizState.current] = value;
}

// Problem solving: check the typed answer
function pmCheck() {
  const i = QuizState.current;
  const q = QuizState.questions[i];
  if (!q || QuizState.status[i] !== 'new') return;
  const typed = String(QuizState.drafts[i] || '').trim();
  if (!typed) {
    showPopup('✏️ Taip jawapan anda dahulu.', 'salah');
    const box = document.getElementById('pmInput');
    if (box) box.focus();
    return;
  }
  QuizState.answers[i] = typed;
  QuizState.attempts[i]++;
  const n = pmParse(typed);
  if (!isNaN(n) && Math.abs(n - q.ans) < 1e-9) {
    QuizState.status[i] = 'correct';
    SFX.correct();
    showPopup('✅ Betul!', 'tahniah');
  } else {
    QuizState.status[i] = 'wrong';
    SFX.wrong();
    showPopup('❌ Belum tepat. Lihat petunjuk.', 'salah');
    setTimeout(() => {
      const card = document.querySelector('.quiz-card');
      if (card) card.classList.add('card-shake');
    }, 50);
  }
  QuizState.score = quizScore();
  rerenderQuiz();
}

function quizTryAgain() {
  const i = QuizState.current;
  if (QuizState.status[i] !== 'wrong') return;
  QuizState.status[i] = 'new';
  if (quizIsPm()) {
    rerenderQuiz();
    const box = document.getElementById('pmInput');
    if (box) { box.focus(); box.select(); }
    return;
  }
  // Every remaining option already tried? Then show the answer instead.
  const left = QuizState.questions[i].opts.length - QuizState.wrongPicks[i].length;
  if (left <= 1) { quizReveal(); return; }
  rerenderQuiz();
}

function quizReveal() {
  const i = QuizState.current;
  QuizState.status[i] = 'revealed';
  rerenderQuiz();
}

function quizHint() {
  const i = QuizState.current;
  const steps = quizHintSteps(QuizState.questions[i]);
  QuizState.hints[i] = Math.min(steps.length, QuizState.hints[i] + 1);
  rerenderQuiz();
}

function quizTogglePanel() {
  QuizState.panelOpen = !QuizState.panelOpen;
  rerenderQuiz();
}

function quizJump(i) {
  if (i < 0 || i >= QuizState.questions.length) return;
  QuizState.current = i;
  rerenderQuiz();
}

function advanceQuestion() {
  if (QuizState.current < QuizState.questions.length - 1) {
    QuizState.current++;
    rerenderQuiz();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else {
    quizSubmit();
  }
}

function nextQuestion() {
  advanceQuestion();
}

function prevQuestion() {
  if (QuizState.current > 0) {
    QuizState.current--;
    rerenderQuiz();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

// Confirm before submitting (heuristic 5: error prevention)
function quizSubmit() {
  const left = quizUnanswered();
  const firstUnanswered = QuizState.attempts.findIndex(a => a === 0);
  Modal.open({
    icon: left ? '⚠️' : '📨',
    title: 'Hantar kuiz?',
    body: `<p class="hx-remind-msg">${left
      ? `Adakah anda pasti mahu menghantar? Anda mempunyai <strong>${left}</strong> soalan yang belum dijawab.`
      : 'Adakah anda pasti mahu menghantar? Semua soalan telah dijawab.'}</p>
      ${left ? '<p class="hx-modal-note">Soalan yang belum dijawab akan dikira salah.</p>' : ''}`,
    actions: [
      { label: left ? 'Jawab soalan yang tinggal' : 'Kembali menyemak',
        onClick: () => { if (firstUnanswered >= 0) quizJump(firstUnanswered); } },
      { label: 'Ya, Hantar', primary: true, onClick: quizFinish },
    ],
  });
}

function quizFinish() {
  QuizState.finished = true;
  if (QuizState.timerId) QuizState.elapsed = Math.min(quizTimeLimit(), Math.floor((Date.now() - QuizState.startTime) / 1000));
  stopTimer();
  QuizState.score = quizScore();
  // Save straight away: the "Carta Markah" button on the results screen
  // navigates without passing through another page.
  saveQuizResult();
  Progress.recordQuiz(QuizState.topic, Math.round((QuizState.score / QuizState.questions.length) * 100));
  rerenderQuiz();
  const app = document.getElementById('app');
  if (app) app.scrollTop = 0;
}

// Leaving a quiz in progress asks first (heuristic 3 + 5)
function quizExit(target) {
  const go = () => (target === 'menu' ? App.go('practice') : App.back('practice'));
  const answered = QuizState.attempts.filter(a => a > 0).length;
  if (QuizState.finished || answered === 0) { go(); return; }
  Modal.open({
    icon: '🚪',
    title: 'Keluar dari kuiz?',
    body: `<p class="hx-remind-msg">Anda sudah menjawab ${answered} daripada ${QuizState.questions.length} soalan. Markah setakat ini (${quizScore()}) akan disimpan dalam Carta Markah.</p>`,
    actions: [
      { label: 'Terus Menjawab' },
      { label: 'Ya, Keluar', primary: true, onClick: go },
    ],
  });
}

function quizRetry() {
  const restart = () => startQuiz(QuizState.topic, QuizState.mode);
  const answered = QuizState.attempts.filter(a => a > 0).length;
  if (QuizState.finished || answered === 0) { restart(); return; }
  Modal.open({
    icon: '↻',
    title: 'Mulakan semula kuiz?',
    body: '<p class="hx-remind-msg">Jawapan semasa akan dipadam dan anda akan mendapat set soalan baharu.</p>',
    actions: [
      { label: 'Batal' },
      { label: 'Ya, Mula Semula', primary: true, onClick: restart },
    ],
  });
}

function showPopup(text, type) {
  const existing = document.getElementById('quiz-popup');
  if (existing) existing.remove();
  const div = document.createElement('div');
  div.id = 'quiz-popup';
  div.className = `quiz-popup ${type}`;
  div.innerHTML = `<div class="popup-text">${text}</div>`;
  document.body.appendChild(div);
  setTimeout(() => div.classList.add('popup-show'), 10);
  setTimeout(() => { div.classList.remove('popup-show'); setTimeout(() => div.remove(), 400); }, 1200);
}

function renderQuiz() {
  // If no quiz active, start one for current topic
  // (initialise in place — navigating from inside render() would be re-entrant)
  if (!QuizState.started) initQuizState(state.topic);
  return renderQuizPage();
}

// ---------------------------------------------------------------------------
// SCOREBOARD
// ---------------------------------------------------------------------------

// Date in Bahasa Melayu, e.g. "26 Okt 2026".
// No "/" is used on purpose — a slash would be picked up by the fraction
// formatter and turn the date into a stacked fraction.
const BULAN_MS = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
function formatDateMS(d) {
  return `${d.getDate()} ${BULAN_MS[d.getMonth()]} ${d.getFullYear()}`;
}
const ScoreBoard = {
  data: JSON.parse(localStorage.getItem('algebrahub_scores') || '[]'),
  save() {
    localStorage.setItem('algebrahub_scores', JSON.stringify(this.data));
  },
  add(topic, score, total, time) {
    this.data.unshift({ topic, score, total, time: time || 0, date: formatDateMS(new Date()), pct: Math.round((score/total)*100) });
    if (this.data.length > 50) this.data = this.data.slice(0, 50);
    this.save();
  },
  clear() {
    this.data = [];
    this.save();
  }
};

function renderScoreBoard() {
  const entries = ScoreBoard.data;
  if (entries.length === 0) {
    return `
    <div class="scoreboard-page">
      ${pageToolbar({ back: "App.back('game')" })}
      <div class="section-heading">
        <h1>🏆 Carta <span class="g">Markah</span></h1>
        <p>Semua keputusan latihan anda disimpan di sini.</p>
      </div>
      <div class="scoreboard-empty">
        <div class="scoreboard-empty-icon">📋</div>
        <div>Belum ada keputusan lagi.</div>
        <div class="scoreboard-empty-sub">Cuba buat latihan dulu!</div>
        <button class="quiz-btn-next" onclick="App.go('practice')" style="margin-top:18px">Mula Latihan →</button>
      </div>
    </div>`;
  }

  const rows = entries.map((e, i) => {
    const pct = e.pct;
    let color = '#EF4444';
    if (pct >= 80) color = '#10B981';
    else if (pct >= 60) color = '#F59E0B';
    else if (pct >= 40) color = '#3B82F6';
    return `
    <div class="sb-row">
      <div class="sb-rank">${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i+1}`}</div>
      <div class="sb-topic">${DATA[e.topic]?.title || e.topic}</div>
      <div class="sb-score no-frac">${e.score}/${e.total}</div>
      <div class="sb-pct" style="color:${color}">${pct}%</div>
      <div class="sb-time">${e.time ? formatTime(e.time) : "—"}</div>
      <div class="sb-date no-frac">${e.date}</div>
    </div>`;
  }).join('');

  return `
    <div class="scoreboard-page">
      ${pageToolbar({ back: "App.back('game')" })}
      <div class="section-heading">
        <h1>🏆 Carta <span class="g">Markah</span></h1>
        <p>Semua keputusan latihan anda disimpan di sini.</p>
      </div>
      <div class="scoreboard-header-row">
        <div class="sb-col-title">Topik</div>
        <div class="sb-col-title">Skor</div>
        <div class="sb-col-title">Peratus</div>
        <div class="sb-col-title">Masa</div>
        <div class="sb-col-title sb-date-col">Tarikh</div>
      </div>
      <div class="sb-list">${rows}</div>
      <div class="sb-clear-wrap">
        <button class="sb-clear-btn" onclick="if(confirm('Padam semua rekod?')){ScoreBoard.clear();render();}">🗑 Padam Rekod</button>
      </div>
    </div>`;
}

// Save the score when the user leaves the quiz before finishing it
const _origGo = App.go.bind(App);
App.go = function(view, param) {
  if (QuizState.started && view !== 'quiz') {
    // Navigating away mid-quiz — bank whatever was scored so far
    saveQuizResult();
    QuizState.started = false;
  }
  _origGo(view, param);
};

// ---------------------------------------------------------------------------
// GAME DATA — drag & drop terms + definitions (from notes pages)
// ---------------------------------------------------------------------------
const GAME_DATA = {
  dragdrop: [
    { term: "Kecerunan", def: "Nisbah jarak mencancang dengan jarak mengufuk garis", icon: "📈" },
    { term: "Punca", def: "Nilai x di mana graf memotong paksi-x", icon: "✖" },
    { term: "Pintasan-y", def: "Nilai y di mana garis memotong paksi-y", icon: "📍" },
    { term: "Pekali", def: "Nombor yang mendarab pemboleh ubah", icon: "🔢" },
    { term: "Pemalar", def: "Nilai tetap tanpa pemboleh ubah", icon: "🔒" },
    { term: "Parabola", def: "Graf berbentuk U bagi fungsi kuadratik", icon: "⌣" },
    { term: "Indeks", def: "Kuasa atau eksponen suatu nombor", icon: "ⁿ" },
    { term: "Matriks", def: "Susunan nombor dalam baris dan lajur", icon: "▦" },
    { term: "Punca Kuasa Dua", def: "Nombor yang didarab dengan dirinya sendiri", icon: "√" },
    { term: "Kuasa Dua Sempurna", def: "Hasil darab nombor dengan dirinya sendiri: 1, 4, 9, 16, 25...", icon: "²" },
    { term: "Nisbah", def: "Perbandingan dua kuantiti, contoh a : b", icon: "⚖" },
  ],
  wordmatch: [
    { term: "Cerun", def: "Kecerunan garis, naik atas turun", icon: "📐" },
    { term: "Punca", def: "Di mana graf memotong paksi-x", icon: "✖" },
    { term: "Puncak", def: "Titik pusingan maksimum atau minimum parabola", icon: "⬆" },
    { term: "Pemalar", def: "Istilah tanpa pemboleh ubah", icon: "🔒" },
    { term: "Pintasan-y", def: "Titik garis memotong paksi-y", icon: "📍" },
    { term: "Indeks", def: "Kuasa dalam pendaraban berulang (aⁿ)", icon: "ⁿ" },
    { term: "Faktor", def: "Pembahagi yang tepat bagi suatu ungkapan", icon: "÷" },
    { term: "Ubahan", def: "Hubungan antara dua kuantiti yang berubah", icon: "↗" },
    { term: "Kadar", def: "Nilai perubahan bagi setiap 1 unit", icon: "⚡" },
    { term: "Kadaran", def: "a/b = c/d → ad = bc", icon: "📐" },
    { term: "FSTB", def: "Faktor Sepunya Terbesar", icon: "🔢" },
    { term: "Perkara Rumus", def: "Pemboleh ubah yang berdiri sendiri di hadapan persamaan", icon: "S=" },
  ],
};

// ---------------------------------------------------------------------------
// GAME STATE
// ---------------------------------------------------------------------------

// Tetapan Lumba Laju Algebra.
// (Dihantar di sini kerana GameState sudah menggunakan nilai-nilai ini di bawah.)
const SPEEDRACE_TIME_SECONDS = 300;    // Ujian Masa — 5 minit
const SPEEDRACE_MAX_LIVES = 6;         // Jumlah unit nyawa (setiap unit = ½ hati)
const SPEEDRACE_HEARTS = 3;            // Bilangan hati yang dipaparkan di skrin
const SPEEDRACE_UNITS_PER_HEART = 2;   // Setiap hati mengandungi 2 unit (penuh + separuh)
const SPEEDRACE_LOSS_PER_WRONG = 1;    // Setiap jawapan salah hilang 1 unit (½ hati)

const GameState = {
  dragdrop: { score: 0, matched: 0, total: 0, items: [], selected: null },
  wordmatch: { score: 0, matched: 0, total: 0, items: [], selTerm: null, selDef: null },
  rocket: { phase: 'menu', mission: 1, questions: [], current: 0, score: 0, lives: 3, streak: 0, maxStreak: 0, fuel: 0, fuelFrom: 0, animateMove: false, answers: [], startTime: null, questionsDone: 0, correctCount: 0, wrongCount: 0 },
  speedrace: { phase: 'menu', mode: 'time', questions: [], current: 0, score: 0, combo: 0, maxCombo: 0, lives: SPEEDRACE_MAX_LIVES, answers: [], timeLeft: SPEEDRACE_TIME_SECONDS, startTime: null, deadline: null, qDone: 0, correctCount: 0, wrongCount: 0, speed: 0, trackPos: 0, trackFrom: 0, animateMove: false },
};

// ---------------------------------------------------------------------------
// GAME — landing
// ---------------------------------------------------------------------------
function renderGame() {
  return `
    <div class="section-heading">
      <h1>Algebra <span class="g">Permainan</span></h1>
      <p>Belajar sambil bermain — pilih permainan untuk dimulakan.</p>
    </div>
    <div class="scoreboard-link-wrap">
      <button class="scoreboard-link-btn" onclick="App.go('scoreboard')">
        🏆 Carta Markah
      </button>
    </div>
    <div class="games-grid">
      <button class="game-card" onclick="askStartGame('dragdrop')">
        <div class="game-card-banner dragdrop">
          <div class="game-banner-icon">🖱️</div>
          <div class="game-banner-label">SERET & LEPAS</div>
        </div>
        <div class="game-card-body">
          <div class="game-card-title">Seret &amp; Lepas</div>
          <div class="game-card-desc">Seret setiap istilah algebra ke definisi yang sepadan.</div>
        </div>
      </button>
      <button class="game-card" onclick="askStartGame('wordmatch')">
        <div class="game-card-banner wordmatch">
          <div class="game-banner-icon">🎯</div>
          <div class="game-banner-label">PADANAN</div>
        </div>
        <div class="game-card-body">
          <div class="game-card-title">Padanan Kata</div>
          <div class="game-card-desc">Hubungkan setiap istilah di kiri dengan maknanya di kanan.</div>
        </div>
      </button>
      <button class="game-card" onclick="askStartGame('rocket')">
        <div class="game-card-banner rocket-banner">
          <div class="game-banner-icon">🚀</div>
          <div class="game-banner-label">ROKET</div>
        </div>
        <div class="game-card-body">
          <div class="game-card-title">Misi Algebra Roket</div>
          <div class="game-card-desc">Jawab soalan algebra untuk melancarkan roket dan jelajahi planet!</div>
        </div>
      </button>
      <button class="game-card" onclick="askStartGame('speedrace')">
        <div class="game-card-banner speedrace-banner">
          <div class="game-banner-icon">🏎️</div>
          <div class="game-banner-label">LUMBA</div>
        </div>
        <div class="game-card-body">
          <div class="game-card-title">Lumba Laju Algebra</div>
          <div class="game-card-desc">Selesaikan soalan algebra untuk memecut kereta lumba!</div>
        </div>
      </button>
    </div>

    <div class="learn-owl-wrap" id="learnOwlWrap">
      <div class="learn-owl-base">
        <img src="image/owl.png" class="learn-owl-img owl-img" alt="Algi">
      </div>
      <div class="learn-owl-bubble" id="learnOwlBubble">
        <div class="learn-owl-bubble-header">
          <span class="owl-bubble-dot"></span>
          Algi 🦉
        </div>
        <div class="learn-owl-bubble-text" id="learnOwlText"></div>
      </div>
    </div>
  `;
}

function initGameOwl() {
  initPageOwl("Sudahkah anda bersedia? Jom kita bermain.", "main-audio");
}

// Fisher-Yates shuffle
function gShuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------------------------------------------------------------------------
// Markah permainan: setiap jawapan betul = +50 markah (tiada bonus).
// Jawapan salah tidak menolak markah (0).
// ---------------------------------------------------------------------------
const GAME_POINTS = 50;

// Skema jawapan — senarai istilah dan definisi yang betul, dipaparkan
// selepas pelajar selesai menjawab (Seret & Lepas dan Padanan Kata).
function gameAnswerKeyHTML(rows) {
  return `
    <div class="game-key-card">
      <div class="game-key-title">📋 Skema Jawapan</div>
      <div class="game-key-list">
        ${rows.map((r, i) => `
          <div class="game-key-row ${r.status || ""}">
            <div class="game-key-num">${i + 1}</div>
            <div class="game-key-body">
              <div class="game-key-term">${r.icon || ""} ${r.term}</div>
              <div class="game-key-def">${r.def}</div>
              ${r.note ? `<div class="game-key-note">${r.note}</div>` : ""}
            </div>
            ${r.status === "ok" ? `<div class="game-key-mark ok">✓</div>`
              : r.status === "bad" ? `<div class="game-key-mark bad">✗</div>` : ""}
          </div>`).join("")}
      </div>
    </div>`;
}

// ---------------------------------------------------------------------------
// DRAG & DROP — fully working
// ---------------------------------------------------------------------------
function initDragDrop() {
  const pool = gShuffle(GAME_DATA.dragdrop).slice(0, 6);
  // Each term carries its own state: 'pending' | 'matched' | 'failed'.
  // A term only ever gets ONE attempt — once it has been dropped it is
  // locked and can never be dragged again. `droppedOn` remembers which
  // definition box it was dropped on, for the review screen.
  const items = pool.map(i => ({ ...i, state: 'pending', droppedOn: null }));
  // Each definition box also remembers wrong attempts: `failed` marks the
  // box as red and `failedTerms` lists the terms wrongly dropped there.
  const defs = gShuffle(items.map(i => ({
    term: i.term, def: i.def, icon: i.icon,
    matched: false, failed: false, failedTerms: [],
  })));
  GameState.dragdrop = {
    items,
    defs,
    matched: 0,
    total: items.length,
    score: 0,
    dragged: null,
    attempted: 0,   // how many terms have already had their one attempt
    // 'play' -> 'review' (semak kesalahan dulu) -> 'score' (baru tunjuk markah)
    phase: 'play',
  };
}

function ddShowScore() {
  GameState.dragdrop.phase = 'score';
  render();
}
function ddShowReview() {
  GameState.dragdrop.phase = 'review';
  render();
}

// Semakan selepas soalan terakhir: setiap definisi — jawapan pelajar
// berbanding jawapan betul.
function renderDragDropReview(gs) {
  const wrong = gs.total - gs.matched;
  const rows = gs.defs.map(d => {
    // Istilah salah yang pernah dilepaskan di sini tetap ditunjukkan,
    // walaupun kotak ini kemudiannya dijawab dengan betul.
    const parts = d.failedTerms.map(t => `<span class="dd-rv-bad">${t} ✗</span>`);
    if (d.matched) parts.push(`<span class="dd-rv-ok">${d.term} ✓</span>`);
    const yours = parts.length ? parts.join(" ") : `<span class="dd-rv-none">— tiada jawapan —</span>`;
    const ok = d.matched && !d.failedTerms.length;
    return `
      <div class="dd-rv-row ${ok ? 'ok' : 'bad'}">
        <div class="dd-rv-def">${d.icon} ${d.def}</div>
        <div class="dd-rv-cols">
          <div><div class="dd-rv-label">Jawapan anda</div>${yours}</div>
          <div><div class="dd-rv-label">Jawapan betul</div><span class="dd-rv-key">${d.term}</span></div>
        </div>
      </div>`;
  }).join('');

  return `
    <div class="dd-card dd-review">
      <div class="dd-rv-head">
        <div class="dd-rv-title">${wrong === 0 ? '🎉 Semua jawapan betul!' : `🔍 Semak kesalahan anda`}</div>
        <div class="dd-rv-sub">${wrong === 0
          ? 'Tiada kesalahan. Lihat skema jawapan di bawah, kemudian lihat markah anda.'
          : `Anda ada <strong>${wrong}</strong> kesalahan. Kotak merah menunjukkan jawapan yang salah dan jawapan yang betul.`}</div>
      </div>
      <div class="dd-rv-list">${rows}</div>
      ${gameAnswerKeyHTML(gs.items.map(i => ({ icon: i.icon, term: i.term, def: i.def })))}
      <div class="game-complete-actions">
        <button class="game-btn-play" onclick="ddShowScore()">Lihat Markah →</button>
      </div>
    </div>`;
}

function renderDragDrop() {
  const gs = GameState.dragdrop;
  if (!gs.items.length) { initDragDrop(); return renderDragDrop(); }

  const termsHTML = gs.items.map((item, i) => {
    if (item.state === 'matched') {
      return `<div class="dd-term dd-term-used" title="${item.def}">${item.icon} ${item.term} ✓</div>`;
    }
    if (item.state === 'failed') {
      return `<div class="dd-term dd-term-failed" title="Cubaan ini sudah digunakan">${item.icon} ${item.term} ✗</div>`;
    }
    return `<div class="dd-term dd-term-active" draggable="true" data-term="${item.term}"
        ondragstart="ddDragStart(event)" ondragend="ddDragEnd(event)">${item.icon} ${item.term}</div>`;
  }).join('');

  const defsHTML = gs.defs.map((item, i) => {
    if (item.matched) {
      return `<div class="dd-target dd-target-done">
        <div class="dd-target-icon">${item.icon}</div>
        <div class="dd-target-def">${item.def}</div>
        <div class="dd-target-matched">${item.term} ✓</div>
      </div>`;
    }
    // A term was wrongly dropped here — the box turns red and shows which
    // term was misplaced. It still accepts a drop, so the correct term can
    // still be placed here later.
    if (item.failed) {
      return `<div class="dd-target dd-target-failed ${gs.dragover === i ? 'dd-target-over' : ''}"
        ondragover="ddDragOver(event,${i})" ondrop="ddDrop(event,${i})"
        ondragleave="ddDragLeave(event)">
        <div class="dd-target-icon">${item.icon}</div>
        <div class="dd-target-def">${item.def}</div>
        <div class="dd-target-mismatch">✗ ${item.failedTerms[item.failedTerms.length - 1]}</div>
      </div>`;
    }
    return `<div class="dd-target ${gs.dragover === i ? 'dd-target-over' : ''}"
      ondragover="ddDragOver(event,${i})" ondrop="ddDrop(event,${i})"
      ondragleave="ddDragLeave(event)">
      <div class="dd-target-icon">${item.icon}</div>
      <div class="dd-target-def">${item.def}</div>
      <div class="dd-drop-zone">⬇ Seret ke sini</div>
    </div>`;
  }).join('');

  const done = gs.attempted >= gs.total;
  if (done && gs.phase === 'play') gs.phase = 'review';
  const allCorrect = gs.matched === gs.total;
  // Markah disembunyikan sehingga pelajar selesai menyemak kesalahan
  const showScore = !done || gs.phase === 'score';

  let body;
  if (!done) {
    body = `
        <div class="dd-card">
          <div class="dd-instructions">Seret istilah di bawah ke kotak definisi yang sepadan. Setiap istilah hanya boleh dicuba sekali.</div>
          <div class="dd-bank">${termsHTML}</div>
          <div class="dd-targets">${defsHTML}</div>
        </div>`;
  } else if (gs.phase === 'review') {
    body = renderDragDropReview(gs);
  } else {
    body = `
        <div class="game-complete-card">
          <div class="game-complete-emoji">${allCorrect ? '🎉' : '💪'}</div>
          <div class="game-complete-title">${allCorrect ? 'Tahniah!' : 'Cuba Lagi!'}</div>
          <div class="game-complete-score no-frac">Markah: ${gs.score} / ${gs.total * GAME_POINTS}</div>
          <div class="game-complete-sub">${allCorrect
            ? 'Semua istilah telah dipadankan!'
            : `${gs.matched} daripada ${gs.total} istilah berjaya dipadankan.`}</div>
          <div class="game-complete-actions">
            <button class="game-btn-back" onclick="ddShowReview()">🔍 Lihat Semakan</button>
            <button class="game-btn-play" onclick="initDragDrop();render();">🔄 Main Lagi</button>
            <button class="game-btn-back" onclick="App.go('game')">← Menu</button>
          </div>
        </div>`;
  }

  return `
    <div class="game-page">
      ${pageToolbar({ back: "App.go('game')", retry: "initDragDrop();render();" })}
      <div class="game-page-header">
        <div class="game-page-title">🖱️ Seret &amp; Lepas</div>
        <div class="stat-badges">
          ${showScore ? `<div class="stat-badge gold">⭐ ${gs.score} markah</div>` : ''}
          <div class="stat-badge purple no-frac">✅ ${gs.matched}/${gs.total}</div>
        </div>
      </div>
      ${body}
    </div>`;
}

function ddDragStart(e) {
  const gs = GameState.dragdrop;
  const term = e.target.dataset.term;
  const item = gs.items.find(i => i.term === term);
  // Only a term that has not had its one attempt yet may be dragged
  if (!item || item.state !== 'pending') { e.preventDefault(); return; }
  gs.dragged = term;
  e.target.classList.add('dd-term-dragging');
  e.dataTransfer.effectAllowed = 'move';
}
function ddDragEnd(e) {
  e.target.classList.remove('dd-term-dragging');
  GameState.dragdrop.dragover = null;
}
function ddDragOver(e, i) {
  e.preventDefault();
  GameState.dragdrop.dragover = i;
  e.dataTransfer.dropEffect = 'move';
}
function ddDragLeave(e) {}
function ddDrop(e, defIndex) {
  e.preventDefault();
  const gs = GameState.dragdrop;
  const term = gs.dragged;
  if (!term) return;
  const def = gs.defs[defIndex];
  if (def.matched) return;
  const item = gs.items.find(i => i.term === term);
  // One attempt only — a term that has already been tried cannot be dropped again
  if (!item || item.state !== 'pending') return;
  item.droppedOn = defIndex;

  if (def.term === term) {
    item.state = 'matched';
    def.matched = true;
    // The box was wrong before but is now solved — clear the red flag
    def.failed = false;
    gs.matched++;
    gs.score += GAME_POINTS;
    SFX.correct();
    showPopup('✅ Betul!', 'tahniah');
  } else {
    // Warning only — the correct answer is revealed only in the review
    // after the last term. This term is locked so it cannot be retried.
    item.state = 'failed';
    def.failed = true;
    def.failedTerms.push(term);
    // Jawapan salah tidak menolak markah.
    SFX.wrong();
    showPopup('❌ Salah! Cuba istilah yang lain.', 'salah');
  }
  gs.attempted++;
  gs.dragged = null;
  gs.dragover = null;
  render();
}

// ---------------------------------------------------------------------------
// WORD MATCH — fully working
// ---------------------------------------------------------------------------
function initWordMatch() {
  const pool = gShuffle(GAME_DATA.wordmatch).slice(0, 6).map(i => ({ ...i, matched: false, failed: false, pickedDef: null }));
  GameState.wordmatch = {
    items: pool,
    matched: 0,
    total: pool.length,
    score: 0,
    selTerm: null,
    selDef: null,
    termPairs: pool.map(i => i.term),
    defPairs: gShuffle(pool.map(i => i.def)),
  };
}

function renderWordMatch() {
  const gs = GameState.wordmatch;
  if (!gs.items.length) { initWordMatch(); return renderWordMatch(); }

  const termsHTML = gs.termPairs.map((term, i) => {
    const item = gs.items.find(x => x.term === term);
    const isMatched = gs.items.some(x => x.term === term && x.matched);
    const isSelected = gs.selTerm === term;
    if (isMatched) return `<div class="wm-item wm-item-matched">${item.icon} ${term} ✓</div>`;
    // Satu cubaan sahaja — istilah yang salah dikunci dan tidak boleh dijawab lagi
    if (item.failed) return `<div class="wm-item wm-item-failed" title="Cubaan ini sudah digunakan">${item.icon} ${term} ✗</div>`;
    return `<div class="wm-item wm-item-term ${isSelected ? 'wm-item-sel' : ''}" onclick="wmSelectTerm('${term}')">${item.icon} ${term}</div>`;
  }).join('');

  const defsHTML = gs.defPairs.map((def, i) => {
    const isMatched = gs.items.some(x => x.def === def && x.matched);
    const isSelected = gs.selDef === def;
    const item = gs.items.find(x => x.def === def);
    if (isMatched) return `<div class="wm-item wm-item-matched wm-item-def">${item.icon} ${def} ✓</div>`;
    return `<div class="wm-item wm-item-def ${isSelected ? 'wm-item-sel' : ''}" onclick="wmSelectDef('${def}')">${item.icon} ${def}</div>`;
  }).join('');

  const wrongCount = gs.items.filter(x => x.failed).length;
  const done = gs.matched + wrongCount >= gs.total;
  const allCorrect = gs.matched === gs.total;
  return `
    <div class="game-page">
      ${pageToolbar({ back: "App.go('game')", retry: "initWordMatch();render();" })}
      <div class="game-page-header">
        <div class="game-page-title">🎯 Padanan Kata</div>
        <div class="stat-badges">
          <div class="stat-badge gold">⭐ ${gs.score} markah</div>
          <div class="stat-badge purple no-frac">✅ ${gs.matched}/${gs.total}</div>
        </div>
      </div>

      ${done ? `
        <div class="game-complete-card">
          <div class="game-complete-emoji">${allCorrect ? '🎉' : '💪'}</div>
          <div class="game-complete-title">${allCorrect ? 'Tahniah!' : 'Cuba Lagi!'}</div>
          <div class="game-complete-score no-frac">Markah: ${gs.score} / ${gs.total * GAME_POINTS}</div>
          <div class="game-complete-sub">${allCorrect
            ? 'Semua padanan betul!'
            : `${gs.matched} daripada ${gs.total} istilah berjaya dipadankan.`}</div>
        </div>
        ${gameAnswerKeyHTML(gs.items.map(i => ({
          icon: i.icon, term: i.term, def: i.def,
          status: i.failed ? 'bad' : 'ok',
          note: i.failed ? `Jawapan anda: <s>${i.pickedDef}</s>` : 'Betul.',
        })))}
        <div class="game-complete-actions">
          <button class="game-btn-play" onclick="initWordMatch();render();">🔄 Main Lagi</button>
          <button class="game-btn-back" onclick="App.go('game')">← Menu</button>
        </div>` : `
        <div class="wm-card">
          <div class="wm-instructions">${gs.selTerm && gs.selDef ? '✔ Padankan sekarang!' : gs.selTerm ? '▶ Pilih definisi di kanan' : gs.selDef ? '▶ Pilih istilah di kiri' : 'Pilih istilah di kiri, kemudian definisi di kanan. Setiap istilah hanya boleh dicuba sekali.'}</div>
          <div class="wm-columns-wm">
            <div class="wm-col-wm">
              <div class="wm-col-label">📝 Istilah</div>
              ${termsHTML}
            </div>
            <div class="wm-divider">
              <svg width="24" height="120" viewBox="0 0 24 120" fill="none" stroke="#C9B6F6" stroke-width="2" stroke-dasharray="4 4"><path d="M4 10h16M4 60h16M4 110h16"/></svg>
            </div>
            <div class="wm-col-wm">
              <div class="wm-col-label">📖 Definisi</div>
              ${defsHTML}
            </div>
          </div>
        </div>`}
    </div>`;
}

function wmSelectTerm(term) {
  const gs = GameState.wordmatch;
  if (gs.items.some(x => x.term === term && (x.matched || x.failed))) return;
  gs.selTerm = gs.selTerm === term ? null : term;
  if (gs.selTerm && gs.selDef) tryMatchWM();
  render();
}

function wmSelectDef(def) {
  const gs = GameState.wordmatch;
  if (gs.items.some(x => x.def === def && x.matched)) return;
  gs.selDef = gs.selDef === def ? null : def;
  if (gs.selTerm && gs.selDef) tryMatchWM();
  render();
}

function tryMatchWM() {
  const gs = GameState.wordmatch;
  const term = gs.selTerm;
  const def = gs.selDef;
  const item = gs.items.find(x => x.term === term);
  if (!item || item.matched || item.failed) { gs.selTerm = null; gs.selDef = null; return; }

  if (item && item.def === def) {
    item.matched = true;
    gs.matched++;
    gs.score += GAME_POINTS;
    SFX.correct();
    showPopup('✅ Betul!', 'tahniah');
  } else {
    // Satu cubaan sahaja: istilah ini dikunci dan tidak boleh dijawab lagi.
    // Jawapan salah tidak menolak markah.
    if (item) { item.failed = true; item.pickedDef = def; }
    SFX.wrong();
    showPopup('❌ Salah! Istilah ini tidak boleh dijawab lagi.', 'salah');
  }
  gs.selTerm = null;
  gs.selDef = null;
}

// ---------------------------------------------------------------------------
// MAIN RENDER DISPATCH
// ---------------------------------------------------------------------------
function render() {
  renderNav();

  const renderers = {
    home:      renderHome,
    learning:  renderLearning,
    topics:    renderTopics,
    lesson:    renderLesson,
    practice:  renderPractice,
    quiz:      renderQuiz,
    ujian:     renderUjian,
    game:      renderGame,
    dragdrop:  renderDragDrop,
    wordmatch: renderWordMatch,
    scoreboard: renderScoreBoard,
    rocket:    renderRocket,
    speedrace: renderSpeedRace,
    help:      renderHelp,
  };

  // Lesson and quiz pages hide the decorative floating symbols so the
  // maths is the only thing competing for attention (heuristic 8).
  document.body.classList.toggle("focus-view", state.view === "lesson" || state.view === "quiz");
  if (Modal.isOpen()) Modal.close(true);

  document.getElementById("app").innerHTML = (
    renderers[state.view] || renderHome
  )();

  // Convert every "a/b" on the freshly rendered page into a stacked fraction.
  applyFractionFormat(document.getElementById("app"));

  if (state.view === "home")     setTimeout(initOwlGreeting,  200);
  if (state.view === "learning") setTimeout(initLearningOwl,  300);
  if (state.view === "topics")   setTimeout(initTopicOwl,     300);
  if (state.view === "practice") setTimeout(initPracticeOwl,  300);
  if (state.view === "game")     setTimeout(initGameOwl,      300);
  if (state.view === "help")     initHelpPage();
}

// ---------------------------------------------------------------------------
// LATIHAN — Tingkatan filter (hides sections in place so the owl and the
// scroll position are not reset)
// ---------------------------------------------------------------------------
function setPracticeFilter(id) {
  state.practiceFilter = id;
  document.querySelectorAll(".practice-section").forEach(sec => {
    sec.hidden = !(id === "all" || sec.getAttribute("data-ting") === id);
  });
  document.querySelectorAll(".practice-controls .hx-chip").forEach(chip => {
    const m = (chip.getAttribute("onclick") || "").match(/'([^']+)'/);
    chip.classList.toggle("active", !!m && m[1] === id);
  });
}

// ---------------------------------------------------------------------------
// UJIAN — same reminder before starting, same confirmation dialog on submit
// (ujian.js is loaded before this file, so its functions can be wrapped)
// ---------------------------------------------------------------------------
if (typeof startUjian === "function") {
  const _startUjian = startUjian;
  startUjian = function (setIndex) {
    const set = UJIAN_SETS[setIndex];
    StartGuard.ask({
      kind: "ujian",
      title: `Ujian: Kertas ${set ? set.title : ""}`,
      onStart: () => _startUjian(setIndex),
      revise: () => App.go("learning"),
    });
  };
}
if (typeof confirmSubmitUjian === "function") {
  confirmSubmitUjian = function () {
    const total = UjianState.questions.length;
    const left = total - ujianAnsweredCount();
    Modal.open({
      icon: left ? "⚠️" : "📨",
      title: "Serah jawapan?",
      body: `<p class="hx-remind-msg">${left
        ? `Adakah anda pasti mahu menghantar? Anda mempunyai <strong>${left}</strong> soalan yang belum dijawab.`
        : "Adakah anda pasti mahu menghantar? Semua soalan telah dijawab."}</p>
        ${left ? '<p class="hx-modal-note">Soalan yang tidak dijawab akan dikira salah.</p>' : ""}`,
      actions: [
        { label: "Kembali Menjawab" },
        { label: "Ya, Hantar", primary: true, onClick: () => submitUjian(false) },
      ],
    });
  };
}

// ===========================================================================
// ROCKET ALGEBRA MISSION
// ===========================================================================

// Load saved progress
function rocketLoadProgress() {
  try {
    return JSON.parse(localStorage.getItem('algebraHub.rocket')) || { unlocked: [1], bestScores: {} };
  } catch { return { unlocked: [1], bestScores: {} }; }
}
function rocketSaveProgress(data) {
  try { localStorage.setItem('algebraHub.rocket', JSON.stringify(data)); } catch {}
}

function initRocketMenu(mapAnim) {
  GameState.rocket = { phase: 'menu', mission: 1, questions: [], current: 0, score: 0, lives: 3, streak: 0, maxStreak: 0, fuel: 0, fuelFrom: 0, animateMove: false, answers: [], startTime: null, questionsDone: 0, correctCount: 0, wrongCount: 0, mapAnim: mapAnim || null };
}

// Buka peta misi. Jika `from` & `to` diberi, roket terbang dari planet
// misi `from` ke planet misi `to` (selepas misi berjaya).
function rocketShowMap(from, to) {
  initRocketMenu(from && to ? { from, to } : null);
  document.getElementById("app").innerHTML = renderRocket();
}

// ── PETA MISI ───────────────────────────────────────────────────────────
// Tiga planet disambung oleh laluan melengkung. Roket berada di misi
// tertinggi yang sudah dibuka; selepas misi berjaya ia terbang ke planet
// seterusnya (animateMotion SVG) dan planet itu "terbuka".
const ROCKET_MAP_NODES = [{ x: 90, y: 170 }, { x: 320, y: 110 }, { x: 550, y: 60 }];
const ROCKET_MAP_SEGS = [
  "M90 170 Q 200 40 320 110",
  "M320 110 Q 440 190 550 60",
];
function rocketMapHTML(prog, anim) {
  const icons = ['🪐', '🌍', '🚀'];
  const colors = ['#10B981', '#3B82F6', '#8B5CF6'];
  const highest = Math.max(...prog.unlocked);
  const at = anim ? anim.to : highest;
  const roadDone = (i) => prog.unlocked.includes(i + 2);   // laluan i -> i+1 sudah dibuka

  const segs = ROCKET_MAP_SEGS.map((d, i) => {
    const animating = anim && anim.from === i + 1 && anim.to === i + 2;
    return `<path d="${d}" class="rm-road"/>
      <path d="${d}" class="rm-road-done${animating ? ' rm-road-draw' : ''}" ${roadDone(i) ? '' : 'style="display:none"'} pathLength="1"/>`;
  }).join('');

  const nodes = ROCKET_MAP_NODES.map((p, i) => {
    const lvl = i + 1;
    const unlocked = prog.unlocked.includes(lvl);
    const arriving = anim && anim.to === lvl;
    const best = prog.bestScores[lvl] || 0;
    return `
      <g class="rm-node ${unlocked ? 'open' : 'locked'}${arriving ? ' rm-arrive' : ''}${lvl === at ? ' rm-current' : ''}"
         ${unlocked ? `onclick="initRocketMission(${lvl})" role="button" tabindex="0"` : ''}
         transform="translate(${p.x} ${p.y})" style="--mc:${colors[i]}">
        <circle r="34" class="rm-glow"/>
        <circle r="26" class="rm-planet"/>
        <text class="rm-icon" y="9" text-anchor="middle">${unlocked || arriving ? icons[i] : '🔒'}</text>
        <text class="rm-label" y="52" text-anchor="middle">Misi ${lvl}</text>
        <text class="rm-sub" y="68" text-anchor="middle">${unlocked ? `🏆 ${best}` : 'Kunci'}</text>
      </g>`;
  }).join('');

  // Roket: terbang sepanjang laluan jika ada animasi, jika tidak duduk di planet semasa
  // Emoji 🚀 menghala ke kanan-atas (−45°); putar +45° supaya menghala
  // ke arah laluan apabila rotate="auto".
  const glyph = `<text class="rm-rocket-glyph" text-anchor="middle" y="8">🚀</text>`;
  let rocket;
  if (anim && ROCKET_MAP_SEGS[anim.from - 1]) {
    rocket = `<g transform="translate(0 -38)"><g class="rm-rocket">
      <g transform="rotate(45)">${glyph}</g>
      <animateMotion dur="2s" begin="0s" fill="freeze" rotate="auto" calcMode="spline"
        keyPoints="0;1" keyTimes="0;1" keySplines="0.45 0 0.25 1"
        path="${ROCKET_MAP_SEGS[anim.from - 1]}"/>
    </g></g>`;
  } else {
    const p = ROCKET_MAP_NODES[at - 1];
    rocket = `<g transform="translate(${p.x} ${p.y - 38})"><g class="rm-rocket rm-rocket-idle">${glyph}</g></g>`;
  }

  return `
    <div class="rocket-map">
      <div class="rocket-map-title">🗺️ Peta Misi</div>
      <svg class="rocket-map-svg" viewBox="0 0 640 250" role="img" aria-label="Peta misi roket">
        ${Array.from({ length: 28 }, (_, k) => `<circle class="rm-star" cx="${(k * 97) % 640}" cy="${(k * 53) % 250}" r="${k % 3 === 0 ? 1.6 : 1}" style="animation-delay:${(k % 7) * 0.3}s"/>`).join('')}
        ${segs}
        ${nodes}
        ${rocket}
      </svg>
      ${anim ? `<div class="rocket-map-next">
          <div class="rocket-map-next-text">🎉 Misi ${anim.to} kini dibuka!</div>
          <button class="rocket-btn-next" onclick="initRocketMission(${anim.to})">Mula Misi ${anim.to} 🚀</button>
        </div>` : `<div class="rocket-map-hint">Klik planet untuk memulakan misi.</div>`}
    </div>`;
}

function initRocketMission(level) {
  const pool = ROCKET_QUESTIONS[level] || [];
  // Kacau susunan pilihan supaya jawapan betul tidak sentiasa di A
  const picked = gShuffle(pool).slice(0, 7).map(q => {
    const order = gShuffle(q.opts.map((_, i) => i));
    return { ...q, opts: order.map(i => q.opts[i]), ans: order.indexOf(q.ans) };
  });
  GameState.rocket = {
    phase: 'playing', mission: level, questions: picked,
    current: 0, score: 0, lives: 3, streak: 0, maxStreak: 0,
    fuel: 0, fuelFrom: 0, animateMove: false,
    answers: new Array(picked.length).fill(null),
    startTime: Date.now(), questionsDone: 0, correctCount: 0, wrongCount: 0
  };
  document.getElementById("app").innerHTML = renderRocket();
}

function renderRocket() {
  const gs = GameState.rocket;
  const prog = rocketLoadProgress();

  // MENU
  if (gs.phase === 'menu') {
    return `
    <div class="rocket-page">
      ${pageToolbar({ back: "App.go('game')" })}
      <div class="rocket-menu">
        <div class="rocket-stars-bg" aria-hidden="true"></div>
        <div class="rocket-title-wrap">
          <div class="rocket-rocket-anim" aria-hidden="true">
            <svg class="rocket-svg" viewBox="0 0 60 100" xmlns="http://www.w3.org/2000/svg">
              <path class="rocket-body" d="M30 5 L45 40 L45 70 L30 80 L15 70 L15 40 Z" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.5"/>
              <path d="M15 40 L5 60 L15 55 Z" fill="#CBD5E1"/>
              <path d="M45 40 L55 60 L45 55 Z" fill="#CBD5E1"/>
              <rect x="22" y="35" width="16" height="12" rx="3" fill="#7C3AED" opacity="0.8"/>
              <rect x="25" y="38" width="10" height="6" rx="2" fill="#C4B5FD"/>
              <path class="rocket-fin" d="M20 70 L10 90 L20 80 Z" fill="#EF4444"/>
              <path class="rocket-fin" d="M40 70 L50 90 L40 80 Z" fill="#EF4444"/>
              <ellipse class="rocket-flame" cx="30" cy="82" rx="8" ry="14" fill="#F97316" opacity="0.9">
                <animate attributeName="ry" values="14;10;14" dur="0.15s" repeatCount="indefinite"/>
                <animate attributeName="opacity" values="0.9;0.6;0.9" dur="0.15s" repeatCount="indefinite"/>
              </ellipse>
              <ellipse cx="30" cy="82" rx="4" ry="8" fill="#FCD34D">
                <animate attributeName="ry" values="8;5;8" dur="0.15s" repeatCount="indefinite"/>
              </ellipse>
            </svg>
          </div>
          <h1 class="rocket-game-title">Misi Algebra Roket</h1>
          <p class="rocket-game-subtitle">Jawab soalan algebra untuk melancarkan roket dan jelajahi planet!</p>
        </div>
        ${rocketMapHTML(prog, gs.mapAnim)}
        <div class="rocket-missions">
          ${[1,2,3].map(lvl => {
            const unlocked = prog.unlocked.includes(lvl);
            const best = prog.bestScores[lvl] || 0;
            const names = ROCKET_MISSION_NAMES;
            const colors = ['#10B981','#3B82F6','#8B5CF6'];
            const icons = ['🪐','🌍','🚀'];
            return `
            <button class="rocket-mission-btn ${!unlocked ? 'locked' : ''}"
              ${!unlocked ? 'disabled' : `onclick="initRocketMission(${lvl})"`}
              style="--mc:${colors[lvl-1]}">
              <div class="rocket-mission-icon">${icons[lvl-1]}</div>
              <div class="rocket-mission-info">
                <div class="rocket-mission-name">Misi ${lvl}</div>
                <div class="rocket-mission-title">${names[lvl-1]}</div>
                ${unlocked ? `<div class="rocket-mission-best">🏆 Tertinggi: ${best}</div>` : '<div class="rocket-mission-locked">🔒 Kunci</div>'}
              </div>
            </button>`;
          }).join('')}
        </div>
      </div>
    </div>`;
  }

  // PLAYING
  if (gs.phase === 'playing') {
    const q = gs.questions[gs.current];
    const pct = Math.round((gs.current / gs.questions.length) * 100);
    const letters = ['A', 'B', 'C', 'D'];
    const selected = gs.answers[gs.current];
    const answered = selected !== null;

    const optionsHTML = q.opts.map((opt, i) => {
      let cls = 'rocket-opt';
      if (answered) {
        if (i === q.ans) cls += ' rocket-opt-correct';
        else if (i === selected) cls += ' rocket-opt-wrong';
        else cls += ' rocket-opt-dim';
      }
      return `<button class="${cls}" ${answered ? 'disabled' : `onclick="rocketSelect(${i})"`}>
        <span class="rocket-opt-letter">${letters[i]}</span>
        <span class="rocket-opt-text">${opt}</span>
      </button>`;
    }).join('');

    const missionNames = ROCKET_MISSION_NAMES;
    const hearts = Array(3).fill(0).map((_, i) => i < gs.lives ? '❤️' : '🖤').join('');
    const streakStars = '⭐'.repeat(Math.min(gs.streak, 5));

    // ── GARISAN PENAMAT & ANIMASI ROKET ──────────────────────────────
    // Roket bergerak NAIK mengikut bahan api (hanya jawapan BETUL menambah
    // bahan api). Garisan penamat berada di bahagian ATAS scene.
    //   0% bahan api  → roket di bahagian bawah (12%)
    // 100% bahan api  → hujung roket menyentuh garisan penamat (58%)
    const ROCKET_START = 12;      // kedalaman mula (%) dari bawah
    const ROCKET_SPAN = 0.46;     // jarak perjalanan (%) bagi setiap 1% bahan api
    const ROCKET_FINISH = 86;     // kedudukan garisan penamat (%) dari bawah

    const posPct = ROCKET_START + gs.fuel * ROCKET_SPAN;
    const fromPct = ROCKET_START + gs.fuelFrom * ROCKET_SPAN;

    // Adakah animasi patut dimainkan? (hanya selepas menjawab soalan)
    const moving = gs.animateMove;
    const lastCorrect = answered && selected === q.ans;
    const glideCls = moving ? ' rocket-glide' : '';
    const moveCls = moving ? (lastCorrect ? ' rocket-hop' : ' rocket-shake') : '';
    const sceneCls = moving ? (lastCorrect ? ' rocket-scene-good' : ' rocket-scene-hit') : '';
    if (moving) gs.animateMove = false;   // animasi hanya sekali

    // Garisan penamat menyala bila roket sudah hampir sampai
    const finishCls = gs.fuel >= 85 ? ' rocket-finish-near' : '';

    return `
    <div class="rocket-game-page">
      <div class="rocket-hud">
        <button class="rocket-hud-back" onclick="rocketExit()">${ICONS.arrowLeft}</button>
        <div class="rocket-hud-info">
          <div class="rocket-hud-mission">Misi ${gs.mission}: ${missionNames[gs.mission-1]}</div>
          <div class="rocket-hud-progress no-frac">Soalan ${gs.current + 1} / ${gs.questions.length}</div>
        </div>
        <div class="rocket-hud-stats">
          <span class="rocket-hud-hearts">${hearts}</span>
          <span class="rocket-hud-score">⭐ ${gs.score}</span>
          ${gs.streak > 0 ? `<span class="rocket-hud-streak">${streakStars} x${gs.streak}</span>` : ''}
        </div>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%; background: var(--purple)"></div></div>

      <div class="rocket-game-area">
        <div class="rocket-scene${sceneCls}">
          <div class="rocket-fuel-bar">
            <div class="rocket-fuel-label">⛽ Roket Bahan Api</div>
            <div class="rocket-fuel-track">
              <div class="rocket-fuel-fill" style="width:${gs.fuel}%"></div>
            </div>
          </div>
          <div class="rocket-finish${finishCls}" style="bottom:${ROCKET_FINISH}%" aria-hidden="true">
            <span class="rocket-finish-flag">🏁</span>
            <span class="rocket-finish-text">PENAMAT</span>
          </div>
          <div class="rocket-rocket-scene${glideCls}" style="--rocket-pos:${posPct}%; --rocket-from:${fromPct}%">
            <div class="rocket-rocket-inner${moveCls}">
              <svg class="rocket-svg-small" viewBox="0 0 60 100" xmlns="http://www.w3.org/2000/svg">
                <path d="M30 5 L45 40 L45 70 L30 80 L15 70 L15 40 Z" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.5"/>
                <rect x="22" y="35" width="16" height="12" rx="3" fill="#7C3AED" opacity="0.8"/>
                <rect x="25" y="38" width="10" height="6" rx="2" fill="#C4B5FD"/>
                <path d="M20 70 L10 90 L20 80 Z" fill="#EF4444"/>
                <path d="M40 70 L50 90 L40 80 Z" fill="#EF4444"/>
                <ellipse class="rocket-flame-scene" cx="30" cy="82" rx="8" ry="${10 + gs.streak * 2}" fill="#F97316" opacity="0.9">
                  <animate attributeName="ry" values="${10 + gs.streak*2};${7 + gs.streak};${10 + gs.streak*2}" dur="0.2s" repeatCount="indefinite"/>
                </ellipse>
                <ellipse cx="30" cy="82" rx="4" ry="${5 + gs.streak}" fill="#FCD34D">
                  <animate attributeName="ry" values="${5 + gs.streak};${3 + gs.streak};${5 + gs.streak}" dur="0.2s" repeatCount="indefinite"/>
                </ellipse>
              </svg>
            </div>
          </div>
          <div class="rocket-stars-field" aria-hidden="true">
            ${Array(12).fill(0).map((_,i) => `<div class="star" style="--sx:${5+i*8}%;--sy:${10+i*7}%;--sd:${0.3+i*0.05}s"></div>`).join('')}
          </div>
        </div>

        <div class="rocket-question-area">
          <div class="rocket-q-card">
            <div class="rocket-q-text">${q.q}</div>
            <div class="rocket-options">${optionsHTML}</div>
            ${answered ? `<div class="rocket-feedback-wrap">
              ${selected === q.ans
                ? `<div class="rocket-feedback rocket-fb-correct">✅ Betul! +${GAME_POINTS}</div>`
                : `<div class="rocket-feedback rocket-fb-wrong">❌ ${q.exp}</div>`}
              ${gs.lives <= 0
                ? `<div class="rocket-fb-out">💔 Nyawa anda sudah habis. Anda tidak boleh menjawab lagi.</div>
              <button class="rocket-next-btn rocket-next-fail" onclick="rocketNext()">Misi Gagal 💥</button>`
                : `<button class="rocket-next-btn" onclick="rocketNext()">
                ${gs.current < gs.questions.length - 1 ? 'Soalan Seterusnya →' : 'Lihat Keputusan 🎉'}
              </button>`}
            </div>` : ''}
          </div>
        </div>
      </div>
    </div>`;
  }

  // LOST
  if (gs.phase === 'lost') {
    return `
    <div class="rocket-game-page">
      <div class="rocket-end-screen rocket-lost">
        <div class="rocket-end-emoji">💥</div>
        <h2>Misi Gagal!</h2>
        <p>${gs.lives <= 0 ? 'Nyawa anda sudah habis. Cuba lagi misi ini!' : 'Roket kehabisan bahan api...'}</p>
        <div class="rocket-end-stats">
          <div class="rocket-stat"><span>🏆 Markah:</span> <strong>${gs.score}</strong></div>
          <div class="rocket-stat"><span>✅ Betul:</span> <strong>${gs.correctCount}</strong></div>
          <div class="rocket-stat"><span>❌ Salah:</span> <strong>${gs.wrongCount}</strong></div>
          <div class="rocket-stat"><span>⭐ Rentetan Terbaik:</span> <strong>${gs.maxStreak}</strong></div>
        </div>
        <div class="rocket-end-actions">
          <button class="rocket-btn-retry" onclick="initRocketMission(${gs.mission})">🔄 Cuba Lagi</button>
          <button class="rocket-btn-back" onclick="rocketShowMap()">🗺️ Peta Misi</button>
        </div>
      </div>
    </div>`;
  }

  // WON
  if (gs.phase === 'won') {
    const acc = gs.questions.length > 0 ? Math.round((gs.correctCount / gs.questions.length) * 100) : 0;
    const stars = acc >= 90 ? 3 : acc >= 70 ? 2 : 1;
    // Berapa jauh roket sudah terbang ke arah garisan penamat (0-100%)
    const jarak = Math.round(gs.fuel);
    const sampai = gs.fuel >= 100;

    // Save progress
    const prog = rocketLoadProgress();
    if (!prog.unlocked.includes(gs.mission + 1) && gs.mission < 3) prog.unlocked.push(gs.mission + 1);
    prog.bestScores[gs.mission] = Math.max(prog.bestScores[gs.mission] || 0, gs.score);
    rocketSaveProgress(prog);

    return `
    <div class="rocket-game-page">
      <div class="rocket-end-screen rocket-won">
        <div class="rocket-end-emoji">${sampai ? '🏁' : '🎉'}🚀</div>
        <h2>${sampai ? 'Roket Sampai Penamat!' : 'Misi Berjaya!'}</h2>
        <p>${sampai ? 'Roket melintas garisan penamat! 🎉' : 'Roket berjaya dilancarkan! Cuba lagi untuk sampai penamat.'}</p>
        <div class="rocket-stars-earned">${'⭐'.repeat(stars)}</div>
        <div class="rocket-end-stats">
          <div class="rocket-stat"><span>🏆 Markah:</span> <strong>${gs.score}</strong></div>
          <div class="rocket-stat"><span>✅ Betul:</span> <strong>${gs.correctCount}</strong></div>
          <div class="rocket-stat"><span>❌ Salah:</span> <strong>${gs.wrongCount}</strong></div>
          <div class="rocket-stat"><span>🏁 Jarak:</span> <strong>${jarak}%</strong></div>
        </div>
        <div class="rocket-end-actions">
          ${gs.mission < 3 ? `<button class="rocket-btn-next" onclick="rocketShowMap(${gs.mission}, ${gs.mission + 1})">Misi Seterusnya 🚀</button>` : ''}
          <button class="rocket-btn-retry" onclick="initRocketMission(${gs.mission})">🔄 Main Lagi</button>
          <button class="rocket-btn-back" onclick="${gs.mission < 3 ? `rocketShowMap(${gs.mission}, ${gs.mission + 1})` : 'rocketShowMap()'}">🗺️ Peta Misi</button>
        </div>
      </div>
    </div>`;
  }

  return '';
}

function rocketSelect(idx) {
  const gs = GameState.rocket;
  // Nyawa habis = misi gagal; tiada lagi jawapan diterima
  if (gs.phase !== 'playing' || gs.lives <= 0) return;
  if (gs.answers[gs.current] !== null) return;
  gs.answers[gs.current] = idx;
  const q = gs.questions[gs.current];
  const correct = idx === q.ans;
  gs.questionsDone++;
  // Simpan kedudukan roket SEBELUM bergerak supaya animasi meluncur
  // bermula dari tempat lama (garisan dari nilai kustom CSS).
  gs.fuelFrom = gs.fuel;
  if (correct) {
    gs.correctCount++;
    gs.streak++;
    gs.maxStreak = Math.max(gs.maxStreak, gs.streak);
    gs.score += GAME_POINTS;
    gs.fuel = Math.min(100, gs.fuel + 15);
    SFX.correct();
  } else {
    gs.wrongCount++;
    gs.streak = 0;
    gs.lives--;
    SFX.wrong();
  }
  // Nyalakan animasi untuk render ini sahaja
  gs.animateMove = true;
  document.getElementById("app").innerHTML = renderRocket();
}

function rocketNext() {
  const gs = GameState.rocket;
  // Nyawa habis -> misi gagal serta-merta, walaupun masih ada soalan
  if (gs.lives <= 0) {
    gs.phase = 'lost';
    document.getElementById("app").innerHTML = renderRocket();
    return;
  }
  if (gs.current < gs.questions.length - 1) {
    gs.current++;
    document.getElementById("app").innerHTML = renderRocket();
  } else {
    // All questions answered
    if (gs.lives <= 0) {
      gs.phase = 'lost';
    } else {
      gs.phase = 'won';
    }
    document.getElementById("app").innerHTML = renderRocket();
  }
}

function rocketExit() {
  if (confirm('Keluar mission? Progess tidak akan disimpan.')) {
    initRocketMenu();
    document.getElementById("app").innerHTML = renderRocket();
  }
}

// ===========================================================================
// ALGEBRA SPEED RACE
// ===========================================================================

function speedRaceLoadProgress() {
  try {
    return JSON.parse(localStorage.getItem('algebraHub.speedrace')) || { bestTime: {}, bestEndurance: {} };
  } catch { return { bestTime: {}, bestEndurance: {} }; }
}
function speedRaceSaveProgress(data) {
  try { localStorage.setItem('algebraHub.speedrace', JSON.stringify(data)); } catch {}
}

// Pemasa Ujian Masa — dipaparkan sebagai MM:SS (contoh: 05:00, 01:24).
// 30 saat terakhir akan bertukar merah supaya pemain tahu masa hampir habis.
function speedRaceTimerHTML(gs) {
  const low = gs.timeLeft <= 30;
  return `<div class="sr-timer${low ? ' sr-timer-low' : ''}">⏱️ ${formatTime(gs.timeLeft)}</div>`;
}

// Nyawa mod Ketahanan — 3 hati di skrin. Setiap hati mengandungi 2 unit
// (penuh + separuh), jadi pemain boleh tersalah 6 kali sebelum nyawa habis.
function renderSpeedRaceHearts(lives, hearts) {
  let html = '';
  for (let i = 0; i < hearts; i++) {
    // Baki unit untuk hati ke-i. Contoh lives = 5 => hati 1 penuh, hati 2 penuh,
    // hati 3 separuh (5 - 2*2 = 1 unit tinggal).
    const baki = lives - i * SPEEDRACE_UNITS_PER_HEART;
    let cls = 'sr-heart';
    if (baki >= SPEEDRACE_UNITS_PER_HEART) cls += ' sr-heart-full';
    else if (baki >= 1) cls += ' sr-heart-half';
    else cls += ' sr-heart-empty';
    html += `<span class="${cls}">♥</span>`;
  }
  return html;
}

let _speedRaceTimer = null;
let _speedRaceAnimation = null;

function clearSpeedRaceTimers() {
  if (_speedRaceTimer) { clearInterval(_speedRaceTimer); _speedRaceTimer = null; }
  if (_speedRaceAnimation) { cancelAnimationFrame(_speedRaceAnimation); _speedRaceAnimation = null; }
}

function initSpeedRaceMenu() {
  clearSpeedRaceTimers();
  GameState.speedrace = { phase: 'menu', mode: 'time', questions: [], current: 0, score: 0, combo: 0, maxCombo: 0, lives: SPEEDRACE_MAX_LIVES, answers: [], timeLeft: SPEEDRACE_TIME_SECONDS, startTime: null, deadline: null, qDone: 0, correctCount: 0, wrongCount: 0, speed: 0, trackPos: 0, trackFrom: 0, animateMove: false };
}

function initSpeedRace(mode) {
  clearSpeedRaceTimers();
  const pool = RACE_QUESTIONS;
  const picked = gShuffle(pool).slice(0, 20);
  GameState.speedrace = {
    phase: 'playing', mode,
    questions: picked, current: 0, score: 0, combo: 0, maxCombo: 0,
    lives: mode === 'endurance' ? SPEEDRACE_MAX_LIVES : 0,
    answers: new Array(picked.length).fill(null),
    timeLeft: mode === 'time' ? SPEEDRACE_TIME_SECONDS : 0,
    startTime: Date.now(),
    // Sasaran masa sebenar — supaya kiraan mundur tepat walaupun tab browser dilambat
    deadline: mode === 'time' ? Date.now() + SPEEDRACE_TIME_SECONDS * 1000 : null,
    qDone: 0, correctCount: 0, wrongCount: 0, speed: 60,
    // Jarak kereta di trek (0-100%). Hanya jawapan BETUL yang menolak
    // kereta ke arah garisan penamat.
    trackPos: 0, trackFrom: 0, animateMove: false
  };
  document.getElementById("app").innerHTML = renderSpeedRace();
  startSpeedRaceLoop();
}

function startSpeedRaceLoop() {
  const gs = GameState.speedrace;
  clearSpeedRaceTimers();

  if (gs.mode === 'time') {
    // Kiraan mundur dikira daripada jam sebenar (Date.now), bukan sekadar
    // menolak satu saat setiap kali — jadi 5 minit sentiasa tepat.
    _speedRaceTimer = setInterval(() => {
      if (GameState.speedrace.phase !== 'playing') { clearSpeedRaceTimers(); return; }
      const left = Math.max(0, Math.ceil((GameState.speedrace.deadline - Date.now()) / 1000));
      if (left === GameState.speedrace.timeLeft) return;   // belum berubah, jangan sentuh DOM
      GameState.speedrace.timeLeft = left;
      updateSpeedRaceHUD();
      if (left <= 0) {
        clearSpeedRaceTimers();
        finishSpeedRace();
      }
    }, 250);
  }
}

function updateSpeedRaceHUD() {
  const gs = GameState.speedrace;
  const hud = document.getElementById('sr-hud');
  if (!hud) return;
  hud.innerHTML = `
    <button class="rocket-hud-back" onclick="speedRaceExit()">${ICONS.arrowLeft}</button>
    <div class="sr-hud-info">
      <div class="sr-hud-mode">${gs.mode === 'time' ? '⏱️ Ujian Masa' : '💓 Ketahanan'}</div>
      <div class="sr-hud-q no-frac">Soalan ${gs.qDone + 1} / ${gs.questions.length}</div>
    </div>
    <div class="sr-hud-right">
      ${gs.mode === 'time' ? speedRaceTimerHTML(gs) : `<div class="sr-lives">${renderSpeedRaceHearts(gs.lives, SPEEDRACE_HEARTS)}</div>`}
      <div class="sr-score">⭐ ${gs.score}</div>
    </div>`;
}

function renderSpeedRace() {
  const gs = GameState.speedrace;
  const prog = speedRaceLoadProgress();

  // MENU
  if (gs.phase === 'menu') {
    return `
    <div class="speedrace-page">
      ${pageToolbar({ back: "App.go('game')" })}
      <div class="sr-menu">
        <div class="sr-road-anim" aria-hidden="true">
          <div class="sr-road"></div>
          <div class="sr-car-wrap">
            <svg class="sr-car-svg" viewBox="0 0 100 50" xmlns="http://www.w3.org/2000/svg">
              <rect x="10" y="20" width="80" height="20" rx="8" fill="#3B82F6"/>
              <rect x="20" y="10" width="50" height="18" rx="6" fill="#60A5FA"/>
              <rect x="25" y="13" width="18" height="10" rx="3" fill="#BFDBFE"/>
              <rect x="48" y="13" width="18" height="10" rx="3" fill="#BFDBFE"/>
              <circle cx="25" cy="40" r="8" fill="#1E293B"/>
              <circle cx="25" cy="40" r="4" fill="#94A3B8"/>
              <circle cx="75" cy="40" r="8" fill="#1E293B"/>
              <circle cx="75" cy="40" r="4" fill="#94A3B8"/>
              <rect x="78" y="24" width="8" height="5" rx="2" fill="#EF4444"/>
              <rect x="12" y="24" width="8" height="5" rx="2" fill="#FCD34D"/>
            </svg>
          </div>
        </div>
        <h1 class="sr-game-title">Lumba Laju Algebra</h1>
        <p class="sr-game-subtitle">Selesaikan soalan algebra untuk memecut kereta lumba!</p>
        <div class="sr-modes">
          <button class="sr-mode-btn" onclick="initSpeedRace('time')" style="--mc:#10B981">
            <div class="sr-mode-icon">⏱️</div>
            <div class="sr-mode-name">Ujian Masa</div>
            <div class="sr-mode-desc">5 minit — jawab sebanyak mungkin!</div>
            <div class="sr-mode-best">🏆 Terbaik: ${prog.bestTime.score || '-'}</div>
          </button>
          <button class="sr-mode-btn" onclick="initSpeedRace('endurance')" style="--mc:#EF4444">
            <div class="sr-mode-icon">💓</div>
            <div class="sr-mode-name">Ketahanan</div>
            <div class="sr-mode-desc">3 hati — setiap salah hilang ½ hati!</div>
            <div class="sr-mode-best">🏆 Terbaik: ${prog.bestEndurance.score || '-'}</div>
          </button>
        </div>
      </div>
    </div>`;
  }

  // PLAYING
  if (gs.phase === 'playing') {
    const q = gs.questions[gs.current];
    const letters = ['A', 'B', 'C', 'D'];
    const selected = gs.answers[gs.current];
    const answered = selected !== null;

    // Speed visual: 0-200 km/h mapped to animation speed
    const roadOffset = (gs.speed * 0.5) % 100;

    // ── GARISAN PENAMAT & ANIMASI KERETA ────────────────────────────
    // Kereta bergerak ke KANAN mengikut jarak trek (0-100%).
    // Hanya jawapan BETUL yang menolak kereta ke arah garisan penamat.
    //   0%   → kereta di kiri (18%)
    // 100%  → kereta di sebelah garisan penamat (68%)
    const CAR_START = 18;        // kedudukan mula (%) dari kiri
    const CAR_SPAN = 0.5;        // jarak perjalanan (%) bagi setiap 1% trek
    const CAR_FINISH = 80;       // kedudukan garisan penamat (%) dari kiri

    const carPct = CAR_START + gs.trackPos * CAR_SPAN;
    const carFrom = CAR_START + gs.trackFrom * CAR_SPAN;

    // Adakah animasi patut dimainkan? (hanya selepas menjawab soalan)
    const moving = gs.animateMove;
    const lastCorrect = answered && selected === q.ans;
    const glideCls = moving ? ' sr-glide' : '';
    const moveCls = moving ? (lastCorrect ? ' sr-hop' : ' sr-shake') : '';
    const trackCls = moving ? (lastCorrect ? ' sr-track-good' : ' sr-track-hit') : '';
    if (moving) gs.animateMove = false;   // animasi hanya sekali

    // Garisan penamat menyala bila kereta sudah hampir sampai
    const finishCls = gs.trackPos >= 85 ? ' sr-finish-near' : '';

    const optionsHTML = q.opts.map((opt, i) => {
      let cls = 'rocket-opt';
      if (answered) {
        if (i === q.ans) cls += ' rocket-opt-correct';
        else if (i === selected) cls += ' rocket-opt-wrong';
        else cls += ' rocket-opt-dim';
      }
      return `<button class="${cls}" ${answered ? 'disabled' : `onclick="speedRaceSelect(${i})"`}>
        <span class="rocket-opt-letter">${letters[i]}</span>
        <span class="rocket-opt-text">${opt}</span>
      </button>`;
    }).join('');

    return `
    <div class="speedrace-game-page">
      <div class="sr-hud" id="sr-hud">
        <button class="rocket-hud-back" onclick="speedRaceExit()">${ICONS.arrowLeft}</button>
        <div class="sr-hud-info">
          <div class="sr-hud-mode">${gs.mode === 'time' ? '⏱️ Ujian Masa' : '💓 Ketahanan'}</div>
          <div class="sr-hud-q no-frac">Soalan ${gs.qDone + 1} / ${gs.questions.length}</div>
        </div>
        <div class="sr-hud-right">
          ${gs.mode === 'time' ? speedRaceTimerHTML(gs) : `<div class="sr-lives">${renderSpeedRaceHearts(gs.lives, SPEEDRACE_HEARTS)}</div>`}
          <div class="sr-score">⭐ ${gs.score}</div>
        </div>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${(gs.qDone / gs.questions.length) * 100}%; background: var(--purple)"></div></div>

      <div class="sr-race-scene">
        <div class="sr-speed-display">🏎️ ${Math.round(gs.speed)} km/h</div>
        <div class="sr-track-wrap">
          <div class="sr-track${trackCls}">
            <div class="sr-lane-markings" style="transform: translateY(${roadOffset}px)">
              ${Array(8).fill(0).map(() => '<div class="sr-dash"></div>').join('')}
            </div>
            <div class="sr-scenery">
              ${Array(6).fill(0).map((_,i) => `<div class="sr-tree" style="left:${10+i*18}%"></div>`).join('')}
            </div>
            <div class="sr-finish${finishCls}" style="left:${CAR_FINISH}%" aria-hidden="true">
              <span class="sr-finish-flag">🏁</span>
              <span class="sr-finish-text">PENAMAT</span>
            </div>
            <div class="sr-car-scene${glideCls}" style="--car-pos:${carPct}%; --car-from:${carFrom}%; bottom: 20px">
              <div class="sr-car-inner${moveCls}">
                <svg class="sr-car-svg-scene" viewBox="0 0 100 50" xmlns="http://www.w3.org/2000/svg">
                  <rect x="10" y="20" width="80" height="20" rx="8" fill="#3B82F6"/>
                  <rect x="20" y="10" width="50" height="18" rx="6" fill="#60A5FA"/>
                  <rect x="25" y="13" width="18" height="10" rx="3" fill="#BFDBFE"/>
                  <rect x="48" y="13" width="18" height="10" rx="3" fill="#BFDBFE"/>
                  <circle cx="25" cy="40" r="8" fill="#1E293B"/>
                  <circle cx="25" cy="40" r="4" fill="#94A3B8"/>
                  <circle cx="75" cy="40" r="8" fill="#1E293B"/>
                  <circle cx="75" cy="40" r="4" fill="#94A3B8"/>
                  <rect x="78" y="24" width="8" height="5" rx="2" fill="#EF4444"/>
                  <rect x="12" y="24" width="8" height="5" rx="2" fill="#FCD34D"/>
                </svg>
                ${gs.speed > 100 ? '<div class="sr-boost-effect"></div>' : ''}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="sr-question-area">
        <div class="rocket-q-card">
          <div class="rocket-q-text">${q.q}</div>
          <div class="rocket-options">${optionsHTML}</div>
          ${answered ? `<div class="rocket-feedback-wrap">
            ${selected === q.ans
              ? `<div class="rocket-feedback rocket-fb-correct">✅ Betul! +${GAME_POINTS}</div>`
              : `<div class="rocket-feedback rocket-fb-wrong">❌ ${q.exp}</div>`}
            <button class="rocket-next-btn" onclick="speedRaceNext()">
              ${gs.qDone < gs.questions.length - 1 ? 'Soalan Seterusnya →' : 'Lihat Keputusan 🎉'}
            </button>
          </div>` : ''}
        </div>
      </div>
    </div>`;
  }

  // LOST — nyawa habis dalam mod Ketahanan
  if (gs.phase === 'lost') {
    const dijawab = gs.answers.filter(a => a !== null).length;
    const acc = dijawab > 0 ? Math.min(100, Math.round((gs.correctCount / dijawab) * 100)) : 0;
    const elapsed = Math.round((Date.now() - gs.startTime) / 1000);

    // Simpan rekod terbaik walaupun lumba tamat lebih awal
    const prog = speedRaceLoadProgress();
    if (!prog.bestEndurance.score || gs.score > prog.bestEndurance.score) {
      prog.bestEndurance = { score: gs.score, qDone: gs.qDone, acc, time: elapsed };
      speedRaceSaveProgress(prog);
    }

    return `
    <div class="speedrace-game-page">
      <div class="rocket-end-screen rocket-lost">
        <div class="rocket-end-emoji">💔</div>
        <h2>Nyawa Habis!</h2>
        <p>Semua nyawa telah digunakan — tetapi jangan putus asa, cuba lagi!</p>
        <div class="rocket-end-stats">
          <div class="rocket-stat"><span>🏆 Markah:</span> <strong>${gs.score}</strong></div>
          <div class="rocket-stat"><span>✅ Betul:</span> <strong>${gs.correctCount}</strong></div>
          <div class="rocket-stat"><span>❌ Salah:</span> <strong>${gs.wrongCount}</strong></div>
          <div class="rocket-stat"><span>🏁 Jarak:</span> <strong>${Math.round(gs.trackPos)}%</strong></div>
        </div>
        <div class="rocket-end-actions">
          <button class="rocket-btn-retry" onclick="initSpeedRace('endurance')">🔄 Cuba Lagi</button>
          <button class="rocket-btn-back" onclick="initSpeedRaceMenu(); document.getElementById('app').innerHTML=renderSpeedRace()">← Menu</button>
        </div>
      </div>
    </div>`;
  }

  // FINISHED
  if (gs.phase === 'finished') {
    const elapsed = Math.round((Date.now() - gs.startTime) / 1000);
    // Ketepatan dikira berdasarkan soalan yang benar-benar dijawab
    const dijawab = gs.answers.filter(a => a !== null).length;
    const acc = dijawab > 0 ? Math.min(100, Math.round((gs.correctCount / dijawab) * 100)) : 0;
    const rating = acc >= 90 ? '🏆 Sangat Hebat' : acc >= 70 ? '🥈 Bagus' : acc >= 50 ? '🥉 Memuaskan' : '😢 Cuba Lagi!';

    // Save best
    const prog = speedRaceLoadProgress();
    const key = gs.mode === 'time' ? 'bestTime' : 'bestEndurance';
    if (!prog[key].score || gs.score > prog[key].score) {
      prog[key] = { score: gs.score, qDone: gs.qDone, acc, time: elapsed };
      speedRaceSaveProgress(prog);
    }

    return `
    <div class="speedrace-game-page">
      <div class="rocket-end-screen rocket-won">
        <div class="rocket-end-emoji">🏁</div>
        <h2>Lumba Selesai!</h2>
        <div class="rocket-stars-earned">${rating}</div>
        <div class="rocket-end-stats">
          <div class="rocket-stat"><span>🏆 Markah:</span> <strong>${gs.score}</strong></div>
          <div class="rocket-stat"><span>✅ Betul:</span> <strong>${gs.correctCount}</strong></div>
          <div class="rocket-stat"><span>❌ Salah:</span> <strong>${gs.wrongCount}</strong></div>
          ${gs.mode === 'time' ? `<div class="rocket-stat"><span>⏱️ Masa:</span> <strong>${formatTime(elapsed)}</strong></div>` : ''}
          <div class="rocket-stat"><span>🏁 Jarak:</span> <strong>${Math.round(gs.trackPos)}%</strong></div>
        </div>
        <div class="rocket-end-actions">
          <button class="rocket-btn-retry" onclick="initSpeedRace('${gs.mode}')">🔄 Lumba Lagi</button>
          <button class="rocket-btn-back" onclick="initSpeedRaceMenu(); document.getElementById('app').innerHTML=renderSpeedRace()">← Menu</button>
        </div>
      </div>
    </div>`;
  }

  return '';
}

function speedRaceSelect(idx) {
  const gs = GameState.speedrace;
  if (gs.answers[gs.current] !== null) return;
  gs.answers[gs.current] = idx;
  const q = gs.questions[gs.current];
  const correct = idx === q.ans;
  // Simpan kedudukan kereta SEBELUM bergerak supaya animasi meluncur
  // bermula dari tempat lama (garisan dari nilai kustom CSS).
  gs.trackFrom = gs.trackPos;
  if (correct) {
    gs.correctCount++;
    gs.combo++;
    gs.maxCombo = Math.max(gs.maxCombo, gs.combo);
    gs.score += GAME_POINTS;
    gs.speed = Math.min(200, gs.speed + 15);
    // Jawapan BETUL — kereta ditolak ke arah garisan penamat.
    // Setiap jawapan betul = 1 bahagian daripada 20 soalan.
    gs.trackPos = Math.min(100, gs.trackPos + (100 / gs.questions.length));
    SFX.correct();
  } else {
    gs.combo = 0;
    gs.wrongCount++;
    gs.speed = Math.max(40, gs.speed - 20);
    // Mod Ketahanan — setiap jawapan salah hanya kehilangan SETENGAH hati
    // (1 unit). Paparannya tetap 3 hati sahaja.
    if (gs.mode === 'endurance') {
      gs.lives = Math.max(0, gs.lives - SPEEDRACE_LOSS_PER_WRONG);
    }
    SFX.wrong();
  }
  // Nyalakan animasi untuk render ini sahaja
  gs.animateMove = true;
  updateSpeedRaceHUD();
  document.getElementById('app').innerHTML = renderSpeedRace();

  // Nyawa habis — lumba tamat serta-merta dengan skrin "Nyawa Habis!"
  if (gs.mode === 'endurance' && gs.lives <= 0) {
    finishSpeedRace('lost');
  }
}

function speedRaceNext() {
  const gs = GameState.speedrace;
  if (gs.qDone < gs.questions.length - 1) {
    gs.qDone++;
    gs.current++;
    gs.speed = Math.max(60, gs.speed - 5);
    document.getElementById('app').innerHTML = renderSpeedRace();
  } else {
    finishSpeedRace();
  }
}

function finishSpeedRace(phase = 'finished') {
  clearSpeedRaceTimers();
  GameState.speedrace.phase = phase;
  document.getElementById('app').innerHTML = renderSpeedRace();
}

function speedRaceExit() {
  if (confirm('Keluar lumba? Progress tidak akan disimpan.')) {
    clearSpeedRaceTimers();
    initSpeedRaceMenu();
    document.getElementById('app').innerHTML = renderSpeedRace();
  }
}

// Pasang panel viewer e-book (sekali sahaja) sebelum render pertama.
mountEbookViewer();

render();
