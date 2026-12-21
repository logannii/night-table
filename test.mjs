import {test} from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {start,act,next,view,legal,bot,strength,games} from './engine.js'
import {table} from './room.js'

test('hidden information, bad guesses, payout and all-hit fallback',()=>{
  const g=start('scope',2)
  g.public=[2,4];g.cards=[[2,2],[3,8]]
  assert.equal(strength([2,2,2,4]),3002)
  assert.equal(strength([2,4,3,8]),2004)
  assert.deepEqual(view(g,0).cards[1],[3,null])
  assert(!act(g,0,{target:0,guess:2,bet:1}))
  assert(act(g,0,{target:1,guess:2,bet:3}))
  assert.equal(view(g,1).moves[0],true)
  assert(!act(g,0,{target:-1,bet:1}))
  assert(act(g,1,{target:0,guess:3,bet:1}))
  assert(g.report.reset)
  assert.deepEqual(g.points,[24,22])
  next(g)
  assert.equal(view(g,1).report,undefined)
})
test('math secrecy, validation, ties and targets',()=>{
  const g=start('sum',3)
  g.public=[7,20];g.cards=[[1,2,4,3],[1,3,3,9],[2,2,5,1]]
  assert.deepEqual(view(g,1).cards[0],[])
  const m={order:[0,1,2],signs:['+','+'],lane:0}
  assert(!act(g,0,{...m,order:[0,0,1]}))
  assert(act(g,0,m));assert(act(g,1,m));assert(act(g,2,{...m,signs:['+','×'],lane:1}))
  assert.deepEqual(g.points,[3,3,6])
})
test('mills, capture and flying',()=>{
  const g=start('mill',2)
  for(const to of [0,8,1,9,2])assert(act(g,g.turn,{to}))
  assert(g.remove);assert(!act(g,1,{to:0}))
  assert(act(g,0,{to:8}));assert.equal(g.turn,1)
  g.stock=[0,0];g.board[8]=2;g.board[10]=2
  assert(legal(g).some(m=>m.from===8&&m.to===20))
})
test('tiger must follow the marked lines',()=>{
  const g=start('tiger',2)
  assert(act(g,0,{to:6}));assert(!act(g,1,{from:0,to:2}))
  assert(act(g,1,{from:0,to:12}));assert.equal(g.board[6],0);assert.equal(g.caught[1],1)
})
for(const [kind,rules] of Object.entries(games))test(kind+' playable through final scoring',()=>{
  for(let k=0;k<40;k++){
    const g=start(kind,2+k%(rules.max-1))
    let n=0,fees=0
    while(g.status!=='end'&&n++<500){
      if(g.status==='reveal'){assert(next(g));continue}
      if(g.board)assert(act(g,g.turn,bot(g,g.turn)))
      else g.points.forEach((_,i)=>{
        const m=bot(g,i)
        if(kind==='scope'&&m.target!==-1)fees++
        assert(act(g,i,m))
      })
    }
    assert.equal(g.status,'end');assert(g.winners)
    if(!g.board)assert(Math.abs(g.points.reduce((a,b)=>a+b)-(kind==='scope'?g.points.length*24-fees:60))<1e-6)
  }
})
test('room, simultaneous moves, guest reconnect and private views',()=>{
  let host
  const room=table('scope','A',p=>host=structuredClone(p))
  function guest(name){
    const c=new EventEmitter()
    c.send=p=>c.last=structuredClone(p)
    c.close=()=>c.emit('close')
    room.attach(c);c.emit('data',{key:name.repeat(32),name})
    return c
  }
  const b=guest('b'),c=guest('c')
  room.dispatch(0,{cmd:'start'})
  assert.equal(b.last.game.cards[0][1],null)
  const own=b.last.game.cards[1],version=host.version
  b.close();assert(!host.seats[1].online)
  const b2=guest('b')
  assert.deepEqual(b2.last.game.cards[1],own)
  const p={round:1,version,move:{target:-1,bet:1}}
  b2.emit('data',p);c.emit('data',p);room.dispatch(0,p)
  assert.equal(host.game.status,'reveal')
  room.dispatch(0,{cmd:'next'})
  b2.emit('data',p)
  assert.equal(host.game.moves[1],false)
  room.close()
})

test('both languages render every game, rules and practice table',async()=>{
  const store=new Map()
  globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
  const nodes={},listeners={}
  globalThis.document={documentElement:{},querySelector:q=>q==='#entry'?null:nodes[q]??={setAttribute(){},lastElementChild:{},showModal(){},close(){},querySelector:()=>({focus(){}})},addEventListener:(e,fn)=>listeners[e]=fn}
  globalThis.window={addEventListener(){}}
  globalThis.location={hash:''}
  globalThis.history={replaceState(){}}
  await import('./app.js')
  const click=action=>listeners.click({target:{closest:()=>({dataset:{do:action}})}})
  for(const lang of ['zh-CN','en']){
    assert.equal(document.documentElement.lang,lang)
    for(const k in games){
      const name=lang==='en'?games[k].en:games[k].title
      assert(nodes['#app'].innerHTML.includes(name))
      await click('rules:'+k)
      assert(nodes['#box'].innerHTML.includes(name))
      await click('practice:'+k)
      assert(nodes['#app'].innerHTML.includes(name))
      if(lang==='en')assert(!/[一-龥]/u.test(nodes['#app'].innerHTML))
      await click('cancel')
    }
    await click('lang')
  }
})
