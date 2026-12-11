// ---------------------------------------------------------------------------
// E-BOOK — viewer untuk slaid nota Matematik SPM
//
// Fail JPEG dijana daripada "Copy of NOTA-MATEMATIK-SPM-2021-1-1.pdf":
//   ebook/slaid-01.jpg .. slaid-48.jpg   (gambar penuh)
//   ebook/thumbs/slaid-01.jpg .. 48.jpg  (thumbnail untuk senarai slaid)
//
// Setiap topik app dipautkan ke satu atau lebih slaid nota melalui
// EBOOK_SLIDES. Apabila halaman pelajaran dibuka, e-book 우선 paparkan
// slaid topik tersebut sahaja; butang "Buka buku penuh" membuka
// keseluruhan 48 slaid.
// ---------------------------------------------------------------------------

const EBOOK_TOTAL = 48;

// Peta topic key (dari DATA) -> slaid nota yang berkaitan.
const EBOOK_SLIDES = {
  ungkapan:          [4],
  persamaan_linear: [5],
  pemfaktoran:       [12],
  rumus:             [13],
  indeks:            [22],
  linear:            [30],
  quadratic:         [31],
  fungsi:            [31],
  system:            [5],
  ketaksamaan:      [36],
  ubahan:            [41],
  matriks:           [42],
};

// Tajuk ringkas setiap slaid — untuk senarai navigasi (kandungan buku).
const EBOOK_TITLES = [
  "Halaman Muka Surat",
  "Kandungan Topik Rumus Matematik SPM",
  "Nombor, Nisbah, Faktor dan Gandaan",
  "Kuasa Dua, Kuasa Tiga, Nisbah Kadar & Ungkapan Algebra",
  "Persamaan Linear",
  "Ketaksamaan Linear",
  "Garis dan Sudut",
  "Poligon Asas",
  "Perimeter dan Luas",
  "Teorem Pythagoras & Pengendiean Data",
  "Pola dan Jujukan",
  "Pemfaktoran dan Pecahan Algebra",
  "Rumus Algebra",
  "Poligon, Simetri dan Paksi Simetri",
  "Bulatan",
  "Bentuk Geometri Tiga Dimensi",
  "Koordinat, Jarak, Titik Tengah & Graf Fungsi",
  "Hubungan & Graf Fungsi",
  "Transformasi Isometri",
  "Sukatan Kecenderungan & Memusat",
  "Ruang Sampel & Peristiwa",
  "Tanda Tanda Indeks",
  "Angka Bererti",
  "Simpanan, Pelaburan, Kredit & Hutang",
  "Lukisan Berskala",
  "Nisbah Trigonometri",
  "Sudut & Tangen Bagi Bulatan",
  "Pelan dan Dongakan",
  "Lokus Dalam Dua Dimensi",
  "Garis Lurus",
  "Fungsi & Persamaan Kuadratik Dalam Satu Pemboleh Ubah",
  "Asas Nombor",
  "Penaakulan Logik",
  "Operasi Set",
  "Rangkaian Dalam Teori Graf",
  "Ketaksamaan Linear Dalam Dua Pemboleh Ubah",
  "Graf Gerakan",
  "Sukatan Serakan Data",
  "Kebarangkalian Peristiwa Bergabung",
  "Matematik Pengguna: Pengurusan Kewangan",
  "Ubahан",
  "Matriks",
  "Matematik Pengguna: Insurans",
  "Matematik Pengguna: Percukaiian",
  "Kongruen, Pembesaran & Transformasi",
  "Nisbah & Graf Fungsi Trigonometri",
  "Histogram, Poligon Kekerapan & OGIF",
  "Permodelan Matematik",
];

// Keadaan viewer e-book (berdikari daripada SPA supaya viewer kekal
// terbuka semasa student menatal slaid).
const EBOOK = {
  page: 1,          // slaid semasa (1..48)
  zoom: 1,          // 1 = muat lebar, >1 = zum
  open: false,      // adakah viewer penuh sedang dibuka
  scope: "topic",   // "topic" = slaid topik sahaja, "full" = keseluruhan 48 slaid

  // Senarai slaid yang boleh ditatal dalam skop semasa.
  list() {
    if (this.scope === "full") {
      const all = [];
      for (let i = 1; i <= EBOOK_TOTAL; i++) all.push(i);
      return all;
    }
    return EBOOK_SLIDES[state.topic] || [];
  },

  title(n) {
    return EBOOK_TITLES[n - 1] || `Slaid ${n}`;
  },

  // Buka viewer e-book pada skop tertentu.
  show(scope, startPage) {
    this.scope = scope;
    const list = this.list();
    if (scope === "full") {
      this.page = startPage || this.page || 1;
    } else {
      this.page = list.includes(startPage) ? startPage : (list[0] || 1);
    }
    this.zoom = 1;
    this.open = true;
    document.getElementById("ebookViewer").classList.add("show");
    this.paint();
  },

  hide() {
    this.open = false;
    document.getElementById("ebookViewer").classList.remove("show");
  },

  // Lompat ke slaid (nombor mutlak 1..48).
  goto(n) {
    const list = this.list();
    if (!list.length) return;
    if (list.includes(n)) {
      this.page = n;
    } else {
      // Skop topik: lompat ke slaid pertama topik bila ke luar skop.
      this.page = list[0];
    }
    this.paint();
  },

  next() {
    const list = this.list();
    const i = list.indexOf(this.page);
    if (i >= 0 && i < list.length - 1) this.page = list[i + 1];
    this.paint();
  },

  prev() {
    const list = this.list();
    const i = list.indexOf(this.page);
    if (i > 0) this.page = list[i - 1];
    this.paint();
  },

  zoomIn() {
    this.zoom = Math.min(3, Math.round((this.zoom + 0.25) * 100) / 100);
    this.paint();
  },

  zoomOut() {
    this.zoom = Math.max(1, Math.round((this.zoom - 0.25) * 100) / 100);
    this.paint();
  },

  resetZoom() {
    this.zoom = 1;
    this.paint();
  },

  // Lukis semula viewer (gambar + bar slaid).
  paint() {
    const viewer = document.getElementById("ebookViewer");
    if (!viewer) return;
    const list = this.list();
    const n = this.page;
    const pos = list.indexOf(this.page);   // kedudukan slaid semasa dalam senarai

    const stage = document.getElementById("ebStage");
    const img = document.getElementById("ebImage");
    if (img) {
      img.src = `ebook/slaid-${String(n).padStart(2, "0")}.jpg`;
      img.alt = this.title(n);
      // Guna "zoom" (bukan transform) supaya kawasan skrol ikut membesar
      // dan slaid boleh ditatal when zummed.
      img.style.zoom = this.zoom > 1 ? String(this.zoom) : "";
    }

    const cap = document.getElementById("ebCaption");
    if (cap) {
      
      const counter = this.scope === "full"
        ? `Slaid ${n} / ${EBOOK_TOTAL}`
        : `Slaid ${n} · ${pos + 1} daripada ${list.length}`;
      cap.innerHTML = `
        <span class="eb-title">${this.title(n)}</span>
        <span class="eb-count">${counter}</span>`;
    }

    // Bar navigasi slaid — thumbnail.
    const strip = document.getElementById("ebStrip");
    if (strip) {
      strip.innerHTML = list.map((p) => `
        <button class="eb-thumb ${p === n ? "active" : ""}" onclick="EBOOK.goto(${p})" title="${this.title(p)}">
          <img src="ebook/thumbs/slaid-${String(p).padStart(2, "0")}.jpg" alt="${this.title(p)}" loading="lazy">
          <span class="eb-thumb-num">${p}</span>
        </button>`).join("");
      const active = strip.querySelector(".eb-thumb.active");
      if (active) active.scrollIntoView({ block: "nearest", inline: "center" });
    }

    const btnPrev = document.getElementById("ebPrev");
    const btnNext = document.getElementById("ebNext");
    if (btnPrev) btnPrev.disabled = pos <= 0;
    if (btnNext) btnNext.disabled = pos < 0 || pos >= list.length - 1;

    const zoomLabel = document.getElementById("ebZoomLabel");
    if (zoomLabel) zoomLabel.textContent = Math.round(this.zoom * 100) + "%";
  },
};

// ---------------------------------------------------------------------------
// Kad e-book untuk halaman pelajaran — menggantikan kad "Contoh kerja".
// app.js memanggil renderEbookCard() semasa membina halaman pelajaran,
// jadi fungsi ini mesti wujud (ebook.js dimuat sebelum app.js).
// ---------------------------------------------------------------------------
function renderEbookCard(topicKey) {
  const slides = EBOOK_SLIDES[topicKey] || [];
  const heading = `
    <div class="card-heading eb-card-heading">
      <span class="eb-card-icon">📖</span>
      <span>E-Book Nota Matematik SPM</span>
    </div>`;

  if (!slides.length) {
    return `
      <div class="card eb-card">
        ${heading}
        <p class="eb-empty">Tiada slaid e-book untuk topik ini.</p>
      </div>`;
  }

  const first = slides[0];
  const firstTitle = EBOOK_TITLES[first - 1] || `Slaid ${first}`;
  const imgSrc = `ebook/slaid-${String(first).padStart(2, "0")}.jpg`;

  return `
    <div class="card eb-card">
      <div class="card-heading eb-card-heading">
        <span class="eb-card-icon">📖</span>
        <span>E-Book Nota Matematik SPM</span>
        <button class="eb-open-full" onclick="EBOOK.show('full', ${first})">Buka buku penuh</button>
      </div>

      <div class="eb-preview" onclick="EBOOK.show('topic', ${first})" title="Buka slaid nota">
        <img class="eb-preview-img" src="${imgSrc}" alt="${firstTitle}" loading="lazy">
        <span class="eb-preview-hint">Klik untuk buka slaid nota</span>
      </div>

      <div class="eb-card-foot">
        <span class="eb-card-title">${firstTitle}</span>
        <span class="eb-card-more">${slides.length} slaid untuk topik ini</span>
      </div>
    </div>`;
}

// ---------------------------------------------------------------------------
// Panel viewer e-book (dimasukkan sekali dalam index.html).
// ---------------------------------------------------------------------------
function mountEbookViewer() {
  if (document.getElementById("ebookViewer")) return;
  const wrap = document.createElement("div");
  wrap.className = "eb-viewer";
  wrap.id = "ebookViewer";
  wrap.innerHTML = `
    <div class="eb-backdrop" onclick="EBOOK.hide()"></div>
    <div class="eb-panel" role="dialog" aria-label="E-Book Nota Matematik">
      <div class="eb-top">
        <div class="eb-top-left">
          <span class="eb-top-icon">📖</span>
          <span class="eb-top-title">E-Book Nota Matematik SPM</span>
        </div>
        <div class="eb-top-right">
          <button class="eb-tool" onclick="EBOOK.zoomOut()" title="Kecil">−</button>
          <span class="eb-zoom-label" id="ebZoomLabel">100%</span>
          <button class="eb-tool" onclick="EBOOK.zoomIn()" title="Besar">+</button>
          <button class="eb-tool eb-tool-reset" onclick="EBOOK.resetZoom()" title="Muat semula">⤢</button>
          <button class="eb-tool eb-tool-close" onclick="EBOOK.hide()" title="Tutup">✕</button>
        </div>
      </div>

      <div class="eb-body">
        <!-- Senarai slaid di kiri — slaid Nota ini menegak, jadi rel
             menegak memberi ruang baca yang lebih besar. -->
        <div class="eb-rail">
          <div class="eb-rail-title">Kandungan</div>
          <div class="eb-strip" id="ebStrip"></div>
        </div>

        <div class="eb-main">
          <div class="eb-stage" id="ebStage">
            <button class="eb-nav eb-nav-prev" id="ebPrev" onclick="EBOOK.prev()" title="Slaid sebelum">‹</button>
            <div class="eb-stage-inner" id="ebScroll">
              <img id="ebImage" class="eb-image" alt="">
            </div>
            <button class="eb-nav eb-nav-next" id="ebNext" onclick="EBOOK.next()" title="Slaid seterusnya">›</button>
          </div>

          <div class="eb-caption" id="ebCaption"></div>
        </div>
      </div>
    </div>`;
  document.body.appendChild(wrap);

  // Kekunci papan: ← / → untuk slaid, Esc untuk tutup, +/- untuk zum.
  document.addEventListener("keydown", (e) => {
    if (!EBOOK.open) return;
    if (e.key === "Escape") EBOOK.hide();
    else if (e.key === "ArrowRight") EBOOK.next();
    else if (e.key === "ArrowLeft") EBOOK.prev();
    else if (e.key === "+" || e.key === "=") EBOOK.zoomIn();
    else if (e.key === "-") EBOOK.zoomOut();
  });
}
