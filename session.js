// The same state machine runs inside a Durable Object and in solo practice.
import {games,boards,start,view,act,next,bot,available} from './engine.js'
import {match,seat,snapshot,play,expire,newRound,auto} from './matches.js'
export const RETENTION=86400000, GRACE=60000
export function create(kind){
  if(typeof kind!=='string'||!Object.hasOwn(games,kind))throw Error('Unknown game')
  return {kind,first:0,owner:-1,version:0,serial:0,seats:[],game:null,empty:null}
}
const online=s=>s&&s.online&&!s.bot
export const find=(r,key)=>r.seats.findIndex(s=>!s.bot&&s.key===key)
export const expired=(r,now)=>r.empty!==null&&now>=r.empty+RETENTION
function sync(r,now){
  if(!online(r.seats[r.owner]))r.owner=r.seats.findIndex(online)
  if(r.owner<0){
    if(r.empty===null)r.empty=now
  }else if(r.empty!==null){
    if(r.game?.deadline)r.game.deadline+=now-r.empty
    for(const s of r.seats)if(!s.online)s.away+=now-r.empty
    r.empty=null
  }
  r.version++
}
export function join(r,key,name,now){
  if(typeof key!=='string'||!/^[a-f0-9]{32}$/.test(key)||typeof name!=='string'||!name.trim())return '加入信息无效'
  let i=find(r,key)
  if(i<0){
    if(r.game)return '已开局，请等待房主返回房间'
    if(r.seats.length>=games[r.kind].max)return '房间已满'
    const nick=name.trim().slice(0,12)
    if(r.seats.some(s=>s.name===nick))return '昵称已被使用，请换一个'
    i=r.seats.push({name:nick,key})-1
  }
  Object.assign(r.seats[i],{online:true,away:null})
  sync(r,now)
}
export function leave(r,key,now){
  const s=r.seats[find(r,key)]
  if(!s?.online)return false
  s.online=false;s.away=now
  sync(r,now)
  return true
}
export function packet(r,id,now){
  const {kind,owner,version,serial,first,game:g}=r
  return {id,kind,owner,version,serial,first,now,
    seats:r.seats.map(({name,online,bot,away})=>({name,online,bot:!!bot,away})),
    game:g?.boards?snapshot(g):view(g,id)}
}
export function apply(r,key,p,now){
  const i=find(r,key),g=r.game,ss=r.seats,owner=i===r.owner
  if(i<0||!ss[i].online||!p||typeof p!=='object'||p.serial!==r.serial)return false
  if(p.version!==r.version&&!(g?.status==='play'&&g.phase===3&&p.phase===3&&p.round===g.round&&p.move))return false
  const j=p.index,ready=ss.length>=2&&ss.every(s=>s.online)
  if(p.cmd&&!owner)return false
  switch(p.cmd){
    case 'first':
      if(!boards[r.kind]||g&&g.status!=='between'||![0,1].includes(j))return false
      r.first=j;break
    case 'continue':
      if(g?.status!=='between'||!newRound(g,r.first,now))return false
      break
    case 'reset':
      if(!g)return false
      r.game=null;r.serial++;break
    case 'remove':
      if(g||!Number.isInteger(j)||j===i||!ss[j])return false
      ss.splice(j,1);r.owner=find(r,key);r.first=0;break
    case 'bot':
      if(g||ss.length>=games[r.kind].max)return false
      ss.push({name:'Bot '+ss.length,online:true,bot:true});break
    case 'start':
    case 'again':
      if(!ready||(p.cmd==='again'?g?.status!=='end':!!g))return false
      r.game=boards[r.kind]?match(r.kind,r.first,now):start(r.kind,ss.length)
      r.serial++;break
    case 'next':
      if(g?.status!=='reveal'||!next(g))return false
      break
    case undefined:
      if(!g||g.status!=='play')return false
      if(g.boards){
        if(!expire(g,now)&&!play(g,i,p.move,now))return false
      }else if(p.round!==g.round||p.phase!==g.phase||!act(g,i,p.move))return false
      break
    default:return false
  }
  sync(r,now)
  return true
}
// Schedule the earliest required event. There is no periodic timer for an empty room.
export function schedule(r,now){
  if(r.empty!==null)return {at:r.empty+RETENTION,event:'purge'}
  const g=r.game
  if(g?.status!=='play')return null
  const ids=g.boards?[seat(g)]:g.phase===3?available(g).filter(i=>!g.moves[i]):[g.turn]
  let plan=g.deadline?{at:g.deadline,event:'timeout'}:null
  for(const i of ids){
    const s=r.seats[i]
    if(!s.bot&&s.online)continue
    const at=s.bot?now+600:Math.max(now+400,s.away+GRACE)
    if(!plan||at<plan.at)plan={at,event:'auto',i}
  }
  return plan
}
export function tick(r,plan,now){
  if(!plan||plan.at>now||r.empty!==null||!r.game)return false
  const g=r.game
  if(g.boards&&expire(g,now)){sync(r,now);return true}
  if(plan.event!=='auto')return false
  const s=r.seats[plan.i]
  if(!s||online(s))return false
  if(g.boards?!auto(g,now):!act(g,plan.i,bot(g,plan.i)))return false
  sync(r,now)
  return true
}
