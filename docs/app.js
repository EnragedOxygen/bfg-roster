"use strict";

(() => {
  const {t} = I18n;
  const $ = id => document.getElementById(id);
  const esc = val => String(val ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const num = val => val.toLocaleString(I18n.language);
  const point = val => num(val) + t(" очк.");
  const rosterName = Roster.displayTitle;
  const categories=["BBGM · Skirmish"];
  const signed = n => (n > 0 ? "+" : "") + point(n);

  const prefix = "bfg.workshop.v2.roster.";
  const activeKey = "bfg.workshop.v2.active";
  const library = new Map();
  const reportKey = "bfg.workshop.reportOptions";
  const reportOptions = {...RosterReport.defaults};
  const reportFields = {
    detail:["Подробность",{full:"Полный вид",minimal:"Краткий вид"}],
    costs:["Стоимость",{all:"Все очки",root:"Только корабли и итоги",none:"Без очков"}],
    profiles:["Профили кораблей",{inline:"У кораблей",summary:"Сводка в конце",none:"Скрыть"}],
    rules:["Правила",{summary:"У кораблей и сводка в конце",inline:"У кораблей",none:"Скрыть"}],
    custom:["Пользовательские названия",{both:"Имена и описания",names:"Только имена",none:"Скрыть"}]
  };
  try {
    const saved = JSON.parse(localStorage.getItem(reportKey) || "{}");
    for (const key of Object.keys(reportOptions)) {
      if (reportFields[key] ? Object.hasOwn(reportFields[key][1],saved[key]) : typeof saved[key] === "boolean") reportOptions[key]=saved[key];
    }
  } catch { /* Defaults also work offline and with restricted storage. */ }
  let reportFormat="html";
  const reportStyle=document.createElement("style");
  reportStyle.textContent=RosterReport.css;
  document.head.append(reportStyle);
  const dialog = $("dialog");
  const defaultSlug = "gothic";
  let raw, roster, modal = "", editing = "", search = "", sectionFilter = "", timer;
  let hasEdits = false;
  let catalogMode="all";
  function catalogType(f){
    return ["native","venerable"].includes(f.mode)?"native":Fleet.isReserve(f)?"reserve":"allies";
  }
  document.querySelector(".fleet-filter").addEventListener("click",event=>{
    const button=event.target.closest("[data-catalog]");
    if(!button||!raw)return;
    catalogMode=button.dataset.catalog;
    sectionFilter="";
    renderAll();
  });
  const linkBtn = (action, label, cls = "secondary") => '<button class="' + cls + '" data-act="' + action + '">' + label + '</button>';
  const navigate = () => window.scrollTo(0,0);
  document.querySelector(".language-switch").addEventListener("click", event => {
    const button = event.target.closest("[data-language]");
    if (!button) return;
    I18n.select(button.dataset.language);
    document.querySelector('[data-act="toggle-roster"]').textContent = $("roster-content").hidden ? t("Развернуть") : t("Свернуть");
    if ($("storage-warning").dataset.message) storageWarning($("storage-warning").dataset.message);
    $("toast").textContent = "";
    if (raw) renderAll();
  });
  function notice(message) {
    $("toast").textContent = message;
    clearTimeout(timer);
    timer = setTimeout(() => { $("toast").textContent = ""; }, 2400);
  }
  function storageWarning(message) {
    $("storage-warning").dataset.message = message;
    $("storage-warning").textContent = t(message);
    $("storage-warning").hidden = false;
  }
  function clearSharedLink() {
    if (RosterShare.matches(location.hash)) history.replaceState(null, "", location.pathname + location.search);
  }
  function saveRoster() {
    const saved = Roster.portable(raw, roster);
    saved.updated = Date.now();
    try {
      localStorage.setItem(prefix + saved.id, JSON.stringify(saved));
    } catch {
      storageWarning("Не удалось сохранить ростер в этом браузере. Скачайте JSON в меню «Экспорт».");
      return;
    }
    library.set(saved.id, saved);
    raw.updated = saved.updated;
    hasEdits = false;
    $("save-roster").disabled = true;
    try { localStorage.setItem(activeKey, saved.id); } catch { /* The roster itself is already saved. */ }
    clearSharedLink();
    notice(t("Ростер сохранён в «Мои ростеры»"));
  }
  function readRecords(keyPrefix) {
    const records = new Map();
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(keyPrefix)) continue;
      try {
        const item = JSON.parse(localStorage.getItem(key));
        Roster.decode(item);
        if (item.id === key.slice(keyPrefix.length)) records.set(item.id, item);
      } catch { storageWarning("Не удалось прочитать один из сохранённых ростеров. Его запись сохранена в браузере."); }
    }
    return records;
  }
  async function readLibrary() {
    let active;
    try {
      for (const [id, item] of readRecords(prefix)) library.set(id, item);
      active = localStorage.getItem(activeKey);
    } catch { storageWarning("Не удалось прочитать сохранения в этом браузере."); }
    return library.get(active) || [...library.values()].sort((a,b) => b.updated - a.updated)[0];
  }
  function switchTo(next, fromLink = false) {
    raw = structuredClone(next);
    hasEdits = false;
    search = "";
    catalogMode="all";
    sectionFilter = "";
    $("form-search").value = "";
    if (!fromLink) clearSharedLink();
    close();
    renderAll();
  }
  const pickerKey = "bfg.workshop.armyPicker";
  let picker = {query:"", top:0};
  try {
    const saved = JSON.parse(sessionStorage.getItem(pickerKey));
    if (typeof saved?.query === "string" && Number.isFinite(saved.top)) picker = saved;
  } catch { /* The picker also works without browser storage. */ }
  function rememberPicker() {
    if (modal !== "armies" && modal !== "new") return;
    picker = {query:$("army-search").value, top:dialog.scrollTop};
    try { sessionStorage.setItem(pickerKey, JSON.stringify(picker)); } catch {}
  }
  function close() {
    rememberPicker();
    if (dialog.open) dialog.close();
    modal = "";
    editing = "";
  }
  function open(type, title, html) {
    rememberPicker();
    modal = type;
    $("dialog-title").textContent = title;
    $("dialog-body").innerHTML = html;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  function faction(info) {
    const [family, list] = info.title.split(" – ");
    return {group: list ? family : "BBGM · Skirmish", name: list || family};
  }
  function bannerFile(slug) {
    return slug + ".webp";
  }
  function armyPreview(slug) {
    return '<img class="army-preview" src="assets/' + esc(bannerFile(slug)) +
      '" alt="" width="144" height="56" loading="lazy" decoding="async">';
  }
  function renderAll() {
    roster = Roster.decode(raw);
    const info = ARMY_INDEX[raw.army];
    const army = ARMIES.get(raw.army);
    const {group, name} = faction(info);
    const banner = document.querySelector(".banner");
    banner.style.setProperty("--banner-image", 'url("assets/' + bannerFile(raw.army) + '")');
    banner.classList.add("faction-art");
    banner.classList.toggle("long-title", name.length > 26);
    $("faction").textContent = group + " · BBGM";
    $("army-name").textContent = name;
    $("army-source").href = info.url;
    $("edition").textContent = info.date + " · " + (roster.campaign ? tr("Кампания","Campaign") : "Skirmish");
    const tabs=document.querySelector(".fleet-filter");
    const available=new Set(army.sections.flatMap(section=>section.forms.map(catalogType)));
    tabs.hidden=available.size<2;
    for(const button of tabs.querySelectorAll("button")){
      button.hidden=button.dataset.catalog!=="all"&&!available.has(button.dataset.catalog);
      button.setAttribute("aria-pressed",button.dataset.catalog===catalogMode);
    }
    $("section-filter").innerHTML = '<option value="">' + t("Все разделы") + '</option>' + army.sections.map((s, i) =>
      (catalogMode==="all"||s.forms.some(f=>catalogType(f)===catalogMode)) ? '<option value="' + i + '">' + esc(s.name) + '</option>' : "").join("");
    $("section-filter").value = sectionFilter;
    renderCatalogue();
    renderSheet(roster);
  }
  function renderCatalogue() {
    const army = ARMIES.get(raw.army);
    const output = [];
    army.sections.forEach((section, si) => {
      if (sectionFilter !== "" && sectionFilter !== String(si)) return;
      const rows = [];
      section.forms.forEach((form, fi) => {
        if (catalogMode!=="all" && catalogType(form)!==catalogMode) return;
        if (search && !(form.name + " " + section.name + " " + (NR_SHIPS[form.nr]?.[1]||"") + " " + catalogueText(form.units)).toLocaleLowerCase().includes(search)) return;
        rows.push('<div class="form-row"><div class="form-copy"><div class="form-name">' + esc(form.name) +
          '</div><div class="units">' + esc(catalogueText(form.units)) + '</div></div><span class="form-points" title="' + t("Стоимость при добавлении с начальной комплектацией") + '">' +
          num(Roster.startingCost(form, section.name, raw.budget)) + ' <small>' + t("очк.") + '</small></span><button class="add" data-act="add" data-section="' + si +
          '" data-form="' + fi + '" aria-label="' + t("Добавить ") + esc(form.name) + '">+</button></div>');
      });
      if (!rows.length) return;
      output.push('<div class="catalog-group"><h3>' + esc(section.name) + (section.expansion ? " · " + esc(section.expansion) : "") + '</h3>' +
        (section.sourceUrl ? '<a href="' + esc(section.sourceUrl) + '" target="_blank" rel="noopener">' + t("Источник") + ' ↗</a>' : '') + '<span>' + rows.length + '</span></div>');
      if (section.note) output.push('<p class="group-note">' + esc(catalogueText(section.note)) + '</p>');
      output.push(...rows);
    });
    $("forms").innerHTML = output.join("") || '<div class="empty"><strong>' + t("Корабли не найдены") + '</strong><p>' + t("Измените запрос или выберите другой раздел.") + '</p></div>';
  }
  function warningList(messages, expanded = false) {
    if (!messages.length) return "";
    return '<details class="warnings"' + (expanded ? " open" : "") + '><summary>' + t("Замечания к ростеру · ") +
      messages.length + '</summary><ul>' + messages.map(m => '<li>' + esc(m) + '</li>').join("") + '</ul></details>';
  }
  function tournamentPanel(r){
    const v=r.tournament,box=$("tournament");
    if(!v){
      box.innerHTML="";
      return;
    }
    const expanded=box.querySelector("details")?.open??true;
    const metric=(label,n,limit,low=false)=>'<div'+((low?n<limit:n>limit)&&r.entries.length?' class="overquota"':'')+'><span>'+esc(label)+'</span><b>'+n+' / '+limit+'</b></div>';
    const [front,port,starboard]=v.arcs;
    const support=v.support.map(s=>metric("Support · "+s.name,s.needed,s.available)).join("");
    box.innerHTML='<details class="quotabox tourney"'+(expanded?" open":"")+'><summary>'+esc(Tournament.title(r,true))+' <span>BBGM · 415</span></summary>'+
      '<div class="tournament-grid">'+metric(tr("Корабли и эскадры","Ships & squadrons"),v.units,5,true)+
      (v.colossal?metric("Colossal",v.colossal,1):v.minCapital?metric(tr("Крупные корабли","Capital ships"),v.capital,v.minCapital,true):"")+
      metric("Nova Cannon",v.nova,1)+metric(tr("Корабли с минами","Mine carriers"),v.mines,2)+
      metric(tr("Ангары","Launch bays"),v.bays,v.bayLimit)+support+'</div>'+
      '<div class="lance-title">'+tr("Лансы 60 см","60cm Lances")+'</div><div class="lance-arcs">'+
      metric(tr("Левый борт","Port"),port,v.lanceLimit)+metric(tr("Нос","Front"),front,v.lanceLimit)+metric(tr("Правый борт","Starboard"),starboard,v.lanceLimit)+'</div>'+
      (support?'<p>'+tr("Support показывает, сколько кораблей нужно и сколько есть. Каждый корабль, включая резервный, может поддержать один другой корабль. Квоты резервов и союзников считаются отдельно.",
        "Support shows ships needed / available. Each ship, including a reserve, can support one other ship. Reserve and ally quotas are separate.")+'</p>':"")+
      '<p>'+tr("Перед турниром задайте имена кораблям и эскадрам эскортов (§1.3).","Name each ship or escort squadron before the tournament (§1.3).")+'</p></details>';
  }
  function squadFrame(unit,body){
    const type=Squadrons.label(unit),title=unit.name||type;
    const hint=tr("Название эскадры","Squadron name")+" · "+title;
    return '<section class="squad-frame'+(unit.kind==="k"?' skwadron':'')+'" data-squad="'+unit.key+'" aria-label="'+esc(Squadrons.heading(unit))+'">'+
      '<div class="squad-bar"><button type="button" class="squad-name" data-act="name-squad" data-id="'+unit.key+'" title="'+esc(hint)+'" aria-label="'+esc(hint)+'">'+
      '<span><strong>'+esc(title)+'</strong>'+(unit.name?'<small>'+esc(type)+'</small>':'')+'</span>'+
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="m14 5 5 5M3 21l5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L4 16z"/></svg></button>'+
      '<span class="squad-total">'+point(unit.total)+'<small>'+tr("Кораблей","Ships")+' · '+unit.size+'</small></span></div>'+body+'</section>';
  }
  function squadEditor(key){
    const unit=roster.squadrons.frames.get(key);
    if(!unit)return;
    open("squad",Squadrons.label(unit),'<form id="squad-form"><label class="field">'+tr("Название эскадры","Squadron name")+
      '<input id="squad-name" maxlength="100" autocomplete="off" value="'+esc(unit.name||"")+'" placeholder="'+esc(Squadrons.label(unit))+'"></label>'+
      '<p class="subtle">'+tr("Оставьте поле пустым, чтобы убрать название.","Leave this field empty to remove the name.")+'</p>'+
      '<div class="dialog-actions"><button type="submit" class="primary">'+t("Применить")+'</button>'+
      '<button type="button" class="secondary" data-act="close">'+tr("Отмена","Cancel")+'</button></div></form>');
    const input=$("squad-name");
    $("squad-form").onsubmit=event=>{
      event.preventDefault();
      Squadrons.rename(raw,key,input.value);
      draftChanged();close();
      document.querySelector('[data-act="name-squad"][data-id="'+key+'"]')?.focus({preventScroll:true});
    };
    input.focus();input.select();
  }
  function shipRows({i,copies}){
    const entry=copies.at(-1),framed=!!(entry.squadKey||entry.clanKey);
    function row(name,details,cost,option){
      const linked=option!==undefined;
      const edit=(copies.length>1?t("Настроить одну копию "):t("Настроить "))+name;
      const remove=(copies.length>1?t("Удалить одну копию "):t("Удалить корабль "))+name;
      return '<div class="roster-row'+(linked?' linked-escort':'')+'"><span class="row-id">'+(linked?'↳':String(i+1).padStart(2,"0"))+
        '</span><button class="entry-main" data-act="edit" data-id="'+esc(entry.id)+'" title="'+esc(edit)+'"><span class="form-name">'+esc(name)+
        '</span><div class="units">'+esc(details)+'</div></button><span class="form-points" title="'+copies.length+' × '+point(cost)+'">'+num(cost*copies.length)+
        '</span><button class="icon" data-act="edit" data-id="'+esc(entry.id)+'" aria-label="'+esc(edit)+'" title="'+esc(edit)+'">⋯</button>'+
        '<button type="button" class="icon danger" data-act="remove" data-id="'+esc(entry.id)+'" data-parent-option="'+(option??"")+
        '" aria-label="'+esc(remove)+'" title="'+esc(remove)+'">×</button></div>';
    }
    // Gravhooks are paid inside the Blackship. Split out their cost for display only.
    let hull=entry.total,attached="";
    if(framed&&entry.form.id==="Blackship"){
      entry.form.options.forEach((opt,j)=>{
        if(!opt.escort||!entry.counts[j])return;
        const cost=Roster.optionCost(opt,entry.counts[j],entry,roster);
        hull-=cost;
        attached+=row(opt.escort.name,opt.group,cost,j);
      });
    }
    return row(Roster.groupName(copies),Roster.composition(entry,roster,framed),hull)+attached;
  }
  function fleetRows(){
    let result="",clan,inner="";
    for(const block of roster.blocks){
      if(block.clan!==clan){
        if(clan)result+=squadFrame(clan,inner);
        clan=block.clan;inner="";
      }
      const rows=block.rows.map(shipRows).join("");
      const html=block.frame?squadFrame(block.frame,rows):rows;
      if(clan)inner+=html;else result+=html;
    }
    return result+(clan?squadFrame(clan,inner):"");
  }
  function renderSheet(decoded = Roster.decode(raw), keepFields=false) {
    roster = decoded;
    const title=$("roster-name");
    if(title.lang!==I18n.language||!title.firstElementChild){
      title.lang=I18n.language;
      title.innerHTML='<h2></h2>'+pencil("title");
    }
    title.firstElementChild.textContent=rosterName(raw);
    $("save-roster").disabled = library.has(raw.id) && !hasEdits;
    const remaining = raw.budget - roster.total;
    $("score").innerHTML = '<div class="score-card"><div class="score-number">' + num(roster.total) + ' <small class="inline-value">/ <span>' + point(raw.budget) +
      '</span>'+pencil("budget")+'</small></div><div class="meter' + (remaining < 0 ? ' over' : '') + '"><i style="width:' +
      Math.max(0, Math.min(100, roster.total * 100 / raw.budget)) + '%"></i></div><div class="score-caption"><span>' + t("Кораблей · ") +
      roster.activations.reduce((n,e)=>n+1+Fleet.gravEscorts(e).length,0) + '</span><span>' + (remaining >= 0 ? t("Осталось ") : t("Сверх лимита ")) + point(Math.abs(remaining)) + '</span></div></div>';
    if(roster.campaign)$("score").firstElementChild.insertAdjacentHTML("beforeend",'<div class="campaign-summary">'+esc(Campaign.details(roster))+'</div>');
    $("checks").innerHTML = roster.entries.length||roster.messages.length||roster.scenario||roster.tournament?.notes.length ? warningList(Roster.problems(roster)) +
      roster.reminders.map(s=>'<p class="subtle">'+esc(s)+'</p>').join("") : "";
    if (!roster.entries.length) {
      $("roster-list").innerHTML = '<div class="empty"><div class="empty-mark" aria-hidden="true"></div><strong>' + t("Ростер пока пуст") + '</strong><p>' + t("Выберите корабль в каталоге и нажмите «+».") + '</p></div>';
    } else {
      $("roster-list").innerHTML = fleetRows() + (roster.pool ? '<p class="group-note">'+esc(roster.pool)+'</p>' : "");
    }
    if(!keepFields)renderControls();
    tournamentPanel(roster);
    $("quota").innerHTML=Reference.quota(roster);
    Reference.render($("reference-body"),roster,esc);
  }
  function setChoice(item,name,value){
    // Shared links may have sparse choices, or share an array between copies.
    item.choices=item.choices.filter(c=>c[0]!==name);
    if(value)item.choices.push([name,value]);
  }
  function draftChanged() {
    hasEdits = true;
    let updated=Roster.decode(raw);
    if(roster&&Fleet.hasPrioress(roster)&&!Fleet.hasPrioress(updated)){
      for(const item of raw.entries)setChoice(item,"Melta Torpedoes",0);
      updated=Roster.decode(raw);
    }
    if(roster)Squadrons.reconcile(raw,roster,updated);
    renderSheet(updated);
  }
  function armies(newRoster = false) {
    open(newRoster ? "new" : "armies", newRoster ? t("Флот нового ростера") : t("Выбор флота"),
      '<label class="search"><i aria-hidden="true"></i><input id="army-search" type="search" aria-label="' + t("Найти флот") + '" placeholder="' + t("Найти флот…") + '"></label>' +
      '<div id="army-options"></div>');
    $("army-search").value = picker.query;
    filterArmies(picker.query);
    dialog.scrollTop = picker.top;
    const top = dialog.querySelector(".dialog-head").getBoundingClientRect().bottom;
    const firstVisible = [...dialog.querySelectorAll(".army-choice")].find(row => row.getBoundingClientRect().top >= top);
    (dialog.scrollTop && firstVisible ? firstVisible : $("army-search")).focus({preventScroll:true});
  }
  function filterArmies(value) {
    let last = "";
    const html = [];
    const searchable = text => text.normalize("NFD").toLowerCase().replace(/[\u0300-\u036f'’‘´]/g,"");
    const query = searchable(value.trim());
    let active = -1;
    for (const [slug, info] of Object.entries(ARMY_INDEX)) {
      const category=0;
      if (!searchable(info.title+" "+categories[category]+" "+(info.aliases || "")+" "+(info.menuEdition || "")).includes(query)) continue;
      if (active !== category) {
        html.push('<h3 class="category-heading category-'+category+'">' + esc(categories[category]) + '</h3>');
        active = category;
        last = "";
      }
      const {group, name} = faction(info);
      if (group !== last && group !== categories[category]) html.push('<h3 class="group-head">' + esc(group) + '</h3>');
      last = group;
      html.push('<button class="army-choice' + (slug === raw.army ? ' current' : '') + '" data-act="choose" data-army="' +
        esc(slug) + '"' + (slug === raw.army ? ' aria-current="true"' : '') + '><span>' + esc([name,info.menuEdition].filter(Boolean).join(" · ")) +
        '</span>' + armyPreview(slug) + '</button>');
    }
    $("army-options").innerHTML = html.join("") || '<p class="subtle">' + t("Флот не найден.") + '</p>';
  }
  function showLibrary() {
    const rows = [...library.values()].sort((a,b) => b.updated - a.updated).map(item => {
      const result = Roster.decode(item);
      return '<div class="library-item"><button class="library-open" data-act="load" data-id="' + esc(item.id) +
        '"><span><strong>' + esc(rosterName(item)) + '</strong>' +
        '<span class="subtle">' + esc(ARMY_INDEX[item.army].title) + ' · ' +
        num(result.total) + ' / ' + point(item.budget) + '</span></span>' + armyPreview(item.army) +
        '</button><button class="text-btn danger" data-act="remove-roster" data-id="' +
        esc(item.id) + '">' + t("Удалить") + '</button></div>';
    });
    open("library", t("Мои ростеры"), '<p class="dialog-intro subtle">' +
      (rows.length ? t("Здесь хранятся ростеры, сохранённые в этом браузере.") : t("Список пока пуст. Чтобы добавить ростер, нажмите «Сохранить» рядом с его названием.")) + '</p>' +
      rows.join("") + '<div class="dialog-actions">' + linkBtn("new",t("Новый ростер"),"primary") + linkBtn("import",t("Импорт JSON")) + '</div>');
  }
  function skwadronSelect(id,current,attrs=""){
    const groups=[...roster.squadrons.frames.values()].filter(f=>f.kind==="k").sort((a,b)=>a.no-b.no);
    const used=new Set(groups.map(f=>f.no));
    const option=(n,label)=>'<option value="'+n+'"'+(n===current?' selected':'')+'>№ '+n+esc(label)+'</option>';
    const existing=groups.map(f=>option(f.no,(f.name?" · "+f.name:"")+" · "+f.size+" "+tr("кор.","ships"))).join("");
    const fresh=Array.from({length:99},(_,i)=>i+1).filter(n=>!used.has(n)).map(n=>option(n,"")).join("");
    return '<label class="field">'+tr("Skwadron варлорда","Warlord’s Skwadron")+'<select id="'+id+'" '+attrs+'>'+
      existing+(fresh?'<optgroup label="'+tr("Новый Skwadron","New Skwadron")+'">'+fresh+'</optgroup>':"")+'</select></label>';
  }
  function addToSkwadron(form){
    open("clan",form.name,'<form id="clan-form">'+skwadronSelect("clan-number")+
      '<p class="subtle">'+tr("Выберите существующий Skwadron или новый номер. Состав и перебросы варлорда проверяются после добавления.",
      "Choose an existing Skwadron or a new number. Composition and Warlord re-rolls are checked after adding the ship.")+'</p>'+
      '<div class="details-foot"><strong>'+point(form.cost)+'</strong><button class="primary">'+tr("Добавить","Add")+'</button></div></form>');
    $("clan-form").onsubmit=event=>{
      event.preventDefault();
      const item=Roster.add(raw,form.section,form);
      setChoice(item,"Skwadron",Number($("clan-number").value));
      draftChanged();editor(item.id);
    };
  }
  const baseLabel=()=>tr("Большая база · 60 мм","Large base · 60mm");
  function escortBatch(form) {
    const room=3000-raw.entries.length;
    if(room<=0){notice(tr("Достигнут лимит в 3 000 записей.","The roster already has 3,000 entries."));return;}
    const clanz=form.options.some(o=>o.name==="Skwadron");
    const groups=new Map(),warlords=new Map();
    const prefix=Squadrons.gunship({form})?"g":"e";
    const squadName=n=>roster.squadrons.frames.get(prefix+n)?.name||"";
    const occupied=new Set();
    for(const unit of roster.squadrons.frames.values()){
      if(unit.kind==="e"||unit.kind==="g")occupied.add(unit.no);
      if(unit.kind===prefix)groups.set(unit.no,unit.size-Number(!!unit.combined));
    }
    if(clanz)for(const e of roster.entries)if(e.form.type==="E")
      warlords.set(Fleet.q(e,"Squadron"),Fleet.q(e,"Skwadron"));
    const next=Array.from({length:99},(_,i)=>i+1).find(n=>!occupied.has(n));
    const numbers=[...groups].sort(([a],[b])=>a-b).map(([n,count])=>
      '<button type="button" class="secondary" data-sq="'+n+'">№ '+n+(squadName(n)?' · '+esc(squadName(n)):'')+' · '+count+'</button>').join("");
    const fits=form.options.filter(o=>o.mountChoice&&o.groupMin===1);
    // Flat per-ship upgrades plus the shared RT skill. Exclude mandatory,
    // conditional and officer options, which are handled on individual ships.
    const options=form.options.filter(o=>o.batch!==false&&!o.group&&!o.conditional&&!o.min&&!o.hidden&&
      (o.max??1)===1&&!Campaign.officer(o)&&(!o.base||!Reference.baseRule({form,counts:form.options.map(()=>0)})));
    const extras=options.map((o,i)=>{
      const cost=o.cost?" · "+signed(o.cost)+(o.name==="Random Navy Crew Skill"?tr(" за эскадру"," per squadron"):""):"";
      return '<label class="ship-check"><input type="checkbox" data-batch="'+i+'">'+esc((o.base?baseLabel():o.name)+cost)+'</label>';
    }).join("");
    const field=(id,label,min,max,value)=>'<label class="field">'+label+
      '<input type="number" step="1" inputmode="numeric" id="'+id+'" min="'+min+'" max="'+max+'" required value="'+value+'"></label>';
    open("escorts",form.name,'<form id="escort-form"><p class="dialog-intro">'+esc(form.section)+' · '+point(form.cost)+tr(" за корабль"," per ship")+'</p>'+
      '<div class="escort-fields">'+field("escort-count",tr("Количество","Quantity"),1,room,1)+
      field("escort-number",tr("Номер эскадры","Squadron number"),0,99,0)+
      (clanz?skwadronSelect("escort-clan"):"")+'</div>'+
      '<div class="squad-links"><button type="button" class="secondary" data-sq="0">'+tr("Авто","Auto")+'</button>'+
      (next?'<button type="button" class="secondary" data-sq="'+next+'">'+tr("Новая","New")+' № '+next+'</button>':"")+numbers+'</div>'+
      '<p class="subtle">'+tr("0 — автоматическая группировка. У существующих эскадр рядом с номером указано число эскортов.",
        "0 groups escorts automatically. Existing squadrons show the number of escorts beside their number.")+'</p>'+
      '<div id="escort-naming" hidden><label class="field">'+tr("Название эскадры","Squadron name")+
      '<input id="escort-name" maxlength="100" autocomplete="off"></label></div>'+
      (fits.length?'<label class="field">'+tr("Оснащение для всех","Equipment for all")+
        '<select id="escort-fit"><option value="">'+tr("Выбрать позже","Choose later")+'</option>'+
        fits.map((o,i)=>'<option value="'+i+'">'+esc(o.name)+(o.cost?' · '+signed(o.cost):'')+'</option>').join("")+'</select></label>':"")+
      (extras?'<fieldset class="batch-options"><legend>'+tr("Опции для всех","Upgrades for all")+'</legend>'+extras+'</fieldset>':"")+
      '<div class="details-foot"><strong id="escort-total" aria-live="polite"></strong><button class="primary" type="submit">'+tr("Добавить","Add")+'</button></div></form>');
    const batch=$("escort-form"),qty=$("escort-count"),number=$("escort-number");
    const fit=()=>fits[$("escort-fit")?.value];
    const upgrades=()=>Array.from(batch.querySelectorAll("[data-batch]:checked"),el=>options[Number(el.dataset.batch)]);
    function choices(){
      const selected={Squadron:number.valueAsNumber};
      if(clanz)selected.Skwadron=Number($("escort-clan").value);
      if(fit())selected[fit().name]=1;
      for(const o of upgrades())selected[o.name]=1;
      return selected;
    }
    function preview(){
      const n=qty.valueAsNumber,price=form.cost+(fit()?.cost||0)+upgrades().reduce((s,o)=>s+o.cost,0);
      let text="—";
      if(qty.validity.valid&&number.validity.valid){
        text=n+" × "+num(price)+" = "+point(n*price);
        if(choices()["Random Navy Crew Skill"]){
          const copy={...raw,entries:[...raw.entries]};
          Roster.addEscorts(copy,form,n,choices());
          text=tr("Всего · ","Total · ")+point(Roster.decode(copy).total-roster.total);
        }
      }
      $("escort-total").textContent=text;
      for(const b of batch.querySelectorAll("[data-sq]"))b.setAttribute("aria-pressed",String(Number(b.dataset.sq)===number.valueAsNumber));
    }
    const typedNames=new Map();
    $("escort-name").oninput=()=>typedNames.set(number.valueAsNumber,$("escort-name").value);
    function selectSquad(){
      $("escort-naming").hidden=!number.validity.valid||!number.valueAsNumber;
      $("escort-name").value=typedNames.get(number.valueAsNumber)??squadName(number.valueAsNumber);
      const warlord=warlords.get(number.valueAsNumber);
      if(warlord&&number.valueAsNumber)$("escort-clan").value=warlord;
      preview();
    }
    batch.oninput=event=>event.target===number?selectSquad():preview();
    batch.onclick=event=>{
      const b=event.target.closest("[data-sq]");
      if(b){number.value=b.dataset.sq;selectSquad();}
    };
    batch.onsubmit=event=>{
      event.preventDefault();
      if(!batch.reportValidity()||raw.entries.length+qty.valueAsNumber>3000)return;
      const selected=choices(),count=qty.valueAsNumber;
      const added=Roster.addEscorts(raw,form,count,selected);
      if(selected.Squadron&&typedNames.has(selected.Squadron))Squadrons.rename(raw,prefix+selected.Squadron,typedNames.get(selected.Squadron));
      draftChanged();close();
      if(count===1)editor(added[0].id);
      else notice(t("Добавлено · ")+count+" × "+form.name);
    };
    preview();qty.focus();qty.select();
  }
  function campaignFields(){
    const hereticus=["gothic","armageddon","bastion","obscurus","calixis","crusade","dominion"].includes(raw.army);
    const indices=new Map(raw.entries.map((entry,i)=>[entry.id,i]));
    const ships=roster.groups.flatMap((copies,row)=>copies.map((e,j)=>{
      const i=indices.get(e.id),selected=raw.entries[i].player;
      if(!Campaign.possible(e)&&!selected)return "";
      const number=(row+1)+(copies.length>1?"."+(j+1):"");
      return '<option value="'+i+'"'+(selected?' selected':'')+'>'+number+'. '+esc(e.customName||e.name)+'</option>';
    })).join("");
    return '<fieldset id="campaign-fields"><legend>'+tr("Кампания","Campaign")+'</legend>'+
      '<label class="field">Renown<input id="renown" type="number" step="1" min="1" max="9007199254740991" required value="'+(raw.renown??1)+'"></label>'+
      '<label class="field" id="flagship-field"'+(Campaign.canLead(raw.army,raw.budget)?'':' hidden')+'>'+tr("Флагман игрока","Player flagship")+'<select id="player-flagship">'+
      '<option value="auto">'+tr("Авто · командующий или самый дорогой корпус","Auto · commander or most expensive hull")+'</option>'+
      '<option value="none"'+(raw.noPlayer?' selected':'')+'>'+tr("Без флагмана игрока","Player flagship absent")+'</option>'+ships+'</select></label>'+
      (Campaign.chaos(raw.army)?'<label class="field">'+tr("Таблица продвижения","Promotion table")+'<select id="campaign-god"><option value="">Chaos Undivided</option>'+
        Campaign.gods.map(g=>'<option'+(g===raw.god?' selected':'')+'>'+g+'</option>').join("")+'</select></label>':"")+
      (raw.army==="clanz"?'<p class="subtle">'+tr(
        "Варлорды","Warlords")+" · "+roster.entries.filter(Fleet.commander).length+" / "+Math.ceil(raw.budget/500)+". "+
        (roster.entries.some(e=>e.player)?tr("Варлорд игрока уже учтён. ","The player’s Warlord is already counted. "):"")+
        tr("Отметьте Warlord в карточке одного корабля каждого Skwadron. Назначение бесплатно.","Check Warlord on one ship per Skwadron. The appointment is free.")+' BBGM 287</p></fieldset>':
      '<p class="subtle">'+tr("Командующий игрока бесплатный. Renown определяет его ранг, Leadership и перебросы. Остальные офицеры доступны через Appeals. ","The player commander is free. Renown sets rank, Leadership and re-rolls. Other officers are available through Appeals. ")+
      (hereticus?tr("Для свиты выберите Hereticus в командовании корабля. ","Choose a Hereticus commander on the ship to select a retinue. "):"")+
      tr("Награды Appeals отмечайте у выбранных улучшений.","Mark Appeals on the upgrades you received.")+' BBGM 369, 373–374, 378–381</p></fieldset>');
  }
  function pencil(key){
    const label=key==="title"?tr("Изменить название ростера","Edit roster name"):tr("Изменить лимит очков","Edit points limit");
    return '<button type="button" class="pencil" data-act="edit-field" data-field="'+key+'" title="'+label+'" aria-label="'+label+'">'+
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 16 16.5 3.5a2.8 2.8 0 0 1 4 4L8 20l-5 1zM14 6l4 4"/></svg></button>';
  }
  function editField(button){
    const key=button.dataset.field,title=key==="title",preset=!title&&raw.campaign;
    const slot=button.parentElement,display=button.previousElementSibling;
    const input=document.createElement(preset?"select":"input");
    input.id=title?"roster-title":preset?"campaign-size":"budget";
    input.setAttribute("aria-label",button.title);
    if(preset){
      if(!Campaign.sizes[raw.budget]){
        const previous=new Option(point(raw.budget),raw.budget);
        previous.disabled=true;input.add(previous);
      }
      for(const [v,name] of Object.entries(Campaign.sizes))input.add(new Option(point(+v)+" · "+name,v));
    }else if(title){
      input.maxLength=200;input.placeholder=t("Новый ростер");
    }else{
      input.type="number";input.min=1;input.max=Number.MAX_SAFE_INTEGER;input.required=true;
    }
    input.value=raw[key];
    display.hidden=button.hidden=true;
    const done=document.createElement("button");
    done.type="button";done.className="pencil";done.textContent="✓";
    done.setAttribute("aria-label",t("Применить"));
    slot.append(input,done);
    const finish=(commit,focus=false)=>{
      if(!input.isConnected)return;
      if(commit&&!input.validity.valid){
        if(focus){input.reportValidity();return;}
        commit=false;notice(tr("Лимит не изменён. Введите целое число от 1.","Limit unchanged. Enter a positive integer."));
      }
      const value=title?input.value.trim():Number(input.value);
      input.onblur=done.onblur=slot.onkeydown=null;
      input.remove();done.remove();display.hidden=button.hidden=false;
      if(commit&&raw[key]!==value){
        raw[key]=value;
        hasEdits=true;
        if(title)display.textContent=rosterName(raw);
        else {renderCatalogue();renderSheet();}
      }
      $("save-roster").disabled=library.has(raw.id)&&!hasEdits;
      if(focus)document.querySelector('[data-field="'+key+'"]').focus({preventScroll:true});
    };
    input.oninput=()=>{$("save-roster").disabled=false;};
    if(preset)input.onchange=()=>finish(true,true);
    slot.onkeydown=event=>{
      if(event.isComposing)return;
      if(["Enter","Escape"].includes(event.key)){
        event.preventDefault();finish(event.key==="Enter",true);
      }
    };
    done.onclick=()=>finish(true,true);
    input.onblur=done.onblur=event=>{if(!slot.contains(event.relatedTarget))finish(true);};
    input.focus();if(!preset)input.select();
  }
  function renderControls(){
    function picker(id,label,choices,current){
      $(id+"-label").textContent=label;
      const select=$(id==="scenario"?id:"fleet-"+id);
      select.replaceChildren(...Object.entries(choices).map(([v,name])=>new Option(name,v)));
      select.value=current;
    }
    picker("mode",tr("Режим","Mode"),{
      tournament:tr("Турнир","Tournament"),campaign:tr("Кампания","Campaign"),free:tr("Без ограничений","Unrestricted")
    },roster.campaign?"campaign":roster.tournament?"tournament":"free");
    picker("scenario",tr("Сценарные покупки","Scenario purchases"),{"":tr("Без сценария","No scenario"),...Scenarios.names},raw.scenario?.id||"");
    picker("sort",tr("Порядок кораблей","Ship order"),{
      "":tr("По добавлению","As added"),desc:tr("Сначала дорогие","Highest price first"),
      asc:tr("Сначала дешёвые","Lowest price first"),type:tr("По типу","By type")
    },raw.sort||"");
    $("fleet-sort").parentElement.hidden=!roster.entries.length;
    $("campaign-options").innerHTML=raw.campaign?campaignFields():"";
    $("scenario-fields").innerHTML=Scenarios.controls(roster,raw.scenario?.id,raw.scenario||{},esc);
  }
  $("fleet-mode").onchange=event=>{
    const mode=event.target.value;
    delete raw.noTournament;delete raw.tournamentRules;delete raw.campaign;
    if(mode==="campaign"){
      raw.campaign=true;
      raw.renown??=1;
    }else if(mode==="tournament")raw.tournamentRules=true;
    hasEdits=true;renderAll();
    if(raw.campaign&&!Campaign.sizes[raw.budget])editField(document.querySelector('[data-field="budget"]'));
  };
  $("fleet-sort").onchange=event=>{
    if(event.target.value)raw.sort=event.target.value;else delete raw.sort;
    draftChanged();
  };
  $("scenario").onchange=event=>{
    const id=event.target.value;
    if(raw.scenario?.id==="ex"&&id!=="ex")for(const entry of raw.entries)setChoice(entry,"Exterminator",0);
    if(id)raw.scenario={id};else delete raw.scenario;
    draftChanged();
  };
  $("campaign-options").onchange=event=>{
    const {id,value}=event.target;
    if(id==="campaign-god"){
      if(value)raw.god=value;else delete raw.god;
    }else if(id==="player-flagship"){
      if(value==="none")raw.noPlayer=true;else delete raw.noPlayer;
      raw.entries.forEach((v,i)=>{if(String(i)===value)v.player=true;else delete v.player;});
    }else return;
    draftChanged();
  };
  // Keep the active numeric control mounted while points and checks refresh.
  const fields=document.querySelector(".fleet-options");
  fields.addEventListener("input",({target})=>{
    if(target.id!=="renown"&&target.dataset.scenario===undefined)return;
    const n=target.type==="checkbox"?Number(target.checked):target.value===""&&!target.validity.badInput?0:target.valueAsNumber;
    if(!Number.isSafeInteger(n)||n<0)return;
    if(target.id==="renown"){
      if(n<1)return;
      raw.renown=n;
    }else{
      if(n>99999)return;
      if(n)raw.scenario[target.dataset.scenario]=n;
      else delete raw.scenario[target.dataset.scenario];
    }
    hasEdits=true;renderSheet(Roster.decode(raw),true);
  });
  fields.addEventListener("focusout",({target})=>{
    if(target.id==="renown")target.value=raw.renown??1;
    else if(target.dataset.scenario!==undefined&&target.type!=="checkbox")target.value=raw.scenario?.[target.dataset.scenario]||0;
  });
  function editor(id, keep = false) {
    const e = roster.entries.find(entry => entry.id === id);
    if (!e) { close(); return; }
    const oldScroll = dialog.scrollTop;
    const focused = document.activeElement?.dataset;
    const opts = Roster.options(e.form);
    // Campaign officers are roles, never a choice of paid ranks. Use an
    // existing catalogue option for save/restore and the Appeals marker.
    function officerRow(i){
      const o=opts[i],group=o.group;
      const indices=group?mounts.get(group):[i];
      if(indices[0]!==i)return "";
      const active=indices.find(j=>e.counts[j]);
      const lead=o.name==="Lead main fleet";
      const player=e.player&&group==="Commander";
      const heretic=j=>opts[j].name.startsWith("Hereticus")||opts[j].name==="Lead main fleet";
      const choices=[];
      const option=(value,label,selected)=>choices.push('<option value="'+value+'"'+(selected?' selected':'')+'>'+esc(label)+'</option>');
      if(player){
        const inq=indices.find(heretic);
        if(inq===undefined)return "";
        option("",tr("Командующий игрока","Player commander")+" · Renown",!e.promotion?.retinue);
        option("player-"+inq,"Ordo Hereticus · Renown",!!e.promotion?.retinue);
      }else{
        option("","—",active===undefined);
        if(lead&&!roster.noPlayer)option("player-"+i,tr("Командующий игрока","Player commander")+" · Renown",!!e.player);
        const roles=new Set();
        for(const j of indices){
          const x=opts[j];
          if(!Campaign.eligible(x)||x.name==="Abaddon")continue;
          const label=heretic(j)?"Hereticus Inquisitor":group?"Fleet Commander":x.name;
          if(roles.has(label))continue;
          if(group==="Commander"&&!heretic(j)&&!Campaign.canRequestCommander(roster,e)&&
             !(e.officerAward&&!e.inquisitorAward))continue;
          roles.add(label);
          const selected=active!==undefined&&Campaign.awarded(e,opts[active].name)&&heretic(active)===heretic(j);
          option("award-"+(selected?active:j),label+" · Appeals",selected);
        }
      }
      if(choices.length<2)return "";
      return '<label class="edit-row mount-select"><span class="form-name">'+esc(group||o.name)+
        '</span><select data-act="campaign-officer" data-opt="'+i+'">'+choices.join("")+'</select></label>';
    }
    function awardToggle(i){
      if(!roster.campaign||i===undefined||!e.counts[i])return "";
      const opt=opts[i],awarded=Campaign.awarded(e,opt.name);
      if(!Campaign.eligible(opt)||!awarded&&Campaign.included(e,opt))return "";
      const price=Roster.listCost(opt,e.counts[i],e,roster);
      if(!awarded&&price<=0)return "";
      const label=tr("Получено в кампании","Received in campaign");
      return '<label class="campaign-award"><input type="checkbox" data-appeal="'+i+'" aria-label="'+
        esc(label+" · "+opt.name)+'"'+(awarded?' checked':'')+'>'+label+
        '<span>Appeals'+(awarded?' · '+point(price)+' → '+point(0):'')+'</span></label>';
    }
    const mounts = new Map();
    opts.forEach((opt,i) => {
      if (!opt.mountChoice || opt.hidden) return;
      if (!mounts.has(opt.group)) mounts.set(opt.group, []);
      mounts.get(opt.group).push(i);
    });
    const rows = opts.map((opt, i) => {
      if (opt.hidden || roster.campaign&&(Campaign.reRoll(opt)||opt.name==="Main Pirate Captain")) return "";
      if(opt.base||opt.name==="Skwadron")return "";
      if(roster.campaign&&Campaign.clanWarlord(e,opt)){
        return '<label class="edit-row option-toggle"><span><span class="form-name">Warlord</span><span class="subtle">'+
          (e.player?tr("Варлорд игрока · Renown","Player’s Warlord · Renown"):t("Без доплаты")+' · Skwadron '+Fleet.q(e,"Skwadron"))+
          '</span></span><input type="checkbox" data-act="upgrade" data-opt="'+i+'" aria-label="Warlord"'+
          (e.player?' checked disabled':e.counts[i]?' checked':'')+'></label>';
      }
      if (roster.campaign&&Campaign.officer(opt))return officerRow(i);
      if(opt.name==="Carrier"&&Squadrons.gunship(e)){
        const current=e.counts[i],hosts=roster.entries.filter(Squadrons.carrier);
        const auto=tr("Авто","Auto")+(!current&&e.carrier?" · #"+e.carrier:"");
        const values=new Map([[0,auto]]);
        for(const host of hosts){
          const [type,n]=Squadrons.hooks(host);
          values.set(host.carrier,"#"+host.carrier+" · "+(host.customName||host.name)+" · "+n+" × "+type);
        }
        if(!values.has(current))values.set(current,"#"+current+" · "+tr("носитель удалён","missing carrier"));
        const choices=[...values].map(([value,label])=>'<option value="'+value+'"'+(current===value?' selected':'')+'>'+esc(label)+'</option>').join("");
        return '<label class="edit-row mount-select"><span class="form-name">'+tr("Носитель","Carrier")+'</span><select data-opt="'+i+'" data-act="carrier">'+choices+'</select></label>';
      }
      if(opt.name==="Exterminator"&&roster.scenario==="ex"&&!Reference.exempt(e)){
        const prows=Reference.arms(e,false,true).filter(row=>/^Prow/i.test(row[0]));
        if(!prows.length&&!e.counts[i])return "";
        return '<label class="edit-row mount-select"><span class="form-name">Exterminator · '+tr("заменить","replace")+'</span><select data-opt="'+i+'" data-act="amount-select">'+
          ['—',...prows.map(row=>row[0])].map((label,n)=>'<option value="'+n+'"'+(e.counts[i]===n?' selected':'')+'>'+esc(label)+'</option>').join("")+'</select></label>';
      }
      if(opt.name==="Random Navy Crew Skill"&&e.crewShared&&!e.counts[i])
        return '<div class="edit-row"><span>Random Navy Crew Skill</span><span class="subtle">'+tr("Уже куплено для эскадры","Already purchased for this squadron")+'</span></div>';
      if(!e.counts[i]&&e.form.fleet==="black"&&e.form.id!=="Terminus"&&!Fleet.q(e,"Chaos Space Marines")&&(opt.group==="Legion"||opt.name==="Thunderhawks"||!roster.campaign&&opt.name==="Terminator Boarding Party"))return "";
      if(!e.counts[i]&&opt.retinue&&!Fleet.q(e,"Hereticus Inquisitor")&&!Fleet.q(e,"Hereticus Lord Inquisitor"))return "";
      if(!e.counts[i]&&opt.name==="Radical"&&e.form.id!=="Blackship"&&!Fleet.commander(e)?.name.includes("Inquisitor"))return "";
      if(!e.counts[i]&&opt.group==="Re-rolls"&&(!Fleet.commander(e)||Fleet.commander(e).name.includes("Hereticus")))return "";
      if (opt.conditional && !opt.mountChoice && !e.counts[i] && !Roster.maximum(opt,e,roster)) return "";
      if (opt.mountChoice) {
        const indices = mounts.get(opt.group);
        const selected = indices.filter(j => e.counts[j] > 0);
        // Keep individual controls for repairing malformed imports with multiple selections.
        if (selected.length <= 1 && selected.every(j=>e.counts[j] === 1)) {
          if (indices[0] !== i) return "";
          const choices = indices.filter(j => e.counts[j] || Roster.maximum(opts[j],e,roster)>0).map(j => {
            const x = opts[j], w = x.weapon;
            const slot=Campaign.openSlot(e,x);
            const cost=slot?0:Roster.optionCost(x,1,e,roster);
            const label = (x.label||x.name) + (cost ? " · " + signed(cost) : slot&&e.inquisitorAward ? " · Appeals" : slot||Campaign.included(e,x) ? " · Renown" : "");
            return '<option value="' + j + '"' + (e.counts[j] ? ' selected' : '') + '>' + esc(label) + '</option>';
          });
          if (!choices.length) return "";
          const empty = '<option value=""' + (selected.length ? '' : ' selected') + '>'+esc(opt.defaultLabel||"—")+'</option>';
          return '<label class="edit-row mount-select"><span class="form-name">' + esc(opt.group) +
            '</span><select data-act="mount" data-opt="' + i + '" data-selected="' + (selected[0] ?? '') +
            '">' + empty + choices.join("") + '</select></label>'+awardToggle(selected[0]);
        }
      }
      const qty = e.counts[i], step = opt.step || 1, min = opt.min || 0, max = Roster.maximum(opt, e, roster);
      const name = esc(catalogueText(opt.label || opt.name));
      if(!qty&&e.promotion?.grants.includes(opt.name))
        return '<div class="edit-row"><span class="form-name">'+name+'</span><span class="subtle">Renown · '+tr("уже включено","included")+'</span></div>';
      const curCost = Roster.optionCost(opt, qty, e, roster);
      const label = !qty&&Campaign.openSlot(e,opt) ? point(0)+(e.inquisitorAward?" · Appeals":" · Renown") :
        qty && curCost!==Roster.listCost(opt,qty,e,roster) ? point(curCost)+(Campaign.included(e,opt)||e.promotion?.retinue&&opt.retinue?" · Renown":"") :
        opt.price ? (qty ? signed(curCost) + t(" за ") + qty : signed(Roster.optionCost(opt, step, e, roster)) + t(" за ") + step) :
        opt.cost ? signed(opt.cost) + (max > 1 ? t(" / шт.") : "") : t("Без доплаты");
      const facts = [label, catalogueText(opt.group || ""), catalogueText(opt.note || "")].filter(Boolean).map(esc).join(" · ");
      // Keep counters for repeatable options and for repairing invalid quantities.
      if(max<=1&&qty<=1&&step===1&&!opt.mountChoice){
        return '<label class="edit-row option-toggle"><span><span class="form-name">'+name+'</span><span class="subtle">'+facts+
          '</span></span><input type="checkbox" data-act="upgrade" data-opt="'+i+'" aria-label="'+name+'"'+
          (qty?' checked':'')+((qty&&min||!qty&&!max)?' disabled':'')+'></label>'+awardToggle(i);
      }
      return '<div class="edit-row"><div><div class="form-name">' + name + '</div><div class="subtle">' + facts +
        '</div></div><div class="qty"><button data-act="minus" data-opt="' + i + '" aria-label="' + t("Убрать ") + name + '"' +
        (qty <= min ? ' disabled' : '') + '>−</button><input class="amount-input" type="number" step="' + step + '" min="' + min +
        '" data-opt="' + i + '" data-act="amount" aria-label="' + t("Количество ") + name + '" value="' + qty +
        '"><button data-act="plus" data-opt="' + i + '" aria-label="' + t("Добавить ") + name + '"' +
        (qty + step > max ? ' disabled' : '') + '>+</button></div></div>'+awardToggle(i);
    }).join("");
    const clan=opts.findIndex(o=>o.name==="Skwadron"),base=opts.findIndex(o=>o.base);
    const required=Reference.baseRule(e);
    const acquisition=e.form.otherSection?'<label class="field">'+tr("Способ найма","Recruitment")+
      '<select data-act="bastion-source"><option value="demi">Demiurg · p. 310</option><option value="guest"'+
      (e.form.mode==="guest"?' selected':'')+'>Rogue Trader detachment · p. 185</option></select></label>':"";
    const baseControl=base<0?"":'<label class="ship-check base-choice"><input type="checkbox" data-act="large-base" data-opt="'+base+'"'+
      (Reference.largeBase(e)?' checked':'')+(required?' disabled':'')+'>'+baseLabel()+
      (required?'<small>'+tr("Обязательно","Required")+' · '+esc(required)+'</small>':
        opts[base].name==="Traktor Field"?'<small>Traktor Field · BBGM 269</small>':'')+'</label>';
    const body = (clan<0?"":skwadronSelect("ship-clan",e.counts[clan],'data-act="amount-select" data-opt="'+clan+'"'))+
      acquisition+'<p class="dialog-intro">' + esc(Roster.composition(e, roster)) + '</p><p class="subtle">' + t("Базовая стоимость · ") + point(e.form.cost) + '</p>' +
      (e.form.note ? '<p class="subtle">' + Reference.source(e.form,esc)+Reference.restrictions(e.form,roster,esc) + '</p>' : '') + warningList(e.messages, true) + Reference.detail(e,esc) +
      baseControl+(rows ? '<h3 class="group-head">' + t("Конфигурация и командование") + '</h3>' + rows : '') +
      '<details class="formation-notes"><summary>'+t("Имя и описание корабля")+'</summary>'+
      '<label class="field">'+t("Название корабля")+'<input data-entry-field="customName" maxlength="120" value="'+esc(e.customName || "")+'"></label>'+
      '<label class="field">'+t("Описание корабля")+'<textarea data-entry-field="description" maxlength="1200">'+esc(e.description || "")+'</textarea></label></details>'+
      '<div class="details-foot"><strong>' + t("Стоимость · ") + point(e.total) + '</strong>' + linkBtn("close",t("Готово"),"primary") +
      '</div><div class="dialog-actions">' + (e.form.retired?"":linkBtn("duplicate",t("Дублировать корабль"))) + linkBtn("remove",t("Убрать из ростера"),"text-btn danger") + '</div>';
    editing = id;
    open("editor", e.name, body);
    if (keep) {
      dialog.scrollTop = oldScroll;
      if (focused?.opt !== undefined && ["minus","plus","amount","mount","large-base","upgrade","amount-select"].includes(focused.act)) {
        dialog.querySelector('[data-act="' + focused.act + '"][data-opt="' + Number(focused.opt) + '"]')?.focus({preventScroll:true});
      }
    }
  }
  function setQty(index, val) {
    const e = roster.entries.find(entry => entry.id === editing);
    const opts = Roster.options(e.form), opt = opts[index];
    const min = opt.min || 0, max = Math.max(min, Roster.maximum(opt, e, roster)), step = opt.step || 1;
    if (!Number.isSafeInteger(val) || val < min || (val - min) % step !== 0 || (val > max && val >= e.counts[index])) {
      editor(editing, true); return;
    }
    const counts = (e.savedCounts||e.counts).slice();
    counts[index] = val;
    if (val === 1 && opt.group && (opt.groupMax ?? 1) === 1) {
      opts.forEach((other, j) => { if (j !== index && other.group === opt.group) counts[j] = 0; });
    }
    // Clear dependent choices only when the corresponding model has disappeared.
    // Saved/imported data stays untouched until the user edits this formation.
    const next={...e,counts};
    if(opt.name==="Exterminator")next.exterminator=val;
    opts.forEach((x,i)=>{
      if (counts[i] && x.configuration && x.conditional && x.limit && !x.limit(next,roster) && x.limit(e,roster)) counts[i]=0;
    });
    if(opt.name==="Carrier"){
      if(Squadrons.gunship(e)&&val){
        const host=roster.entries.find(h=>Squadrons.carrier(h)&&h.carrier===val);
        if(host)setChoice(raw.entries.find(item=>item.id===host.id),"Carrier",val);
      }else if(Squadrons.carrier(e)&&e.carrier){
        for(const [j,g] of roster.entries.entries())
          if(Squadrons.gunship(g)&&Squadrons.number(g)===e.carrier)setChoice(raw.entries[j],"Carrier",val);
      }
    }
    if(opt.name==="Random Navy Crew Skill"&&e.form.type==="E"&&e.crewPeers){
      for(const item of raw.entries)if(e.crewPeers.includes(item.id))setChoice(item,opt.name,0);
    }
    const item=raw.entries.find(item=>item.id===editing);
    item.choices=opts.map((o,i)=>[o.name,counts[i],i]);
    if(item.appeals){
      item.appeals=item.appeals.filter(name=>item.choices.some(c=>c[0]===name&&c[1]));
      if(!item.appeals.length)delete item.appeals;
    }
    draftChanged(); editor(editing, true);
  }
  function exportPanel() {
    const shareable = /^https?:$/.test(location.protocol) && !["127.0.0.1","localhost","[::1]"].includes(location.hostname);
    const select=(key,label,values,current)=>'<label class="field">'+t(label)+'<select data-report="'+key+'">'+
      Object.entries(values).map(([v,name])=>'<option value="'+v+'"'+(v===current?' selected':'')+'>'+t(name)+'</option>').join("")+'</select></label>';
    open("export", t("Экспорт ростера"),select("format","Формат",{html:"HTML",txt:"Обычный текст",md:"Markdown",bbcode:"BBCode"},reportFormat)+
      '<details class="report-settings"><summary>'+t("Настройки документа")+'</summary><div class="report-grid">'+
      Object.entries(reportFields).map(([key,[label,values]])=>select(key,label,values,reportOptions[key])).join("")+'</div>'+
      [["references","Ссылки на источники"],["indent","Отступы"]].map(([key,label])=>'<label class="house-check"><input type="checkbox" data-report="'+key+'"'+
        (reportOptions[key]?' checked':'')+'>'+t(label)+'</label>').join("")+'</details>'+
      '<div id="report-preview" class="report-preview" role="region" aria-label="'+t("Предпросмотр")+'"></div>'+
      '<textarea readonly class="export-copy" id="export-text" aria-label="'+t("Текст ростера")+'"></textarea>'+
      '<div class="dialog-actions">'+linkBtn("report-download",t("Скачать документ"),"primary")+linkBtn("pdf",t("Скачать PDF"))+
      linkBtn("report-print",t("Печать"))+linkBtn("copy",t("Копировать текст"))+'</div>'+
      '<div class="dialog-actions">'+linkBtn("json",t("Скачать JSON"))+(shareable?linkBtn("share",t("Ссылка на ростер")):"")+'</div>');
    renderReportPreview();
  }
  function renderReportPreview() {
    const blocks=RosterReport.build(raw,roster,reportOptions);
    const formatted=reportFormat==="html";
    $("report-preview").hidden=!formatted;
    $("report-preview").innerHTML=formatted ? RosterReport.html(blocks,reportOptions) : "";
    $("export-text").hidden=formatted;
    $("export-text").value=RosterReport.text(blocks,reportOptions,reportFormat);
    dialog.querySelector('[data-act="report-download"]').textContent=t("Скачать")+" "+({html:"HTML",md:"Markdown",txt:"TXT",bbcode:"BBCode"}[reportFormat]);
  }
  function shareUrl() {
    const url = new URL(location.href);
    url.pathname=url.pathname.replace(/\/index\.html$/,"/");
    url.search="";
    url.hash=RosterShare.encode(raw,roster);
    return url.href;
  }
  function readShared() {
    if (!RosterShare.matches(location.hash)) return;
    try {
      const item = RosterShare.decode(location.hash);
      item.id = Roster.uuid();
      for (const entry of item.entries) entry.id = Roster.uuid();
      Roster.decode(item);
      switchTo(item, true);
      notice(t("Ростер из ссылки открыт"));
    } catch { storageWarning("Не удалось прочитать ссылку на ростер. Попробуйте импортировать файл JSON."); }
  }
  function download(blob,ext,name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = (name.replace(/[\\/:*?"<>|\u0000-\u001f]/g,"_") || "BBGM") + "." + ext;
    document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  function printRoster() {
    if (roster) $("printout").innerHTML=RosterReport.html(RosterReport.build(raw,roster,reportOptions),reportOptions);
  }

  document.addEventListener("click", async event => {
    const button = event.target.closest("[data-act]");
    if (!button || !raw) return;
    const {act, id, opt} = button.dataset;
    if (act === "close") close();
    if (act === "builder") { close(); navigate(); }
    if (act === "armies" || act === "new") armies(act === "new");
    if (act === "library") showLibrary();
    if (act === "toggle-roster") {
      const content = $("roster-content");
      content.hidden = !content.hidden;
      button.setAttribute("aria-expanded", String(!content.hidden));
      button.textContent = content.hidden ? t("Развернуть") : t("Свернуть");
    }
    if (act === "save") saveRoster();
    if (act === "load") { navigate("builder"); switchTo(library.get(id)); }
    if (act === "choose") {
      navigate("builder");
      const slug = button.dataset.army;
      if (modal !== "new" && slug === raw.army) close();
      else {
        const saved = modal !== "new" && [...library.values()].filter(x => x.army === slug).sort((a,b) => b.updated - a.updated)[0];
        switchTo(saved || Roster.create(slug));
      }
    }
    if (act === "add") {
      const section = ARMIES.get(raw.army).sections[Number(button.dataset.section)], form = section.forms[Number(button.dataset.form)];
      if(Fleet.batchShip(form))return escortBatch(form);
      if(form.fleet==="clanz")return addToSkwadron(form);
      const item = Roster.add(raw, section.name, form);
      draftChanged();
      if (Roster.options(form).length) editor(item.id);
      else notice(t("Добавлено · ") + form.name);
    }
    if (act === "name-squad") squadEditor(id);
    if (act === "edit") editor(id);
    if(act==="edit-field")editField(button);
    if (act === "plus" || act === "minus") {
      const e = roster.entries.find(item => item.id === editing), index = Number(opt);
      const step = Roster.options(e.form)[index].step || 1;
      setQty(index, e.counts[index] + (act === "plus" ? step : -step));
    }
    if (act === "duplicate") {
      const item = structuredClone(raw.entries.find(item => item.id === editing));
      if(Squadrons.carrier(roster.entries.find(e=>e.id===editing)))setChoice(item,"Carrier",0);
      delete item.appeals;delete item.player;
      item.id = Roster.uuid(); raw.entries.push(item);
      draftChanged(); close(); notice(t("Корабль продублирована"));
    }
    if (act === "remove") {
      const index = raw.entries.findIndex(item => item.id === (id ?? editing));
      if (index < 0) return;
      const row = roster.groups.findIndex(copies => copies.some(entry => entry.id === raw.entries[index].id));
      if (button.dataset.parentOption) {
        const parent = roster.entries[index], option = Number(button.dataset.parentOption);
        raw.entries[index].choices = Roster.options(parent.form).map((o,i)=>[o.name,i===option ? 0 : (parent.savedCounts||parent.counts)[i],i]);
      } else {
        if(raw.entries[index].player)raw.noPlayer=true;
        raw.entries.splice(index,1);
      }
      draftChanged(); close();
      const buttons = $("roster-list").querySelectorAll('.roster-row:not(.linked-escort) .icon[data-act="remove"]');
      (buttons[row] || buttons[row - 1] || $("save-roster")).focus({preventScroll:true});
    }
    if (act === "remove-roster") {
      open("confirm",t("Удалить ростер?"), '<p>' + esc(rosterName(library.get(id))) + t(" будет удалён из этого браузера.") + '</p><div class="dialog-actions">' +
        linkBtn("library",t("Отмена")) + '<button class="secondary danger" data-act="confirmed" data-id="' + esc(id) + '">' + t("Удалить ростер") + '</button></div>');
    }
    if (act === "confirmed") {
      try {
        if (!localStorage.getItem(migratedKey)) localStorage.removeItem(oldPrefix + id);
        localStorage.removeItem(prefix + id);
        if (localStorage.getItem(activeKey) === id) localStorage.removeItem(activeKey);
      }
      catch { storageWarning("Не удалось удалить сохранение из хранилища браузера."); close(); return; }
      library.delete(id);
      if (raw.id === id) switchTo(library.values().next().value || Roster.create(defaultSlug));
      showLibrary();
    }
    if (act === "export" || act === "print") exportPanel();
    if (act === "json") download(new Blob([JSON.stringify(Roster.portable(raw,roster),null,2)],{type:"application/json"}),"json",rosterName(raw));
    if (act === "report-download" || act === "pdf") {
      const blocks=RosterReport.build(raw,roster,reportOptions), name=rosterName(raw);
      if (act==="pdf") {
        button.disabled=true;
        try { download(await RosterReport.pdf(blocks,reportOptions),"pdf",name); }
        catch { notice(t("Не удалось создать PDF. Можно сохранить его через «Печать».")); }
        finally { button.disabled=false; }
      } else {
        const html=reportFormat==="html";
        const body=html ? RosterReport.documentHtml(blocks,reportOptions) : $("export-text").value;
        download(new Blob([body],{type:html?"text/html;charset=utf-8":"text/plain;charset=utf-8"}),reportFormat==="bbcode"?"txt":reportFormat,name);
      }
    }
    if (act === "share") {
      let url;
      try { url=shareUrl(); }
      catch (error) { notice(error.message); return; }
      open("share",t("Ссылка на ростер"),'<p class="subtle">' + t("Игрок с доступом к сайту откроет копию текущего состава.") + '</p><textarea id="share-url" class="export-copy" aria-label="' + t("Ссылка на ростер") + '" readonly></textarea>' +
        '<div class="dialog-actions">' + linkBtn("copy-link",t("Копировать ссылку"),"primary") + '</div>');
      $("share-url").value = url;
      $("share-url").select();
    }
    if (act === "copy-link") {
      try { await navigator.clipboard.writeText($("share-url").value); notice(t("Ссылка скопирована")); }
      catch { $("share-url").focus(); $("share-url").select(); document.execCommand("copy"); }
    }
    if (act === "copy") {
      try { await navigator.clipboard.writeText($("export-text").value); notice(t("Ростер скопирован")); }
      catch { const el=$("export-text"); el.hidden=false; el.focus(); el.select(); document.execCommand("copy"); el.hidden=reportFormat==="html"; }
    }
    if (act === "import") { $("import-file").value = ""; $("import-file").click(); }
    if (act === "report-print") { window.print(); }
  });
  document.addEventListener("input", e => {
    if (e.target.dataset.entryField && editing) {
      const item=raw.entries.find(entry=>entry.id===editing);
      if (item) { item[e.target.dataset.entryField]=e.target.value; draftChanged(); }
    }
    if (e.target.id === "army-search") filterArmies(e.target.value);
    if (e.target.id === "form-search") { search = e.target.value.trim().toLowerCase(); renderCatalogue(); }
  });
  document.addEventListener("change", async e => {
    if(e.target.dataset.act==="campaign-officer"&&roster.campaign&&editing){
      const item=raw.entries.find(s=>s.id===editing),entry=roster.entries.find(s=>s.id===editing);
      const opts=entry.form.options,opt=opts[Number(e.target.dataset.opt)];
      const [role,index]=e.target.value.split("-");
      const awards=new Set(item.appeals);
      for(const o of opts)if(o===opt||opt.group&&o.group===opt.group){
        setChoice(item,o.name,0);awards.delete(o.name);
      }
      if(role){
        const name=opts[Number(index)].name;
        setChoice(item,name,1);
        if(role==="award")awards.add(name);
        if(role==="player"){
          for(const ship of raw.entries)delete ship.player;
          item.player=true;
        }
      }
      if(opt.name==="Lead main fleet"&&role!=="player")delete item.player;
      if(awards.size)item.appeals=[...awards];else delete item.appeals;
      draftChanged();editor(editing,true);
      dialog.querySelector('[data-act="campaign-officer"][data-opt="'+e.target.dataset.opt+'"]')?.focus({preventScroll:true});
      return;
    }
    if(e.target.dataset.appeal!==undefined&&roster.campaign&&editing){
      const i=Number(e.target.dataset.appeal),item=raw.entries.find(s=>s.id===editing);
      const entry=roster.entries.find(s=>s.id===editing),opt=entry.form.options[i];
      if(!entry.counts[i]||!Campaign.eligible(opt))return;
      const names=new Set(item.appeals);
      if(e.target.checked)names.add(opt.name);else names.delete(opt.name);
      if(names.size)item.appeals=[...names];else delete item.appeals;
      draftChanged();editor(editing,true);
      dialog.querySelector('[data-appeal="'+i+'"]')?.focus({preventScroll:true});
      return;
    }
    if (e.target.dataset.report) {
      const key=e.target.dataset.report;
      if (key==="format") reportFormat=e.target.value;
      else {
        reportOptions[key]=e.target.type==="checkbox"?e.target.checked:e.target.value;
        try { localStorage.setItem(reportKey,JSON.stringify(reportOptions)); } catch {}
      }
      renderReportPreview();
    }
    if (e.target.id === "section-filter") { sectionFilter = e.target.value; renderCatalogue(); }
    if(e.target.dataset.act==="bastion-source"&&editing){
      const entry=roster.entries.find(s=>s.id===editing);
      if(entry.form.otherSection&&entry.form.mode!==e.target.value){
        raw.entries.find(s=>s.id===editing).section=entry.form.otherSection;
        draftChanged();editor(editing,true);
      }
    }
    if(["large-base","upgrade"].includes(e.target.dataset.act)&&editing)setQty(Number(e.target.dataset.opt),Number(e.target.checked));
    if (e.target.dataset.act === "mount") {
      if (e.target.value !== "") setQty(Number(e.target.value), 1);
      else if (e.target.dataset.selected !== "") setQty(Number(e.target.dataset.selected), 0);
    }
    if (["carrier","amount-select"].includes(e.target.dataset.act)) setQty(Number(e.target.dataset.opt),Number(e.target.value));
    if (e.target.dataset.act === "amount") setQty(Number(e.target.dataset.opt), e.target.valueAsNumber);
    if (e.target.id === "import-file" && e.target.files[0]) {
      try {
        const file = e.target.files[0];
        if (file.size > 8 * 1024 * 1024) throw new Error(t("Файл превышает 8 МБ."));
        const item = JSON.parse((await file.text()).replace(/^\uFEFF/, ""));
        Roster.decode(item);
        navigate("builder"); item.id = Roster.uuid(); switchTo(item); notice(t("Ростер импортирован"));
      } catch (error) {
        open("error",t("Импорт не удался"), '<p>' + esc(error.message) + '</p>' + linkBtn("library",t("К ростерам")));
      }
    }
  });
  dialog.addEventListener("click", e => { if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
  }});
  dialog.addEventListener("cancel", () => { rememberPicker(); modal = ""; editing = ""; });
  window.addEventListener("beforeprint", printRoster);
  window.addEventListener("storage", e => {
    if (!raw || !e.key?.startsWith(prefix)) return;
    const id = e.key.slice(prefix.length);
    const wasLibrary = modal === "library";
    let value;
    try { value = localStorage.getItem(e.key); } catch { return; }
    if (value === null) {
      library.delete(id);
      if (id === raw.id && !hasEdits) {
        switchTo(library.values().next().value || Roster.create(defaultSlug));
      }
    } else {
      try {
        const newer = JSON.parse(value);
        if (newer.id !== id) return;
        Roster.decode(newer); library.set(id, newer);
        if (id === raw.id && !hasEdits) { raw = structuredClone(newer); renderAll(); if (modal === "editor") editor(editing,true); }
      } catch { return; }
    }
    if (wasLibrary) showLibrary();
  });
  const missing = Object.keys(ARMY_INDEX).filter(slug => !ARMIES.has(slug));
  if (missing.length) {
    storageWarning("Каталог загрузился не полностью. Распакуйте все файлы конструктора в одну папку.");
    return;
  }
  if ($("reference") && window.matchMedia("(max-width:720px)").matches) $("reference").open = false;
  readLibrary().then(saved => {
    raw = structuredClone(saved || Roster.create(defaultSlug));
    renderAll();
    readShared();
    window.addEventListener("hashchange", readShared);
  });
})();
