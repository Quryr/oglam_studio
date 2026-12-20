import { icon } from "./icons.js";
import { escapeHtml, formatPrice } from "../utils/format.js";

export function renderPriceList({ container, categories, activeTabId, setItems, onSelectTab, onToggleSet }) {
  if (!container || !categories.length) return;
  const activeCat = categories.find((c) => c.id === activeTabId) || categories[0];

  const tabsHtml = categories
    .map((cat) => {
      const selected = cat.id === activeCat.id;
      return `
        <button
          type="button"
          role="tab"
          class="tab-btn"
          aria-selected="${selected ? "true" : "false"}"
          data-tab-id="${escapeHtml(cat.id)}"
        >
          ${escapeHtml(cat.label)}
        </button>
      `;
    })
    .join("");

  const rowsHtml = activeCat.items
    .map((srv) => {
      const isAdded = setItems.some((s) => s.id === srv.id);
      return `
        <div class="price-row">
          <div class="price-row-main">
            <div class="price-row-name">${escapeHtml(srv.name)}</div>
            <div class="price-row-note">${escapeHtml(srv.note)}</div>
            ${srv.anatomy ? `<div class="price-row-anatomy">${escapeHtml(srv.anatomy)}</div>` : ""}
          </div>
          <div class="price-row-val tabular">${formatPrice(srv.price)}</div>
          <button
            type="button"
            class="row-add-btn ${isAdded ? "is-added" : ""}"
            data-srv-id="${escapeHtml(srv.id)}"
            aria-pressed="${isAdded ? "true" : "false"}"
            aria-label="${isAdded ? "Убрать из сета" : "Добавить в сет"}: ${escapeHtml(srv.name)}"
          >
            ${icon(isAdded ? "check" : "plus", 18)}
          </button>
        </div>
      `;
    })
    .join("");

  container.innerHTML = `
    <div class="tabs-row" role="tablist" aria-label="Категории прайс-листа">
      ${tabsHtml}
    </div>
    <div class="price-list" role="tabpanel">
      ${rowsHtml}
    </div>
  `;

  container.querySelectorAll("[data-tab-id]").forEach((btn) => {
    btn.addEventListener("click", () => onSelectTab(btn.dataset.tabId));
  });

  container.querySelectorAll("[data-srv-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const found = activeCat.items.find((i) => i.id === btn.dataset.srvId);
      if (found) {
        onToggleSet({
          id: found.id,
          name: found.name,
          kind: activeCat.id === "service-care" ? "service" : "piercing",
          price: found.price
        });
      }
    });
  });
}
