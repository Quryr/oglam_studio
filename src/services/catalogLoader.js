import { SITE_CONFIG } from "../config/site.js";

/**
 * Parses RFC-4180 style CSV text (handles quoted commas and escaped quotes).
 */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell.length > 0)) rows.push(row);
  }
  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => h.toLowerCase());
  return rows.slice(1).map((cols, index) => {
    const record = {};
    headers.forEach((h, i) => {
      record[h] = cols[i] ?? "";
    });
    const parsedPrice = Number(String(record.price || "").replace(/[^\d]/g, ""));
    return {
      id: record.id || `sheet-item-${index + 1}`,
      name: record.name || "Украшение из титана",
      category: record.category || "Украшения",
      zones: String(record.zones || "")
        .split(/[;,]/)
        .map((z) => z.trim().toLowerCase())
        .filter(Boolean),
      material: record.material || "Титан ASTM F-136",
      specs: record.specs || "Уточняется при подборе",
      price: Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : null,
      needsPrice: !(Number.isFinite(parsedPrice) && parsedPrice > 0),
      status: ["in_stock", "last_one", "on_order"].includes(record.status) ? record.status : "in_stock",
      image: record.image || "./public/images/jewelry-clicker-ring.jpg",
      description: record.description || "Подбираем размер и посадку украшения под вашу анатомию на приёме."
    };
  });
}

export async function loadContentData() {
  try {
    const response = await fetch(SITE_CONFIG.contentJsonUrl, { cache: "no-store" });
    if (!response.ok) return null;
    return response.json();
  } catch {
    return null;
  }
}

export async function loadPricesData() {
  const response = await fetch(SITE_CONFIG.pricesJsonUrl, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Не удалось загрузить прайс (${response.status})`);
  }
  return response.json();
}

export async function loadCatalogData() {
  const localResp = await fetch(SITE_CONFIG.catalogJsonUrl, { cache: "no-store" });
  if (!localResp.ok) {
    throw new Error(`Не удалось загрузить каталог (${localResp.status})`);
  }
  const localData = await localResp.json();

  if (SITE_CONFIG.googleSheetCsvUrl && SITE_CONFIG.googleSheetCsvUrl.trim().length > 0) {
    try {
      const sheetResp = await fetch(SITE_CONFIG.googleSheetCsvUrl.trim(), { cache: "no-store" });
      if (sheetResp.ok) {
        const csvText = await sheetResp.text();
        const sheetItems = parseCsv(csvText);
        if (sheetItems.length > 0) {
          return {
            ...localData,
            source: "google_sheets",
            items: sheetItems
          };
        }
      }
    } catch {
      // Safe fallback to local JSON
    }
  }

  return {
    ...localData,
    source: "local_json"
  };
}
