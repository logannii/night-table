// Pure game logic shared by the room server and local practice.
export const games = {
  scope: {title:'暗牌狙击',en:'Blind Shot',max:6,time:'10–15',tag:'心理博弈',intro:'读懂对手的明牌，在摊牌前狙击他的牌型。',rules:[
    '每人 36 分，共 6 轮。每轮从四套 1–9 中发两张公共牌，每人一明一暗。四张中自动取最强三张。',
    '强度从高到低为三条、顺子、对子、散牌。相同牌型比点数，对子先比对再比单张。顺子不能首尾相连。',
    '先翻一张公共牌，首轮下注后翻第二张。两轮下注结束后，可额外花 1 分，猜一位对手的最强牌型。猜中就让对方失去本轮争夺奖池的资格。猜错只损失这 1 分，狙击费不进奖池。',
    '未被击中的最强者赢得全部投入。若全员被击中，则按原牌力决胜。平手均分，六轮后总分最高者胜。']},
  sum: {title:'双峰算局',en:'Split Summit',max:6,time:'10–15',tag:'数字策略',intro:'用三张数字牌凑出目标数，猜猜哪边竞争更小。',rules:[
    '共 5 轮。每轮每人随机获得四张 1–9 数字牌，桌上公布一低一高两个目标。',
    '选择一个目标，依次点选三张不同的牌与两个运算符。按从左到右的顺序计算，可以出现负数或小数，不能修改已提交的选择。',
    '每人 30 分。首轮下注后揭晓第四张手牌。两轮下注结束后提交算式。两个目标各分一半奖池，距离最近者平分。若一边无人选择，另一边独享奖池。五轮后总分最高者胜。']},
  mill:{title:'九子棋',en:"Nine Men’s Morris",max:2,time:'15–25',tag:'连线对弈',intro:'三子连线就能吃子，留一条路给下一步。',rules:[
    '九子棋采用先赢两局制。每局可选先手，白方先行。每手 90 秒，含吃子时间，超时判本局负。',
    '白方先行，各有九枚棋子。轮流点空位落子，双方全部落完后，每次沿线移动一子到相邻空位。只剩三子时可以飞到任意空位。',
    '沿一条直线连成三子，就可以移除对方一子。优先吃未连线的棋子，若全部连线则任选。一次成两条线也只吃一子。',
    '对手可用棋子少于三枚或无路可走即胜。一方仅剩三子且双方子数不同，连续超过十手未吃子则子少者负。其他情况同一局面与行棋方出现三次或满 200 手判和，和局重赛。']},
  tiger:{title:'虎羊棋',en:'Bagh Chal',max:2,time:'10–20',tag:'围堵追捕',intro:'四虎逐猎，二十羊围堵。谁能封住最后一条路？',rules:[
    '两盘同时进行，每人分别扮演羊和虎。先在 A 盘依次走羊、虎各一步，再切到 B 盘，依此交替。任一盘获胜即赢得整场。每手 90 秒，超时判负。',
    '羊方先行，每次放一只羊，放完二十只后可沿线移动一格。四只虎从四角出发。',
    '虎每次沿线移动一格，或直线跳过一只相邻的羊，落到羊后面的空位并吃掉它。每回合最多吃一只。',
    '虎吃到五只羊获胜，羊困住全部老虎获胜。无路可走的一方判负。同一局面和行棋方出现三次，或行棋满 200 手则和棋。']}
}
for(const k of ['scope','sum'])games[k].rules.unshift('每手先付 1 分底注。依次过牌或跟注、加 1 分或弃牌。每轮最多加注两次，每手两轮。若只剩一人，直接赢得奖池。')
const seq=n=>Array.from({length:n},(_,i)=>i)
const rand=n=>Math.floor(Math.random()*n)
const pick=a=>a[rand(a.length)]
export const types=['散牌','对子','顺子','三条']
export function strength(four){
  return Math.max(...four.map((_,skip)=>{
    const [a,b,c]=four.filter((_,i)=>i!==skip).sort((a,b)=>b-a)
    if(a===c) return 3000+a
    if(a===b+1&&b===c+1) return 2000+a
    if(a===b||b===c) return 1000+10*b+(a===b?c:a)
    return 100*a+10*b+c
  }))
}
export const calc=(a,op,b)=>({'+':a+b,'−':a-b,'×':a*b,'÷':a/b})[op]
export const ops=['+','−','×','÷']
export function result(cards,{order,signs}){
  let [a,b,c]=order.map(i=>cards[i])
  return calc(calc(a,signs[0],b),signs[1],c)
}
// Two short betting streets. One point ante plus at most two raises per street.
export function available(g){
  return g.folded.flatMap((f,i)=>f?[]:[i])
}
function street(g,n){
  g.phase=n
  g.cap=Math.max(...g.stakes)+2
  g.pending=available(g)
  g.turn=g.pending.find(i=>i>=(g.round-1)%g.points.length)??g.pending[0]
}
function wager(g,i,m){
  if(g.turn!==i||!['call','raise','fold'].includes(m.action))return false
  const high=Math.max(...g.stakes)
  if(m.action==='raise'&&high>=g.cap)return false
  if(m.action==='fold')g.folded[i]=true
  else g.stakes[i]=high+Number(m.action==='raise')
  g.log.push({id:i,action:m.action,total:g.stakes[i],phase:g.phase})
  g.pending=(m.action==='raise'?available(g):g.pending).filter(j=>j!==i)
  if(available(g).length===1)settle(g,true)
  else if(g.pending.length)g.turn=g.pending.find(j=>j>i)??g.pending[0]
  else if(g.phase===1)street(g,2)
  else {g.phase=3;g.turn=null}
  return true
}
function deal(g){
  g.round++
  g.moves=g.points.map(()=>null)
  g.status='play'
  delete g.report
  g.stakes=g.points.map(()=>1)
  g.folded=g.points.map(()=>false)
  g.log=[]
  street(g,1)
  if(g.kind==='scope'){
    const deck=seq(36).map(i=>i%9+1)
    const draw=()=>deck.splice(rand(deck.length),1)[0]
    g.public=[draw(),draw()]
    g.cards=g.points.map(()=>[draw(),draw()])
  }else{
    g.public=[3+rand(7),16+rand(15)]
    g.cards=g.points.map(()=>seq(4).map(()=>rand(9)+1))
  }
}
function settle(g,walk=false){
  const {moves,cards,points}=g
  const share=(ids,amount,ratings)=>{
    const best=Math.max(...ids.map(i=>ratings[i]))
    const winners=ids.filter(i=>ratings[i]===best)
    for(const i of winners) points[i]+=amount/winners.length
    return winners
  }
  const before=points.slice(), ids=available(g)
  const pot=g.stakes.reduce((a,b)=>a+b,0)
  g.stakes.forEach((amount,i)=>points[i]-=amount)
  if(walk){
    points[ids[0]]+=pot
    g.report={pot,walk:true,winners:ids}
  }else if(g.kind==='scope'){
    const ratings=cards.map(c=>strength([...c,...g.public]))
    const ranks=ratings.map((x,i)=>g.folded[i]?null:Math.floor(x/1000))
    const shots=moves.map(m=>!!m&&m.target!==-1&&ranks[m.target]===m.guess)
    const alive=ids.filter(i=>!moves.some((m,j)=>shots[j]&&m.target===i))
    for(const i of ids)if(moves[i].target!==-1)points[i]--
    const winners=share(alive.length?alive:ids,pot,ratings)
    g.report={pot,ranks,shots,winners,reset:!alive.length}
  }else{
    const values=moves.map((m,i)=>m?result(cards[i],m):null)
    const lanes=[0,1].map(l=>ids.filter(i=>moves[i].lane===l))
    const winners=lanes.map((group,l)=>group.length?share(group,lanes[1-l].length?pot/2:pot,
      values.map(v=>-Math.round(Math.abs(v-g.public[l])*1e8))):[])
    g.report={pot,values,winners}
  }
  g.turn=null
  g.report.change=points.map((p,i)=>p-before[i])
  g.status=g.round===g.limit?'end':'reveal'
  // Folding removes a seat from this pot only. Every seat is ranked for the match.
  if(g.status==='end'){
    const top=Math.max(...points)
    g.winners=seq(points.length).filter(i=>top-points[i]<1e-7)
  }
}
// Graphs for both traditional boards. Coordinates in a 0..6 square.
const ring=[[0,0],[3,0],[6,0],[6,3],[6,6],[3,6],[0,6],[0,3]]
const mills=[0,8,16].flatMap(k=>[0,2,4,6].map(i=>[k+i,k+i+1,k+(i+2)%8]))
for(let i=1;i<8;i+=2) mills.push([i,i+8,i+16])
export const boards={
  mill:{xy:[0,1,2].flatMap(r=>ring.map(p=>p.map(v=>v===3?3:v===0?r:6-r))),
    edges:mills.flatMap(([a,b,c])=>[[a,b],[b,c]])},
  tiger:{xy:seq(25).map(i=>[(i%5)*1.5,Math.floor(i/5)*1.5]),edges:[]}
}
for(let i=0;i<25;i++){
  const e=boards.tiger.edges
  if(i%5!==4)e.push([i,i+1])
  if(i<20){
    e.push([i,i+5])
    if(i%2===0){
      if(i%5!==4)e.push([i,i+6])
      if(i%5!==0)e.push([i,i+4])
    }
  }
}
for(const b of Object.values(boards)) b.links=b.xy.map((_,i)=>b.edges.filter(e=>e.includes(i)).map(([x,y])=>i===x?y:x))
const line=(b,i)=>mills.some(m=>m.includes(i)&&m.every(j=>b[j]===b[i]))
export function legal(g){
  const {board:b,turn:t,stock,kind}=g
  if(!b||g.status!=='play')return []
  const places=seq(b.length),empty=places.filter(i=>!b[i])
  if(g.remove){
    const enemy=places.filter(i=>b[i]===2-t)
    const free=enemy.filter(i=>!line(b,i))
    return (free.length?free:enemy).map(to=>({to}))
  }
  if(stock[t])return empty.map(to=>({to}))
  const own=places.filter(i=>b[i]===t+1)
  const {links,xy}=boards[kind]
  return own.flatMap(from=>{
    const steps=kind==='mill'&&own.length===3?empty:links[from]
    const actions=steps.filter(i=>!b[i]).map(to=>({from,to}))
    if(kind==='tiger'&&t===1){
      for(const over of steps.filter(i=>b[i]===1)){
        const to=links[over].find(i=>!b[i]&&xy[i].every((x,j)=>x===2*xy[over][j]-xy[from][j]))
        if(to!==undefined)actions.push({from,to,over})
      }
    }
    return actions
  })
}
const position=g=>[g.turn,...g.stock,...g.board].join(',')
function moveBoard(g,i,m){
  if(i!==g.turn)return false
  const a=legal(g).find(x=>x.to===m.to&&x.from===m.from)
  if(!a)return false
  const b=g.board
  if(g.remove){
    b[a.to]=0;g.remove=false;g.caught[i]++
    g.last.capture=a.to
  }else{
    if(a.from===undefined)g.stock[i]--
    else b[a.from]=0
    if(a.over!==undefined){b[a.over]=0;g.caught[i]++}
    b[a.to]=i+1
    g.last=a
    if(g.kind==='mill'&&line(b,a.to)&&b.includes(2-i)){g.remove=true;return true}
  }
  g.turn=1-i;g.ply++
  const key=position(g)
  g.history[key]=(g.history[key]||0)+1
  if(g.caught[i]>=(g.kind==='mill'?7:5)||!legal(g).length)g.winners=[i]
  else if(g.history[key]>=3||g.ply>=200)g.winners=[]
  if(g.winners)g.status='end'
  return true
}
export function start(kind,n){
  if(!Object.hasOwn(games,kind)||n<2||n>games[kind].max)throw Error('Invalid game')
  const g={kind,status:'play'}
  if(boards[kind]){
    const tiger=kind==='tiger'
    Object.assign(g,{board:boards[kind].xy.map((_,i)=>tiger&&[0,4,20,24].includes(i)?2:0),
      turn:0,stock:tiger?[20,0]:[9,9],caught:[0,0],ply:0,history:{}})
    g.history[position(g)]=1
  }else{
    Object.assign(g,{round:0,limit:kind==='scope'?6:5,points:seq(n).map(()=>kind==='scope'?36:30)})
    deal(g)
  }
  return g
}
export function act(g,i,m){
  if(!m||typeof m!=='object'||g.status!=='play')return false
  if(g.board)return moveBoard(g,i,m)
  if(g.moves[i]!==null||g.folded[i])return false
  if(g.phase!==3)return wager(g,i,m)
  const {target,guess,lane,order,signs}=m
  if(g.kind==='scope'){
    if(g.folded[target]||!Number.isInteger(target)||target< -1||target>=g.moves.length||target===i||
      (target!==-1&&![0,1,2,3].includes(guess)))return false
    g.moves[i]={target,guess:target===-1?null:guess}
  }else{
    if(![0,1].includes(lane)||!Array.isArray(order)||order.length!==3||new Set(order).size!==3||
      !order.every(j=>[0,1,2,3].includes(j))||!Array.isArray(signs)||signs.length!==2||!signs.every(s=>ops.includes(s)))return false
    g.moves[i]={lane,order,signs}
  }
  if(available(g).every(j=>g.moves[j]))settle(g)
  return true
}
export function next(g){
  if(g.status!=='reveal')return false
  deal(g);return true
}
export function view(g,i){
  if(!g)return null
  const {history,...rest}=g
  if(g.board)return rest
  const showdown=g.status!=='play'&&!g.report.walk
  const scope=g.kind==='scope'
  return {...rest,public:scope&&g.phase===1?[g.public[0],null]:g.public,
    cards:g.cards.map((c,j)=>{
      if(i===j||showdown&&!g.folded[j])return !scope&&g.phase===1?c.slice(0,3):c
      return scope?[c[0],null]:[]
    }),
    moves:g.moves.map((m,j)=>i===j||showdown?m:!!m)}
}
export function bot(g,i){
  if(g.board){
    const moves=legal(g)
    if(g.kind==='tiger')return moves.find(m=>m.over!==undefined)||pick(moves)
    if(g.remove)return pick(moves)
    const scores=moves.map(({from,to})=>{
      const b=g.board.slice()
      if(from!==undefined)b[from]=0
      b[to]=i+1
      if(line(b,to))return 10
      b[to]=2-i
      return line(b,to)?6:boards.mill.links[to].length+Math.random()
    })
    return moves[scores.indexOf(Math.max(...scores))]
  }
  if(g.phase!==3){
    const high=Math.max(...g.stakes)
    return {action:high>g.stakes[i]&&Math.random()<.12?'fold':high<g.cap&&Math.random()<.22?'raise':'call'}
  }
  const c=g.cards[i]
  if(g.kind==='scope'){
    const target=pick(available(g).filter(j=>j!==i))
    const guesses=seq(9).map(x=>Math.floor(strength([...g.public,g.cards[target][0],x+1])/1000))
    return {target:Math.random()<.65?target:-1,guess:pick(guesses)}
  }
  const lane=rand(2)
  let best,err=Infinity
  for(let k=0;k<50;k++){
    const a=[0,1,2,3]
    const m={lane,order:[0,1,2].map(()=>a.splice(rand(a.length),1)[0]),signs:[pick(ops),pick(ops)]}
    const d=Math.abs(result(c,m)-g.public[lane])
    if(d<err){err=d;best=m}
  }
  return best
}
