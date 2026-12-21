// Write a spreadsheet-friendly audit of recent releases to stdout.
const {validateCatalog,benchmarkEvidence}=require('../catalog.js');
const {tablets}=validateCatalog(require('../tablets.json'));
const evidence=benchmarkEvidence(tablets), gb7=benchmarkEvidence(tablets,7);
function support(t){
  if(t.conflictUrl) return 'Conflict';
  if(t.duration) return 'Duration only';
  if(t.end.includes('?')) return 'Estimate';
  if(t.end==='Unknown') return 'Unknown';
  if(t.end==='Expired') return 'Expired';
  return 'Published';
}
function csv(values){
  console.log(values.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(','));
}
const specs=['chip','ram','storage','resolution','hz','weight','battery','watts','sd','usb','gps','videoOut','pen','widevine','displayKind','brightness','hdr','speakers','jack','gpu','storageType','wifi','bluetooth','cycles','repairClass','activeMinutes','measuredNits','speakerLufs'];
csv(['Tablet','Release','Model','Security evidence','Security checked','Security scope','Term or date','Policy source','Alternative policy','Alternative source','LineageOS','ROM evidence','Discussion','ROM checked','Bootloader status','Bootloader checked','Unlock notes','Unlock evidence','Launch price','Price market','Price source','GB6 median','Runs','GB6 evidence','GB6 sources','GB6 estimate','Reference tablets','Lab GB6 multi','AnTuTu v10','AnTuTu v11','Wild Life Extreme','Wild Life','PCMark Work 3.0','Test source','Additional test sources','Test configuration','Linux','OS checked','Linux source','Project status','Missing hardware fields','Specs','EU model','EU sheet','EU hours','Energy class','Drop class','IP rating','User replaceable','EU update years','GB7 median','GB7 runs','GB7 evidence','GB7 sources','GB7 estimate','GB7 reference tablets','Other price','Other market','Other price source','Measured nits','Brightness source','Wi-Fi browsing minutes','Wi-Fi browsing source']);
for(const t of tablets.filter(t=>Number(t.launch.match(/20\d\d/)[0])>=2024).sort((a,b)=>a.name.localeCompare(b.name,'en'))){
  const b=evidence.get(t.id), g=gb7.get(t.id);
  const missing=specs.filter(k=>!t[k] || t[k]==='—');
  csv([t.name,t.launch,t.model,support(t),t.verified?.manufacturerSupport,t.scope,t.duration||t.primary||t.end,t.supportUrl,t.secondary||t.policyNote,
    t.conflictUrl||t.policyUrl,t.rom,t.url,t.thread,t.verified?.lineageOS,t.unlockStatus||'Unknown',t.verified?.bootloader,t.unlock==='Unverified'?'':t.unlock,t.unlockUrl||(t.unlockStatus?t.guide:null),t.price,t.priceMarket,t.priceUrl,b.sources?b.score:null,t.runs?.length??0,
    b.type,b.sources?.map(([url])=>url).join(' '),b.peers?b.score:null,b.peers?.map(p=>p.name).join(' | '),
    t.labGb6,t.antutu10,t.antutu11,t.wildLifeExtreme,t.wildLife,t.pcmarkWork3,t.testUrl,Object.entries(t.testLinks||{}).map(([k,u])=>k+" "+u).join(" | "),t.testConfig,t.linux||'Unknown',t.verified?.alternativeOS,t.linuxVmUrl||(t.linux?t.projectUrl:null),t.projectNote,missing.join(', '),t.spec,t.euModel,t.euUrl,t.euHours,t.energyClass,t.dropClass,t.ipRating,t.replaceable,t.euYears,
    g.sources?g.score:null,t.runs7?.length??0,g.type,g.sources?.map(([url])=>url).join(' '),g.peers?g.score:null,g.peers?.map(p=>p.name).join(' | '),
    t.otherPrice,t.otherPriceMarket,t.otherPriceUrl,t.measuredNits,t.featureLinks?.measuredNits,t.wifiMinutes,t.featureLinks?.wifiMinutes]);
}
