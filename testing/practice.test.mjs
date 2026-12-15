import test from 'node:test'
import assert from 'node:assert/strict'
import {seed,step} from './practice.mjs'
import {frame} from './rehearsal-stage.mjs'
import {available} from '../engine.mjs'
test('拒絕空名冊、超額與非整數',()=>{
 for(const args of [[0,0],[1,9],[100,0],[-1,2],[1.5,1]])assert.throws(()=>seed(...args))
})
for(const [a,b,w] of [[1,0,0],[59,0,0],[60,0,0],[61,6,0],[61,6,1],[61,6,15],[61,6,73]]){
 test('單 '+a+' 雙 '+b+' 放棄 '+w,()=>{
 let s=seed(a,b)
 const go=(c,n)=>s=step(s,c,n)
 go('lock');go('draw')
 assert.throws(()=>go('draw'));const order=s.lots.map(x=>x.household)
 go('start')
 let i=0
 while(s.event.phase==='selecting'){
  if(i++<w)go('waive')
  else{go('delegate',available(s)[0]);go('clear');go('pending',available(s)[0]);go('confirm')}
  go('next')
 }
 const left=s.lots.filter(x=>x.status==='waitlisted')
 assert.deepEqual(left.map(x=>x.waitlist_rank),Array.from({length:Math.max(0,a+2*b-w-59)},(_,k)=>k+1))
 assert.equal(new Set(s.lots.filter(x=>x.spot).map(x=>x.spot)).size,Math.min(59,a+2*b-w))
 assert.deepEqual(order,s.lots.map(x=>x.household))
 assert.match(frame(s),/不得公告/)
 })
}
