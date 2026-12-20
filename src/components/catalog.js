import { icon } from "./icons.js";
import { escapeHtml, formatPrice, pluralizeRu } from "../utils/format.js";

const ZONE_FILTERS = [
  { id: "all", label: "Все позиции" },
  { id: "helix", label: "Хеликс" },
  { id: "conch", label: "Конч" },
  { id: "lobe", label: "Мочка" },
  { id: "tragus", label: "Трагус" },
  { id: "daith", label: "Дейс" },
  { id: "rook", label: "Руук" },
  { id: "industrial", label: "Индастриал" },
  { id: "navel", label: "Пупок" }
];

const ZONE_LABELS = Object.fromEntries(ZONE_FILTERS.map((z) => [z.id, z.label]));

function statusLabel(status) {
  if (status === "last_one") return { text: "Последний экземпляр", cls: "is-last", ico: "sparkles" };
  if (status === "on_order") return { text: "Под заказ", cls: "is-last", ico: "clock" };
  return { text: "В наличии", cls: "", ico: "check" };
}

export function renderCatalog({
  container,
  items,
  zones,
  activeFilter,
  setItems,
  vkMarketUrl,
  totalVkItems,
  onSelectFilter,
  onOpenProduct,
  onToggleSet
}) {
  if (!container) return;

  const filtered =
    activeFilter === "all"
      ? items
      : items.filter((item) => Array.isArray(item.zones) && item.zones.includes(activeFilter));

  const matchedZone =
    activeFilter !== "all" ? (zones || []).find((z) => z.id === activeFilter) : null;

  const filterChips = ZONE_FILTERS.map((f) => {
    const active = f.id === activeFilter;
    const count =
      f.id === "all"
        ? items.length
        : items.filter((it) => Array.isArray(it.zones) && it.zones.includes(f.id)).length;
    return `
      <button
        type="button"
        class="filter-chip ${active ? "is-active" : ""}"
        data-filter-id="${escapeHtml(f.id)}"
        aria-pressed="${active ? "true" : "false"}"
      >
        <span>${escapeHtml(f.label)}</span>
        <span class="chip-count tabular">${count}</span>
      </button>
    `;
  }).join("");

  const countWord = pluralizeRu(filtered.length, "украшение", "украшения", "украшений");
  const filterStatusText =
    activeFilter === "all"
      ? `Показано ${filtered.length} ${countWord} из базовой подборки`
      : `Подобрано для зоны «${ZONE_LABELS[activeFilter] || activeFilter}»: ${filtered.length} ${countWord}`;

  const gridHtml =
    filtered.length > 0
      ? `<div class="catalog-grid">
          ${filtered
            .map((item) => {
              const st = statusLabel(item.status);
              const setKey = `jew-${item.id}`;
              const isAdded = setItems.some((s) => s.id === setKey);
              const comboLine =
                matchedZone && item.price
                  ? `<span class="product-combo tabular">С проколом «${escapeHtml(matchedZone.shortName)}»: ${formatPrice(item.price + matchedZone.price)}</span>`
                  : "";
              return `
                <article class="product-card">
                  <button
                    type="button"
                    class="product-trigger"
                    data-open-product="${escapeHtml(item.id)}"
                    aria-label="Открыть подробности: ${escapeHtml(item.name)}"
                  >
                    <div class="product-media">
                      <img
                        class="product-img"
                        src="${escapeHtml(item.image)}"
                        alt="${escapeHtml(item.name)}"
                        width="480"
                        height="480"
                        loading="lazy"
                      />
                    </div>
                    <div class="product-body">
                      <span class="stock-tag ${st.cls}">
                        ${icon(st.ico, 14)}
                        <span>${st.text}</span>
                      </span>
                      <h3 class="product-name">${escapeHtml(item.name)}</h3>
                      <p class="product-mat">${escapeHtml(item.material)}</p>
                      ${comboLine}
                    </div>
                  </button>
                  <div class="product-foot">
                    <span class="product-price tabular">${formatPrice(item.price)}</span>
                    <button
                      type="button"
                      class="product-add-btn ${isAdded ? "is-added" : ""}"
                      data-toggle-product="${escapeHtml(item.id)}"
                      aria-pressed="${isAdded ? "true" : "false"}"
                      aria-label="${isAdded ? "Убрать из сета" : "Добавить в сет"}: ${escapeHtml(item.name)}"
                    >
                      ${icon(isAdded ? "check" : "plus", 16)}
                    </button>
                  </div>
                </article>
              `;
            })
            .join("")}
        </div>`
      : `<div class="catalog-empty">
          <p class="product-name">По выбранной зоне в подборке пока нет позиций.</p>
          <p class="product-mat">В полном каталоге студии ВКонтакте более ${totalVkItems} украшений, либо сбросьте фильтр.</p>
          <button type="button" class="btn btn-paper-outline" data-reset-filter>Показать все украшения</button>
        </div>`;

  container.innerHTML = `
    <div class="material-compare">
      <div class="material-col">
        <span class="material-head">Имплантационный титан ASTM F-136 и ниобий</span>
        <p class="product-mat">Без никеля, с зеркальной полировкой и внутренней резьбой: не окисляются и не травмируют свежий канал.</p>
      </div>
      <div class="material-col">
        <span class="material-head">Почему не «медицинская сталь»</span>
        <p class="product-mat">Сталь содержит никель, который часто вызывает раздражение и затягивает заживление хряща, поэтому в студии её не ставим.</p>
      </div>
    </div>

    <div class="catalog-toolbar">
      <div class="filter-strip" role="group" aria-label="Фильтр украшений по зоне прокола">
        ${filterChips}
      </div>
      <div class="catalog-status-line">
        <span role="status">${escapeHtml(filterStatusText)}</span>
        ${
          activeFilter !== "all"
            ? `<button type="button" class="filter-chip" data-reset-filter>Сбросить фильтр</button>`
            : ""
        }
      </div>
    </div>

    ${gridHtml}

    <div class="catalog-footer-note">
      <p class="product-mat">
        Полная витрина студии насчитывает ${totalVkItems} позиций: титан ASTM F-136, кобальт-хром и авторский ниобий.
      </p>
      <a class="btn btn-paper-outline" href="${escapeHtml(vkMarketUrl)}" target="_blank" rel="noopener noreferrer">
        <span>Открыть все ${totalVkItems} товаров в ВК</span>
        ${icon("external", 16)}
      </a>
    </div>
  `;

  container.querySelectorAll("[data-filter-id]").forEach((btn) => {
    btn.addEventListener("click", () => onSelectFilter(btn.dataset.filterId));
  });

  container.querySelectorAll("[data-reset-filter]").forEach((btn) => {
    btn.addEventListener("click", () => onSelectFilter("all"));
  });

  container.querySelectorAll("[data-open-product]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const found = items.find((i) => i.id === btn.dataset.openProduct);
      if (found) onOpenProduct(found, btn);
    });
  });

  container.querySelectorAll("[data-toggle-product]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const found = items.find((i) => i.id === btn.dataset.toggleProduct);
      if (found) {
        onToggleSet({
          id: `jew-${found.id}`,
          name: found.name,
          kind: "jewelry",
          price: found.price
        });
      }
    });
  });
}

export function renderProductSheet({ overlay, item, setItems, onClose, onToggleSet }) {
  if (!overlay) return;
  if (!item) {
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    return;
  }

  const st = statusLabel(item.status);
  const setKey = `jew-${item.id}`;
  const isAdded = setItems.some((s) => s.id === setKey);
  const zonesHuman = (item.zones || []).map((z) => ZONE_LABELS[z] || z).join(", ");

  overlay.innerHTML = `
    <div class="sheet-surface sheet-paper" role="dialog" aria-modal="true" aria-labelledby="sheet-product-title">
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="sheet-header">
        <div>
          <span class="stock-tag ${st.cls}">
            ${icon(st.ico, 14)}
            <span>${st.text}</span>
          </span>
          <h3 id="sheet-product-title" class="section-title" style="font-size: clamp(1.5rem, 2.8vw, 2rem); margin-top: 4px;">
            ${escapeHtml(item.name)}
          </h3>
        </div>
        <button type="button" class="sheet-close" data-close-sheet aria-label="Закрыть карточку украшения">
          ${icon("x", 20)}
        </button>
      </div>

      <img
        class="sheet-product-img"
        src="${escapeHtml(item.image)}"
        alt="${escapeHtml(item.name)}"
        width="600"
        height="450"
      />

      <p class="section-desc" style="margin-bottom: 12px;">${escapeHtml(item.description)}</p>

      <dl class="sheet-specs">
        <div class="sheet-spec-row">
          <dt>Стоимость</dt>
          <dd class="tabular">${formatPrice(item.price)}</dd>
        </div>
        <div class="sheet-spec-row">
          <dt>Материал</dt>
          <dd>${escapeHtml(item.material)}</dd>
        </div>
        <div class="sheet-spec-row">
          <dt>Параметры</dt>
          <dd>${escapeHtml(item.specs)}</dd>
        </div>
        <div class="sheet-spec-row">
          <dt>Подходит для зон</dt>
          <dd>${escapeHtml(zonesHuman || "Уточняется на приёме")}</dd>
        </div>
      </dl>

      <button type="button" class="btn ${isAdded ? "btn-paper-outline" : "btn-paper-primary"}" style="width: 100%;" data-sheet-add>
        ${icon(isAdded ? "check" : "plus", 18)}
        <span>${isAdded ? "Убрать из моего сета" : `Добавить в сет (${formatPrice(item.price)})`}</span>
      </button>
    </div>
  `;

  overlay.classList.add("is-open");
  overlay.setAttribute("aria-hidden", "false");

  const closeBtn = overlay.querySelector("[data-close-sheet]");
  if (closeBtn) {
    closeBtn.addEventListener("click", onClose);
    closeBtn.focus();
  }

  const addBtn = overlay.querySelector("[data-sheet-add]");
  if (addBtn) {
    addBtn.addEventListener("click", () => {
      onToggleSet({
        id: setKey,
        name: item.name,
        kind: "jewelry",
        price: item.price
      });
    });
  }
}
