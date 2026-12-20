import { icon } from "./icons.js";
import { escapeHtml, formatPrice, pluralizeRu } from "../utils/format.js";

function renderLiveJewelMarkup(jewelType) {
  // Crisp micro-jewelry SVG glyphs rendered on the studio ear photograph when active or added to set
  switch (jewelType) {
    case "cluster":
      return `
        <svg class="ear-jewel-svg is-cluster" viewBox="0 0 40 40" aria-hidden="true">
          <ellipse cx="14" cy="11" rx="2.4" ry="4.4" transform="rotate(-32 14 11)" fill="var(--color-crystal)" stroke="var(--color-titanium-edge)" stroke-width="0.9"/>
          <ellipse cx="20" cy="18" rx="2.6" ry="4.8" transform="rotate(-14 20 18)" fill="var(--color-crystal)" stroke="var(--color-titanium-edge)" stroke-width="0.9"/>
          <ellipse cx="22" cy="26" rx="2.4" ry="4.4" transform="rotate(10 22 26)" fill="var(--color-crystal)" stroke="var(--color-titanium-edge)" stroke-width="0.9"/>
          <circle cx="17.5" cy="14.5" r="1.4" fill="var(--color-titanium)"/>
          <circle cx="21" cy="22" r="1.4" fill="var(--color-titanium)"/>
        </svg>
      `;
    case "conchCluster":
      return `
        <svg class="ear-jewel-svg is-conch" viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="4.2" fill="var(--color-crystal)" stroke="var(--color-titanium-edge)" stroke-width="1"/>
          <circle cx="13" cy="12" r="2.7" fill="var(--color-crystal)" stroke="var(--color-titanium-edge)" stroke-width="0.9"/>
          <circle cx="22" cy="24" r="2.7" fill="var(--color-crystal)" stroke="var(--color-titanium-edge)" stroke-width="0.9"/>
          <circle cx="18" cy="18" r="1.5" fill="var(--color-titanium)"/>
        </svg>
      `;
    case "hoop":
      return `
        <svg class="ear-jewel-svg is-hoop" viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="9.5" fill="none" stroke="var(--color-titanium)" stroke-width="2.4"/>
          <circle cx="18" cy="18" r="9.5" fill="none" stroke="var(--color-titanium-edge)" stroke-width="0.6"/>
          <circle cx="25" cy="23" r="1.9" fill="var(--color-crystal)"/>
          <circle cx="27" cy="19" r="2.2" fill="var(--color-crystal)"/>
          <circle cx="25" cy="14" r="1.8" fill="var(--color-crystal)"/>
        </svg>
      `;
    case "rook":
      return `
        <svg class="ear-jewel-svg is-rook" viewBox="0 0 32 32" aria-hidden="true">
          <path d="M16 7 C13 13, 13 19, 16 25" fill="none" stroke="var(--color-titanium)" stroke-width="2.2" stroke-linecap="round"/>
          <circle cx="16" cy="7" r="3" fill="var(--color-crystal)" stroke="var(--color-titanium-edge)" stroke-width="0.9"/>
          <circle cx="16" cy="25" r="2.8" fill="var(--color-crystal)" stroke="var(--color-titanium-edge)" stroke-width="0.9"/>
        </svg>
      `;
    case "barbell":
      // Rendered as full-canvas percentage overlay for exact rim-to-rim anatomical fit
      return "";
    case "crescent":
      return `
        <svg class="ear-jewel-svg is-crescent" viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="10" r="3.2" fill="var(--color-crystal)" stroke="var(--color-titanium-edge)" stroke-width="0.9"/>
          <path d="M21.5 16.5 A6.5 6.5 0 1 0 21.5 28.5 A5.1 5.1 0 1 1 21.5 16.5 Z" fill="var(--color-titanium)" stroke="var(--color-titanium-edge)" stroke-width="0.8"/>
          <circle cx="20" cy="22.5" r="1.4" fill="var(--color-crystal)"/>
        </svg>
      `;
    default:
      return `
        <svg class="ear-jewel-svg is-stud" viewBox="0 0 28 28" aria-hidden="true">
          <circle cx="14" cy="14" r="4.4" fill="var(--color-crystal)" stroke="var(--color-titanium-edge)" stroke-width="1"/>
          <circle cx="12.8" cy="12.8" r="1.4" fill="var(--color-titanium)"/>
        </svg>
      `;
  }
}

export function renderEarMap({
  container,
  zones,
  presets,
  catalogItems,
  activeZoneId,
  activePresetId,
  setItems,
  onSelectZone,
  onToggleSet,
  onApplyPreset,
  onClearEarZones,
  onFilterJewelry
}) {
  if (!container || !zones.length) return;
  const active = zones.find((z) => z.id === activeZoneId) || zones[0];
  const itemKey = `zone-${active.id}`;
  const isAdded = setItems.some((item) => item.id === itemKey);
  const selectedZoneIds = new Set(
    setItems.filter((item) => item.id.startsWith("zone-")).map((item) => item.id.replace("zone-", ""))
  );

  const presetsHtml = (presets || [])
    .map((preset) => {
      const zSum = preset.zoneIds.reduce((acc, zid) => {
        const z = zones.find((x) => x.id === zid);
        return acc + (z ? z.price : 0);
      }, 0);
      const cSum = preset.catalogIds.reduce((acc, cid) => {
        const c = (catalogItems || []).find((x) => x.id === cid);
        return acc + (c ? c.price : 0);
      }, 0);
      const total = zSum + cSum;
      const isCurrent = activePresetId === preset.id;
      return `
        <button
          type="button"
          class="preset-card ${isCurrent ? "is-active" : ""}"
          data-preset-id="${escapeHtml(preset.id)}"
          aria-pressed="${isCurrent ? "true" : "false"}"
        >
          <span class="preset-top">
            <span class="preset-name">${escapeHtml(preset.title)}</span>
            <span class="preset-price tabular">${formatPrice(total)}</span>
          </span>
          <span class="preset-sub">${escapeHtml(preset.subtitle)}</span>
        </button>
      `;
    })
    .join("");

  const showIndustrialBar = active.id === "industrial" || selectedZoneIds.has("industrial");
  const industrialOverlayHtml = showIndustrialBar
    ? `
      <svg class="ear-industrial-overlay" viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <linearGradient id="indBarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#f2f4f8" />
            <stop offset="50%" stop-color="#b8c0cc" />
            <stop offset="100%" stop-color="#8b94a3" />
          </linearGradient>
        </defs>
        <!-- Real rim-to-rim diagonal industrial barbell piercing upper-front helix to outer helix -->
        <line x1="40.5" y1="22.5" x2="75.5" y2="43.5" stroke="#181316" stroke-width="2.2" stroke-linecap="round" opacity="0.45" />
        <line x1="40.5" y1="22.5" x2="75.5" y2="43.5" stroke="url(#indBarGrad)" stroke-width="1.35" stroke-linecap="round" />
        <line x1="40.5" y1="22.1" x2="75.5" y2="43.1" stroke="#ffffff" stroke-width="0.35" stroke-linecap="round" opacity="0.75" />
        <!-- Entry ball on upper-front helix rim -->
        <circle cx="39.5" cy="21.9" r="2.1" fill="url(#indBarGrad)" stroke="#4c5360" stroke-width="0.4" />
        <circle cx="38.9" cy="21.3" r="0.65" fill="#ffffff" opacity="0.9" />
        <!-- Exit ball on outer helix rim -->
        <circle cx="76.5" cy="44.1" r="2.1" fill="url(#indBarGrad)" stroke="#4c5360" stroke-width="0.4" />
        <circle cx="75.9" cy="43.5" r="0.65" fill="#ffffff" opacity="0.9" />
      </svg>
    `
    : "";

  const pinsHtml = zones
    .map((zone) => {
      const isActive = zone.id === active.id;
      const inSet = selectedZoneIds.has(zone.id);
      const showJewel = isActive || inSet;
      const isIndHiddenCore = zone.jewelType === "barbell" && showIndustrialBar;
      return `
        <button
          type="button"
          class="ear-pin ${isActive ? "is-active" : ""} ${inSet ? "is-in-set" : ""}"
          style="left: ${zone.x}%; top: ${zone.y}%;"
          data-zone-id="${escapeHtml(zone.id)}"
          aria-pressed="${isActive ? "true" : "false"}"
          aria-label="Примерить зону ${escapeHtml(zone.name)}, ${formatPrice(zone.price)}${inSet ? ", добавлено в сет" : ""}"
        >
          ${isIndHiddenCore ? "" : showJewel ? renderLiveJewelMarkup(zone.jewelType) : '<span class="ear-pin-core" aria-hidden="true"></span>'}
        </button>
      `;
    })
    .join("");

  const chipsHtml = zones
    .map((zone) => {
      const isActive = zone.id === active.id;
      const inSet = selectedZoneIds.has(zone.id);
      return `
        <button
          type="button"
          class="zone-chip ${isActive ? "is-active" : ""} ${inSet ? "is-in-set" : ""}"
          data-zone-id="${escapeHtml(zone.id)}"
          aria-pressed="${isActive ? "true" : "false"}"
        >
          ${inSet ? icon("check", 14) : ""}
          <span>${escapeHtml(zone.shortName)}</span>
        </button>
      `;
    })
    .join("");

  const onEarCount = selectedZoneIds.size;
  const onEarText =
    onEarCount > 0
      ? `На ухе: ${onEarCount} ${pluralizeRu(onEarCount, "прокол", "прокола", "проколов")}`
      : `Примерка: ${active.shortName}`;

  container.innerHTML = `
    <div class="presets-strip" role="group" aria-label="Готовые сеты проколов и украшений">
      ${presetsHtml}
    </div>

    <div class="ear-map-layout">
      <div class="ear-stage-panel">
        <div class="ear-canvas-wrap" role="group" aria-label="Интерактивная примерочная проколов уха">
          <img
            class="ear-canvas-photo"
            src="./public/images/ear-canvas-clean.jpg"
            alt="Студийная модель уха для примерки проколов и титановых украшений"
            width="960"
            height="960"
          />
          ${industrialOverlayHtml}
          ${pinsHtml}
          <div class="ear-canvas-hud">
            <span class="ear-pin-label tabular">${escapeHtml(onEarText)}</span>
            ${
              onEarCount > 0
                ? `<button type="button" class="ear-clear-btn" data-clear-ear>Очистить ухо</button>`
                : ""
            }
          </div>
        </div>
        <div class="ear-zone-chips" role="group" aria-label="Список зон прокола уха">
          ${chipsHtml}
        </div>
      </div>

      <article class="zone-detail" aria-live="polite">
        <div class="zone-detail-top">
          <img
            class="zone-thumb"
            src="${escapeHtml(active.photo)}"
            alt="${escapeHtml(active.photoAlt)}"
            width="108"
            height="108"
            loading="lazy"
          />
          <div>
            <h3 class="zone-title">${escapeHtml(active.name)}</h3>
            <div class="zone-price-row">
              <span class="zone-price tabular">${formatPrice(active.price)}</span>
              <span class="zone-duration">Работа мастера, 30 минут</span>
            </div>
          </div>
        </div>

        <div class="zone-detail-body">
          <dl class="zone-dl">
            <div class="zone-dl-row">
              <dt>Анатомия и особенности</dt>
              <dd>${escapeHtml(active.anatomy || "Место и украшение подбираются индивидуально по анатомическим особенностям перед процедурой — не все проколы подходят по анатомии.")}</dd>
            </div>
            <div class="zone-dl-row">
              <dt>Подходящие украшения</dt>
              <dd>${escapeHtml(active.jewelryHint)}</dd>
            </div>
            <div class="zone-dl-row">
              <dt>Посадка и заживление</dt>
              <dd>${escapeHtml(active.healing)}</dd>
            </div>
            <div class="zone-dl-row">
              <dt>Условие прайса</dt>
              <dd>Цена указана без украшения. Базовый титан ASTM F-136 от 700\u00A0₽, консультация и оценка анатомии бесплатно.</dd>
            </div>
          </dl>

          <div class="zone-actions">
            <button
              type="button"
              class="btn ${isAdded ? "btn-outline" : "btn-primary"}"
              data-action="toggle-zone"
            >
              ${icon(isAdded ? "check" : "plus", 18)}
              <span>${isAdded ? "Убрать из сета" : "Добавить на ухо и в сет"}</span>
            </button>
            <button
              type="button"
              class="btn btn-outline"
              data-action="filter-jewelry"
            >
              ${icon("filter", 18)}
              <span>Украшения для зоны</span>
            </button>
          </div>
        </div>
      </article>
    </div>
  `;

  container.querySelectorAll("[data-zone-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      onSelectZone(btn.dataset.zoneId);
    });
  });

  container.querySelectorAll("[data-preset-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      onApplyPreset(btn.dataset.presetId);
    });
  });

  const clearBtn = container.querySelector("[data-clear-ear]");
  if (clearBtn) {
    clearBtn.addEventListener("click", onClearEarZones);
  }

  const toggleBtn = container.querySelector('[data-action="toggle-zone"]');
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      onToggleSet({
        id: itemKey,
        name: `Прокол: ${active.name}`,
        kind: "piercing",
        price: active.price
      });
    });
  }

  const filterBtn = container.querySelector('[data-action="filter-jewelry"]');
  if (filterBtn) {
    filterBtn.addEventListener("click", () => {
      onFilterJewelry(active.id);
    });
  }
}
