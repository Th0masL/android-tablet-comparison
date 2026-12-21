// Local planning only. No network requests or catalog writes.
const {validateCatalog,reviewDays,calendarDate}=require('../catalog.js');

function reviewQueue(tablets, today, categories=Object.keys(reviewDays), days) {
  if (!calendarDate(today)) throw Error('Expected YYYY-MM-DD for --as-of');
  if (days!==undefined && (!Number.isInteger(days) || days<0)) throw Error('Expected nonnegative --days');
  for (const key of categories) {
    if (!Object.hasOwn(reviewDays,key)) throw Error('Choose from '+Object.keys(reviewDays).join(', '));
  }
  const queue=[];
  for (const t of tablets) {
    for (const key of categories) {
      const date=t.verified?.[key];
      const interval=days ?? reviewDays[key];
      const age=date ? (Date.parse(today)-Date.parse(date))/86400000 : null;
      if (date && (interval===null || age<interval)) continue;
      const priority=(key==='manufacturerSupport' && t.conflictUrl) || (key==='lineageOS' && t.url);
      queue.push({id:t.id,name:t.name,key,date:date || '',age,priority:Boolean(priority)});
    }
  }
  return queue.sort((a,b)=>b.priority-a.priority || a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

if (require.main===module) {
  const {values,positionals}=require('node:util').parseArgs({allowPositionals:true,options:{
    'as-of':{type:'string'},days:{type:'string'},legacy:{type:'boolean'},list:{type:'boolean'}
  }});
  const today=values['as-of'] ?? new Date().toISOString().slice(0,10);
  const keys=positionals.length ? [...new Set(positionals)] : Object.keys(reviewDays);
  const {tablets}=validateCatalog(require('../tablets.json'));
  const scope=tablets.filter(t=>values.legacy || Number(t.launch.match(/20\d\d/)[0])>=2024);
  const queue=reviewQueue(scope,today,keys,values.days===undefined?undefined:Number(values.days || NaN));
  if (values.list) {
    console.log('Category\tLast checked\tAge (days)\tID\tTablet');
    for (const r of queue) console.log([r.key,r.date||'Undated',r.age??'',r.id,r.name].join('\t'));
  } else {
    console.log('Review queue on',today,'for',scope.length,'tablets');
    console.table(keys.map(category=>{
      const due=queue.filter(r=>r.key===category);
      return {category,undated:due.filter(r=>!r.date).length,overdue:due.filter(r=>r.date).length};
    }));
  }
}
module.exports={reviewQueue};
