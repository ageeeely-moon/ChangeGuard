'use strict';
const $ = id => document.getElementById(id);
const key = 'changeguard.records.v1';
let ar = navigator.language.startsWith('ar'), page='dash', records=[], storageOK=true;
try {
  ar = (localStorage.getItem('cg.lang') || (ar?'ar':'en'))==='ar';
  records = JSON.parse(localStorage.getItem(key)||'[]');
  if (!Array.isArray(records)) throw Error();
  records.forEach(r=>assess(r));
} catch { storageOK=false; records=[]; }
const t=(en,arabic)=>ar?arabic:en;
const safe=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const blank=()=>({id:'',title:'',service:'',owner:'',impact:4,likelihood:3,standard:false,
  emergency:false,tested:false,rollback:'',verified:false,notified:false,example:false});
let change=blank(), dirty=false, timer;
function toast(message){
  $('toast').textContent=message;
  clearTimeout(timer);
  timer=setTimeout(()=>$('toast').textContent='',4200);
}
const paths={
  file:'M6 3h8l5 5v13H5V3h1M14 3v6h5M9 13h6M9 17h4',
  check:'M9 5H4v16h16V5h-5M9 3h6v4H9zM8 14l3 3 5-6',
  plus:'M12 5v14M5 12h14',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  save:'M4 3h12l5 5v13H3V3zM8 3v6h8V3M7 21v-8h10v8',
  globe:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M2 12h20M12 2Q4 12 12 22Q20 12 12 2',
  sample:'M8 3h8M10 3v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3M8 14h8'
};
const icon=name=>`<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
const bands=()=>t(['Low','Moderate','High','Critical'],['منخفض','متوسط','مرتفع','حرج']);
const types=()=>t(['Standard','Normal','Emergency'],['قياسي','عادي','طارئ']);
const impactScale=()=>t(['Negligible','Minor','Moderate','Major','Severe'],['ضئيل','محدود','متوسط','كبير','جسيم']);
const likelihoodScale=()=>t(['Rare','Unlikely','Possible','Likely','Almost certain'],['نادر','غير مرجح','ممكن','مرجح','شبه مؤكد']);
const routes=()=>t(['Use the approved procedure','Refer to CAB','Escalate to ECAB'],['اتبع الإجراء المعتمد','اعرض التغيير على CAB','صعّد التغيير إلى ECAB']);
const gaps=()=>({test:t('Record implementation test results.','وثّق نتائج اختبار التنفيذ.'),
  plan:t('Add rollback steps and a trigger.','أضف خطوات التراجع ومتى تبدأ.'),
  verify:t('Verify the rollback procedure.','تحقق من صلاحية إجراء التراجع.'),
  notify:t('Notify affected stakeholders.','أبلغ الأطراف المتأثرة.')});
function labels(){
  return {title:t('Change title','عنوان التغيير'),service:t('Affected service','الخدمة المتأثرة'),
    owner:t('Change owner','مسؤول التغيير'),impact:t('Impact','الأثر'),likelihood:t('Likelihood','الاحتمالية'),
    standard:t('Matches a pre-authorized procedure','يطابق إجراءً معتمدًا مسبقًا'),
    emergency:t('Emergency change','تغيير طارئ'),tested:t('Implementation tested','تم اختبار التنفيذ'),
    rollback:t('Rollback plan','خطة التراجع'),verified:t('Rollback tested','تم اختبار التراجع'),
    notified:t('Affected stakeholders notified','تم إبلاغ الأطراف المتأثرة')};
}
function render(){
  document.documentElement.lang=ar?'ar':'en';
  document.documentElement.dir=ar?'rtl':'ltr';
  $('dash').textContent=t('Dashboard','المؤشرات');
  $('edit').textContent=t('Assessment','التقييم');
  $('list').innerHTML=t('Register','السجل')+' <span>'+records.length+'</span>';
  for(const id of ['dash','edit','list']) $(id).className=page===id?'active':'';
  $('lang').innerHTML=icon('globe')+t('العربية','English');
  $('note').textContent=t('ChangeGuard v2.0.0 · Sample policy only. Records stay in this browser until cleared. Use fictional data.','ChangeGuard v2.0.0 · سياسة تجريبية. تبقى السجلات في هذا المتصفح حتى مسحها. استخدم بيانات افتراضية.');
  if(!storageOK) $('note').textContent=t('Storage unavailable. Saving disabled.','التخزين غير متاح. يتعذر الحفظ.');
  if(page==='edit') editor(); else if(page==='dash') dashboard(); else register();
}
function editor(){
  const l=labels();
  const field=(id,example)=>`<label class="${id==='title'?'wide':''}">${l[id]}<input id="${id}" dir="auto" maxlength="150" ${id==='title'?'required':''} value="${safe(change[id])}" placeholder="${example}"></label>`;
  const choice=(id,hint='')=>`<label class="choice"><input type="checkbox" id="${id}" ${change[id]?'checked':''}><span>${l[id]}${hint?'<small>'+hint+'</small>':''}</span></label>`;
  const scale=(id,options)=>`<label>${l[id]}<select id="${id}">${options.map((v,i)=>`<option value="${i+1}" ${change[id]===i+1?'selected':''}>${i+1} · ${v}</option>`).join('')}</select></label>`;
  let cells='';
  for(let i=5;i>=1;i--){
    cells+=`<span class="tick">${i}</span>`;
    for(let j=1;j<=5;j++){
      const {score,band}=assess({...change,impact:i,likelihood:j});
      cells+=`<button type="button" data-i="${i}" data-j="${j}" class="cell b${band}" aria-label="${l.impact} ${i}, ${l.likelihood} ${j}, ${bands()[band]}">${score}</button>`;
    }
  }
  $('main').innerHTML=`<div class="row top"><div><h1>${t('Change assessment','تقييم التغيير')}</h1><p>${t('Estimate risk and review the controls before implementation.','قدّر المخاطر وراجع الضوابط قبل التنفيذ.')}</p></div>
    <div class="actions"><button id="sample">${icon('sample')}${t('Load example','تحميل مثال')}</button>
    <button id="pdf">${icon('download')}PDF</button><button class="primary" id="save">${icon('save')}${change.id?t('Update','تحديث'):t('Save assessment','حفظ التقييم')}</button></div></div>
    <div class="grid"><div class="stack">
    <section class="card"><h2 class="heading">${icon('file')}${t('Change details','تفاصيل التغيير')}</h2>
    <div class="fields">${field('title',t('e.g. Upgrade the reporting database','مثال، ترقية قاعدة بيانات التقارير'))}
    ${field('service',t('Service or system','الخدمة أو النظام'))}${field('owner',t('Name or team','الاسم أو الفريق'))}
    ${scale('impact',impactScale())}${scale('likelihood',likelihoodScale())}</div>
    ${assistantForm()}<hr>${choice('standard',t('Eligible for standard handling only at low risk.','يُصنّف كقياسي فقط عند انخفاض المخاطر.'))}
    ${choice('emergency',t('Immediate action is needed to restore service or prevent harm.','يلزم تدخل فوري لاستعادة الخدمة أو منع الضرر.'))}</section>
    <section class="card"><h2 class="heading">${icon('check')}${t('Readiness checks','التحقق من الجاهزية')}</h2>
    <label>${l.rollback}<textarea dir="auto" id="rollback" maxlength="3000" placeholder="${t('When should the team revert? How will service be restored and verified?','متى يبدأ التراجع؟ كيف ستستعيد الخدمة وتتحقق منها؟')}">${safe(change.rollback)}</textarea></label>
    ${choice('tested')}${choice('verified')}${choice('notified')}</section>${residualForm()}
    </div><div class="stack">
    <section class="card risk"><div class="summary row" id="summary" aria-live="polite"></div>
    <div class="matrixBox"><div class="row"><h2 id="matrixTitle">${t('Risk matrix','مصفوفة المخاطر')}</h2><small id="matrixHint">${t('Move with arrows. Select with Enter or Space.','تنقّل بالأسهم واختر بمفتاح الإدخال أو المسافة.')}</small></div>
    <div class="plot" dir="ltr"><div class="axis">${l.impact}</div><div class="matrix" role="group" aria-labelledby="matrixTitle" aria-describedby="matrixHint">${cells}<span></span>${[1,2,3,4,5].map(i=>'<span class="tick">'+i+'</span>').join('')}</div><div class="bottom">${l.likelihood}</div></div>
    <div class="legend">${bands().map((b,i)=>`<span><i class="b${i}"></i>${b} <bdi>${['1–4','5–9','10–16','17–25'][i]}</bdi></span>`).join('')}</div></div></section>
    <section class="card" id="result" aria-live="polite"></section>
    <div class="row"><button class="minor" id="new">${icon('plus')}${t('New assessment','تقييم جديد')}</button><button id="xlsx">${icon('download')}Excel</button></div>
    </div></div>`;
  bindScores();
  for(const id in l) $(id).oninput=()=>{
    const el=$(id);
    dirty=true;
    change[id]=el.type==='checkbox'?el.checked:el.tagName==='SELECT'?Number(el.value):el.value;
    if(id==='impact'||id==='likelihood') change.answers=null;
    if(id==='rollback') change.verified=false;
    if(id==='title') el.setCustomValidity('');
    update();
  };
  document.querySelector('.matrix').onkeydown=moveInMatrix;
  document.querySelectorAll('.cell').forEach(el=>el.onclick=()=>{
    change.answers=null;
    change.impact=+el.dataset.i;change.likelihood=+el.dataset.j;
    dirty=true;update();
  });
  $('sample').onclick=()=>replace({...blank(),example:true,title:t('Upgrade the reporting database','ترقية قاعدة بيانات التقارير'),
    service:t('Analytics portal','بوابة التحليلات'),owner:t('Platform team','فريق المنصة'),
    tested:true,notified:true,rollback:t('If two health checks fail, switch back to the previous instance and verify report totals.','عند فشل فحصين متتاليين، أعد الاتصال بالنسخة السابقة وتحقق من مجاميع التقارير.')});
  $('new').onclick=()=>replace(blank());
  $('save').onclick=save;
  $('pdf').onclick=()=>{if(valid()) printReport()};
  $('xlsx').onclick=()=>{if(valid()) download([change])};
  update();
}
function moveInMatrix(event){
  const cell=event.target;
  if(!cell.matches('.cell') || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  // Impact increases upwards. The plot runs left to right in both languages.
  let i=+cell.dataset.i, j=+cell.dataset.j;
  switch(event.key){
    case 'ArrowUp': i++; break;
    case 'ArrowDown': i--; break;
    case 'ArrowLeft': j--; break;
    case 'ArrowRight': j++; break;
    default: return;
  }
  event.preventDefault();
  const next=event.currentTarget.querySelector(`.cell[data-i="${i}"][data-j="${j}"]`);
  if(!next) return;
  event.currentTarget.querySelector('.cell[tabindex="0"]').tabIndex=-1;
  next.tabIndex=0;
  next.focus();
}
function update(){
  showComparison();
  const {score,band,type,gaps:missing}=assess(change);
  $('impact').value=change.impact;
  $('likelihood').value=change.likelihood;
  $('verified').disabled=!change.rollback.trim();
  $('verified').checked=change.verified;
  $('apply').textContent=change.answers && change.answers.every((v,i)=>v===Number($('q'+i).value))?t('Applied','تم التطبيق'):t('Apply rating','اعتماد الدرجات');
  document.querySelectorAll('.cell').forEach(cell=>{
    const selected=+cell.dataset.i===change.impact && +cell.dataset.j===change.likelihood;
    cell.setAttribute('aria-pressed',selected);
    cell.tabIndex=selected?0:-1;
  });
  $('summary').innerHTML=`<div><small>${t('Initial risk score','درجة المخاطر الأولية')} · <bdi>${change.impact} × ${change.likelihood}</bdi></small><div class="score" dir="ltr"><strong>${score}</strong><small>/ 25</small></div></div><span class="badge b${band}">${bands()[band]}</span>`;
  const rationale=type===2?t('Urgency takes priority. Document any control exceptions.','الطوارئ لها الأولوية. وثّق أي استثناء من الضوابط.'):
    type===0?t('Low risk with a matching pre-authorized procedure.','مخاطر منخفضة وإجراء معتمد مسبقًا.'):
    change.standard?t('Initial or residual risk exceeds the low band.','تتجاوز المخاطر الأولية أو المتبقية المستوى المنخفض.'):t('No pre-authorized procedure selected.','لم يُحدّد إجراء معتمد مسبقًا.');
  $('result').innerHTML=`<div class="row"><h2>${t('Review path','مسار المراجعة')}</h2><b>${types()[type]}</b></div>
    <div class="route"><strong>${routes()[type]}</strong><p>${rationale}</p></div>
    ${missing.length?`<span id="ready">${t('Open checks','نقاط معلّقة')} (${missing.length})</span><ul>${missing.map(g=>'<li>'+gaps()[g]+'</li>').join('')}</ul>`:`<strong>${t('Checks complete','اكتملت نقاط التحقق')}</strong>`}
    <small>${t('Advisory only. Follow your change policy for authorization.','توصية استرشادية فقط. اتبع سياسة التغيير للحصول على الموافقة.')}</small>`;
}
function valid(){
  $('title').setCustomValidity(change.title.trim()?'':t('Enter a title.','أدخل عنوانًا للتغيير.'));
  return $('title').reportValidity() && $('controls').reportValidity();
}
function replace(next){
  if(dirty&&!confirm(t('Discard unsaved edits?','تجاهل التعديلات غير المحفوظة؟')))return;
  change={...next};dirty=false;page='edit';render();window.scrollTo(0,0);
}
function persist(next){
  try{
    if(!storageOK)throw Error();
    const latest=JSON.parse(localStorage.getItem(key)||'[]');
    if(JSON.stringify(latest)!==JSON.stringify(records)){
      toast(t('Register changed in another tab. Export edits and reload.','تغير السجل في تبويب آخر. صدّر تعديلاتك ثم أعد التحميل.'));return false;
    }
    localStorage.setItem(key,JSON.stringify(next));records=next;return true;
  }catch{toast(t('Cannot save locally. Export to Excel.','تعذّر الحفظ محليًا. صدّر إلى Excel.'));return false;}
}
function save(){
  if(!valid())return;
  const item={...change,id:change.id||crypto.randomUUID(),updated:new Date().toISOString()};
  if(persist([item,...records.filter(r=>r.id!==item.id)])){
    simulation=false;dashBand=dashType='';dashScope='all';change={...item};dirty=false;render();
    toast(t('Saved in this browser.','تم الحفظ في هذا المتصفح.'));
  }
}
function register(){
  const l=labels();
  const stats=[records.length,...[r=>assess(r).band>=2,r=>assess(r).type===2,r=>assess(r).gaps.length>0].map(fn=>records.filter(fn).length)];
  const names=t(['Total changes','High or critical','Emergency','With open checks'],['إجمالي التغييرات','مرتفعة أو حرجة','طارئة','بها نقاط معلّقة']);
  $('main').innerHTML=`<div class="row top"><div><h1>${t('Change register','سجل التغييرات')}</h1><p>${t('Saved assessments on this browser.','التقييمات المحفوظة في هذا المتصفح.')}</p></div><div class="actions"><button id="importBtn">${t("Import Excel","استيراد Excel")}</button><button id="cabList">${t("CAB report","تقرير CAB")}</button><button id="export">${icon('download')} Excel</button><button class="primary" id="new">${icon('plus')}${t('New assessment','تقييم جديد')}</button></div></div>
  <section id="importArea" hidden></section><div class="stats">${stats.map((n,i)=>`<div class="card"><small>${names[i]}</small><strong>${n}</strong></div>`).join('')}</div>
  <section class="card"><div id="filters"><input id="query" type="search" aria-label="${t('Search','بحث')}" placeholder="${t('Search title, service or owner','ابحث بالعنوان أو الخدمة أو المسؤول')}"><select id="filter" aria-label="${t('Risk','المخاطر')}"><option value="">${t('All risk levels','كل مستويات المخاطر')}</option>${bands().map((v,i)=>`<option value="${i}">${v}</option>`).join('')}</select></div><div class="scroll" id="rows"></div></section>`;
  function filter(){
    const q=$('query').value.toLowerCase().trim(),b=$('filter').value;
    const view=records.filter(r=>[r.title,r.service,r.owner].join(' ').toLowerCase().includes(q)&&(b===''||assess(r).band===+b));
    $('cabList').disabled=!view.length;
    $('cabList').onclick=()=>cab(view);
    $('export').disabled=!view.length;
    $('export').onclick=()=>download(view);
    $('rows').innerHTML=view.length?`<table><thead><tr>${[l.title,l.owner,t('Initial','الأولي'),t('Residual','المتبقي'),t('Type','النوع'),t('Actions','الإجراءات')].map(v=>'<th>'+v+'</th>').join('')}</tr></thead><tbody>${view.map((r,i)=>{
      const a=assess(r);
      return `<tr><td><bdi>${safe(r.title)}</bdi><small>${safe(r.service)} · ${new Date(r.updated).toLocaleDateString(ar?'ar-SA-u-ca-gregory':'en-GB')}</small></td>
      <td>${safe(r.owner||'—')}</td><td><span class="badge b${a.band}">${a.score} · ${bands()[a.band]}</span></td><td>${riskChip(a.residual)}</td><td>${types()[a.type]}</td>
      <td><button class="minor" data-open="${i}">${t('Open','فتح')}</button><button class="minor remove" data-delete="${i}">${t('Delete','حذف')}</button></td></tr>`;
    }).join('')}</tbody></table>`:`<div class="empty"><h2>${records.length?t('No matches','لا توجد نتائج'):t('No saved changes yet','لم تحفظ أي تغيير بعد')}</h2><p>${records.length?t('Try another filter.','جرّب تصفية أخرى.'):t('Save your first assessment to see it here.','احفظ تقييمك الأول ليظهر هنا.')}</p></div>`;
    document.querySelectorAll('[data-open]').forEach(el=>el.onclick=()=>replace(view[+el.dataset.open]));
    document.querySelectorAll('[data-delete]').forEach(el=>el.onclick=()=>{
      const r=view[+el.dataset.delete];
      if(confirm(t('Delete this local record? ','حذف هذا السجل المحلي؟ ')+r.title)&&persist(records.filter(x=>x.id!==r.id))){
        if(change.id===r.id){change.id='';dirty=true;}
        render();
      }
    });
  }
  $('importBtn').onclick=openImport;
  $('new').onclick=()=>replace(blank());$('query').oninput=filter;$('filter').onchange=filter;filter();
}
function report(c){
  const a=assess(c), l=labels(), yes=v=>v?t('Yes','نعم'):t('No','لا');
  return [
    [l.title,c.title],[l.service,c.service],[l.owner,c.owner],
    [l.impact,c.impact],[l.likelihood,c.likelihood],[t('Score','الدرجة'),a.score],
    [t('Risk','المخاطر'),bands()[a.band]],[t('Type','النوع'),types()[a.type]],
    [t('Review path','مسار المراجعة'),routes()[a.type]],
    [l.standard,yes(c.standard)],[l.emergency,yes(c.emergency)],
    [l.rollback,c.rollback],[l.tested,yes(c.tested)],[l.verified,yes(c.verified)],[l.notified,yes(c.notified)],
    [t('Open checks','نقاط معلّقة'),a.gaps.map(g=>gaps()[g]).join(' • ')||'—'],
    [t('Example based','مبني على مثال'),yes(c.example)],
    [t('Last saved (UTC)','آخر حفظ (UTC)'),c.updated||'—'],
    [t('Status','الحالة'),t('Advisory only','استرشادي فقط')],...extraReport(c)
  ];
}
function printReport(){
  $('paper').innerHTML='<h2>ChangeGuard · v2.0.0</h2><h1>'+t('Change assessment','تقييم التغيير')+'</h1>'+
    report(change).map(([k,v])=>'<div><b>'+k+'</b><bdi>'+safe(v||'—')+'</bdi></div>').join('')+
    '<small>'+new Date().toISOString()+'</small>';
  window.print();
}
function download(items,name='ChangeGuard.xlsx'){
  const rows=[report(items[0]).map(([k])=>k),...items.map(c=>report(c).map(([,v])=>v))];
  const link=document.createElement('a');link.download=name;link.href=URL.createObjectURL(workbook(rows));
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
$('dash').onclick=()=>{page='dash';render()};
$('edit').onclick=()=>{page='edit';render()};
$('list').onclick=()=>{page='list';render()};
$('lang').onclick=()=>{ar=!ar;try{localStorage.setItem('cg.lang',ar?'ar':'en')}catch{}render()};
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true;}});
render();
