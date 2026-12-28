import { escapeHtml } from "./utils/format.js";

const AUTH_STORAGE_KEY = "oglam_admin_auth_v1";
const REPO_TARGET = "Quryr/oglam_studio";
const ROOT_PREFIX = /\/admin(\/|$)/.test(window.location.pathname) ? ".." : ".";

const state = {
  tab: "studio",
  content: null,
  prices: null,
  catalog: null,
  pendingImages: new Map(), // repoPath -> base64 JPEG content
  dirtyCount: 0
};

const els = {
  root: document.getElementById("adm-root"),
  status: document.getElementById("adm-status"),
  notice: document.getElementById("adm-mode-notice"),
  tokenInput: document.getElementById("gh-token"),
  publishBtn: document.getElementById("btn-publish")
};

function getAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return { token: "", repo: REPO_TARGET };
    const parsed = JSON.parse(raw);
    return {
      token: parsed.token || "",
      repo: REPO_TARGET
    };
  } catch {
    return { token: "", repo: REPO_TARGET };
  }
}

function setStatus(msg, kind = "") {
  if (!els.status) return;
  els.status.textContent = msg;
  els.status.className = "adm-status" + (kind ? ` is-${kind}` : "");
}

function markDirty(label = "Есть несохранённые правки") {
  state.dirtyCount += 1;
  setStatus(`${label} (${state.dirtyCount}) · нажмите «Опубликовать на сайт»`);
}

function refreshAuthNotice() {
  const auth = getAuth();
  if (els.tokenInput) els.tokenInput.value = auth.token;
  if (!els.notice) return;
  if (auth.token) {
    els.notice.innerHTML =
      "<strong>Ключ доступа подключён:</strong> меняйте любые фото, цены, наличие и тексты и нажимайте «Опубликовать на сайт» — обновление займёт ~30–60 секунд.";
  } else {
    els.notice.innerHTML =
      "<strong>Демо-режим кабинета:</strong> вы уже можете потыкать все разделы и попробовать загрузить любое фото из галереи телефона. После финального запуска мы вставим сюда ваш личный ключ, и кнопка «Опубликовать на сайт» будет обновлять сайт за 1 минуту (0 ₽/мес).";
  }
}

async function compressImageToJpegBase64(file, maxSide = 1280, quality = 0.84) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = dataUrl;
  });

  let { width, height } = img;
  if (width > maxSide || height > maxSide) {
    const scale = maxSide / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, width, height);

  const outDataUrl = canvas.toDataURL("image/jpeg", quality);
  return {
    previewUrl: outDataUrl,
    base64: outDataUrl.split(",")[1]
  };
}

function makeUploadFilename(prefix) {
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 6);
  return `public/images/${prefix}-${stamp}-${rand}.jpg`;
}

function getPreviewSrc(path) {
  const clean = String(path || "").replace(/^\.\//, "");
  const queued = state.pendingImages.get(clean);
  if (queued) return `data:image/jpeg;base64,${queued}`;
  if (!clean) return `${ROOT_PREFIX}/public/images/brand-emblem.jpg`;
  if (/^https?:\/\//i.test(clean)) return clean;
  return `${ROOT_PREFIX}/${clean}`;
}

function renderStudioTab() {
  const c = state.content;
  const slidesHtml = (c.hero.slides || [])
    .map(
      (s, i) => `
      <div class="adm-card">
        <div class="adm-card-head">
          <h3 class="adm-card-title">Главное фото ${i + 1}: ${escapeHtml(s.label)}</h3>
        </div>
        <div class="adm-photo-row" style="margin-bottom: 12px;">
          <img class="adm-thumb" src="${escapeHtml(getPreviewSrc(s.src))}" alt="" />
          <label class="adm-file-label">
            Выбрать новое фото с телефона
            <input type="file" accept="image/*" data-upload-target="hero-slide" data-idx="${i}" />
          </label>
        </div>
        <div class="adm-grid adm-grid-2">
          <div class="adm-field">
            <label>Подпись под фото</label>
            <input class="adm-input" data-bind="content.hero.slides.${i}.caption" value="${escapeHtml(s.caption)}" />
          </div>
          <div class="adm-field">
            <label>Цена на плашке</label>
            <input class="adm-input" data-bind="content.hero.slides.${i}.price" value="${escapeHtml(s.price)}" />
          </div>
        </div>
      </div>
    `
    )
    .join("");

  return `
    <div class="adm-card">
      <div class="adm-card-head"><h3 class="adm-card-title">Фото мастера</h3></div>
      <div class="adm-photo-row" style="margin-bottom: 12px;">
        <img class="adm-thumb" src="${escapeHtml(getPreviewSrc(c.master.photo))}" alt="" />
        <label class="adm-file-label">
          Сменить фото мастера с телефона
          <input type="file" accept="image/*" data-upload-target="master" />
        </label>
      </div>
      <div class="adm-field">
        <label>Подпись под фото мастера</label>
        <input class="adm-input" data-bind="content.master.caption" value="${escapeHtml(c.master.caption)}" />
      </div>
    </div>

    <div class="adm-card">
      <div class="adm-card-head"><h3 class="adm-card-title">Адрес, вход и график работы</h3></div>
      <div class="adm-grid">
        <div class="adm-field">
          <label>Адрес</label>
          <input class="adm-input" data-bind="content.contacts.address" value="${escapeHtml(c.contacts.address)}" />
        </div>
        <div class="adm-field">
          <label>Вход и код домофона</label>
          <input class="adm-input" data-bind="content.contacts.entrance" value="${escapeHtml(c.contacts.entrance)}" />
        </div>
        <div class="adm-field">
          <label>Время работы и выходной</label>
          <input class="adm-input" data-bind="content.contacts.hours" value="${escapeHtml(c.contacts.hours)}" />
        </div>
        <div class="adm-grid adm-grid-2">
          <div class="adm-field">
            <label>Телефон</label>
            <input class="adm-input" data-bind="content.contacts.phoneDisplay" value="${escapeHtml(c.contacts.phoneDisplay)}" />
          </div>
          <div class="adm-field">
            <label>Короткий адрес на первом экране</label>
            <input class="adm-input" data-bind="content.hero.addressShort" value="${escapeHtml(c.hero.addressShort)}" />
          </div>
        </div>
      </div>
    </div>

    ${slidesHtml}
  `;
}

function renderCatalogTab() {
  const items = state.catalog.items || [];
  const cards = items
    .map(
      (item, i) => `
      <div class="adm-card">
        <div class="adm-card-head">
          <h3 class="adm-card-title">${escapeHtml(item.name || "Новое украшение")}</h3>
          <button type="button" class="adm-btn adm-btn-danger" data-delete-catalog="${i}">Удалить</button>
        </div>
        <div class="adm-photo-row" style="margin-bottom: 12px;">
          <img class="adm-thumb" src="${escapeHtml(getPreviewSrc(item.image))}" alt="" />
          <label class="adm-file-label">
            Сменить фото с телефона
            <input type="file" accept="image/*" data-upload-target="catalog" data-idx="${i}" />
          </label>
        </div>
        <div class="adm-grid adm-grid-2">
          <div class="adm-field">
            <label>Название модели</label>
            <input class="adm-input" data-bind="catalog.items.${i}.name" value="${escapeHtml(item.name)}" />
          </div>
          <div class="adm-field">
            <label>Цена (₽)</label>
            <input class="adm-input" type="number" data-bind-num="catalog.items.${i}.price" value="${escapeHtml(item.price ?? "")}" />
          </div>
          <div class="adm-field">
            <label>Наличие</label>
            <select class="adm-select" data-bind="catalog.items.${i}.status">
              <option value="in_stock" ${item.status === "in_stock" ? "selected" : ""}>В наличии</option>
              <option value="last_one" ${item.status === "last_one" ? "selected" : ""}>Последний экземпляр</option>
              <option value="on_order" ${item.status === "on_order" ? "selected" : ""}>Под заказ</option>
            </select>
          </div>
          <div class="adm-field">
            <label>Материал и параметры</label>
            <input class="adm-input" data-bind="catalog.items.${i}.specs" value="${escapeHtml(item.specs || "")}" />
          </div>
        </div>
        <div class="adm-field" style="margin-top: 10px;">
          <label>Описание украшения</label>
          <textarea class="adm-textarea" data-bind="catalog.items.${i}.description">${escapeHtml(item.description || "")}</textarea>
        </div>
      </div>
    `
    )
    .join("");

  return `
    <div style="margin-bottom: 14px;">
      <button type="button" class="adm-btn adm-btn-primary" id="btn-add-catalog">+ Добавить новое украшение</button>
    </div>
    ${cards}
  `;
}

function renderPiercingTab() {
  const lb = state.prices.lookbook || [];
  const lookbookHtml = lb
    .map(
      (item, i) => `
      <div class="adm-card">
        <div class="adm-card-head">
          <h3 class="adm-card-title">Фото работы #${i + 1}: ${escapeHtml(item.title)}</h3>
          <button type="button" class="adm-btn adm-btn-danger" data-delete-lookbook="${i}">Удалить</button>
        </div>
        <div class="adm-photo-row" style="margin-bottom: 12px;">
          <img class="adm-thumb" src="${escapeHtml(getPreviewSrc(item.image))}" alt="" />
          <label class="adm-file-label">
            Заменить фото девушки/прокола с телефона
            <input type="file" accept="image/*" data-upload-target="lookbook" data-idx="${i}" />
          </label>
        </div>
        <div class="adm-grid adm-grid-2">
          <div class="adm-field">
            <label>Заголовок работы</label>
            <input class="adm-input" data-bind="prices.lookbook.${i}.title" value="${escapeHtml(item.title)}" />
          </div>
          <div class="adm-field">
            <label>Цена работы (₽)</label>
            <input class="adm-input" type="number" data-bind-num="prices.lookbook.${i}.price" value="${escapeHtml(item.price)}" />
          </div>
        </div>
        <div class="adm-field" style="margin-top: 10px;">
          <label>Короткая подпись</label>
          <input class="adm-input" data-bind="prices.lookbook.${i}.note" value="${escapeHtml(item.note || "")}" />
        </div>
      </div>
    `
    )
    .join("");

  const catsHtml = (state.prices.categories || [])
    .map(
      (cat, ci) => `
      <div class="adm-card">
        <div class="adm-card-head"><h3 class="adm-card-title">Прайс: ${escapeHtml(cat.label)}</h3></div>
        ${(cat.items || [])
          .map(
            (srv, si) => `
            <div style="padding: 10px 0; border-top: 1px solid var(--color-rule);">
              <div class="adm-grid adm-grid-2">
                <div class="adm-field">
                  <label>Услуга</label>
                  <input class="adm-input" data-bind="prices.categories.${ci}.items.${si}.name" value="${escapeHtml(srv.name)}" />
                </div>
                <div class="adm-field">
                  <label>Цена (₽)</label>
                  <input class="adm-input" type="number" data-bind-num="prices.categories.${ci}.items.${si}.price" value="${escapeHtml(srv.price)}" />
                </div>
              </div>
              <div class="adm-field" style="margin-top: 8px;">
                <label>Пометка по анатомии / примечание</label>
                <input class="adm-input" data-bind="prices.categories.${ci}.items.${si}.anatomy" value="${escapeHtml(srv.anatomy || srv.note || "")}" />
              </div>
            </div>
          `
          )
          .join("")}
      </div>
    `
    )
    .join("");

  const earZonesHtml = (state.prices.earZones || [])
    .map(
      (z, zi) => `
      <div class="adm-card">
        <div class="adm-card-head">
          <h3 class="adm-card-title">Карта уха · ${escapeHtml(z.name || z.shortName || `Зона #${zi + 1}`)}</h3>
        </div>
        <div class="adm-photo-row" style="margin-bottom: 12px;">
          <img class="adm-thumb" src="${escapeHtml(getPreviewSrc(z.photo))}" alt="" />
          <label class="adm-file-label">
            Заменить фото прокола с телефона
            <input type="file" accept="image/*" data-upload-target="ear-zone" data-idx="${zi}" />
          </label>
        </div>
        <div class="adm-grid adm-grid-2">
          <div class="adm-field">
            <label>Название прокола в карточке</label>
            <input class="adm-input" data-bind="prices.earZones.${zi}.name" value="${escapeHtml(z.name || "")}" />
          </div>
          <div class="adm-field">
            <label>Цена работы (₽)</label>
            <input class="adm-input" type="number" data-bind-num="prices.earZones.${zi}.price" value="${escapeHtml(z.price)}" />
          </div>
        </div>
        <div class="adm-grid" style="margin-top: 10px;">
          <div class="adm-field">
            <label>Анатомия и особенности</label>
            <textarea class="adm-textarea" data-bind="prices.earZones.${zi}.anatomy">${escapeHtml(z.anatomy || "")}</textarea>
          </div>
          <div class="adm-field">
            <label>Подходящие украшения</label>
            <textarea class="adm-textarea" data-bind="prices.earZones.${zi}.jewelryHint">${escapeHtml(z.jewelryHint || "")}</textarea>
          </div>
          <div class="adm-field">
            <label>Посадка и заживление</label>
            <textarea class="adm-textarea" data-bind="prices.earZones.${zi}.healing">${escapeHtml(z.healing || "")}</textarea>
          </div>
        </div>
      </div>
    `
    )
    .join("");

  return `
    <div class="adm-notice" style="margin-bottom: 14px;">
      <strong>Карта проколов уха (8 зон):</strong> ниже можно заменить фото, цену и описание для каждой кнопки под ухом (Хеликс, Индастриал, Форвард, Руук, Дейс, Трагус, Конч, Мочка).
    </div>
    ${earZonesHtml}
    <div style="margin: 18px 0 14px;">
      <button type="button" class="adm-btn adm-btn-primary" id="btn-add-lookbook">+ Добавить фото работы с проколом</button>
    </div>
    ${lookbookHtml}
    ${catsHtml}
  `;
}

function renderTattooTab() {
  const t = state.content.tattoo;
  const worksHtml = (t.works || [])
    .map(
      (w, i) => `
      <div class="adm-card">
        <div class="adm-card-head">
          <h3 class="adm-card-title">Фото тату #${i + 1}</h3>
          <button type="button" class="adm-btn adm-btn-danger" data-delete-tattoo="${i}">Удалить</button>
        </div>
        <div class="adm-photo-row" style="margin-bottom: 12px;">
          <img class="adm-thumb" src="${escapeHtml(getPreviewSrc(w.image))}" alt="" />
          <label class="adm-file-label">
            Выбрать новое фото тату с телефона
            <input type="file" accept="image/*" data-upload-target="tattoo" data-idx="${i}" />
          </label>
        </div>
        <div class="adm-field">
          <label>Подпись под фото</label>
          <input class="adm-input" data-bind="content.tattoo.works.${i}.caption" value="${escapeHtml(w.caption || "")}" />
        </div>
      </div>
    `
    )
    .join("");

  return `
    <div class="adm-card">
      <div class="adm-card-head"><h3 class="adm-card-title">Раздел «Тату для девушек»</h3></div>
      <div class="adm-grid">
        <div class="adm-field">
          <label>Заголовок раздела</label>
          <input class="adm-input" data-bind="content.tattoo.heading" value="${escapeHtml(t.heading)}" />
        </div>
        <div class="adm-field">
          <label>Описание</label>
          <textarea class="adm-textarea" data-bind="content.tattoo.description">${escapeHtml(t.description)}</textarea>
        </div>
        <div class="adm-grid adm-grid-2">
          <div class="adm-field">
            <label>Стоимость тату</label>
            <input class="adm-input" data-bind="content.tattoo.priceTattoo" value="${escapeHtml(t.priceTattoo)}" />
          </div>
          <div class="adm-field">
            <label>Стоимость эскиза</label>
            <input class="adm-input" data-bind="content.tattoo.priceSketch" value="${escapeHtml(t.priceSketch)}" />
          </div>
        </div>
      </div>
    </div>
    <div style="margin-bottom: 14px;">
      <button type="button" class="adm-btn adm-btn-primary" id="btn-add-tattoo">+ Добавить фото тату</button>
    </div>
    ${worksHtml}
  `;
}

function renderArticlesTab() {
  if (!state.content.articles) {
    state.content.articles = {
      heading: "Полезное перед проколом",
      description: "Короткие памятки мастера в карточках. Нажмите на тему и листайте слайды.",
      items: []
    };
  }
  const art = state.content.articles;
  const items = Array.isArray(art.items) ? art.items : [];

  const topicsHtml = items
    .map((topic, ti) => {
      const slides = Array.isArray(topic.slides) ? topic.slides : [];
      const slidesGrid = slides
        .map(
          (src, si) => `
          <div class="adm-slide-card">
            <img class="adm-slide-thumb" src="${escapeHtml(getPreviewSrc(src))}" alt="" />
            <div class="adm-slide-meta">
              <span>Слайд ${si + 1}</span>
            </div>
            <div class="adm-slide-controls">
              <button type="button" class="adm-mini-btn" data-move-slide="${ti}:${si}:-1" ${si === 0 ? "disabled" : ""} title="Сдвинуть влево">←</button>
              <button type="button" class="adm-mini-btn" data-move-slide="${ti}:${si}:1" ${si >= slides.length - 1 ? "disabled" : ""} title="Сдвинуть вправо">→</button>
              <label class="adm-mini-btn" title="Заменить слайд">
                Фото
                <input type="file" accept="image/*" data-upload-target="article-slide" data-idx="${ti}" data-slide-idx="${si}" />
              </label>
              <button type="button" class="adm-mini-btn is-danger" data-delete-slide="${ti}:${si}" title="Удалить слайд">×</button>
            </div>
          </div>
        `
        )
        .join("");

      return `
        <div class="adm-card">
          <div class="adm-card-head">
            <h3 class="adm-card-title">Тема #${ti + 1}: ${escapeHtml(topic.title || "Новая памятка")} (${slides.length} сл.)</h3>
            <button type="button" class="adm-btn adm-btn-danger" data-delete-article="${ti}">Удалить тему</button>
          </div>
          <div class="adm-grid">
            <div class="adm-field">
              <label>Название темы</label>
              <input class="adm-input" data-bind="content.articles.items.${ti}.title" value="${escapeHtml(topic.title || "")}" />
            </div>
            <div class="adm-field">
              <label>Короткое описание под названием</label>
              <textarea class="adm-textarea" data-bind="content.articles.items.${ti}.subtitle">${escapeHtml(topic.subtitle || "")}</textarea>
            </div>
          </div>
          <div style="margin-top: 12px;">
            <label class="adm-file-label">
              + Добавить слайды с телефона (можно выбрать сразу несколько)
              <input type="file" accept="image/*" multiple data-upload-slides-multi="${ti}" />
            </label>
          </div>
          ${slides.length ? `<div class="adm-slides-grid">${slidesGrid}</div>` : `<p style="margin-top: 10px; font-size: 0.85rem; color: var(--color-ink-muted);">Пока нет слайдов — нажмите кнопку выше, чтобы выбрать картинки из галереи.</p>`}
        </div>
      `;
    })
    .join("");

  return `
    <div class="adm-card">
      <div class="adm-card-head"><h3 class="adm-card-title">Раздел «Полезное» (статьи-карусели)</h3></div>
      <div class="adm-grid">
        <div class="adm-field">
          <label>Заголовок раздела на сайте</label>
          <input class="adm-input" data-bind="content.articles.heading" value="${escapeHtml(art.heading || "")}" />
        </div>
        <div class="adm-field">
          <label>Описание раздела</label>
          <textarea class="adm-textarea" data-bind="content.articles.description">${escapeHtml(art.description || "")}</textarea>
        </div>
      </div>
    </div>
    <div style="margin-bottom: 14px;">
      <button type="button" class="adm-btn adm-btn-primary" id="btn-add-article">+ Добавить новую тему в «Полезное»</button>
    </div>
    ${topicsHtml}
  `;
}

function setByPath(rootObj, path, val) {
  const parts = path.split(".");
  let cur = rootObj;
  for (let i = 0; i < parts.length - 1; i += 1) {
    cur = cur[parts[i]];
    if (cur == null) return;
  }
  cur[parts[parts.length - 1]] = val;
}

function render() {
  if (!state.content || !state.prices || !state.catalog) return;
  if (state.tab === "studio") els.root.innerHTML = renderStudioTab();
  else if (state.tab === "catalog") els.root.innerHTML = renderCatalogTab();
  else if (state.tab === "piercing") els.root.innerHTML = renderPiercingTab();
  else if (state.tab === "articles") els.root.innerHTML = renderArticlesTab();
  else els.root.innerHTML = renderTattooTab();
  wireDynamicInputs();
}

function wireDynamicInputs() {
  const rootMap = { content: state.content, prices: state.prices, catalog: state.catalog };

  els.root.querySelectorAll("[data-bind]").forEach((input) => {
    input.addEventListener("input", () => {
      const path = input.dataset.bind;
      const [top, ...rest] = path.split(".");
      setByPath(rootMap[top], rest.join("."), input.value);
      markDirty();
    });
  });

  els.root.querySelectorAll("[data-bind-num]").forEach((input) => {
    input.addEventListener("input", () => {
      const path = input.dataset.bindNum;
      const [top, ...rest] = path.split(".");
      const num = Number(input.value);
      setByPath(rootMap[top], rest.join("."), Number.isFinite(num) ? num : 0);
      markDirty();
    });
  });

  els.root.querySelectorAll("[data-upload-target]").forEach((fileInput) => {
    fileInput.addEventListener("change", async () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      setStatus("Сжимаю фото для быстрой загрузки сайта...");
      try {
        const target = fileInput.dataset.uploadTarget;
        const idx = Number(fileInput.dataset.idx || 0);
        const { base64 } = await compressImageToJpegBase64(file);
        const repoPath = makeUploadFilename(target);
        const relPath = `./${repoPath}`;
        state.pendingImages.set(repoPath, base64);

        if (target === "master") state.content.master.photo = relPath;
        else if (target === "hero-slide") state.content.hero.slides[idx].src = relPath;
        else if (target === "catalog") state.catalog.items[idx].image = relPath;
        else if (target === "ear-zone") state.prices.earZones[idx].photo = relPath;
        else if (target === "lookbook") state.prices.lookbook[idx].image = relPath;
        else if (target === "tattoo") state.content.tattoo.works[idx].image = relPath;
        else if (target === "article-slide") {
          const sIdx = Number(fileInput.dataset.slideIdx || 0);
          state.content.articles.items[idx].slides[sIdx] = relPath;
        }

        markDirty("Новое фото загружено в черновик");
        render();
      } catch (err) {
        setStatus(`Не удалось обработать фото: ${err.message}`, "err");
      }
    });
  });

  els.root.querySelectorAll("[data-upload-slides-multi]").forEach((fileInput) => {
    fileInput.addEventListener("change", async () => {
      const files = Array.from(fileInput.files || []);
      if (!files.length) return;
      const ti = Number(fileInput.dataset.uploadSlidesMulti || 0);
      setStatus(`Сжимаю ${files.length} слайдов для быстрой загрузки...`);
      try {
        const topic = state.content.articles.items[ti];
        if (!Array.isArray(topic.slides)) topic.slides = [];
        for (const file of files) {
          const { base64 } = await compressImageToJpegBase64(file, 1080, 0.86);
          const repoPath = makeUploadFilename("articles/slide");
          state.pendingImages.set(repoPath, base64);
          topic.slides.push(`./${repoPath}`);
        }
        markDirty(`Добавлено слайдов: ${files.length}`);
        render();
      } catch (err) {
        setStatus(`Не удалось обработать слайды: ${err.message}`, "err");
      }
    });
  });

  const addCat = document.getElementById("btn-add-catalog");
  if (addCat) {
    addCat.addEventListener("click", () => {
      state.catalog.items.unshift({
        id: `cat-${Date.now().toString(36)}`,
        name: "Новое украшение из титана",
        category: "Накрутки",
        zones: ["helix", "conch"],
        material: "Титан ASTM F-136",
        specs: "Внутренняя резьба, 1.2 мм",
        price: 1500,
        needsPrice: false,
        status: "in_stock",
        image: "./public/images/jewelry-clicker-ring.jpg",
        description: "Подбираем размер и посадку украшения под вашу анатомию на приёме."
      });
      markDirty("Добавлено украшение");
      render();
    });
  }

  els.root.querySelectorAll("[data-delete-catalog]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.catalog.items.splice(Number(btn.dataset.deleteCatalog), 1);
      markDirty("Украшение удалено");
      render();
    });
  });

  const addLb = document.getElementById("btn-add-lookbook");
  if (addLb) {
    addLb.addEventListener("click", () => {
      state.prices.lookbook.unshift({
        id: `lb-${Date.now().toString(36)}`,
        zoneId: "helix",
        title: "Новая работа студии",
        price: 2100,
        note: "Прокол иглой, титан ASTM F-136.",
        image: "./public/images/piercing-helix-clean.jpg"
      });
      markDirty("Добавлена работа");
      render();
    });
  }

  els.root.querySelectorAll("[data-delete-lookbook]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.prices.lookbook.splice(Number(btn.dataset.deleteLookbook), 1);
      markDirty("Работа удалена");
      render();
    });
  });

  const addTat = document.getElementById("btn-add-tattoo");
  if (addTat) {
    addTat.addEventListener("click", () => {
      state.content.tattoo.works.unshift({
        image: "./public/images/tattoo-shoulder-flowers.jpg",
        caption: "Новая женская татуировка"
      });
      markDirty("Добавлено фото тату");
      render();
    });
  }

  els.root.querySelectorAll("[data-delete-tattoo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.content.tattoo.works.splice(Number(btn.dataset.deleteTattoo), 1);
      markDirty("Фото тату удалено");
      render();
    });
  });

  const addArt = document.getElementById("btn-add-article");
  if (addArt) {
    addArt.addEventListener("click", () => {
      if (!state.content.articles) {
        state.content.articles = { heading: "Полезное перед проколом", description: "", items: [] };
      }
      state.content.articles.items.unshift({
        id: `art-${Date.now().toString(36)}`,
        title: "Новая памятка",
        subtitle: "Короткое описание темы для клиентов.",
        slides: []
      });
      markDirty("Добавлена новая тема в «Полезное»");
      render();
    });
  }

  els.root.querySelectorAll("[data-delete-article]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.content.articles.items.splice(Number(btn.dataset.deleteArticle), 1);
      markDirty("Тема удалена");
      render();
    });
  });

  els.root.querySelectorAll("[data-delete-slide]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [ti, si] = btn.dataset.deleteSlide.split(":").map(Number);
      state.content.articles.items[ti].slides.splice(si, 1);
      markDirty("Слайд удалён");
      render();
    });
  });

  els.root.querySelectorAll("[data-move-slide]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [ti, si, delta] = btn.dataset.moveSlide.split(":").map(Number);
      const arr = state.content.articles.items[ti].slides;
      const target = si + delta;
      if (target < 0 || target >= arr.length) return;
      const tmp = arr[si];
      arr[si] = arr[target];
      arr[target] = tmp;
      markDirty("Порядок слайдов обновлён");
      render();
    });
  });
}

async function githubPutFile({ token, repo, path, contentBase64, message }) {
  const apiUrl = `https://api.github.com/repos/${repo}/contents/${path}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "Content-Type": "application/json"
  };

  let sha;
  const getResp = await fetch(apiUrl, { headers });
  if (getResp.ok) {
    const meta = await getResp.json();
    sha = meta.sha;
  }

  const body = { message, content: contentBase64 };
  if (sha) body.sha = sha;

  const putResp = await fetch(apiUrl, {
    method: "PUT",
    headers,
    body: JSON.stringify(body)
  });
  if (!putResp.ok) {
    if (putResp.status === 401 || putResp.status === 403) {
      throw new Error("Неверный ключ доступа или нет прав на публикацию. Проверьте ключ в настройках выше.");
    }
    throw new Error(`Не удалось сохранить изменения (код ${putResp.status}). Попробуйте ещё раз через минуту.`);
  }
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin);
}

async function publishAll() {
  const auth = getAuth();
  if (!auth.token) {
    const authBox = document.getElementById("adm-auth-box");
    if (authBox) authBox.open = true;
    setStatus("Сначала введите личный ключ доступа выше (выдаётся при запуске сайта)", "err");
    return;
  }

  els.publishBtn.disabled = true;
  try {
    let imgIdx = 0;
    const totalImgs = state.pendingImages.size;
    for (const [repoPath, b64] of state.pendingImages.entries()) {
      imgIdx += 1;
      setStatus(`Загружаю фото ${imgIdx} из ${totalImgs}...`);
      await githubPutFile({
        token: auth.token,
        repo: auth.repo,
        path: repoPath,
        contentBase64: b64,
        message: `Admin upload: ${repoPath}`
      });
    }
    state.pendingImages.clear();

    setStatus("Сохраняю контакты, фото мастера и тату...");
    await githubPutFile({
      token: auth.token,
      repo: auth.repo,
      path: "public/data/content.json",
      contentBase64: utf8ToBase64(JSON.stringify(state.content, null, 2)),
      message: "Admin update: content.json"
    });

    setStatus("Сохраняю витрину украшений...");
    await githubPutFile({
      token: auth.token,
      repo: auth.repo,
      path: "public/data/catalog.json",
      contentBase64: utf8ToBase64(JSON.stringify(state.catalog, null, 2)),
      message: "Admin update: catalog.json"
    });

    setStatus("Сохраняю прайс и работы проколов...");
    await githubPutFile({
      token: auth.token,
      repo: auth.repo,
      path: "public/data/prices.json",
      contentBase64: utf8ToBase64(JSON.stringify(state.prices, null, 2)),
      message: "Admin update: prices.json"
    });

    state.dirtyCount = 0;
    setStatus("Опубликовано! Сайт обновится у клиентов через ~40–60 секунд.", "ok");
  } catch (err) {
    setStatus(err.message, "err");
  } finally {
    els.publishBtn.disabled = false;
  }
}

async function init() {
  refreshAuthNotice();

  document.querySelectorAll("[data-adm-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tab = btn.dataset.admTab;
      document.querySelectorAll("[data-adm-tab]").forEach((b) => {
        b.classList.toggle("is-active", b === btn);
      });
      render();
    });
  });

  document.getElementById("btn-save-auth").addEventListener("click", async () => {
    const token = els.tokenInput.value.trim();
    if (!token) {
      setStatus("Вставьте личный ключ доступа в поле выше", "err");
      return;
    }
    setStatus("Проверяю ключ доступа...");
    try {
      const checkResp = await fetch(`https://api.github.com/repos/${REPO_TARGET}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json"
        }
      });
      if (!checkResp.ok) {
        setStatus("Ключ не подошёл — проверьте, что скопировали его полностью без пробелов", "err");
        return;
      }
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ token }));
      refreshAuthNotice();
      setStatus("Личный ключ проверен и сохранён в вашем браузере", "ok");
    } catch {
      setStatus("Не удалось проверить ключ — проверьте интернет-соединение", "err");
    }
  });

  document.getElementById("btn-clear-auth").addEventListener("click", () => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    refreshAuthNotice();
    setStatus("Ключ удалён из браузера");
  });

  els.publishBtn.addEventListener("click", publishAll);

  try {
    const [contentResp, pricesResp, catalogResp] = await Promise.all([
      fetch(`${ROOT_PREFIX}/public/data/content.json`, { cache: "no-store" }),
      fetch(`${ROOT_PREFIX}/public/data/prices.json`, { cache: "no-store" }),
      fetch(`${ROOT_PREFIX}/public/data/catalog.json`, { cache: "no-store" })
    ]);
    state.content = await contentResp.json();
    state.prices = await pricesResp.json();
    state.catalog = await catalogResp.json();
    render();
  } catch (err) {
    els.root.textContent = `Ошибка загрузки данных: ${err.message}`;
  }
}

init();
