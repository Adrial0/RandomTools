'use strict'
const $=id=>document.getElementById(id), sky=$('sky'), c=sky.getContext('2d')
const tau=Math.PI*2, rnd=Math.random, fmt=n=>Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(Math.floor(n))
const key='deep-core-1', fresh=()=>({stage:1,cash:0,ore:0,bays:0,storage:0,piles:[],transit:[],drop:false,units:[1,0,0,0],tech:[0,0,0],cores:0,auto:false,total:0})
let s=fresh(),real=null,tab=0,batch=1,paused=false,speed=1,zoom=1,x=0,y=0,tracking=false,ships=[],dust=[],income=0,rate=0
try{s=JSON.parse(localStorage.getItem(key))||s}catch{}
const dock=-390
const colors=['#65efcb','#ffc165','#ff7798','#b991ff','#64cdff','#ff9045','#9cff71','#cb8cff']
const names=['Miner','Hauler','Laser rig','Nanite','Surveyor','Demolition','Support','Gravity']
const base=[5,35,350,32000,1100,1800,6500,18000],velocity=[1,1.8,1.3,1.65,1.6,1.1,1.4,1.2]
const cap=()=>Math.min(50000,10*2**s.bays),hold=()=>12+8*s.storage,flight=()=>18+12*s.tech[0]
const limits=['','5 miners','First asteroid cleared + hauler','First prestige + hauler','3 asteroids cleared','First moon + hauler','First planet','First planet cleared']
function available(i){return s.units[i]>0||[true,s.units[0]>=5,s.stage>=2&&s.units[1],s.cores&&s.units[1],s.stage>=4,s.stage>=4&&s.units[1],s.stage>=7,s.stage>=8][i]}
function defaults(){
 s={...fresh(),...s};while(s.units.length<8)s.units.push(0)
 while(cap()<count()&&cap()<50000)s.bays++
 if(!s.units[1])s.drop=false
}
let loose=0,active=0,working=0,mined=0,delivered=0,history=[],elapsed=0,backlog=0,extraction=0,collection=0,dirty=false,dropped=0,demand=0
function snapshot(){
 s.transit=ships.map(d=>[d.k,Math.round(d.x),Math.round(d.y),d.i,d.load,d.n,d.home?1:0])
}
function save(){if(real)return
 try{snapshot();localStorage.setItem(key,JSON.stringify({...s,time:Date.now(),paused}));$('status').title='Saved'}catch{$('status').title='Save unavailable'}}
const count=()=>s.units.reduce((a,b)=>a+b),value=()=>Math.pow(1.65,s.stage-1)*(1+s.cores*.5)*Math.pow(1.35,s.tech[2])
const rock=document.createElement('canvas'),g=rock.getContext('2d')
rock.width=rock.height=1024
let N,R,total,remaining,initial,open,seed
function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
function ore(i,j){let v=Math.sin(i*.12+j*.27)+Math.cos(i*.08-j*.37)+Math.sin(i*.31+j*.07+s.stage)
 return j<R*.24||v>2.56?2:v<-2.18?1:0}
function tile(i,j,erase=false){
 const a=tau*i/N,b=a+tau/N,r=j*Rscale,h=r+Rscale
 g.beginPath()
 for(const [u,v] of [[a,r],[a,h],[b,h],[b,r]])g.lineTo(512+Math.cos(u)*v,512+Math.sin(u)*v)
 g.closePath()
 if(erase){g.globalCompositeOperation='destination-out';g.strokeStyle=g.fillStyle='black';g.lineWidth=1.6}
 else{
 let light=34-14*Math.sin(a+.65)+random()*14+5*Math.sin(i*.4+j*.8),m=ore(i,j)
 g.fillStyle=g.strokeStyle=m? 'hsl('+(m===1?36:269)+' 85% '+(light+16)+'%)':'hsl('+(205+Math.round(random()*18))+' 25% '+light+'%)'
 g.lineWidth=1}
 g.fill();g.stroke();g.globalCompositeOperation='source-over'
}
let Rscale
function world(){
 defaults();for(let p of s.piles)if(p)p.busy=false
 seed=s.stage*321;N=Math.min(640,96+32*(s.stage-1));R=N/4;Rscale=400/R
 initial=Array.from({length:N},(_,i)=>{let a=i*tau/N;return Math.floor(R*(1+(.091*Math.sin(3*a+s.stage)+.06*Math.sin(7*a)+.035*Math.cos(13*a)+random()*.047)*Math.min(1,4/s.stage)))})
 s.depth??=initial.slice();total=initial.reduce((a,b)=>a+b);remaining=s.depth.reduce((a,b)=>a+b)
 open=[];g.clearRect(0,0,1024,1024)
 for(let i=0;i<N;i++){if(s.depth[i])open.push(i);for(let j=0;j<s.depth[i];j++)tile(i,j)}
 ships=[];dust=[];rate=income=0;restore();syncFleet();fit();menu()
}
function syncFleet(){
 for(let k=0;k<8;k++){
 let n=s.units[k]-ships.filter(d=>d.k===k).length
 while(n-->0){
 let d={k,x:dock,y:0,t:0,load:0,n:0,home:false};ships.push(d);aim(d)
 if(real&&remaining){let f=rnd();d.x+=(d.tx-d.x)*f;d.y=d.ty*f}
 }}
}
function aim(d,i=open[Math.floor(rnd()*open.length)]??0){
 d.i=i;d.t=0;d.home=false
 let a=(i+.5)*tau/N,r=s.depth[i]*125/R
 if([4,6,7].includes(d.k))r=160
 if(d.k===2)r+=28
 d.tx=Math.cos(a)*r;d.ty=Math.sin(a)*r
 if(d.k===1){d.tx=-155;d.ty=0;d.pick=-1}
}
function home(d){d.tx=dock;d.ty=0;d.home=true;d.t=0}
function restore(){
 loose=s.piles.reduce((a,p)=>a+(p?.n||0),0)
 active=working=mined=delivered=elapsed=extraction=collection=backlog=dropped=demand=0;history=[]
 for(let [k,x,y,i,load,n,returning] of s.transit){
 let d={k,x,y,load,n};aim(d,i);if(returning||load)home(d);ships.push(d)
 }
 s.transit=[]
}
function drop(i,price){
 let a=(i+.5)*tau/N,r=(s.depth[i]+1)*125/R+5
 let p=s.piles[i]??={x:r*Math.cos(a),y:r*Math.sin(a),n:0,cash:0}
 p.n++;p.cash+=price;loose++;dropped++
}
function collect(d){
 let p=s.piles[d.pick]
 if(!p||!p.n)return
 let n=Math.min(hold()-d.n,p.n),v=p.cash*n/p.n
 d.load+=v;d.n+=n;p.n-=n;p.cash-=v;loose-=n;p.busy=false
 if(!p.n)s.piles[d.pick]=null
 d.pick=-1
}
function dispatch(d){
 if(d.n>=hold()){home(d);return}
 let best=Infinity,id=-1
 if(loose&&backlog>0)for(let i=0;i<s.piles.length;i++){
 let p=s.piles[i];if(!p||p.busy)continue
 let dist=(p.x-d.x)**2+(p.y-d.y)**2
 if(dist<best){best=dist;id=i}}
 if(id>=0){let p=s.piles[id];p.busy=true;backlog--;d.pick=id;d.tx=p.x;d.ty=p.y;d.wait=0}
 else if(d.n&&(!remaining||d.wait>=3))home(d)
}
function pay(n){s.cash+=n;s.total+=n;income+=n}
function clearSector(){return !remaining&&!loose&&!ships.some(d=>d.load)}
function step(dt){
 let v=flight(),boost=1+Math.log2(1+s.units[6])*.25
 active=working=0;backlog=s.piles.reduce((n,p)=>n+Number(!!p&&!p.busy),0)
 for(let d of ships){
 let k=d.k
 if(!d.home){
 if(k===1){
 if(d.pick<0){d.wait=(d.wait||0)+dt;dispatch(d)}
 if(d.pick>=0||d.home)active++
 else if(Math.abs(d.x+155)<1&&Math.abs(d.y)<1)continue
 }else{
 if(!remaining)continue
 if(!s.depth[d.i])aim(d)
 if(!k)working++
 }}
 else if(k===1)active++
 let dx=d.tx-d.x,dy=d.ty-d.y,l=Math.sqrt(dx*dx+dy*dy),move=v*velocity[k]*dt
 if(l>move+(k===1&&!d.home&&d.pick>=0?Math.min(110,s.units[7]*15):0)){d.x+=dx*move/l;d.y+=dy*move/l;continue}
 if(l<=move){d.x=d.tx;d.y=d.ty}
 if(d.home){pay(d.load);delivered+=d.n;d.load=d.n=0;aim(d);continue}
 if(k===1){if(d.pick>=0)collect(d);if(d.n>=hold())home(d);continue}
 if(k===4||k>=6){if((d.t+=dt)>2)aim(d);continue}
 if((d.t+=dt)<[1.6,0,.45,.14,0,3][k]/((1+.35*s.tech[1])*boost))continue
 let i=d.i
 for(let j=0;j<(k===5?9:1);j++){
 let id=(i+Math.ceil(j/2)*(j%2?1:-1)+N)%N
 if(!s.depth[id])continue
 let price=extract(id,k)
 if(!k&&!s.drop){d.load=price;d.n=1;home(d)}
 else drop(id,price)
 }
 if(!d.home)aim(d,s.depth[i]?i:undefined)
 }
 if((elapsed+=dt)>=1){
 history.push([mined,delivered,elapsed,dropped]);dropped=0;if(history.length>30)history.shift()
 let duration=history.reduce((a,b)=>a+b[2],0)
 demand=history.reduce((a,b)=>a+b[3],0)/duration
 extraction=history.reduce((a,b)=>a+b[0],0)/duration;collection=history.reduce((a,b)=>a+b[1],0)/duration
 elapsed=mined=delivered=0
 }
 if(dirty){dirty=false;menu()}
 if((s.auto||real)&&clearSector())advance()
}
function advance(){s.stage++;delete s.depth;s.piles=[];s.transit=[];world();save()}
function fit(){tracking=false;zoom=1;x=206;y=0}
function extract(i,k){
 if(!s.depth[i])return 0
 let j=--s.depth[i];remaining--;tile(i,j,true)
 if(!j){let p=open.indexOf(i);open[p]=open.at(-1);open.pop()}
 let a=(i+.5)*tau/N,r=j*125/R
 for(let n=0;n<5&&dust.length<900;n++)dust.push({x:r*Math.cos(a),y:r*Math.sin(a),u:rnd()*60-30,v:rnd()*60-30,t:.5})
 mined++;if(++s.ore===1000)dirty=true
 return [1,4,9][ore(i,j)]*value()*(1+.1*s.units[4])
}
function cost(i,n){let a=base[i],u=s.units[i];return Math.ceil(a*n*(1+(u+(n-1)/2)*.12))}
const lab=()=>s.ore>=1000||s.tech.some(Boolean)
const projects=['Ion engines','Drill heads','Sale contracts','Orbital docks','Cargo holds']
const details=['+12 flight speed for all drones','+35% base drilling speed','+35% payout on new ore','Double fleet capacity up to 50,000','+8 ore per hauler']
const level=i=>i===3?s.bays:i===4?s.storage:s.tech[i]
const upgrade=i=>Math.ceil([90,120,160,50,65][i]*[1.8,1.8,1.8,2.3,1.9][i]**level(i))
function buy(i){
 if(!tab){
 let price=cost(i,batch)
 if(!available(i)||count()+batch>cap()||s.cash<price)return
 s.cash-=price;s.units[i]+=batch;syncFleet()
 }else{
 if((i<3&&!lab())||s.cash<upgrade(i)||(i===3&&cap()===50000))return
 s.cash-=upgrade(i)
 if(i===3)s.bays++;else if(i===4)s.storage++;else s.tech[i]++
 }
 menu()
}
function menu(){
 $('tabs').innerHTML=['Fleet','Earth','Galaxy','Stats'].map((a,i)=>'<button class="'+(tab===i?'on':'')+'" data-tab="'+i+'">'+a+'</button>').join('')
 let html=''
 if(!tab){
 html='<div class="row"><small>Build quantity</small><select class="push" id="batch">'+[1,10,100,1000].map(n=>'<option '+(n===batch?'selected':'')+' value="'+n+'">×'+n+'</option>').join('')+'</select></div>'
 let info=['Mines one block at a time.',hold()+' ore per trip · 1.8× speed','Continuous beam · drops ore','Rapid surface extraction','Raises ore sale value by 10% each','Breaks up to 9 blocks per blast','Boosts fleet drilling speed','Extends hauler pickup range']
 for(let i of [0,1,2,4,5,6,7,3]){
 html+='<article><div class="row"><b style="color:'+colors[i]+'">◆</b><b>'+names[i]+'</b><strong class="push">'+s.units[i]+'</strong></div><p>'+info[i]+'</p>'
 if(!i)html+='<button id="mode" '+(s.units[1]?'':'disabled')+'>Cargo · '+(s.drop?'Drop for haulers':'Deliver to Earth')+' ⇄</button><p>'+(s.units[1]?'Switch delivery mode for new ore.':'Build a hauler to enable ore drops.')+'</p>'
 html+=available(i)?'<button data-buy="'+i+'"></button></article>':'<p>Locked · '+limits[i]+'</p></article>'
 }}
 if(tab===1){
 for(let i of [3,4,0,1,2]){
 if(!i){html+='<small>Research lab · '+(lab()?'Online':s.ore+' / 1,000 ore mined')+'</small>';if(!lab())break}
 html+='<article><b>'+projects[i]+' · Lv. '+level(i)+'</b><p>'+details[i]+'</p><button data-buy="'+i+'"></button></article>'
 }}
 if(tab===2)html='<article><b>Automatic travel</b><p>Move to the next target after the last delivery.</p><button id="auto">'+(s.auto?'Enabled':'Disabled')+'</button></article><article><b>Core reset · '+s.cores+' cores</b><p>Restart with a permanent +50% ore value per core. Gain one core per five completed sectors.</p><button id="reset" '+(s.stage<6||real?'disabled':'')+'>Reset for '+Math.floor((s.stage-1)/5)+' cores</button></article>'
 if(tab===3)html='<article id="stats"></article><article><b>Swarm demo</b><p>Try a large fleet in a separate simulation. Your regular game stays frozen.</p>'+[1000,10000,25000,50000].map(n=>'<button data-test="'+n+'">'+fmt(n)+' drones</button>').join('')+'</article>'
 $('panel').innerHTML=html
 if($('batch'))$('batch').onchange=e=>{batch=+e.target.value;hud()}
 hud()
}
function hud(){
 $('money').textContent='₡ '+fmt(s.cash);$('fleet').textContent=count()+' / '+cap()+' drones'
 $('rate').textContent='+₡ '+fmt(rate)+'/s'
 $('sector').textContent='Sector '+String(s.stage).padStart(2,'0')+' / '+(s.stage<4?'Asteroid':s.stage<7?'Moon':'Planet')
 $('target').textContent=['Kestrel','Talos','Nyx','Vesta','Aster','Calypso','Orion','Eos','Hyperion','Helios'][(s.stage-1)%10]
 $('bar').value=1-remaining/total;$('percent').textContent=Math.floor(100*(1-remaining/total))+'% extracted'
 $('left').textContent=remaining.toLocaleString()+' blocks left'
 $('next').hidden=!clearSector();$('next').textContent='Travel to sector '+(s.stage+1)+' →'
 $('status').textContent=paused?'Paused':real?'Demo • save frozen':'● Mining · autosave'
 $('follow').textContent=tracking?'Stop tracking':'Follow drone'
 $('pause').textContent=paused?'Resume':'Pause'
 document.querySelectorAll('[data-buy]').forEach(el=>{
 let i=+el.dataset.buy,p=tab?upgrade(i):cost(i,batch),full=tab?i===3&&cap()===50000:count()+batch>cap()
 el.disabled=full||s.cash<p;el.textContent=full?(cap()===50000?'Maximum fleet':'Expand docks on Earth'):(tab?'Upgrade':'Build ×'+batch)+' · ₡ '+fmt(p)})
 let capacity=s.units[1]*hold()*flight()*velocity[1]/780
 let deficit=demand-capacity
 $('metrics').innerHTML='<small>Logistics</small>'+[['Extraction',extraction.toFixed(2)+'/s'],['Haul capacity ≈',capacity.toFixed(2)+'/s'],['Delivered',collection.toFixed(2)+'/s'],['Loose ore',fmt(loose)],['Haulers busy',s.units[1]?Math.round(active/s.units[1]*100)+'%':'—'],['Miners active',Math.round(working/s.units[0]*100)+'%']].map(([a,b])=>'<div>'+a+'<b>'+b+'</b></div>').join('')+(loose&&deficit>0?'<em>Shortfall ≈ '+deficit.toFixed(2)+'/s</em>':'')
 if($('status').title==='Save unavailable')$('status').textContent='Save unavailable'
 if($('stats'))$('stats').innerHTML='<b>Expedition log</b><p>Credits earned · '+fmt(s.total)+'<br>Completed sectors · '+(s.stage-1)+'<br>Base yield · '+fmt(value())+' credits<br>Permanent cores · '+s.cores+'</p>'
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
 scale=Math.min(W/810,H/570)*zoom
 if(tracking){x=-ships[0].x;y=-ships[0].y-28}
 c.save();c.translate(W/2,H/2);c.scale(scale,scale);c.translate(x,y+28)
 c.strokeStyle='#8bb9dc26';c.setLineDash([3,6]);c.beginPath();c.arc(0,0,167,0,tau);c.stroke();c.setLineDash([])
 c.drawImage(rock,-160,-160,320,320)
 for(let d of ships){
 let tint=colors[d.k];c.fillStyle=tint
 if(ships.length>1500&&(!tracking||d!==ships[0])){c.fillRect(d.x,d.y,1.6,1.6);if(d.load){c.fillStyle='#ffe7aa';c.fillRect(d.x,d.y+2,1,1)}continue}
 let a=Math.atan2(d.ty-d.y,d.tx-d.x)
 c.save();c.translate(d.x,d.y);c.rotate(a);c.fillRect(-9,-.8,7,1.6);c.fillRect(-3,-4,4,8);c.fillStyle='#e7f5ff';c.fillRect(-3,-2,7,4);c.fillStyle='#173444';c.fillRect(1,-1,2,2)
 if(d.load){c.fillStyle='#ffc165';c.fillRect(-5,-2,4,4)}
 c.restore()
 if(d.t&&!d.load&&d.k<4){c.strokeStyle=tint;c.beginPath();c.moveTo(d.x,d.y);c.lineTo(d.x*(d.k===2?.72:.91),d.y*(d.k===2?.72:.91));c.stroke()}
 }
 c.fillStyle='#ffce86'
 for(let p of dust){p.x+=p.u*dt;p.y+=p.v*dt;p.t-=dt;c.fillRect(p.x,p.y,1.5,1.5)}
 dust=dust.filter(p=>p.t>0)
 c.save();c.translate(-488,0)
 function circle(r){c.beginPath();c.arc(0,0,r,0,tau)}
 let halo=c.createRadialGradient(0,0,74,0,0,117)
 halo.addColorStop(0,'#35adff99');halo.addColorStop(1,'#458cff00');c.fillStyle=halo;circle(117);c.fill()
 c.strokeStyle='#86dcff88';circle(98);c.stroke()
 for(let n=0;n<=s.bays;n++){c.save();c.rotate(n*tau/(1+s.bays));c.fillStyle='#9cb7d5';c.fillRect(94,-10,8,20);c.fillStyle='#6fffe0';c.fillRect(99,-6,4,12);c.restore()}
 c.save();circle(82);c.clip();c.fillStyle='#147dd1';c.fillRect(-83,-83,166,166)
 for(let [j,path] of ['M-68 -67 L-24 -70 -7 -52 -24 -36 -30 -19 -46 -9 -36 1 -51 -8 -69 -34Z M-40 0 L-17 4 -4 19 -18 37 -31 61 -33 30 -45 15Z','M12 -16 L32 -25 52 -14 62 7 49 12 32 44 22 28 19 11 5 4Z M8 -26 L19 -49 60 -68 84 -41 65 -11 39 -25 24 -31Z','M-82 -42 Q-56 -28 -18 -38 Q-51 -21 -82 -34Z M-48 22 Q-3 5 34 20 Q-7 13 -48 28Z M8 44 Q49 45 80 24 Q50 56 8 44Z M-48 70 L39 66 33 83 -44 83Z'].entries()){
 c.fillStyle=['#60b895','#86c78b','#ecfcffe0'][j];c.fill(new Path2D(path))}
 let shade=c.createRadialGradient(38,-38,3,18,-20,103);shade.addColorStop(0,'#afffff55');shade.addColorStop(.55,'#00284922');shade.addColorStop(1,'#020820f5');c.fillStyle=shade;c.fillRect(-84,-84,168,168);c.restore()
 c.fillStyle='#c1ecff';c.font='bold 13px monospace';c.textAlign='center';c.fillText('EARTH  /  '+cap()+' DOCKS',0,123);c.restore()
 for(let p of s.piles)if(p){let r=2+Math.min(5,Math.log2(p.n));c.fillStyle='#ffcd78';c.fillRect(p.x-r/2,p.y-r/2,r,r)}
 c.restore()
}
let prior
function demo(n){
 if(!real){save();prior={paused,speed};real=s}
 s={...fresh(),stage:18,drop:true,tech:[6,1,0],storage:3,units:[n*.6,n*.2,n*.1,n*.1],auto:true}
 paused=false;speed=1;$('speed').textContent='1×';$('demo').textContent='Exit demo';tab=3;world()
}
$('demo').onclick=()=>{if(!real)return demo(10000)
 s=real;real=null;paused=prior.paused;speed=prior.speed;$('speed').textContent=speed+'×';$('demo').textContent='Swarm demo';tab=0;world();save()}
document.onclick=e=>{
 let a=e.target.dataset
 if(e.target.id==='mode'&&s.units[1]){s.drop=!s.drop;menu()}
 if(a.tab!=null){tab=+a.tab;menu()}
 if(a.buy!=null)buy(+a.buy)
 if(a.test)demo(+a.test)
 if(e.target.id==='auto'){s.auto=!s.auto;menu()}
 if(e.target.id==='reset'&&confirm('Reset your fleet, research and credits for permanent cores?')){s={...fresh(),cores:s.cores+Math.floor((s.stage-1)/5)};world();save()}
}
$('pause').onclick=()=>{paused=!paused;hud();save()}
$('speed').onclick=()=>{speed=speed===4?1:speed*2;$('speed').textContent=speed+'×'}
$('next').onclick=advance
$('fit').onclick=fit
$('follow').onclick=()=>{if(tracking)fit();else{tracking=true;zoom=3}}
function magnify(f){zoom=Math.max(.4,Math.min(9,zoom*f))}
$('plus').onclick=()=>magnify(1.3);$('minus').onclick=()=>magnify(1/1.3)
sky.onwheel=e=>{e.preventDefault();magnify(e.deltaY>0?.9:1.11)}
let drag
sky.onpointerdown=e=>{sky.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,x,y]}
sky.onpointermove=e=>{if(!drag)return
 let dx=e.clientX-drag[0],dy=e.clientY-drag[1]
 if(Math.hypot(dx,dy)>4){tracking=false;x=drag[2]+dx/scale;y=drag[3]+dy/scale;drag[4]=true}}
sky.onpointercancel=()=>drag=null
sky.onpointerup=e=>{
 if(drag&&!drag[4]&&!paused){
 let u=(e.offsetX-W/2)/scale-x,v=(e.offsetY-H/2)/scale-y-28,i=Math.floor((Math.atan2(v,u)+tau)%tau*N/tau)
 if(Math.hypot(u,v)<=s.depth[i]*125/R+3){let d=ships.find(d=>!d.k&&!d.home)
 if(d){aim(d,i);d.t=1.6}
 hud()}}
 drag=null}
paused=!!s.paused
if(s.cargo){s.cash+=s.cargo;s.total+=s.cargo;delete s.cargo}
world()
if(s.time&&!paused&&remaining){
 let seconds=Math.min(28800,(Date.now()-s.time)/1000)
 if(seconds>30){
 let before=s.cash
 // Replay actual trips with a bounded number of simulation updates.
 let interval=Math.max(.25,seconds/Math.min(60000,3000000/count()))
 for(let t=0;t+interval<=seconds&&!clearSector();t+=interval)step(interval)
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
