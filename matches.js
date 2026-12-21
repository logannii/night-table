// Match wrapper for timed traditional games. Seat indices stay stable across boards.
import {start,act,bot,view} from './engine.js'
export function match(kind,first=0,now=Date.now()){
  if(!['mill','tiger'].includes(kind)||![0,1].includes(first))throw Error('Invalid setup')
  return {kind,first,active:0,round:1,score:[0,0],boards:Array.from({length:kind==='tiger'?2:1},()=>start(kind,2)),
    status:'play',deadline:now+90000,quiet:0}
}
export const side=(m,i=m.active)=>m.first^i
export const seat=m=>side(m)^m.boards[m.active].turn
export function snapshot(m){
  const {boards,...base}=m
  return {...base,turn:seat(m),boards:boards.map(b=>view(b,0))}
}
function finish(m,winner,reason){
  m.reason=reason
  m.deadline=null
  m.lastWinner=winner
  if(winner!==null)m.score[winner]++
  if(m.kind==='mill'&&Math.max(...m.score)<2)m.status='between'
  else {m.status='end';m.winners=winner===null?[]:[winner]}
  return true
}
export function newRound(m,first,now){
  if(m.status!=='between'||![0,1].includes(first))return false
  Object.assign(m,match(m.kind,first,now),{round:m.round+1,score:m.score,lastWinner:null,reason:null})
  return true
}
export function expire(m,now){
  if(m.status!=='play'||!m.deadline||now<m.deadline)return false
  return finish(m,1-seat(m),'timeout')
}
export function play(m,id,move,now){
  if(m.status!=='play'||!m.deadline||expire(m,now)||seat(m)!==id)return false
  const b=m.boards[m.active],a=side(m)
  const before=b.caught[0]+b.caught[1]
  if(!act(b,b.turn,move))return false
  if(b.remove)return true
  if(b.winners?.length)return finish(m,b.winners[0]^a,'board')
  if(m.kind==='mill'){
    const count=[0,1].map(i=>9-b.caught[1-i])
    if(Math.min(...count)===3&&count[0]!==count[1]){
      m.quiet=before===b.caught[0]+b.caught[1]?m.quiet+1:0
      if(m.quiet>10)return finish(m,(count[0]>count[1]?0:1)^a,'material')
      if(b.status==='end'){delete b.winners;b.status='play'}
    }
  }
  if(b.status==='end')return finish(m,null,'draw')
  if(m.kind==='tiger'&&b.turn===0)m.active=1-m.active
  m.deadline=now+90000
  return true
}
export function auto(m,now){
  const b=m.boards[m.active]
  return play(m,seat(m),bot(b,b.turn),now)
}
