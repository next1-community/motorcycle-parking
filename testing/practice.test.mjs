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
import {previous} from './rehearsal-stage.mjs'
test('原車位跟隨戶別，改位確認前保留原選位',()=>{
 let s=seed(1,0)
 s.registrations[0].old=[3,28]
 for(const cmd of ['lock','reopen','lock','draw','start'])s=step(s,cmd)
 assert.deepEqual(previous(s),[3,28])
 assert.throws(()=>step(s,'pending',3))
 s=step(step(s,'pending',28),'confirm')
 s=step(s,'change_pending',35)
 assert.equal(s.lots[0].spot,28)
 assert.equal(step(s,'change_cancel').lots[0].spot,28)
 assert.equal(step(s,'change_confirm').lots[0].spot,35)
})
import {fromSnapshot} from './practice.mjs'
import {households} from '../engine.mjs'
test('演練按戶別對應零、一或兩個原車位，拒絕重複配位',()=>{
 const rows=households.slice(0,67).map(({id},i)=>[id,1,i===0?[4,5]:i===1?[3]:[]])
 const s=step(step(fromSnapshot(rows),'lock'),'draw')
 for(const l of s.lots){
  s.event.current_rank=l.rank
  assert.deepEqual(previous(s),rows.find(r=>r[0]===l.household)[2])
 }
 rows[2][2]=[4]
 assert.throws(()=>fromSnapshot(rows))
})
test('更改選位可改代排，保留原位至確認，排除特殊位與其他名額',()=>{
 for(const original of [28,4,3]){
  let s=seed(1,0)
  for(const cmd of ['lock','draw','start'])s=step(s,cmd)
  s.lots[0].household='225-14F'
  s=step(step(s,'pending',original),'confirm')
  assert.throws(()=>step(s,'change_delegate',3))
  const p=step(s,'change_delegate',4)
  assert.equal(p.lots[0].spot,original)
  assert.equal(p.lots[0].status,'selected')
  assert.deepEqual(step(p,'change_cancel').lots,s.lots)
  const c=step(p,'change_confirm')
  assert.equal(c.lots[0].spot,4)
  assert.equal(c.lots[0].status,'delegated')
  if(original===28){
   s.lots.push({...s.lots[0],rank:2,slot:2,spot:4})
   assert.throws(()=>step(s,'change_delegate',4))
   assert.equal(step(s,'change_delegate',5).event.pending_spot,5)
  }
 }
})
