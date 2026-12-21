import {test} from 'node:test'
import assert from 'node:assert/strict'
import {snapshot} from './mobile-control.mjs'
import {seed,step} from './practice.mjs'
test('手機查詢在揭曉前不傳送順位，選位後同步剩餘數',()=>{
 const s=step(step(seed(61,6),'lock'),'draw')
 assert.equal(snapshot(s,false).ordering,null)
 const v=snapshot(s,true)
 assert.equal(v.ordering.length,73)
 assert.equal(v.ordering.filter(x=>x===67).length,2)
 assert.equal(v.free_count,59)
 assert(!JSON.stringify(v).includes('T00'))
 const a=step(step(step(step(s,'start'),'pending',4),'confirm'),'next')
 assert.deepEqual(snapshot(a,true),{...v,mode:'selecting',position_no:2,free_count:58})
})
import {thirdFree,thirdTurn} from './practice-rule.mjs'
import {renderMap} from '../private-map.mjs'
import {frame} from './rehearsal-stage.mjs'
test('03 只供 225-14F 手動選位，其他戶與代排不得選，不扣一般池',()=>{
 let s=step(step(step(seed(61,6),'lock'),'draw'),'start')
 for(const other of ['221-12F','221-14F']){
  s.lots[0].household=other
  assert.equal(thirdFree(s),false)
  assert.throws(()=>step(s,'pending',3))
 }
 s.lots[0].household='225-14F'
 assert(thirdFree(s))
 assert.match(renderMap(s,{interactive:true,showThird:thirdTurn(s)}),/data-spot="3" aria-label="3號 可選/)
 for(const n of [1,2])assert.throws(()=>step(s,'pending',n))
 assert.throws(()=>step(s,'delegate',3))
 const pick=step(step(s,'pending',3),'confirm')
 assert.equal(pick.lots[0].spot,3)
 assert.equal(snapshot(pick,true).free_count,59)
 assert.match(frame(pick),/一般車位剩餘　59 格/)
 const switched=step(step(pick,'change_pending',4),'change_confirm')
 assert.equal(snapshot(switched,true).free_count,58)
 assert.equal(step(step(switched,'change_pending',3),'change_confirm').lots[0].spot,3)
 for(const first of [pick,switched,step(s,'waive')]){
  const next=step(first,'next')
  assert(!thirdFree(next))
  assert.throws(()=>step(next,'pending',3))
  assert.throws(()=>step(step(step(next,'pending',5),'confirm'),'change_pending',3))
 }
 let a=step(pick,'next')
 for(let n=4;n<=62;n++)a=step(step(step(a,'pending',n),'confirm'),'next')
 assert.equal(a.event.phase,'completed')
 assert.equal(a.lots.filter(l=>l.spot).length,60)
 assert.equal(a.lots.filter(l=>l.waitlist_rank).length,13)
})
import {mobileControl} from './mobile-control.mjs'
test('接手須確認，舊操作台過期後清除驗證碼',async t=>{
 const handlers={},panel={querySelector:()=>({})}
 const root={open:true,querySelector:()=>panel,addEventListener:(k,f)=>handlers[k]=f}
 let current='busy',calls=[]
 const ctl=mobileControl(root,async({cmd})=>{
  calls.push(cmd)
  if(cmd==='status')return {state:current,seconds:31,generation:'g',matches:true}
  if(cmd==='take:g')return {pin:'0042'}
  return {expired:true}
 },()=>{})
 t.after(()=>{root.open=false;handlers.close();delete globalThis.confirm})
 const tick=()=>new Promise(r=>setImmediate(r))
 ctl.update(seed(61,6),false);await tick()
 assert.match(panel.innerHTML,/等待原操作台重新連線/)
 const take=()=>handlers.click({target:{dataset:{mobile:'take'}}})
 globalThis.confirm=()=>false;take();await tick()
 assert.deepEqual(calls,['status'])
 globalThis.confirm=()=>true;take();await tick()
 assert.match(panel.innerHTML,/0042/)
 await ctl.close()
 assert.doesNotMatch(panel.innerHTML,/0042/)
})
test('三人放棄，第62順位確認最後一格後，63至73依序備取',()=>{
 let s=step(step(step(seed(61,6),'lock'),'draw'),'start')
 for(let i=1;i<=62;i++){
  s=i<=3?step(s,'waive'):step(step(s,'pending',i),'confirm')
  if(i<62)s=step(s,'next')
 }
 assert.equal(snapshot(s,true).free_count,0)
 assert.equal(snapshot(s,true).position_no,62)
 s=step(s,'next')
 assert.equal(snapshot(s,true).position_no,62)
 assert.deepEqual(s.lots.slice(62).map(x=>x.waitlist_rank),Array.from({length:11},(_,i)=>i+1))
})
