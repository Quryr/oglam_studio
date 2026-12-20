# ADMIN_GUIDE.md — Обновление цен, наличия и фото с телефона (0 ₽/мес)

Сайт работает полностью на статическом хостинге (GitHub Pages / любой статический хостинг) без платного сервера и без ежемесячной абонентской платы.

## Способ 1 — Обновление с телефона через Google Таблицу (1 минута)
1. Создайте Google Таблицу с листом **«Витрина»** и столбцами в первой строке:
   `id | name | category | zones | material | specs | price | status | badge | image | description`
   - `zones` — зоны прокола через запятую (`helix,conch,tragus,lobe,rook,daith,forward-helix,industrial,navel,care`).
   - `status` — одно из значений: `in_stock` (В наличии), `last_one` (Последний экземпляр), `on_order` (Под заказ).
   - `image` — прямая ссылка на фото или путь вида `./public/images/jewelry-clicker-ring.jpg`.
2. Нажмите **Файл → Поделиться → Опубликовать в интернете** → выберите лист **«Витрина»** → формат **CSV** → скопируйте ссылку.
3. Откройте `src/config/site.js` и вставьте ссылку в поле `googleSheetCsvUrl`.
4. При каждом открытии сайта `src/services/catalogLoader.js` автоматически подтянет свежие цены, наличие и фото. Если Google Таблица временно недоступна, сайт безопасно покажет резервный каталог из `public/data/catalog.json`.

## Способ 2 — Прямое редактирование локальных файлов
- **Контакты, адрес, ссылки на ВК / Telegram / YCLIENTS:** `src/config/site.js`
- **Прайс-лист на проколы и допуслуги:** `public/data/prices.json`
- **Каталог украшений:** `public/data/catalog.json`
- **Фотографии:** замените файлы в папке `public/images/` с сохранением имён (например `jewelry-cluster.jpg`, `piercing-helix-cluster.jpg`) — сайт подхватит их без правок кода.
