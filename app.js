import {boards,legal,types as zhTypes,ops,strength,result} from './engine.js'
import {cover} from './art.js'
import {connect,code,alphabet} from './room.js'
const $=q=>document.querySelector(q), app=$('#app'),box=$('#box')
import {en,t,catalogue,toggle} from './language.js'
let games,types
function language(){
  games=catalogue()
  types=en?['High card','Pair','Straight','Three of a kind']:zhTypes
  document.documentElement.lang=en?'en':'zh-CN'
  document.title=en?'Night Table · Online board games':'夜局 · Night Table'
  $('.brand').setAttribute('aria-label',en?'Night Table home':'夜局首页')
  $('.brand').lastElementChild.textContent=en?'Night Table':'NIGHT TABLE'
}
language()
const langButton=()=>btn('lang',en?'中文':'EN','plain language')
const icons={
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  join:'M14 3h6v18h-6M3 12h13m-5-5 5 5-5 5',
  arrow:'M4 12h16m-6-6 6 6-6 6',
  people:'M14 20v-2a6 5 0 0 0-12 0v2M8 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 1 0 0 7M16 4a3.3 3.3 0 0 1 0 6.4M17 14q5 1 5 6',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2',
  copy:'M8 8h12v13H8zM4 16V3h11',
  close:'M5 5l14 14M5 19 19 5',plus:'M12 5v14M5 12h14',back:'M20 12H4l6-6m-6 6 6 6',
  check:'M4 12l5 5L20 6',play:'M7 4v16l12-8Z'
}
const icon=k=>`<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt=n=>Number(n.toFixed(2))
const btn=(a,t,cls='',off=false)=>`<button type="button" data-do="${a}" class="${cls}" ${off?'disabled':''}>${t}</button>`
let S,link,room='',practice=false,filter=0,D={},from,toastTimer
const note=message=>{clearTimeout(toastTimer);$('#toast').textContent=t(message);toastTimer=setTimeout(()=>$('#toast').textContent='',3600)}
function modal(body){
  box.innerHTML=`<button class="plain close" data-do="close" aria-label="${t('关闭')}">${icon('close')}</button>`+body
  if(!box.open)box.showModal()
}
function nameOf(i){return S.seats[i].bot?(en?'Bot ':'陪练 ')+i:esc(S.seats[i].name)}
const names=ids=>ids.map(nameOf).join((en?', ':'、'))
const count=g=>g.max===2?t('2 人'):t('2–6 人')
const info=g=>`<div class="meta row">${icon('people')}${count(g)}<i></i>${icon('clock')}${g.time} ${t('分钟')}</div>`
function languageSwitch(){
  toggle();language();S?draw():home()
}
function home(){
  $('#nav').innerHTML=langButton()+btn('help',icon('book')+t('开局指南'),'plain help')+btn('join',icon('join')+t('加入房间'),'dark')
  app.innerHTML=`<div class="intro row spread"><div><h1>${t('今晚玩什么')}<span>${t('？')}</span></h1><p>${t('选一款桌游，邀请朋友加入，或先和电脑练一局。')}</p></div>
  <div class="filters row">${[t('全部游戏'),t('双人对弈'),t('多人派对')].map((t,i)=>btn('filter:'+i,t,filter===i?'active':'plain')).join('')}</div></div>
  <section class="shelf">${Object.entries(games).map(([k,g],i)=>filter&&g.max!==(filter===1?2:6)?'':`
  <article><button class="art" data-do="rules:${k}" aria-label="${en?'Rules for '+g.title:'查看'+g.title+t('规则')}">${cover(k)}</button>
  <div class="details"><div class="row spread"><small>${g.en}</small><span class="tag ${k}">${g.tag}</span></div>
  <h2>${g.title}</h2>${info(g)}<p>${g.intro}</p>
  <div class="row actions">${btn('new:'+k,t('创建房间 ')+icon('arrow'),'dark grow')}${btn('rules:'+k,t('规则'),'outline')}</div></div></article>`).join('')}</section>
  <footer class="row spread"><span>${en?'NIGHT TABLE':'夜局 &nbsp; / &nbsp; NIGHT TABLE'}</span><span>${t('免注册 · 好友房间 · 仅虚拟积分')}</span></footer>`
}
function rules(k){
  const g=games[k]
  modal(`<small>${g.en}</small><h2>${g.title}</h2>${info(g)}<ol>${g.rules.map(r=>`<li>${r}</li>`).join('')}</ol>`+(S?btn('close',t('知道了'),'dark wide'):`<div class="row">${btn('practice:'+k,t('单人练习'),'outline')}${btn('new:'+k,t('创建房间'),'dark grow')}</div>`))
}
function join(k='',invite='',error=''){
  const g=games[k]
  modal(`<small>${g?g.en:'NIGHT TABLE'}</small><h2>${g?(en?'Create room · '+g.title:g.title+' · 创建房间'):t('加入房间')}</h2>
  ${langButton()}<form id="entry" data-kind="${k}">
  <label>${t('昵称')}<input name="nick" required maxlength="12" autocomplete="off" placeholder="${t('朋友怎么称呼你？')}" value="${esc(localStorage.getItem('nt-name')||'')}"></label>
  ${g?info(g):`<label>${t('房间码')}<input name="room" placeholder="${t('6 位房间码')}" maxlength="6" required autocapitalize="characters" autocomplete="off" value="${esc(invite)}"></label>`}
  <p class="muted">${g?t('开房后分享链接或房间码。房主请保持页面开启。'):t('输入好友给你的房间码。断线后请在原标签页用相同昵称重进。')}</p>
  <div class="warn" role="alert">${esc(t(error))}</div>
  <button class="dark wide">${g?t('创建房间'):t('加入房间')} ${icon('arrow')}</button></form>
  ${g?btn('practice:'+k,icon('play')+t('单人练习'),'plain wide'):''}`)
  box.querySelector('input').focus()
}
box.onsubmit=e=>{
  e.preventDefault()
  const a=e.target,data=new FormData(a),k=a.dataset.kind,name=data.get('nick').trim(),r=data.get('room')?.toUpperCase().trim()
  if(!name||!k&&(r.length!==6||[...r].some(c=>!alphabet.includes(c)))){
    $('.warn').textContent=!name?t('请输入昵称'):t('房间码为六位字母或数字，不含 I、O、0、1');return
  }
  localStorage.setItem('nt-name',name);openRoom(k,name,r)
}
function clear(){
  link?.close();link=null;S=null;room='';practice=false;box.close()
  history.replaceState(null,'',location.pathname)
  home()
}
function openRoom(kind,name,r,solo=false){
  practice=solo;room=r||code()
  if(!solo)modal(`<h2>${kind?t('正在创建房间…'):t('正在加入房间…')}</h2><p>${t('正在连接联机服务')}</p>${btn('cancel',t('取消'),'outline')}`)
  link=connect({room,kind,name,practice,render,note,fail:message=>{clear();join(kind,r,message)}})
}
box.oncancel=e=>{if(!S&&link){e.preventDefault();clear()}}
const url=()=>location.origin+location.pathname+'#'+room
function render(packet){
  if(!packet||!Object.hasOwn(games,packet.kind)||!Array.isArray(packet.seats))return
  const old=S?.game,g=packet.game
  if(!S){
    box.close()
    if(!practice&&packet.id!==0)history.replaceState(null,'','#'+room)
  }
  if(!g||g.round!==old?.round||old?.status!==g.status||g.ply!==old?.ply||g.remove!==old?.remove){
    D={bet:1,target:-1,guess:1,lane:0,order:[],signs:[]};from=undefined
  }
  S=packet
  draw()
}
function draw(){
  const {game:g,id,kind,seats}=S,meta=games[kind],owner=id===0
  const offline=seats.some(s=>!s.online)
  $('#nav').innerHTML=langButton()+btn('rules:'+kind,icon('book')+t('规则'),'plain')+btn('exit',practice?t('结束练习'):t('离开房间'),'outline')
  const bar=`<div class="roomtitle row spread"><div><small>${meta.en}</small><h2>${meta.title}</h2></div>
    ${practice?'<b>'+t('单人练习')+'</b>':`<div class="row invite">${btn('copycode',t('房间码')+' <strong>'+room+'</strong> '+icon('copy'),'plain')}${btn('copy',t('复制邀请链接'),'outline')}</div>`}</div>`
  const players=`<aside><div class="row spread"><h3>${t('玩家')} · ${seats.length}/${meta.max}</h3>${g?.points?'<small>'+t('积分')+'</small>':''}</div>${seats.map((s,i)=>`
    <div class="player row"><span class="avatar a${i}">${g?.board?(kind==='mill'?[t('白'),t('黑')]:[t('羊'),t('虎')])[i]:i+1}</span>
    <div class="grow"><b>${nameOf(i)}${i===id?t('（你）'):''}</b><div class="caption">${i===0&&!practice?t('房主 · '):''}${!s.online?t('离线'):g?.status==='play'?(g.board?(g.turn===i?t('行棋中'):t('等待')):(g.moves[i]?t('已提交'):t('思考中'))):s.bot?t('电脑'):t('在线')}</div></div>
    ${g?.points?`<strong>${fmt(g.points[i])}</strong>`:!g&&owner&&i?btn('remove:'+i,t('移除'),'plain'):''}</div>`).join('')}
    ${owner&&!g?btn('bot',icon('plus')+t('添加陪练'),'outline wide',seats.length===meta.max):''}
    ${g?.board?`<p>${kind==='mill'?t('剩余待放 · 白 ')+g.stock[0]+t(' / 黑 ')+g.stock[1]:t('待放羊 ')+g.stock[0]+t(' · 虎已捕获 ')+g.caught[1]+' / 5'}</p>`:''}
    ${owner&&g&&!practice?btn('reset',t('返回候场室'),'plain wide'):''}</aside>`
  const waiting=`<div class="lobby">${cover(kind)}<h2>${owner?t('邀请朋友入座'):t('等待房主开局')}</h2>
    <p>${owner?t('分享房间码或链接，至少两人即可开始。'):t('开局后会自动进入游戏。')}</p>
    ${owner?btn('start',t('开始游戏 ')+icon('arrow'),'dark',seats.length<2||offline):btn('rules:'+kind,t('先看规则'),'outline')}
    <p class="muted">${t('房主关闭或刷新页面后，房间将解散。')}</p></div>`
  const end=g?.status==='end'?`<div class="win">${g.winners.length?names(g.winners)+t(' 获胜'):t('本局和棋')} ${owner?btn('again',t('再来一局'),'dark',offline):t('等待房主重新开局')}</div>`:''
  app.innerHTML=bar+`<div class="table"><section class="panel">${offline?'<p class="warn">' +t('有玩家离线，等待重连。房主也可以返回候场室重新组局。')+'</p>':''}${end}${!g?waiting:g.board?board(g):cards(g)}</section>${players}</div>`
}
function board(g){
  const {xy,edges}=boards[g.kind],moves=legal(g),mine=g.turn===S.id&&g.status==='play'
  const prompt=g.remove?t('选择要吃掉的棋子'):g.stock[g.turn]?t('点击空位落子'):from===undefined?t('选择自己的棋子'):t('选择高亮位置移动')
  const pos=x=>8+x*14
  return `<h3 class="center">${en?'Move':'第'} ${g.ply+(g.status==='end'?0:1)}${en?'':' 手'} · ${g.status==='end'?t('已结束'):mine?t('轮到你，')+prompt:t('等待 ')+nameOf(g.turn)+t(' 行棋')}</h3>
  <div class="board"><svg viewBox="0 0 100 100">${edges.map(([a,b])=>`<line x1="${pos(xy[a][0])}" y1="${pos(xy[a][1])}" x2="${pos(xy[b][0])}" y2="${pos(xy[b][1])}" stroke="#966338" stroke-width=".65"/>`).join('')}</svg>
  ${xy.map(([x,y],i)=>{
    const hit=mine&&moves.some(m=>m.from===from&&m.to===i)
    const can=mine&&moves.some(m=>m.from===i)
    return `<button aria-label="${t('位置')} ${i+1}" style="left:${pos(x)}%;top:${pos(y)}%" class="piece p${g.board[i]} ${hit?'hit':''} ${from===i?'picked':''} ${g.last?.to===i?'last':''}" data-do="place:${i}" ${can||hit?'':'disabled'}>${g.kind==='tiger'?['',t('羊'),t('虎')][g.board[i]]:''}</button>`
  }).join('')}</div>`
}
const card=(v,dark=false)=>`<span class="card ${dark?'reverse':''}">${v??'?'}</span>`
const select=(key,n,v,label)=>btn(key+':'+n,label,n===v?'chosen':'outline')
function equation(c,m){
  const [a,b,d]=m.order.map(i=>c[i])
  return '('+a+' '+(m.signs[0]||'…')+' '+(b??'□')+') '+(m.signs[1]||'…')+' '+(d??'□')+(d===undefined?'':' = '+fmt(result(c,m)))
}
function cards(g){
  const i=S.id,c=g.cards[i],scope=g.kind==='scope',m=g.moves[i],r=g.report
  const heading=`<div class="row spread"><h3>${en?'Round':'第'} ${g.round} / ${g.limit}${en?'':' 轮'}</h3><small>${r?t('本轮结算'):g.moves.filter(Boolean).length+' / '+S.seats.length+t(' 已提交')}</small></div>`
  const desk=`<div class="felt"><div>${scope?t('公共牌'):t('本轮目标')}</div><div class="row">${g.public.map((v,l)=>scope?card(v):btn('lane:'+l,(l?t('高峰 '):t('低峰 '))+v,(m?.lane??D.lane)===l?'chosen':'ivory',!!m||!!r)).join('')}</div>
    ${scope?`<div class="hands">${g.cards.map(([up,down],j)=>`<div>${nameOf(j)}${i===j?t(' · 你'):''}<div class="row">${card(up)}${card(down,true)}</div>${r?types[r.ranks[j]]:j===i?types[Math.floor(strength([...g.public,up,down])/1000)]:''}</div>`).join('')}</div>`:''}</div>`
  if(r)return heading+desk+`<h3>${scope?t('奖池 ')+r.pot+t(' 分 · ')+(r.reset?t('全员被击中，按原牌力结算 · '):'')+names(r.winners)+t(' 赢得奖池'):r.winners.map((a,l)=>(l?t('高峰'):t('低峰'))+' · '+(names(a)||t('无人选择'))).join('　')}</h3>`+
    g.moves.map((v,j)=>`<div class="report row"><b>${nameOf(j)}</b><span class="grow">${scope?t('投 ')+v.bet+t(' 分 · ')+(v.target===-1?t('未狙击'):t('猜 ')+nameOf(v.target)+' '+types[v.guess]+(r.shots[j]?t('，命中'):t('，未中'))):g.public[v.lane]+t(' 分区 · ')+equation(g.cards[j],v)}</span><b>${r.change[j]>0?'+':''}${fmt(r.change[j])}</b></div>`).join('')+(g.status==='reveal'?i===0?btn('next',t('下一轮 ')+icon('arrow'),'dark wide'):'<p>' +t('等待房主进入下一轮')+'</p>':'')
  if(m)return heading+desk+`<p class="center">${t('已提交 ·')} ${scope?t('投入 ')+m.bet+t(' 分')+(m.target===-1?'':t('，猜 ')+nameOf(m.target)+' '+types[m.guess]):equation(c,m)}${t('，等待其他玩家')}</p>`
  if(scope)return heading+desk+`<div class="choices row">${t('投入')} ${[1,2,3].map(n=>select('bet',n,D.bet,n+t(' 分'))).join('')}</div>
    <div class="choices row">${t('狙击')} ${select('target',-1,D.target,t('不狙击'))}${S.seats.map((_,j)=>i===j?'':select('target',j,D.target,nameOf(j))).join('')}</div>
    ${D.target===-1?'':`<div class="choices row">${t('猜牌')} ${types.map((t,j)=>select('guess',j,D.guess,t)).join('')}</div>`}
    ${btn('lock',t('锁定选择 · 共投入 ')+(D.bet+Number(D.target!==-1))+t(' 分'),'dark wide')}`
  const number=D.order.length===D.signs.length
  return heading+desk+`<div class="math"><h3>${D.order.length?equation(c,D):t('先选目标，再点击数字和运算符')}</h3>
    <div class="row">${c.map((v,j)=>btn('number:'+j,v,'outline tile',!number||D.order.includes(j))).join('')}</div>
    <div class="row">${ops.map((v,j)=>btn('op:'+j,v,'outline tile',number||D.signs.length===2)).join('')}</div></div>
    <div class="row">${btn('undo',t('撤回'),'outline',!D.order.length)}${btn('lock',t('提交到')+(D.lane?t('高峰'):t('低峰'))+' '+g.public[D.lane],'dark grow',D.order.length!==3)}</div>`
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-do]')
  if(!b||b.disabled)return
  const [a,k]=b.dataset.do.split(':'),n=Number(k),g=S?.game
  if(a==='lang'){
    const form=$('#entry'),name=form?.elements.nick.value,r=form?.elements.room?.value
    languageSwitch()
    if(form){join(form.dataset.kind,r);$('#entry').elements.nick.value=name}
    return
  }
  if(a==='close'&&link&&!S)return clear()
  if(a==='home'&&!S)return home()
  if(a==='close')return box.close()
  if(a==='filter'){filter=n;return home()}
  if(a==='rules')return rules(k)
  if(a==='help')return modal(`<small>Night Table</small><h2>${t('开局指南')}</h2><ol>
    <li>${t('选一款游戏，点「创建房间」，输入昵称。想先熟悉玩法，也可以选「单人练习」。')}</li>
    <li>${t('把房间码或邀请链接发给朋友。朋友点「加入房间」入座，房主可以添加电脑陪练。')}</li>
    <li>${t('两人以上即可开始。房主负责切换轮次、再来一局或返回候场室。')}</li>
    </ol><p>${t('房间由房主浏览器托管，请只和信任的朋友玩。联机使用 PeerJS 和点对点连接，可能向其他玩家暴露网络地址。房主刷新或关闭页面就会解散房间。')}</p>${btn('close',t('知道了'),'dark wide')}`)
  if(a==='new')return join(k)
  if(a==='join')return join()
  if(a==='practice')return openRoom(k,localStorage.getItem('nt-name')||t('玩家'),'',true)
  if(a==='copy'||a==='copycode'){
    const v=a==='copy'?url():room
    try{await navigator.clipboard.writeText(v);note(a==='copy'?t('已复制邀请链接'):t('已复制房间码'))}
    catch{modal(`<h2>${t('请复制')}</h2><input readonly value="${esc(v)}">`);box.querySelector('input').select()}
    return
  }
  if(['home','exit','reset'].includes(a)){
    const reset=a==='reset'
    return modal(`<h2>${reset?t('返回候场室？'):practice?t('结束练习？'):S.id?t('离开房间？'):t('解散房间？')}</h2><p>${reset?t('本局进度会丢失，在线玩家将一起返回候场室。'):practice?t('本局进度将丢失。'):S.id?t('进行中的游戏将暂停，你可以用原昵称重新加入。'):t('房间内所有玩家将断开连接。')}</p>
    <div class="row">${btn('close',t('取消'),'outline')}${btn(reset?'confirmreset':'cancel',t('确认'),'dark grow')}</div>`)
  }
  if(a==='cancel'){link?.send({cmd:'leave'});return clear()}
  if(a==='confirmreset'){box.close();return link.send({cmd:'reset'})}
  if(['bot','remove','start','again','next'].includes(a))return link.send({cmd:a,index:n})
  if(a==='place'){
    if(legal(g).some(m=>m.from===n)){from=from===n?undefined:n;return draw()}
    return link.send({version:S.version,move:{from,to:n}})
  }
  if(['lane','bet','guess','target'].includes(a))D[a]=n
  if(a==='number')D.order.push(n)
  if(a==='op')D.signs.push(ops[n])
  if(a==='undo')(D.order.length>D.signs.length?D.order:D.signs).pop()
  if(a==='lock')return link.send({version:S.version,round:g.round,move:structuredClone(D)})
  draw()
})
home()
const invite=location.hash.slice(1).toUpperCase()
if(invite.length===6&&[...invite].every(x=>alphabet.includes(x)))join('',invite)
window.addEventListener('beforeunload',e=>{if(S?.id===0&&!practice){e.preventDefault();e.returnValue=''}})
