import { icon } from "./icons.js";
import { escapeHtml } from "../utils/format.js";

function pluralSlides(count) {
  const n = Math.abs(Number(count) || 0) % 100;
  const n1 = n % 10;
  if (n > 10 && n < 20) return `${count}\u00A0слайдов`;
  if (n1 > 1 && n1 < 5) return `${count}\u00A0слайда`;
  if (n1 === 1) return `${count}\u00A0слайд`;
  return `${count}\u00A0слайдов`;
}

export function renderArticles({ container, items, onOpenArticle }) {
  if (!container) return;
  const list = Array.isArray(items) ? items.filter((a) => Array.isArray(a.slides) && a.slides.length > 0) : [];
  if (!list.length) {
    container.innerHTML = "";
    return;
  }

  container.innerHTML = `
    <div class="articles-grid">
      ${list
        .map((article) => {
          const cover = article.slides[0];
          const countLabel = pluralSlides(article.slides.length);
          return `
            <button
              type="button"
              class="article-card"
              data-article-id="${escapeHtml(article.id)}"
              aria-label="Открыть памятку: ${escapeHtml(article.title)} (${countLabel})"
            >
              <span class="article-cover-wrap">
                <img
                  class="article-cover-img"
                  src="${escapeHtml(cover)}"
                  alt="${escapeHtml(article.title)}"
                  width="640"
                  height="853"
                  loading="lazy"
                />
              </span>
              <span class="article-card-body">
                <span class="article-card-title">${escapeHtml(article.title)}</span>
                ${article.subtitle ? `<span class="article-card-sub">${escapeHtml(article.subtitle)}</span>` : ""}
                <span class="article-card-foot">
                  <span class="article-card-count tabular">
                    ${icon("layers", 13)}
                    <span>${countLabel}</span>
                  </span>
                  <span class="article-card-cta">
                    <span>Листать</span>
                    ${icon("chevronRight", 15)}
                  </span>
                </span>
              </span>
            </button>
          `;
        })
        .join("")}
    </div>
  `;

  container.querySelectorAll("[data-article-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const found = list.find((a) => a.id === btn.dataset.articleId);
      if (found) onOpenArticle(found, btn);
    });
  });
}

export function renderArticleSheet({ overlay, article, activeSlideIndex, onClose, onBook }) {
  if (!overlay) return;
  if (!article || !Array.isArray(article.slides) || !article.slides.length) {
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    overlay.innerHTML = "";
    return;
  }

  const total = article.slides.length;
  let current = Math.max(0, Math.min(total - 1, Number(activeSlideIndex) || 0));

  overlay.innerHTML = `
    <div class="sheet-surface sheet-dark sheet-article" role="dialog" aria-modal="true" aria-labelledby="article-sheet-title">
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="sheet-header article-sheet-header">
        <div>
          <span class="article-sheet-kicker">Полезное · памятка мастера</span>
          <h3 id="article-sheet-title" class="section-title article-sheet-title">
            ${escapeHtml(article.title)}
          </h3>
        </div>
        <div class="article-sheet-header-right">
          <span class="article-slide-counter tabular" id="article-slide-counter">1 / ${total}</span>
          <button type="button" class="sheet-close" data-close-article aria-label="Закрыть памятку">
            ${icon("x", 20)}
          </button>
        </div>
      </div>

      <div class="article-stage-wrap">
        <button
          type="button"
          class="article-nav-btn article-nav-prev"
          data-article-prev
          aria-label="Предыдущий слайд"
          ${current === 0 ? "disabled" : ""}
        >
          ${icon("chevronLeft", 22)}
        </button>

        <div class="article-stage" id="article-stage" tabindex="0" aria-label="Слайды памятки">
          ${article.slides
            .map(
              (src, idx) => `
              <figure class="article-slide" data-slide-idx="${idx}">
                <img
                  class="article-slide-img"
                  src="${escapeHtml(src)}"
                  alt="${escapeHtml(article.title)} — слайд ${idx + 1} из ${total}"
                  loading="${idx <= 1 ? "eager" : "lazy"}"
                />
              </figure>
            `
            )
            .join("")}
        </div>

        <button
          type="button"
          class="article-nav-btn article-nav-next"
          data-article-next
          aria-label="Следующий слайд"
          ${current >= total - 1 ? "disabled" : ""}
        >
          ${icon("chevronRight", 22)}
        </button>
      </div>

      <div class="article-dots" role="tablist" aria-label="Переключение слайдов">
        ${article.slides
          .map(
            (_, idx) => `
            <button
              type="button"
              class="article-dot${idx === current ? " is-active" : ""}"
              data-article-dot="${idx}"
              aria-label="Слайд ${idx + 1}"
              aria-selected="${idx === current ? "true" : "false"}"
            ></button>
          `
          )
          .join("")}
      </div>

      <div class="article-sheet-footer">
        <span class="article-swipe-hint">Листайте свайпом или стрелками</span>
        <button type="button" class="btn btn-primary article-book-btn" data-article-book>
          Записаться на консультацию
        </button>
      </div>
    </div>
  `;

  overlay.classList.add("is-open");
  overlay.setAttribute("aria-hidden", "false");

  const stage = overlay.querySelector("#article-stage");
  const counterEl = overlay.querySelector("#article-slide-counter");
  const prevBtn = overlay.querySelector("[data-article-prev]");
  const nextBtn = overlay.querySelector("[data-article-next]");
  const dots = Array.from(overlay.querySelectorAll("[data-article-dot]"));

  function syncUi(idx) {
    current = Math.max(0, Math.min(total - 1, idx));
    if (counterEl) counterEl.textContent = `${current + 1} / ${total}`;
    if (prevBtn) prevBtn.disabled = current <= 0;
    if (nextBtn) nextBtn.disabled = current >= total - 1;
    dots.forEach((d, i) => {
      const active = i === current;
      d.classList.toggle("is-active", active);
      d.setAttribute("aria-selected", active ? "true" : "false");
    });
  }

  function goTo(idx) {
    const target = Math.max(0, Math.min(total - 1, idx));
    syncUi(target);
    if (stage) {
      stage.scrollTo({
        left: target * stage.clientWidth,
        behavior: "smooth"
      });
    }
  }

  if (prevBtn) prevBtn.addEventListener("click", () => goTo(current - 1));
  if (nextBtn) nextBtn.addEventListener("click", () => goTo(current + 1));
  dots.forEach((dot) => {
    dot.addEventListener("click", () => goTo(Number(dot.dataset.articleDot || 0)));
  });

  if (stage) {
    let scrollTimer = null;
    stage.addEventListener(
      "scroll",
      () => {
        window.clearTimeout(scrollTimer);
        scrollTimer = window.setTimeout(() => {
          const w = stage.clientWidth || 1;
          const idx = Math.round(stage.scrollLeft / w);
          syncUi(idx);
        }, 45);
      },
      { passive: true }
    );
  }

  // Expose step navigation for keyboard ArrowLeft / ArrowRight from main.js
  overlay._articleStep = (delta) => goTo(current + delta);

  const closeBtn = overlay.querySelector("[data-close-article]");
  if (closeBtn) {
    closeBtn.addEventListener("click", onClose);
    closeBtn.focus();
  }

  const bookBtn = overlay.querySelector("[data-article-book]");
  if (bookBtn) {
    bookBtn.addEventListener("click", () => {
      onClose();
      if (onBook) onBook(bookBtn);
    });
  }
}
