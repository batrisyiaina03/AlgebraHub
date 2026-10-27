/* ===========================================================================
   UJIAN DATA — the three exam papers.
   ---------------------------------------------------------------------------
   Each set has 20 multiple-choice questions (options A, B, C, D) and covers
   ALL TEN AlgebraHub topics, exactly two questions per topic:

     1. Ungkapan Algebra            (ungkapan)
     2. Persamaan Linear           (persamaan_linear)
     3. Pemfaktoran & Pecahan       (pemfaktoran)
     4. Rumus Algebra               (rumus)
     5. Indeks                      (indeks)
     6. Garis Lurus                 (linear)
     7. Fungsi Kuadratik            (fungsi)
     8. Ketaksamaan Linear          (ketaksamaan)
     9. Ubahan (korrélasi)          (ubahan)
    10. Matriks                     (matriks)

   Question shape:
     topic : which topic it belongs to (shown only in the review screen)
     q     : the question text
     opts  : the four options
     ans   : index of the correct option (0 = A, 1 = B, 2 = C, 3 = D)
     exp   : the worked explanation, shown only in the review screen
     svg   : optional SPM-style diagram (already rendered to an SVG string)
   =========================================================================== */

const UJIAN_SETS = [
  /* ---------------------------------------------------------------- SET A */
  {
    id: "A",
    title: "Set A",
    desc: "Kertas peperiksaan pertama. 20 soalan, 30 minit, merangkumi kesemua 10 topik.",
    questions: [
      {
        topic: "ungkapan",
        q: "Sederhanakan ungkapan 3(2x − 5) + 2(x + 4).",
        opts: ["8x + 7", "5x + 7", "8x − 7", "6x − 7"],
        ans: 2,
        exp: "3(2x − 5) = 6x − 15 dan 2(x + 4) = 2x + 8. Maka 6x − 15 + 2x + 8 = 8x − 7.",
      },
      {
        topic: "ungkapan",
        q: "Nilai bagi ungkapan 2x² − 5x + 1 apabila x = 3.",
        opts: ["10", "4", "−2", "19"],
        ans: 1,
        exp: "2(3)² − 5(3) + 1 = 2(9) − 15 + 1 = 18 − 15 + 1 = 4.",
      },
      {
        topic: "persamaan_linear",
        q: "Selesaikan persamaan linear 5x − 7 = 3x + 9.",
        opts: ["x = 4", "x = 16", "x = −8", "x = 8"],
        ans: 3,
        exp: "5x − 3x = 9 + 7 → 2x = 16 → x = 8.",
      },
      {
        topic: "persamaan_linear",
        q: "Tiga biji bola berharga RM x setiap satu dan dua biji tetikus berharga RM 5 setiap satu. Jumlah harga RM 38. Nyatakan persamaan linear yang betul bagi harga setiap bola.",
        opts: ["3x − 10 = 38", "3x + 10 = 38", "3x + 38 = 10", "x + 10 = 38"],
        ans: 1,
        exp: "Tiga bola = 3x. Dua tetikus = 2 × 5 = 10. Jumlah = 3x + 10 = 38.",
      },
      {
        topic: "pemfaktoran",
        q: "Faktorkan 2x² + 8x.",
        opts: ["2x(x + 4)", "2x(x − 4)", "x(2x + 8)", "2(x² + 4x)"],
        ans: 0,
        exp: "Faktor sepunya terbesar ialah 2x. Maka 2x² + 8x = 2x(x + 4).",
      },
      {
        topic: "pemfaktoran",
        q: "Ringkaskan (x² − 9)/(x − 3).",
        opts: ["x − 3", "x² + 3", "1", "x + 3"],
        ans: 3,
        exp: "x² − 9 = (x − 3)(x + 3). Jadi (x − 3)(x + 3)/(x − 3) = x + 3, untuk x ≠ 3.",
      },
      {
        topic: "rumus",
        q: "Diberi A = ½bh, ungkapkan h sebagai perkara rumus.",
        opts: ["h = A/2b", "h = Ab/2", "h = 2A/b", "h = 2b/A"],
        ans: 2,
        exp: "A = ½bh. Darab kedua-dua belah dengan 2: 2A = bh. Bahagi dengan b: h = 2A/b.",
      },
      {
        topic: "rumus",
        q: "Luas trapezium ialah ½(a + b)h. Jika luasnya 36 cm², a = 4 cm dan b = 8 cm, cari tinggi, h.",
        opts: ["3 cm", "12 cm", "6 cm", "4 cm"],
        ans: 2,
        exp: "36 = ½(4 + 8)h = 6h. Maka h = 6 cm.",
        svg: UJIAN_SVG.trapezium({ aLabel: "4 cm", bLabel: "8 cm", hLabel: "h cm" }),
      },
      {
        topic: "indeks",
        q: "Nilai bagi 2⁻³.",
        opts: ["8", "1/8", "−8", "1/16"],
        ans: 1,
        exp: "Indeks negatif bermaksud songsang: 2⁻³ = 1/2³ = 1/8.",
      },
      {
        topic: "indeks",
        q: "Permudahkan 2p⁴ ÷ p⁷.",
        opts: ["2p³", "p³/2", "2p⁷", "2/p³"],
        ans: 3,
        exp: "Asas sama, tolak indeks: p⁴ ÷ p⁷ = p⁻³ = 1/p³. Maka 2/p³.",
      },
      {
        topic: "linear",
        q: "Cari persamaan bagi garis lurus yang melalui titik (2, 5) dan (4, 11).",
        opts: ["y = 3x + 1", "y = 2x − 1", "y = 3x − 1", "y = 6x − 7"],
        ans: 2,
        exp: "m = (11 − 5)/(4 − 2) = 3. Dengan titik (2, 5): 5 = 3(2) + c → c = −1. Jadi y = 3x − 1.",
      },
      {
        topic: "linear",
        q: "Rajah di bawah menunjukkan satu garis lurus. Cari kecerunan, m, bagi garis itu.",
        opts: ["2", "1", "3", "1/2"],
        ans: 0,
        exp: "Kecerunan = (3 − 1)/(1 − 0) = 2. Garis melalui (0, 1) dan (1, 3).",
        svg: UJIAN_SVG.lineGraph({
          id: "a1", m: 2, c: 1,
          xMin: -1, xMax: 4, yMin: -3, yMax: 9,
          points: [[0, 1], [1, 3], [2, 5]],
        }),
      },
      {
        topic: "fungsi",
        q: "Diberi f(x) = 2x² − 3x + 1, cari nilai f(2).",
        opts: ["11", "5", "3", "1"],
        ans: 2,
        exp: "f(2) = 2(2)² − 3(2) + 1 = 8 − 6 + 1 = 3.",
      },
      {
        topic: "fungsi",
        q: "Rajah di bawah menunjukkan parabola f(x) = x² + bx + c yang melalui titik (0, 5) dan (2, 1). Cari nilai f(3).",
        opts: ["2", "−2", "8", "14"],
        ans: 0,
        exp: "f(0) = 5 → c = 5. f(2) = 1 → 4 + 2b + 5 = 1 → b = −4. Maka f(3) = 9 − 12 + 5 = 2.",
        svg: UJIAN_SVG.parabola({
          id: "a2", a: 1, h: 2, k: 1,
          xMin: -1, xMax: 5, yMin: -2, yMax: 10,
          points: [[0, 5], [2, 1]],
        }),
      },
      {
        topic: "ketaksamaan",
        q: "Selesaikan ketaksamaan linear 3x − 2 < 7.",
        opts: ["x ≤ 3", "x > 3", "x ≥ 3", "x < 3"],
        ans: 3,
        exp: "3x − 2 < 7 → 3x < 9 → x < 3.",
      },
      {
        topic: "ketaksamaan",
        q: "Selesaikan ketaksamaan linear 5 − 2x ≤ 11.",
        opts: ["x ≤ −3", "x ≥ −3", "x ≥ 3", "x ≤ 3"],
        ans: 1,
        exp: "5 − 2x ≤ 11 → −2x ≤ 6. Bahagi dengan −2 (tanda bertukar): x ≥ −3.",
      },
      {
        topic: "ubahan",
        q: "y berubah langsung dengan x. Jika y = 12 apabila x = 4, cari y apabila x = 7.",
        opts: ["21", "28", "16", "9"],
        ans: 0,
        exp: "y = kx, jadi k = 12/4 = 3. Maka y = 3 × 7 = 21.",
      },
      {
        topic: "ubahan",
        q: "y berubah songsang dengan x. Jika y = 8 apabila x = 3, cari y apabila x = 6.",
        opts: ["16", "24", "4", "6"],
        ans: 2,
        exp: "xy = k, jadi k = 8 × 3 = 24. Maka y = 24/6 = 4.",
      },
      {
        topic: "matriks",
        q: "Tentukan nilai penentu (determinan) bagi matriks di bawah.",
        opts: ["10", "12", "2", "14"],
        ans: 0,
        exp: "penentu = (3 × 4) − (1 × 2) = 12 − 2 = 10.",
        svg: UJIAN_SVG.matrix({ matrices: [{ name: "M", rows: [[3, 1], [2, 4]] }] }),
      },
      {
        topic: "matriks",
        q: "Cari hasil darab AB bagi matriks A dan B di bawah.",
        opts: ["[[2,4],[6,4]]", "[[4,2],[8,6]]", "[[2,4],[6,8]]", "[[2,0],[0,2]]"],
        ans: 2,
        exp: "AB = [[1(2)+2(0), 1(0)+2(2)], [3(2)+4(0), 3(0)+4(2)]] = [[2,4],[6,8]].",
        svg: UJIAN_SVG.matrix({
          matrices: [
            { name: "A", rows: [[1, 2], [3, 4]] },
            { name: "B", rows: [[2, 0], [0, 2]] },
          ],
        }),
      },
    ],
  },

  /* ---------------------------------------------------------------- SET B */
  {
    id: "B",
    title: "Set B",
    desc: "Kertas peperiksaan kedua. 20 soalan, 30 minit, merangkumi kesemua 10 topik.",
    questions: [
      {
        topic: "ungkapan",
        q: "Sederhanakan ungkapan (2x + 3)(x − 4).",
        opts: ["2x² − 11x − 12", "2x² − 5x + 12", "2x² − 5x − 12", "5x² − 11x − 12"],
        ans: 2,
        exp: "2x(x − 4) + 3(x − 4) = 2x² − 8x + 3x − 12 = 2x² − 5x − 12.",
      },
      {
        topic: "ungkapan",
        q: "Ringkaskan 5(x − 2) − 3(2x + 1).",
        opts: ["x − 13", "−x − 13", "−x + 13", "11x − 13"],
        ans: 1,
        exp: "5x − 10 − 6x − 3 = −x − 13.",
      },
      {
        topic: "persamaan_linear",
        q: "Selesaikan persamaan linear (2x + 5)/3 = x + 1.",
        opts: ["x = 1", "x = 2", "x = 3", "x = −2"],
        ans: 1,
        exp: "2x + 5 = 3(x + 1) = 3x + 3. Maka 2 = x, jadi x = 2.",
      },
      {
        topic: "persamaan_linear",
        q: "Lima tiket dewasa berharga RM x setiap satu dan tiga tiket kanak-kanak berharga RM 6 setiap satu. Jumlah RM 68. Nyatakan persamaan linear yang betul.",
        opts: ["5x − 18 = 68", "x + 18 = 68", "5x + 68 = 18", "5x + 18 = 68"],
        ans: 3,
        exp: "Lima tiket = 5x. Tiga tiket kanak-kanak = 3 × 6 = 18. Jumlah = 5x + 18 = 68.",
      },
      {
        topic: "pemfaktoran",
        q: "Faktorkan x² − 5x + 6.",
        opts: ["(x + 2)(x + 3)", "(x − 2)(x − 3)", "(x − 1)(x − 6)", "(x + 2)(x − 3)"],
        ans: 1,
        exp: "Cari dua nombor yang darab = 6 dan tambah = −5, iaitu −2 dan −3. Jadi (x − 2)(x − 3).",
      },
      {
        topic: "pemfaktoran",
        q: "Ringkaskan (x³ − x)/(x² − 1).",
        opts: ["x − 1", "x", "x²", "1"],
        ans: 1,
        exp: "x³ − x = x(x² − 1) = x(x − 1)(x + 1). Jadi (x(x − 1)(x + 1))/((x − 1)(x + 1)) = x, untuk x ≠ ±1.",
      },
      {
        topic: "rumus",
        q: "Diberi y = mx + c, ungkapkan c sebagai perkara rumus.",
        opts: ["c = y + mx", "c = m(x − y)", "c = y − mx", "c = y/m − x"],
        ans: 2,
        exp: "y = mx + c. Tolak mx daripada kedua-dua belah: c = y − mx.",
      },
      {
        topic: "rumus",
        q: "Luas bulatan ialah πr². Jika luas bulatan itu 154 cm² dan π = 22/7, cari jejari, r, dalam cm.",
        opts: ["7 cm", "11 cm", "14 cm", "3.5 cm"],
        ans: 0,
        exp: "154 = (22/7)r² → r² = 154 × 7/22 = 49 → r = 7 cm.",
        svg: UJIAN_SVG.circle({ rLabel: "r cm" }),
      },
      {
        topic: "indeks",
        q: "Nilai bagi 27<sup>2/3</sup>.",
        opts: ["9", "3", "27", "81"],
        ans: 0,
        exp: "27<sup>2/3</sup> = (³√27)² = 3² = 9.",
      },
      {
        topic: "indeks",
        q: "Selesaikan 3^x = 81.",
        opts: ["5", "2", "4", "6"],
        ans: 2,
        exp: "3⁴ = 81, jadi x = 4.",
      },
      {
        topic: "linear",
        q: "Garis lurus melalui titik (0, 4) dan (3, 10) dilukis pada rajah. Cari persamaan bagi garis itu.",
        opts: ["y = 2x + 2", "y = 3x + 4", "y = 2x + 4", "y = 6x + 4"],
        ans: 2,
        exp: "m = (10 − 4)/(3 − 0) = 2. Pintasan-y ialah 4, jadi y = 2x + 4.",
        svg: UJIAN_SVG.lineGraph({
          id: "b1", m: 2, c: 4,
          xMin: -1, xMax: 5, yMin: -3, yMax: 12,
          points: [[0, 4], [3, 10]],
        }),
      },
      {
        topic: "linear",
        q: "Titik (5, 13) terletak pada garis y = mx + 3. Cari nilai m.",
        opts: ["2", "3", "5", "10"],
        ans: 0,
        exp: "13 = 5m + 3 → 5m = 10 → m = 2.",
      },
      {
        topic: "fungsi",
        q: "Persamaan kuadratik x² − 5x + 6 = 0 mempunyai dua punca. Cari jumlah kedua-dua puncanya.",
        opts: ["6", "−5", "5", "1"],
        ans: 2,
        exp: "Jumlah punca = −b/a = −(−5)/1 = 5.",
      },
      {
        topic: "fungsi",
        q: "Puncak parabola ialah (−2, 5) dan ia melalui titik (0, 1). Cari persamaan bagi f(x).",
        opts: ["f(x) = (x + 2)² + 5", "f(x) = −(x − 2)² + 5", "f(x) = −(x + 2)² + 5", "f(x) = −(x + 2)² − 5"],
        ans: 2,
        exp: "f(0) = 1 → a(0 + 2)² + 5 = 1 → 4a = −4 → a = −1. Jadi f(x) = −(x + 2)² + 5.",
        svg: UJIAN_SVG.parabola({
          id: "b2", a: -1, h: -2, k: 5,
          xMin: -5, xMax: 2, yMin: -5, yMax: 7,
          points: [[-2, 5], [0, 1]],
        }),
      },
      {
        topic: "ketaksamaan",
        q: "Selesaikan ketaksamaan linear 4x + 3 > 19.",
        opts: ["x < 4", "x ≥ 4", "x ≤ 4", "x > 4"],
        ans: 3,
        exp: "4x + 3 > 19 → 4x > 16 → x > 4.",
      },
      {
        topic: "ketaksamaan",
        q: "Selesaikan ketaksamaan linear 3x − 4 ≤ 8.",
        opts: ["x ≥ 4", "x ≤ 4", "x < 4", "x > 4"],
        ans: 1,
        exp: "3x − 4 ≤ 8 → 3x ≤ 12 → x ≤ 4.",
      },
      {
        topic: "ubahan",
        q: "z berubah songsang dengan x dan z = kxy. Jika y = 6 apabila x = 2 dan z = 24, cari z apabila x = 4 dan y = 5.",
        opts: ["40", "20", "80", "48"],
        ans: 0,
        exp: "k = z/(xy) = 24/(2 × 6) = 2. Maka z = 2 × 4 × 5 = 40.",
      },
      {
        topic: "ubahan",
        q: "y berubah songsang dengan x, jadi xy = 24. Jika x = 8, cari nilai y.",
        opts: ["192", "3", "8", "32"],
        ans: 1,
        exp: "xy = 24 → y = 24/8 = 3.",
      },
      {
        topic: "matriks",
        q: "Cari hasil A + B bagi matriks A dan B di bawah.",
        opts: ["[[6,8],[12,10]]", "[[4,4],[4,4]]", "[[6,8],[10,12]]", "[[8,10],[12,14]]"],
        ans: 2,
        exp: "Tambah setiap unsur bersesuaian: [[1+5, 2+6], [3+7, 4+8]] = [[6,8],[10,12]].",
        svg: UJIAN_SVG.matrix({
          op: "+",
          matrices: [
            { name: "A", rows: [[1, 2], [3, 4]] },
            { name: "B", rows: [[5, 6], [7, 8]] },
          ],
        }),
      },
      {
        topic: "matriks",
        q: "Cari hasil A − B bagi matriks A dan B di bawah.",
        opts: ["[[3,7],[4,2]]", "[[2,5],[3,1]]", "[[1,3],[2,0]]", "[[1,3],[2,2]]"],
        ans: 2,
        exp: "Tolak setiap unsur bersesuaian: [[2−1, 5−2], [3−1, 1−1]] = [[1,3],[2,0]].",
        svg: UJIAN_SVG.matrix({
          op: "−",
          matrices: [
            { name: "A", rows: [[2, 5], [3, 1]] },
            { name: "B", rows: [[1, 2], [1, 1]] },
          ],
        }),
      },
    ],
  },

  /* ---------------------------------------------------------------- SET C */
  {
    id: "C",
    title: "Set C",
    desc: "Kertas peperiksaan ketiga. 20 soalan, 30 minit, merangkumi kesemua 10 topik.",
    questions: [
      {
        topic: "ungkapan",
        q: "Sederhanakan ungkapan 4x(3x − 2) + 3(x² + 4).",
        opts: ["15x² + 8x + 12", "15x² − 8x + 12", "9x² − 8x + 12", "15x² − 8x + 4"],
        ans: 1,
        exp: "4x(3x − 2) = 12x² − 8x dan 3(x² + 4) = 3x² + 12. Jumlah = 15x² − 8x + 12.",
      },
      {
        topic: "ungkapan",
        q: "Nilai bagi ungkapan 3a² − 4a apabila a = −2.",
        opts: ["4", "12", "20", "−4"],
        ans: 2,
        exp: "3(−2)² − 4(−2) = 12 + 8 = 20.",
      },
      {
        topic: "persamaan_linear",
        q: "Selesaikan persamaan linear 7 − 2x = x + 13.",
        opts: ["x = 2", "x = −2", "x = 3", "x = −3"],
        ans: 1,
        exp: "7 − 2x = x + 13 → −6 = 3x → x = −2.",
      },
      {
        topic: "persamaan_linear",
        q: "Yuran kelab ialah RM 800 tetap dan RM 5 bagi setiap aktiviti. Jumlah bayaran yang diterima ialah RM 2300. Cari bilangan aktiviti.",
        opts: ["300", "150", "250", "200"],
        ans: 0,
        exp: "5x + 800 = 2300 → 5x = 1500 → x = 300.",
      },
      {
        topic: "pemfaktoran",
        q: "Faktorkan 6x² + 11x + 3.",
        opts: ["(3x + 1)(2x + 3)", "(3x − 1)(2x − 3)", "(3x + 3)(2x + 1)", "(6x + 1)(x + 3)"],
        ans: 0,
        exp: "ac = 18 dan b = 11. Pasangan (9, 2) memberikan (3x + 1)(2x + 3).",
      },
      {
        topic: "pemfaktoran",
        q: "Ringkaskan (2x + 4)/(x² + 3x + 2).",
        opts: ["2(x + 2)/(x + 1)", "2/(x + 2)", "1/(x + 1)", "2/(x + 1)"],
        ans: 3,
        exp: "2x + 4 = 2(x + 2) dan x² + 3x + 2 = (x + 1)(x + 2). Jadi 2/(x + 1), untuk x ≠ −1, −2.",
      },
      {
        topic: "rumus",
        q: "Diberi V = πr²h, ungkapkan h sebagai perkara rumus.",
        opts: ["h = V/πr²", "h = πr²/V", "h = V/πr", "h = πV/r²"],
        ans: 0,
        exp: "V = πr²h → V/(πr²) = h. Maka h = V/πr².",
      },
      {
        topic: "rumus",
        q: "Luas segitiga ialah ½ × asas × tinggi. Jika luasnya 24 cm² dan asasnya 8 cm, cari tinggi, h, dalam cm.",
        opts: ["3 cm", "12 cm", "8 cm", "6 cm"],
        ans: 3,
        exp: "24 = ½ × 8 × h = 4h. Maka h = 6 cm.",
        svg: UJIAN_SVG.triangle({ bLabel: "8 cm", hLabel: "h cm" }),
      },
      {
        topic: "indeks",
        q: "Nilai bagi (−2)⁴.",
        opts: ["16", "8", "−16", "−8"],
        ans: 0,
        exp: "(−2)⁴ = (−2)(−2)(−2)(−2) = 16.",
      },
      {
        topic: "indeks",
        q: "Nilai bagi 4<sup>3/2</sup>.",
        opts: ["6", "8", "16", "4"],
        ans: 1,
        exp: "4<sup>3/2</sup> = (√4)³ = 2³ = 8.",
      },
      {
        topic: "linear",
        q: "Rajah di bawah menunjukkan garis lurus y = x − 2. Cari pintasan-y bagi garis itu.",
        opts: ["2", "−2", "0", "1"],
        ans: 1,
        exp: "Pintasan-y ialah nilai y apabila x = 0, iaitu y = −2.",
        svg: UJIAN_SVG.lineGraph({
          id: "c1", m: 1, c: -2,
          xMin: -2, xMax: 4, yMin: -5, yMax: 6,
          points: [[0, -2], [2, 0]],
        }),
      },
      {
        topic: "linear",
        q: "Garis lurus melalui titik (1, 4) dan (5, 4) dilukis pada rajah. Cari persamaan bagi garis itu.",
        opts: ["y = 4x", "y = 0", "y = 4", "y = 4x + 4"],
        ans: 2,
        exp: "Kedua-dua titik mempunyai y = 4, jadi garisnya mendatar: y = 4.",
        svg: UJIAN_SVG.lineGraph({
          id: "c2", m: 0, c: 4,
          xMin: -1, xMax: 7, yMin: -1, yMax: 8,
          points: [[1, 4], [5, 4]],
        }),
      },
      {
        topic: "fungsi",
        q: "Selesaikan persamaan kuadratik x² − 4x − 5 = 0.",
        opts: ["x = 5 atau x = 1", "x = −5 atau x = −1", "x = 5 atau x = −1", "x = −5 atau x = 1"],
        ans: 2,
        exp: "x² − 4x − 5 = (x − 5)(x + 1) = 0. Jadi x = 5 atau x = −1.",
      },
      {
        topic: "fungsi",
        q: "Parabola melalui titik (0, 0) dan (2, 8) dan ber bentuk y = ax². Cari nilai a.",
        opts: ["2", "4", "1", "8"],
        ans: 0,
        exp: "f(2) = 8 → a(2)² = 8 → 4a = 8 → a = 2.",
        svg: UJIAN_SVG.parabola({
          id: "c3", a: 2, h: 0, k: 0,
          xMin: -1, xMax: 3, yMin: -2, yMax: 10,
          points: [[0, 0], [2, 8]],
        }),
      },
      {
        topic: "ketaksamaan",
        q: "Selesaikan ketaksamaan linear −2x + 7 > 1.",
        opts: ["x > 3", "x < 3", "x ≤ 3", "x ≥ 3"],
        ans: 1,
        exp: "−2x + 7 > 1 → −2x > −6. Bahagi dengan −2 (tanda bertukar): x < 3.",
      },
      {
        topic: "ketaksamaan",
        q: "Rajah garis nombor di bawah menunjukkan satu julat jawapan. Nyatakan ketaksamaan linear yang bersamaan.",
        opts: ["−2 < x < 3", "−3 ≤ x ≤ 2", "−2 ≤ x ≤ 3", "x ≤ 3"],
        ans: 2,
        exp: "Julat bermula pada −2 dan berakhir pada 3, dengan kedua-dua titik penuh (tertutup), jadi −2 ≤ x ≤ 3.",
        svg: UJIAN_SVG.numberLine({
          from: -5, to: 6, step: 1,
          shade: { from: -2, to: 3 },
          boundary: { at: -2, open: false },
          boundary2: { at: 3, open: false },
        }),
      },
      {
        topic: "ubahan",
        q: "y berubah langsung dengan x. Jika y = 15 apabila x = 5, cari y apabila x = 8.",
        opts: ["40", "21", "18", "24"],
        ans: 3,
        exp: "k = 15/5 = 3. Maka y = 3 × 8 = 24.",
      },
      {
        topic: "ubahan",
        q: "z berubah songsang dengan x. Jika z = 36 apabila x = 4, cari z apabila x = 6.",
        opts: ["18", "21", "30", "24"],
        ans: 3,
        exp: "xz = k = 36 × 4 = 144. Maka z = 144/6 = 24.",
      },
      {
        topic: "matriks",
        q: "Cari hasil darab matriks A dengan matriks B di bawah.",
        opts: ["[[2,5],[3,6]]", "[[2,5],[3,8]]", "[[3,4],[5,8]]", "[[2,1],[3,2]]"],
        ans: 1,
        exp: "AB = [[2(1)+1(0), 2(2)+1(1)], [3(1)+2(0), 3(2)+2(1)]] = [[2,5],[3,8]].",
        svg: UJIAN_SVG.matrix({
          matrices: [
            { name: "A", rows: [[2, 1], [3, 2]] },
            { name: "B", rows: [[1, 2], [0, 1]] },
          ],
        }),
      },
      {
        topic: "matriks",
        q: "Hitung penentu (determinan) bagi matriks di bawah.",
        opts: ["−1", "1", "11", "−11"],
        ans: 0,
        exp: "penentu = (5 × 1) − (3 × 2) = 5 − 6 = −1.",
        svg: UJIAN_SVG.matrix({ matrices: [{ name: "M", rows: [[5, 3], [2, 1]] }] }),
      },
    ],
  },
];

/* The ten AlgebraHub topics that every exam paper must cover. Used by the
   results screen to show a topic-by-topic breakdown. */
const UJIAN_TOPICS = [
  { key: "ungkapan",         label: "Ungkapan Algebra" },
  { key: "persamaan_linear", label: "Persamaan Linear" },
  { key: "pemfaktoran",      label: "Pemfaktoran & Pecahan" },
  { key: "rumus",            label: "Rumus Algebra" },
  { key: "indeks",           label: "Indeks" },
  { key: "linear",           label: "Garis Lurus" },
  { key: "fungsi",           label: "Fungsi Kuadratik" },
  { key: "ketaksamaan",      label: "Ketaksamaan Linear" },
  { key: "ubahan",           label: "Ubahan" },
  { key: "matriks",          label: "Matriks" },
];
