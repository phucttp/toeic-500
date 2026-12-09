"use strict";

(() => {
  const { resources, lessons, phases, topics, getDay, totalDays } = STUDY;
  const storageKey = "toeic500.study.v1";
  const dayMs = 86_400_000;
  const main = document.querySelector("#main");
  const dialog = document.querySelector("#start-dialog");
  const dateInput = document.querySelector("#start-date");
  const notice = document.querySelector("#notice");
  const dateShort = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", timeZone: "UTC" });
  const dateLong = new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "numeric", year: "numeric", weekday: "long", timeZone: "UTC" });

  function localToday() {
    const date = new Date();
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
      .map(value => String(value).padStart(2, "0")).join("-");
  }

  function validDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const timestamp = Date.parse(value);
    return Number.isFinite(timestamp) && new Date(timestamp).toISOString().startsWith(value);
  }

  function warnStorage() {
    notice.textContent = "Trình duyệt đang chặn lưu tiến độ. Bạn vẫn học được, nhưng dấu tích có thể mất khi đóng app.";
    notice.hidden = false;
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (saved && validDate(saved.start)) {
        return { start: saved.start, checked: saved.checked && typeof saved.checked === "object" ? saved.checked : {} };
      }
    } catch (error) {
      if (error.name !== "SyntaxError") warnStorage();
    }
    return { start: localToday(), checked: {} };
  }

  const state = load();

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      notice.hidden = true;
    } catch {
      warnStorage();
    }
  }

  const clamp = index => Math.max(0, Math.min(totalDays - 1, index));
  const todayIndex = () => Math.round((Date.parse(localToday()) - Date.parse(state.start)) / dayMs);
  const dayDate = index => new Date(Date.parse(state.start) + index * dayMs);
  const dayKey = index => String(index);
  const completed = index => Array.isArray(state.checked[dayKey(index)]) ? state.checked[dayKey(index)] : [];
  const countDone = (index, blocks) => blocks.filter(block => completed(index).includes(block.id)).length;
  const isComplete = index => {
    const { blocks } = getDay(index);
    return countDone(index, blocks) === blocks.length;
  };
  const timeLabel = offset => {
    const total = 20 * 60 + offset;
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
  };

  let currentView = "today";
  let currentDay = clamp(todayIndex());
  let chosenLesson = getDay(currentDay).lesson;

  const link = (url, label) =>
    `<a class="text-link" href="${url}" target="_blank" rel="noopener">${label}<span aria-hidden="true"> ↗</span></a>`;
  const external = (key, label) => link(resources[key].url, label || resources[key].title);

  function practiceLink(title) {
    const part = title.match(/^Part ([1-7]) ·/);
    if (!part) return external("toeic", "Mở câu mẫu theo từng Part");
    const number = part[1];
    const file = number === "7" ? "07_01" : `0${number}`;
    return link(`https://www.iibc-global.org/toeic/test/lr/about/format/sample${file}.html`, `Mở câu mẫu Part ${number}`);
  }

  const lessonButton = (id, label, className = "text-link") =>
    `<button type="button" class="${className}" data-lesson="${id}">${label}<span aria-hidden="true"> ↗</span></button>`;

  function renderDayPicker(day) {
    const base = currentDay - day.day;
    return `<div class="week-picker framed">
      <div class="week-controls">
        <button class="plain" type="button" data-day="${base - 7}" ${base === 0 ? "disabled" : ""} aria-label="Tuần trước">←</button>
        <strong>Tuần ${day.week} / 26</strong>
        <button class="plain" type="button" data-day="${base + 7}" ${base + 7 >= totalDays ? "disabled" : ""} aria-label="Tuần sau">→</button>
      </div>
      <div class="week-days">${Array.from({ length: 7 }, (_, offset) => {
        const index = base + offset;
        return `<button type="button" class="week-day" data-day="${index}" aria-pressed="${index === currentDay}" aria-label="Buổi ${offset + 1}, ${dateLong.format(dayDate(index))}">
          <span>Buổi ${offset + 1}</span><strong>${dateShort.format(dayDate(index))}</strong><span class="day-dot ${isComplete(index) ? "done" : ""}" ${index === currentDay ? 'id="current-day-dot"' : ""} aria-hidden="true"></span>
        </button>`;
      }).join("")}</div>
    </div>`;
  }

  function renderBlock(block, index, day) {
    const done = completed(currentDay).includes(block.id);
    let action = "";
    if (block.resource === "lesson") action = lessonButton(day.lesson, "Mở bài đọc");
    else if (block.resource === "vocab") action = '<button type="button" class="text-link" data-open-vocab>Mở thẻ ôn hôm nay <span aria-hidden="true">→</span></button>';
    else if (block.resource === "toeic") action = practiceLink(block.title);
    else if (block.resource === "ets") action = external("ets", "Nguồn tài liệu ETS");
    else if (block.resource) action = external(block.resource, "Mở tài liệu drone");
    const previous = day.blocks[index - 1];
    const gap = previous ? block.offset - previous.offset - previous.minutes : 0;
    return `${gap > 0 ? `<li class="break"><span></span>Nghỉ ${gap} phút</li>` : ""}
      <li class="task framed ${done ? "is-done" : ""}" id="task-${block.id}">
        <div class="task-time"><b>${timeLabel(block.offset)}</b><span>${block.minutes} phút</span></div>
        <div class="task-body"><h3>${block.title}</h3><p>${block.detail}</p>${action}</div>
        <label class="task-check"><input class="check" type="checkbox" data-task="${block.id}" ${done ? "checked" : ""} aria-label="Hoàn tất ${block.title}"><span>Đã làm</span></label>
      </li>`;
  }

  function renderToday() {
    const day = getDay(currentDay);
    const actual = todayIndex();
    const onToday = actual === currentDay;
    const dayLabel = onToday ? "Học hôm nay" : `Tuần ${day.week} · Buổi ${day.day + 1}`;
    main.innerHTML = `
      <section class="hero" aria-labelledby="page-title">
        <div class="hero-intro">
          <p class="eyebrow hero-date">${dateLong.format(dayDate(currentDay))} <span> / </span> ${day.blocks.length === 2 && day.blocks[0].minutes === 45 ? "Thi thử" : "20:00–22:00"}</p>
          <h1 id="page-title" tabindex="-1">${dayLabel}</h1>
          <p class="hero-focus">${day.phase.focus}</p>
          <div class="hero-actions">
            <button type="button" id="start-task" class="primary">Bắt đầu buổi học <span aria-hidden="true">→</span></button>
            ${!onToday && actual >= 0 && actual < totalDays ? '<button class="ghost" type="button" data-today>Về hôm nay</button>' : ""}
          </div>
        </div>
        <div class="hero-progress">
          <span class="hero-progress-label">Tiến độ buổi này</span>
          <p class="progress-display"><strong id="done-number">0</strong><span> / ${day.blocks.length}</span></p>
          <div class="segments" id="segments" aria-hidden="true">${day.blocks.map(() => "<span></span>").join("")}</div>
          <p class="hero-next" id="next-task" aria-live="polite"></p>
        </div>
      </section>
      ${renderDayPicker(day)}
      <div class="study-grid">
        <section class="study-tasks" aria-labelledby="checklist-title">
          <div class="section-head"><h2 id="checklist-title">Checklist buổi học</h2><span>120 phút</span></div>
          <ol class="task-list">${day.blocks.map((block, index) => renderBlock(block, index, day)).join("")}</ol>
        </section>
        <aside class="study-aside" aria-label="Tài liệu và tiến độ tuần">
          <section class="aside-panel framed">
            <p class="eyebrow orange">Đọc thêm về drone</p>
            <h2>${day.topic}</h2>
            <p>${resources[day.resource].detail}</p>
            <p class="phrase">${day.phrase}</p>
            ${external(day.resource, "Xem mục đọc")}
          </section>
          <section class="aside-panel framed">
            <p class="eyebrow blue">Bài đọc có đáp án</p>
            <h2>${lessons[day.lesson].title}</h2>
            <p>${lessons[day.lesson].type}</p>
            ${lessonButton(day.lesson, "Đọc và làm 3 câu", "outlined")}
          </section>
          <section class="aside-panel aside-week framed">
            <h2>Đã xong trong tuần</h2>
            <p><strong id="week-done">0</strong><span> / 7 buổi</span></p>
          </section>
        </aside>
      </div>`;
    updateProgress();
  }

  function updateProgress() {
    const { blocks, day } = getDay(currentDay);
    const done = countDone(currentDay, blocks);
    const next = blocks.find(block => !completed(currentDay).includes(block.id));
    document.querySelector("#done-number").textContent = done;
    document.querySelector("#next-task").textContent = next ? `Tiếp theo · ${next.title}` : "Đã xong buổi học";
    const action = next ? (done === 0 ? "Bắt đầu học" : "Đến mục tiếp theo") : "Mở buổi kế";
    document.querySelector("#start-task").innerHTML = `${action} <span aria-hidden="true">→</span>`;
    document.querySelector("#start-task").disabled = !next && currentDay === totalDays - 1;
    document.querySelectorAll("#segments span").forEach((segment, index) => segment.classList.toggle("filled", index < done));
    document.querySelector("#current-day-dot").classList.toggle("done", !next);
    const weekStart = currentDay - day;
    const weekDone = Array.from({ length: 7 }, (_, index) => isComplete(weekStart + index)).filter(Boolean).length;
    document.querySelector("#week-done").textContent = weekDone;
  }

  function renderRoadmap() {
    main.innerHTML = `
      <header class="page-heading">
        <p class="eyebrow blue">TOEIC Listening &amp; Reading</p>
        <h1 id="page-title" tabindex="-1">Lộ trình 26 tuần</h1>
        <p>${dateLong.format(dayDate(0))} – ${dateLong.format(dayDate(totalDays - 1))}. Chọn một tuần để mở các việc cần làm.</p>
      </header>
      <div class="roadmap-grid">${phases.map((phase, phaseIndex) => `
        <section class="phase framed">
          <p class="eyebrow blue">Tháng ${phaseIndex + 1} · Tuần ${phase.start}–${phase.end}</p>
          <h2>${phase.title}</h2>
          <p>${phase.focus}. ${phase.goal}</p>
          <div class="phase-weeks">
            ${topics.slice(phase.start - 1, phase.end).map(([topic], index) => {
              const week = phase.start + index;
              return `<button type="button" data-day="${(week - 1) * 7}"><strong>Tuần ${week}</strong> ${topic} <span aria-hidden="true">→</span></button>`;
            }).join("")}
          </div>
        </section>`).join("")}
      </div>`;
  }

  function renderLibrary() {
    main.innerHTML = `
      <header class="page-heading">
        <p class="eyebrow orange">Tiếng Anh qua drone</p>
        <h1 id="page-title" tabindex="-1">Tài liệu học</h1>
        <p>Đọc một đoạn, tự trả lời rồi mở đáp án. Thử dùng một cụm mới để mô tả drone của bạn.</p>
      </header>
      <section id="reading-pack" aria-label="Bài đọc soạn sẵn"></section>
      <section id="reading-generator" aria-label="Bài đọc tạo bằng Gemini"></section>
      <div class="library-grid">
        <section class="lessons" aria-label="Bài đọc có đáp án">${lessons.map((lesson, id) => `
          <details class="lesson framed" id="lesson-${id}" ${id === chosenLesson ? "open" : ""}>
            <summary><span><strong>${lesson.title}</strong><small>${lesson.type}</small></span></summary>
            <div class="lesson-content">
              <blockquote lang="en">${lesson.text}</blockquote>
              <h3>Cụm từ</h3>
              <dl class="word-list">${lesson.words.map(([word, meaning]) => `<div><dt lang="en">${word}</dt><dd>${meaning}</dd></div>`).join("")}</dl>
              <h3>Tự trả lời</h3>
              <ol lang="en">${lesson.questions.map(([question]) => `<li>${question}</li>`).join("")}</ol>
              <details class="answers"><summary>Xem đáp án</summary><ol lang="en">${lesson.questions.map(([, answer]) => `<li>${answer}</li>`).join("")}</ol></details>
            </div>
          </details>`).join("")}</section>
        <aside class="references framed">
          <h2>Nguồn luyện thêm</h2>
          ${Object.keys(resources).map(key => `<section><span class="eyebrow">${resources[key].source}</span><h3>${external(key)}</h3><p>${resources[key].detail}</p></section>`).join("")}
        </aside>
      </div>`;
    READING_AI.mountPack(main.querySelector("#reading-pack"));
    READING_AI.mount(main.querySelector("#reading-generator"));
  }

  function show(view, anchor) {
    currentView = view;
    document.querySelectorAll("[data-view]").forEach(button => {
      if (button.dataset.view === view) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    const render = { today: renderToday, roadmap: renderRoadmap, library: renderLibrary, vocab: () => VOCAB.mount(main) };
    render[view]();
    const target = anchor ? document.querySelector(anchor) : document.querySelector("#page-title");
    target.focus({ preventScroll: true });
    if (anchor) target.scrollIntoView({ block: "start" });
    else window.scrollTo(0, 0);
  }

  document.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.view) {
      show(button.dataset.view);
    } else if (button.hasAttribute("data-open-vocab")) {
      show("vocab");
    } else if (button.dataset.day !== undefined) {
      const preservePicker = currentView === "today";
      currentDay = clamp(Number(button.dataset.day));
      show("today", preservePicker ? `.week-day[data-day="${currentDay}"]` : undefined);
    } else if (button.hasAttribute("data-today")) {
      currentDay = clamp(todayIndex());
      show("today");
    } else if (button.dataset.lesson !== undefined) {
      chosenLesson = Number(button.dataset.lesson);
      show("library", `#lesson-${chosenLesson} > summary`);
    } else if (button.id === "start-task") {
      const next = getDay(currentDay).blocks.find(block => !completed(currentDay).includes(block.id));
      if (next) {
        const task = document.querySelector(`#task-${next.id}`);
        task.scrollIntoView({ block: "center" });
        (task.querySelector(".text-link") || task.querySelector(".check")).focus({ preventScroll: true });
      } else {
        currentDay = clamp(currentDay + 1);
        show("today");
      }
    }
  });

  main.addEventListener("change", event => {
    const checkbox = event.target;
    if (!checkbox.matches("[data-task]")) return;
    const ids = new Set(completed(currentDay));
    if (checkbox.checked) ids.add(checkbox.dataset.task);
    else ids.delete(checkbox.dataset.task);
    state.checked[dayKey(currentDay)] = Array.from(ids);
    checkbox.closest(".task").classList.toggle("is-done", checkbox.checked);
    save();
    updateProgress();
  });

  document.querySelector("#settings").addEventListener("click", () => {
    dateInput.value = state.start;
    dialog.showModal();
  });
  document.querySelector("#cancel-start").addEventListener("click", () => dialog.close());
  document.querySelector("#start-form").addEventListener("submit", event => {
    event.preventDefault();
    if (!validDate(dateInput.value)) return;
    state.start = dateInput.value;
    currentDay = clamp(todayIndex());
    save();
    dialog.close();
    show("today");
  });

  save();
  renderToday();
})();
