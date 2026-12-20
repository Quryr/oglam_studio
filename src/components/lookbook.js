import { icon } from "./icons.js";
import { escapeHtml, formatPrice } from "../utils/format.js";

export function renderLookbook({ container, items, onOpenItem }) {
  if (!container || !items || !items.length) return;

  container.innerHTML = `
    <div class="lookbook-grid">
      ${items
        .map(
          (item) => `
          <button
            type="button"
            class="lookbook-card"
            data-lookbook-id="${escapeHtml(item.id)}"
            aria-label="Увеличить работу: ${escapeHtml(item.title)}"
          >
            <img
              class="lookbook-img"
              src="${escapeHtml(item.image)}"
              alt="${escapeHtml(item.title)}"
              width="480"
              height="480"
              loading="lazy"
            />
            <span class="lookbook-meta">
              <span class="lookbook-title">${escapeHtml(item.title)}</span>
              <span class="lookbook-price tabular">${formatPrice(item.price)}</span>
            </span>
          </button>
        `
        )
        .join("")}
    </div>
  `;

  container.querySelectorAll("[data-lookbook-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const found = items.find((i) => i.id === btn.dataset.lookbookId);
      if (found) onOpenItem(found, btn);
    });
  });
}

export function renderLookbookSheet({ overlay, item, zones, setItems, onClose, onAddZone }) {
  if (!overlay) return;
  if (!item) {
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    return;
  }

  const matchedZone = (zones || []).find((z) => z.id === item.zoneId);
  const setKey = matchedZone ? `zone-${matchedZone.id}` : `lb-${item.id}`;
  const isAdded = setItems.some((s) => s.id === setKey);

  overlay.innerHTML = `
    <div class="sheet-surface sheet-dark" role="dialog" aria-modal="true" aria-labelledby="lookbook-sheet-title">
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="sheet-header">
        <div>
          <h3 id="lookbook-sheet-title" class="section-title" style="font-size: clamp(1.4rem, 2.6vw, 1.9rem);">
            ${escapeHtml(item.title)}
          </h3>
        </div>
        <button type="button" class="sheet-close" data-close-lookbook aria-label="Закрыть просмотр работы">
          ${icon("x", 20)}
        </button>
      </div>

      <img
        class="sheet-work-img"
        src="${escapeHtml(item.image)}"
        alt="${escapeHtml(item.title)}"
        width="640"
        height="640"
      />

      <p class="section-desc" style="margin-bottom: 16px;">${escapeHtml(item.note)}</p>

      <div class="drawer-total-row">
        <span>Работа мастера (без украшения)</span>
        <strong class="tabular" style="font-size: 1.2rem; color: var(--color-accent);">${formatPrice(item.price)}</strong>
      </div>

      <button type="button" class="btn ${isAdded ? "btn-outline" : "btn-primary"}" style="width: 100%;" data-add-lookbook>
        ${icon(isAdded ? "check" : "plus", 18)}
        <span>${isAdded ? "Прокол уже в моём сете" : "Хочу такой же прокол (в сет)"}</span>
      </button>
    </div>
  `;

  overlay.classList.add("is-open");
  overlay.setAttribute("aria-hidden", "false");

  const closeBtn = overlay.querySelector("[data-close-lookbook]");
  if (closeBtn) {
    closeBtn.addEventListener("click", onClose);
    closeBtn.focus();
  }

  const addBtn = overlay.querySelector("[data-add-lookbook]");
  if (addBtn) {
    addBtn.addEventListener("click", () => {
      onAddZone({
        id: setKey,
        name: matchedZone ? `Прокол: ${matchedZone.name}` : item.title,
        kind: "piercing",
        price: matchedZone ? matchedZone.price : item.price
      });
    });
  }
}
