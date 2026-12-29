// Appended to a temporary test copy by browser.py. Never included in index.html.
window.addEventListener('load', async () => {
  const check = (value, message) => { document.documentElement.dataset.step = message; if (!value) throw Error(message); };
  try {
    const fits=()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1;
    check(fits(),'Dashboard overflow');
    $('edit').click();
    check(fits(),'Editor overflow');
    if (document.documentElement.lang !== 'en') $('lang').click();
    check(document.querySelector('.brand img').naturalWidth > 0, 'Logo failed to load');
    check(document.querySelectorAll('.cell').length === 25, 'Incomplete matrix');
    $('sample').click();
    check($('summary').textContent.includes('12') && $('result').textContent.includes('Verify the rollback'), 'Example');
    $('verified').click();
    check($('result').textContent.includes('Checks complete'), 'Readiness');
    $('rollback').value = 'Restore the previous configuration and retest.';
    $('rollback').dispatchEvent(new Event('input'));
    check(!$('verified').checked, 'A revised plan must be verified again');
    document.querySelector('[data-i="2"][data-j="2"]').click();
    $('standard').click();
    check($('result').textContent.includes('Standard'), 'Standard path');
    $('emergency').click();
    check($('result').textContent.includes('ECAB'), 'Emergency override');
    $('title').value = '=2+2 <example> & اختبار';
    $('title').dispatchEvent(new Event('input'));
    $('save').click();
    check(JSON.parse(localStorage.getItem(key)).length === 1, 'Local save');
    $('list').click();
    check($('rows').textContent.includes('<example>'), 'Literal title');
    $('filter').value = '3';
    $('filter').dispatchEvent(new Event('change'));
    check($('export').disabled, 'Empty filter');
    $('lang').click();
    check(document.documentElement.dir === 'rtl' && $('main').textContent.includes('سجل التغييرات'), 'Arabic');
    document.querySelector('[data-open]').click();
    window.print = () => {};
    $('pdf').click();
    check($('paper').textContent.includes('تقييم التغيير'), 'Print layout');
    const bytes = await workbook([report(change).map(pair => pair[1])]).arrayBuffer();
    const xml = new TextDecoder().decode(bytes);
    check(xml.startsWith('PK') && xml.includes('=2+2 &lt;example&gt; &amp; اختبار') && !xml.includes('<f>'), 'Excel literals');
    // Read an export produced by the original 19-column report.
    const sheetRows = async c => spreadsheet(workbook([report(c).map(x=>x[0]), report(c).map(x=>x[1])]));
    const old = report(change).slice(0,19);
    const legacy = await spreadsheet(workbook([old.map(x=>x[0]),old.map(x=>x[1])]));
    check(prepareImport(legacy,[]).items[0].title===change.title, 'Legacy Arabic file');
    check(prepareImport(legacy,records).duplicates===1, 'Duplicate protection');
    const zipped = new Blob([Uint8Array.from(atob('COMPRESSED_FIXTURE'),c=>c.charCodeAt(0))]);
    const external = prepareImport(await spreadsheet(zipped),[]);
    check(external.items[0].title==='Example B' && assess(external.items[0]).score===6,'Compressed Excel import');
    const arabic = prepareImport(await spreadsheet(workbook([
      ['عنوان التغيير','الأثر','الاحتمالية'],
      ['تجربة أ','١','٥'],
      ['تجربة ب','٦','١'],
      ['تجربة ج','٥','١']
    ])),[]);
    check(arabic.items.length===2 && arabic.errors.length===1,'Arabic rating outside 1–5');
    const [low,high] = arabic.items;
    check(low.impact===1 && low.likelihood===5 && high.impact===5 && high.likelihood===1,'Arabic rating boundaries');
    check(assess(low).score===5 && assess(high).score===5,'Arabic rating scores');
    const bad = prepareImport([{values:['Title','Impact','Likelihood']},{line:2,values:['x','9','1']}],[]);
    check(bad.items.length===0 && bad.errors.length===1,'Invalid rating');
    $('new').click();
    $('title').value='Second review';
    $('title').dispatchEvent(new Event('input'));
    [2,5,3,1].forEach((v,i)=>{ $('q'+i).value=v; $('q'+i).dispatchEvent(new Event('change')); });
    $('apply').click();
    check(change.impact===5 && change.likelihood===3,'Guided scoring');
    function typeValue(id,value){$(id).value=value;$(id).dispatchEvent(new Event('input'))}
    typeValue('afterImpact','3');
    check(!$('controls').checkValidity(),'Incomplete treatment blocked');
    typeValue('afterLikelihood','2');typeValue('controls','Pilot');
    check(assess(change).residual.score===6 && $('controls').checkValidity(),'Residual calculation');
    const fresh=await sheetRows(change);
    check(assess(prepareImport(fresh,[]).items[0]).residual.score===6,'Round trip residual');
    $('save').click();$('dash').click();
    check(document.querySelectorAll('[data-review]').length===2,'Dashboard rows');
    $('scope').value='unknown';$('scope').dispatchEvent(new Event('change'));
    check(document.querySelectorAll('[data-review]').length===1,'Missing assessment filter');
    $('agenda').click();
    check($('paper').textContent.includes('ECAB')&&!$('paper').textContent.includes('Second review'),'CAB scope');
    $('demo').click();
    check(fits(),'Demo dashboard overflow');
    check(document.querySelector(".kpis").textContent.includes("6 من أصل 8"),"Arabic coverage label");
    check(document.querySelectorAll('[data-review]').length===8 && records.length===2,'Isolated demo');
    $('demo').click();$('list').click();$('importBtn').click();
    const files=new DataTransfer();files.items.add(new File([zipped],'input.xlsx'));
    $('workbook').files=files.files;await $('workbook').onchange();
    check(records.length===2 && !$('confirmImport').disabled,'Preview is read-only');
    $('confirmImport').click();
    check(records.length===3 && $('rows').textContent.includes('Example B'),'Import saved');
    check(fits(),'Register overflow');
    const legacyItem={...change,id:'legacy-example',impact:2,likelihood:4};
    for (const name of ['controls','afterImpact','afterLikelihood','answers']) delete legacyItem[name];
    check(assess(legacyItem).score===8 && assess(legacyItem).residual===null, 'Stored v1 rating');
    const partial=prepareImport([{values:['Title','Impact','Likelihood']},{line:2,values:['OK','3','2']},{line:3,values:['Bad','0','1']}],[]);
    check(partial.items.length===1 && partial.errors.length===1,'Mixed file');
    document.documentElement.dataset.checks = 'passed';
  } catch (error) {
    document.documentElement.dataset.checks = 'failed';
    document.documentElement.dataset.error = error.message;
  }
});
