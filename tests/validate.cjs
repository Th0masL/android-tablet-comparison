const assert = require('node:assert/strict');
const {validateCatalog,medianScore,benchmarkEvidence} = require('../catalog.js');
const data = require('../tablets.json');
const {tablets} = validateCatalog(data);
assert.equal(medianScore(),null);
assert.equal(medianScore([['1',123]]),123);
assert.equal(medianScore([['1',112],['2',100],['3',105]]),105);
assert.equal(medianScore([['1',107],['2',100]]),104);
const example=tablets[0];
assert.throws(()=>validateCatalog({...data,tablets:[example,example]}));
for(const invalid of [{euHours:0},{euYears:-1},{energyClass:'H'},{dropClass:'F'},{replaceable:'maybe'},{ipRating:'IP99'},{euUrl:undefined,euHours:110},{priceUrl:undefined},{priceMarket:undefined},{name:'<b>Test</b>'},{spec:'javascript:void(0)'},{ram:'4 GB'},{resolution:'large'},{end:'Dec 2030',supportUrl:undefined},{end:'January'},{runs:[['bad',1]]},{end:'Unknown',duration:'3 years',supportUrl:null}]){
  assert.throws(()=>validateCatalog({...data,tablets:[{...example,...invalid}]}));
}

for(const reviews of [[],[['http://example.org',1]],[['https://example.org',0]],
  [['https://example.org',1.5]],[['https://example.org',1],['https://example.org',2]]]){
  assert.throws(()=>validateCatalog({...data,tablets:[{...example,reviews}]}),/reviews/);
}
const a={id:'a',model:'A',chip:'G99',runs:[['1',100],['2',300],['3',200]],reviews:[['https://example.org',999]]};
const b={id:'b',chip:'g99',reviews:[['https://example.org',300],['https://example.net',500]]};
const c={id:'c',chip:'G99'};
const seven={...a,runs7:[['1',50],['2',100]],reviews7:[['https://example.net',400]]};
const review={...b,reviews7:[['https://example.org',125]]};
const gb7=benchmarkEvidence([seven,review,c],7);
assert.equal(gb7.get('a').score,75);
assert.equal(gb7.get('a').sources[0][0],'https://browser.geekbench.com/v7/cpu/1');
assert.equal(gb7.get('b').type,'Review');
assert.equal(gb7.get('c').score,100);
assert.equal(benchmarkEvidence([seven,b,c],7).get('c').type,'Missing');
assert.equal(benchmarkEvidence([seven,b,c]).get('c').score,300);
assert.throws(()=>benchmarkEvidence([seven],8));
for(const invalid of [{runs7:[['1',1],['1',2]]},{runs7:[['abc',1]]},{reviews7:[['http://example.org',10]]},{runs7:[]}]){
  assert.throws(()=>validateCatalog({...data,tablets:[{...example,...invalid}]}));
}
const scores=benchmarkEvidence([a,b,c,{...c,id:'d'},{...c,id:'e',chip:'G99 Ultra'}]);
assert.equal(scores.get('a').type,'Runs');
assert.equal(scores.get('b').score,400);
assert.equal(scores.get('c').score,300);
assert.equal(scores.get('d').peers.length,2);
assert.equal(scores.get('e').type,'Missing');
assert.equal(benchmarkEvidence([a,{...b,model:'A'},c]).get('c').type,'Missing');
for(const chip of ['Unknown','2 GHz octa-core','G99 / G100']){
  assert.equal(benchmarkEvidence([a,b,c].map(t=>({...t,chip}))).get('c').type,'Missing');
}

for(const invalid of [{linux:'Yes'},{linux:'VM'},{linux:'Boot',projectNote:undefined},{pcmarkWork3:-1},{wildLife:0},{antutu10:100,testUrl:undefined},{antutu10:0},{labGb6:1.2},{wildLifeExtreme:'42'},{testLinks:{gpu:'https://example.org'}},{antutu10:1,testLinks:{antutu10:'http://example.org'}},{jack:'Unknown'},{activeMinutes:-12},{measuredNits:0},{repairClass:'F'},{speakerLufs:2},{cycles:1.5}]){
  assert.throws(()=>validateCatalog({...data,tablets:[{...example,testUrl:'https://example.org',...invalid}]}));
}

const {reviewQueue}=require('../tools/review.cjs');
assert.equal(reviewQueue([{id:'new',name:'New'}],'2026-01-01',['alternativeOS']).length,1);
for (const invalid of [
  {rom:'No known support',url:undefined,verified:{}},
  {linux:'No known support',verified:{}},
  {unlockStatus:'Inconclusive',verified:{}},
  {unlockStatus:'Documented',guide:undefined,unlockUrl:undefined},
  {rom:'Development',url:undefined}
]) assert.throws(()=>validateCatalog({...data,tablets:[{...example,...invalid}]}));
const reviewed={...example,verified:{specifications:'2024-02-29',lineageOS:'2024-02-29'}};
const validateReview=verified=>validateCatalog({updated:'2024-03-30',tablets:[{...example,verified}]});
validateReview(reviewed.verified);
for (const invalid of [null,[],true,'2024-01-01',{rom:'2024-01-01'},{lineageOS:'2023-02-29'},
  {links:'2024-03-31'},{bootloader:null},{constructor:'2024-03-30'}]) {
  assert.throws(()=>validateReview(invalid),/verified/);
}
assert.equal(reviewQueue([reviewed],'2024-03-29',['lineageOS']).length,0);
assert.equal(reviewQueue([reviewed],'2024-03-30',['lineageOS'])[0].age,30);
assert.equal(reviewQueue([reviewed],'2025-03-30',['specifications']).length,0);
assert.equal(reviewQueue([reviewed],'2025-03-30',['specifications'],90).length,1);
assert.equal(reviewQueue([reviewed],'2025-03-30',['links'])[0].age,null);
assert.throws(()=>reviewQueue([reviewed],'2025-02-30'));
assert.throws(()=>reviewQueue([reviewed],'2025-02-28',['bad']));
assert.throws(()=>reviewQueue([reviewed],'2025-02-28',['links'],-1));
const {rankTablet,rankProfiles,rankLabels}=require('../catalog.js');
const best={unlockStatus:'Documented',score:12000,euros:100,ppi:300,hz:120,battery:10000,watts:65,weight:300,
  wildLifeExtreme:8000,measuredNits:1000,wifiMinutes:1440,panel:'oled',type:'Official',linux:'Desktop',pen:'Yes',videoOut:'Yes'};
assert.equal(Object.keys(rankProfiles).length,9);
for(const weights of Object.values(rankProfiles)){
  assert.equal(weights.length,rankLabels.length);
  assert.equal(weights.reduce((a,b)=>a+b),100);
  const full=rankTablet(best,weights,72,6);
  assert.equal(full.points,100);
  assert.equal(full.coverage,100);
  assert.equal(rankTablet({},weights,null,6).points,null);
  for(const key of Object.keys(best)){
    const missing=rankTablet({...best,[key]:null},weights,72,6);
    assert(missing.points<=full.points && missing.coverage<=full.coverage);
  }
}
const equal=rankLabels.map((_,i)=>i<8?1:0);
for(const invalid of [{wifiMinutes:0},{wifiMinutes:200,featureLinks:undefined},{otherPrice:'$120',otherPriceUrl:undefined}]){
  assert.throws(()=>validateCatalog({...data,tablets:[{...example,...invalid}]}));
}
const priceOnly=rankLabels.map((_,i)=>i===2?1:0);
assert.equal(rankTablet({...best,local:1200},priceOnly,0,6,true).points,0);
assert.equal(rankTablet({...best,local:1200},priceOnly,0,6).points,100);
assert.equal(rankTablet({...best,wildLifeExtreme:null},rankProfiles.Gaming,0,6).coverage,75);
assert.equal(rankTablet(best,equal.map(()=>0),72,6).points,null);
assert.equal(rankTablet({...best,scoreType:'Estimate'},equal,72,6).coverage,87.5);
assert.equal(rankTablet({...best,scoreType:'Estimate'},equal,72,6).estimated,12.5);
assert.equal(rankTablet({...best,type:'No known support'},equal,72,6).coverage,100);
assert.equal(rankTablet({...best,type:'No known support'},equal,72,6).points,93.8);
assert.equal(rankTablet({...best,watts:null},equal,72,6).coverage,93.8);
assert.equal(rankTablet({...best,euros:1200},equal,0,6).points,75);
assert.equal(rankTablet({...best,score:5500},[1,0,0,0,0,0,0,0],0,7).points,50);


assert.equal(rankTablet({...best,unlockStatus:'Conditional'},rankProfiles.Longevity,72,6).points,90);
assert.equal(rankTablet({...best,unlockStatus:'Inconclusive'},rankProfiles.Longevity,72,6).coverage,80);
const checked={...example,fieldChecked:{chip:data.updated},runs:[['555',1234]]};
validateCatalog({...data,tablets:[checked]});
for(const patch of [{fieldChecked:{typo:data.updated}},{fieldChecked:{chip:'2099-12-01'}},{end:'2020',supportUrl:'https://example.org'}]){
  assert.throws(()=>validateCatalog({...data,tablets:[{...checked,...patch}]}));
}
assert.throws(()=>validateCatalog({...data,tablets:[checked,{...checked,name:'Sample',id:'sample'}]}),/duplicate runs ID/);
const eu=tablets.find(t=>t.duration && t.euUrl && t.supportUrl===t.euUrl);
assert.throws(()=>validateCatalog({...data,tablets:[{...eu,duration:'99 years'}]}),/EU update term/);

const {releaseYear}=require('../catalog.js');
assert.equal(releaseYear({launch:'2022-10'}),2022);
assert.equal(releaseYear({launch:'Unknown'}),null);
assert.throws(()=>validateCatalog({...data,tablets:[{...example,launch:'Unknown'}]}),/launch/);
const odm=tablets.filter(t=>t.category==='ODM configuration');
assert(odm.every(t=>t.launch==='Unknown' && t.spec.startsWith('https://')));
console.log('Validated',tablets.length,'tablets, updated',data.updated);
