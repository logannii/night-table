import { DurableObject } from 'cloudflare:workers'
import {create,find,join,leave,expired,packet,apply,schedule,tick} from './session.js'
import {games} from './engine.js'

export default {
  fetch(request,env){
    const {pathname}=new URL(request.url)
    if(pathname==='/health')return Response.json({service:'night-table',protocol:2})
    if(request.headers.get('Origin')!=='https://logannii.github.io')return new Response('Forbidden',{status:403})
    if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket'||!/^\/v2\/[A-HJ-NP-Z2-9]{6}$/.test(pathname))return new Response('Not found',{status:404})
    return env.ROOMS.getByName(pathname).fetch(request)
  }
}
const send=(ws,obj)=>{try{ws.send(JSON.stringify(obj))}catch{}}
function stop(ws,error){
  if(error)send(ws,{error})
  try{ws.close(1000,'closed')}catch{}
}
export class GameRoom extends DurableObject {
  constructor(ctx,env){
    super(ctx,env)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'))
    ctx.blockConcurrencyWhile(async()=>{
      this.room=await ctx.storage.get('room')
      this.plan=await ctx.storage.get('plan')
      if(this.room){
        const keys=new Set(this.connections().map(([,a])=>a.key))
        let changed=false
        for(const s of this.room.seats)if(!s.bot&&s.online&&!keys.has(s.key)){
          leave(this.room,s.key,Date.now());changed=true
        }
        if(changed)await this.save(Date.now())
      }
    })
  }
  connections(){
    return this.ctx.getWebSockets().map(ws=>[ws,ws.deserializeAttachment()||{}])
  }
  async fetch(){
    if(this.ctx.getWebSockets().length>=16)return new Response('Full',{status:429})
    const [client,server]=Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(server)
    const until=Date.now()+15000
    server.serializeAttachment({until})
    const alarm=await this.ctx.storage.getAlarm()
    if(!alarm||alarm>until)await this.ctx.storage.setAlarm(until)
    return new Response(null,{status:101,webSocket:client})
  }
  async save(now){
    const r=this.room
    this.plan=schedule(r,now)
    let at=this.plan?.at??Infinity
    const clients=this.connections()
    for(const [,a] of clients)if(a.until)at=Math.min(at,a.until)
    const st=this.ctx.storage
    await Promise.all([st.put({room:r,plan:this.plan}),Number.isFinite(at)?st.setAlarm(at):st.deleteAlarm()])
    for(const [ws,a] of clients){
      if(!a.key)continue
      const id=find(r,a.key)
      if(id<0){ws.serializeAttachment({});stop(ws,'已离开房间')}
      else if(r.seats[id].online)send(ws,packet(r,id,now))
    }
  }
  async webSocketMessage(ws,message){
    if(typeof message!=='string'||message.length>2048)return stop(ws,'加入信息无效')
    let p
    try{p=JSON.parse(message)}catch{return stop(ws,'加入信息无效')}
    if(!p||typeof p!=='object')return
    const now=Date.now(),a=ws.deserializeAttachment()
    if(this.room&&expired(this.room,now))await this.purge()
    if(a?.until){
      if(a.until<=now)return stop(ws,'连接超时')
      const r=this.room
      if(p.kind&&r&&find(r,p.key)<0)return stop(ws,'房间码冲突，请重试')
      if(!r&&!(typeof p.kind==='string'&&Object.hasOwn(games,p.kind)))return stop(ws,'未找到房间或房间已过期')
      const target=r||create(p.kind)
      const error=join(target,p.key,p.name,now)
      if(error)return stop(ws,error)
      this.room=target
      for(const [other,b] of this.connections())if(other!==ws&&b.key===p.key){
        other.serializeAttachment({});stop(other,'此座位已在其他页面打开')
      }
      ws.serializeAttachment({key:p.key})
      return this.save(now)
    }
    if(!a?.key||!this.room)return stop(ws)
    if(p.cmd==='leave'){await this.disconnect(ws);return stop(ws)}
    if(apply(this.room,a.key,p,now))await this.save(now)
    else{
      const id=find(this.room,a.key)
      if(id>=0)send(ws,packet(this.room,id,now))
    }
  }
  async disconnect(ws){
    const a=ws.deserializeAttachment()
    if(!a?.key)return
    ws.serializeAttachment({})
    const now=Date.now()
    if(this.room&&leave(this.room,a.key,now))await this.save(now)
  }
  async webSocketClose(ws){await this.disconnect(ws);stop(ws)}
  async webSocketError(ws){await this.disconnect(ws);stop(ws)}
  async purge(){
    this.room=null;this.plan=null
    await this.ctx.storage.deleteAll()
  }
  async alarm(){
    const now=Date.now()
    for(const [ws,a] of this.connections())if(a.until<=now){ws.serializeAttachment({});stop(ws)}
    if(!this.room){
      const at=Math.min(...this.connections().map(([,a])=>a.until||Infinity))
      if(Number.isFinite(at))await this.ctx.storage.setAlarm(at)
      return
    }
    if(expired(this.room,now))return this.purge()
    tick(this.room,this.plan,now)
    await this.save(now)
  }
}
