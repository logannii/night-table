import {test} from 'node:test'
import assert from 'node:assert/strict'
import {create,join,leave,expired,packet,apply,schedule,tick,RETENTION} from './session.js'
import {start,act,next,view,legal,bot,strength,games} from './engine.js'
function checkDown(g){while(g.phase!==3)assert(act(g,g.turn,{action:'call'}))}

test('hidden information, bad guesses, payout and all-hit fallback',()=>{
  const g=start('scope',2)
  checkDown(g)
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
  assert.deepEqual(g.points,[36,34])
  next(g)
  assert.equal(view(g,1).report,undefined)
})
test('math secrecy, validation, ties and targets',()=>{
  const g=start('sum',3)
  assert.equal(view(g,1).cards[1].length,3)
  checkDown(g)
  g.public=[7,20];g.cards=[[1,2,4,3],[1,3,3,9],[2,2,5,1]]
  assert.deepEqual(view(g,1).cards[0],[])
  const m={order:[0,1,2],signs:['+','+'],lane:0}
  assert(!act(g,0,{...m,order:[0,0,1]}))
  assert(act(g,0,m));assert(act(g,1,m));assert(act(g,2,{...m,signs:['+','×'],lane:1}))
  assert.deepEqual(g.points,[29.75,29.75,30.5])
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
      else if(g.phase<3)assert(act(g,g.turn,bot(g,g.turn)))
      else g.points.forEach((_,i)=>{
        if(g.folded[i])return
        const m=bot(g,i)
        if(kind==='scope'&&m.target!==-1)fees++
        assert(act(g,i,m))
      })
    }
    assert.equal(g.status,'end');assert(g.winners)
    if(!g.board)assert.deepEqual(g.winners,g.points.flatMap((p,i)=>Math.max(...g.points)-p<1e-7?[i]:[]))
    if(!g.board)assert(Math.abs(g.points.reduce((a,b)=>a+b)-(kind==='scope'?g.points.length*36-fees:g.points.length*30))<1e-6)
  }
})
const alice='a'.repeat(32),bob='b'.repeat(32),c='c'.repeat(32)
function setup(kind){
  const r=create(kind)
  join(r,alice,'Alice',0);join(r,bob,'Bob',1)
  assert(apply(r,alice,{cmd:'start',version:r.version,serial:0},2))
  return r
}
test('host succession, clock freeze on empty, recovery after reload and expiry',()=>{
  let r=setup('tiger')
  const deadline=r.game.deadline
  leave(r,alice,5)
  assert.equal(r.owner,1)
  assert(!apply(r,alice,{cmd:'reset',version:r.version,serial:1},6))
  leave(r,bob,10)
  assert.equal(schedule(r,10).at,10+RETENTION)
  assert(!expired(r,RETENTION));assert(expired(r,RETENTION+10))
  r=JSON.parse(JSON.stringify(r))
  join(r,bob,'Bob',100010)
  assert.equal(r.owner,1);assert.equal(r.game.deadline,deadline+100000)
  assert.equal(join(r,c,'Alice',100011),'已开局，请等待房主返回房间')
  join(r,alice,'Alice',100012);assert.equal(r.owner,1)
  assert(!apply(r,alice,{cmd:'reset',serial:1,version:r.version},100013))
})
test('automated moves after grace and never when empty',()=>{
  const r=setup('mill')
  leave(r,alice,3000)
  const plan=schedule(r,3001)
  assert.equal(plan.at,63000)
  assert(!tick(r,plan,62000));assert(tick(r,plan,63000))
  assert.equal(r.game.boards[0].ply,1)
  leave(r,bob,65000);assert(!tick(r,plan,200000))
})
test('seat secrets and private cards never sent, simultaneous moves and replay protection',()=>{
  const r=setup('scope'),own=packet(r,0,0).game.cards[0]
  const guest=packet(r,1,0)
  assert(!JSON.stringify(guest).includes(alice))
  assert.equal(guest.game.cards[0][1],null);assert.equal(guest.game.public[1],null)
  leave(r,alice,3);join(r,alice,'Alice',5)
  assert.deepEqual(packet(r,0,6).game.cards[0],own)
  const send=(key,p)=>apply(r,key,{serial:1,round:1,phase:r.game.phase,version:r.version,...p},7)
  assert(!send(bob,{move:{action:'raise'}}))
  assert(send(alice,{move:{action:'raise'}}))
  assert(send(bob,{move:{action:'raise'}}))
  assert(!send(alice,{move:{action:'raise'}}))
  while(r.game.phase!==3)assert(send([alice,bob][r.game.turn],{move:{action:'call'}}))
  const p={move:{target:-1},version:r.version}
  assert(send(alice,p));assert(send(bob,p))
  assert.equal(r.game.status,'reveal')
  assert(send(bob,{cmd:'next'}))
  assert(!send(bob,p))
})
test('fold ends heads up and keeps folded cards private',()=>{
  const g=start('scope',2)
  assert(act(g,0,{action:'fold'}))
  assert.deepEqual(g.points,[35,37])
  assert.equal(view(g,1).cards[0][1],null)
  assert.equal(view(g,1).public[1],null)
})
for(const kind of ['scope','sum'])test(kind+' final fold only forfeits the pot, including an overall tie',()=>{
  for(const lead of [2,6]){
    const g=start(kind,2)
    g.round=g.limit
    g.points=[30+lead,30]
    assert(act(g,0,{action:'fold'}))
    assert.deepEqual(g.report.winners,[1])
    assert.deepEqual(g.winners,lead===2?[0,1]:[0])
    assert.equal(view(g,1).cards[0].at(-1)??null,null)
  }
})
test('both languages render every game, rules and practice table',async()=>{
  const store=new Map()
  globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
  const nodes={},listeners={}
  globalThis.document={documentElement:{},querySelector:q=>q==='#entry'?null:nodes[q]??={setAttribute(){},lastElementChild:{},showModal(){},close(){},querySelector:()=>({focus(){}})},addEventListener:(e,fn)=>listeners[e]=fn}
  globalThis.window={addEventListener:(e,fn)=>listeners[e]=fn}
  globalThis.location={hash:'',pathname:'/night-table/'}
  globalThis.history={replaceState(){}}
  await import('./app.js')
  const click=action=>listeners.click({target:{closest:()=>({dataset:{do:action}})}})
  location.hash='#abcd23'
  listeners.hashchange()
  assert.match(nodes['#box'].innerHTML,/value="ABCD23"/)
  await click('close')
  location.hash=''
  for(const lang of ['zh-CN','en']){
    assert.equal(document.documentElement.lang,lang)
    for(const k in games){
      const name=lang==='en'?games[k].en:games[k].title
      assert(nodes['#app'].innerHTML.includes(name))
      await click('rules:'+k)
      assert(nodes['#box'].innerHTML.includes(name))
      await click('practice:'+k)
      assert(nodes['#app'].innerHTML.includes(name))
      const table=nodes['#app'].innerHTML
      location.hash='#WXYZ45'
      listeners.hashchange()
      assert.match(nodes['#box'].innerHTML,/value="WXYZ45"/)
      assert(nodes['#box'].innerHTML.includes(lang==='en'?'end your practice':'结束当前练习'))
      await click('close')
      assert.equal(nodes['#app'].innerHTML,table)
      location.hash=''
      if(lang==='en')assert(!/[一-龥]/u.test(nodes['#app'].innerHTML))
      await click('cancel')
    }
    await click('lang')
  }
})
