"use strict";

const RosterReport = (() => {
  const {t} = I18n;
  const defaults = {detail:"full", costs:"root", profiles:"inline", rules:"inline", custom:"both", references:true, indent:true};
  const styles = {
    h1:[22,0,6], h2:[15,13,4], h3:[12,10,3], h4:[10,8,2], p:[10,0,4], small:[9,0,3]
  };
  const bandFill = "#dbe8e2", bandEdge = "#31594e";
  const css = `
.roster-report{font:15px/1.45 system-ui,sans-serif;color:#172125;overflow-wrap:anywhere}
.roster-report :is(h1,h2,h3,h4){line-height:1.2;break-after:avoid}
.roster-report h1{font:700 1.8em/1.2 system-ui,sans-serif;text-shadow:none;margin:0 0 .25em}.roster-report h2{font-size:1.25em;border-bottom:1px solid #94aaa2;padding-bottom:.2em;margin:1.3em 0 .4em}
.roster-report h3{font-size:1.1em;margin:1em 0 .2em}.roster-report h4{font-size:1em;margin:.7em 0 .2em}
.roster-report .report-squad{border:1px solid #90ab9f;border-radius:4px;padding:.7em;margin:1em 0;break-inside:avoid-page}
.roster-report .report-squad>h2{font-size:1.13em;margin:0;color:#214e43;overflow-wrap:anywhere}
.roster-report .formation-heading{background:${bandFill};border-inline-start:4px solid ${bandEdge};padding:.35em .65em;margin:1.1em 0 .45em;print-color-adjust:exact;-webkit-print-color-adjust:exact}
.roster-report p{margin:0 0 .3em;white-space:pre-line}.roster-report .small{font-size:.9em;color:#3e5551}
.roster-report table{width:100%;border-collapse:collapse;font-size:.92em;margin:.3em 0 .7em;table-layout:fixed}
.roster-report th,.roster-report td{text-align:left;vertical-align:top;padding:.26em .4em;border-bottom:1px solid #cdd7d2}
.roster-report th{background:#edf1ef}.roster-report thead{display:table-header-group}.roster-report tr{break-inside:avoid}
.roster-report .unit-stats{break-inside:avoid}.roster-report .unit-stats caption{text-align:start;font-weight:700;font-size:1.08em;padding:.5em 0 .15em;break-after:avoid}
.roster-report a{color:inherit}.roster-report.indented .nested{margin-inline-start:.85em}
@media print{.roster-report{font-size:10pt}.roster-report .report-formation{break-inside:avoid-page}} `;
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const points = value => value.toLocaleString(I18n.language) + t(" очк.");

  function build(raw, roster, prefs) {
    const info = ARMY_INDEX[roster.army];
    const blocks = [];
    const line = (kind, text, nested = false) => { if (text) blocks.push({kind,text,nested}); };
    const table = (heads, rows, caption) => { if (rows.length) blocks.push({kind:"table",heads,rows,caption,nested:true}); };
    function link(label, url) {
      if (prefs.references && url) blocks.push({kind:"link",text:label,url,nested:true});
    }
    function profile(e){
      const stat=Reference.stats(e);
      if(stat)table(Reference.headers(e),[stat],e.name);
      const weapons=Reference.arms(e);
      const heads=["Armament","Range / Speed","Strength","Arc"];
    if(weapons.length)table(heads,weapons);
    for(const child of Reference.escorts(e)){
      table(Reference.headers(e),[child.stats],child.name+" · BBGM "+parseInt(child.page));
      if(child.arms.length)table(heads,child.arms);
    }
    }
    const withCosts = prefs.costs !== "none";
    const full = prefs.detail === "full";
    const price = total => withCosts ? " — "+points(total) : "";
    line("h1",Roster.displayTitle(raw));
    line("p",info.title+" · "+info.date);
  line("small",Tournament.title(roster));
    if (withCosts) line("p",roster.total+" / "+points(raw.budget));
    const sections = new Map();
    // A squadron can span catalogue sections (e.g. Blackship + escorts).
    for(const block of roster.blocks){
      const section=block.frame||block.clan||block.rows[0].copies[0].section;
      if(!sections.has(section))sections.set(section,[]);
      sections.get(section).push(...block.rows);
    }
    for (const [section,groups] of sections) {
      const total = groups.reduce((s,{copies})=>s+copies[0].total*copies.length,0);
      const squad=typeof section!=="string",begin=blocks.length;
      if(squad){
        const clan=roster.squadrons.frames.get(groups[0].copies[0].clanKey);
        const title=unit=>Squadrons.heading(unit,prefs.custom!=="none");
        line("h2",(clan&&clan!==section?title(clan)+" / ":"")+title(section)+price(total));
      }else if (full) line("h2",catalogueText(section)+price(total));
      for (const {i,copies} of groups) {
        const e = copies[0];
        const start = blocks.length;
        blocks.push({kind:"h3",formation:true,text:(i+1)+". "+Roster.groupName(copies,prefs.custom!=="none")+price(e.total*copies.length)});
        line("p",Roster.composition(e,roster),true);
        if (prefs.custom === "both") line("p",e.description,true);
        if (prefs.costs === "all") {
          const parts = [t("Базовая стоимость · ")+points(e.form.cost)];
          let subtotal = e.form.cost;
          for (const [j,opt] of Roster.options(e.form).entries()) {
            const cost = Roster.optionCost(opt,e.counts[j],e,roster);
            if (!e.counts[j] || !cost) continue;
            subtotal += cost;
            const name=opt.label || opt.name.split(" → ").at(-1).split(" вместо ")[0];
            parts.push(e.counts[j]+" × "+catalogueText(name)+" · "+points(cost));
          }
          if (subtotal !== e.total) parts.push(t("Корректировка стоимости")+" · "+points(e.total-subtotal));
          line("small",(copies.length>1?t("За один корабль")+" · ":"")+parts.join(" / "),true);
        }
        if(prefs.rules!=="none") line("small",e.form.note,true);
        if(prefs.profiles==="inline")profile(e);
        const children = blocks.splice(start);
        blocks.push({kind:"formation",children});
      }
      if(squad)blocks.push({kind:"formation",squad:true,children:blocks.splice(begin)});
    }
    if(prefs.rules!=="none")for(const note of roster.reminders)line("small",note);
    if (roster.pool) line("p",roster.pool);
    if(prefs.profiles==="summary"){
      line("h2",t("Профили кораблей"));
      for(const group of roster.groups)profile(group[0]);
    }
    if(prefs.rules==="summary") for(const note of Reference.summary(roster))line("p",note);
    const checks = Roster.problems(roster,prefs.custom!=="none");
    if (checks.length) {
      line("h2",t("Замечания к ростеру"));
      for (const warning of checks) line("p",!withCosts && warning.startsWith(t("Ростер превышает лимит на ")) ? t("Превышен лимит ростера.") : warning,true);
    }
    if (prefs.references) {
      line("h2",t("Источники"));
      link(info.title+" · "+info.date,info.url);
      const sources = new Set(roster.entries.flatMap(e=>[e.form.sourceUrl,...Roster.options(e.form).filter((o,i)=>e.counts[i]).map(o=>o.sourceUrl)]));
      for (const url of sources) if (url && url !== info.url) link(t("Источник"),url);
    }
    return blocks;
  }
  function html(blocks,prefs) {
    const cells = (row,tag)=>row.map(c=>"<"+tag+">"+esc(c)+"</"+tag+">").join("");
    function render(b) {
      if (b.kind==="formation") return '<section class="'+(b.squad?"report-squad":"report-formation")+'">'+b.children.map(render).join("\n")+'</section>';
      const lang=b.english ? ' lang="en" translate="no"' : "";
      if (b.kind === "table") return "<table"+lang+(b.caption?' class="unit-stats"><caption>'+esc(b.caption)+"</caption>":">")+(b.heads.length?"<thead><tr>"+cells(b.heads,"th")+"</tr></thead>":"")+"<tbody>"+
        b.rows.map(r=>"<tr>"+cells(r,"td")+"</tr>").join("")+"</tbody></table>";
      const tag = ["link","small"].includes(b.kind) ? "p" : b.kind;
      const className=[b.formation && "formation-heading",b.nested && "nested",b.kind==="small" && "small"].filter(Boolean).join(" ");
      return "<"+tag+lang+' class="'+className+'">'+(b.kind==="link" ?
        '<a href="'+esc(b.url)+'" target="_blank" rel="noopener">'+esc(b.text)+"</a>" : esc(b.text))+"</"+tag+">";
    }
    const markup = blocks.map(render).join("\n");
    return '<article class="roster-report'+(prefs.indent?" indented":"")+'">'+markup+"</article>";
  }
  function documentHtml(blocks,prefs) {
    return '<!doctype html><html lang="'+I18n.language+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+
      esc(blocks[0].text)+'</title><style>'+css+'body{max-width:52rem;margin:auto;padding:1.3rem}@page{size:A4;margin:14mm}@media print{body{padding:0}}</style></head><body>'+html(blocks,prefs)+'</body></html>';
  }
  function text(blocks,prefs,format="txt") {
    const md=format==="md", bb=format==="bbcode";
    const escapeText = value => md ? String(value).replace(/[\\`*_{}\[\]<>|]/g,"\\$&") :
      bb ? String(value).replaceAll("[","&#91;").replaceAll("]","&#93;") : String(value);
    const heading=(level,title)=>md?"#".repeat(level)+" "+title:bb?"[b]"+title+"[/b]":title;
    const flatten=b=>b.children?b.children.flatMap(flatten):[b];
    return blocks.flatMap(flatten).map(b=>{
      const indent=prefs.indent && b.nested ? (md?"  ":"   ") : "";
      if (b.kind==="table") {
        const rows=[...b.rows], head=b.heads;
        if(md && head.length) rows.unshift(head,head.map(()=>"---"));
        else if(head.length) rows.unshift(head);
        const caption=b.caption?"\n"+heading(4,escapeText(b.caption))+"\n":"";
        return caption+rows.map(row=>indent+(md?"| ":"")+row.map(escapeText).join(" | ")+(md?" |":"")).join("\n");
      }
      const val=escapeText(b.text);
      if (b.kind==="link") return md?"["+val+"]("+b.url+")":bb?"[url="+b.url+"]"+val+"[/url]":indent+val+" · "+b.url;
      if (/^h\d$/.test(b.kind)) return (b.kind==="h1"?"":"\n")+heading(Number(b.kind[1]),val);
      return bb && prefs.indent && b.nested ? "[indent]"+val+"[/indent]" : indent+val;
    }).join("\n");
  }
  let pdfLibrary;
  function loadScript(src) {
    return new Promise((resolve,reject)=>{
      const script=document.createElement("script"); script.src=src; script.onload=resolve;
      script.onerror=()=>{script.remove();reject(new Error(src));}; document.head.append(script);
    });
  }
  async function pdf(blocks,prefs) {
    if (!pdfLibrary) {
      const dir="vendor/pdfmake-0.2.20/";
      pdfLibrary=loadScript(dir+"pdfmake.min.js").then(()=>loadScript(dir+"vfs_fonts.js")).catch(err=>{pdfLibrary=null;throw err;});
    }
    await pdfLibrary;
    function renderBlock(b) {
      const left=prefs.indent && b.nested ? 8 : 0;
      if (b.formation) {
        return {table:{widths:["*"],body:[[{text:b.text,fontSize:12,bold:true,fillColor:bandFill}]]},
          layout:{hLineWidth:()=>0,vLineWidth:i=>i===0?3:0,vLineColor:()=>bandEdge,
            paddingLeft:()=>7,paddingRight:()=>7,paddingTop:()=>4,paddingBottom:()=>4},margin:[0,10,0,4]};
      }
      if(b.kind==="table") {
        const cols=Math.max(b.heads.length,...b.rows.map(r=>r.length));
        const body=(b.heads.length?[b.heads,...b.rows]:b.rows).map((row,i)=>Array.from({length:cols},(_,j)=>({
          text:row[j] ?? "",bold:!!b.heads.length && i===0,fillColor:b.heads.length && i===0?"#edf1ef":null
        })));
        const grid={table:{headerRows:b.heads.length?1:0,widths:Array(cols).fill("*"),body},layout:"lightHorizontalLines",fontSize:8.5,margin:[left,1,0,5]};
        if (b.caption) return {unbreakable:true,stack:[{text:b.caption,bold:true,fontSize:10,margin:[left,8,0,2]},grid]};
        return grid;
      }
      const [fontSize,top,bottom]=styles[b.kind] || styles.small;
      return {text:b.text,fontSize,bold:b.kind.startsWith("h"),margin:[left,top,0,bottom],...(b.kind==="link"?{link:b.url,color:"#25594b"}:{})};
    }
    let blockNumber=0;
    function render(b) {
      const id=(b.squad?"squad":b.kind)+"-"+blockNumber++;
      if (b.kind==="formation") {
        // Zero-height bookends record the real page positions, including after an atomic unit table.
        const cursor=()=>({canvas:[{type:"line",x1:0,y1:0,x2:0,y2:0,lineWidth:0}]});
        if(b.squad){
          const [head,...members]=b.children;
          const rows=[[{text:head.text,fontSize:12,bold:true,color:"#214e43",fillColor:"#edf4ef",margin:[0,3,0,3]}],
            ...members.map(ship=>[render(ship)])];
          const panel={table:{widths:["*"],headerRows:1,body:rows},margin:[0,9,0,3],
            layout:{hLineColor:()=>"#90ab9f",vLineColor:()=>"#90ab9f",hLineWidth:i=>(i<=1||i===rows.length) ? 0.75 : 0,
              vLineWidth:()=>.75,paddingLeft:()=>7,paddingRight:()=>7,paddingBottom:()=>4}};
          return {id,stack:[cursor(),panel,{...cursor(),id:"end-"+id}]};
        }
        return {id,stack:[cursor(),...b.children.map(render),{...cursor(),id:"end-"+id}]};
      }
      const node=renderBlock(b);
      node.id=id;
      if (/^h\d$/.test(b.kind)) node.headlineLevel=Number(b.kind[1]);
      return node;
    }
    const content=blocks.map(render);
    const definition={info:{title:blocks[0].text,creator:"Wargames Siberia"},pageSize:"A4",pageMargins:[40,38,40,42],content,
      footer:(n,total)=>({text:n+" / "+total,alignment:"right",fontSize:8,margin:[0,12,40,0]}),
      pageBreakBefore:(node,following,next)=>{
        if(node.id?.startsWith("squad-")){
          // A repeated table heading consumes space on the next page. If a
          // squadron still extends beyond one page, keep its first ship here.
          const top=node.startPosition.verticalRatio;
          const end=next.find(n=>n.id==="end-"+node.id);
          const first=following.find(n=>n.id?.startsWith("formation-"));
          const firstFits=first&&following.some(n=>n.id==="end-"+first.id);
          return top>0&&(!firstFits||!!end&&end.startPosition.verticalRatio<=top+0.06);
        }
        if (node.id?.startsWith("formation-")) {
          // A formation reaching the next page gets a fresh start. One reaching even further already needs multiple pages.
          return node.startPosition.verticalRatio>0 && next.some(n=>n.id==="end-"+node.id);
        }
        return !!node.headlineLevel && !following.some(n=>n.id) && next.some(n=>n.id);
      }};
    return new Promise(resolve=>window.pdfMake.createPdf(definition).getBlob(resolve));
  }
  return {defaults,css,build,html,documentHtml,text,pdf};
})();
