import {test} from 'node:test'
import assert from 'node:assert/strict'
import {match,seat,play,auto,newRound,snapshot,expire} from './matches.js'
test('two boards alternate after a pair of moves, roles reversed',()=>{
  const m=match('tiger',1,0)
  assert.equal(seat(m),1)
  assert(!play(m,0,{to:1},1))
  assert(play(m,1,{to:1},1))
  assert(play(m,0,{from:0,to:2},2))
  assert.equal(m.active,1)
  assert.equal(seat(m),0)
  assert.equal(m.boards[0].caught[1],1)
  assert.equal(m.boards[1].caught[1],0)
  assert(play(m,0,{to:6},3))
  m.boards[1].caught[1]=4
  assert(play(m,1,{from:0,to:12},4))
  assert.deepEqual(m.winners,[1])
})
test('clock and match score survive saving and reloading',()=>{
  let m=match('mill',0,0)
  assert(!expire(m,89999))
  assert(expire(m,90000))
  assert(!expire(m,90001))
  m=JSON.parse(JSON.stringify(m))
  assert(newRound(m,0,100000))
  assert(expire(m,190000))
  assert.deepEqual(m.score,[0,2]); assert.deepEqual(m.winners,[1])
})
test('100 simulated matches resolve',()=>{
  for(const kind of ['mill','tiger'])for(let i=0;i<50;i++){
    let m=match(kind,i%2,0),n=0
    while(m.status!=='end'&&++n<3000){
      if(m.status==='between')assert(newRound(m,m.round%2,n))
      else assert(auto(m,n))
      assert.equal(snapshot(m).turn,seat(m))
    }
    assert.equal(m.status,'end')
  }
})
