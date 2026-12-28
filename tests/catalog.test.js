import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rank,fold} from '../src/catalog.js'
test('Board code exact ranking, mixed script and Arabic digits',()=>{
 const p={name:'لوحة رئيسية BN41-02568B',compatible_models:'BN41-02568B'}
 assert.equal(fold('BN ٤١ 02568B'),fold(p.compatible_models))
 assert.equal(rank(p,'bn4102568b'),10)
 assert.ok(rank(p,'لوحة BN41')>0)
 assert.equal(rank(p,'unknown'),0)
 assert.ok(rank(p,'bn41')<10)
})
