"use strict";

const READING_AI = (() => {
  const key = "toeic500.ai-readings.v1";
  const errors = {
    401: "Mã truy cập chưa đúng. Kiểm tra lại mã cài trong Worker.",
    429: "Gemini đã chạm giới hạn lượt gọi. Thử lại sau.",
    503: "Worker chưa được cấu hình đủ hai secret.",
    504: "Gemini phản hồi quá lâu. Bạn có thể thử lại.",
  };
  const symbols = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const escape = value => value.replace(/[&<>"']/g, character => symbols[character]);
  const textFields = (item, keys) => keys.every(key => typeof item?.[key] === "string" && item[key].trim());
  const validLesson = lesson =>
    textFields(lesson, ["title", "passage"]) &&
    Array.isArray(lesson.questions) && lesson.questions.length === 3 &&
    lesson.questions.every(item => textFields(item, ["question", "answer"])) &&
    Array.isArray(lesson.vocabulary) && lesson.vocabulary.length === 5 &&
    lesson.vocabulary.every(item => textFields(item, ["phrase", "meaning", "example"]));

  function workerEndpoint(value) {
    try {
      const url = new URL(value.trim());
      if (url.protocol === "https:" && !url.username && !url.password && !url.port &&
          /^[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/.test(url.hostname) &&
          ["/", "/generate"].includes(url.pathname) && !url.search && !url.hash) {
        return url.origin + "/generate";
      }
    } catch {
      return "";
    }
    return "";
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      return {
        endpoint: typeof saved?.endpoint === "string" ? workerEndpoint(saved.endpoint) : "",
        lessons: Array.isArray(saved?.lessons) ? saved.lessons.filter(validLesson) : [],
      };
    } catch {
      return { endpoint: "", lessons: [] };
    }
  }

  const state = load();
  let accessCode = "";
  let pending = false;
  let selected = 0;
  let message = "";
  let refresh = () => {};

  function saveLesson(lesson, endpoint) {
    state.endpoint = endpoint;
    try {
      const stored = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(stored?.lessons)) state.lessons = stored.lessons.filter(validLesson);
    } catch {
      // Keep the in-memory library if the browser rejects storage reads.
    }
    state.lessons.unshift(lesson);
    selected = 0;
    try {
      localStorage.setItem(key, JSON.stringify(state));
      return "Đã tạo và lưu bài đọc trên thiết bị.";
    } catch {
      return "Đã tạo bài đọc. Trình duyệt chưa lưu được bài để mở lại.";
    }
  }

  function renderLesson(lesson) {
    return `<article class="ai-lesson">
      <h3 lang="en">${escape(lesson.title)}</h3>
      <blockquote lang="en">${escape(lesson.passage)}</blockquote>
      <h4>Tự trả lời</h4>
      <ol lang="en">${lesson.questions.map(item => `<li>${escape(item.question)}</li>`).join("")}</ol>
      <details class="answers"><summary>Xem đáp án</summary>
        <ol lang="en">${lesson.questions.map(item => `<li>${escape(item.answer)}</li>`).join("")}</ol>
      </details>
      <h4>Cụm từ</h4>
      <ul class="ai-words">${lesson.vocabulary.map((word, index) => `<li>
        <div><strong lang="en">${escape(word.phrase)}</strong> · ${escape(word.meaning)}
        <p lang="en">${escape(word.example)}</p></div>
        <button class="text-link" type="button" data-ai-word="${index}">Thêm vào thẻ ôn</button>
      </li>`).join("")}</ul>
      <p role="status" class="ai-word-status"></p>
    </article>`;
  }

  function bindReadings(result, id, label, getLessons, getSelected, setSelected) {
    function show() {
      const lessons = getLessons();
      const selectedIndex = getSelected();
      if (!lessons.length) {
        result.replaceChildren();
        return;
      }
      result.innerHTML = `<label for="${id}">${label}
        <select id="${id}">${lessons.map((item, index) =>
          `<option value="${index}" ${index === selectedIndex ? "selected" : ""}>${escape(item.title)}</option>`).join("")}</select>
      </label>${renderLesson(lessons[selectedIndex])}`;
    }

    result.addEventListener("change", event => {
      if (event.target.id !== id) return;
      setSelected(Number(event.target.value));
      show();
      result.querySelector("select").focus();
    });
    result.addEventListener("click", event => {
      const button = event.target.closest("[data-ai-word]");
      if (!button) return;
      const word = getLessons()[getSelected()].vocabulary[Number(button.dataset.aiWord)];
      const error = VOCAB.addPhrase(word.phrase, word.meaning, word.example);
      result.querySelector(".ai-word-status").textContent = error || `Đã thêm “${word.phrase}” vào thẻ ôn.`;
      if (!error) button.disabled = true;
    });
    return show;
  }

  let packSelected = 0;
  function mountPack(section) {
    const pack = typeof READING_PACK !== "undefined" && Array.isArray(READING_PACK) ?
      READING_PACK.filter(validLesson) : [];
    if (!pack.length) {
      section.hidden = true;
      return;
    }
    section.innerHTML = `<details class="ai-generator framed">
      <summary>Bài đọc soạn sẵn · ${pack.length} bài</summary>
      <div class="ai-content">
        <p>Mỗi bài có 3 câu hỏi và 5 cụm từ để thêm vào lịch ôn. Bài đã tải đọc được offline.</p>
        <div class="ai-result"></div>
      </div>
    </details>`;
    const show = bindReadings(section.querySelector(".ai-result"), "pack-choice", "Chọn bài", () => pack,
      () => packSelected, index => { packSelected = index; });
    show();
  }

  function mount(section) {
    if (!["https:", "http:"].includes(location.protocol)) {
      section.hidden = true;
      return;
    }
    section.innerHTML = `<details class="ai-generator framed" ${state.lessons.length || pending ? "open" : ""}>
      <summary>Tạo bài đọc bằng Gemini</summary>
      <div class="ai-content">
        <form class="ai-form">
          <div class="ai-fields">
            <label for="ai-topic">Chủ đề<select id="ai-topic" name="topic">
              <option value="drone">Drone mini</option>
              <option value="office">Email công việc</option>
              <option value="delivery">Giao hàng</option>
            </select></label>
            <label for="ai-level">Độ khó<select id="ai-level" name="level">
              <option value="basic">Câu ngắn · A1–A2</option>
              <option value="practice">Luyện đọc · A2–B1</option>
            </select></label>
          </div>
          <details class="ai-connection" ${!state.endpoint || !accessCode ? "open" : ""}>
            <summary>Kết nối Worker</summary>
            <label for="ai-endpoint">URL Worker<input id="ai-endpoint" name="endpoint" type="url" placeholder="https://toeic-500-gemini.ten-ban.workers.dev" required></label>
            <label for="ai-code">Mã truy cập Worker<input id="ai-code" name="code" type="password" autocomplete="off" minlength="24" maxlength="128" required></label>
            <p class="ai-hint">Nhập mã truy cập riêng ở đây. Gemini API key được đặt trong Cloudflare.</p>
          </details>
          <button type="submit" class="primary ai-create">Tạo bài</button>
          <p class="ai-status" role="status"></p>
        </form>
        <div class="ai-result"></div>
      </div>
    </details>`;
    const form = section.querySelector(".ai-form");
    const status = section.querySelector(".ai-status");
    const result = section.querySelector(".ai-result");
    const showLessons = bindReadings(result, "ai-saved", "Bài đã lưu", () => state.lessons,
      () => selected, index => { selected = index; });
    const connection = section.querySelector(".ai-connection");
    form.elements.endpoint.value = state.endpoint;
    form.elements.code.value = accessCode;
    form.elements.endpoint.addEventListener("input", () => { form.elements.code.value = ""; });
    form.addEventListener("invalid", () => { connection.open = true; }, true);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (pending) return;
      const endpoint = workerEndpoint(form.elements.endpoint.value);
      const code = form.elements.code.value.trim();
      if (!endpoint || !/^[A-Za-z0-9_-]{24,128}$/.test(code)) {
        connection.open = true;
        status.textContent = !endpoint ? "Nhập URL HTTPS từ workers.dev." :
          "Mã truy cập phải có 24–128 ký tự gồm chữ, số, dấu gạch ngang hoặc gạch dưới.";
        return;
      }

      pending = true;
      message = "Đang tạo bài…";
      refresh();
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { Authorization: "Bearer " + code, "Content-Type": "application/json" },
          body: JSON.stringify({ topic: form.elements.topic.value, level: form.elements.level.value }),
          redirect: "error",
          cache: "no-store",
          signal: AbortSignal.timeout(25000),
        });
        if (!response.ok) {
          message = errors[response.status] || "Worker chưa tạo được bài. Kiểm tra kết nối và thử lại.";
          if (response.status === 401) {
            accessCode = "";
            connection.open = true;
          }
          return;
        }
        const { lesson } = await response.json();
        if (!validLesson(lesson)) {
          message = "Worker trả bài chưa đủ nội dung. Hãy tạo lại một bài khác.";
          return;
        }
        accessCode = code;
        message = saveLesson(lesson, endpoint);
      } catch {
        message = "Chưa kết nối được Worker. Kiểm tra mạng và URL, rồi thử lại.";
      } finally {
        pending = false;
        refresh();
      }
    });

    refresh = () => {
      form.querySelector(".ai-create").disabled = pending;
      status.textContent = message;
      if (!pending) showLessons();
    };
    if (pending) showLessons();
    refresh();
  }

  return { mount, mountPack };
})();
