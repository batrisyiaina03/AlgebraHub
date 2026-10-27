/* ===========================================================================
   UJIAN ENGINE — the exam paper itself.
   ---------------------------------------------------------------------------
   Like a real exam paper:
     • 20 questions, 30 minutes, one countdown clock
     • NO hints, NO correct answer is revealed, NO explanations
     • the student may move freely between questions and change an answer
     • an answer sheet strip shows which questions are done
     • the paper is submitted manually, or automatically when the clock hits 0
   The review (correct answers + explanations) only appears AFTER submitting.
   =========================================================================== */

const UJIAN_DURATION = 30 * 60;          // 30 minutes, in seconds
const UJIAN_LETTERS  = ["A", "B", "C", "D"];

// ---------------------------------------------------------------------------
// STATE
// ---------------------------------------------------------------------------
const UjianState = {
  phase: "menu",        // menu | exam | results
  setIndex: 0,
  questions: [],
  answers: [],          // -1 = unanswered, 0..3 = the chosen option
  current: 0,
  deadline: 0,          // Date.now() timestamp when the clock runs out
  timeLeft: UJIAN_DURATION,
  timerId: null,
  usedTime: 0,
  score: 0,
  saved: false,
  autoSubmitted: false,
};

// ---------------------------------------------------------------------------
// SMALL HELPERS
// ---------------------------------------------------------------------------
function ujianFormatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function ujianCurrentSet() {
  return UJIAN_SETS[UjianState.setIndex];
}

function ujianAnsweredCount() {
  return UjianState.answers.filter((a) => a !== -1).length;
}

// ---------------------------------------------------------------------------
// THE CLOCK
// ---------------------------------------------------------------------------
function startUjianTimer() {
  stopUjianTimer();
  UjianState.deadline = Date.now() + UjianState.timeLeft * 1000;
  UjianState.timerId = setInterval(ujianTick, 500);
  ujianTick();
}

function stopUjianTimer() {
  if (UjianState.timerId) {
    clearInterval(UjianState.timerId);
    UjianState.timerId = null;
  }
}

// The clock is derived from a wall-clock deadline, not from counting ticks.
// If the browser throttles the timer (background tab, slow phone) the paper
// still ends at the right moment.
function ujianTick() {
  if (UjianState.phase !== "exam") return;
  const left = Math.max(0, Math.round((UjianState.deadline - Date.now()) / 1000));
  UjianState.timeLeft = left;

  const el = document.getElementById("ujianTimer");
  if (el) {
    el.textContent = ujianFormatTime(left);
    el.classList.toggle("ujian-timer-danger", left <= 300);
    el.classList.toggle("ujian-timer-critical", left <= 60);
  }

  if (left <= 0) {
    stopUjianTimer();
    submitUjian(true);
  }
}

// ---------------------------------------------------------------------------
// START / STOP
// ---------------------------------------------------------------------------
function startUjian(setIndex) {
  const set = UJIAN_SETS[setIndex];
  if (!set) return;
  UjianState.setIndex = setIndex;
  UjianState.questions = set.questions;
  UjianState.answers = new Array(set.questions.length).fill(-1);
  UjianState.current = 0;
  UjianState.timeLeft = UJIAN_DURATION;
  UjianState.score = 0;
  UjianState.saved = false;
  UjianState.autoSubmitted = false;
  UjianState.phase = "exam";
  startUjianTimer();
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function backToUjianMenu() {
  stopUjianTimer();
  UjianState.phase = "menu";
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ---------------------------------------------------------------------------
// ANSWERING — the student may change their mind until they submit.
// ---------------------------------------------------------------------------
function selectUjianOption(idx) {
  if (UjianState.phase !== "exam") return;
  UjianState.answers[UjianState.current] = idx;

  // Only the option list and the counters change, so we patch the DOM
  // instead of rebuilding the whole page (keeps the scroll position).
  const opts = document.querySelectorAll(".ujian-option");
  opts.forEach((el, k) => el.classList.toggle("selected", k === idx));
  updateUjianSheet();
  updateUjianCounts();
}

function gotoUjianQuestion(i) {
  if (UjianState.phase !== "exam") return;
  if (i < 0 || i >= UjianState.questions.length) return;
  UjianState.current = i;
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function nextUjianQuestion() {
  if (UjianState.current < UjianState.questions.length - 1) gotoUjianQuestion(UjianState.current + 1);
}

function prevUjianQuestion() {
  if (UjianState.current > 0) gotoUjianQuestion(UjianState.current - 1);
}

// Refresh the little answer-sheet strip and the "X dijawab" counter.
function updateUjianSheet() {
  const sheet = document.getElementById("ujianSheet");
  if (sheet) {
    UjianState.answers.forEach((a, i) => {
      const btn = sheet.querySelector(`[data-q="${i}"]`);
      if (!btn) return;
      btn.classList.toggle("answered", a !== -1);
      btn.classList.toggle("current", i === UjianState.current);
    });
  }
  updateUjianCounts();
}

function updateUjianCounts() {
  const n = ujianAnsweredCount();
  const answered = document.getElementById("ujianAnsweredCount");
  if (answered) answered.textContent = `${n} / ${UjianState.questions.length} dijawab`;
}

// ---------------------------------------------------------------------------
// SUBMIT
// ---------------------------------------------------------------------------
function confirmSubmitUjian() {
  const n = ujianAnsweredCount();
  const total = UjianState.questions.length;
  const unanswered = total - n;
  const msg = unanswered === 0
    ? "Serah jawapan sekarang? Kertas akan dihantar dan jawapan betul akan dipaparkan."
    : `Anda belum menjawab ${unanswered} daripada ${total} soalan. Soalan yang tidak dijawab akan dikira salah. Serah jawapan sekarang?`;
  if (confirm(msg)) submitUjian(false);
}

function submitUjian(auto) {
  if (UjianState.phase !== "exam") return;
  stopUjianTimer();

  let score = 0;
  UjianState.questions.forEach((q, i) => {
    if (UjianState.answers[i] === q.ans) score++;
  });
  UjianState.score = score;
  UjianState.usedTime = UJIAN_DURATION - UjianState.timeLeft;
  UjianState.autoSubmitted = !!auto;
  UjianState.phase = "results";

  // Save the attempt to the scoreboard. "Ujian Set A" is not a key in
  // DATA, so the scoreboard shows the label verbatim.
  if (!UjianState.saved && typeof ScoreBoard !== "undefined") {
    try {
      ScoreBoard.add(`Ujian ${ujianCurrentSet().title}`, score, UjianState.questions.length, UjianState.usedTime);
      UjianState.saved = true;
    } catch (e) { /* storage full / private mode — the paper still works */ }
  }

  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ===========================================================================
// RENDERERS
// ===========================================================================

// ---------------------------------------------------------------------------
// MENU — pick one of the three papers
// ---------------------------------------------------------------------------
function renderUjianMenu() {
  const cards = UJIAN_SETS.map((set, i) => {
    const topics = [...new Set(set.questions.map((q) => q.topic))];
    return `
    <button class="ujian-set-card" onclick="startUjian(${i})">
      <div class="ujian-set-letter">${set.id}</div>
      <div class="ujian-set-body">
        <div class="ujian-set-title">Kertas Ujian ${set.title}</div>
        <div class="ujian-set-desc">${set.desc}</div>
        <div class="ujian-set-meta">
          <span>📄 ${set.questions.length} soalan</span>
          <span>⏱️ ${UJIAN_DURATION / 60} minit</span>
          <span>🧩 ${topics.length} topik</span>
        </div>
      </div>
      <div class="ujian-set-go">Mula →</div>
    </button>`;
  }).join("");

  return `
  <div class="ujian-page">
    <div class="section-heading">
      <h1>📝 Ujian <span class="g">Algebra</span></h1>
      <p>Jawab seperti dalam peperiksaan sebenar — tiada petunjuk, tiada jawapan sehingga kertas dihantar.</p>
    </div>

    <div class="ujian-rules">
      <div class="ujian-rule">
        <div class="ujian-rule-icon">⏱️</div>
        <div class="ujian-rule-title">30 minit</div>
        <div class="ujian-rule-text">Setiap kertas ada masa 30 minit sahaja. Kertas dihantar automatik apabila masa tamat.</div>
      </div>
      <div class="ujian-rule">
        <div class="ujian-rule-icon">📄</div>
        <div class="ujian-rule-title">20 soalan</div>
        <div class="ujian-rule-text">Semua soalan ialah pilihan tunggal (A, B, C, D). Setiap set merangkumi kesemua 10 topik.</div>
      </div>
      <div class="ujian-rule">
        <div class="ujian-rule-icon">🚫</div>
        <div class="ujian-rule-title">Tiada petunjuk</div>
        <div class="ujian-rule-text">Tiada hint dan tiada jawapan betul ditunjukkan semasa peperiksaan. Semakan hanya selepas penghantaran.</div>
      </div>
    </div>

    <div class="ujian-set-grid">${cards}</div>
  </div>`;
}

// ---------------------------------------------------------------------------
// EXAM — the paper
// ---------------------------------------------------------------------------
function renderUjianExam() {
  const set = ujianCurrentSet();
  const qs = UjianState.questions;
  const q = qs[UjianState.current];
  const selected = UjianState.answers[UjianState.current];
  const total = qs.length;

  // The answer-sheet strip: 1..20, showing what is done and where you are.
  const sheet = qs.map((_, i) => {
    const a = UjianState.answers[i];
    const cls = ["ujian-sheet-btn"];
    if (a !== -1) cls.push("answered");
    if (i === UjianState.current) cls.push("current");
    return `<button class="${cls.join(" ")}" data-q="${i}" onclick="gotoUjianQuestion(${i})">${i + 1}</button>`;
  }).join("");

  const options = q.opts.map((opt, i) => {
    const cls = ["ujian-option"];
    if (i === selected) cls.push("selected");
    return `
    <div class="${cls.join(" ")}" onclick="selectUjianOption(${i})">
      <div class="ujian-option-letter">${UJIAN_LETTERS[i]}</div>
      <div class="ujian-option-text">${opt}</div>
    </div>`;
  }).join("");

  const isLast = UjianState.current === total - 1;

  return `
  <div class="ujian-page ujian-exam-page">
    <div class="ujian-header">
      <div class="ujian-header-left">
        <span class="ujian-set-badge">Kertas ${set.title}</span>
        <span class="ujian-progress">Soalan <strong>${UjianState.current + 1}</strong> / ${total}</span>
        <span class="ujian-answered-count" id="ujianAnsweredCount">${ujianAnsweredCount()} / ${total} dijawab</span>
      </div>
      <div class="ujian-timer-box">
        <span class="ujian-timer-label">⏱️ Masa baki</span>
        <span class="ujian-timer" id="ujianTimer">${ujianFormatTime(UjianState.timeLeft)}</span>
      </div>
    </div>

    <div class="ujian-sheet-wrap">
      <div class="ujian-sheet-label">Lembaran jawapan</div>
      <div class="ujian-sheet" id="ujianSheet">${sheet}</div>
    </div>

    <div class="ujian-question-card">
      <div class="ujian-q-number">Soalan ${UjianState.current + 1}</div>
      <div class="ujian-q-text">${q.q}</div>
      ${q.svg ? `<div class="ujian-figure no-frac">${q.svg}</div>` : ""}
      <div class="ujian-options">${options}</div>
    </div>

    <div class="ujian-footer">
      <button class="ujian-nav-btn" onclick="prevUjianQuestion()" ${UjianState.current === 0 ? "disabled" : ""}>
        ${ICONS.arrowLeft} Sebelumnya
      </button>
      <button class="ujian-nav-btn" onclick="nextUjianQuestion()" ${isLast ? "disabled" : ""}>
        Seterusnya ${ICONS.arrowRight}
      </button>
      <button class="ujian-submit-btn" onclick="confirmSubmitUjian()">Serah Jawapan ✓</button>
    </div>
  </div>`;
}

// ---------------------------------------------------------------------------
// RESULTS — the review, shown only after the paper is handed in
// ---------------------------------------------------------------------------
function renderUjianResults() {
  const set = ujianCurrentSet();
  const qs = UjianState.questions;
  const total = qs.length;
  const score = UjianState.score;
  const pct = Math.round((score / total) * 100);

  let head = "Cemerlang!";
  let sub = "Anda sangat baik dalam matematik.";
  if (pct < 50) { head = "Perlu latihan lagi"; sub = "Jangan putus asa — ulang kaji topik yang anda tersilap."; }
  else if (pct < 70) { head = "Bagus!"; sub = "Usaha yang baik. Sedikit lagi untuk cemerlang."; }
  else if (pct < 90) { head = "Hebat!"; sub = "Skor yang tinggi. Teruskan!important"; }

  // Per-topic breakdown — shows which topic needs more practice.
  const breakdown = UJIAN_TOPICS.map((t) => {
    const list = qs.filter((q) => q.topic === t.key);
    const got = list.filter((q) => UjianState.answers[qs.indexOf(q)] === q.ans).length;
    const p = list.length ? Math.round((got / list.length) * 100) : 0;
    const color = p >= 100 ? "#10B981" : p >= 50 ? "#F59E0B" : "#EF4444";
    return `
    <div class="ujian-topic-row">
      <div class="ujian-topic-name">${t.label}</div>
      <div class="ujian-topic-bar"><div class="ujian-topic-fill" style="width:${p}%;background:${color}"></div></div>
      <div class="ujian-topic-score" style="color:${color}">${got}/${list.length}</div>
    </div>`;
  }).join("");

  // The full review of every question.
  const review = qs.map((q, i) => {
    const chosen = UjianState.answers[i];
    const ok = chosen === q.ans;
    const skipped = chosen === -1;
    const cls = skipped ? "skipped" : ok ? "correct" : "wrong";
    const badge = skipped ? "Tiada jawapan" : ok ? "✓ Betul" : "✗ Salah";
    const topicLabel = (UJIAN_TOPICS.find((t) => t.key === q.topic) || {}).label || q.topic;

    return `
    <div class="ujian-review-item ${cls}">
      <div class="ujian-review-head">
        <span class="ujian-review-num">Soalan ${i + 1}</span>
        <span class="ujian-review-topic">${topicLabel}</span>
        <span class="ujian-review-badge">${badge}</span>
      </div>
      <div class="ujian-review-q">${q.q}</div>
      ${q.svg ? `<div class="ujian-figure no-frac">${q.svg}</div>` : ""}
      <div class="ujian-review-answers">
        ${skipped
          ? `<div class="ujian-review-ans unanswered">Anda tidak menjawab soalan ini.</div>`
          : `<div class="ujian-review-ans ${ok ? "right" : "wrong"}">Jawapan anda: ${UJIAN_LETTERS[chosen]}. ${q.opts[chosen]}</div>`}
        ${ok ? "" : `<div class="ujian-review-ans right">Jawapan betul: ${UJIAN_LETTERS[q.ans]}. ${q.opts[q.ans]}</div>`}
      </div>
      <div class="ujian-review-exp">💡 ${q.exp}</div>
    </div>`;
  }).join("");

  return `
  <div class="ujian-page ujian-results-page">
    <div class="ujian-result-hero">
      <div class="ujian-result-score">
        <div class="ujian-result-num">${score}<span>/${total}</span></div>
        <div class="ujian-result-pct">${pct}%</div>
      </div>
      <div class="ujian-result-text">
        <h2>${head}</h2>
        <p>${sub}</p>
        <div class="ujian-result-meta">
          <span>📄 Kertas ${set.title}</span>
          <span>⏱️ Masa digunakan: ${ujianFormatTime(UjianState.usedTime)}</span>
          ${UjianState.autoSubmitted ? `<span>⚠️ Dihantar automatik — masa tamat</span>` : ""}
        </div>
      </div>
    </div>

    <div class="ujian-result-actions">
      <button class="ujian-nav-btn" onclick="backToUjianMenu()">Pilih Kertas Lain</button>
      <button class="ujian-nav-btn" onclick="startUjian(${UjianState.setIndex})">Ulang Kertas ${set.title}</button>
      <button class="ujian-submit-btn" onclick="App.go('scoreboard')">Lihat Carta Markah</button>
    </div>

    <div class="ujian-breakdown">
      <h3>📊 Pecahan Mengikut Topik</h3>
      ${breakdown}
    </div>

    <div class="ujian-review">
      <h3>📝 Semakan Jawapan</h3>
      ${review}
    </div>
  </div>`;
}

// ---------------------------------------------------------------------------
// MAIN RENDERER for the "ujian" view
// ---------------------------------------------------------------------------
function renderUjian() {
  if (UjianState.phase === "exam") return renderUjianExam();
  if (UjianState.phase === "results") return renderUjianResults();
  return renderUjianMenu();
}
