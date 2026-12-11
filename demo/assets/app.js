const defaultDocument = {
  id: "attention-default",
  title: "注意力的有限性",
  source: "认知科学导论 · 第 2 节",
  type: "课程讲义",
  coverTitle: "认知\n科学",
  coverLabel: "COURSE NOTE",
  minutes: 8,
  takeaway: "有效阅读不是从不走神，而是在注意力离开后，能够知道自己停在哪里并重新进入文本。",
  imported: false,
  chunks: [
  {
    text: "我们常把注意力理解成一道开关：要么专心，要么走神。实际上，周围的声音、身体感受和脑中的念头始终同时存在，大脑只能把其中一部分放到更靠前的位置。",
    quote: "大脑只能把一部分信息放到更靠前的位置。",
    summary: "注意力不是开或关，而是在多种信息之间分配优先级。",
    next: "下一段会说明，选择一个目标后，其他信息去了哪里。"
  },
  {
    text: "选择某个目标，并不意味着其他信息完全消失。它们仍可能被处理，只是暂时没有进入清晰的意识。教室外的脚步声原本没有被注意，却可能在突然变大时立刻打断阅读。",
    quote: "选择并不意味着其他信息完全消失。",
    summary: "被忽略的信息仍在背景中，强度变化时可能重新进入注意。",
    next: "接下来将区分注意力分配和意志力不足。"
  },
  {
    text: "因此，注意力中断不一定表示意志力不足。任务难度、环境刺激和工作记忆负担都会改变注意力的去向。当一段文字同时包含太多新概念时，读者更容易失去当前位置。",
    quote: "注意力中断不一定表示意志力不足。",
    summary: "走神还会受到任务难度、环境刺激和工作记忆负担影响。",
    next: "下一段会解释，为什么发现走神本身很重要。"
  },
  {
    text: "阅读中的困难往往不是注意力离开，而是过了很久才发现它已经离开。眼睛继续向下移动，文字却没有形成连贯的意义。发现这一刻，是重新进入文本的起点。",
    quote: "发现走神，是重新进入文本的起点。",
    summary: "真正增加重读成本的，是没有及时意识到注意力已经离开。",
    next: "接下来介绍恢复阅读时需要找回的三个线索。"
  },
  {
    text: "恢复阅读需要三个线索：刚才停在哪里、上一段在讲什么、下一段准备解决什么。有了这些线索，读者不必回到整页开头，也能重新建立上下文。",
    quote: "恢复阅读需要位置、上文和下一步三个线索。",
    summary: "明确位置、上文要点和下一步，可以减少无目的的整页重读。",
    next: "最后一段会重新定义什么是有效阅读。"
  },
  {
    text: "有效阅读并不要求从不走神。更现实的目标是：注意力离开后，能够尽快察觉，知道自己停在哪里，并以较低成本回到正在理解的内容中。",
    quote: "有效阅读不等于从不走神。",
    summary: "阅读能力也包括察觉中断并低成本返回文本。",
    next: "本节内容已经结束。"
  }
  ]
};

const placeholderDocuments = [
  { title: "数字环境中的工作记忆", source: "心理学导论 · 6 分钟", mark: "忆", className: "memory-cover" },
  { title: "为什么重读不等于理解", source: "学习科学 · 9 分钟", mark: "读", className: "reading-cover" }
];

let importedDocuments = [];
let chunks = defaultDocument.chunks;

const state = {
  activeDocumentId: defaultDocument.id,
  currentIndex: 1,
  completed: false,
  restartOnStart: false,
  progressByDocument: {},
  bookmarks: new Set(),
  modes: new Set(["focus", "line"]),
  anchorCount: 0,
  settings: { font: "medium", line: "standard", theme: "white" }
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const libraryKey = "readflow-library-v2";
const legacyProgressKey = "readflow-progress-v1";

function allDocuments() {
  return [defaultDocument, ...importedDocuments];
}

function activeDocument() {
  return allDocuments().find((document) => document.id === state.activeDocumentId) || defaultDocument;
}

function truncateText(text, length = 48) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > length ? `${clean.slice(0, length)}…` : clean;
}

function validImportedDocument(document) {
  return document && typeof document.id === "string" && typeof document.title === "string" &&
    Array.isArray(document.chunks) && document.chunks.length > 0 &&
    document.chunks.every((chunk) => typeof chunk.text === "string" && chunk.text.trim());
}

function syncActiveDocument() {
  const document = activeDocument();
  state.activeDocumentId = document.id;
  chunks = document.chunks;
  const fallbackIndex = document.id === defaultDocument.id ? 1 : 0;
  const progress = state.progressByDocument[document.id] || {};
  state.currentIndex = Math.max(0, Math.min(chunks.length - 1,
    Number.isInteger(progress.currentIndex) ? progress.currentIndex : fallbackIndex));
  state.completed = progress.completed === true;
  state.bookmarks = new Set(Array.isArray(progress.bookmarks)
    ? progress.bookmarks.filter((index) => Number.isInteger(index) && index >= 0 && index < chunks.length)
    : []);
  state.progressByDocument[document.id] = {
    currentIndex: state.currentIndex,
    completed: state.completed,
    bookmarks: [...state.bookmarks]
  };
}

function loadLibraryState() {
  try {
    const saved = JSON.parse(localStorage.getItem(libraryKey));
    if (saved) {
      importedDocuments = Array.isArray(saved.importedDocuments)
        ? saved.importedDocuments.filter(validImportedDocument)
        : [];
      state.progressByDocument = saved.progressByDocument && typeof saved.progressByDocument === "object"
        ? saved.progressByDocument
        : {};
      state.activeDocumentId = typeof saved.activeDocumentId === "string"
        ? saved.activeDocumentId
        : defaultDocument.id;
    } else {
      const legacy = JSON.parse(localStorage.getItem(legacyProgressKey));
      if (legacy) {
        state.progressByDocument[defaultDocument.id] = {
          currentIndex: legacy.currentIndex,
          completed: legacy.completed === true,
          bookmarks: []
        };
      }
    }
  } catch (error) {
    importedDocuments = [];
    state.progressByDocument = {};
    state.activeDocumentId = defaultDocument.id;
  }
  syncActiveDocument();
}

function persistLibraryState() {
  try {
    localStorage.setItem(libraryKey, JSON.stringify({
      activeDocumentId: state.activeDocumentId,
      importedDocuments,
      progressByDocument: state.progressByDocument
    }));
    return true;
  } catch (error) {
    return false;
  }
}

function saveProgress() {
  state.progressByDocument[state.activeDocumentId] = {
    currentIndex: state.currentIndex,
    completed: state.completed,
    bookmarks: [...state.bookmarks]
  };
  return persistLibraryState();
}

function documentProgress(document) {
  return state.progressByDocument[document.id] || {
    currentIndex: document.id === defaultDocument.id ? 1 : 0,
    completed: false,
    bookmarks: []
  };
}

function createSavedItem(doc) {
  const progress = documentProgress(doc);
  const percent = progress.completed ? 100 : Math.round(((progress.currentIndex + 1) / doc.chunks.length) * 100);
  const button = document.createElement("button");
  button.className = "saved-item";
  button.type = "button";
  button.dataset.action = "open-document";
  button.dataset.documentId = doc.id;

  const cover = document.createElement("span");
  cover.className = `saved-cover ${doc.imported ? "txt-cover" : "memory-cover"}`;
  cover.textContent = doc.imported ? "TXT" : doc.coverTitle.replace(/\s/g, "").slice(0, 1);
  const copy = document.createElement("span");
  copy.className = "saved-copy";
  const title = document.createElement("strong");
  title.textContent = doc.title;
  const meta = document.createElement("small");
  meta.textContent = `${doc.type} · ${doc.minutes} 分钟`;
  copy.append(title, meta);
  const status = document.createElement("span");
  status.className = "saved-state";
  status.textContent = progress.completed ? "已读完" : `已读 ${percent}%`;
  button.append(cover, copy, status);
  return button;
}

function createPlaceholderItem(item) {
  const button = document.createElement("button");
  button.className = "saved-item";
  button.type = "button";
  button.dataset.action = "pending-item";
  const cover = document.createElement("span");
  cover.className = `saved-cover ${item.className}`;
  cover.textContent = item.mark;
  const copy = document.createElement("span");
  copy.className = "saved-copy";
  const title = document.createElement("strong");
  title.textContent = item.title;
  const meta = document.createElement("small");
  meta.textContent = item.source;
  copy.append(title, meta);
  const status = document.createElement("span");
  status.className = "saved-state";
  status.textContent = "未导入";
  button.append(cover, copy, status);
  return button;
}

function renderDocumentChrome() {
  const document = activeDocument();
  $("#resumeCover").classList.toggle("imported-cover", document.imported);
  $("#resumeCoverTitle").textContent = document.coverTitle;
  $("#resumeCoverLabel").textContent = document.coverLabel;
  $("#resumeTag").textContent = document.type;
  $("#resumeTitle").textContent = document.title;
  $("#resumeTime").textContent = `约 ${document.minutes} 分钟`;
  $("#modeDocIcon").textContent = document.imported ? "文" : document.coverTitle.replace(/\s/g, "").slice(0, 1);
  $("#modeDocTitle").textContent = document.title;
  $("#modeDocSource").textContent = document.source;
  $("#modePreviewText").textContent = truncateText(document.chunks[0].text, 42);
  $("#readerDocumentTitle").textContent = document.title;
  $("#completeDescription").textContent = `已完成“${document.title}”，阅读位置已更新。`;
  $("#completeChunkCount").textContent = `${chunks.length} 段`;
  $("#completeTakeaway").textContent = document.takeaway;
}

function renderLibrary() {
  const document = activeDocument();
  const progress = state.completed ? 100 : Math.round(((state.currentIndex + 1) / chunks.length) * 100);
  renderDocumentChrome();
  $("#libraryProgressText").textContent = state.completed ? "已读完" : `已读 ${progress}%`;
  $("#libraryProgressBar").style.width = `${progress}%`;
  $("#resumePosition").textContent = state.completed
    ? `本篇要点：${truncateText(document.takeaway, 34)}`
    : `上次停在：${chunks[state.currentIndex].quote}`;
  $("#resumeButton").textContent = state.completed ? "重新阅读" : "继续阅读";

  const available = allDocuments().filter((item) => item.id !== document.id);
  const list = $("#savedList");
  list.replaceChildren(...available.map(createSavedItem), ...placeholderDocuments.map(createPlaceholderItem));
  $("#savedCount").textContent = `${available.length + placeholderDocuments.length} 篇`;
}

function activateDocument(id) {
  if (!allDocuments().some((document) => document.id === id)) return;
  saveProgress();
  state.activeDocumentId = id;
  state.restartOnStart = false;
  state.anchorCount = 0;
  syncActiveDocument();
  buildReaderContent();
  renderDocumentChrome();
  renderLibrary();
  renderReader();
  saveProgress();
}

function splitLongBlock(block) {
  const maxLength = 240;
  if (block.length <= maxLength) return [block];
  const sentences = block.match(/[^。！？!?；;]+[。！？!?；;]?/g) || [block];
  const result = [];
  let current = "";
  sentences.forEach((sentence) => {
    if (sentence.length > maxLength) {
      if (current) result.push(current);
      current = "";
      for (let index = 0; index < sentence.length; index += maxLength) {
        result.push(sentence.slice(index, index + maxLength));
      }
      return;
    }
    if (current && current.length + sentence.length > maxLength) {
      result.push(current);
      current = sentence;
    } else {
      current += sentence;
    }
  });
  if (current) result.push(current);
  return result;
}

function segmentImportedText(text) {
  const normalized = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  const blocks = normalized.split(/\n\s*\n+/).map((block) => {
    const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
    const hasChinese = lines.some((line) => /[\u3400-\u9fff]/.test(line));
    return lines.join(hasChinese ? "" : " ").trim();
  }).filter(Boolean);
  return blocks.flatMap(splitLongBlock).filter((block) => block.length >= 2);
}

function makeImportedDocument(file, text) {
  let normalized = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  let title = file.name.replace(/\.txt$/i, "").trim() || "未命名材料";
  const firstLine = normalized.split("\n").find((line) => line.trim())?.trim();
  if (firstLine && firstLine.length <= 32 && !/[。！？!?]$/.test(firstLine) && normalized.length > firstLine.length + 20) {
    title = firstLine;
    normalized = normalized.replace(firstLine, "").trim();
  }
  const segments = segmentImportedText(normalized);
  if (!segments.length) throw new Error("没有识别到可阅读的正文");

  const preparedChunks = segments.map((segment, index) => ({
    text: segment,
    quote: truncateText(segment, 34),
    summary: index > 0 ? `上一段：${truncateText(segments[index - 1], 52)}` : `这是“${title}”的开头。`,
    next: index < segments.length - 1 ? `下一段：${truncateText(segments[index + 1], 52)}` : "已到正文结尾。"
  }));
  const characterCount = normalized.replace(/\s/g, "").length;
  return {
    id: `txt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    source: "本地 TXT",
    type: "个人材料",
    coverTitle: "我的\n文本",
    coverLabel: "LOCAL TXT",
    minutes: Math.max(1, Math.ceil(characterCount / 400)),
    takeaway: `已读完“${title}”。你可以返回标记过的段落继续整理。`,
    imported: true,
    characterCount,
    chunks: preparedChunks
  };
}

let pendingImport;

function showImportError(message) {
  $("#importError").textContent = message;
}

function resetImportPanel() {
  pendingImport = undefined;
  $("#txtFile").value = "";
  $("#importEmpty").hidden = false;
  $("#importPreview").hidden = true;
  showImportError("");
}

function showImportPreview(document) {
  pendingImport = document;
  $("#importEmpty").hidden = true;
  $("#importPreview").hidden = false;
  $("#importDocumentTitle").value = document.title;
  $("#importParagraphs").textContent = String(document.chunks.length);
  $("#importCharacters").textContent = document.characterCount.toLocaleString("zh-CN");
  $("#importMinutes").textContent = String(document.minutes);
  $("#importExcerpt").textContent = truncateText(document.chunks[0].text, 120);
  showImportError("");
}

async function handleTxtFile(file) {
  if (!file) return;
  if (!/\.txt$/i.test(file.name)) {
    showToast("请选择 TXT 文件");
    return;
  }
  if (file.size > 200 * 1024) {
    showToast("文件不能超过 200KB");
    return;
  }
  try {
    const text = await file.text();
    if (text.trim().length < 40) throw new Error("正文内容过短");
    showImportPreview(makeImportedDocument(file, text));
  } catch (error) {
    $("#importEmpty").hidden = false;
    $("#importPreview").hidden = true;
    showToast(error.message || "无法读取这个文件");
  }
}

function confirmImport() {
  if (!pendingImport) return;
  const title = $("#importDocumentTitle").value.trim();
  if (!title) {
    showImportError("请填写材料标题");
    return;
  }
  const previousDocumentId = state.activeDocumentId;
  const document = {
    ...pendingImport,
    title,
    takeaway: `已读完“${title}”。你可以返回标记过的段落继续整理。`
  };
  importedDocuments.unshift(document);
  state.activeDocumentId = document.id;
  state.progressByDocument[document.id] = { currentIndex: 0, completed: false, bookmarks: [] };
  syncActiveDocument();
  if (!saveProgress()) {
    importedDocuments = importedDocuments.filter((item) => item.id !== document.id);
    delete state.progressByDocument[document.id];
    state.activeDocumentId = previousDocumentId;
    syncActiveDocument();
    showImportError("浏览器存储空间不足，请换一个更小的文件");
    return;
  }
  buildReaderContent();
  renderLibrary();
  renderReader();
  closeSheet("#importSheet");
  showView("mode");
  showToast("已加入阅读列表");
}

function showView(name) {
  if (name !== "reader") stopSpeech();
  $$(".view").forEach((view) => view.classList.toggle("active", view.dataset.view === name));
  if (name === "library") renderLibrary();
  if (name === "reader") renderReader({ scrollToCurrent: true });
  if (name === "complete") {
    $("#anchorCount").textContent = `${state.anchorCount} 次`;
    $("#bookmarkCount").textContent = `${state.bookmarks.size} 段`;
  }
  const scroll = $(`[data-view="${name}"] .scroll-content`);
  if (scroll) scroll.scrollTop = 0;
}

function buildReaderContent() {
  const reader = $("#readerContent");
  reader.replaceChildren();
  chunks.forEach((chunk, index) => {
    const section = document.createElement("section");
    section.className = "reading-chunk";
    section.dataset.index = String(index);
    section.tabIndex = 0;
    section.setAttribute("aria-label", `第 ${index + 1} 段`);

    const rail = document.createElement("span");
    rail.className = "focus-rail";
    rail.setAttribute("aria-hidden", "true");

    const paragraph = document.createElement("p");
    paragraph.textContent = chunk.text;
    const bookmark = document.createElement("span");
    bookmark.className = "bookmark-indicator";
    bookmark.setAttribute("aria-hidden", "true");
    bookmark.textContent = "◆";
    section.append(rail, paragraph, bookmark);
    reader.append(section);
  });

  const end = document.createElement("div");
  end.className = "reader-end";
  const label = document.createElement("span");
  label.textContent = "正文结束";
  const button = document.createElement("button");
  button.className = "primary-button";
  button.type = "button";
  button.dataset.action = "finish-reading";
  button.textContent = "完成阅读";
  end.append(label, button);
  reader.append(end);
}

function renderReader({ scrollToCurrent = false } = {}) {
  const current = chunks[state.currentIndex];
  const step = state.currentIndex + 1;
  const progress = Math.round((step / chunks.length) * 100);

  $$(".reading-chunk").forEach((section, index) => {
    const active = index === state.currentIndex;
    section.classList.toggle("active", active);
    section.classList.toggle("marked", state.bookmarks.has(index));
    if (active) section.setAttribute("aria-current", "location");
    else section.removeAttribute("aria-current");
  });
  $("#readerSection").textContent = `${activeDocument().type} · 第 ${step} / ${chunks.length} 段`;
  $("#readingPosition").textContent = `${step} / ${chunks.length}`;
  $("#readerProgressBar").style.width = `${progress}%`;

  const marked = state.bookmarks.has(state.currentIndex);
  $("#bookmarkButton").classList.toggle("active", marked);
  $("#bookmarkButton").setAttribute("aria-pressed", String(marked));
  $("#bookmarkButton").setAttribute("aria-label", marked ? "取消标记当前段" : "标记当前段");
  $("#bookmarkButton span").textContent = marked ? "◆" : "◇";
  $("#bookmarkButton small").textContent = marked ? "已标记" : "标记";

  $("#anchorQuote").textContent = current.quote;
  $("#anchorSummary").textContent = current.summary;
  $("#anchorNext").textContent = current.next;
  applyReaderPreferences();

  if (scrollToCurrent) {
    requestAnimationFrame(() => {
      $(`.reading-chunk[data-index="${state.currentIndex}"]`)?.scrollIntoView({ block: "center" });
    });
  }
}

function applyReaderPreferences() {
  const reader = $('[data-view="reader"]');
  reader.classList.toggle("focus-disabled", !state.modes.has("focus"));
  reader.classList.toggle("line-disabled", !state.modes.has("line"));
  reader.classList.toggle("space-enabled", state.modes.has("space"));
  reader.classList.toggle("font-small", state.settings.font === "small");
  reader.classList.toggle("font-large", state.settings.font === "large");
  reader.classList.toggle("line-compact", state.settings.line === "compact");
  reader.classList.toggle("line-relaxed", state.settings.line === "relaxed");
  reader.classList.toggle("theme-warm", state.settings.theme === "warm");
  reader.classList.toggle("theme-dark", state.settings.theme === "dark");
}

let activeUtterance;

function updateSpeechButton(speaking = false) {
  const button = $("#speechButton");
  button.classList.toggle("active", speaking);
  button.setAttribute("aria-pressed", String(speaking));
  button.setAttribute("aria-label", speaking ? "停止朗读" : "朗读当前段");
  $("#speechButton span").textContent = speaking ? "■" : "▶";
  $("#speechButton small").textContent = speaking ? "停止" : "朗读";
}

function stopSpeech() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  activeUtterance = undefined;
  updateSpeechButton(false);
}

function toggleSpeech() {
  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
    showToast("当前浏览器不支持朗读");
    return;
  }
  if (activeUtterance) {
    stopSpeech();
    return;
  }
  const utterance = new SpeechSynthesisUtterance(chunks[state.currentIndex].text);
  utterance.lang = "zh-CN";
  utterance.rate = 0.92;
  utterance.onend = () => {
    if (activeUtterance === utterance) {
      activeUtterance = undefined;
      updateSpeechButton(false);
    }
  };
  utterance.onerror = utterance.onend;
  activeUtterance = utterance;
  window.speechSynthesis.speak(utterance);
  updateSpeechButton(true);
}

function toggleBookmark() {
  if (state.bookmarks.has(state.currentIndex)) {
    state.bookmarks.delete(state.currentIndex);
    showToast("已取消标记");
  } else {
    state.bookmarks.add(state.currentIndex);
    showToast("已标记当前段");
  }
  saveProgress();
  renderReader();
}

function setCurrentIndex(index, { scroll = false } = {}) {
  const nextIndex = Math.max(0, Math.min(chunks.length - 1, index));
  const changed = nextIndex !== state.currentIndex;
  state.currentIndex = nextIndex;
  if (changed) {
    stopSpeech();
    state.completed = false;
    saveProgress();
    renderReader();
  }
  if (scroll) {
    $(`.reading-chunk[data-index="${nextIndex}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

let scrollFrame;
function updateCurrentFromScroll() {
  scrollFrame = undefined;
  if (!$('[data-view="reader"]').classList.contains("active")) return;
  const content = $("#readerContent");
  const contentRect = content.getBoundingClientRect();
  const readingLine = contentRect.top + contentRect.height * 0.38;
  const sections = $$(".reading-chunk");
  const nearest = sections.reduce((best, section) => {
    const rect = section.getBoundingClientRect();
    const distance = Math.abs(rect.top + rect.height / 2 - readingLine);
    return !best || distance < best.distance ? { section, distance } : best;
  }, null);
  if (nearest) setCurrentIndex(Number(nearest.section.dataset.index));
}

function toggleMode(button) {
  const mode = button.dataset.mode;
  if (state.modes.has(mode)) state.modes.delete(mode); else state.modes.add(mode);
  button.classList.toggle("active", state.modes.has(mode));
  button.setAttribute("aria-pressed", String(state.modes.has(mode)));
  updateModePreview();
}

function updateModePreview() {
  const preview = $(".mode-preview");
  preview.classList.toggle("preview-focus-off", !state.modes.has("focus"));
  preview.classList.toggle("preview-line-off", !state.modes.has("line"));
  preview.classList.toggle("preview-spaced", state.modes.has("space"));
}

function openSheet(id) {
  const sheet = $(id);
  sheet.classList.add("open");
  sheet.setAttribute("aria-hidden", "false");
}

function closeSheet(id) {
  const sheet = $(id);
  sheet.classList.remove("open");
  sheet.setAttribute("aria-hidden", "true");
}

function closeAllSheets() {
  ["#anchorSheet", "#settingsSheet", "#importSheet", "#aboutSheet"].forEach(closeSheet);
}

function changeSetting(button) {
  const control = button.closest("[data-setting]");
  const setting = control.dataset.setting;
  state.settings[setting] = button.dataset.value;
  control.querySelectorAll("button").forEach((item) => item.classList.toggle("active", item === button));
  applyReaderPreferences();
}

let toastTimer;
function showToast(message) {
  clearTimeout(toastTimer);
  $("#toast").textContent = message;
  $("#toast").classList.add("open");
  toastTimer = setTimeout(() => $("#toast").classList.remove("open"), 1700);
}

function bindEvents() {
  $("#modeList").addEventListener("click", (event) => {
    const button = event.target.closest(".mode-option");
    if (button) toggleMode(button);
  });

  $$("[data-setting] button").forEach((button) => button.addEventListener("click", () => changeSetting(button)));

  $("#txtFile").addEventListener("change", (event) => handleTxtFile(event.target.files?.[0]));

  $("#readerContent").addEventListener("scroll", () => {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateCurrentFromScroll);
  });

  $("#readerContent").addEventListener("click", (event) => {
    const section = event.target.closest(".reading-chunk");
    if (!section) return;
    setCurrentIndex(Number(section.dataset.index), { scroll: true });
    section.focus({ preventScroll: true });
  });

  document.addEventListener("click", (event) => {
    const action = event.target.closest("[data-action]")?.dataset.action;
    if (!action) return;
    event.preventDefault();

    if (action === "library") state.restartOnStart = false;
    if (action === "reader" && state.restartOnStart) {
      state.currentIndex = 0;
      state.completed = false;
      state.restartOnStart = false;
      state.anchorCount = 0;
      saveProgress();
    }

    if (["library", "mode", "reader", "complete"].includes(action)) {
      closeAllSheets();
      showView(action);
    }
    if (action === "open-main") {
      state.restartOnStart = state.completed;
      showView("mode");
    }
    if (action === "open-document") {
      activateDocument(event.target.closest("[data-document-id]").dataset.documentId);
      showView("mode");
    }
    if (action === "pending-item") showToast("这篇材料尚未导入");
    if (action === "finish-reading") {
      state.currentIndex = chunks.length - 1;
      state.completed = true;
      saveProgress();
      showView("complete");
    }
    if (action === "open-anchor") openSheet("#anchorSheet");
    if (action === "close-anchor") closeSheet("#anchorSheet");
    if (action === "open-settings") openSheet("#settingsSheet");
    if (action === "close-settings") closeSheet("#settingsSheet");
    if (action === "open-import") {
      resetImportPanel();
      openSheet("#importSheet");
    }
    if (action === "close-import") closeSheet("#importSheet");
    if (action === "confirm-import") confirmImport();
    if (action === "open-about") openSheet("#aboutSheet");
    if (action === "close-about") closeSheet("#aboutSheet");
    if (action === "resume-anchor") {
      state.anchorCount += 1;
      closeSheet("#anchorSheet");
      showToast("已回到当前段落");
      setCurrentIndex(state.currentIndex, { scroll: true });
    }
    if (action === "anchor-previous") {
      closeSheet("#anchorSheet");
      setCurrentIndex(state.currentIndex - 1, { scroll: true });
    }
    if (action === "toggle-bookmark") toggleBookmark();
    if (action === "toggle-speech") toggleSpeech();
    if (action === "restart-reader") {
      state.currentIndex = 0;
      state.completed = false;
      state.anchorCount = 0;
      saveProgress();
      showView("reader");
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeAllSheets();
  });
}

function routeForPreview() {
  const params = new URLSearchParams(location.search);
  const screen = params.get("screen");
  const chunk = Number(params.get("chunk"));
  if (Number.isInteger(chunk) && chunk >= 1 && chunk <= chunks.length) state.currentIndex = chunk - 1;
  if (["library", "mode", "reader", "complete"].includes(screen)) showView(screen);
  if (screen === "anchor") {
    showView("reader");
    openSheet("#anchorSheet");
  }
  if (screen === "settings") {
    showView("reader");
    openSheet("#settingsSheet");
  }
}

loadLibraryState();
buildReaderContent();
bindEvents();
updateModePreview();
renderDocumentChrome();
renderLibrary();
renderReader();
routeForPreview();
