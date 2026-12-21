import {games,start,view,act,next,bot} from './engine.js'
export function table(kind,name,render){
  const seats=[{name,online:true}], keys=new Map(), links=new Map()
  let game=null,version=0,timer,closed=false
  function publish(){
    if(closed)return
    version++
    seats.forEach((_,id)=>{
      const packet={id,kind,seats,game:view(game,id),version}
      if(id===0)render(packet)
      else links.get(id)?.send(packet)
    })
    clearTimeout(timer)
    if(game?.status!=='play'||seats.some(s=>!s.online))return
    const id=seats.findIndex((s,i)=>s.bot&&(game.board?game.turn===i:!game.moves[i]))
    if(id>=0)timer=setTimeout(()=>dispatch(id,{move:bot(game,id),version}),550)
  }
  function dispatch(id,p){
    if(!p||closed||!seats[id]?.online)return
    if(id===0&&p.cmd==='reset'){
      game=null
      for(let i=seats.length-1;i>0;i--)if(!seats[i].online)remove(i)
    }else if(id===0&&!game&&p.cmd==='bot'&&seats.length<games[kind].max){
      seats.push({name:'陪练 '+seats.length,online:true,bot:true})
    }else if(id===0&&!game&&p.cmd==='remove'&&Number.isInteger(p.index)&&p.index>0&&seats[p.index]){
      remove(p.index)
    }else if(id===0&&(p.cmd==='start'&&!game||p.cmd==='again'&&game?.status==='end')&&seats.length>=2&&seats.every(s=>s.online)){
      game=start(kind,seats.length)
    }else if(id===0&&p.cmd==='next'&&game?.status==='reveal'&&seats.every(s=>s.online)){
      next(game)
    }else{
      if(!game||seats.some(s=>!s.online)||p.round!==undefined&&p.round!==game.round)return
      if((game.board||!seats[id].bot&&game.round!==undefined&&p.round===undefined)&&p.version!==version)return
      if(!act(game,id,p.move))return
    }
    publish()
  }
  function remove(i){
    const old=links.get(i)
    links.delete(i)
    for(const [key,id] of keys){
      if(id===i)keys.delete(key)
      if(id>i)keys.set(key,id-1)
    }
    for(let j=i+1;j<seats.length;j++){
      if(links.has(j))links.set(j-1,links.get(j))
      links.delete(j)
    }
    seats.splice(i,1)
    old?.send({error:'已离开房间'})
    setTimeout(()=>old?.close(),300)
  }
  function attach(conn){
    let key
    const timeout=setTimeout(()=>{if(!key)conn.close()},12000)
    function leave(){
      clearTimeout(timeout)
      const i=keys.get(key)
      if(closed||!i||links.get(i)!==conn)return
      links.delete(i)
      if(!game)remove(i)
      else seats[i].online=false
      publish()
    }
    conn.on('close',leave)
    conn.on('error',leave)
    conn.on('data',p=>{
      if(closed||!p)return
      if(key){
        const id=keys.get(key)
        if(links.get(id)!==conn)return
        if(p.cmd==='leave'){leave();conn.close();return}
        dispatch(id,p);return
      }
      const fail=error=>{conn.send({error});setTimeout(()=>conn.close(),400)}
      if(typeof p.key!=='string'||!/^[a-f0-9]{32}$/.test(p.key)||typeof p.name!=='string'||!p.name.trim())return fail('加入信息无效')
      let i=keys.get(p.key)
      if(i===undefined){
        if(game)return fail('已开局，请等待房主返回房间')
        if(seats.length>=games[kind].max)return fail('房间已满')
        const nickname=p.name.trim().slice(0,12)
        if(seats.some(s=>s.name===nickname))return fail('昵称已被使用，请换一个')
        i=seats.length
        keys.set(p.key,i);seats.push({name:nickname,online:true})
      }
      key=p.key
      const old=links.get(i)
      seats[i].online=true
      links.set(i,conn)
      old?.close()
      publish()
    })
  }
  publish()
  return {dispatch,attach,close(){closed=true;clearTimeout(timer);links.forEach(c=>c.close())}}
}
let loading
async function peerLib(){
  if(window.Peer)return window.Peer
  if(!loading)loading=(async()=>{
    for(const src of ['https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js','https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js']){
      await new Promise(resolve=>{
        const s=document.createElement('script')
        s.src=src;s.onload=s.onerror=resolve
        document.head.append(s)
        setTimeout(resolve,6000)
      })
      if(window.Peer)return window.Peer
    }
    loading=null;throw Error('无法载入联机组件，请检查网络或选择单人练习')
  })()
  return loading
}
export const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)))
export const code=()=>random(6).map(x=>alphabet[x%32]).join('')
export function connect({room,kind,name,render,fail,note,practice}){
  let peer,guest,host,ended=false,ready=false
  const id='night-table-v1-'+room
  const timeout=setTimeout(()=>error('连接超时，请检查房间码、网络和房主在线状态'),22000)
  function close(){
    if(ended)return
    ended=true;clearTimeout(timeout)
    host?.close();peer?.destroy()
  }
  function error(msg){
    if(ended)return
    close();fail(msg)
  }
  function show(p){
    if(ended)return
    clearTimeout(timeout);ready=true;render(p)
  }
  if(practice){
    host=table(kind,name,show)
    host.dispatch(0,{cmd:'bot'});host.dispatch(0,{cmd:'start'})
  }else peerLib().then(Peer=>{
    if(ended)return
    peer=new Peer(kind?id:undefined,{secure:true})
    peer.on('error',e=>{
      if(ended)return
      if(ready&&!peer.destroyed){note('网络不稳定，正在尝试恢复连接');return}
      error(e.type==='peer-unavailable'?'未找到房间，请确认房间码和房主在线状态':'联机失败，请检查网络后重试')
    })
    peer.on('disconnected',()=>{
      if(ended)return
      if(!ready||peer.destroyed)return error('联机服务已断开，请重试')
      setTimeout(()=>{if(!ended&&peer.disconnected&&!peer.destroyed)peer.reconnect()},1800)
    })
    peer.on('connection',c=>host?host.attach(c):c.close())
    peer.on('open',()=>{
      if(ended||host||guest)return
      if(kind){host=table(kind,name,show);return}
      const path='nt-seat-'+room+'-'+name
      const key=sessionStorage.getItem(path)||random(16).map(x=>x.toString(16).padStart(2,'0')).join('')
      sessionStorage.setItem(path,key)
      guest=peer.connect(id,{reliable:true,serialization:'json'})
      guest.on('open',()=>guest.send({key,name}))
      guest.on('data',p=>p?.error?error(p.error):show(p))
      guest.on('error',()=>error('连接中断，请使用原昵称重新加入'))
      guest.on('close',()=>error('房主离线或连接已断开，请重新加入'))
    })
  }).catch(e=>error(e.message))
  return {close,send(p){
    if(host)host.dispatch(0,p)
    else if(guest?.open)guest.send(p)
  }}
}
