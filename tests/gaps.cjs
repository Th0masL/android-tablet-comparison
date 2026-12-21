const assert=require('node:assert/strict');
const {gapQueue}=require('../tools/gaps.cjs');
const complete={id:'a',name:'A',chip:'Example 1',end:'Jan 2030',rom:'Official 24.0',guide:'https://example.org',
  linux:'Boot',unlockStatus:'Documented',model:'A',hz:60,weight:400,battery:8000,watts:18,runs:[['1',1234]]};
const conflict={...complete,id:'b',end:'Unknown',conflictUrl:'https://example.org/b'};
const unknown={...complete,id:'c',end:'Unknown'};
const both=[complete,unknown,conflict];
assert.deepEqual(gapQueue(both).map(r=>r.id),['b','c']);
assert.deepEqual(gapQueue(both,['c']).map(r=>r.id),['c','b']);
assert.deepEqual(gapQueue([complete],[],7)[0].gaps,['GB7 missing']);
assert.throws(()=>gapQueue(both,['z']),/Unknown tablet/);
assert.throws(()=>gapQueue(both,[],5),/Geekbench/);
const estimated={...complete,id:'d',runs:undefined};
assert.deepEqual(gapQueue([complete,{...complete,id:'e',model:'E',runs:[['2',1000]]},estimated])[0].gaps,['GB6 estimate']);
