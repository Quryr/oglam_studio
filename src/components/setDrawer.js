import { SITE_CONFIG } from "../config/site.js";
import { icon } from "./icons.js";
import { escapeHtml, formatPrice, pluralizeRu } from "../utils/format.js";

function kindLabel(kind) {
  if (kind === "jewelry") return "Украшение";
  if (kind === "tattoo") return "Тату для девушек";
  if (kind === "service") return "Сервис и уход";
  return "Прокол";
}

export function buildBookingMessage(setItems, comment) {
  const lines = ["Здравствуйте, Олеся! Хочу записаться в «О.Глэм-студию»:"];
  if (setItems.length > 0) {
    setItems.forEach((item) => {
      lines.push(`- ${item.name} (${formatPrice(item.price)})`);
    });
    const sum = setItems.reduce((acc, i) => acc + (Number(i.price) || 0), 0);
    lines.push(`Ориентир по сету: ${formatPrice(sum)}`);
  } else {
    lines.push("- Нужна консультация и подбор прокола или украшения.");
  }
  const cleanComment = String(comment || "").trim();
  if (cleanComment) {
    lines.push(`Пожелания: ${cleanComment}`);
  }
  lines.push("Подскажите ближайшие свободные окна?");
  return lines.join("\n");
}

export function renderSetBar({ barEl, setItems, onOpenDrawer }) {
  if (!barEl) return;
  if (setItems.length === 0) {
    barEl.classList.remove("is-visible");
    barEl.setAttribute("aria-hidden", "true");
    document.body.classList.remove("has-set-bar");
    return;
  }
  document.body.classList.add("has-set-bar");

  const total = setItems.reduce((acc, i) => acc + (Number(i.price) || 0), 0);
  const countWord = pluralizeRu(setItems.length, "позиция", "позиции", "позиций");

  barEl.innerHTML = `
    <div class="set-bar-info">
      <span class="set-bar-title">Мой сет (${setItems.length} ${countWord})</span>
      <span class="set-bar-sum tabular">Ориентир ${formatPrice(total)}</span>
    </div>
    <button type="button" class="btn btn-primary" style="min-height: 44px; padding-inline: 18px;" data-open-set-drawer>
      ${icon("calendar", 16)}
      <span>Записаться</span>
    </button>
  `;

  barEl.classList.add("is-visible");
  barEl.setAttribute("aria-hidden", "false");

  const btn = barEl.querySelector("[data-open-set-drawer]");
  if (btn) btn.addEventListener("click", () => onOpenDrawer(btn));
}

export function renderBookingDrawer({
  overlay,
  isOpen,
  setItems,
  comment,
  onCommentChange,
  onRemoveItem,
  onClose,
  onNotify
}) {
  if (!overlay) return;
  if (!isOpen) {
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    return;
  }

  const total = setItems.reduce((acc, i) => acc + (Number(i.price) || 0), 0);
  const hasPiercing = setItems.some((i) => i.kind === "piercing");
  const hasJewelry = setItems.some((i) => i.kind === "jewelry");
  const msg = buildBookingMessage(setItems, comment);

  const itemsHtml =
    setItems.length > 0
      ? `<div class="drawer-items">
          ${setItems
            .map(
              (item) => `
              <div class="drawer-item">
                <div>
                  <div class="drawer-item-title">${escapeHtml(item.name)}</div>
                  <div class="drawer-item-kind">${kindLabel(item.kind)}</div>
                </div>
                <span class="tabular" style="font-weight: 500;">${formatPrice(item.price)}</span>
                <button
                  type="button"
                  class="drawer-remove"
                  data-remove-id="${escapeHtml(item.id)}"
                  aria-label="Удалить из сета: ${escapeHtml(item.name)}"
                >
                  ${icon("trash", 16)}
                </button>
              </div>
            `
            )
            .join("")}
        </div>`
      : `<p class="drawer-note">Сет пока пуст. Вы можете записаться на бесплатную консультацию или выбрать прокол и титан на странице.</p>`;

  const jewelryNotice =
    hasPiercing && !hasJewelry
      ? `<p class="drawer-note">Украшение подбирается отдельно на приёме или в витрине выше (базовый титан от 700\u00A0₽).</p>`
      : "";

  overlay.innerHTML = `
    <div class="sheet-surface sheet-dark" role="dialog" aria-modal="true" aria-labelledby="booking-drawer-title">
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="sheet-header">
        <div>
          <h3 id="booking-drawer-title" class="section-title" style="font-size: clamp(1.5rem, 2.8vw, 2rem);">
            Ваш сет и запись
          </h3>
        </div>
        <button type="button" class="sheet-close" data-close-drawer aria-label="Закрыть окно записи">
          ${icon("x", 20)}
        </button>
      </div>

      ${itemsHtml}

      ${
        setItems.length > 0
          ? `<div class="drawer-total-row">
              <span>Ориентир суммы</span>
              <strong class="tabular" style="font-size: 1.25rem; color: var(--color-accent);">${formatPrice(total)}</strong>
            </div>`
          : ""
      }

      ${jewelryNotice}

      <div class="field-group">
        <label class="field-label" for="booking-comment">Удобный день или пожелания (необязательно)</label>
        <textarea
          id="booking-comment"
          name="comment"
          rows="2"
          class="field-input"
          placeholder="Например: будни после 18:00, хочу подобрать кластер на хеликс"
        >${escapeHtml(comment)}</textarea>
      </div>

      <div class="booking-preview" id="booking-preview-text">${escapeHtml(msg)}</div>

      <div class="drawer-actions">
        <button type="button" class="btn btn-primary" data-copy-vk>
          ${icon("copy", 18)}
          <span>Скопировать текст и открыть ВК</span>
        </button>
        <a class="btn btn-outline" href="${escapeHtml(SITE_CONFIG.yclientsVkUrl)}" target="_blank" rel="noopener noreferrer">
          ${icon("calendar", 18)}
          <span>Выбрать окно онлайн (YCLIENTS)</span>
        </a>
        <a class="btn btn-outline" href="${escapeHtml(SITE_CONFIG.telegramUrl)}" target="_blank" rel="noopener noreferrer">
          ${icon("send", 18)}
          <span>Перейти в Telegram-канал</span>
        </a>
      </div>
    </div>
  `;

  overlay.classList.add("is-open");
  overlay.setAttribute("aria-hidden", "false");

  const closeBtn = overlay.querySelector("[data-close-drawer]");
  if (closeBtn) {
    closeBtn.addEventListener("click", onClose);
    closeBtn.focus();
  }

  overlay.querySelectorAll("[data-remove-id]").forEach((btn) => {
    btn.addEventListener("click", () => onRemoveItem(btn.dataset.removeId));
  });

  const commentEl = overlay.querySelector("#booking-comment");
  const previewEl = overlay.querySelector("#booking-preview-text");
  if (commentEl) {
    commentEl.addEventListener("input", (e) => {
      onCommentChange(e.target.value);
      if (previewEl) {
        previewEl.textContent = buildBookingMessage(setItems, e.target.value);
      }
    });
  }

  const copyVkBtn = overlay.querySelector("[data-copy-vk]");
  if (copyVkBtn) {
    copyVkBtn.addEventListener("click", async () => {
      const currentText = buildBookingMessage(setItems, commentEl ? commentEl.value : comment);
      try {
        await navigator.clipboard.writeText(currentText);
        onNotify("Текст заявки скопирован, вставьте его в диалог ВК");
      } catch {
        onNotify("Откройте диалог ВК и вставьте текст заявки из окна выше");
      }
      window.open(SITE_CONFIG.vkMessageUrl, "_blank", "noopener,noreferrer");
    });
  }
}
