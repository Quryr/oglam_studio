import { SITE_CONFIG } from "./config/site.js";
import { loadContentData, loadPricesData, loadCatalogData } from "./services/catalogLoader.js";
import { escapeHtml } from "./utils/format.js";
import { renderEarMap } from "./components/earMap.js";
import { renderLookbook, renderLookbookSheet } from "./components/lookbook.js";
import { renderArticles, renderArticleLightbox } from "./components/articles.js?v=3";
import { renderCatalog, renderProductSheet } from "./components/catalog.js";
import { renderPriceList } from "./components/priceList.js";
import { renderSetBar, renderBookingDrawer } from "./components/setDrawer.js";

document.documentElement.classList.add("js");

const STORAGE_KEY = "oglam_my_set_v2";

const HERO_SLIDES = {
  helix: {
    src: "./public/images/piercing-helix-clean.jpg",
    alt: "Прокол хеликс с титановым кластером из пяти кристаллов, работа Олеси Гладких",
    caption: "Хеликс, работа студии",
    price: "2 100\u00A0₽ + титан от 700\u00A0₽"
  },
  conch: {
    src: "./public/images/piercing-conch-2.jpg",
    alt: "Прокол конч и хеликс с титановыми дугами из кристаллов, работа Олеси Гладких",
    caption: "Конч и хеликс, работа студии",
    price: "2 100\u00A0₽ + титан от 700\u00A0₽"
  },
  rook: {
    src: "./public/images/piercing-rook-helix.jpg",
    alt: "Прокол руук с титановым микробананом и верхний хеликс, работа Олеси Гладких",
    caption: "Руук и хеликс, работа студии",
    price: "2 100\u00A0₽ + титан от 700\u00A0₽"
  }
};

function loadSavedSet() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSet(items) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota / private mode
  }
}

const state = {
  content: null,
  prices: null,
  catalog: null,
  activeZoneId: "helix",
  activePresetId: null,
  activeCatalogFilter: "all",
  activePriceTab: "ears",
  activeArticleId: "downsize",
  setItems: loadSavedSet(),
  openProduct: null,
  openLookbook: null,
  openArticle: null,
  openArticleSlideIndex: 0,
  isDrawerOpen: false,
  comment: "",
  lastFocusedEl: null,
  toastTimer: null
};

const els = {
  earMapRoot: document.getElementById("ear-map-root"),
  lookbookRoot: document.getElementById("lookbook-root"),
  catalogRoot: document.getElementById("catalog-root"),
  priceListRoot: document.getElementById("price-list-root"),
  articlesRoot: document.getElementById("articles-root"),
  setBar: document.getElementById("set-bar"),
  productSheetOverlay: document.getElementById("product-sheet-overlay"),
  lookbookSheetOverlay: document.getElementById("lookbook-sheet-overlay"),
  articleSheetOverlay: document.getElementById("article-sheet-overlay"),
  bookingDrawerOverlay: document.getElementById("booking-drawer-overlay"),
  toastPill: document.getElementById("toast-pill"),
  headerBookingBtn: document.getElementById("header-booking-btn"),
  menuToggle: document.getElementById("menu-toggle"),
  mobileNav: document.getElementById("mobile-nav-panel")
};

function notify(message) {
  if (!els.toastPill) return;
  els.toastPill.textContent = message;
  els.toastPill.classList.add("is-open");
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => {
    els.toastPill.classList.remove("is-open");
  }, 3200);
}

function updateHeaderButton() {
  if (!els.headerBookingBtn) return;
  els.headerBookingBtn.textContent =
    state.setItems.length > 0 ? `Мой сет (${state.setItems.length})` : "Записаться";
}

function toggleSetItem(item) {
  const exists = state.setItems.some((i) => i.id === item.id);
  if (exists) {
    state.setItems = state.setItems.filter((i) => i.id !== item.id);
  } else {
    state.setItems = [...state.setItems, item];
  }
  state.activePresetId = null;
  saveSet(state.setItems);
  renderAll();
}

function applyPreset(presetId) {
  if (!state.prices || !state.catalog) return;
  const preset = (state.prices.curatedSets || []).find((p) => p.id === presetId);
  if (!preset) return;

  if (state.activePresetId === presetId) {
    // Clicking active preset toggles it off cleanly
    state.setItems = [];
    state.activePresetId = null;
    saveSet(state.setItems);
    renderAll();
    return;
  }

  const nextItems = [];
  preset.zoneIds.forEach((zid) => {
    const z = state.prices.earZones.find((x) => x.id === zid);
    if (z) {
      nextItems.push({
        id: `zone-${z.id}`,
        name: `Прокол: ${z.name}`,
        kind: "piercing",
        price: z.price
      });
    }
  });
  preset.catalogIds.forEach((cid) => {
    const c = state.catalog.items.find((x) => x.id === cid);
    if (c) {
      nextItems.push({
        id: `jew-${c.id}`,
        name: c.name,
        kind: "jewelry",
        price: c.price
      });
    }
  });

  state.setItems = nextItems;
  state.activePresetId = preset.id;
  state.activeZoneId = preset.focusZone || preset.zoneIds[0] || "helix";
  saveSet(state.setItems);
  renderAll();
}

function clearEarZones() {
  state.setItems = state.setItems.filter((item) => !item.id.startsWith("zone-"));
  state.activePresetId = null;
  saveSet(state.setItems);
  renderAll();
}

function openDrawer(triggerEl) {
  state.lastFocusedEl = triggerEl || document.activeElement;
  state.isDrawerOpen = true;
  state.openProduct = null;
  state.openLookbook = null;
  state.openArticle = null;
  renderOverlays();
}

function closeOverlays() {
  state.openProduct = null;
  state.openLookbook = null;
  state.openArticle = null;
  state.isDrawerOpen = false;
  renderOverlays();
  if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === "function") {
    state.lastFocusedEl.focus();
  }
}

function renderOverlays() {
  renderProductSheet({
    overlay: els.productSheetOverlay,
    item: state.openProduct,
    setItems: state.setItems,
    onClose: closeOverlays,
    onToggleSet: toggleSetItem
  });

  renderLookbookSheet({
    overlay: els.lookbookSheetOverlay,
    item: state.openLookbook,
    zones: state.prices ? state.prices.earZones : [],
    setItems: state.setItems,
    onClose: closeOverlays,
    onAddZone: toggleSetItem
  });

  renderArticleLightbox({
    overlay: els.articleSheetOverlay,
    article: state.openArticle,
    slideIndex: state.openArticleSlideIndex,
    onClose: closeOverlays
  });

  renderBookingDrawer({
    overlay: els.bookingDrawerOverlay,
    isOpen: state.isDrawerOpen,
    setItems: state.setItems,
    comment: state.comment,
    onCommentChange: (val) => {
      state.comment = val;
    },
    onRemoveItem: (id) => {
      state.setItems = state.setItems.filter((i) => i.id !== id);
      state.activePresetId = null;
      saveSet(state.setItems);
      renderAll();
    },
    onClose: closeOverlays,
    onNotify: notify
  });
}

function renderAll() {
  updateHeaderButton();

  if (state.prices) {
    renderEarMap({
      container: els.earMapRoot,
      zones: state.prices.earZones,
      presets: state.prices.curatedSets,
      catalogItems: state.catalog ? state.catalog.items : [],
      activeZoneId: state.activeZoneId,
      activePresetId: state.activePresetId,
      setItems: state.setItems,
      onSelectZone: (zoneId) => {
        state.activeZoneId = zoneId;
        renderAll();
      },
      onToggleSet: toggleSetItem,
      onApplyPreset: applyPreset,
      onClearEarZones: clearEarZones,
      onFilterJewelry: (zoneId) => {
        state.activeCatalogFilter = zoneId;
        renderAll();
        const target = document.getElementById("catalog");
        if (target) target.scrollIntoView({ behavior: "smooth" });
      }
    });

    renderLookbook({
      container: els.lookbookRoot,
      items: state.prices.lookbook,
      onOpenItem: (item, triggerEl) => {
        state.lastFocusedEl = triggerEl;
        state.openLookbook = item;
        state.openProduct = null;
        state.isDrawerOpen = false;
        renderOverlays();
      }
    });

    renderPriceList({
      container: els.priceListRoot,
      categories: state.prices.categories,
      activeTabId: state.activePriceTab,
      setItems: state.setItems,
      onSelectTab: (tabId) => {
        state.activePriceTab = tabId;
        renderAll();
      },
      onToggleSet: toggleSetItem
    });
  }

  if (state.catalog) {
    renderCatalog({
      container: els.catalogRoot,
      items: state.catalog.items,
      zones: state.prices ? state.prices.earZones : [],
      activeFilter: state.activeCatalogFilter,
      setItems: state.setItems,
      vkMarketUrl: state.catalog.catalogMeta.vkMarketUrl,
      totalVkItems: state.catalog.catalogMeta.totalVkItems,
      onSelectFilter: (filterId) => {
        state.activeCatalogFilter = filterId;
        renderAll();
      },
      onOpenProduct: (item, triggerEl) => {
        state.lastFocusedEl = triggerEl;
        state.openProduct = item;
        state.openLookbook = null;
        state.isDrawerOpen = false;
        renderOverlays();
      },
      onToggleSet: toggleSetItem
    });
  }

  if (state.content && state.content.articles && els.articlesRoot) {
    renderArticles({
      container: els.articlesRoot,
      items: state.content.articles.items,
      activeArticleId: state.activeArticleId,
      onSelectArticle: (articleId) => {
        state.activeArticleId = articleId;
        renderAll();
      },
      onZoomSlide: (article, slideIdx, triggerEl) => {
        state.lastFocusedEl = triggerEl;
        state.openArticle = article;
        state.openArticleSlideIndex = slideIdx;
        state.openProduct = null;
        state.openLookbook = null;
        state.isDrawerOpen = false;
        renderOverlays();
      }
    });
  }

  renderSetBar({
    barEl: els.setBar,
    setItems: state.setItems,
    onOpenDrawer: openDrawer
  });

  renderOverlays();
}

function wireHeroSwitcher() {
  const imgEl = document.getElementById("hero-main-photo");
  const capEl = document.getElementById("hero-caption-text");
  const priceEl = document.getElementById("hero-caption-price");
  const buttons = document.querySelectorAll("[data-hero-slide]");
  if (!imgEl || !buttons.length) return;

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.heroSlide;
      const slide = HERO_SLIDES[key];
      if (!slide) return;
      buttons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      imgEl.src = slide.src;
      imgEl.alt = slide.alt;
      if (capEl) capEl.textContent = slide.caption;
      if (priceEl) priceEl.textContent = slide.price;
    });
  });
}

function wireScrollSpy() {
  const navLinks = Array.from(document.querySelectorAll(".nav-desktop .nav-link"));
  if (!navLinks.length || typeof IntersectionObserver === "undefined") return;

  const sections = navLinks
    .map((link) => {
      const id = (link.getAttribute("href") || "").replace("#", "");
      return { link, el: document.getElementById(id) };
    })
    .filter((entry) => entry.el);

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          navLinks.forEach((l) => l.classList.remove("is-current"));
          const matched = sections.find((s) => s.el === entry.target);
          if (matched) matched.link.classList.add("is-current");
        }
      });
    },
    { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
  );

  sections.forEach((s) => observer.observe(s.el));
}

function wireStaticControls() {
  wireHeroSwitcher();
  wireScrollSpy();

  document.querySelectorAll("[data-open-booking]").forEach((btn) => {
    btn.addEventListener("click", () => openDrawer(btn));
  });

  const tattooConsultBtn = document.getElementById("btn-add-tattoo-consult");
  if (tattooConsultBtn) {
    tattooConsultBtn.addEventListener("click", () => {
      const exists = state.setItems.some((i) => i.id === "tattoo-consult");
      if (!exists) {
        toggleSetItem({
          id: "tattoo-consult",
          name: "Консультация по женскому тату",
          kind: "tattoo",
          price: 0
        });
      }
      openDrawer(tattooConsultBtn);
    });
  }

  if (els.menuToggle && els.mobileNav) {
    const closeNav = () => {
      els.mobileNav.classList.remove("is-open");
      els.mobileNav.setAttribute("aria-hidden", "true");
      els.menuToggle.setAttribute("aria-expanded", "false");
    };

    els.menuToggle.addEventListener("click", () => {
      const open = !els.mobileNav.classList.contains("is-open");
      els.mobileNav.classList.toggle("is-open", open);
      els.mobileNav.setAttribute("aria-hidden", open ? "false" : "true");
      els.menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    els.mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeNav);
    });
  }

  [els.productSheetOverlay, els.lookbookSheetOverlay, els.articleSheetOverlay, els.bookingDrawerOverlay].forEach((ov) => {
    if (!ov) return;
    ov.addEventListener("click", (e) => {
      if (e.target === ov) closeOverlays();
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && (state.openProduct || state.openLookbook || state.openArticle || state.isDrawerOpen)) {
      closeOverlays();
      return;
    }
    if (state.openArticle && els.articleSheetOverlay && typeof els.articleSheetOverlay._articleStep === "function") {
      if (e.key === "ArrowRight") els.articleSheetOverlay._articleStep(1);
      else if (e.key === "ArrowLeft") els.articleSheetOverlay._articleStep(-1);
    }
  });
}

function applySiteContent(content, prices) {
  if (prices && prices.priceNote) {
    const pNote = document.getElementById("price-note-bar");
    if (pNote) pNote.textContent = prices.priceNote;
  }
  if (!content) return;

  if (content.hero) {
    const hTitle = document.getElementById("hero-heading");
    const hLede = document.querySelector(".hero-lede");
    const hAddr = document.getElementById("hero-address-short");
    const hRate = document.getElementById("hero-rating-text");
    if (hTitle && content.hero.title) hTitle.textContent = content.hero.title;
    if (hLede && content.hero.lede) hLede.textContent = content.hero.lede;
    if (hAddr && content.hero.addressShort) hAddr.textContent = content.hero.addressShort;
    if (hRate && content.hero.ratingText) hRate.textContent = content.hero.ratingText;

    if (Array.isArray(content.hero.slides) && content.hero.slides.length) {
      content.hero.slides.forEach((s) => {
        if (s.key && HERO_SLIDES[s.key]) {
          HERO_SLIDES[s.key] = {
            src: s.src || HERO_SLIDES[s.key].src,
            alt: s.alt || HERO_SLIDES[s.key].alt,
            caption: s.caption || HERO_SLIDES[s.key].caption,
            price: s.price || HERO_SLIDES[s.key].price
          };
        }
      });
      const first = HERO_SLIDES.helix;
      const imgEl = document.getElementById("hero-main-photo");
      const capEl = document.getElementById("hero-caption-text");
      const priceEl = document.getElementById("hero-caption-price");
      if (imgEl && first) imgEl.src = first.src;
      if (capEl && first) capEl.textContent = first.caption;
      if (priceEl && first) priceEl.textContent = first.price;
    }
  }

  if (content.master) {
    const mImg = document.getElementById("master-photo-img");
    const mCap = document.getElementById("master-photo-caption");
    if (mImg && content.master.photo) {
      mImg.src = content.master.photo;
      if (content.master.alt) mImg.alt = content.master.alt;
    }
    if (mCap && content.master.caption) mCap.textContent = content.master.caption;
  }

  if (content.contacts) {
    const fHead = document.getElementById("footer-studio-heading");
    const fAddr = document.getElementById("footer-address-line");
    const fEntr = document.getElementById("footer-entrance-line");
    const fHours = document.getElementById("footer-hours-line");
    const fPhone = document.getElementById("footer-phone-link");
    if (fHead && content.contacts.studioHeading) fHead.textContent = content.contacts.studioHeading;
    if (fAddr && content.contacts.address) fAddr.textContent = content.contacts.address;
    if (fEntr && content.contacts.entrance) fEntr.textContent = content.contacts.entrance;
    if (fHours && content.contacts.hours) fHours.textContent = content.contacts.hours;
    if (fPhone && content.contacts.phoneDisplay) {
      fPhone.textContent = content.contacts.phoneDisplay;
      if (content.contacts.phoneHref) fPhone.href = content.contacts.phoneHref;
    }
  }

  if (content.tattoo) {
    const tHead = document.getElementById("tattoo-heading");
    const tDesc = document.getElementById("tattoo-desc");
    const tPrice = document.getElementById("tattoo-price-main");
    const tSketch = document.getElementById("tattoo-price-sketch");
    const tGal = document.getElementById("tattoo-gallery-root");
    if (tHead && content.tattoo.heading) tHead.textContent = content.tattoo.heading;
    if (tDesc && content.tattoo.description) tDesc.textContent = content.tattoo.description;
    if (tPrice && content.tattoo.priceTattoo) tPrice.textContent = content.tattoo.priceTattoo;
    if (tSketch && content.tattoo.priceSketch) tSketch.textContent = content.tattoo.priceSketch;
    if (tGal && Array.isArray(content.tattoo.works) && content.tattoo.works.length) {
      tGal.innerHTML = content.tattoo.works
        .map(
          (w) => `
            <figure class="tattoo-figure">
              <img
                class="tattoo-img"
                src="${escapeHtml(w.image)}"
                alt="${escapeHtml(w.caption || "Женская татуировка в О.Глэм-студии")}"
                width="1080"
                height="1080"
                loading="lazy"
              />
              <figcaption class="tattoo-cap">${escapeHtml(w.caption || "")}</figcaption>
            </figure>
          `
        )
        .join("");
    }
  }
  if (content.articles) {
    const aHead = document.getElementById("articles-heading");
    const aDesc = document.getElementById("articles-desc");
    if (aHead && content.articles.heading) aHead.textContent = content.articles.heading;
    if (aDesc && content.articles.description) aDesc.textContent = content.articles.description;
  }
}

async function init() {
  wireStaticControls();
  try {
    const [content, prices, catalog] = await Promise.all([
      loadContentData(),
      loadPricesData(),
      loadCatalogData()
    ]);
    state.content = content;
    state.prices = prices;
    state.catalog = catalog;
    applySiteContent(content, prices);
    renderAll();
  } catch (err) {
    if (els.earMapRoot) {
      els.earMapRoot.innerHTML = `<p class="section-desc">Не удалось загрузить данные прайса. Напишите нам напрямую в <a href="${SITE_CONFIG.vkMessageUrl}" target="_blank" rel="noopener noreferrer">ВКонтакте</a>.</p>`;
    }
    console.error(err);
  }
}

init();
