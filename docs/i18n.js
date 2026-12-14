"use strict";

const I18n = (() => {
  const storageKey = "bfg.workshop.language";
  const supported = value => value === "ru" || value === "en";
  const preferences = globalThis.navigator?.languages || [];
  const languages = [...preferences, globalThis.navigator?.language].filter(Boolean);
  let language = languages.map(tag => tag.toLowerCase().split("-")[0]).find(supported) || "en";
  try {
    const saved = globalThis.localStorage?.getItem(storageKey);
    if (supported(saved)) language = saved;
  } catch { /* The interface still works when storage is disabled. */ }

  function select(value) {
    if (!supported(value)) return;
    language = value;
    renderLabels();
    try { globalThis.localStorage?.setItem(storageKey, value); } catch { /* Use the selection for this visit. */ }
  }

  const english = {
    "Все":"All", "Свой флот":"Home fleet", "Резерв":"Reserves", "Союзники":"Allies",
    "Подробность":"Output detail", "Полный вид":"Full", "Краткий вид":"Minimal",
    "Стоимость":"Points", "Все очки":"All points", "Только корабли и итоги":"Ship points and totals", "Без очков":"No points",
    "У кораблей":"Inline", "Сводка в конце":"Summary", "Скрыть":"Hide", "Правила":"Rules",
    "У кораблей и сводка в конце":"Inline and summary", "Пользовательские названия":"Custom names",
    "Имена и описания":"Names and descriptions", "Только имена":"Names only", "Ссылки на источники":"Source references",
    "Отступы":"Indent output", "Формат":"Format", "Обычный текст":"Plain text", "Настройки документа":"Document options",
    "Предпросмотр":"Preview", "Скачать документ":"Download document", "Скачать PDF":"Download PDF", "Скачать":"Download",
    "Не удалось создать PDF. Можно сохранить его через «Печать».":"PDF generation failed. You can save a PDF from the Print dialog.",
    "Название корабля":"Ship name", "Описание корабля":"Ship description", "Имя и описание корабля":"Custom name and description",
    "Источники":"Sources", "Спецправила листа":"Fleet special rules", "Возможные профили":"Possible profiles",
    "За один корабль":"Per ship", "Корректировка стоимости":"Points adjustment", "Превышен лимит ростера.":"Roster exceeds the points limit.",
    "Дополнительные корабли и улучшения": "Additional ships and upgrades",
    "Откроются только те дополнения, которые разрешены для выбранной армии.": "Only options allowed for the selected fleet will be shown.",
    "Категории выбранного листа и добавленных кораблей всегда включены.": "Categories used by the fleet list or selected units stay enabled.",
    "Для этого листа нет дополнений из ": "This list has no additional options from ",
    "Источник": "Source",
    " очк.": " pts",
    "Новый ростер": "New roster",
    "Не удалось сохранить ростер в этом браузере. Скачайте JSON в меню «Экспорт».": "This roster could not be saved in this browser. Download a JSON copy from the Export menu.",
    "Ростер сохранён в «Мои ростеры»": "Roster saved to My rosters",
    "Не удалось прочитать один из сохранённых ростеров. Его запись сохранена в браузере.": "One saved roster could not be read. Its record is still in this browser.",
    "Не удалось перенести все сохранения. Для резервной копии используйте экспорт JSON.": "Some saved rosters could not be migrated. Use the JSON export to make a backup.",
    "Не удалось прочитать сохранения в этом браузере.": "Saved rosters could not be read in this browser.",
    "Редакция списка флота · ": "Fleet list revision · ",
    "Все разделы": "All sections",
    "Стоимость при добавлении с начальной комплектацией": "Cost with the starting configuration",
    "очк.": "pts",
    "Добавить ": "Add ",
    "Корабли не найдены": "No ships found",
    "Измените запрос или выберите другой раздел.": "Try a different search or select another section.",
    "Замечания к ростеру · ": "Roster checks · ",
    "Кораблей · ": "Ships · ",
    "Осталось ": "Remaining ",
    "Сверх лимита ": "Over limit by ",
    "Ростер пока пуст": "Your roster is empty",
    "Выберите корабль в каталоге и нажмите «+».": "Choose a ship in the catalogue and press “+”.",
    "Настроить одну копию ": "Edit one copy of ",
    "Настроить ": "Edit ",
    "Удалить одну копию ": "Remove one copy of ",
    "Удалить корабль ": "Remove ship ",
    "Не удалось загрузить памятку. Обновите страницу или распакуйте архив целиком.": "The roster reference could not be loaded. Refresh the page or extract the entire archive.",
    "Флот нового ростера": "Choose a fleet for the new roster",
    "Выбор флота": "Choose a fleet",
    "Найти флот": "Find a fleet",
    "Найти флот…": "Find a fleet…",
    "Флот не найден.": "No fleet found.",
    "Удалить": "Delete",
    "Мои ростеры": "My rosters",
    "Здесь хранятся ростеры, сохранённые в этом браузере.": "Rosters saved in this browser appear here.",
    "Список пока пуст. Чтобы добавить ростер, нажмите «Сохранить» рядом с его названием.": "No saved rosters yet. To add one, select Save next to the roster name.",
    "Импорт JSON": "Import JSON",
    "Настройки ростера": "Roster settings",
    "Название ростера": "Roster name",
    "Лимит очков": "Points limit",
    "Применить": "Apply",
    " за ": " for ",
    " / шт.": " each",
    "Без доплаты": "No extra cost",
    "Убрать ": "Remove ",
    "Количество ": "Quantity of ",
    "Базовая стоимость · ": "Base cost · ",
    "Конфигурация и командование": "Configuration and command",
    "Стоимость · ": "Cost · ",
    "Готово": "Done",
    "Дублировать корабль": "Duplicate ship",
    "Убрать из ростера": "Remove from roster",
    "Экспорт ростера": "Export roster",
    "Текст ростера": "Roster text",
    "Скачать JSON": "Download JSON",
    "Скачать текст": "Download text",
    "Копировать текст": "Copy text",
    "Ссылка на ростер": "Roster link",
    "Слишком длинная ссылка.": "This link is too long.",
    "Ростер из ссылки открыт": "Shared roster opened",
    "Не удалось прочитать ссылку на ростер. Попробуйте импортировать файл JSON.": "This roster link could not be read. Try importing the JSON file.",
    "Развернуть": "Expand",
    "Свернуть": "Collapse",
    "Добавлено · ": "Added · ",
    "Корабль продублирована": "Ship duplicated",
    "Удалить ростер?": "Delete roster?",
    " будет удалён из этого браузера.": " will be deleted from this browser.",
    "Отмена": "Cancel",
    "Удалить ростер": "Delete roster",
    "Не удалось удалить сохранение из хранилища браузера.": "The saved roster could not be deleted from this browser.",
    "Игрок с доступом к сайту откроет копию текущего состава.": "Anyone with access to the site can open a copy of the current roster.",
    "Копировать ссылку": "Copy link",
    "Ссылка скопирована": "Link copied",
    "Ростер скопирован": "Roster copied",
    "Файл превышает 8 МБ.": "File exceeds 8 MB.",
    "Ростер импортирован": "Roster imported",
    "Импорт не удался": "Import failed",
    "К ростерам": "Back to rosters",
    "Каталог загрузился не полностью. Распакуйте все файлы конструктора в одну папку.": "Part of the catalogue could not be loaded. Extract all builder files into the same folder.",
    "Сохранить": "Save",
    "Повтор привязок профилей: ": "Duplicate profile mapping: ",
    "Состав не выбран": "No units selected",
    "Отсутствует профиль ": "Missing profile ",
    "Вооружение и особенности": "Weapons and notes",
    "Особенности": "Notes",
    "Без активации": "No activation",
    "Полное правило BBGM": "Full BBGM rule",
    "Инициатива формаций": "Ship initiative",
    "Профили кораблей": "Ship profiles",
    "Возможные профили · ": "Possible profiles · ",
    "Зависят от выбора комплектации, транспорта или призыва.": "These depend on loadout, transport or summoning choices.",
    "Добавьте корабль, чтобы увидеть её инициативу и профили кораблей.": "Add a ship to see its initiative and ship profiles.",
    "Стратегия армии ": "Strategy rating ",
    "Список флота PDF": "Fleet list PDF",
    "Спецправила листа · ": "Fleet special rules · ",
    "Повтор списка ": "Duplicate fleet list ",
    "Неизвестный формат или список флота.": "Unknown format or fleet list.",
    "Проверьте название, лимит очков и состав ростера.": "Check the roster name, points limit and ships.",
    "В каталоге отсутствует корабль «": "Ship missing from the catalogue: «",
    "Некорректная запись корабля.": "Invalid ship record.",
    "Некорректное количество улучшений.": "Invalid upgrade quantity.",
    "Неизвестная или повторная опция «": "Unknown or duplicate option: «",
    "Не удалось рассчитать стоимость ": "Could not calculate the cost of ",
    " — допустимое количество ": " — allowed quantity ",
    ", шаг ": ", step ",
    " — выбрано ": " — selected ",
    ", требуется ": ", required ",
    " — максимум ": " — maximum ",
    " на флот, выбрано ": " per fleet, selected ",
    "Ростер превышает лимит на ": "Roster exceeds the limit by ",
    "Редакция сохранённого списка отличается. Проверьте стоимость и состав по текущей таблице.": "The saved fleet list revision differs from the current revision. Check the points and units against the current list.",
    "Не удалось загрузить состав корабля.": "Could not load the ship composition.",
    "Замечания к ростеру": "Roster checks",
    "Battlefleet Gothic · Wargames Siberia": "Roster builder · Wargames Siberia",
    "Wargames Siberia, конструктор": "Wargames Siberia roster builder",
    "Навигация": "Navigation",
    "Миссии": "Missions",
    "Набор миссий": "Mission pack",
    "Официальные": "Official",
    "Хоумрульные": "House rules",
    "Случайная миссия": "Random mission",
    "Выбрать миссию": "Choose a mission",
    "Турнирная миссия": "Tournament mission",
    "Хоумрульная миссия": "House rules mission",
    "Оригинал правил BBGM": "Original BBGM rules",
    "Общие правила пака": "Shared mission rules",
    "Выбрана миссия · ": "Selected mission · ",
    "В этом паке одна турнирная миссия.": "This pack has one tournament mission.",
    "Конструктор": "Builder",
    "Выбранный флот": "Selected fleet",
    "Сменить флот": "Change fleet",
    "Список флота": "Fleet list",
    "Каталог кораблей": "Ship catalogue",
    "Найти корабль": "Find a ship",
    "Найти корабль…": "Find a ship…",
    "Раздел кораблей": "Ship section",
    "Текущий ростер": "Current roster",
    "Изменить название и лимит": "Edit name and points limit",
    "Настроить": "Settings",
    "Экспорт": "Export",
    "Печать": "Print",
    "Памятка по ростеру": "Roster reference",
    "Закрыть": "Close",
    "Язык интерфейса": "Interface language"
  };
  const t = source => language === "en" ? english[source] ?? source : source;
  const page = globalThis.document;
  const labels = [];
  for (const element of page?.querySelectorAll("[data-i18n]") || []) {
    const attributes = ["aria-label","placeholder","title","content"].map(name => element.getAttributeNode(name));
    for (const node of [...element.childNodes, ...attributes]) {
      if (!node || ![Node.TEXT_NODE, Node.ATTRIBUTE_NODE].includes(node.nodeType)) continue;
      const source = node.nodeValue;
      if (source.trim()) labels.push({node, source});
    }
  }
  function renderLabels() {
    if (!page) return;
    page.documentElement.lang = language;
    page.title = t("Battlefleet Gothic · Wargames Siberia");
    for (const {node, source} of labels) {
      const label = source.trim();
      node.nodeValue = source.replace(label, () => t(label));
    }
    for (const button of page.querySelectorAll("[data-language]"))
      button.setAttribute("aria-pressed", String(button.dataset.language === language));
  }
  renderLabels();
  return {get language() { return language; }, select, t};
})();

const catalogueText = source => source;
