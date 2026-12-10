# HANDOFF — приложение для чтения «пригодное для СДВГ»

Назначение файла: продолжить работу в новой сессии без чтения всей истории.
Обновляй этот файл в конце каждой сессии правок.

## 1. Контекст продукта
- Запрос пользователя (дословно): «Возможно ли создать приложения для чтения книг для людей с сдвг».
- Главная боль (дословно): «После прочтения одного предложения среднего размера я отвлекаюсь на свои мысли… мои глаза продолжают бежать по строчкам но мысль уже не в тексте».
- Ключевая ценность продукта (дословно): «важно рисовать в тексте, делать пометки, чтобы возвращаться к этому тогда, когда я пожелаю».
- Скоуп: концепт/план + интерактивное HTML-демо. Цель: мобильное. Форматы: EPUB/TXT/PDF/свой текст.
- Язык общения: русский. Все ответы пользователю — на русском.

## 2. Файлы
- `index.html` — актуальное приложение: копия demo-concepts.html + персистентность + PWA-обвязка +
  iOS-тюнинг. Все правки продукта здесь.
- `demo-concepts.html` — нетронутый бекап прежней демо-версии (не редактировать).
- `sw.js` — service worker: cache-first шелл + кеш шрифтов, версия `adhd-reader-v3` (v3 — масштаб текста;
  версию бампить при каждом деплое, иначе iPhone оставит старый кеш), очистка старых кешей.
- `manifest.webmanifest` — имя «Чтец для СДВГ — демо», short_name «Чтец СДВГ», display standalone,
  портрет, start_url './index.html', фон/тема #fdf9f4, иконки 192+512.
- `icon-192.png`, `icon-512.png` — иконки (тёмный фон + глиф книги); генератор `make_icons.py` (pillow в .pylibs).
- `harness.js` — тест-инъекция (ASCII, breadcrumb-маркеры, самовосстановление фаз).
- `ptest.html` = index.html + harness.js; собирать побайтово через python (см. §5).
- `tscale-test.js` — тест-инъекция масштаба текста (ASCII, фазы через sessionStorage `tsph`: 1 → reload → 2;
  токены в title, токены фазы 1 переносятся в финальный title через `ts1`; старт фазы 1 сбрасывает и хранилище,
  и in-memory состояние — textScale=1, frags/notes очищены). `tscale-test.html` = index.html + tscale-test.js,
  в .gitignore, собирать побайтово тем же python.
- `swtest.html` — проверка состояния SW/кешей (title `SW r… k… n… m… c… mf… ic…`).
- `lines.json` — 72 предложения. В рантайме массив LINES зашит инлайном в HTML; демо файл не грузит.
- `pages.json` — границы страниц: [{page:115,lines:56},{page:116,lines:16}], SPLIT=56.
- `CONCEPT.md` — концепт (§8 — открытые вопросы).
- `extract_pages.py`, `inject_lines.py`, `.pylibs` (pypdf, pillow), `raw_debug.txt` — утилиты/отладка.
- PDF-источник: «NamDU-ARM-6157-реступление_и_наказание.pdf» (326 стр.).
- Репозиторий: `https://github.com/Critology/adhd-reader` (ветка `main`);
  Pages: `https://critology.github.io/adhd-reader/` (статика из корня main).

## 3. Архитектура демо (demo-concepts.html)
- Данные: `PAGES=[{p:115,from:0,to:56},{p:116,from:56,to:72}]`; `LINES` инлайн (72 шт.).
- Состояние: `modes={bionic,mask,pencil}`, `tool` ('none'|'pencil'|'eraser') через `setTool(t)`,
  `winLines` 1–6, `textScale` 0.8–1.6 (CSS-переменная `--ts` на documentElement; `.line` —
  `font-size:calc(16.5px * var(--ts,1))`), `activeLine`, `notes[]`, `frags[]`, `curPage`, `autoOn/autoSpeed`.
- Холст `#pad` — absolute внутри `#book` (скролл-контейнер); `fitCanvas` задаёт явные width/height
  по содержимому (НЕ inset:0). Координаты штрихов — в content-координатах; hit-тест добавляет `book.scrollTop`.
- Рисование: двойное нажатие по тексту переключает карандаш. ВАЖНО: iOS Safari НЕ отдаёт `dblclick`
  при двойном касании — реализован ручной детект по pointerdown/pointerup (тап <400мс, два тапа
  <400мс и <30px друг от друга, зоны-исключения: кнопки/инпуты/нотки). Штрихи живут в `frags`
  (id, key=страница+набор строк, text, strokes); при том же key штрихи сливаются в существующий фрагмент.
- Ластик: частичный. `eraseAt(p)` удаляет только точки ближе R=14 от касания; штрих распадается на
  оставшиеся куски (run-ы); одно-точечный кусок рисуется точкой в `drawStroke`. Полное стирание → фрагмент уходит из базы.
- Аннотации: удержание 3 секунды (`holdring` с 3s-анимацией) → редактор `.notecard` → сохранить →
  розовая точка `.notept` + запись в базу. Тап по точке → поповер `#notepop` с кнопками
  «изменить»/«удалить»/«закрыть». В базе у записи аннотации кнопки «→ посмотреть»/«изменить»/«удалить»
  (`editNoteFromLib`, `deleteNote`; редактор для чужой страницы открывается после showPage с задержкой 80мс).
- Маскировка: строка `#maskRow` («Маскировка строки» + бейдж `#maskState` вкл/выкл) — одно нажатие
  переключает `modes.mask` и класс `.mask` у книги; бейдж обновляется в обработчике чипов.
- Окно строк: ↑↓ (и клавиши ←/→) двигают окно на `winLines` строк; `setActive(i,scroll,center)` сам
  ограничивает края страницы. `center=true` → scrollIntoView block:'center' (только автопрокрутка);
  ручные кнопки — block:'nearest' (окно НЕ улетает в центр экрана — фикс жалобы с iPhone).
  Автопрокрутка тоже шагает на `winLines` и стопорится у конца страницы (`autoTick`, `startAuto`).
- Масштаб текста: ползунок `#textScale` (0.8–1.6, шаг 0.05) + бейдж `#tsVal`. `applyScale()` ставит `--ts`.
  `oninput`: один раз снимает `tsSnap={rects:contentRects(),scale:textScale}` и показывает живой предпросмотр
  (applyScale+renderLines+fitCanvas). `onchange`: `remapFrom(tsSnap.rects, tsSnap.scale)` переносит штрихи и
  точки заметок между старыми/новыми габаритами их строк (текст перезаворачивается — простое умножение координат
  недопустимо; для фрагментов других страниц — приближённо `p[1]*=k`), кламп t∈[-0.25,1.25], затем
  renderMarkers+redrawPage+saveStore. STORE_VERSION остаётся 1: в старых хранилищах нет textScale → дефолт 1.
- UI: рамка iPhone 13 (390×844); ≤480px — full-bleed (рамка/нотч/боковые кнопки скрыты).
  Шестерён `.gear` (правый нижний угол) открывает bottom-sheet `.sheet/.panel`: Режимы чтения,
  ползунок bionic, ползунок `#winLines`, ползунок масштаба `#textScale` + бейдж `#tsVal`, автопрокрутка+скорость,
  база `#fragLib`.
  Плавающий `.ctlbar` (sticky внутри книги): ‹ › страницы, ↑ ↓ строки, бейдж `#lineBadge`.
  Карандаш — только двойное нажатие; кнопка-ластик рядом с шестерёнкой (`toolbtn`).
- Шрифты: Manrope (UI) + Lora (книга), с офлайн-фолбэком (sw.js кеширует fonts.googleapis/fonts.gstatic).

### Персистентность (шаг 1)
- Ключ `adhd-reader:v1` (`STORE_KEY`, `STORE_VERSION=1`); `saveStore()` пишет
  `{v,frags,notes,settings:{bionic,mask,bionicFrac,winLines,autoOn,autoSpeed,textScale},page,line}` в try/catch.
- `loadStore()` возвращает null при отсутствии/ошибке парсинга/несовпадении версии (ключ удаляется).
- Хуки saveStore: eraseAt, конец штриха, сохранение/удаление заметки, чипы, слайдеры (oninput),
  startAuto/stopAuto, конец showPage, конец setActive.
- IIFE `restore()` при загрузке: null → renderLib+showPage(0); иначе frags/notes, настройки с клампами
  (bionicFrac 0.3–0.6, winLines 1–6, autoSpeed 0.5–3, textScale 0.8–1.6 + applyScale до showPage),
  страница/строка; автопрокрутка включается после showPage (`wantAuto`), если сохранена.
- Кнопка «Сбросить все данные» (секция ДАННЫЕ в sheet): confirm → removeItem → дефолты → stopAuto →
  синхронизация UI → showPage(0) → toast. Все обращения к localStorage в try/catch — в приватном режиме
  и при квоте приложение не падает.

### PWA (шаг 2)
- Регистрация SW на load с catch; манифест + apple-теги в head; theme-color #fdf9f4; viewport-fit=cover;
  apple-mobile-web-app-capable + status-bar-style black-translucent; apple-touch-icon → icon-192.png.
- sw.js: SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
  install — add пофайлово с catch + skipWaiting; activate — удалять кэши не текущей версии + clients.claim();
  fetch — только GET; same-origin cache-first, при успехе сети кладём в кеш; navigation-фолбэк на
  ./index.html; шрифты cross-origin cache-first с фолбэком 504.

### iOS-тюнинг (шаг 3)
- `min-height:100vh;min-height:100dvh`; safe-area-inset в паддингах #book и нижней панели.
- `#book{touch-action:manipulation}` (не pan-y: pan-y на iOS допускает двойной тап-зум/дёргание скролла);
  `#book.pencil{touch-action:none;-webkit-touch-callout:none}`;
  `-webkit-user-select:none` на #pad и .line (у textarea остаётся user-select:text).
- Тап-таргеты ≥44px (ctlbar, gear, sheethead, кнопки notecard/mark, range); `button:active` scale+brightness.

## 4. Состояние на момент последней сессии
- Масштаб текста (задеплоен, SW v3): ползунок 80–160% с живым предпросмотром; штрихи и точки заметок
  переносятся под новый размер через `remapFrom`; масштаб сохраняется в хранилище и восстанавливается
  при загрузке (кламп 0.8–1.6); сброс данных возвращает 100%. Тест tscale-test.html (живой прогон):
  `T1 f0=165 f1=198 pct=1 ts=1 fr=1 rm=1 y0=861 y1=1033` (штрих на первой строке: 16.5px → 19.8px при 120%,
  y штриха перенесён 86.1 → 103.3) и после reload `T2 f=198 ts=1 sv=1 fr=1 pct=1 done` (персистентность).
- iOS-фиксы (коммит `620bea2`, задеплоен на Pages): (1) двойное нажатие — ручной pointer-детект вместо
  dblclick + `touch-action:manipulation`; (2) кнопки ↑↓ строки больше не центрируют окно
  (`setActive(i,scroll,center)`, manual → 'nearest'). Харнесс: `M19/19 … D11 D21 D31 S1c1…o208…` —
  S-токен: клик сработал (c1), окно НЕ в центре (o208 > 0.12·h). Живой Pages проверен по маркерам
  (`?'center':'nearest'`, `tapPrev`, `touch-action:manipulation` — все на месте); SW забамплен до v2,
  чтобы iPhone не остался на старом кеше.
- Персистентность проверена харнессом ptest.html: после reload 19/19 проверок (M19/19) — фрагмент со
  штрихами, заметка, winLines/bionicFrac/autoSpeed, чипы bionic+mask, страница/строка, автопрокрутка
  восстановлены. Сброс данных → дефолты (X f0n0pg0al0w1b0m0st1v1).
- Несовпадение версии: записан битый `{v:99,…}` → index.html грузится начисто с дефолтов (проверено живьём).
- SW: `SW r1 k1n1 m1 c1 mf1 ic1` — воркер активен, кеш adhd-reader-v1 единственный, index/manifest/
  иконки в кеше, страница контролируется SW.
- Аудиты desktop 1280×800 и mobile 390×844 (`browser_inspect_design`): 0 проблем; sheet с кнопкой
  «Сбросить все данные» (44px) на месте.
- Не проверено локально (нужен реальный iPhone + https): Add to Home Screen → standalone, настоящий
  офлайн после первого запуска, системные меню iOS. Порядок проверки — §9.

## 5. Как проверять правки
1. SW нужен http(s): подними `python -m http.server 8123 --bind 127.0.0.1` (фоновая job) и открывай
   через `http://127.0.0.1:8123/...`; после любой правки — заново `browser_open` перед проверкой
   (стенд может сброситься на about:blank).
2. Харнесс: `ptest.html` = index.html + harness.js, собирать ПОБАЙТОВО:
   `python -c "open('ptest.html','wb').write(open('index.html','rb').read()+open('harness.js','rb').read())"`.
   pwsh Get-Content/Set-Content ИСПОРТЯТ кириллицу (двойное перекодирование) — не использовать.
   ВАЖНО: инъекция (harness.js, tscale-test.js) обязана начинаться с тега `<script>` и заканчиваться
   `</script>`: голый текст после `</html>` становится текстовым узлом и НЕ выполняется (тишина, title
   не меняется — первый признак этой проблемы).
3. harness.js: фазы через sessionStorage `ph` (1 → reload → 2), breadcrumb-маркеры: видимый div #hb +
   document.title на каждом шаге; window.onerror ловит падения; устаревший ph='3' самосбрасывается на '1'.
   Токены компактные (заголовок вьюпорта обрезается ~100 символами). В инъекте — только ASCII.
4. Рисовать можно только синтетическими PointerEvent (browser_click не рисует: одна точка → ранний
   возврат). Удержание 3с — реальный sleep без pointermove>8px и pointerup во время холда.
5. Аудиты: `browser_inspect_design` (desktop) + `browser_set_viewport mobile` → повторный inspect.

## 6. Ограничения среды
- Windows + PowerShell: нет uname/grep/wc — используй Get-ChildItem/Select-String/Measure-Object.
- Не печатай кириллицу в stdout pwsh (морж); пиши в UTF-8 файл или держи ASCII в харнессе.
- pip --target требует `$env:PIP_USER='0'`; одинарные кавычки для regex с кавычками внутри.
- Read-only sandbox блокирует .NET-статические вызовы в pwsh — используй cmdlets или файловые инструменты.

## 7. Чего не делать
- Не возвращать удалённые вкладки (chunking/RSVP/parking-lot); не строить вебкам-прототип (не запрашивали).
- Карандаш по умолчанию выключен (`setTool('none')` при инициализации).
- Не полагаться на старые копии lines.json и прочих файлов на диске — читай свежими.

## 8. Открытые идеи (если пользователь попросит продолжать)
- Открытые вопросы из CONCEPT.md §8; возможные следующие шаги: реальная загрузка EPUB/PDF/своего текста,
  экспорт заметок, синхронизация между устройствами, озвучка текста, точечная подстройка bionic.

## 9. Проверка на iPhone (нужен реальный телефон + https-хостинг)
1. Выложи папку на статический хост с HTTPS (GitHub Pages / Netlify и т.п.): нужны index.html, sw.js,
   manifest.webmanifest, icon-192.png, icon-512.png (lines.json не нужен — LINES инлайн).
2. Safari → открыть URL → «Поделиться» → «На экран „Домой“» → запуск с иконки: должно открыться
   standalone (без строки браузера), портрет, тема #fdf9f4.
3. Офлайн: после первого запуска отключить сеть → перезапуск с иконки → приложение должно работать
   (шелл + шрифты в кеше SW). Первая загрузка без сети не кэшируется — это нормально.
4. Жесты: рисование карандашом не конфликтует со скроллом/зумом (touch-action), удержание 3с —
   системное меню iOS не всплывает (-webkit-touch-callout:none на книге и канвасе).
5. iOS-фиксы (повторная проверка после `620bea2`): двойное нажатие переключает карандаш/ластик и НЕ
   дёргает страницу вверх; кнопки ↑↓ строки на маскировке двигают окно минимально (окно у Bottom,
   НЕ улетает в центр). Если старая версия ещё в кеше — закрыть вкладку Safari и открыть заново
   (SW v2 подхватится при следующем визите; при необходимости — очистить: Settings → Safari →
   Advanced → Website Data → удалить site data для этого сайта).
6. Масштаб: настройки → «Масштаб текста» → ползунок: текст растёт/уменьшается, обводки и точки заметок
   остаются на своих строках; перезапуск — масштаб сохраняется.
7. Сброс: шестерёнка → «Сбросить все данные» → подтверждение → всё чистое, дефолты (масштаб 100%).