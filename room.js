import {create,join,packet,apply,schedule,tick} from './session.js'
export const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)))
export const code=()=>random(6).map(x=>alphabet[x%32]).join('')
function practiceTable(kind,name,render){
  const state=create(kind),key='a'.repeat(32)
  let timer,closed=false
  join(state,key,name,Date.now())
  function show(){
    if(closed)return
    clearTimeout(timer)
    render(packet(state,0,Date.now()))
    const plan=schedule(state,Date.now())
    if(plan)timer=setTimeout(()=>{
      tick(state,plan,Date.now());show()
    },Math.max(1,plan.at-Date.now()))
  }
  function send(p){
    if(apply(state,key,{version:state.version,serial:state.serial,...p},Date.now()))show()
  }
  send({cmd:'bot'})
  send({cmd:'start'})
  return {send,close(){closed=true;clearTimeout(timer)}}
}
export function connect({room,kind,name,practice,render,note,fail}){
  if(practice)return practiceTable(kind,name,render)
  const token='nt2:'+room+':'+name
  const key=localStorage.getItem(token)||random(16).map(x=>x.toString(16).padStart(2,'0')).join('')
  let ws,done=false,received=false,retries=0,timeout,pulse,retryTimer,lastPong=0
  function close(){
    done=true
    clearInterval(pulse);clearTimeout(timeout);clearTimeout(retryTimer)
    if(ws&&ws.readyState<=1)ws.close()
  }
  function error(message){
    if(done)return
    close();fail(message,received)
  }
  function start(){
    if(done)return
    const c=ws=new WebSocket('wss://night-table.logannii.workers.dev/v2/'+room)
    timeout=setTimeout(()=>c.close(),14000)
    c.onopen=()=>c.send(JSON.stringify({key,name,kind:received?'':kind}))
    c.onmessage=e=>{
      if(done||c!==ws)return
      lastPong=Date.now()
      if(e.data==='pong')return
      const p=JSON.parse(e.data)
      if(p.error)return error(p.error)
      if(!received){
        localStorage.setItem(token,key)
        localStorage.setItem('nt-return',JSON.stringify({room,name,at:Date.now()}))
      }
      if(retries)note('已重新连接')
      received=true;retries=0
      clearTimeout(timeout)
      if(!pulse)pulse=setInterval(()=>{
        if(ws.readyState!==1)return
        if(Date.now()-lastPong>80000)ws.close()
        else ws.send('ping')
      },30000)
      render(p)
    }
    c.onclose=()=>{
      clearTimeout(timeout)
      if(done||c!==ws)return
      if(++retries>4)return error('连接中断，请重新加入')
      note('网络不稳定，正在尝试恢复连接')
      retryTimer=setTimeout(start,Math.min(8000,500*2**retries))
    }
  }
  start()
  return {close,send(p){
    if(ws.readyState===1)ws.send(JSON.stringify(p))
    else note('网络不稳定，正在尝试恢复连接')
  }}
}
