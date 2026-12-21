// Local research planning. Run counts reflect our samples, not market share.
const {validateCatalog,benchmarkEvidence}=require('../catalog.js');

function gapQueue(tablets,priority=[],version=6,references=tablets){
  if(![6,7].includes(version)) throw Error('Choose Geekbench 6 or 7');
  const ids=new Set(tablets.map(t=>t.id));
  for(const id of priority) if(!ids.has(id)) throw Error('Unknown tablet ID in scope: '+id);
  const preferred=new Set(priority);
  const evidence=benchmarkEvidence(references,version);
  const queue=[];
  for(const t of tablets){
    const gaps=[];
    let points=0;
    function add(label,weight){
      gaps.push(label);
      points+=weight;
    }
    if(t.conflictUrl) add('Conflicting support policies',6);
    else if(t.duration) add('Duration only',2);
    else if(t.end==='Unknown') add('No support term',5);
    else if(t.end.endsWith('?')) add('Estimated deadline',3);
    if(t.rom==='Unknown'||t.rom==='Unverified') add('LineageOS variant',4);
    if(!t.linux) add('Linux variant',4);
    const build=/^(Official|Unofficial)\b/.test(t.rom);
    if(!t.unlockStatus || t.unlockStatus==='Inconclusive') add('Unlock evidence',build?4:1);
    if(build && !t.guide) add('Install guide',3);
    const gb=evidence.get(t.id);
    if(!gb.sources) add('GB'+version+(gb.score?' estimate':' missing'),gb.score?2:3);
    for(const field of ['model','hz','weight','battery','watts']){
      if(!t[field]) add(field,1);
    }
    if(!gaps.length) continue;
    const runs=(t.runs?.length||0)+(t.runs7?.length||0);
    queue.push({id:t.id,name:t.name,preferred:preferred.has(t.id),points,runs,gaps});
  }
  return queue.sort((a,b)=>b.preferred-a.preferred || b.points-a.points ||
    b.runs-a.runs || a.id.localeCompare(b.id));
}

if(require.main===module){
  const {values}=require('node:util').parseArgs({options:{
    priority:{type:'string',multiple:true},version:{type:'string'},legacy:{type:'boolean'}
  }});
  const {tablets}=validateCatalog(require('../tablets.json'));
  const scope=tablets.filter(t=>values.legacy || Number(t.launch.match(/20\d\d/)[0])>=2023);
  const queue=gapQueue(scope,values.priority,Number(values.version??6),tablets);
  console.log('Priority\tGap points\tSample runs\tID\tTablet\tResearch topics');
  for(const row of queue) console.log([row.preferred?'Selected':'',row.points,row.runs,row.id,row.name,row.gaps.join(' | ')].join('\t'));
}
module.exports={gapQueue};
