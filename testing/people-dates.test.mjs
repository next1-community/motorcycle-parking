import test from 'node:test';
import assert from 'node:assert/strict';
import {assignmentStatus,termEndExclusive,validatePeriod} from './people-dates.mjs';
const term={starts:'2026-01-01',ends:'2026-12-31'};
test('inclusive last term day becomes next midnight, including leap day',()=>{
 assert.equal(termEndExclusive('2026-12-31'),'2027-01-01T00:00:00');
 assert.equal(termEndExclusive('2028-02-29'),'2028-03-01T00:00:00');
});
test('reject impossible and reversed dates',()=>{
 assert.ok(validatePeriod('term',{starts:'2026-02-30',ends:''}));
 assert.ok(validatePeriod('term',{starts:'2026-03-02',ends:'2026-03-01'}));
 assert.equal(validatePeriod('term',{starts:'2026-03-01',ends:'2026-03-01'}),'');
});
test('assignment boundaries allow full final day but not following day',()=>{
 assert.equal(validatePeriod('assign',{starts:'2026-01-01T00:00',ends:'2027-01-01T00:00'},term),'');
 for(const f of [{starts:'2025-12-31T23:59',ends:'2027-01-01T00:00'},{starts:'2026-01-01T00:00',ends:'2027-01-01T00:01'},{starts:'2026-01-01T00:00',ends:''}])assert.ok(validatePeriod('assign',f,term));
});
test('open ended security term permits open ended assignment',()=>assert.equal(validatePeriod('assign',{starts:'2026-01-01T00:00',ends:''},{starts:'2026-01-01',ends:null}),''));
test('same second end excluded and closed bookkeeping does not imply expired',()=>{
 const a={starts:'2026-01-01T00:00:00+08:00',ends:'2026-12-31T12:00:00+08:00',closed_at:'2026-12-01T00:00:00Z'};
 assert.equal(assignmentStatus(a,Date.parse(a.starts)-1),'尚未開始');
 assert.equal(assignmentStatus(a,Date.parse(a.ends)-1),'配發期間內');
 assert.equal(assignmentStatus(a,Date.parse(a.ends)),'配發期間已結束');
});
test('closing cannot extend assignment or precede its start',()=>{
 const a={starts:'2026-01-01T00:00:00+08:00',ends:'2026-12-31T12:00:00+08:00'};
 for(const ends of ['', '2026-01-01T00:00','2027-01-01T00:00'])assert.ok(validatePeriod('close',{ends},a));
 assert.equal(validatePeriod('close',{ends:'2026-12-01T12:00'},a),'');
});
