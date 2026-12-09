"use strict";

const VOCAB = (() => {
  const storageKey = "toeic500.vocab.v1";
  const intervals = [1, 3, 7, 14, 30];
  const dailyLimit = 4;
  const topics = ["Tất cả", "Giao tiếp", "Drone", "TOEIC", "Từ của bạn"];
  const displayNumber = new Intl.NumberFormat("vi-VN");
  const dayMs = 86_400_000;
  const dateFormat = new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "numeric", timeZone: "UTC" });
  const escapeMap = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const safe = text => text.replace(/[&<>"']/g, char => escapeMap[char]);
  const normalize = text => text.toLocaleLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").trim().replace(/\s+/g, " ");
  const empty = () => ({ cards: {}, custom: [], focus: topics[0] });
  const formatDay = day => dateFormat.format(new Date(day * dayMs));
  const today = () => {
    const date = new Date();
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / dayMs;
  };

  let storageFailed = false;
  let sessionDay = today();
  const deferred = new Set();

  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (!saved || typeof saved !== "object") return null;
      const cards = Object.fromEntries(Object.entries(saved.cards || {}).filter(([, card]) =>
        card && Number.isInteger(card.first) && Number.isInteger(card.due) &&
        Number.isInteger(card.level) && card.level >= 0 && card.level < intervals.length,
      ));
      const custom = Array.isArray(saved.custom) ? saved.custom.filter(card =>
        card && /^custom-[0-9a-f]+$/.test(card.id) &&
        [card.phrase, card.meaning, card.example].every(text => typeof text === "string"),
      ) : [];
      return { cards, custom, focus: topics.includes(saved.focus) ? saved.focus : topics[0] };
    } catch (error) {
      if (error.name !== "SyntaxError") storageFailed = true;
      return null;
    }
  }

  let data = read() || empty();

  function update(mutate) {
    if (!storageFailed) data = read() || data;
    if (mutate(data) === false) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(data));
      storageFailed = false;
    } catch {
      storageFailed = true;
    }
  }

  const allCards = () => [...data.custom, ...VOCAB_DECK];
  const inFocus = card => data.focus === topics[0] || card.category === data.focus;
  const newToday = (records, day) => Object.values(records).filter(record => record.first === day).length;

  function reviewSet() {
    const day = today();
    if (day !== sessionDay) {
      deferred.clear();
      sessionDay = day;
    }
    const all = allCards();
    const deck = all.filter(inFocus);
    const due = deck.filter(card => data.cards[card.id]?.due <= day)
      .sort((left, right) => data.cards[left.id].due - data.cards[right.id].due);
    const introduced = newToday(data.cards, day);
    const fresh = deck.filter(card => !data.cards[card.id]).slice(0, Math.max(0, dailyLimit - introduced));
    const revisit = [...deferred].map(id => due.find(card => card.id === id)).find(Boolean);
    const next = due.find(card => !deferred.has(card.id)) || fresh[0] || revisit;
    const future = deck.map(card => data.cards[card.id]?.due).filter(date => date > day);
    return { due, fresh, next, nextDue: Math.min(...future), total: all.length, active: deck.length };
  }

  function grade(card, remembered) {
    const day = today();
    let message;
    update(current => {
      const previous = current.cards[card.id];
      if (previous?.due > day) {
        message = "Thẻ này đã được ôn trong một cửa sổ khác.";
        return false;
      }
      if (!previous && newToday(current.cards, day) >= dailyLimit) {
        message = "Bạn đã đạt lượt từ mới hôm nay.";
        return false;
      }
      const level = previous?.level ?? 0;
      const gap = remembered ? intervals[level] : 0;
      current.cards[card.id] = {
        first: previous?.first ?? day,
        due: day + gap,
        level: remembered ? Math.min(level + 1, intervals.length - 1) : 0,
      };
      deferred.delete(card.id);
      if (!remembered) deferred.add(card.id);
      message = remembered ? `Đã hẹn ôn “${card.phrase}” sau ${gap} ngày · ${formatDay(day + gap)}.` :
        `“${card.phrase}” sẽ xuất hiện lại cuối lượt này.`;
    });
    return message;
  }

  function addPhrase(phraseText, meaningText, exampleText = "") {
    const phrase = phraseText.trim();
    const meaning = meaningText.trim();
    const example = exampleText.trim();
    if (!phrase || !meaning) return "Nhập cụm tiếng Anh và nghĩa tiếng Việt.";
    let error = "";
    update(current => {
      if (allCards().some(card => normalize(card.phrase) === normalize(phrase))) {
        error = "Cụm này đã có trong kho từ.";
        return false;
      }
      const suffix = Array.from(crypto.getRandomValues(new Uint32Array(2)), number => number.toString(16).padStart(8, "0")).join("");
      current.custom.unshift({ id: `custom-${suffix}`, phrase, meaning, example, category: "Từ của bạn" });
    });
    return error;
  }

  function mount(main) {
    if (!storageFailed) data = read() || data;
    main.innerHTML = `
      <header class="page-heading vocab-heading">
        <p class="eyebrow blue">TOEIC + Drone</p>
        <h1 id="page-title" tabindex="-1">Từ vựng</h1>
        <p>Chọn chủ đề, nhìn từ hoặc câu tiếng Anh rồi lật thẻ để kiểm tra nghĩa.</p>
      </header>
      <div id="vocab-view">
        <div class="vocab-overview" aria-label="Số thẻ hôm nay">
          <div class="vocab-metric framed"><strong id="vocab-due">0</strong><span>Đến hạn ôn</span></div>
          <div class="vocab-metric framed"><strong id="vocab-new">0</strong><span>Thẻ mới hôm nay</span></div>
          <div class="vocab-metric framed"><strong id="vocab-total">0</strong><span>Thẻ trong kho từ</span></div>
        </div>
        <div class="vocab-focus">
          <label for="vocab-focus">Chủ đề học và tra từ</label>
          <select id="vocab-focus" aria-describedby="vocab-focus-count">
            ${topics.map(topic => `<option>${topic}</option>`).join("")}
          </select>
          <span id="vocab-focus-count" aria-live="polite"></span>
        </div>
        <div class="vocab-grid">
          <section aria-label="Thẻ ôn hôm nay">
            <div class="vocab-card framed" id="vocab-card"></div>
            <p class="vocab-feedback" id="vocab-feedback" role="status"></p>
            <p id="vocab-storage" class="vocab-warning" hidden>Trình duyệt đang chặn lưu từ vựng. Tiến độ buổi này có thể mất khi đóng app.</p>
          </section>
          <aside class="vocab-aside" aria-label="Lịch ôn và kho từ">
            <section class="aside-panel framed">
              <p class="eyebrow blue">Lặp lại ngắt quãng</p>
              <h2>Lịch ôn</h2>
              <p>Mỗi ngày học tối đa ${dailyLimit} thẻ mới tính chung các chủ đề. Thẻ tới hạn trong chủ đề đang chọn được đưa lên trước.</p>
              <p class="vocab-intervals" aria-label="Các khoảng ôn">1 · 3 · 7 · 14 · 30 ngày</p>
              <p>Chọn <strong>Nhớ được</strong> để giãn khoảng ôn. Chọn <strong>Chưa nhớ</strong> để gặp lại cuối lượt và bắt đầu lại từ mốc 1 ngày.</p>
            </section>
            <details class="vocab-details framed">
              <summary>Thêm cụm của bạn</summary>
              <form id="vocab-add">
                <label for="vocab-phrase">Cụm tiếng Anh</label>
                <input id="vocab-phrase" name="phrase" maxlength="100" required>
                <label for="vocab-meaning">Nghĩa tiếng Việt</label>
                <input id="vocab-meaning" name="meaning" maxlength="160" required>
                <label for="vocab-example">Câu ví dụ (tùy chọn)</label>
                <textarea id="vocab-example" name="example" maxlength="260" rows="2"></textarea>
                <button type="submit" class="primary">Thêm vào kho</button>
                <p id="vocab-add-status" role="status"></p>
              </form>
            </details>
            <details class="vocab-details framed">
              <summary>Tra kho từ</summary>
              <div class="vocab-search">
                <label for="vocab-search">Tìm từ, câu hoặc nghĩa tiếng Việt</label>
                <input id="vocab-search" type="search" placeholder="Ví dụ: battery, lịch họp">
                <p id="vocab-search-count" role="status"></p>
                <ul id="vocab-results" class="vocab-results"></ul>
                <button type="button" class="text-link" data-vocab-action="more" hidden>Xem thêm</button>
              </div>
            </details>
            <details class="vocab-details framed">
              <summary>Nguồn câu giao tiếp</summary>
              <div class="vocab-search vocab-credits">
                <p>Các câu song ngữ được chọn từ <a href="https://tatoeba.org/vi/downloads" target="_blank" rel="noopener">Tatoeba</a>, theo <a href="https://creativecommons.org/licenses/by/2.0/fr/" target="_blank" rel="noopener">CC BY 2.0 FR</a>. Tên tác giả và liên kết tới từng câu hiện khi lật thẻ.</p>
              </div>
            </details>
          </aside>
        </div>
      </div>`;

    const view = main.querySelector("#vocab-view");
    const find = selector => view.querySelector(selector);
    const feedback = find("#vocab-feedback");
    const search = find("#vocab-search");
    const focus = find("#vocab-focus");
    const cardArea = find("#vocab-card");
    const batch = 12;
    let resultLimit = batch;
    let currentCard;
    let revealed = false;

    function renderReviews() {
      const { due, fresh, next, nextDue, total, active } = reviewSet();
      currentCard = next;
      focus.value = data.focus;
      find("#vocab-focus-count").textContent = `${displayNumber.format(active)} thẻ`;
      find("#vocab-due").textContent = due.length;
      find("#vocab-new").textContent = fresh.length;
      find("#vocab-total").textContent = displayNumber.format(total);
      find("#vocab-storage").hidden = !storageFailed;
      if (!next) {
        const date = Number.isFinite(nextDue) ? `Đợt ôn kế tiếp · ${formatDay(nextDue)}.` :
          active ? "Bạn có thể tra thẻ trong kho hoặc chọn chủ đề khác." : "Chủ đề này chưa có thẻ để ôn.";
        cardArea.innerHTML = `<div class="vocab-empty">
          <p class="eyebrow blue">Xong lượt hôm nay</p>
          <h2 tabindex="-1">Đã ôn hết thẻ hôm nay</h2>
          <p>${date}</p>
          <button class="outlined" type="button" data-today>Về buổi học hôm nay</button>
        </div>`;
        return;
      }
      const status = data.cards[next.id] ? "Ôn lại" : "Thẻ mới";
      cardArea.innerHTML = `
        <div class="vocab-card-main">
          <p class="eyebrow">${safe(next.topic || next.category)} <span aria-hidden="true">/</span> ${status}</p>
          <h2 lang="en">${safe(next.phrase)}</h2>
          ${revealed ? `<div class="vocab-answer">
            <p class="vocab-meaning">${safe(next.meaning)}</p>
            ${next.example ? `<p class="vocab-example" lang="en">${safe(next.example)}</p>` : ""}
            ${next.source ? `<p class="vocab-card-source">Tatoeba ·
              <a href="https://tatoeba.org/sentences/show/${next.source.enId}" target="_blank" rel="noopener">EN · ${safe(next.source.enAuthor)}</a> ·
              <a href="https://tatoeba.org/sentences/show/${next.source.viId}" target="_blank" rel="noopener">VI · ${safe(next.source.viAuthor)}</a>
            </p>` : ""}
          </div>` : '<p class="vocab-prompt">Thẻ này nghĩa là gì?</p>'}
        </div>
        <div class="vocab-card-actions">
          ${revealed ? `<button type="button" class="outlined" data-vocab-action="forgot">Chưa nhớ</button>
          <button type="button" class="primary" data-vocab-action="known">Nhớ được</button>` :
          '<button type="button" class="primary" data-vocab-action="reveal">Lật thẻ</button>'}
        </div>`;
    }

    function renderSearch() {
      const query = normalize(search.value);
      const matches = allCards().filter(card => inFocus(card) &&
        (!query || normalize(`${card.phrase} ${card.meaning} ${card.topic || card.category}`).includes(query)));
      find("#vocab-search-count").textContent = `${displayNumber.format(matches.length)} kết quả`;
      find("#vocab-results").innerHTML = matches.slice(0, resultLimit).map(card =>
        `<li><strong lang="en">${safe(card.phrase)}</strong><span>${safe(card.meaning)}</span></li>`,
      ).join("") || "<li>Chưa có cụm nào khớp.</li>";
      find('[data-vocab-action="more"]').hidden = matches.length <= resultLimit;
    }

    view.addEventListener("click", event => {
      const action = event.target.closest("[data-vocab-action]")?.dataset.vocabAction;
      if (action === "more") {
        resultLimit += batch;
        renderSearch();
      } else if (action === "reveal") {
        revealed = true;
        renderReviews();
        find('[data-vocab-action="forgot"]').focus();
      } else if ((action === "known" || action === "forgot") && revealed && currentCard) {
        feedback.textContent = grade(currentCard, action === "known");
        revealed = false;
        renderReviews();
        (find('[data-vocab-action="reveal"]') || find(".vocab-empty h2")).focus();
      }
    });

    focus.addEventListener("change", () => {
      const topic = focus.value;
      update(current => { current.focus = topic; });
      resultLimit = batch;
      revealed = false;
      feedback.textContent = "";
      renderReviews();
      renderSearch();
    });

    search.addEventListener("input", () => {
      resultLimit = batch;
      renderSearch();
    });
    find("#vocab-add").addEventListener("submit", event => {
      event.preventDefault();
      const form = event.currentTarget;
      const fields = new FormData(form);
      const error = addPhrase(fields.get("phrase"), fields.get("meaning"), fields.get("example"));
      find("#vocab-add-status").textContent = error || "Đã thêm. Cụm này được ưu tiên trong nhóm thẻ mới.";
      if (error) return;
      form.reset();
      if (!revealed) renderReviews();
      else {
        const cards = allCards();
        find("#vocab-total").textContent = displayNumber.format(cards.length);
        find("#vocab-focus-count").textContent = `${displayNumber.format(cards.filter(inFocus).length)} thẻ`;
      }
      find("#vocab-storage").hidden = !storageFailed;
      renderSearch();
    });

    renderReviews();
    renderSearch();
  }

  return { mount, addPhrase };
})();
