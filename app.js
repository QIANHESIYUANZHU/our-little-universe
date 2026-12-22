(() => {
  "use strict";

  const DEFAULT_THEME = {
    ambient: "#734e7f",
    accent: "#efc88f",
    accent2: "#d9a8d7",
    ink: "#f9edf5",
    sky: "#1a1424",
    sky2: "#2c2039"
  };
  const MOTIFS = new Set(["sunrise", "cloud", "heart", "moon", "music"]);
  const STAR_POSITIONS = [
    [7, 14, 1], [15, 38, 2], [23, 9, 1], [31, 28, 2], [39, 16, 1],
    [47, 6, 2], [55, 34, 1], [63, 12, 2], [72, 26, 1], [81, 8, 2],
    [91, 20, 1], [12, 72, 1], [20, 86, 2], [28, 61, 1], [37, 78, 2],
    [46, 91, 1], [55, 69, 2], [64, 84, 1], [73, 62, 2], [83, 77, 1],
    [92, 56, 2], [9, 49, 1], [95, 41, 1], [4, 92, 1], [34, 43, 1],
    [69, 45, 1], [79, 93, 2], [88, 67, 1], [17, 57, 1], [58, 53, 1]
  ];

  const elements = {
    root: document.documentElement,
    showcase: document.getElementById("showcase"),
    starField: document.getElementById("star-field"),
    list: document.getElementById("collection-list"),
    catalogStatus: document.getElementById("catalog-status"),
    catalogError: document.getElementById("catalog-error"),
    retryButton: document.getElementById("retry-button"),
    catalogTotal: document.getElementById("catalog-total"),
    previewCounter: document.getElementById("preview-counter"),
    previewIndex: document.getElementById("preview-index"),
    previewTitle: document.getElementById("preview-title"),
    previewDescription: document.getElementById("preview-description"),
    previewTagline: document.getElementById("preview-tagline"),
    memoryVisual: document.getElementById("memory-visual"),
    motif: document.getElementById("motif"),
    memoryCover: document.getElementById("memory-cover"),
    siteTitle: document.getElementById("site-title"),
    siteSubtitle: document.getElementById("site-subtitle"),
    siteFooter: document.getElementById("site-footer")
  };

  let items = [];
  let activeIndex = 0;
  let coverRequest = 0;
  let loadRequest = 0;

  createStars();
  bindEvents();
  loadCatalog();

  function createStars() {
    const fragment = document.createDocumentFragment();
    STAR_POSITIONS.forEach(([left, top, size], index) => {
      const star = document.createElement("i");
      star.style.left = `${left}%`;
      star.style.top = `${top}%`;
      star.style.setProperty("--size", `${size}px`);
      star.style.setProperty("--delay", `${(index % 7) * -0.7}s`);
      star.style.setProperty("--duration", `${4 + (index % 5)}s`);
      fragment.appendChild(star);
    });
    elements.starField.appendChild(fragment);
  }

  function bindEvents() {
    elements.retryButton.addEventListener("click", loadCatalog);

    elements.list.addEventListener("pointerover", (event) => {
      const entry = event.target.closest(".entry");
      if (entry) selectItem(Number(entry.dataset.index));
    });

    elements.list.addEventListener("focusin", (event) => {
      const entry = event.target.closest(".entry");
      if (entry) selectItem(Number(entry.dataset.index));
    });

    elements.memoryCover.addEventListener("error", () => {
      elements.memoryVisual.classList.remove("has-cover");
    });
  }

  async function loadCatalog() {
    const requestId = ++loadRequest;
    setLoadingState();

    try {
      const response = await fetch("./catalog.json", { cache: "no-cache" });
      if (!response.ok) throw new Error(`Catalog request failed: ${response.status}`);
      const catalog = await response.json();
      if (requestId !== loadRequest) return;

      const normalized = normalizeCatalog(catalog);
      if (!normalized.items.length) {
        throw new Error("The catalog does not contain any valid items");
      }

      items = normalized.items;
      applySiteCopy(normalized.site);
      renderCatalog();
      selectItem(0, true);
      setReadyState();
    } catch (error) {
      if (requestId !== loadRequest) return;
      console.error("Unable to load the collection:", error);
      setErrorState();
    }
  }

  function normalizeCatalog(catalog) {
    if (!catalog || typeof catalog !== "object" || !Array.isArray(catalog.items)) {
      throw new Error("Catalog must be an object with an items array");
    }

    const seenIds = new Set();
    const normalizedItems = [];

    catalog.items.forEach((candidate, index) => {
      const item = normalizeItem(candidate, index, seenIds);
      if (item) normalizedItems.push(item);
    });

    const site = catalog.site && typeof catalog.site === "object" ? catalog.site : {};
    return {
      site: {
        title: safeText(site.title) || "我们的小宇宙",
        subtitle: safeText(site.subtitle) || "每一页，都是想写给宝宝的话。",
        footer: safeText(site.footer) || "MADE WITH LOVE · FOR MY FAVORITE PERSON"
      },
      items: normalizedItems
    };
  }

  function normalizeItem(candidate, index, seenIds) {
    if (!candidate || typeof candidate !== "object") return null;

    const id = safeText(candidate.id);
    const title = safeText(candidate.title);
    const url = safeUrl(candidate.url);
    if (!id || !title || !url || seenIds.has(id)) {
      console.warn(`Skipped invalid catalog item at index ${index}`);
      return null;
    }
    seenIds.add(id);

    const themeSource = candidate.theme && typeof candidate.theme === "object"
      ? candidate.theme
      : {};
    const previewSource = candidate.preview && typeof candidate.preview === "object"
      ? candidate.preview
      : {};
    const requestedMotif = safeText(previewSource.motif).toLowerCase();

    return {
      id,
      title,
      tagline: safeText(candidate.tagline) || "一页只想写给宝宝的话",
      description: safeText(candidate.description) || "把这一刻的心意收好，等你慢慢翻开。",
      url,
      theme: Object.fromEntries(
        Object.keys(DEFAULT_THEME).map((key) => [
          key,
          safeColor(themeSource[key], DEFAULT_THEME[key])
        ])
      ),
      preview: {
        motif: MOTIFS.has(requestedMotif) ? requestedMotif : "heart",
        cover: safeAssetUrl(previewSource.cover)
      }
    };
  }

  function applySiteCopy(site) {
    document.title = site.title;
    elements.siteTitle.textContent = site.title;
    elements.siteSubtitle.textContent = site.subtitle;
    elements.siteFooter.textContent = site.footer;
  }

  function renderCatalog() {
    const fragment = document.createDocumentFragment();

    items.forEach((item, index) => {
      const entry = document.createElement("a");
      entry.className = "entry";
      entry.href = item.url;
      entry.dataset.index = String(index);
      entry.dataset.id = item.id;
      entry.setAttribute("aria-label", `${item.title}，${item.tagline}`);

      const number = document.createElement("span");
      number.className = "entry__number";
      number.textContent = padNumber(index + 1);

      const glyph = document.createElement("span");
      glyph.className = "entry__glyph";
      glyph.setAttribute("aria-hidden", "true");
      glyph.appendChild(createGlyph(item.preview.motif));

      const copy = document.createElement("span");
      copy.className = "entry__copy";

      const title = document.createElement("span");
      title.className = "entry__title";
      title.textContent = item.title;

      const tagline = document.createElement("span");
      tagline.className = "entry__tagline";
      tagline.textContent = item.tagline;

      const arrow = document.createElement("span");
      arrow.className = "entry__arrow";
      arrow.setAttribute("aria-hidden", "true");
      arrow.innerHTML = '<svg viewBox="0 0 28 16"><path d="M1 8h24M18 1l7 7-7 7"/></svg>';

      copy.append(title, tagline);
      entry.append(number, glyph, copy, arrow);
      fragment.appendChild(entry);
    });

    elements.list.replaceChildren(fragment);
    elements.catalogTotal.textContent = `${items.length} 封珍藏`;
  }

  function selectItem(index, force = false) {
    if (!items[index] || (!force && index === activeIndex && elements.memoryVisual.dataset.active === "true")) {
      return;
    }

    activeIndex = index;
    const item = items[index];
    const number = padNumber(index + 1);

    elements.list.querySelectorAll(".entry").forEach((entry, entryIndex) => {
      const selected = entryIndex === index;
      entry.classList.toggle("is-active", selected);
      if (selected) entry.setAttribute("aria-current", "true");
      else entry.removeAttribute("aria-current");
    });

    applyTheme(item.theme);
    elements.previewCounter.textContent = `第 ${number} 封 · 共 ${padNumber(items.length)} 封`;
    elements.previewIndex.textContent = number;
    elements.previewTitle.textContent = item.title;
    elements.previewDescription.textContent = item.description;
    elements.previewTagline.textContent = item.tagline;
    elements.memoryVisual.dataset.motif = item.preview.motif;
    elements.memoryVisual.dataset.active = "true";
    elements.motif.replaceChildren(createScene(item.preview.motif));
    setCover(item.preview.cover, item.title);
  }

  function applyTheme(theme) {
    Object.entries(theme).forEach(([token, value]) => {
      elements.root.style.setProperty(`--${token}`, value);
    });
  }

  function setCover(source, title) {
    const requestId = ++coverRequest;
    elements.memoryVisual.classList.remove("has-cover");
    elements.memoryCover.removeAttribute("src");
    elements.memoryCover.alt = "";

    if (!source) return;

    elements.memoryCover.onload = () => {
      if (requestId !== coverRequest) return;
      elements.memoryCover.alt = `${title}的手绘封面`;
      elements.memoryVisual.classList.add("has-cover");
    };
    elements.memoryCover.onerror = () => {
      if (requestId !== coverRequest) return;
      elements.memoryCover.removeAttribute("src");
      elements.memoryVisual.classList.remove("has-cover");
    };
    elements.memoryCover.src = source;
  }

  function createGlyph(motif) {
    const wrap = document.createElement("span");
    wrap.className = `glyph glyph--${motif}`;
    const paths = {
      sunrise: '<path d="M6 25h20M9 22a7 7 0 0 1 14 0M16 7v5M7 11l3 3M25 11l-3 3"/><path d="M5 29c5-4 8 2 12-1s7 1 10-2"/>',
      cloud: '<path d="M6 24a7 7 0 0 1 4-12 9 9 0 0 1 17 4 6 6 0 1 1-2 12H9a7 7 0 0 1-3-4Z"/><path d="M14 20h.1M21 20h.1M14 25c2 1 4 1 6 0"/>',
      heart: '<path d="M16 28S4 21 4 12a6 6 0 0 1 11-3 6 6 0 0 1 11 3c0 9-10 16-10 16Z"/><path d="m16 8 1.2 3.3 3.5.2-2.7 2.2.9 3.4-2.9-2-2.9 2 .9-3.4-2.7-2.2 3.5-.2L16 8Z"/>',
      moon: '<path d="M24 5A11 11 0 1 0 28 23 10 10 0 0 1 24 5Z"/><path d="m8 17 .7 2.1 2.2.1-1.7 1.4.6 2.1-1.8-1.2-1.9 1.2.6-2.1-1.6-1.5 2.2-.1L8 17Z"/>',
      music: '<path d="M12 23V8l12-3v15"/><ellipse cx="8.5" cy="24" rx="3.5" ry="3"/><ellipse cx="20.5" cy="21" rx="3.5" ry="3"/><path d="M12 12l12-3"/>'
    };
    wrap.innerHTML = `<svg viewBox="0 0 32 32" focusable="false">${paths[motif] || paths.heart}</svg>`;
    return wrap;
  }

  function createScene(motif) {
    const wrapper = document.createElement("div");
    wrapper.className = `scene scene--${motif}`;
    wrapper.innerHTML = sceneTemplates[motif] || sceneTemplates.heart;
    return wrapper;
  }

  const sceneTemplates = {
    sunrise: `
      <div class="scene__halo"></div>
      <div class="sunrise__sun"></div>
      <div class="sunrise__rays"></div>
      <div class="landscape landscape--back"></div>
      <div class="landscape landscape--front"></div>
      <div class="scene__copy">
        <span>WITH YOU</span>
        <strong>朝朝 · 暮暮</strong>
      </div>
      <div class="scene__constellation"><i></i><i></i><i></i><i></i></div>`,
    cloud: `
      <div class="cloudy__moon"></div>
      <div class="cloudy__orbit"></div>
      <div class="cloudy__cloud cloudy__cloud--one"></div>
      <div class="cloudy__cloud cloudy__cloud--two"></div>
      <div class="cloudy__cloud cloudy__cloud--three"></div>
      <div class="cloudy__bubble cloudy__bubble--one"></div>
      <div class="cloudy__bubble cloudy__bubble--two"></div>
      <div class="cloudy__bubble cloudy__bubble--three"></div>
      <div class="scene__copy">
        <span>SWEET DREAMS</span>
        <strong>慢慢 · 做一个梦</strong>
      </div>`,
    heart: `
      <div class="heart-scene__orbit heart-scene__orbit--one"></div>
      <div class="heart-scene__orbit heart-scene__orbit--two"></div>
      <div class="heart-scene__heart"></div>
      <div class="heart-scene__spark heart-scene__spark--one">✦</div>
      <div class="heart-scene__spark heart-scene__spark--two">✧</div>
      <div class="heart-scene__spark heart-scene__spark--three">·</div>
      <div class="scene__copy">
        <span>ALL THE STARS</span>
        <strong>每一颗 · 都向着你</strong>
      </div>`,
    moon: `
      <div class="moon-scene__moon"></div>
      <div class="moon-scene__small-moon"></div>
      <div class="moon-scene__cloud moon-scene__cloud--one"></div>
      <div class="moon-scene__cloud moon-scene__cloud--two"></div>
      <div class="moon-scene__star moon-scene__star--one">✦</div>
      <div class="moon-scene__star moon-scene__star--two">✧</div>
      <div class="scene__copy">
        <span>MOON POST OFFICE</span>
        <strong>月亮 · 替我拥抱你</strong>
      </div>`,
    music: `
      <div class="music-scene__ring music-scene__ring--one"></div>
      <div class="music-scene__ring music-scene__ring--two"></div>
      <div class="music-scene__disc"><i></i></div>
      <div class="music-scene__note music-scene__note--one">♪</div>
      <div class="music-scene__note music-scene__note--two">♫</div>
      <div class="music-scene__star">✦</div>
      <div class="scene__copy">
        <span>A LITTLE MELODY</span>
        <strong>听 · 我慢慢说</strong>
      </div>`
  };

  function setLoadingState() {
    elements.showcase.setAttribute("aria-busy", "true");
    elements.catalogStatus.hidden = false;
    elements.catalogError.hidden = true;
    elements.list.replaceChildren();
    elements.list.hidden = true;
    elements.catalogTotal.textContent = "正在整理…";
    elements.previewCounter.textContent = "正在寻找星星…";
  }

  function setReadyState() {
    elements.showcase.setAttribute("aria-busy", "false");
    elements.catalogStatus.hidden = true;
    elements.catalogError.hidden = true;
    elements.list.hidden = false;
    document.body.classList.add("is-ready");
  }

  function setErrorState() {
    elements.showcase.setAttribute("aria-busy", "false");
    elements.catalogStatus.hidden = true;
    elements.catalogError.hidden = false;
    elements.list.hidden = true;
    elements.catalogTotal.textContent = "暂时不可用";
    elements.previewCounter.textContent = "星光正在赶来的路上";
  }

  function safeText(value) {
    return typeof value === "string" ? value.trim().slice(0, 600) : "";
  }

  function safeUrl(value) {
    const candidate = safeText(value);
    if (!candidate) return "";
    try {
      const parsed = new URL(candidate, window.location.href);
      return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : "";
    } catch {
      return "";
    }
  }

  function safeAssetUrl(value) {
    const candidate = safeText(value);
    if (!candidate) return "";
    try {
      const parsed = new URL(candidate, window.location.href);
      return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : "";
    } catch {
      return "";
    }
  }

  function safeColor(value, fallback) {
    const candidate = safeText(value);
    return /^#(?:[\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i.test(candidate)
      ? candidate
      : fallback;
  }

  function padNumber(number) {
    return String(number).padStart(2, "0");
  }
})();
