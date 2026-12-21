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

export function renderArticles({
  container,
  items,
  activeArticleId,
  onSelectArticle,
  onZoomSlide
}) {
  if (!container) return;
  const list = Array.isArray(items)
    ? items.filter((a) => Array.isArray(a.slides) && a.slides.length > 0)
    : [];
  if (!list.length) {
    container.innerHTML = "";
    return;
  }

  const active = list.find((a) => a.id === activeArticleId) || list[0];
  const slides = active.slides;
  const total = slides.length;

  container.innerHTML = `
    <div class="articles-reader">
      <div class="articles-tabs" role="tablist" aria-label="Темы раздела Полезное">
        ${list
          .map((topic, idx) => {
            const isSelected = topic.id === active.id;
            return `
              <button
                type="button"
                role="tab"
                class="article-tab${isSelected ? " is-active" : ""}"
                aria-selected="${isSelected ? "true" : "false"}"
                data-article-tab="${escapeHtml(topic.id)}"
              >
                <span class="article-tab-num tabular">0${idx + 1}</span>
                <span class="article-tab-title">${escapeHtml(topic.title)}</span>
                <span class="article-tab-count tabular">${topic.slides.length}</span>
              </button>
            `;
          })
          .join("")}
      </div>

      <div class="articles-meta-bar">
        <div class="articles-meta-copy">
          <h3 class="articles-topic-title">${escapeHtml(active.title)}</h3>
          ${active.subtitle ? `<p class="articles-topic-sub">${escapeHtml(active.subtitle)}</p>` : ""}
        </div>

        <div class="articles-controls">
          <span class="articles-counter tabular" id="articles-counter">1 / ${total}</span>
          <button
            type="button"
            class="articles-arrow"
            data-rail-prev
            aria-label="Предыдущий слайд"
            disabled
          >
            ${icon("chevronLeft", 20)}
          </button>
          <button
            type="button"
            class="articles-arrow"
            data-rail-next
            aria-label="Следующий слайд"
            ${total <= 1 ? "disabled" : ""}
          >
            ${icon("chevronRight", 20)}
          </button>
        </div>
      </div>

      <div class="articles-rail" id="articles-rail" tabindex="0" aria-label="Слайды темы: ${escapeHtml(active.title)}">
        ${slides
          .map(
            (src, idx) => `
            <button
              type="button"
              class="articles-slide-card${idx === 0 ? " is-current" : ""}"
              data-zoom-idx="${idx}"
              aria-label="${escapeHtml(active.title)} — открыть слайд ${idx + 1} из ${total} крупнее"
            >
              <img
                class="articles-slide-img"
                src="${escapeHtml(src)}"
                alt="${escapeHtml(active.title)} — слайд ${idx + 1} из ${total}"
                loading="eager"
                decoding="async"
                draggable="false"
              />
            </button>
          `
          )
          .join("")}
      </div>

      <div class="articles-progress-row">
        <div class="articles-progress-bars" role="group" aria-label="Навигация по слайдам">
          ${slides
            .map(
              (_, idx) => `
              <button
                type="button"
                class="articles-progress-seg${idx === 0 ? " is-active" : ""}"
                data-rail-goto="${idx}"
                aria-label="Перейти к слайду ${idx + 1}"
              ></button>
            `
            )
            .join("")}
        </div>
        <span class="articles-rail-hint">${pluralSlides(total)} · листайте вбок или нажмите на слайд</span>
      </div>
    </div>
  `;

  // Topic switcher tabs
  container.querySelectorAll("[data-article-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.articleTab !== active.id) {
        onSelectArticle(btn.dataset.articleTab);
      }
    });
  });

  const rail = container.querySelector("#articles-rail");
  const counterEl = container.querySelector("#articles-counter");
  const prevBtn = container.querySelector("[data-rail-prev]");
  const nextBtn = container.querySelector("[data-rail-next]");
  const segs = Array.from(container.querySelectorAll("[data-rail-goto]"));
  const cards = Array.from(container.querySelectorAll(".articles-slide-card"));

  let currentIdx = 0;
  let ignoreScrollUntil = 0;

  // Strictly deterministic state machine: buttons NEVER depend on unloaded image widths or scrollWidth!
  function setActiveIndex(idx, shouldScroll = true) {
    currentIdx = Math.max(0, Math.min(total - 1, idx));

    if (counterEl) counterEl.textContent = `${currentIdx + 1} / ${total}`;
    if (prevBtn) prevBtn.disabled = currentIdx <= 0;
    if (nextBtn) nextBtn.disabled = currentIdx >= total - 1;

    segs.forEach((seg, i) => {
      seg.classList.toggle("is-active", i === currentIdx);
    });
    cards.forEach((card, i) => {
      card.classList.toggle("is-current", i === currentIdx);
    });

    if (shouldScroll && rail && cards[currentIdx]) {
      ignoreScrollUntil = Date.now() + 450;
      const card = cards[currentIdx];
      const maxLeft = Math.max(0, rail.scrollWidth - rail.clientWidth);
      const isDesktop = window.innerWidth >= 720;
      // On desktop, center/frame the chosen slide cleanly; on mobile, snap slide to start
      const desiredLeft = isDesktop
        ? card.offsetLeft - rail.offsetLeft - Math.max(0, (rail.clientWidth - card.offsetWidth) * 0.22)
        : card.offsetLeft - rail.offsetLeft;
      rail.scrollTo({
        left: Math.max(0, Math.min(maxLeft, desiredLeft)),
        behavior: "smooth"
      });
    }
  }

  if (prevBtn) {
    prevBtn.addEventListener("click", () => setActiveIndex(currentIdx - 1, true));
  }
  if (nextBtn) {
    nextBtn.addEventListener("click", () => setActiveIndex(currentIdx + 1, true));
  }

  segs.forEach((seg) => {
    seg.addEventListener("click", () => {
      setActiveIndex(Number(seg.dataset.railGoto || 0), true);
    });
  });

  // Sync active index ONLY on manual touch/trackpad/drag scrolling (never fight button clicks)
  if (rail) {
    let scrollTimer = null;
    rail.addEventListener(
      "scroll",
      () => {
        if (Date.now() < ignoreScrollUntil) return;
        window.clearTimeout(scrollTimer);
        scrollTimer = window.setTimeout(() => {
          if (Date.now() < ignoreScrollUntil) return;
          if (rail.scrollWidth <= rail.clientWidth + 16) return;
          const railLeft = rail.scrollLeft;
          let bestIdx = currentIdx;
          let bestDist = Infinity;
          cards.forEach((c, i) => {
            if (c.offsetWidth < 40) return;
            const dist = Math.abs((c.offsetLeft - rail.offsetLeft) - railLeft);
            if (dist < bestDist) {
              bestDist = dist;
              bestIdx = i;
            }
          });
          setActiveIndex(bestIdx, false);
        }, 80);
      },
      { passive: true }
    );

    // Smooth mouse click-and-drag scrolling on desktop
    let isDown = false;
    let dragged = false;
    let startX = 0;
    let startScrollLeft = 0;

    rail.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      isDown = true;
      dragged = false;
      startX = e.clientX;
      startScrollLeft = rail.scrollLeft;
      rail.classList.add("is-dragging");
    });

    rail.addEventListener("pointermove", (e) => {
      if (!isDown) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) dragged = true;
      if (dragged) {
        rail.scrollLeft = startScrollLeft - dx;
      }
    });

    const stopDrag = () => {
      if (!isDown) return;
      isDown = false;
      rail.classList.remove("is-dragging");
      if (dragged) {
        window.setTimeout(() => {
          dragged = false;
        }, 60);
      }
    };

    rail.addEventListener("pointerup", stopDrag);
    rail.addEventListener("pointerleave", stopDrag);
    rail.addEventListener("pointercancel", stopDrag);

    // Clicking a slide selects it & opens clean full-size lightbox zoom
    cards.forEach((card) => {
      card.addEventListener("click", () => {
        if (dragged) return;
        const idx = Number(card.dataset.zoomIdx || 0);
        setActiveIndex(idx, false);
        if (onZoomSlide) onZoomSlide(active, idx, card);
      });
    });
  }
}

export function renderArticleLightbox({ overlay, article, slideIndex, onClose }) {
  if (!overlay) return;
  if (!article || !Array.isArray(article.slides) || !article.slides.length) {
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    overlay.innerHTML = "";
    return;
  }

  const slides = article.slides;
  const total = slides.length;
  let current = Math.max(0, Math.min(total - 1, Number(slideIndex) || 0));

  overlay.innerHTML = `
    <div class="lightbox-frame" role="dialog" aria-modal="true" aria-label="${escapeHtml(article.title)}">
      <div class="lightbox-topbar">
        <span class="lightbox-title">${escapeHtml(article.title)} · <span class="tabular" id="lb-counter">${current + 1} / ${total}</span></span>
        <button type="button" class="sheet-close lightbox-close" data-close-lightbox aria-label="Закрыть просмотр">
          ${icon("x", 20)}
        </button>
      </div>

      <div class="lightbox-body">
        <button
          type="button"
          class="lightbox-nav lightbox-prev"
          data-lb-prev
          aria-label="Предыдущий слайд"
          ${current === 0 ? "disabled" : ""}
        >
          ${icon("chevronLeft", 24)}
        </button>

        <img
          class="lightbox-img"
          id="lb-img"
          src="${escapeHtml(slides[current])}"
          alt="${escapeHtml(article.title)} — слайд ${current + 1} из ${total}"
        />

        <button
          type="button"
          class="lightbox-nav lightbox-next"
          data-lb-next
          aria-label="Следующий слайд"
          ${current >= total - 1 ? "disabled" : ""}
        >
          ${icon("chevronRight", 24)}
        </button>
      </div>
    </div>
  `;

  overlay.classList.add("is-open");
  overlay.setAttribute("aria-hidden", "false");

  const imgEl = overlay.querySelector("#lb-img");
  const counterEl = overlay.querySelector("#lb-counter");
  const prevBtn = overlay.querySelector("[data-lb-prev]");
  const nextBtn = overlay.querySelector("[data-lb-next]");
  const closeBtn = overlay.querySelector("[data-close-lightbox]");

  function goTo(idx) {
    current = Math.max(0, Math.min(total - 1, idx));
    if (imgEl) {
      imgEl.src = slides[current];
      imgEl.alt = `${article.title} — слайд ${current + 1} из ${total}`;
    }
    if (counterEl) counterEl.textContent = `${current + 1} / ${total}`;
    if (prevBtn) prevBtn.disabled = current <= 0;
    if (nextBtn) nextBtn.disabled = current >= total - 1;
  }

  if (prevBtn) prevBtn.addEventListener("click", () => goTo(current - 1));
  if (nextBtn) nextBtn.addEventListener("click", () => goTo(current + 1));
  if (closeBtn) {
    closeBtn.addEventListener("click", onClose);
    closeBtn.focus();
  }

  // Touch swipe inside lightbox
  let touchStartX = 0;
  if (imgEl) {
    imgEl.addEventListener(
      "touchstart",
      (e) => {
        touchStartX = e.changedTouches[0].clientX;
      },
      { passive: true }
    );
    imgEl.addEventListener(
      "touchend",
      (e) => {
        const dx = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) > 40) goTo(current + (dx < 0 ? 1 : -1));
      },
      { passive: true }
    );
  }

  overlay._articleStep = (delta) => goTo(current + delta);
}
