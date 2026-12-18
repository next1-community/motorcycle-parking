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
