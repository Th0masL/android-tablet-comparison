// Shared by the browser and the pre-deployment check. Records contain plain text.
const reviewDays = Object.freeze({
  lineageOS: 30, manufacturerSupport: 90, bootloader: 90,
  alternativeOS: 90, links: 90, specifications: null
});

function calendarDate(value) {
  return typeof value==='string' && /^20\d{2}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
}

function releaseYear(t) {
  const match=t.launch.match(/20\d\d/);
  return match?Number(match[0]):null;
}

function validateCatalog(data) {
  const validDate = calendarDate(data?.updated);
  if (!validDate || !Array.isArray(data.tablets) || !data.tablets.length)
    throw new Error('Expected an update date and a non-empty tablets array');

  const runIds={runs:new Set(),runs7:new Set()};
  const ids = new Set(), names = new Set();
  const links = new Set(['spec','guide','url','thread','policy','ubuntu','firmwarePolicy']);
  const required = ['id','name','launch','ram','storage','chip','rom','unlock','end','price','spec'];
  const benchmarks=['antutu10','antutu11','wildLifeExtreme','wildLife','pcmarkWork3','labGb6'];
  const positive = ['hz','battery','weight','watts'];
  const booleans = ['sharedModel','minimum','playListed'];
  const url = value => typeof value === 'string' && /^https:\/\/[^\s"<>]+$/i.test(value) && new URL(value).hostname;
  const plain = value => typeof value === 'string' && value.trim() && !/[<>"]/.test(value);
  for (const [index,t] of data.tablets.entries()) {
    function check(ok,field) {
      if (!ok) throw new Error('Invalid '+field+' in tablet '+(index+1)+' ('+t?.id+')');
    }
    check(t && typeof t === 'object' && !Array.isArray(t),'record');
    for (const key of required) check(plain(t[key]),key);
    check(/^[a-z0-9_-]+$/.test(t.id) && !ids.has(t.id),'or duplicate ID');
    check(!names.has(t.name),'or duplicate name');
    ids.add(t.id);
    names.add(t.name);
    check((t.launch==='Unknown' && t.category==='ODM configuration') || /^(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|Q[1-4]) 20\d\d|20\d\d(?:-(?:0[1-9]|1[012]))?)$/.test(t.launch),'launch');
    check(Number.isFinite(t.size) && t.size>0,'size');
    for (const key of ['ram','storage']) check(/^\d+(?:\/\d+)*$/.test(t[key]),key);
    for (const [key,value] of Object.entries(t)) {
      if (key==='size') continue;
      if(key==='fieldChecked'){
        check(value && typeof value==='object' && !Array.isArray(value),key);
        for(const [field,date] of Object.entries(value)){
          check(!['id','verified','fieldChecked'].includes(field) && Object.hasOwn(t,field) && t[field]!=null &&
            calendarDate(date) && date<=data.updated,'fieldChecked.'+field);
        }
      }
      else if (key==='verified') {
        check(value && typeof value==='object' && !Array.isArray(value),'verified');
        for (const [category,date] of Object.entries(value)) {
          check(Object.hasOwn(reviewDays,category) && calendarDate(date) && date<=data.updated,'verified.'+category);
        }
      }
      else if (benchmarks.includes(key)) check(Number.isSafeInteger(value) && value>0 && url(t.testUrl),key);
      else if (['wifiMinutes','activeMinutes','measuredNits','cycles','euHours','euYears'].includes(key)) check(Number.isSafeInteger(value) && value>0,key);
      else if (key==='speakerLufs') check(Number.isFinite(value) && value<0,key);
      else if (key==='energyClass') check(typeof value==='string' && /^[A-G]$/.test(value),key);
      else if (key==='ipRating') check(typeof value==='string' && /^IP[0-6X][0-9X]$/.test(value),key);
      else if (key==='replaceable') check(['Yes','No'].includes(value),key);
      else if (key==='repairClass' || key==='dropClass') check(typeof value==='string' && /^[A-E]$/.test(value),key);
      else if (key==='jack') check(['Yes','No'].includes(value),key);
      else if (positive.includes(key)) check(value===null || Number.isFinite(value) && value>0,key);
      else if (booleans.includes(key)) check(typeof value==='boolean',key);
      else if (key==='refs') check(Array.isArray(value) && value.every(url),key);
      else if (key==='testLinks') check(value && typeof value==='object' && !Array.isArray(value)
        && Object.entries(value).every(([k,v])=>benchmarks.includes(k) && t[k] && url(v)),key);
      else if (key==='featureLinks') check(value && typeof value==='object' && !Array.isArray(value)
        && Object.entries(value).every(([k,v])=>t[k] && url(v)),key);
      else if (['runs','reviews','runs7','reviews7'].includes(key)) check(Array.isArray(value) && value.length && value.every(r=>Array.isArray(r)
        && r.length===2 && (key.startsWith('runs') ? typeof r[0]==='string' && /^\d+$/.test(r[0]) : url(r[0]))
        && Number.isSafeInteger(r[1]) && r[1]>0)
        && new Set(value.map(r=>r[0])).size===value.length,key);
      else if (links.has(key) || key.endsWith('Url')) check(url(value),key);
      else check(plain(value),key);
    }
    check(/^\d+ × \d+$/.test(t.resolution),'resolution');
    const labelFields=['euModel','euUrl','euHours','euYears','energyClass','dropClass','ipRating','replaceable'];
    if(labelFields.some(key=>key in t)){
      check(labelFields.every(key=>t[key]) && t.cycles && t.repairClass,'complete EU label');
    }
    for(const key of ['runs','runs7']){
      for(const [id] of t[key]||[]){
        check(!runIds[key].has(id),'duplicate '+key+' ID '+id);
        runIds[key].add(id);
      }
    }
    const endYear=t.end.match(/20\d\d/);
    if(endYear && releaseYear(t)) check(Number(endYear[0])>=releaseYear(t),'deadline before launch year');
    if(t.duration && t.euUrl && t.supportUrl===t.euUrl){
      check(t.duration===t.euYears+' years','EU update term mismatch');
    }
    check(!t.testConfig || t.testUrl,'test configuration');
    check(!t.playListed || t.model,'model number');
    check(!t.policyUrl || t.policyNote,'policy label');
    check(!t.project || t.projectUrl,'project source');
    if (t.linux==='No known support') {
      check(t.verified?.alternativeOS && !t.linuxVmUrl,'Linux search date');
    } else if (t.linux) {
      check(['Desktop','Boot','Development','VM','Container','Non-booting'].includes(t.linux),'Linux status');
      check(t.linux==='VM' ? t.linuxVmUrl : t.project && t.projectUrl && t.projectNote,'Linux evidence');
    }
    check(/^(Unknown|Expired|(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|Q[1-4]) )?20\d\d\??)$/.test(t.end),'support date');
    check(['Unknown','Expired'].includes(t.end) || t.end.endsWith('?') || t.supportUrl,'security source');
    check(!t.price.startsWith('€') || /^€\d+(?:\.\d{1,2})?$/.test(t.price),'euro price');
    check(t.price==='—' ? !t.priceUrl && !t.priceMarket : t.priceUrl && t.priceMarket,'price evidence');
    if(['otherPrice','otherPriceMarket','otherPriceUrl'].some(k=>k in t)){
      check(t.price!=='—' && t.otherPrice && t.otherPrice!=='—' && t.otherPriceMarket &&
        t.otherPriceMarket!==t.priceMarket && url(t.otherPriceUrl),'other price evidence');
    }
    if(t.wifiMinutes) check(url(t.featureLinks?.wifiMinutes),'Wi-Fi test source');
    check(!t.conflictUrl || (t.supportUrl && t.primary && t.secondary && t.end==='Unknown' && !t.duration),'conflict');
    check(!t.duration || (t.supportUrl && t.end==='Unknown'),'duration');
    check(Boolean(t.enterpriseUrl) === Boolean(t.enterpriseEnd),'enterprise listing');
    check(!t.thread || t.linkLabel,'thread label');
    if (t.rom==='No known support') check(t.verified?.lineageOS && !t.url,'ROM search date');
    else if (['Unknown','Unverified'].includes(t.rom)) check(!t.url,'unknown ROM with source');
    else check(/^(Official|Unofficial|Historical|GSI|Experimental|Development|Discontinued)\b/.test(t.rom) && t.url,'ROM source');
    if(t.unlockStatus==='Inconclusive') check(t.verified?.bootloader,'bootloader search date');
    else if(t.unlockStatus) check(['Documented','Conditional','Restricted'].includes(t.unlockStatus)
      && (t.guide || t.unlockUrl) && t.unlock!=='Unverified','bootloader evidence');
  }
  return data;
}

function medianScore(runs) {
  if (!runs?.length) return null;
  const values = runs.map(r=>r[1]).sort((a,b)=>a-b);
  const mid = Math.floor(values.length/2);
  return values.length%2 ? values[mid] : Math.round((values[mid-1]+values[mid])/2);
}

// Build the comparison groups once, before filtering. Only measured tablets
// enter a group. Each tested model has the same weight regardless of run count.
function benchmarkEvidence(tablets,version=6) {
  if(version!==6 && version!==7) throw new RangeError('Unsupported Geekbench version');
  const suffix=version===6?'':'7';
  const groups=new Map(), evidence=new Map();
  function chipset(t) {
    const chip=t.chip.trim().toLowerCase();
    if (!/\d/.test(chip) || /octa[ -]?core|unknown|unspecified|\//.test(chip)) return null;
    return chip;
  }
  for(const t of tablets) {
    const runs=t['runs'+suffix], reviews=t['reviews'+suffix];
    const type=runs?'Runs':reviews?'Review':null;
    const chip=chipset(t);
    if(!type) continue;
    const samples=runs||reviews;
    const score=medianScore(samples);
    const sources=samples.map(([id,value])=>[type==='Runs'?'https://browser.geekbench.com/v'+version+'/cpu/'+id:id,value]);
    evidence.set(t.id,{type,score,sources});
    if(!chip) continue;
    if(!groups.has(chip)) groups.set(chip,new Map());
    const group=groups.get(chip);
    const model=(t['benchmarkModel'+suffix]||t.model||t.id).trim().toLowerCase();
    if(!group.has(model) || (type==='Runs' && group.get(model).type==='Review')) {
      group.set(model,{id:t.id,name:t.name,score,type,sources});
    }
  }
  for(const t of tablets) {
    if(evidence.has(t.id)) continue;
    const peers=Array.from(groups.get(chipset(t))?.values() ?? []);
    if(peers.length>=2) {
      const score=medianScore(peers.map(p=>[p.id,p.score]));
      evidence.set(t.id,{type:'Estimate',score,peers});
    } else evidence.set(t.id,{type:'Missing',score:null});
  }
  return evidence;
}

const rankProfiles = {
  'Best overall':         [25,20,20,15,10, 5, 5, 0, 0, 0, 0, 0],
  'Best value':           [25,15,45, 5, 5, 5, 0, 0, 0, 0, 0, 0],
  'Gaming':               [25, 5,10,20,10, 5, 0, 0,25, 0, 0, 0],
  'Media consumption':    [10, 5,15,20,10,10, 0, 0, 0,10,10,10],
  'Productivity':         [20,15,10,15,10, 5, 0,25, 0, 0, 0, 0],
  'Long-term support':    [10,60,10, 5, 5, 0,10, 0, 0, 0, 0, 0],
  'Open-source friendly': [10,10,10, 0, 0, 0,70, 0, 0, 0, 0, 0],
  'Travel and portability':[5, 5,10,10,10,45, 0, 0, 0, 0,15, 0]
};
// Preserve positional weights from existing links and presets.
for(const weights of Object.values(rankProfiles)) weights.push(0);
rankProfiles.Longevity=[0,50,0,0,0,0,30,0,0,0,0,0,20];
const rankLabels=['Performance','Security support','Price','Display','Battery','Portability','LineageOS & Linux','Pen & video out',
  'GPU (Wild Life Extreme)','Lab brightness','Wi-Fi browsing','OLED preference','Bootloader'];

// Fixed scales keep the same tablet comparable across different shortlists.
function rankTablet(t,weights,months,version,useOffers=false){
  const total=weights.reduce((sum,w)=>sum+w,0);
  const ceiling=version===7?11000:12000;
  const scale=(value,low,high)=>value==null?null:Math.min(1,Math.max(0,(value-low)/(high-low)));
  const metric=(label,value,credit,estimate=false)=>({label,value,credit,estimate});
  const numeric=(label,value,unit,low,high,estimate=false)=>
    metric(label,value==null?'Unknown':value+unit,scale(value,low,high),estimate);
  const feature=(label,value)=>metric(label,value||'Unknown',value?Number(value!=='No'):null);
  const rom={Official:1,Unofficial:0.8,Experimental:0.3,Development:0,Historical:0,GSI:0,'No known support':0};
  const linux={Desktop:1,Boot:0.5,Development:0,VM:0,Container:0,'Non-booting':0,'No known support':0};
  const groups=[
    [numeric('GB'+version+' multi / '+ceiling,t.score,'',0,ceiling,t.scoreType==='Estimate')],
    [numeric('Remaining / 72 months',months,' mo',0,72)],
    [useOffers && t.local?numeric('Your offer (€1,200 to €100)',t.local,' EUR',1200,100):
      numeric('Launch (€1,200 to €100)',t.euros,' EUR',1200,100)],
    [numeric('Density / 300',t.ppi,' ppi',0,300),numeric('Refresh / 120',t.hz,' Hz',0,120)],
    [numeric('Capacity / 10000',t.battery,' mAh',0,10000),numeric('Charging / 65',t.watts,' W',0,65)],
    [numeric('Lighter is better (800 to 300 g)',t.weight,' g',800,300)],
    [metric('LineageOS',t.rom||'Unknown',rom[t.type]??null),metric('Native Linux',t.linux||'Unknown',linux[t.linux]??null)],
    [feature('Active pen',t.pen),feature('Wired video out',t.videoOut)],
    [numeric('3DMark Wild Life Extreme / 8000',t.wildLifeExtreme,'',0,8000)],
    [numeric('Measured maximum / 1000',t.measuredNits,' nits',0,1000)],
    [numeric('Wi-Fi browsing / 24 hours',t.wifiMinutes,' min',0,1440)],
    [metric('OLED panel',t.displayKind||'Unknown',t.panel?Number(t.panel==='oled'):null)],
    [metric('Bootloader',t.unlockStatus||'Unknown',
      ({Documented:1,Conditional:0.5,Restricted:0})[t.unlockStatus]??null)]
  ];
  let points=0, coverage=0, estimated=0;
  const parts=groups.map((metrics,i)=>{
    const maximum=total?100*(weights[i]||0)/total:0;
    const share=maximum/metrics.length;
    let earned=0;
    for(const m of metrics){
      if(m.credit==null) continue;
      earned+=m.credit*share;
      if(m.estimate) estimated+=share;
      else coverage+=share;
    }
    points+=earned;
    return {name:rankLabels[i],maximum,earned,metrics};
  });
  const round=n=>Math.round(n*10)/10;
  return {points:coverage+estimated?round(points):null,coverage:round(coverage),estimated:round(estimated),parts};
}

if (typeof module !== 'undefined') module.exports = {releaseYear,validateCatalog,medianScore,reviewDays,calendarDate,benchmarkEvidence,rankTablet,rankProfiles,rankLabels};
