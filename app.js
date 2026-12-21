const $ = selector => document.querySelector(selector);
const theme = $('#theme');
function applyTheme() {
  if (theme.value) document.documentElement.dataset.theme = theme.value.toLowerCase();
  else delete document.documentElement.dataset.theme;
}
try { theme.value = localStorage.getItem('tablet-theme') || ''; } catch {}
applyTheme();
theme.onchange = () => {
  applyTheme();
  try { localStorage.setItem('tablet-theme', theme.value); } catch {}
};

const chosen = new Set();
const format = n => n?.toLocaleString('en-US') ?? '—';
const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function monthNumber(label) {
  const quarter=label.match(/^Q([1-4])/);
  const iso=label.match(/^20\d{2}-(\d{2})/);
  if(quarter) return Number(quarter[1])*3;
  if(iso) return Number(iso[1]);
  return months.indexOf(label.slice(0,3))+1;
}
let tablets;
async function loadCatalog(file) {
  const local = location.protocol==='file:';
  const embedded = $('#embeddedCatalog');
  const status = $('#loading span');
  status.textContent='Loading tablets…';
  $('#retry').hidden=true;
  $('#openLocal').hidden=true;
  let catalog;
  try {
    if (embedded) catalog=JSON.parse(embedded.textContent);
    else if (file) catalog=JSON.parse(await file.text());
    else if (local) {
      status.textContent='Select the catalog file beside index.html to load it locally.';
      $('#openLocal').hidden=false;
      return;
    } else {
      const response=await fetch($('main').dataset.catalog);
      if (!response.ok) throw new Error('HTTP '+response.status);
      catalog=await response.json();
    }
    validateCatalog(catalog);
  } catch (error) {
    console.error(error);
    status.textContent='Could not load tablets.json. Check the file and try again.';
    $('#retry').hidden=local;
    $('#openLocal').hidden=!local;
    return;
  }
  tablets=catalog.tablets;
  $('#freshness').hidden=false;
  $('#updated').dateTime=catalog.updated;
  $('#updated').textContent=new Date(catalog.updated).toLocaleDateString('en-GB',{dateStyle:'long',timeZone:'UTC'});
  initialize(Number(catalog.updated.slice(0,4)));
  $('#comparator').hidden=false;
  $('#loading').hidden=true;
}
$('#retry').onclick=()=>loadCatalog();
$('#openLocal input').onchange=e=>{
  const file=e.target.files[0];
  e.target.value='';
  if (file) loadCatalog(file);
};
loadCatalog();

function initialize(snapshotYear) {
  const scoresByVersion={6:benchmarkEvidence(tablets),7:benchmarkEvidence(tablets,7)};
  let version=6, evidence=scoresByVersion[version];
  for (const t of tablets) {
    t.nativeLinux=['Desktop','Boot'].includes(t.linux);
    t.score=evidence.get(t.id).score;
    const [w,h]=t.resolution.split(' × ').map(Number);
    t.longEdge=Math.max(w,h);
    t.shortEdge=Math.min(w,h);
    t.pixels=w*h;
    const panel=t.displayKind||'';
    t.panel=/OLED/i.test(panel)?'oled':/LCD|IPS/i.test(panel)?'lcd':/E Ink/i.test(panel)?'ink':'';
    t.ppi=Math.round(Math.hypot(w,h)/t.size);
    t.launchAndroid=Number(t.android?.match(/^Android (\d+)/)?.[1])||null;
    t.year=releaseYear(t);
    t.release=t.year?t.year*12+monthNumber(t.launch):null;
    t.date=t.build || t.releaseDate || null;
    t.brand = t.name.startsWith('Galaxy') ? 'Samsung' : t.name.startsWith('Point Mobile ') ? 'Point Mobile' : t.name.split(' ')[0];
    t.euros = t.price.startsWith('€') ? Number(t.price.slice(1)) : null;

    if(t.rom==='Unverified') t.rom='Unknown';
    t.type = t.url?t.rom.split(' ')[0]:t.rom;
    t.linuxStatus=t.linux||'Unknown';
    t.bootStatus=t.unlockStatus||'Unknown';
    if(['Official','Unofficial'].includes(t.type)){
      t.setup=t.guide && t.bootStatus==='Documented'?'guided':
        t.guide && t.bootStatus==='Conditional'?'conditional':'other';
    }
    t.memory = Math.max(...t.ram.split('/')) || 0;
    t.capacity = Math.max(...t.storage.split('/')) || 0;
    t.published=Boolean(!t.conflictUrl && t.supportUrl && !t.end.includes('?') && t.end!=='Unknown');
    const year=t.end.match(/20[0-9]{2}/);
    t.support=t.conflictUrl?null:t.end==='Expired'?0:year?Number(year[0])*12+Math.max(monthNumber(t.end),1):null;
  }
  const lastYear=Math.max(...tablets.filter(t=>t.published).map(t=>Math.floor((t.support-1)/12)));
  for (let year=snapshotYear+1;year<=lastYear;year++) {
    $('#security').add(new Option('Into '+year+' or later',year));
  }
  const recentYears=[...new Set(tablets.map(t=>t.year).filter(y=>y>=2022))].sort((a,b)=>b-a);
  const yearSelect=$('#year');
  const older=yearSelect.querySelector('[value=older]');
  const defaultRelease=yearSelect.value;
  if(tablets.some(t=>!t.year)) yearSelect.add(new Option('Undated ODM models','undated'),older.nextElementSibling);
  for(const year of recentYears.filter(y=>y>2023).reverse()){
    yearSelect.add(new Option(year+' onwards','from'+year),older);
  }
  const exactYears=document.createElement('optgroup');
  exactYears.label='Exact year';
  yearSelect.append(exactYears);
  for(const year of recentYears) exactYears.append(new Option(year,year));
  for(const version of [...new Set(tablets.map(t=>t.launchAndroid).filter(Boolean))].sort((a,b)=>a-b)){
    $('#androidMin').add(new Option('Android '+version+'+',version));
  }
  for(const brand of [...new Set(tablets.map(t=>t.brand))].sort()) $('#brand').add(new Option(brand,brand));
  function matchesSecurity(t,filter) {
    switch(filter) {
      case '': return true;
      case 'known': return t.published;
      case 'active': return remainingMonths(t)>0;
      case 'expired': return t.published && !t.minimum && deadlinePassed(t);
      case 'conflict': return Boolean(t.conflictUrl);
      case 'duration': return Boolean(t.duration);
      case 'estimate': return t.end.includes('?');
      case 'unknown': return t.end==='Unknown' && !t.conflictUrl && !t.duration;
      default: return t.published && t.support >= Number(filter)*12+1;
    }
  }
  const playList='https://storage.googleapis.com/play_public/supported_devices.html';
  const sourceLink=(url,label)=>`<a href="${url}" target="_blank" rel="noopener">${label} ↗</a>`;
  const identities=[
    ['Model number','model',t=>t.model||'—'],
    ['Device ID','playDevice',t=>t.playDevice||t.code||'—'],
    ['Model evidence','modelUrl',t=>{
      const source=t.playListed?sourceLink(playList,'Google Play'):sourceLink(t.modelUrl||t.spec,'Device source');
      return source+(t.sharedModel?'<small>Shared ID · check edition</small>':'');
    }],
    ['Enterprise listing','enterpriseEnd',t=>t.enterpriseUrl?sourceLink(t.enterpriseUrl,t.enterpriseEnd):'—'],
    ['Other policy','policyUrl',t=>t.policyUrl?sourceLink(t.policyUrl,t.policyNote):'—']
  ];
  function deviceLabel(t){
    const redundant=t.model && t.name.toLowerCase().endsWith(t.model.toLowerCase());
    const specs=[redundant?'':t.model,t.code,t.android?.replace(' ',' '),t.region,t.category].filter(Boolean).join(' · ');
    return `<b>${t.name}</b>${specs?`<small>${specs}</small>`:''}${t.alias?`<small>Also sold as ${t.alias}</small>`:''}`;
  }
  let today,currentMonth;
  function remainingMonths(t) {
    if(!t.published || !t.support) return null;
    const deadline=t.support-(/^Q/.test(t.end)?2:0);
    return Math.max(0,deadline-currentMonth);
  }
  function deadlinePassed(t) {
    return t.support+(/^20\d\d$/.test(t.end)?11:0)<currentMonth;
  }
  function timeLeft(t) {
    const n=remainingMonths(t);
    if(n===null) return '';
    const period=[n>=12?Math.floor(n/12)+'y':'',n%12?n%12+'m':''].filter(Boolean).join(' ');
    const past=deadlinePassed(t);
    const text=n?(t.minimum?'≥ ':'')+period+' left':t.minimum?'Check minimum':
      past?'Date passed':/^Q|^20/.test(t.end)?'Check exact date':'This month';
    return '<small class="left">'+text+'</small>';
  }
  const reviews=Object.entries({manufacturerSupport:'Security',lineageOS:'LineageOS',bootloader:'Bootloader',
    alternativeOS:'Other OS',specifications:'Specifications',links:'Links'}).map(([category,label])=>{
    const key='checked_'+category;
    for(const t of tablets) t[key]=t.verified?.[category];
    return [label,key,t=>{
      const date=t[key];
      if(!date) return '<span class="uncertain">Undated</span>';
      const due=reviewDays[category] && Date.parse(today)-Date.parse(date)>=reviewDays[category]*86400000;
      return '<time class="reviewed">'+date+'</time><small>'+(due?'Review due':'Checked')+'</small>';
    }];
  });
  function points(t,value) {
    return (value && t.scoreType==='Estimate'?'≈':'')+format(value);
  }
  function scoreCell(t) {
    if(!t.score) return '—';
    const {type,sources}=evidence.get(t.id);
    const label=type==='Runs'?(sources.length===1?'1 run':sources.length+' runs'):
      type==='Review'?'Review':'Estimate';
    const score=points(t,t.score)+(type==='Review'?'¹':'');
    return `<button class="gb" data-evidence="${type}" data-tablet="${t.id}" aria-label="${t.name} GB${version} ${type} ${score}, show sources">${score}<small>${label}</small></button><meter min="0" max="11000" value="${t.score}"></meter>`;
  }
  function sourceList(item) {
    return item.sources.map(([url,score])=>sourceLink(url,
      (item.type==='Review'?new URL(url).hostname.replace(/^www\./,'')+' · ':'')+format(score))).join(' ');
  }
  $('#comparator').addEventListener('click',event=>{
    const button=event.target.closest('button.gb');
    if(!button) return;
    const t=tablets.find(row=>row.id===button.dataset.tablet);
    const item=evidence.get(t.id);
    $('#benchTitle').textContent=t.name+' · GB'+version+' multi';
    const peers=item.peers;
    const values=peers?peers.map(p=>p.score):item.sources.map(s=>s[1]);
    const range=values.length>1?' Range '+format(Math.min(...values))+'–'+format(Math.max(...values))+'.':'';
    const explanation=peers?'Estimated from the median scores of '+peers.length+' tablets with the same '+t.chip+' chipset. Each model counts once.':
      item.type==='Review'?'Measured in independent reviews. The median is shown when multiple tests are available.':
      'Median of the linked Geekbench '+version+' CPU runs for '+((version===7?t.benchmarkModel7:t.benchmarkModel)||t.model||t.name)+'.';
    $('#benchSources').innerHTML='<b>'+points(t,item.score)+'</b><p>'+explanation+range+'</p>'+
      (peers?peers.map(p=>`<article><b>${p.name}<span>${format(p.score)}</span></b><small>${p.type}</small>${sourceList(p)}</article>`).join(''):sourceList(item));
    $('#bench').showModal();
    $('#benchSources').scrollTop=0;
  });
  $('#benchClose').onclick=()=>$('#bench').close();
  const overview = [
    ['Tablet','name',deviceLabel],
    ['LineageOS','rom',t=>(!t.url?`<span class="uncertain">${t.rom}</span>`:`<a class="${t.type}" href="${t.url}" target="_blank" rel="noopener">${t.rom.replace('Historical unofficial','Historical')} ↗</a>${t.build?`<small><a target="_blank" rel="noopener" href="https://download.lineageos.org/devices/${t.code}/builds">Build · ${t.build} ↗</a></small>`:''}`)+`${t.thread?`<small><a href="${t.thread}" target="_blank" rel="noopener">${t.linkLabel} ↗</a></small>`:''}${t.note?`<small class="note">${t.note}</small>`:''}`],
    ['Launch price','euros',t=>t.priceUrl?`<a href="${t.priceUrl}" target="_blank" rel="noopener">${t.price}</a><small>${t.priceMarket}</small>${t.otherPrice?'<small>'+sourceLink(t.otherPriceUrl,t.otherPrice)+' '+t.otherPriceMarket+'</small>':''}`:t.price],
    ['GB6 multi','score',scoreCell],
    ['Pts / €100','value',t=>points(t,t.value)],
    ['RAM (GB)','memory',t=>t.ram.replaceAll('/','/<wbr>')],
    ['Storage (GB)','capacity',t=>t.storage.replaceAll('/','/<wbr>')],
    ['Security updates until','support',t=>{
      const missing=t.verified?.manufacturerSupport?'No term found':'Unknown';
      if(t.firmwarePolicy) return `<span class="uncertain">${missing}</span><small><a target="_blank" rel="noopener" href="${t.firmwarePolicy}">Firmware · 3+ years ↗</a></small>`;
      const link=(url,label)=>`<a href="${url}" target="_blank" rel="noopener">${label}&nbsp;↗</a>`;
      const scope=t.scope?`<small>${t.scope}</small>`:'';
      if(t.conflictUrl) return `<span class="uncertain">Conflicting ${/years/i.test(t.primary+t.secondary)?'terms':'dates'}</span><small>${link(t.supportUrl,t.primary)}</small><small>${link(t.conflictUrl,t.secondary)}</small>${scope}`;
      if(t.duration) return link(t.supportUrl,t.duration)+'<small class="evidence term">Term only</small>'+scope;
      if(t.end.endsWith('?')){
        const estimate=t.end.slice(0,-1);
        return (t.supportUrl?link(t.supportUrl,estimate):estimate)+'<small class="evidence estimate">Estimated</small>'+scope;
      }
      const date=(t.minimum?'At least ':'')+t.end;
      return t.supportUrl?link(t.supportUrl,date)+timeLeft(t)+scope:'<span class="uncertain">'+(date==='Unknown'?missing:date)+'</span>';
    }]
  ];
  // Attribute only the linked specification page. Individual fields can have separate sources.
  const makerDomains=('samsung.com mi.com oneplus.com lenovo.com '+
    'motorola.com motorola.in oppo.com honor.com google.com tcl.com acer.com '+
    'boox.com alldocube.com blackview.hk ulefone.com oukitel.com doogee.cc '+
    'teclast.com realme.com wacom.com xp-pen.de agmmobile.com oscal.hk fossibot.com').split(' ');
  function specLabel(t){
    const host=new URL(t.spec).hostname;
    if(makerDomains.some(d=>host===d || host.endsWith('.'+d))) return 'Manufacturer';
    return labName(t.spec);
  }
  for(const t of tablets) t.specLabel=specLabel(t);
  const hardware = [
    ['Chipset','chip',t=>`<a href="${t.spec}" target="_blank" rel="noopener">${t.chip==='—'?'Device specs':t.chip}</a><small class="evidence spec">${t.specLabel}</small><small>${(t.refs||[]).map((ref,i)=>`<a href="${ref}" target="_blank" rel="noopener">Ref ${i+1} ↗</a>`).join(' · ')}</small>`],
    ['Display','size',t=>`${t.size}″<small>${t.resolution || '—'}</small><small>${t.displayKind||''}</small>`],
    ['Hz','hz',t=>format(t.hz)],
    ['Battery (mAh)','battery',t=>format(t.battery)],
    ['Weight (g)','weight',t=>format(t.weight)+(t.weightNote?`<small>${t.weightNote}</small>`:'')],
    ['Charging (W)','watts',t=>`${format(t.watts)}<small>${t.powerNote || ''}</small>`]
  ];
  const priceColumns = [
    ['Your price','local',t=>`<input class="offer" type="number" min="0" step="any" placeholder="Enter price" aria-label="Price for ${t.name}" data-code="${t.id}" value="${t.local ?? ''}">`],
    ['Pts / 100','localValue',t=>points(t,t.localValue)]
  ];
  const compatibility = [
    ['LineageOS setup','setup',t=>({guided:'Guide + documented unlock',conditional:'Guide + conditional unlock',other:'Setup gaps'})[t.setup]||'—'],
    ['Build evidence','date',t=>`${t.date||t.dateLabel||'—'}<small>${t.build?'Official ZIP':t.type==='Historical'?'Historical post':!t.url?'':t.type==='Development'?'Project only':t.type==='GSI'?'Generic image':t.type==='Experimental'?'Experimental':'Community release'}</small>`],
    ['ROM checked','checked_lineageOS',t=>t.checked_lineageOS||'Undated'],
    ['Bootloader','bootStatus',t=>`<div class="check">${(t.unlockUrl||t.guide) && t.unlockStatus?sourceLink(t.unlockUrl||t.guide,t.bootStatus):t.bootStatus}${t.unlock==='Unverified'?'':'<small>'+t.unlock+'</small>'}</div><small>${t.policy?`<a href="${t.policy}" target="_blank" rel="noopener">Xiaomi policy ↗</a>`:''}</small>`],
    ['Unlock checked','checked_bootloader',t=>t.checked_bootloader||'Undated'],
    ['Required firmware','firmware',t=>`${t.firmware||'Unconfirmed'}${t.guide?`<small><a target="_blank" rel="noopener" href="${t.guide}">Installation guide ↗</a></small>`:''}`]
  ];
  const linuxLabels={Container:'Android container','Non-booting':'Non-booting','No known support':'No known support',Desktop:'Desktop reported',Boot:'Boot reported',Development:'In development',VM:'Android VM'};
  const alternatives = [
    ['Linux','linux',t=>t.linux==='VM'?sourceLink(t.linuxVmUrl,'Android VM')+'<small>Native unknown</small>':linuxLabels[t.linux]||'Unknown'],
    ['Project','project',t=>t.project?`<a target="_blank" rel="noopener" href="${t.projectUrl}">${t.project} ↗</a>${t.ubuntu?`<small><a target="_blank" rel="noopener" href="${t.ubuntu}">Ubuntu 26.04 ↗</a></small>`:''}`:'—'],
    ['OS checked','checked_alternativeOS',t=>t.checked_alternativeOS||'Undated'],
    ['Reported status','projectNote',t=>`<div class="check">${t.projectNote||'—'}</div>`]
  ];
  const labMetrics=[
    ['Lab GB6 multi','labGb6'],['AnTuTu v10','antutu10'],['AnTuTu v11','antutu11'],['PCMark Work 3.0','pcmarkWork3'],['3DMark Wild Life','wildLife'],['3DMark Wild Life Extreme','wildLifeExtreme']
  ].filter(([,key])=>tablets.some(t=>t[key])).map(([title,key])=>
    [title,key,t=>t[key]?sourceLink(t.testLinks?.[key]||t.testUrl,format(t[key])):'—']);
  function detail(title,key,show=value=>value) {
    return [title,key,t=>t[key]?sourceLink(t.featureLinks?.[key]||t.spec,show(t[key])):'—'];
  }
  function labName(url) {
    const host=new URL(url).hostname.replace(/^www\./,'');
    return {'benchmarks.ul.com':'UL median','notebookcheck.net':'Notebookcheck','notebookcheck.com':'Notebookcheck','gsmarena.com':'GSMArena',
      'hitechcentury.com':'Hitech Century','mobil.se':'Mobil'}[host]||host;
  }
  const labSource=['Test source','testUrl',t=>t.testUrl?sourceLink(t.testUrl,labName(t.testUrl))+
    (t.testConfig?'<small>'+t.testConfig+'</small>':'')+
    [...new Set(Object.values(t.testLinks||{}))].map(url=>'<small>'+sourceLink(url,labName(url))+'</small>').join(''):'—'];
  const components=[detail('GPU','gpu'),detail('Storage type','storageType')];
  const radios=[detail('Wi-Fi','wifi'),detail('Bluetooth','bluetooth')];
  const durationLabel=m=>Math.floor(m/60)+'h '+String(m%60).padStart(2,'0')+'m';
  const longevity=[
    detail('Active use','activeMinutes',durationLabel),
    detail('Wi-Fi browsing','wifiMinutes',durationLabel),
    detail('EU battery cycles','cycles',format),detail('EU repair class','repairClass')
  ];
  const euLabels=[
    ['EU model','euModel',t=>t.euUrl?sourceLink(t.euUrl,t.euModel):'—'],
    ['Hours per charge','euHours'],['Energy class','energyClass'],
    ['User-replaceable battery','replaceable'],['Drop class','dropClass'],
    ['Ingress protection','ipRating'],['Update years','euYears']
  ].map(([label,key,cell])=>[label,key,cell || (t=>t[key]??'—')]);
  const media=[detail('Panel','displayKind'),['Density (ppi)','ppi',t=>format(t.ppi)],
    detail('Brightness (nits)','brightness'),detail('Measured max (nits)','measuredNits',format),detail('HDR','hdr'),detail('Speakers','speakers'),detail('Loudness (LUFS)','speakerLufs')];
  const features = [
    ['microSD','sd','microSD slot'],
    ['USB data','usb','USB 3 or faster',v=>/^(3|4|5 |10 |20 |40 )/.test(v)],
    ['Video out','videoOut','Wired video out'],
    ['GPS','gps','GPS'],
    ['Active pen','pen','Active pen'],
    ['Widevine','widevine','Widevine L1',v=>v==='L1'],
    ['3.5 mm jack','jack','3.5 mm jack']
  ];
  const connectivity=features.map(([title,key])=>[title,key,t=>t[key]?
    `<a href="${t.featureLinks?.[key]||t.featureUrl||t.spec}" target="_blank" rel="noopener">${t[key]} ↗</a>`:'—']);
  const requirements=[['Native Linux','nativeLinux','Native Linux'],['Linux desktop','linux','Linux desktop',v=>v==='Desktop'],
    ...features,...labMetrics.map(([title,key])=>
    [title,key,key==='wildLifeExtreme'?'Wild Life Extreme':title]),['Active use','activeMinutes','Battery test'],
    ['Repairability','repairClass','EU repair class'],
    ['Sheet','euModel','EU product sheet'],['Endurance','euHours','100+ EU hours',v=>v>=100],
    ['Cycles','cycles','1,000+ cycles',v=>v>=1000],['Battery','replaceable','Replaceable battery',v=>v==='Yes'],
    ['Energy','energyClass','Energy A–C',v=>v<='C'],['Drops','dropClass','Drop class A–B',v=>v<='B'],
    ['Protection','ipRating','IP68',v=>v==='IP68'],['Updates','euYears','6+ EU update years',v=>v>=6]];
  $('#requirements').innerHTML=requirements.map(([,key,label])=>
    `<label><input type="checkbox" value="${key}">${label}<small></small></label>`).join('')+'<button>Clear features</button>';
  function clearFeatures(){
    $('#requirements').querySelectorAll('input').forEach(el=>el.checked=false);
  }
  $('#requirements button').onclick=()=>{clearFeatures();render()};
  $('#requirements').onchange=render;
  const referenceTablet=tablets.find(t=>t.code==='pipa');
  const releaseColumn=['Released','release',t=>`<a href="${t.spec}" target="_blank" rel="noopener">${t.launch}</a><small>${t.launchNote||''}</small>`];
  const summaryDevice=['Tablet','name',t=>deviceLabel(t)+(t.nativeLinux?
    '<small>'+sourceLink(t.projectUrl,t.linux==='Desktop'?'Linux desktop':'Linux boot')+'</small>':'')];
  const summary=[summaryDevice,overview[7],releaseColumn,overview[1],hardware[1],hardware[2],overview[5],overview[6],overview[3],hardware[3],hardware[0],hardware[4],hardware[5],overview[2],overview[4]];
  const widths = {name:187,support:125,release:75,rom:106,size:84,hz:40,memory:62,capacity:74,score:69,battery:68,chip:112,weight:61,watts:61,euros:61,value:56};
  const headings = {support:'Security until',memory:'RAM',capacity:'Storage',score:'GB6',euros:'Price',value:'Pts',battery:'Battery',weight:'Weight',watts:'Charge'};
  const units = {memory:'GB',capacity:'GB',score:'multi',euros:'launch',value:'/ €100',battery:'mAh',weight:'g',watts:'W'};
  const profile=$('#profile');
  const presets=Object.keys(rankProfiles);
  for(const name of presets) profile.add(new Option(name,name));
  profile.add(new Option('Custom','Custom'));
  profile.lastChild.disabled=true;
  $('#weights').innerHTML=rankLabels.map((label,i)=>
    '<label>'+label+'<output></output><input type="range" min="0" max="100" step="1" aria-label="'+label+'" id="priority'+i+'"></label>').join('');
  const sliders=[...document.querySelectorAll('#weights input')];
  const priorities=()=>sliders.map(el=>el.valueAsNumber);
  function showWeights(){
    const total=priorities().reduce((sum,w)=>sum+w,0);
    sliders.forEach(el=>{
      const share=total?Math.round(el.valueAsNumber*1000/total)/10:0;
      el.previousElementSibling.textContent=share+'%';
      el.setAttribute('aria-valuetext',el.value+' weight, '+share+'% of score');
    });
    $('#rankHelp').textContent=total?'Select a score for its breakdown. Missing values earn zero. Evidence excludes estimates.':'Raise at least one weight to score tablets.';
  }
  function applyWeights(values){
    if(values.length===8) values=values.concat([0,0,0,0]);
    if(values.length===12) values=values.concat(0);
    const valid=values.length===sliders.length && values.every(v=>Number.isInteger(v) && v>=0 && v<=100);
    const weights=valid?values:rankProfiles[presets[0]];
    sliders.forEach((el,i)=>el.value=weights[i]);
    profile.value=presets.find(name=>rankProfiles[name].every((v,i)=>v===weights[i]))||'Custom';
    showWeights();
  }
  function expandWeights(open){
    $('#adjust').ariaExpanded=String(open);
    $('#weights').hidden=!open;
    $('#adjust').textContent=open?'Hide weights':'Adjust weights';
  }
  $('#adjust').onclick=()=>expandWeights($('#weights').hidden);
  function rerank(){
    sort='rating';
    direction=-1;
    $('section .scroll').scrollTop=0;
    render();
  }
  profile.onchange=()=>{applyWeights(rankProfiles[profile.value]);rerank()};
  $('#weights').oninput=()=>{profile.value='Custom';showWeights()};
  $('#weights').onchange=()=>{applyWeights(priorities());rerank()};
  $('#minEvidence').onchange=render;
  $('#rankOffers').onchange=rerank;
  const rankingColumns=[
    ['Score / 100','rating',t=>t.rating==null?'—':
      '<button class="rankScore" data-id="'+t.id+'" aria-label="'+t.name+' score breakdown">'+
      (t.ranking.estimated?'≈':'')+t.rating.toFixed(1)+'</button><meter min="0" max="100" value="'+t.rating+'"></meter>'],
    ['Evidence','completeness',t=>t.completeness+'%'+(t.ranking.estimated?'<small>'+t.ranking.estimated+'% estimated</small>':'')]
  ];
  document.addEventListener('click',event=>{
    const button=event.target.closest('.rankScore');
    if(!button) return;
    const t=tablets.find(row=>row.id===button.dataset.id);
    $('#rankTitle').textContent=t.name+' · '+t.rating.toFixed(1)+' / 100';
    $('#rankBody').innerHTML='<p>'+profile.value+' · '+t.completeness+'% evidence · '+t.ranking.estimated+'% estimated</p>'+
      t.ranking.parts.filter(p=>p.maximum).map(p=>'<article><b>'+p.name+'<span>'+p.earned.toFixed(1)+' / '+p.maximum.toFixed(1)+'</span></b>'+
        p.metrics.map(m=>'<small>'+m.label+' · '+m.value+(m.estimate?' (estimate)':'')+' · '+
          (m.credit==null?'Missing':Math.round(100*m.credit)+'% credit')+'</small>').join('')+'</article>').join('')+
      '<p>Each metric gets an equal share within its category. Missing values earn zero. Scores are capped at each maximum. Displayed values are rounded.</p>';
    $('#breakdown').showModal();
    $('#rankBody').scrollTop=0;
  });
  $('#rankClose').onclick=()=>$('#breakdown').close();
  const resolution=['Resolution','pixels',t=>sourceLink(t.spec,t.resolution)];
  const groups=[
    ['Overview',summary.slice(1)],
    ['Personal ranking',rankingColumns],
    ['Display and audio',[resolution,...media]],
    ['Battery and repair',longevity],
    ['Connectivity and accessories',[...connectivity,...radios]],
    ['Models and software',[identities[0],identities[1],compatibility[0],compatibility[3],alternatives[0],alternatives[1]]],
    ['Performance',[...components,...labMetrics]],
    ['EU labels',euLabels]
  ];
  const optional=groups.slice(1).flatMap(([,columns])=>columns);
  const optionalKeys=new Set(optional.map(([,key])=>key));
  Object.assign(widths,{pixels:105,ppi:75,bootStatus:175,displayKind:100,measuredNits:105});
  // Store only differences from the default layout of each view.
  const layouts=new Map();
  function layout(){
    const view=$('#view').value;
    if(!layouts.has(view)) layouts.set(view,new Set());
    return layouts.get(view);
  }
  function visibleColumn(key){
    const optional=$('#view').selectedIndex===0 && optionalKeys.has(key);
    return layout().has(key)===optional;
  }
  function renderPicker(view){
    const options=$('#options');
    const current=view+'-'+version;
    if(options.dataset.layout!==current){
      options.dataset.layout=current;
      const sections=view===0?groups:[[$('#view').selectedOptions[0].textContent,views[view].slice(1)]];
      options.innerHTML='<div class="columnActions"><button type="button" id="defaultColumns">Defaults</button><button type="button" id="allColumns">Show all</button><button type="button" id="clearColumns">Tablet only</button></div>'+
        sections.map(([title,columns])=>'<strong>'+title+'</strong>'+columns.map(([label,key])=>
          '<label><input type="checkbox" value="'+key+'">'+label+'</label>').join('')).join('');
      options.scrollTop=0;
    }
    for(const input of options.querySelectorAll('input')) input.checked=visibleColumn(input.value);
  }
  $('#options').onchange=event=>{
    const {value,checked}=event.target;
    if(checked!==visibleColumn(value)) {
      if(layout().has(value)) layout().delete(value); else layout().add(value);
      render();
    }
  };
  $('#options').onclick=event=>{
    if(!event.target.matches('button')) return;
    layout().clear();
    if(event.target.id!=='defaultColumns'){
      const show=event.target.id==='allColumns';
      for(const input of $('#options').querySelectorAll('input')){
        if(show!==visibleColumn(input.value)) layout().add(input.value);
      }
    }
    render();
  };
  document.addEventListener('click',e=>{if(!e.target.closest('#features')) $('#features').open=false;if(!e.target.closest('#picker')) $('#picker').open=false});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && $('#features').open){$('#features').open=false;$('#features summary').focus()}
    if(e.key==='Escape' && $('#picker').open){$('#picker').open=false;$('#picker summary').focus()}
  });
  matchMedia('(max-width:700px)').addEventListener('change',()=>render());
  const views = [[...summary,...optional],[overview[0],overview[7],...hardware,...longevity],[overview[0],...priceColumns,overview[7],overview[3],overview[1]],[overview[0],overview[7],overview[1],...compatibility],[overview[0],overview[7],...alternatives,overview[3]],overview,[overview[0],releaseColumn,identities[0],identities[1],identities[2],overview[7],identities[3],identities[4]],[overview[0],overview[7],...connectivity,...radios],[overview[0],...reviews],
    [overview[0],hardware[0],...components,overview[3],...labMetrics,labSource,overview[4]],
    [overview[0],hardware[1],hardware[2],resolution,...media,connectivity.find(([,key])=>key==='jack')],
    [overview[0],euLabels[0],euLabels[1],...longevity.slice(2),...euLabels.slice(2)],
    [overview[0],...rankingColumns,overview[3],overview[7],['Price','rankingPrice',t=>usingOffers() && t.local?'€'+t.local+'<small>My price</small>':overview[2][2](t)],hardware[1],hardware[2],hardware[3],hardware[5],hardware[4],overview[1],alternatives[0],...connectivity.filter(([,key])=>['pen','videoOut'].includes(key))]];
  let sort = 'support', direction = -1;
  const makers=[
    ['Qualcomm',/Snapdragon|Qualcomm|Dragonwing/i],['MediaTek',/MediaTek|Dimensity|Helio|Kompanio/i],
    ['Samsung',/Exynos/i],['Google',/Tensor/i],['Unisoc',/Unisoc/i],
    ['Rockchip',/Rockchip/i],['Allwinner',/Allwinner/i]
  ];
  const wifiLevel=value=>['5','6','6E','7'].indexOf(value?.split(' ')[0]);
  for(const t of tablets){
    t.maker=makers.find(([,pattern])=>pattern.test(t.chip))?.[0];
    t.gpuFamily=t.gpu?.match(/Adreno|Mali|Immortalis|Xclipse|PowerVR|IMG/i)?.[0];
    t.ufs=t.storageType?.startsWith('UFS')?Math.max(0,...Array.from(t.storageType.matchAll(/\b(\d)\.\d/g),m=>Number(m[1]))):0;
    t.coreComplete=Boolean(t.chip!=='—' && !/^octa-core/i.test(t.chip) && t.size && t.resolution &&
      t.hz && t.memory && t.capacity && t.battery && t.watts && t.weight);
    t.extendedComplete=Boolean(t.coreComplete && t.displayKind && t.gpu && t.storageType && t.wifi && t.bluetooth);
    t.searchText=[t.brand,t.name,t.code,t.model,t.playDevice,t.chip,t.project,
      t.linux && t.linux!=='No known support'?'Linux '+linuxLabels[t.linux]:'',t.rom,t.android,t.launch,
      t.alias,t.searchNames,t.euModel,t.region,t.category,t.displayKind,t.storageType,t.wifi,t.gpu,t.hdr].join(' ').toLowerCase();
  }
  for(const [id,key] of [['maker','maker'],['gpuFamily','gpuFamily'],['btMin','bluetooth']]){
    for(const value of [...new Set(tablets.map(t=>t[key]).filter(Boolean))].sort()){
      $('#'+id).add(new Option(value+(id==='btMin'?'+':''),value));
    }
  }

  // Upgrade single-choice markup while retaining the values used by existing links.
  const multi=new Map();
  for(const id of ['brand','year','security','rom','linuxStatus','bootStatus','known','maker','gpuFamily','drive','size','panel']){
    const select=$('#'+id);
    const title=select.parentElement.firstChild.textContent;
    const widget=document.createElement('details');
    widget.className='multi';
    widget.innerHTML='<summary><b></b><span></span></summary><div class="choices"><div class="choiceTools"><button type="button">Clear</button></div></div>';
    widget.querySelector('b').textContent=title;
    const panel=widget.querySelector('.choices');
    let exclude;
    if(id==='brand'){
      const label=document.createElement('label');
      label.innerHTML='<input type="checkbox" id="excludeBrands">Exclude selected';
      panel.firstChild.prepend(label);
      exclude=label.firstChild;
    }
    const empty=[...select.options].find(option=>!option.value).textContent;
    const items=[...select.options].filter(option=>option.value).map(option=>{
      const label=document.createElement('label');
      label.innerHTML='<input type="checkbox"><span></span><small></small>';
      label.firstChild.value=option.value;
      label.querySelector('span').textContent=option.textContent;
      panel.append(label);
      return {input:label.firstChild,count:label.lastChild,value:option.value,label:option.textContent};
    });
    const clear=()=>{
      for(const item of items) item.input.checked=false;
      if(exclude) exclude.checked=false;
    };
    if(id==='year'){
      widget.querySelector('button').textContent=empty;
      // A rolling range would mask individual years within it.
      const range=v=>v==='recent' || v.startsWith('from');
      panel.oninput=({target})=>{
        if(target.checked) for(const {input} of items){
          if(input!==target && (range(target.value)||range(input.value))) input.checked=false;
        }
      };
    }
    const reset=()=>{
      clear();
      if(id==='year') items.find(item=>item.value===defaultRelease).input.checked=true;
    };
    widget.querySelector('button').onclick=()=>{clear();render()};
    const done=document.createElement('button');
    done.type='button';
    done.textContent='Done';
    done.onclick=()=>{widget.open=false;widget.querySelector('summary').focus()};
    panel.firstChild.append(done);
    multi.set(id,{title,widget,items,exclude,clear,reset,empty,advanced:!!select.closest('#extra')});
    select.parentElement.replaceWith(widget);
    widget.id=id;
    // Keep menus within the viewport when the responsive grid changes columns.
    function fitChoices(){
      if(!widget.open) return;
      panel.style.transform='';
      const box=panel.getBoundingClientRect();
      const shift=Math.max(8-box.left,Math.min(0,document.documentElement.clientWidth-8-box.right));
      if(shift) panel.style.transform='translateX('+shift+'px)';
    }
    widget.addEventListener('toggle',fitChoices);
    window.addEventListener('resize',fitChoices);
  }
  document.addEventListener('click',event=>{
    for(const {widget} of multi.values()) if(!widget.contains(event.target)) widget.open=false;
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape') for(const {widget} of multi.values()) if(widget.open){
      widget.open=false;
      widget.querySelector('summary').focus();
    }
  });

  $('#labFilters div').innerHTML=labMetrics.map(([title,key])=>
    '<label>'+title+'<input type="number" min="0" placeholder="Any" id="'+key+'"></label>').join('');
  const controls=[...document.querySelectorAll('form input:not([type=checkbox]), form select, #view, #benchmark, #minEvidence')];
  const defaults=new Map(controls.map(el=>[el,el.value]));
  const advanced=controls.filter(el=>el.closest('#extra'));
  const filterControls=controls.filter(el=>el.id!=='view');
  const featureInputs=[...document.querySelectorAll('#requirements input')];
  const facets=[...document.querySelectorAll('form select'),$('#minEvidence')];


  const inspect=$('#inspect'), comparison=$('#comparison');
  let sideMode=false, conditions=[];
  inspect.add(new Option('Select a tablet',''));
  for(const t of [...tablets].sort((a,b)=>a.name.localeCompare(b.name))){
    inspect.add(new Option(t.name,t.id));
  }
  function showReasons(){
    const t=tablets.find(t=>t.id===inspect.value), box=$('#conditions');
    box.replaceChildren();
    if(!t) return;
    const rejected=conditions.filter(c=>!c.test(t));
    box.textContent=rejected.length?'Outside your filters':'Meets all active filters';
    for(const c of conditions){
      const line=document.createElement('div');
      line.textContent=(rejected.includes(c)?'Failed or unknown · ':'Passed · ')+c.label;
      box.append(line);
    }
    const dates=Object.entries({...t.verified,...t.fieldChecked});
    if(dates.length){
      const note=document.createElement('small');
      note.textContent='Last checked · '+dates.map(([k,d])=>k+' '+d).join(' · ');
      box.append(note);
    }
  }
  inspect.onchange=showReasons;
  function reportMatches(rows){
    showReasons();
    const metrics=$('#metrics'), near=$('#near');
    metrics.replaceChildren();
    for(const [label,test] of [
      ['Published support date',t=>t.published],['Term only',t=>t.duration],
      ['Conflicting policies',t=>t.conflictUrl],['Measured GB'+version,t=>evidence.get(t.id).sources],
      ['LineageOS official or unofficial',t=>['Official','Unofficial'].includes(t.type)],
      ['Native Linux evidence',t=>t.nativeLinux],
      ['Bootloader policy or guide',t=>['Documented','Conditional','Restricted'].includes(t.bootStatus)]
    ]){
      const count=rows.filter(test).length, line=document.createElement('div');
      line.textContent=label+' · '+count+' / '+rows.length;
      const bar=document.createElement('meter');
      bar.max=rows.length||1;
      bar.value=count;
      bar.setAttribute('aria-label',label);
      line.append(bar);
      metrics.append(line);
    }
    near.replaceChildren();
    near.hidden=true;
    // Keep date filters strict and offer an explicit way to see older or undated search hits.
    if($('#query').value.trim() && conditions.some(c=>c.key==='year')){
      const outside=tablets.filter(t=>conditions.every(c=>c.key==='year'?!c.test(t):c.test(t)));
      if(outside.length){
        near.hidden=false;
        const show=document.createElement('button');
        show.type='button';
        show.textContent='Show all years ('+outside.length+' more)';
        show.onclick=()=>{multi.get('year').clear(); render(); $('#query').focus()};
        near.append(show,' ',outside.slice(0,3).map(t=>t.name).join(' · '));
      }
    }
    if(rows.length || !near.hidden) return;
    const candidates=tablets.map(t=>({t,miss:conditions.filter(c=>!c.test(t))}))
      .filter(x=>!x.miss.some(c=>['query','year'].includes(c.key)))
      .sort((a,b)=>a.miss.length-b.miss.length || b.t.rating-a.t.rating).slice(0,3);
    if(!candidates.length) return;
    near.hidden=false;
    near.textContent='No exact results. Closest by fewest missed filters, then ranking score';
    for(const {t,miss} of candidates){
      const line=document.createElement('div'), button=document.createElement('button');
      button.type='button';
      button.textContent=t.name;
      button.onclick=()=>{
        inspect.value=t.id;
        $('#insights').open=true;
        showReasons();
        inspect.focus();
      };
      line.append(button,' Failed or unknown · '+miss.map(c=>c.label).join(' · '));
      near.append(line);
    }
  }
  function filterRows({ranking,reference,offers,view}){
    const value=Object.fromEntries(filterControls.map(el=>[el.id,el.value]));
    const terms=value.query.toLowerCase().match(/[^\s(),–—]+/g) || [];
    // A model number like 10 should not match the 10 inside T1101 in a multi-word query.
    const checks=terms.map(term=>{
      if(terms.length>1 && /^\d+$/.test(term)){
        const number=new RegExp('(?:^|[^0-9])'+term+'(?![0-9])');
        return text=>number.test(text);
      }
      return text=>text.includes(term);
    });
    const matches={
      query:t=>checks.every(check=>check(t.searchText)),
      brand:(t,v)=>t.brand===v,
      market:(t,v)=>v==='cn'?t.region==='China':t.region!=='China' && t.category!=='ODM configuration',
      rom:(t,v)=>v==='evidence'?['Official','Unofficial'].includes(t.type):t.type===v,
      linuxStatus:(t,v)=>v==='native'?t.nativeLinux:
        v==='hosted'?['VM','Container'].includes(t.linux):t.linuxStatus===v,
      setup:(t,v)=>t.setup===v,
      known:(t,v)=>{
        if(v==='term') return t.published || Boolean(t.duration);
        if(v==='measured') return Boolean(evidence.get(t.id).sources);
        return Boolean(t[v]) && !['—','Unknown','Unverified'].includes(t[v]);
      },
      year:(t,v)=>v==='undated'?t.year===null:v==='older'?t.year!==null && t.year<2023:v==='recent'?t.year>=2023:v.startsWith('from')?t.year>=Number(v.slice(4)):t.year===Number(v),
      security:matchesSecurity,
      remaining:(t,v)=>remainingMonths(t)>=Number(v),
      size:(t,v)=>v===(t.size<10?'small':t.size<12?'medium':'large'),
      weight:(t,v)=>t.weight!=null && t.weight<=Number(v),
      performance:(t,v)=>v==='measured'?Boolean(evidence.get(t.id).sources):
        v==='reference'?Boolean(reference && t.score>=reference):t.score>=Number(v),
      budget:(t,v)=>((view===2?t.local:offers?t.rankingPrice:t.euros)??Infinity)<=Number(v),
      pixels:(t,v)=>{
        const [long,short]=v.split('x').map(Number);
        return t.longEdge>=long && t.shortEdge>=short;
      },
      wifiMin:(t,v)=>wifiLevel(t.wifi)>=wifiLevel(v),
      drive:(t,v)=>v==='UFS'||v==='eMMC'?t.storageType?.startsWith(v):t.ufs>=Number(v),
      complete:(t,v)=>v==='core'?t.coreComplete:t.extendedComplete
    };
    for(const key of ['maker','gpuFamily','panel','bootStatus']) matches[key]=(t,v)=>t[key]===v;
    const numbers={ram:'memory',storage:'capacity',minScore:'score',minValue:'value',
      androidMin:'launchAndroid',refresh:'hz',btMin:'bluetooth',minEvidence:'completeness'};
    for(const [,key] of labMetrics) numbers[key]=key;
    for(const key of [...Object.keys(numbers),'ppi','measuredNits','battery','watts','activeMinutes','wifiMinutes','cycles']){
      matches[key]=(t,v)=>Number(t[numbers[key]||key])>=Number(v);
    }

    const rules=[];
    const chips=[];
    function add(label,text,remove,advanced=false){
      chips.push({label,text,remove,advanced});
    }
    for(const el of filterControls){
      const key=el.id,v=el.value;
      if(key==='benchmark'||(key==='minEvidence' && !ranking)) continue;
      if(el.type==='number' && v && Number(v)<=0 && key!=='budget') continue;
      if(v!==defaults.get(el)) {
        const label=el.closest('label').firstChild.textContent;
        const text=el.selectedOptions?.[0]?.textContent || v;
        add(label,text,()=>{el.value=defaults.get(el)},el.closest('#extra'));
      }
      if(!v || (v==='0' && key!=='budget' && key!=='query') || key==='minSize' || key==='maxSize') continue;
      rules.push([key,t=>matches[key](t,v)]);
    }
    if(value.minSize || value.maxSize){
      rules.push(['size',t=>t.size>=Number(value.minSize) && (!(Number(value.maxSize)>0) || t.size<=Number(value.maxSize))]);
    }
    const tests=[];
    for(const [key,group] of multi){
      const chosen=group.items.filter(item=>item.input.checked);
      const exclude=group.exclude?.checked;
      const label=exclude?'Exclude brand':group.title;
      const summary=group.widget.querySelector('summary span');
      summary.textContent=(exclude && chosen.length?'Except ':'')+(chosen.length===1?chosen[0].label:chosen.length?chosen.length+' selected':group.empty);
      // Required fields intersect. Give each its own count under the other active requirements.
      if(key==='known'){
        for(const item of group.items){
          const id=key+':'+item.value;
          const match=t=>matches.known(t,item.value);
          if(item.input.checked){
            rules.push([id,match]);
            add('Known',item.label,()=>{item.input.checked=false},group.advanced);
          }
          tests.push([id,match,count=>{
            item.count.textContent=count;
            item.input.disabled=!count && !item.input.checked;
          }]);
        }
        continue;
      }
      if(chosen.length) rules.push([key,t=>chosen.some(item=>matches[key](t,item.value))!==Boolean(exclude)]);
      if(key==='year' && !chosen.length) add(label,group.empty,group.reset);
      for(const item of chosen){
        if(key==='year' && item.value===defaultRelease) continue;
        add(label,item.label,()=>{
          item.input.checked=false;
          if(chosen.length===1) group.reset();
        },group.advanced);
      }
      for(const item of group.items) tests.push([key,t=>matches[key](t,item.value),count=>{
        item.count.textContent=count;
        item.input.disabled=!count && !item.input.checked;
      }]);
    }
    let featureCount=0;
    requirements.forEach(([,key,label,test],i)=>{
      const el=featureInputs[i],id='need:'+key;
      const match=t=>t[key] && (test?test(t[key]):t[key]!=='No');
      if(el.checked){
        featureCount++;
        rules.push([id,match]);
        add('Feature',label,()=>{el.checked=false});
      }
      tests.push([id,match,count=>{
        el.disabled=!count && !el.checked;
        el.parentElement.querySelector('small').textContent=count;
      }]);
    });
    $('#features summary').textContent=featureCount?'Features ('+featureCount+')':'Features';
    for(const el of facets){
      if(el.id==='minEvidence' && !ranking) continue;
      for(const option of el.options){
        const v=option.value;
        const clear=!v || v==='0';
        tests.push([el.id,t=>clear || matches[el.id](t,v),count=>{
          option.disabled=!clear && !option.selected && !count;
          option.label=option.textContent+(option.selected?'':' ('+count+')');
        }]);
      }
    }
    // A row that fails just one filter still contributes to alternatives in that group.
    const rows=[],near=new Map();
    for(const t of tablets){
      let failed=null, multiple=false;
      for(const [key,test] of rules){
        if(test(t)) continue;
        if(failed){multiple=true;break}
        failed=key;
      }
      if(multiple) continue;
      if(!failed) rows.push(t);
      else {
        if(!near.has(failed)) near.set(failed,[]);
        near.get(failed).push(t);
      }
    }
    for(const [key,test,update] of tests){
      update(rows.filter(test).length+(near.get(key)?.filter(test).length||0));
    }
    if($('#estimates').checked) add('Benchmark','Include estimates',()=>{$('#estimates').checked=false});
    const active=chips.filter(c=>c.advanced).length;
    $('#more').textContent=($('#more').ariaExpanded==='true'?'Fewer filters':'More filters')+(active?' ('+active+')':'');
    const strip=$('#activeFilters');
    strip.replaceChildren();
    for(const {label,text,remove} of chips){
      const button=document.createElement('button');
      button.type='button';
      button.textContent=label+' · '+text+' ×';
      button.setAttribute('aria-label','Remove '+label+' filter: '+text);
      button.onclick=()=>{remove();render();$('#more').focus({preventScroll:true})};
      strip.append(button);
    }
    conditions=rules.map(([key,test])=>{
      const group=multi.get(key);
      let label;
      if(key.startsWith('need:')) label=requirements.find(r=>r[1]===key.slice(5))[2];
      else if(key.startsWith('known:')) label='Known '+multi.get('known').items.find(i=>i.value===key.slice(6)).label;
      else if(key==='size' && (value.minSize||value.maxSize)) label='Screen '+(value.minSize||0)+'–'+(value.maxSize||'∞')+' inches';
      else if(group) label=(group.exclude?.checked?'Exclude brand':group.title)+' · '+group.items.filter(i=>i.input.checked).map(i=>i.label).join(' or ');
      else {
        const el=document.getElementById(key);
        label=el.closest('label').firstChild.textContent+' · '+(el.selectedOptions?.[0]?.textContent||el.value);
      }
      return {key,test,label};
    });
    return rows;
  }
  const storageKey='tablet-view-v1';
  const priceKey='tablet-prices-v1';
  function read(key) {
    try { return localStorage.getItem(key) } catch { return null }
  }
  function save(key,value) {
    try { localStorage.setItem(key,value) }
    catch { feedback('Browser storage unavailable. Changes last only until reload.') }
  }
  function feedback(message,url='') {
    $('#feedback').hidden=false;
    $('#feedback span').textContent=message;
    const field=$('#feedback input');
    field.hidden=!url;
    field.value=url;
    if(url) field.select();
  }
  $('#feedback button').onclick=()=>$('#feedback').hidden=true;
  function setPrice(t,value) {
    t.local=Number.isFinite(value) && value>0?value:null;
    t.localValue=t.local && t.score?Math.round(t.score*100/t.local):null;
  }
  function savePrices() {
    save(priceKey,JSON.stringify(Object.fromEntries(tablets.filter(t=>t.local).map(t=>[t.id,t.local]))));
    $('#erase').hidden=$('#view').selectedIndex!==2 || !tablets.some(t=>t.local);
  }
  $('#erase').onclick=()=>{
    if(!confirm('Remove all your saved tablet prices from this browser?')) return;
    tablets.forEach(t=>setPrice(t,null));
    $('#budget').value='';
    savePrices();
    render();
  };
  let prices;
  try { prices=JSON.parse(read(priceKey)) } catch {}
  for(const t of tablets) setPrice(t,prices?.[t.id]);

  function state(shared=false) {
    const params=new URLSearchParams({compare:'1'});
    if(profile.value!==presets[0]) params.set('weights',priorities().join(','));
    if($('#estimates').checked) params.set('estimates','1');
    for(const el of controls) {
      if(shared && el.id==='budget' && ($('#view').selectedIndex===2 || usingOffers())) continue;
      if(el.value!==defaults.get(el)) params.set(el.id,el.value);
    }
    for(const [key,group] of multi){
      for(const item of group.items) if(item.input.checked) params.append(key,item.value);
      if(key==='year'){
        if(!params.has(key)) params.set(key,'');
        else if(params.get(key)===defaultRelease) params.delete(key);
      }
      if(group.exclude?.checked && params.has(key)) params.set('excludeBrands','1');
    }
    for(const el of document.querySelectorAll('#requirements input:checked')) params.append('need',el.value);
    for(const [view,changes] of layouts){
      for(const key of changes){
        if(view==='Overview') params.append(optionalKeys.has(key)?'show':'hide',key);
        else params.append('omit',view+'|'+key);
      }
    }
    for(const t of chosen) params.append('id',t.id);
    if(shared && sideMode){
      params.set('page','side');
      if($('#diff').checked) params.set('diff','1');
    }
    params.set('sort',sort);
    params.set('order',direction);
    return params.toString();
  }
  function restore(savedFilters) {
    const hash=location.hash.slice(1);
    const params=savedFilters||new URLSearchParams(hash.startsWith('compare=1&')?hash:read(storageKey)||'');
    $('#rankOffers').checked=false;
    $('#labFilters').open=labMetrics.some(([,key])=>params.has(key));
    applyWeights((params.get('weights')||'').split(',').map(Number));
    expandWeights(profile.value==='Custom');
    $('#estimates').checked=params.get('estimates')==='1';
    for(const el of controls) {
      const value=params.get(el.id)??defaults.get(el);
      el.value=value;
      if(el.tagName==='SELECT' && el.selectedIndex<0) el.value=defaults.get(el);
      if(el.type==='number' && el.value==='0' && el.id!=='budget') el.value='';
    }
    for(const [key,group] of multi){
      const selected=params.getAll(key);
      if(!selected.length){group.reset();continue}
      for(const item of group.items) item.input.checked=selected.includes(item.value);
      if(group.exclude) group.exclude.checked=params.get('excludeBrands')==='1' && selected.length>0;
    }
    for(const el of document.querySelectorAll('#requirements input')) el.checked=params.getAll('need').includes(el.value);
    layouts.clear();
    views.forEach((columns,i)=>{
      const view=$('#view').options[i].value;
      const changes=new Set();
      for(const [,key] of columns.slice(1)){
        const changed=i===0?params.getAll(optionalKeys.has(key)?'show':'hide').includes(key):
          params.getAll('omit').includes(view+'|'+key);
        if(changed) changes.add(key);
      }
      if(changes.size) layouts.set(view,changes);
    });
    chosen.clear();
    for(const id of params.getAll('id')) {
      const t=tablets.find(t=>t.id===id);
      if(t && chosen.size<4) chosen.add(t);
    }
    sideMode=params.get('page')==='side' && chosen.size>=2;
    $('#diff').checked=params.get('diff')==='1';
    sort=params.get('sort')||'support';
    direction=params.get('order')==='1'?1:-1;
    $('#more').ariaExpanded=String($('#view').selectedIndex===2 ||
      [...multi.values()].some(g=>g.advanced && g.items.some(i=>i.input.checked)) || advanced.some(el=>el.value!==defaults.get(el)));
  }
  const presetKey='tablet-filter-presets-v1';
  const presetDialog=$('#presets');
  let saved=[];
  try {
    const data=JSON.parse(read(presetKey));
    if(Array.isArray(data)) saved=data.filter(p=>typeof p?.name==='string' && typeof p.filters==='string');
  } catch {}
  function storePresets(next){
    try { localStorage.setItem(presetKey,JSON.stringify(next)) }
    catch {
      $('#presetStatus').textContent='Browser storage unavailable. Preset changes could not be saved.';
      return;
    }
    saved=next;
    $('#presetName').value='';
    listPresets();
  }
  function listPresets(){
    const list=$('#presetList');
    list.replaceChildren();
    $('#presetStatus').textContent=saved.length?'Choose a preset to apply it.':'No saved presets yet.';
    for(const preset of saved){
      const row=document.createElement('div');
      const apply=document.createElement('button'),remove=document.createElement('button');
      apply.textContent=preset.name;
      apply.onclick=()=>{
        // Keep the current table layout and comparison selection.
        const params=new URLSearchParams(state());
        for(const key of filterKeys) params.delete(key);
        for(const [key,v] of new URLSearchParams(preset.filters)) if(filterKeys.has(key)) params.append(key,v);
        restore(params);
        presetDialog.close();
        render();
      };
      remove.textContent='Delete';
      remove.setAttribute('aria-label','Delete '+preset.name);
      remove.onclick=()=>{
        if(confirm('Delete preset “'+preset.name+'”?')) storePresets(saved.filter(p=>p!==preset));
      };
      row.append(apply,remove);
      list.append(row);
    }
  }
  const filterKeys=new Set([...filterControls.map(el=>el.id),...multi.keys(),'excludeBrands','need','estimates']);
  $('#openPresets').onclick=()=>{
    listPresets();
    presetDialog.showModal();
    $('#presetName').focus();
  };
  $('#closePresets').onclick=()=>presetDialog.close();
  $('#presetName').onkeydown=event=>{if(event.key==='Enter') $('#savePreset').click()};
  $('#savePreset').onclick=()=>{
    const name=$('#presetName').value.trim();
    if(!name){$('#presetStatus').textContent='Enter a preset name.';return}
    const existing=saved.find(p=>p.name.toLowerCase()===name.toLowerCase());
    if(existing && !confirm('Replace preset “'+existing.name+'”?')) return;
    const params=new URLSearchParams();
    for(const [key,v] of new URLSearchParams(state(true))) if(filterKeys.has(key)) params.append(key,v);
    storePresets([...saved.filter(p=>p!==existing),{name,filters:params.toString()}]);
  };
  restore();
  window.addEventListener('hashchange',()=>{restore();render()});
  $('#actions').hidden=false;
  $('#share').onclick=async()=>{
    const url=new URL(location.href);
    url.hash=state(true);
    const privacy=usingOffers()?' Shared rankings use launch prices.':'';
    const local=privacy+(url.protocol==='file:'?' Local links require the same file path.':'');
    try {
      await navigator.clipboard.writeText(url.href);
      feedback('Link copied. Personal prices excluded.'+local);
    } catch { feedback('Copy this link.'+local,url.href) }
  };
  function usingOffers(){
    return $('#view').value==='Ranking' && $('#rankOffers').checked;
  }
  function exportRows(rows,personal) {
    const columns=[
      ['Tablet','name'],['Model','model'],['Region','region'],['Category','category'],['Released','launch'],['Security deadline','end'],
      ['Minimum','minimum'],['Support scope','scope'],['Months left',t=>remainingMonths(t)],
      ['Term','duration'],['Policy','supportUrl'],['First claim','primary'],['Other claim','secondary'],
      ['Other source','conflictUrl'],['Additional policy','policyNote'],['Policy link','policyUrl'],['LineageOS','rom'],['ROM source','url'],['Thread','thread'],
      ['Build date','date'],['LineageOS setup','setup'],['Bootloader status','bootStatus'],['Bootloader',t=>t.unlock==='Unverified'?'':t.unlock],['Unlock evidence',t=>t.unlockUrl||(t.unlockStatus?t.guide:'')],['Required firmware','firmware'],['Guide','guide'],['Chipset','chip'],['Screen inches','size'],
      ['Resolution','resolution'],['Hz','hz'],['RAM GB','ram'],['Storage GB','storage'],
      ['GB'+version+' multi','score'],['GB'+version+' evidence','scoreType'],['GB'+version+' sources',t=>{
        if(!t.score) return '';
        const item=evidence.get(t.id);
        return (item.peers||[item]).map(p=>(p.name?p.name+' ('+p.score+') ':'')+
          p.sources.map(([url,v])=>v+' '+url).join(' ')).join(' | ');
      }],['Battery mAh','battery'],['Weight g','weight'],['Charging W','watts'],
      ...[...labMetrics,...components,...radios,...media,...longevity,...euLabels].map(([label,key])=>[key==='activeMinutes'?'Active use (minutes)':key==='wifiMinutes'?'Wi-Fi browsing (minutes)':label,key]),
      ['EU product sheet','euUrl'],['Test source','testUrl'],['Additional test sources',t=>labMetrics.filter(([,key])=>t.testLinks?.[key])
        .map(([label,key])=>label+' '+t.testLinks[key]).join(' | ')],['Tested configuration','testConfig'],['Hardware sources',t=>[...new Set([t.spec,t.featureUrl,...Object.values(t.featureLinks||{})].filter(Boolean))].join(' ')],
      ['Launch price','price'],['Market','priceMarket'],['Price source','priceUrl'],['Other price','otherPrice'],['Other market','otherPriceMarket'],['Other price source','otherPriceUrl'],['Points per EUR 100','value'],
      ...features.map(([label,key])=>[label,key]),['Linux',t=>linuxLabels[t.linux]||'Unknown'],['Linux VM source','linuxVmUrl'],['Ubuntu source','ubuntu'],['Project','project'],['Project status','projectNote'],['Project URL','projectUrl'],
      ['Device ID','playDevice'],['Enterprise deadline','enterpriseEnd'],['Enterprise source','enterpriseUrl'],['Specifications','spec'],
      ['Field review dates',t=>Object.entries(t.fieldChecked||{}).map(([field,date])=>field+' '+date).join(' | ')],
      ...reviews.map(([label,key])=>['Checked '+label,key])
    ];
    if($('#view').value==='Ranking' || ($('#view').value==='Overview' && rankingColumns.some(([,key])=>visibleColumn(key)))){
      if(usingOffers()) columns.push(['Ranking price EUR',t=>t.local||t.euros],['Ranking price basis',t=>t.local?'Personal offer':t.euros?'Launch':'']);
      columns.push(['Ranking profile',()=>profile.value],['Score / 100','rating'],['Evidence %','completeness'],['Estimated %',t=>t.ranking.estimated],
        ...rankLabels.flatMap((name,i)=>[[name+' points',t=>t.ranking.parts[i].earned.toFixed(2)],[name+' maximum',t=>t.ranking.parts[i].maximum.toFixed(2)]]));
    }
    if(personal) columns.push(['Your price','local'],['Points per 100','localValue']);
    function quote(value) {
      let text=String(value??'');
      if(/^\s*[=+@-]/.test(text)) text="'"+text;
      return '"'+text.replaceAll('"','""')+'"';
    }
    const lines=[columns.map(([label])=>label),...rows.map(t=>columns.map(([,key])=>typeof key==='function'?key(t):t[key]))];
    const csv=lines.map(row=>row.map(quote).join(',')).join('\r\n');
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
    link.download='tablets-'+today+'.csv';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }

  function render() {
    const now=new Date();
    today=now.toISOString().slice(0,10);
    currentMonth=now.getUTCFullYear()*12+now.getUTCMonth()+1;
    version=Number($('#benchmark').value);
    evidence=scoresByVersion[version];
    headings.score='GB'+version;
    overview[3][0]=headings.score+' multi';
    const performance=$('#performance');
    performance.previousSibling.textContent=overview[3][0];
    const ref=evidence.get(referenceTablet?.id);
    const reference=ref?.sources?ref.score:null;
    const option=performance.querySelector('[value=reference]');
    option.disabled=option.hidden=!reference;
    if(!reference && performance.value==='reference') performance.value='0';
    const include=$('#estimates').checked;
    const ranking=$('#view').value==='Ranking';
    $('#ranking').hidden=!ranking;
    const weights=priorities(), offers=usingOffers();
    for(const t of tablets) {
      const entry=evidence.get(t.id);
      t.scoreType=entry.type==='Estimate' && !include?'Missing':entry.type;
      t.score=t.scoreType==='Missing'?null:entry.score;
      t.value=t.euros && t.score?Math.round(100*t.score/t.euros):null;
      setPrice(t,t.local);
      t.rankingPrice=offers?t.local||t.euros:t.euros;
      t.ranking=rankTablet(t,weights,remainingMonths(t),version,offers);
      t.rating=t.ranking.points;
      t.completeness=t.ranking.coverage;
    }
    const view = $('#view').selectedIndex;
    renderPicker(view);
    const columns=views[view].filter(([,key])=>visibleColumn(key));
    const widthFor=key=>key==='name' && window.innerWidth<=700?153:(widths[key]||125);
    const required=columns.reduce((sum,[,key])=>sum+widthFor(key),0);
    const table=$('section table');
    table.classList.toggle('overview',view===0);
    table.classList.toggle('detailed',view!==0 && (columns.includes(labSource)||columns.includes(media[0])||columns.includes(longevity[0])||columns.includes(euLabels[0])));
    table.style.minWidth=view===0?required+'px':'';
    $('#picker summary').textContent=layout().size?'Columns ('+columns.length+')':'Columns';
    if(!columns.some(([,key])=>key===sort)){sort='name';direction=1}
    $('#capLabel').textContent = offers?'Max ranking price':view===2?'Max local price':'Max launch price';
    $('#sizeError').hidden=!($('#maxSize').value && +$('#minSize').value>+$('#maxSize').value);
    $('#budget').placeholder = view===2?'Any price':'Any price (€)';
    $('#notice').textContent = ['', 'Active use is GSMArena’s mixed-use battery test. EU label cycles and repair class (A is best) can vary by version. Select a linked value for its source.', 'Enter prices in one currency. Press Enter or leave the field to calculate CPU points per 100 currency units. Prices are saved in this browser when available. My prices CSV exports include your prices. Clear the price cap to add more offers.', 'No known support means a dated search found no matching release. Unknown means the search is incomplete. Build dates refer to downloads or release posts. Inconclusive means the search could not establish unlock eligibility. Check region and firmware. Check the linked guide before buying.', 'Features → Native Linux includes reported boots and desktops. Linux desktop narrows this to graphical desktops. Ports can be experimental and installation may erase data. Android VMs run inside Android. No known support means a dated search found no matching port. Unknown means the search is incomplete.', 'Launch prices vary by market. Value is calculated for euro prices only.', 'Search by model number or device ID. A single ID can cover multiple editions. Enterprise dates apply to the listed configurations and can differ from a consumer policy.', 'Click a feature for its source. A dash means unverified. Filters require all selected features.', 'Dates show the last documented check. Review due follows the suggested interval. Undated means no recorded check.',
      'Use Features to require specific benchmarks. Compare scores within one column. UL reports medians of user submissions. Points per €100 use the main GB'+version+' score and euro launch price.',
      'Pixel density is calculated from resolution and screen size. Typical, peak and high brightness mode (HBM) values use different conditions. Less negative LUFS means louder.',
      'Select an EU model for its sheet. Hours are per charge under the EU test. Class A is best. Update years start when the model leaves the market. Use Features to filter.'][view];
    if(ranking) $('#notice').textContent=offers?
      'My prices must be in euros. Missing offers use launch prices. CSV includes your offers. Shared links use launch prices only.':
      'Ranking uses euro launch prices. Weights add up to 100%. Battery and Display use specifications. Lab tests have separate weights.';
    const rows=filterRows({ranking,reference,offers,view});
    rows.sort((a,b)=>{
      if(sort==='linux'){
        const rank={Desktop:7,Boot:6,Development:5,VM:4,Container:3,'Non-booting':2,'No known support':1};
        return direction*((rank[a.linux]||0)-(rank[b.linux]||0)) || a.name.localeCompare(b.name);
      }
      if(sort==='support' && a.published!==b.published) return a.published?-1:1;
      const x=a[sort], y=b[sort];
      if(sort==='rating' && x===y) return b.completeness-a.completeness || a.name.localeCompare(b.name);
      if(sort==='enterpriseEnd' && x && y){
        const epoch=label=>Number(label.slice(-4))*12+monthNumber(label);
        return direction*(epoch(x)-epoch(y));
      }
      if (x==null || y==null) return Number(x==null)-Number(y==null) || b.release-a.release;
      return direction*(typeof x==='string' ? x.localeCompare(y,'en',{numeric:true}) : x-y);
    });
    reportMatches(rows);
    if(sideMode) openSide();
    else if(comparison.open) comparison.close();
    $('#export').disabled=!rows.length;
    $('#export').onclick=()=>exportRows(rows,view===2);
    $('#erase').hidden=view!==2 || !tablets.some(t=>t.local);
    save(storageKey,state());
    if(location.hash.startsWith('#compare=1&')) {
      const fragment='#'+state(true);
      if(location.hash!==fragment) {
        try { history.replaceState(history.state,'',fragment) } catch {}
      }
    }
    $('#marketLabel').textContent=$('#market').value==='international'?'International models':$('#market').selectedOptions[0].textContent;
    $('#count').textContent = `${rows.length} of ${tablets.length} tablets`;
    const estimates=rows.filter(t=>t.scoreType==='Estimate').length;
    $('#coverage').textContent=rows.length?rows.filter(t=>t.published).length+' dated · '+rows.filter(t=>t.duration).length+' term only · '+rows.filter(t=>t.conflictUrl).length+' conflicts'+(estimates?' · '+estimates+' estimated GB'+version:''):'';
    if(ranking) $('#coverage').textContent=rows.filter(t=>t.rating!=null).length+' scored · '+rows.filter(t=>t.completeness===100).length+' complete';
    if(rows.length && view===3){
      $('#coverage').textContent=rows.filter(t=>t.type==='Official').length+' official · '+rows.filter(t=>t.type==='Unofficial').length+' unofficial · '+rows.filter(t=>t.type==='Experimental').length+' experimental';
    }
    if(rows.length && view===4){
      $('#coverage').textContent=rows.filter(t=>t.nativeLinux).length+' native · '+rows.filter(t=>t.linux==='Desktop').length+' desktops';
    }
    if(rows.length && views[view].includes(labSource)){
      const tested=rows.filter(t=>t.testUrl).length;
      $('#coverage').textContent=rows.filter(t=>evidence.get(t.id).sources).length+' measured GB'+version+' · '+tested+' with lab tests'+(estimates?' · '+estimates+' estimated GB'+version:'');
    }
    $('#compare').disabled = chosen.size < 2;
    $('#compare').textContent = 'Compare ('+chosen.size+')';
    $('#clear').hidden = !chosen.size;
    $('thead tr').innerHTML=columns.map(([title,key])=>{
      const active=key===sort;
      const width=view===0?`style="width:${100*widthFor(key)/required}%"`:'';
      const label=view===0?headings[key]||title:title;
      return `<th class="col-${key}" ${width} aria-sort="${active?(direction===1?'ascending':'descending'):'none'}"><button data-key="${key}" aria-label="${title}" title="Sort by ${title}">${label}<span>${active?(direction===1?'↑':'↓'):'↕'}</span>${view===0 && units[key]?`<small>${units[key]}</small>`:''}</button></th>`;
    }).join('');
    $('tbody').innerHTML = rows.map(t=>`<tr>${columns.map(([,key,cell])=>
      `<td class="col-${key}">${key==='name'?`<label class="device"><input type="checkbox" aria-label="Compare ${t.name}" value="${t.id}" ${chosen.has(t)?'checked':chosen.size>=4?'disabled':''}><span>${cell(t)}</span></label>`:cell(t)}</td>`).join('')}</tr>`).join('') ||
      `<tr><td colspan="${columns.length}">No matches. Try resetting the filters.</td></tr>`;
  }
  $('thead').onclick = e=>{
    const key=e.target.closest('button')?.dataset.key;
    if (!key) return;
    direction=key===sort ? -direction : ['name','rom','euros','rankingPrice','weight','chip','project','model','playDevice','modelUrl','policyUrl','repairClass','energyClass','dropClass','euModel'].includes(key)?1:-1;
    sort=key;
    render();
    $(`[data-key="${key}"]`).focus();
  };
  $('tbody').onkeydown=e=>{
    if(e.target.matches('.offer') && e.key==='Enter') e.target.blur();
  };
  $('tbody').onchange = e=>{
    if(e.target.matches('.offer')){
      const t=tablets.find(t=>t.id===e.target.dataset.code);
      setPrice(t,e.target.valueAsNumber);
      savePrices();
      e.target.value=t.local??'';
      const valueCell=e.target.closest('tr').querySelector('.col-localValue');
      if(valueCell) valueCell.textContent=points(t,t.localValue);
      if ($('#budget').value || ['local','localValue'].includes(sort)) render();
      return;
    }
    const t=tablets.find(t=>t.id===e.target.value);
    if (e.target.checked) chosen.add(t); else chosen.delete(t);
    render();
    $(`input[value="${t.id}"]`).focus({preventScroll:true});
  };

  $('#more').onclick=()=>{
    $('#more').ariaExpanded=String($('#more').ariaExpanded!=='true');
    render();
  };
  $('#view').onchange=()=>{
    $('#rankOffers').checked=false;
    if($('#view').selectedIndex===2) $('#more').ariaExpanded='true';
    $('section .scroll').scrollLeft=0;
    $('#budget').value='';
    sort=['support','size','name','date','linux','value','name','name','name','score','name','name','rating'][$('#view').selectedIndex];
    direction=sort==='name'?1:-1;
    render();
  };
  $('form').onsubmit=e=>e.preventDefault();
  $('form').oninput=event=>{
    const id=event.target.id;
    if(id==='minSize'||id==='maxSize') multi.get('size').clear();
    if(event.target.closest('#size')) $('#minSize').value=$('#maxSize').value='';
    render();
  };
  $('#benchmark').onchange=()=>{
    if($('#performance').value!=='measured') $('#performance').value='0';
    $('#minScore').value=$('#minValue').value='';
    render();
  };
  $('#estimates').onchange=render;
  $('form').onreset=event=>{
    event.preventDefault();
    $('#labFilters').open=false;
    for(const el of controls) el.value=defaults.get(el);
    for(const group of multi.values()) group.reset();
    $('#rankOffers').checked=false;
    applyWeights([]);
    expandWeights(false);
    $('#estimates').checked=false;
    clearFeatures();
    $('#more').ariaExpanded='false';
    layouts.clear();
    sort='support';
    direction=-1;
    render();
  };
  $('#clear').onclick=()=>{chosen.clear();render()};
  function renderComparison(){
    $('#side').style.setProperty('--devices',chosen.size);
    $('#side').innerHTML=[overview[0],...rankingColumns,overview[7],releaseColumn,...overview.slice(1,7),...compatibility,...hardware,...connectivity,...[...components,...labMetrics,labSource,...radios,...media,...longevity,...euLabels].filter(([,key])=>[...chosen].some(t=>t[key])),...identities,...alternatives,...([...chosen].some(t=>t.local)?[['Your price','local',t=>t.local??'—'],priceColumns[1]]:[])].map(([title,,cell])=>
      `<tr><th>${title}</th>${[...chosen].map(t=>`<td>${cell(t)}</td>`).join('')}</tr>`).join('');
    for(const row of $('#side').rows){
      const values=Array.from(row.cells).slice(1).map(cell=>cell.textContent.trim());
      const different=new Set(values).size>1;
      row.classList.toggle('different',different);
      row.hidden=row.rowIndex>0 && !different && $('#diff').checked;
    }
  }
  function openSide(){
    renderComparison();
    $('#sideLink').hidden=true;
    $('#sideShare').textContent='Copy comparison link';
    if(!comparison.open) comparison.showModal();
  }
  function routeSide(push){
    const hash='#'+state(true);
    try {
      if(push) history.pushState({side:true},'',hash);
      else history.replaceState(history.state,'',hash);
    } catch {location.hash=hash}
  }
  $('#compare').onclick=()=>{
    sideMode=true;
    routeSide(true);
    openSide();
  };
  $('#diff').onchange=()=>{
    routeSide(false);
    openSide();
  };
  $('#sideShare').onclick=async()=>{
    const url=new URL(location.href);
    url.hash=state(true);
    try {
      await navigator.clipboard.writeText(url.href);
      $('#sideShare').textContent='Link copied';
    } catch {
      const field=$('#sideLink');
      field.hidden=false;
      field.value=url.href;
      field.select();
    }
  };
  function closeSide(){
    sideMode=false;
    comparison.close();
    if(history.state?.side) history.back();
    else routeSide(false);
  }
  comparison.oncancel=e=>{e.preventDefault();closeSide()};
  function refreshDate(){
    if(document.hidden || new Date().toISOString().slice(0,10)===today) return;
    render();

  }
  document.addEventListener('visibilitychange',refreshDate);
  setInterval(refreshDate,60000);
  $('#close').onclick=closeSide;
  render();
}
