'use strict'
const $=id=>document.getElementById(id), sky=$('sky'), c=sky.getContext('2d')
const tau=Math.PI*2, rnd=Math.random
const suffixes=['','K','M','B','T','Qa','Qi','Sx','Sp','Oc','No','Dc']
function fmt(n,decimals=0){
 if(!Number.isFinite(n))return '—'
 if(n<0)return '-'+fmt(-n,decimals)
 if(n<1000)return decimals?n.toFixed(decimals):String(Math.floor(n))
 let tier=Math.floor(Number(n.toExponential().split('e')[1])/3)
 if(tier<suffixes.length){
 const scaled=Number((n/1000**tier).toFixed(2))
 if(scaled<1000)return scaled+suffixes[tier]
 if(tier+1<suffixes.length)return '1'+suffixes[tier+1]
 }
 return n.toExponential(2).replace('e+','e')
}
const key='deep-core-1', fresh=()=>({stage:1,cash:0,ore:0,bays:0,storage:0,piles:[],transit:[],drop:false,units:[1,0,0,0],tech:[0,0,0],cores:0,perks:{},auto:false,total:0})
let s=fresh(),real=null,tab=0,batch=1,paused=false,speed=1,zoom=1,x=0,y=0,tracking=false,ships=[],dust=[],income=0,rate=0
try{s=JSON.parse(localStorage.getItem(key))||s}catch{}

const colors=['#65efcb','#ffc165','#ff7798','#b991ff','#64cdff','#ff9045','#9cff71','#cb8cff']
const names=['Miner','Hauler','Laser rig','Nanite','Surveyor','Demolition','Support','Gravity']
const base=[5,35,350,32000,1100,1800,6500,18000],velocity=[1,1.8,1.3,1.65,1.6,1.1,1.4,1.2]
const cap=()=>Math.min(50000,10*2**s.bays),hold=()=>12+8*s.storage,flight=()=>7*1.1**s.tech[0]
const limits=['','5 miners','First asteroid cleared + hauler','First prestige + hauler','3 asteroids cleared','3 asteroids + hauler','6 asteroids cleared','7 asteroids cleared']
function available(i){return s.units[i]>0||[true,s.units[0]>=5,s.stage>=2&&s.units[1],s.cores&&s.units[1],s.stage>=4,s.stage>=4&&s.units[1],s.stage>=7,s.stage>=8][i]}
function defaults(){
 s={...fresh(),...s};while(s.units.length<8)s.units.push(0)
 while(cap()<count()&&cap()<50000)s.bays++
 if(!s.units[1])s.drop=false
}
let loose=0,active=0,working=0,mined=0,delivered=0,history=[],elapsed=0,backlog=0,extraction=0,collection=0,dirty=false,dropped=0,demand=0
// Distances are game units. All sites move together to preserve spacing.
const sites=[
 ['Kestrel','Stone',225,3.22,1,0,206],['Nyx','Copper',292,-.65,2,0,24],
 ['Vesta','Iron',355,.62,3,0,194],['Talos','Silver',510,2.15,5,1,220],
 ['Eos','Gold',650,-1.85,8,1,43],['Aster','Titanium',820,-.2,13,2,167],
 ['Calypso','Iridium',1040,2.9,21,3,273],['Orion','Platinum',1350,1.1,34,4,333],
 ['Helios','Exotic',1700,-1.1,60,5,100]]
const strategies=['Balanced','Nearest','Most valuable','Most efficient','Least remaining','Manual']
let bodies=[],selected=0,quantity=1,reroute=false
const count=()=>s.units.reduce((a,b)=>a+b),value=()=> (1+(s.perks.yield||0)*.2)*1.15**s.tech[2]*(1+.1*Math.log2(1+s.units[4]))
const drilling=()=>1.1**s.tech[1]*(1+.1*Math.log2(1+s.units[6]))
const unlocked=b=>b.tier<=s.range
// Name, hardness, minimum power, sale price, hue, saturation.
const minerals=[
 ['Stone',1,1,1,210,24],['Copper',3,2,3,22,81],['Iron',8,4,6,198,45],
 ['Silver',20,10,12,230,23],['Gold',50,25,24,45,94],['Titanium',150,75,48,155,63],
 ['Diamond',500,250,120,183,98],['Iridium',2000,1000,260,273,82],
 ['Platinum',10000,5000,600,330,64],['Exotic',100000,50000,1800,95,85]
]
const mixes=[
 [84,16],[52,39,9],[55,10,30,4,0,0,1],[21,16,23,33,5,0,2],
 [15,10,16,20,31,4,4],[10,9,10,10,16,35,8,2],
 [7,6,8,8,10,14,12,31,4],[5,4,6,8,10,10,10,14,30,3],[4,3,4,5,6,8,10,12,16,32]]
const powerPrices=[15,90,450,1800,6500,22000,80000,300000,1200000]
const power=()=>minerals[s.powerLevel][2]
const cycles=m=>Math.ceil(minerals[m][1]/power())
function mineralAt(b,i,j){
 // Deterministic patches survive reloads and change on respawn.
 let h=Math.imul((i>>1)+37,73856093)^Math.imul((j>>1)+13,19349663)^Math.imul(97*b.id+b.state.gen+1,83492791)
 h=Math.imul(h^(h>>>16),0x45d9f3b)
 let roll=((h^(h>>>16))>>>0)%100
 return mixes[b.id].findIndex(weight=>(roll-=weight)<0)
}
// Keep the compact terrain grid. Each cell contains 50 independently mined units.
const veinSize=50
function refreshSurface(b){
 b.outer=Math.max(...b.target)
 b.rim=[]
 for(let i=0;i<64;i++)if(b.target[i]>=0&&b.target[i]>=b.outer-1)b.rim.push(i)
}
function surfaceTarget(b,i,move=false){
 if(!move&&b.target[i]>=0&&b.target[i]>=b.outer-1)return i
 // Prefer nearby exposed faces so a miner sweeps around the rock.
 const direction=rnd()<.5?-1:1
 for(let offset=1;offset<=5;offset++){
 for(let sign of [direction,-direction]){
 let col=(i+sign*offset+64)%64
 if(b.target[col]>=0&&b.target[col]>=b.outer-1)return col
 }}
 return b.rim[Math.floor(rnd()*b.rim.length)]
}
function scanColumn(b,i){
 const st=b.state
 let j=st.depth[i]-1
 while(j>=0&&(st.removed[i][j]>=veinSize||minerals[b.grid[i][j]][2]>power()))j--
 b.target[i]=j
}
function survey(b){
 b.available=0;b.worth=0;b.work=0;b.counts=minerals.map(()=>0)
 for(let i=0;i<64;i++){
 for(let j=0;j<b.state.depth[i];j++)if(b.state.removed[i][j]<veinSize){
 let m=b.grid[i][j],n=veinSize-b.state.removed[i][j];b.counts[m]+=n
 if(minerals[m][2]<=power()){b.available+=n;b.worth+=minerals[m][3]*n;b.work+=cycles(m)*n}
 }
 scanColumn(b,i)
 }
 refreshSurface(b)
 b.left=b.counts.reduce((n,v)=>n+v,0);b.dirty=true
}
const mean=b=>b.available?b.worth/b.available:0
const cycle=b=>(1+1/returnSpeed())*(b.r-58)/flight()+8*(b.work/(b.available||1))/drilling()
function label(b){
 const main=minerals.findIndex(m=>m[0]===b.ore)
 return b.counts[main]?b.ore:minerals[b.counts.indexOf(Math.max(...b.counts))][0]
}
function nextPower(b){return minerals.find((m,i)=>b.counts[i]&&m[2]>power())?.[2]}
function hit(b,d){
 let i=d.i,j=b.target[i]
 if(j<0||j<b.outer-1)return
 let m=b.grid[i][j],st=b.state
 let damage=(st.damage[i*128+j]||0)+power()
 if(damage<minerals[m][1]){st.damage[i*128+j]=damage;return}
 delete st.damage[i*128+j]
 if(++st.removed[i][j]===veinSize){scanColumn(b,i);refreshSurface(b)}
 if(!--b.counts[m])dirty=true;b.available--;b.left--;b.work-=cycles(m);b.worth-=minerals[m][3];b.dirty=true
 mined++;if(++s.ore===1000)dirty=true
 let price=minerals[m][3]*value()
 if(!d.k&&!s.drop){d.n=1;d.load=price;d.home=true}
 else{st.n++;st.cash+=price;dropped++}
 if(dust.length<450)dust.push({x:d.x,y:d.y,u:rnd()*36-18,v:rnd()*36-18,t:.65})
}
function extract(b,d){
 d.t=0
 let origin=d.i,previous=b.left
 for(let j=0;j<(d.k===5?9:1)&&b.available;j++){
 d.i=(origin+64+Math.ceil(j/2)*(j%2?1:-1))%64
 hit(b,d)
 }
 d.i=b.available&&b.left!==previous?surfaceTarget(b,origin,true):origin
 if(!b.available)dirty=reroute=true
 if(!b.left){
 s.stage++
 for(let unit of ships)if(unit.pin===b.id)unit.pin=-1
 }
}
function position(b){
 let a=b.angle+s.clock*.00036
 b.x=Math.cos(a)*b.r;b.y=Math.sin(a)*b.r
}
function spawn(id,old){
 let [name,ore,r,angle,mult,tier,hue]=sites[id]
 let size=78+id*3,N=64
 let state=old||{gen:0,priority:1,off:false,n:0,cash:0}
 if(!state.depth){
 state.depth=Array.from({length:N},(_,i)=>Math.round((12+id*4)*(1+.12*Math.cos(i*.3+id)+.07*Math.sin(i*.81+state.gen))))
 state.removed=null;state.damage={};state.total=state.depth.reduce((a,b)=>a+b);state.delay=0}
 if(state.veinSize!==veinSize){
 // Legacy removed cells were boolean flags. Preserve the depleted fraction.
 if(state.removed)state.removed=state.removed.map(row=>row.map(n=>n?veinSize:0))
 state.veinSize=veinSize
 }
 state.total=state.depth.reduce((a,n)=>a+n,0)*veinSize
 let b={id,name,ore,r,angle,mult,tier,hue,size,state,left:state.depth.reduce((a,v)=>a+v),art:document.createElement('canvas'),dirty:true,assigned:0,hauling:0}
 state.removed??=state.depth.map(n=>Array(n).fill(0));state.damage??={}
 b.grid=state.depth.map((n,i)=>Array.from({length:n},(_,j)=>mineralAt(b,i,j)))
 b.target=[];survey(b)
 b.art.width=b.art.height=240;position(b);return b
}
function paint(b){
 let g=b.art.getContext('2d'),a=b.state.depth
 g.clearRect(0,0,240,240)
 for(let i=0;i<a.length;i++){
 let u=i*tau/64,v=u+tau/64,step=92/(12+b.id*4)
 for(let j=0;j<a[i];j++){
 let remaining=1-b.state.removed[i][j]/veinSize
 if(!remaining)continue
 let m=b.grid[i][j],mineral=minerals[m]
 let t=Math.sin(i*.37+j*.71+b.id)+Math.cos(i*.61-j*.34)
 let light=35-15*Math.sin(u+.8)+6*Math.sin(i*47+j*29)
 g.strokeStyle=g.fillStyle='hsl('+mineral[4]+' '+mineral[5]+'% '+(light+(t>1.18?12:0)+[0,8,16,34,14,13,30,12,26,16][m])+'%)'
 g.beginPath()
 for(let [w,h] of [[u,j],[u,j+remaining],[v,j+remaining],[v,j]])g.lineTo(120+Math.cos(w)*h*step,120+Math.sin(w)*h*step)
 g.closePath();g.stroke();g.fill()
 }}
 b.dirty=false
}
function snapshot(){
 s.fields=bodies.map(b=>b.state)
 s.transit=ships.map(d=>[d.k,Math.round(d.x),Math.round(d.y),d.id,d.pin,d.n,d.load,+d.home,d.i,Math.round(d.t*10)])
}
function save(){
 if(real)return
 try{snapshot();localStorage.setItem(key,JSON.stringify({...s,time:Date.now(),paused}));$('status').title='Saved'}catch{$('status').title='Save unavailable'}
}
function world(){
 defaults()
 s.powerLevel??=real?9:0
 s.clock??=0;s.range??=real?5:0;s.strategy??=0
 bodies=sites.map((_,i)=>spawn(i,s.fields?.[i]))
 ships=[];selected=0;dust=[];history=[];income=rate=working=active=extraction=collection=demand=elapsed=mined=dropped=delivered=0
 if(!s.fields){
 // Settle legacy cargo once and carry over the old site's depletion fraction.
 for(let p of s.piles)if(p){s.cash+=p.cash;s.total+=p.cash}
 for(let d of s.transit){s.cash+=d[4];s.total+=d[4]}
 if(s.depth){
 let f=Math.min(1,s.depth.reduce((a,n)=>a+n,0)/(s.depth.length**2/4))
 let st=bodies[0].state;st.depth=st.depth.map(n=>Math.ceil(n*f));bodies[0]=spawn(0,st)
 }
 delete s.depth;s.piles=[]
 }else for(let [k,x,y,id,pin,n,load,home,i,t] of s.transit)ships.push({k,x,y,id,pin,n,load,home,i,t:t/10,tx:x,ty:y})
 s.transit=[];reroute=false;syncFleet();fit();menu()
}
function syncFleet(){
 for(let k=0;k<8;k++){
 let n=s.units[k]-ships.filter(d=>d.k===k).length
 while(n-->0)ships.push({k,x:0,y:0,id:-1,pin:-1,n:0,load:0,home:false,t:0,i:0,tx:0,ty:0})
 }
 rebalance()
 if(real)for(let d of ships)if(d.id>=0&&!d.home){let b=bodies[d.id],f=rnd();d.x=b.x*f;d.y=b.y*f}
}
function route(d,id){
 if(d.id===id)return
 d.id=id;d.i=Math.floor(rnd()*64);d.t=0
 if(id>=0&&d.x===0&&d.y===0){let b=bodies[id];d.x=b.x*58/b.r;d.y=b.y*58/b.r}
}
function choose(d){
 if(d.pin>=0&&bodies[d.pin].available)return d.pin
 if(s.strategy===5)return -1
 let best=-Infinity,id=-1
 for(let b of bodies){
 if(!unlocked(b)||!b.available||b.state.off)continue
 let score=[1/(1+b.assigned),1/b.r,mean(b),mean(b)/cycle(b),1/b.available][s.strategy]*b.state.priority
 if(score>best){best=score;id=b.id}
 }
 return id
}
function rebalance(){
 for(let b of bodies)b.assigned=0
 for(let d of ships)if(d.k!==1&&d.pin>=0)bodies[d.pin].assigned++
 for(let d of ships){
 if(d.home)continue
 if(d.k===1){if(!d.n)route(d,d.pin);continue}
 route(d,choose(d));if(d.id>=0&&d.pin<0)bodies[d.id].assigned++
 }
 reroute=false
}
function dispatch(d){
 let best=0,id=-1
 for(let b of bodies){
 let pending=b.state.n-b.hauling*hold()
 if(pending<=0)continue
 let score=pending*(b.state.cash/b.state.n)*b.state.priority/b.r
 if(score>best){best=score;id=b.id}
 }
 return id
}
function step(dt){
 s.clock+=dt;active=working=loose=0
 for(let b of bodies){
 position(b);b.hauling=b.assigned=0
 if(!b.left&&!b.state.n){
 b.state.delay+=dt
 if(b.state.delay>=respawnDelay()){
 let state={...b.state,depth:null,gen:b.state.gen+1}
 bodies[b.id]=spawn(b.id,state);reroute=dirty=true
 }}
 }
 if(reroute){rebalance();for(let b of bodies)b.assigned=0}
 for(let d of ships)if(d.id>=0&&!d.home){let b=bodies[d.id];if(d.k===1)b.hauling++;else b.assigned++}
 let v=flight(),drill=drilling()
 for(let d of ships){
 let k=d.k,b=bodies[d.id]
 if(!d.home){
 if(k===1){
 if(d.pin>=0){
 let fixed=bodies[d.pin]
 // A reserved hauler may rescue a stranded final load when its own depot is empty.
 let rescue=!fixed.state.n&&bodies.find(q=>!q.available&&q.state.n&&(!q.hauling||q===b))
 route(d,rescue?rescue.id:d.pin);b=bodies[d.id]
 }
 else if(!b||!b.state.n){
 if(b)b.hauling--
 let id=dispatch(d);route(d,id);b=bodies[id];if(b)b.hauling++
 }
 if(b&&b.state.n)active++
 }else{
 if(!b||!b.available||b.state.off){
 route(d,choose(d));b=bodies[d.id];if(b)b.assigned++
 }
 if(!k&&b)working++
 }}
 let returning=d.home||!b
 if(returning){
 let f=58/Math.max(58,Math.hypot(d.x,d.y))
 d.tx=d.x*f;d.ty=d.y*f
 if(d.home&&k===1)active++
 }else if(k===1){
 d.tx=b.x*(1-b.size/b.r);d.ty=b.y*(1-b.size/b.r)
 }else{
 d.i=surfaceTarget(b,d.i)
 let angle=(d.i+.5)*tau/64,r=b.size*(b.target[d.i]+1-b.state.removed[d.i][b.target[d.i]]/veinSize)/(12+b.id*4)+(k===2?19:k>=4&&k!==5?14:2)
 d.tx=b.x+Math.cos(angle)*r;d.ty=b.y+Math.sin(angle)*r
 }
 let dx=d.tx-d.x,dy=d.ty-d.y,l=Math.hypot(dx,dy),move=v*velocity[k]*dt*(d.home?returnSpeed():1)
 if(l>move+(k===1&&!returning?Math.min(80,s.units[7]*12):0)){
 d.x+=dx*move/l;d.y+=dy*move/l;continue}
 if(l<=move){d.x=d.tx;d.y=d.ty}
 if(returning){
 if(d.home){s.cash+=d.load;s.total+=d.load;income+=d.load;delivered+=d.n;d.load=d.n=0;d.home=false;route(d,-1)}
 continue}
 if(k===1){
 let st=b.state
 if(!st.n)continue
 d.t+=dt
 if(st.n>=hold()||!b.available||d.t>=6){
 d.n=Math.min(hold(),st.n);d.load=st.cash*d.n/st.n;st.n-=d.n;st.cash-=d.load;d.home=true;d.t=0}
 }else if(k<4||k===5){
 if((d.t+=dt)>=[8,0,3,1,0,14][k]/drill)extract(b,d)
 }
 }
 for(let b of bodies)loose+=b.state.n
 if((elapsed+=dt)>=1){
 history.push([mined,delivered,elapsed,dropped]);if(history.length>60)history.shift()
 let duration=history.reduce((n,h)=>n+h[2],0)
 ;[extraction,collection,demand]=[0,1,3].map(i=>history.reduce((n,h)=>n+h[i],0)/duration)
 elapsed=mined=delivered=dropped=0
 }
 if(dirty){dirty=false;menu()}
}
function fit(){tracking=false;x=y=0;zoom=1}
function sitePanel(){
 let b=bodies[selected],st=b.state
 let html='<select id="site">'+bodies.map(q=>'<option value="'+q.id+'" '+(q===b?'selected':'')+'>'+q.name+' · '+(q.left?label(q):'Depleted')+(unlocked(q)?'':' 🔒')+'</option>').join('')+'</select>'
 html+='<article><b>'+b.r+' km · Drill power '+fmt(power())+'</b><p id="siteInfo"></p><div id="deposits"></div></article>'
 if(!unlocked(b))return html+'<p>Upgrade Communications to level '+(b.tier+1)+' on Earth.</p>'
 if(!b.left)return html
 html+='<div class="row">Priority<select id="priority" class="push">'+['Low','Normal','High'].map((a,i)=>'<option value="'+[.5,1,2][i]+'" '+(st.priority===[.5,1,2][i]?'selected':'')+'>'+a+'</option>').join('')+'</select></div><article><small>Reserved / routed</small>'
 for(let k=0;k<8;k++)if(s.units[k])html+='<div class="row assign">'+names[k]+'<strong class="push" id="assigned'+k+'"></strong><button data-remove="'+k+'">−</button><button data-add="'+k+'">+</button></div>'
 html+='<select id="quantity">'+[1,10,100,50000].map(n=>'<option value="'+n+'" '+(quantity===n?'selected':'')+'>'+(n===50000?'Max':n)+'</option>').join('')+'</select><button id="recall">Release reservations</button><button id="disable">'+(st.off?'Enable mining':'Stop mining & recall')+'</button></article><p>Reserve drones from the automatic pool. Loaded drones finish delivering first. Automatic haulers recover loose cargo even when mining stops.</p>'
 return html
}
function reserve(k,add){
 let left=quantity
 for(let d of ships)if(d.k===k&&d.pin===(add?-1:selected)){
 d.pin=add?selected:-1;if(!--left)break
 }
 rebalance();hud()
}
function siteHud(){
 let b=bodies[selected],st=b.state
 $('sector').textContent='Earth orbit · '+bodies.filter(unlocked).length+' in range'
 $('target').textContent=b.name
 $('bar').value=1-b.left/st.total;$('percent').textContent=(b.left?label(b):'Depleted')+' · '+Math.floor(100*(1-b.left/st.total))+'%'
 $('left').textContent=!unlocked(b)?'Out of range':b.left?(b.available?fmt(b.available)+' mineable · '+fmt(b.left-b.available)+' locked':'Needs '+fmt(nextPower(b))+' power'):st.n?'Collecting cargo':'New rock in '+Math.ceil(respawnDelay()-st.delay)+'s'
 if(!$('siteInfo'))return
 let pins=Array(8).fill(0),routed=Array(8).fill(0),free=Array(8).fill(0)
 for(let d of ships){if(d.pin===selected)pins[d.k]++;if(d.id===selected)routed[d.k]++;if(d.pin<0)free[d.k]++}
 $('siteInfo').textContent=b.available+' mineable · '+st.n+' loose'+(b.available?' · ~'+Math.round(cycle(b))+'s per trip':b.left?' · Upgrade drill power on Earth':'')
 $('deposits').innerHTML=minerals.map(([name,hp,req,price,hue,sat],i)=>!b.counts[i]?'':'<div style="margin-top:10px"><b style="color:hsl('+hue+' '+sat+'% 73%)">◆ '+name+'</b> · '+b.counts[i]+' left<p>₡'+fmt(price*value(),1)+' · '+fmt(hp)+' hardness<br>'+(req>power()?'🔒 Needs '+fmt(req)+' power':cycles(i)+' cycle'+(cycles(i)===1?'':'s')+' per ore')+'</p></div>').join('')
 document.querySelectorAll('[data-add]').forEach(el=>{
 let k=+el.dataset.add;$('assigned'+k).textContent=pins[k]+' / '+routed[k];el.disabled=!free[k]||st.off;el.previousElementSibling.disabled=!pins[k]})
}
function cost(i,n){
 let u=s.units[i],sum=0
 // Price each unit separately so bulk orders follow the same per-type curve.
 for(let j=u;j<u+n;j++)sum+=Math.ceil(base[i]*(1+j/4)**2.75)
 return sum
}
const lab=()=>s.perks.lab||s.ore>=1000||s.tech.some(Boolean)
const projects=['Ion engines','Drill heads','Sale contracts','Orbital docks','Cargo holds','Communications','Drill power']
const details=['+10% current flight speed','+10% current drilling speed','+15% payout on new ore','Double fleet capacity up to 50,000','+8 ore per hauler','Expand mining range to the next orbit']
const level=i=>i===6?s.powerLevel:i===5?s.range:i===3?s.bays:i===4?s.storage:s.tech[i]
// Avoid stranding a player who spent every credit before unlocking copper.
const grant=()=>s.powerLevel===0&&s.cash<15&&bodies.every(b=>!unlocked(b)||(!b.available&&!b.state.n&&b.left))&&!ships.some(d=>d.load)
const upgrade=i=>i===6?(grant()?0:powerPrices[s.powerLevel]??Infinity):Math.ceil([400,480,750,220,180,350][i]*[3.4,3.4,4,4.5,3.6,5][i]**level(i))
function buy(i){
 if(!tab){
 let price=cost(i,batch)
 if(!available(i)||count()+batch>cap()||s.cash<price)return
 s.cash-=price;s.units[i]+=batch;syncFleet()
 }else{
 if((i===5&&s.range>=5)||(i<3&&!lab())||s.cash<upgrade(i)||(i===3&&cap()===50000))return
 s.cash-=upgrade(i)
 if(i===6){s.powerLevel++;for(let b of bodies)survey(b);rebalance()}
 else if(i===5){s.range++;rebalance();fit()}else if(i===3)s.bays++;else if(i===4)s.storage++;else s.tech[i]++
 }
 menu()
}
// Lifetime cores gate nanites. Only the unallocated balance is spendable.
const perks=[
 ['offline','Deep sleep',1,'Add one hour to the offline mining limit.',true],
 ['convoy','Launch convoy',1,'Start each run with five miners and a hauler in drop mode. Adds four miners and a hauler now.'],
 ['yield','Ore premium',1,'Add 20% to the base value of newly mined ore.',true],
 ['lab','Research archive',2,'Keep the research lab open from the start of every run.'],
 ['gate','Return gate',3,'Loaded miners and haulers fly back to Earth at four times their normal speed.'],
 ['beacon','Asteroid beacon',2,'Call in another asteroid 15 seconds after the last pickup instead of waiting 90 seconds.']
]
const balance=()=>s.cores-perks.reduce((n,[id,,price])=>n+(s.perks[id]||0)*price,0)
const offlineHours=()=>8+(s.perks.offline||0)
const returnSpeed=()=>s.perks.gate?4:1
const respawnDelay=()=>s.perks.beacon?15:90
const reward=()=>Math.floor((s.stage-1)/5)
function prestigePanel(){
 const earned=reward(),cleared=s.stage-1
 let html='<article class="core"><small>Available cores</small><h1>✧ '+fmt(balance())+'</h1><p>'+cleared+' asteroids cleared this run · '+(5-cleared%5)+' until the next core.</p><p>Reset your fleet, credits, sites and Earth upgrades. Keep all cores and permanent upgrades.</p><button id="reset" '+(!earned||real?'disabled':'')+'>Prestige for '+earned+' core'+(earned===1?'':'s')+'</button></article><small>Permanent upgrades</small>'
 for(let [id,name,price,info,repeat] of perks){
 let n=s.perks[id]||0,owned=n&&!repeat
 let label=id==='offline'?offlineHours()+' h':id==='yield'?'+'+n*20+'%':owned?'Owned':''
 html+='<article><div class="row"><b>'+name+'</b><strong class="push">'+label+'</strong></div><p>'+info+'</p>'
 if(!owned)html+='<button data-perk="'+id+'" '+(real||balance()<price?'disabled':'')+'>'+(repeat?'Upgrade':'Unlock')+' · '+price+' core'+(price===1?'':'s')+'</button>'
 html+='</article>'
 }
 return html
}
function addConvoy(){
 s.units[0]+=4;s.units[1]++;s.drop=true
 while(count()>cap())s.bays++
}
function unlockPerk(id){
 const perk=perks.find(p=>p[0]===id)
 if(real||!perk||balance()<perk[2]||(!perk[4]&&s.perks[id]))return
 if(id==='convoy'&&count()>49995){alert('Make room for five drones by prestiging first.');return}
 s.perks[id]=(s.perks[id]||0)+1
 if(id==='convoy'){addConvoy();syncFleet()}
 menu();save()
}
function prestige(){
 let gain=reward()
 if(real||!gain||!confirm('Prestige for '+gain+' core(s)? Reset drones, credits, cargo, asteroids and Earth upgrades. All permanent upgrades and unused cores carry over.'))return
 s={...fresh(),cores:s.cores+gain,perks:{...s.perks}}
 if(s.perks.convoy)addConvoy()
 world();save();document.querySelector('aside').scrollTop=0
}
function menu(){
 $('tabs').innerHTML=['Fleet','Earth','Sites','Prestige','Stats'].map((a,i)=>'<button class="'+(tab===i?'on':'')+'" data-tab="'+i+'">'+a+'</button>').join('')
 let html=''
 if(!tab){
 html='<div class="row"><small>Build quantity</small><select class="push" id="batch">'+[1,10,100,1000].map(n=>'<option '+(n===batch?'selected':'')+' value="'+n+'">×'+n+'</option>').join('')+'</select></div>'
 let info=['Mines one block at a time.',hold()+' ore per trip · 1.8× speed','Continuous beam · drops ore','Rapid surface extraction','Survey bonus with diminishing returns','Breaks up to 9 blocks per blast','Boosts fleet drilling speed','Extends hauler pickup range']
 for(let i of [0,1,2,4,5,6,7,3]){
 html+='<article><div class="row"><b style="color:'+colors[i]+'">◆</b><b>'+names[i]+'</b><strong class="push">'+s.units[i]+'</strong></div><p>'+info[i]+'</p>'
 if(!i)html+='<button id="mode" '+(s.units[1]?'':'disabled')+'>Cargo · '+(s.drop?'Drop for haulers':'Deliver to Earth')+' ⇄</button><p>'+(s.units[1]?'Switch delivery mode for new ore.':'Build a hauler to enable ore drops.')+'</p>'
 html+=available(i)?'<button data-buy="'+i+'"></button></article>':'<p>Locked · '+limits[i]+'</p></article>'
 }}
 if(tab===1){
 for(let i of [6,5,3,4,0,1,2]){
 if(!i){html+='<small>Research lab · '+(lab()?'Online':s.ore+' / 1,000 ore mined')+'</small>';if(!lab())break}
 if(i===6){
 let next=minerals[s.powerLevel+1]
 html+='<article><b>Drill power · '+fmt(power())+'</b><p>'+(next?'Upgrade to '+fmt(next[2])+' power to mine '+next[0]+'. Each drilling cycle removes your power from block hardness.':'All minerals unlocked.')+'</p>'+(next?'<button data-buy="6"></button>':'')+'</article>'
 continue}
 html+='<article><b>'+projects[i]+' · Lv. '+(level(i)+(i===5?1:0))+'</b><p>'+details[i]+'</p><button data-buy="'+i+'"></button></article>'
 }}
 if(tab===2)html=sitePanel()
 if(tab===3)html=prestigePanel()
 if(tab===4)html='<article id="stats"></article><article><b>Swarm demo</b><p>Try a large fleet in a separate simulation. Your regular game stays frozen.</p>'+[1000,10000,25000,50000].map(n=>'<button data-test="'+n+'">'+fmt(n)+' drones</button>').join('')+'</article>'
 $('panel').innerHTML=html
 $('strategy').value=s.strategy
 if($('priority'))$('priority').onchange=e=>{bodies[selected].state.priority=+e.target.value;rebalance()}
 if($('quantity'))$('quantity').onchange=e=>quantity=+e.target.value
 if($('site'))$('site').onchange=e=>{selected=+e.target.value;let normal=scale/zoom;fit();zoom=Math.min(1,Math.min(W,H)/(normal*(bodies[selected].r+110)*2));menu()}
 if($('batch'))$('batch').onchange=e=>{batch=+e.target.value;hud()}
 hud()
}
function hud(){
 $('money').textContent='₡ '+fmt(s.cash);$('fleet').textContent=count()+' / '+cap()+' drones'
 $('rate').textContent='+₡ '+fmt(rate)+'/s'
 siteHud()
 $('status').textContent=paused?'Paused':real?'Demo • save frozen':'● Mining · autosave'
 $('follow').textContent=tracking?'Stop tracking':'Follow drone'
 $('pause').textContent=paused?'Resume':'Pause'
 document.querySelectorAll('[data-buy]').forEach(el=>{
 let i=+el.dataset.buy,p=tab?upgrade(i):cost(i,batch),full=tab?(i===3&&cap()===50000||i===5&&s.range===5):count()+batch>cap()
 el.disabled=full||s.cash<p;el.textContent=i===6&&tab===1&&p===0?'Emergency copper research · Free':full&&i===5?'All orbits unlocked':full?(cap()===50000?'Maximum fleet':'Expand docks on Earth'):(tab?'Upgrade':'Build ×'+batch)+' · ₡ '+fmt(p)})
 let capacity=s.units[1]*hold()*flight()*velocity[1]/((1+1/returnSpeed())*(bodies.filter(unlocked).reduce((n,b)=>n+b.r,0)/bodies.filter(unlocked).length-58))
 let deficit=demand-capacity
 $('metrics').innerHTML='<small>Logistics</small>'+[['Extraction',extraction.toFixed(2)+'/s'],['Haul capacity ≈',capacity.toFixed(2)+'/s'],['Delivered',collection.toFixed(2)+'/s'],['Loose ore',fmt(loose)],['Haulers busy',s.units[1]?Math.round(active/s.units[1]*100)+'%':'—'],['Miners active',Math.round(working/s.units[0]*100)+'%']].map(([a,b])=>'<div>'+a+'<b>'+b+'</b></div>').join('')+(loose&&deficit>0?'<em>Shortfall ≈ '+deficit.toFixed(2)+'/s</em>':'')
 if($('status').title==='Save unavailable')$('status').textContent='Save unavailable'
 if($('stats'))$('stats').innerHTML='<b>Expedition log</b><p>Credits earned · '+fmt(s.total)+'<br>Cleared asteroids · '+(s.stage-1)+'<br>Drill power · '+fmt(power())+'<br>Lifetime cores · '+s.cores+'<br>Offline limit · '+offlineHours()+' h</p>'
}

let W,H,scale,stars=Array.from({length:1300},()=>[rnd(),rnd(),rnd()]),bg
function draw(dt){
 if(W!==sky.clientWidth||H!==sky.clientHeight){
 W=sky.width=sky.clientWidth;H=sky.height=sky.clientHeight
 bg=document.createElement('canvas');bg.width=W;bg.height=H
 let b=bg.getContext('2d'),f=b.createRadialGradient(W*.46,H*.55,10,W*.46,H*.55,W*.72)
 f.addColorStop(0,'#183449');f.addColorStop(.54,'#0b182a');f.addColorStop(1,'#050914');b.fillStyle=f;b.fillRect(0,0,W,H)
 for(let [u,v,z] of stars){b.fillStyle='rgba(191,221,255,'+z*.73+')';b.fillRect(u*W,v*H,z*1.8,z*1.8)}
 }
 c.drawImage(bg,0,0)
 let reach=Math.max(365,...bodies.filter(unlocked).map(b=>b.r))
 scale=Math.min(W/(reach+115)*.53,H/(reach+100)*.55)*zoom
 if(tracking){x=-ships[0].x;y=-ships[0].y}
 c.save();c.translate(W/2,H/2);c.scale(scale,scale);c.translate(x,y)
 for(let b of bodies){
 c.strokeStyle=unlocked(b)?'#94cee625':'#97acc312';c.lineWidth=1/scale;c.beginPath();c.arc(0,0,b.r,0,tau);c.stroke()
 }
 for(let b of bodies){
 if(Math.abs((b.x+x)*scale)>W/2+120||Math.abs((b.y+y)*scale)>H/2+100)continue
 c.save();c.translate(b.x,b.y)
 if(!unlocked(b))c.globalAlpha=.45
 let r=b.size*1.3
 if(b.dirty)paint(b)
 c.drawImage(b.art,-r,-r,r*2,r*2)
 if(b.id===selected||!b.left){c.strokeStyle='#64efca';c.setLineDash([5,5]);c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 if(b.state.n){c.fillStyle='#ffcf74';for(let i=0;i<Math.min(25,b.state.n);i++)c.fillRect(Math.cos(i*2.4)*r,Math.sin(i*2.4)*r,4,4)}
 c.scale(1/scale,1/scale);c.textAlign='center';c.font='bold 12px system-ui';c.fillStyle='#effaff'
 if(scale>.32||b.id===selected||unlocked(b)){
 c.fillText(b.name+' · '+(unlocked(b)?(b.available?label(b):b.left?'Power '+fmt(nextPower(b)):'Depleted'):'Locked'),0,r*scale+15)}
 c.restore()
 }
 c.lineWidth=1
 for(let d of ships){
 let tint=d.home&&s.perks.gate?'#cf99ff':colors[d.k];c.fillStyle=tint
 if(ships.length>1500&&(!tracking||d!==ships[0])){c.fillRect(d.x,d.y,1.6,1.6);if(d.load){c.fillStyle='#ffe7aa';c.fillRect(d.x,d.y+2,1,1)}continue}
 let a=Math.atan2(d.ty-d.y,d.tx-d.x)
 c.save();c.translate(d.x,d.y);c.rotate(a);c.fillRect(-9,-.8,7,1.6);c.fillRect(-3,-4,4,8);c.fillStyle='#e7f5ff';c.fillRect(-3,-2,7,4);c.fillStyle='#173444';c.fillRect(1,-1,2,2)
 if(d.load){c.fillStyle='#ffc165';c.fillRect(-5,-2,4,4)}
 c.restore()
 if(d.t&&!d.load&&d.k<4){c.strokeStyle=tint;c.beginPath();c.moveTo(d.x,d.y);c.lineTo(d.x+Math.cos(d.i*tau/64)*-19,d.y+Math.sin(d.i*tau/64)*-19);c.stroke()}
 }
 c.fillStyle='#ffce86'
 for(let p of dust){p.x+=p.u*dt;p.y+=p.v*dt;p.t-=dt;c.fillRect(p.x,p.y,1.5,1.5)}
 dust=dust.filter(p=>p.t>0)
 c.save();c.scale(.59,.59)
 function circle(r){c.beginPath();c.arc(0,0,r,0,tau)}
 let halo=c.createRadialGradient(0,0,74,0,0,117)
 halo.addColorStop(0,'#35adff99');halo.addColorStop(1,'#458cff00');c.fillStyle=halo;circle(117);c.fill()
 c.strokeStyle='#86dcff88';circle(98);c.stroke()
 for(let n=0;n<=s.bays;n++){c.save();c.rotate(n*tau/(1+s.bays));c.fillStyle='#9cb7d5';c.fillRect(94,-10,8,20);c.fillStyle='#6fffe0';c.fillRect(99,-6,4,12);c.restore()}
 c.save();circle(82);c.clip();c.fillStyle='#147dd1';c.fillRect(-83,-83,166,166)
 for(let [j,path] of ['M-68 -67 L-24 -70 -7 -52 -24 -36 -30 -19 -46 -9 -36 1 -51 -8 -69 -34Z M-40 0 L-17 4 -4 19 -18 37 -31 61 -33 30 -45 15Z','M12 -16 L32 -25 52 -14 62 7 49 12 32 44 22 28 19 11 5 4Z M8 -26 L19 -49 60 -68 84 -41 65 -11 39 -25 24 -31Z','M-82 -42 Q-56 -28 -18 -38 Q-51 -21 -82 -34Z M-48 22 Q-3 5 34 20 Q-7 13 -48 28Z M8 44 Q49 45 80 24 Q50 56 8 44Z M-48 70 L39 66 33 83 -44 83Z'].entries()){
 c.fillStyle=['#60b895','#86c78b','#ecfcffe0'][j];c.fill(new Path2D(path))}
 let shade=c.createRadialGradient(38,-38,3,18,-20,103);shade.addColorStop(0,'#afffff55');shade.addColorStop(.55,'#00284922');shade.addColorStop(1,'#020820f5');c.fillStyle=shade;c.fillRect(-84,-84,168,168);c.restore()
 c.fillStyle='#c1ecff';c.font='bold '+Math.max(13,17/scale)+'px monospace';c.textAlign='center';c.fillText('EARTH',0,112+18/scale);c.restore()
 c.restore()
}
let prior
function demo(n){
 if(!real){save();prior={paused,speed};real=s}
 s={...fresh(),stage:18,drop:true,tech:[6,1,0],storage:3,units:[n*.6,n*.2,n*.1,n*.1],auto:true}
 paused=false;speed=1;$('speed').textContent='1×';$('demo').textContent='Exit demo';tab=4;world()
}
$('demo').onclick=()=>{if(!real)return demo(10000)
 s=real;real=null;paused=prior.paused;speed=prior.speed;$('speed').textContent=speed+'×';$('demo').textContent='Swarm demo';tab=0;world();save()}
$('strategy').innerHTML=strategies.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('')
$('strategy').onchange=e=>{s.strategy=+e.target.value;rebalance();if(s.strategy===5)tab=2;menu()}
document.onclick=e=>{
 let a=e.target.dataset
 if(e.target.id==='mode'&&s.units[1]){s.drop=!s.drop;menu()}
 if(a.tab!=null){tab=+a.tab;menu()}
 if(a.buy!=null)buy(+a.buy)
 if(a.test)demo(+a.test)
 if(a.add!=null)reserve(+a.add,true)
 if(a.remove!=null)reserve(+a.remove,false)
 if(['recall','disable'].includes(e.target.id)){
 let st=bodies[selected].state
 if(e.target.id==='disable')st.off=!st.off
 for(let d of ships)if(d.pin===selected)d.pin=-1
 rebalance();menu()}
 if(a.perk)unlockPerk(a.perk)
 if(e.target.id==='reset')prestige()
}
$('pause').onclick=()=>{paused=!paused;hud();save()}
$('speed').onclick=()=>{speed=speed===4?1:speed*2;$('speed').textContent=speed+'×'}

$('fit').onclick=fit
$('follow').onclick=()=>{if(tracking)fit();else{tracking=true;zoom=3}}
function magnify(f){zoom=Math.max(.12,Math.min(9,zoom*f))}
$('plus').onclick=()=>magnify(1.3);$('minus').onclick=()=>magnify(1/1.3)
sky.onwheel=e=>{e.preventDefault();magnify(e.deltaY>0?.9:1.11)}
let drag
sky.onpointerdown=e=>{sky.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,x,y]}
sky.onpointermove=e=>{if(!drag)return
 let dx=e.clientX-drag[0],dy=e.clientY-drag[1]
 if(Math.hypot(dx,dy)>4){tracking=false;x=drag[2]+dx/scale;y=drag[3]+dy/scale;drag[4]=true}}
sky.onpointercancel=()=>drag=null
sky.onpointerup=e=>{
 if(drag&&!drag[4]){
 let u=(e.offsetX-W/2)/scale-x,v=(e.offsetY-H/2)/scale-y
 let b=bodies.find(b=>Math.hypot(u-b.x,v-b.y)<Math.max(b.size*1.4,17/scale))
 if(b){selected=b.id;tab=2;menu();document.querySelector('aside').scrollTop=0}
 else if(Math.hypot(u,v)<62){tab=1;menu()}
 }
 drag=null}
paused=!!s.paused
if(s.cargo){s.cash+=s.cargo;s.total+=s.cargo;delete s.cargo}
world()
if(s.time&&!paused){
 let seconds=Math.min(offlineHours()*3600,(Date.now()-s.time)/1000)
 if(seconds>30){
 let before=s.cash
 // Replay actual trips with a bounded number of simulation updates.
 let interval=Math.max(.25,seconds/Math.min(60000,3000000/count()))
 for(let t=0;t+interval<=seconds;t+=interval)step(interval)
 $('note').textContent='Offline deliveries +₡ '+fmt(s.cash-before);setTimeout(()=>$('note').textContent='',7000);save()}}
let last=performance.now(),tick=last,frames=0,update=0
function frame(now){
 let dt=Math.min(.1,(now-last)/1000);last=now
 if(!paused)step(dt*speed)
 draw(paused?0:dt*speed);frames++
 if(now-tick>=1000){$('fps').textContent=Math.round(frames*1000/(now-tick))+' FPS';rate=rate*.7+income*300/(now-tick);income=frames=0;tick=now}
 if(now-update>200){hud();update=now}
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame);setInterval(save,5000);window.addEventListener('pagehide',save)
