'use strict'
const $=id=>document.getElementById(id), sky=$('sky'), c=sky.getContext('2d')
const tau=Math.PI*2, rnd=Math.random, fmt=n=>Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(Math.floor(n))
const key='deep-core-1', fresh=()=>({stage:1,cash:0,units:[1,0,0,0],tech:[0,0,0],cores:0,auto:false,total:0})
let s=fresh(),real=null,tab=0,batch=1,paused=false,speed=1,zoom=1,x=0,y=0,tracking=false,ships=[],dust=[],income=0,rate=0
try{s=JSON.parse(localStorage.getItem(key))||s}catch{}
function save(){if(real)return
 try{localStorage.setItem(key,JSON.stringify({...s,time:Date.now(),paused,cargo:ships.reduce((sum,d)=>sum+d.load,0)}))}catch{$('status').textContent='Save unavailable'}}
const colors=['#65efcb','#ffc165','#ff7798','#b991ff'],names=['Miner','Hauler','Laser rig','Nanite'],base=[10,180,2500,32000],power=[1,6,20,75],velocity=[1,.7,1.3,1.65]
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
 seed=s.stage*321;N=Math.min(640,96+32*(s.stage-1));R=N/4;Rscale=400/R
 initial=Array.from({length:N},(_,i)=>{let a=i*tau/N;return Math.floor(R*(1+(.091*Math.sin(3*a+s.stage)+.06*Math.sin(7*a)+.035*Math.cos(13*a)+random()*.047)*Math.min(1,4/s.stage)))})
 s.depth??=initial.slice();total=initial.reduce((a,b)=>a+b);remaining=s.depth.reduce((a,b)=>a+b)
 open=[];g.clearRect(0,0,1024,1024)
 for(let i=0;i<N;i++){if(s.depth[i])open.push(i);for(let j=0;j<s.depth[i];j++)tile(i,j)}
 ships=[];dust=[];rate=income=0;syncFleet();fit();menu()
}
function syncFleet(){
 for(let k=0;k<4;k++){let n=s.units[k]-ships.filter(d=>d.k===k).length
 while(n-->0){let d={k,x:0,y:-196,t:0,load:0};ships.push(d);aim(d)
 if(real&&remaining){let f=rnd();d.x=d.tx*f;d.y+=(d.ty+196)*f}}}
}
function aim(d){
 d.i=open[Math.floor(rnd()*open.length)]??0
 let a=(d.i+.5)*tau/N,r=s.depth[d.i]*125/R
 d.tx=Math.cos(a)*r;d.ty=Math.sin(a)*r;d.t=0
}
function extract(i,k){
 if(!s.depth[i])return 0
 let j=--s.depth[i];remaining--;tile(i,j,true)
 if(!j){let p=open.indexOf(i);open[p]=open.at(-1);open.pop()}
 let a=(i+.5)*tau/N,r=j*125/R
 for(let n=0;n<5&&dust.length<900;n++)dust.push({x:r*Math.cos(a),y:r*Math.sin(a),u:rnd()*60-30,v:rnd()*60-30,t:.5})
 return [1,4,9][ore(i,j)]*power[k]*value()
}
function pay(n){s.cash+=n;s.total+=n;income+=n}
function step(dt){
 const v=40+22*s.tech[0]
 for(let d of ships){
 if(!d.load&&!remaining)continue
 if(!d.load&&!s.depth[d.i])aim(d)
 let dx=d.tx-d.x,dy=d.ty-d.y,l=Math.sqrt(dx*dx+dy*dy),move=v*velocity[d.k]*dt
 if(l>move){d.x+=dx*move/l;d.y+=dy*move/l;continue}
 d.x=d.tx;d.y=d.ty
 if(d.load){pay(d.load);d.load=0;aim(d)}
 else if((d.t+=dt)>.72/(1+s.tech[1]*.35)){
 d.load=extract(d.i,d.k);d.tx=(rnd()-.5)*48;d.ty=-196}
 }
 if(!remaining&&!ships.some(d=>d.load)&&(s.auto||real))advance()
}
function advance(){s.stage++;delete s.depth;world();save()}
function fit(){tracking=false;zoom=1;x=y=0}
function cost(i,n){let a=base[i],u=s.units[i];return Math.ceil(a*n*(1+(u+(n-1)/2)*.12))}
const upgrade=i=>Math.ceil([45,70,110][i]*1.8**s.tech[i])
function buy(i){let price=tab===0?cost(i,batch):upgrade(i)
 if(s.cash<price||(!tab&&count()+batch>50000))return
 s.cash-=price;if(tab)s.tech[i]++;else{s.units[i]+=batch;syncFleet()}menu()}
function menu(){
 $('tabs').innerHTML=['Fleet','Research','Galaxy','Stats'].map((a,i)=>'<button class="'+(tab===i?'on':'')+'" data-tab="'+i+'">'+a+'</button>').join('')
 let html=''
 if(tab===0)html='<div class="row"><small>Build quantity</small><select class="push" id="batch">'+[1,10,100,1000].map(n=>'<option '+(n===batch?'selected':'')+' value="'+n+'">×'+n+'</option>').join('')+'</select></div>'
 if(tab<2)(tab?['Ion engines','Drill heads','Ore refining']:names).forEach((name,i)=>{
 html+='<article><div class="row"><b class="icon" style="color:'+colors[i]+'">'+['◈','⬢','✧','✥'][i]+'</b><b>'+name+'</b><strong class="push">'+(tab?'Lv. '+s.tech[i]:fmt(s.units[i]))+'</strong></div><p>'+(tab?['+55% base flight speed','+35% base drilling speed','Multiply ore value by 1.35'][i]:power[i]+'× yield · '+velocity[i]+'× flight speed')+'</p><button data-buy="'+i+'"></button></article>'})
 if(tab===2)html='<article><b>Automatic travel</b><p>Move to the next target after the last delivery.</p><button id="auto">'+(s.auto?'Enabled':'Disabled')+'</button></article><article><b>Core reset · '+s.cores+' cores</b><p>Restart with a permanent +50% ore value per core. Gain one core per five completed sectors.</p><button id="reset" '+(s.stage<6||real?'disabled':'')+'>Reset for '+Math.floor((s.stage-1)/5)+' cores</button></article>'
 if(tab===3)html='<article id="stats"></article><article><b>Swarm demo</b><p>Try a large fleet in a separate simulation. Your regular game stays frozen.</p>'+[1000,10000,25000,50000].map(n=>'<button data-test="'+n+'">'+fmt(n)+' drones</button>').join('')+'</article>'
 $('panel').innerHTML=html
 if($('batch'))$('batch').onchange=e=>{batch=+e.target.value;hud()}
 hud()
}
function hud(){
 $('money').textContent='₡ '+fmt(s.cash);$('fleet').textContent=count().toLocaleString()+(count()===1?' drone':' drones')
 $('rate').textContent='+₡ '+fmt(rate)+'/s'
 $('sector').textContent='Sector '+String(s.stage).padStart(2,'0')+' / '+(s.stage<4?'Asteroid':s.stage<7?'Moon':'Planet')
 $('target').textContent=['Kestrel','Talos','Nyx','Vesta','Aster','Calypso','Orion','Eos','Hyperion','Helios'][(s.stage-1)%10]
 $('bar').value=1-remaining/total;$('percent').textContent=Math.floor(100*(1-remaining/total))+'% extracted'
 $('left').textContent=remaining.toLocaleString()+' blocks left'
 $('next').hidden=!!remaining||ships.some(d=>d.load);$('next').textContent='Travel to sector '+(s.stage+1)+' →'
 $('status').textContent=paused?'Paused':real?'Demo • save frozen':'● Mining · autosave'
 $('follow').textContent=tracking?'Stop tracking':'Follow drone'
 $('pause').textContent=paused?'Resume':'Pause'
 document.querySelectorAll('[data-buy]').forEach((el,i)=>{let p=tab?upgrade(i):cost(i,batch),full=!tab&&count()+batch>50000
 el.disabled=full||s.cash<p;el.textContent=full?'Fleet limit · 50K':(tab?'Upgrade':'Build ×'+batch)+'   ·   ₡ '+fmt(p)})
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
 scale=Math.min(W/390,H/475)*zoom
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
 if(d.t&&!d.load){c.strokeStyle=tint;c.beginPath();c.moveTo(d.x,d.y);c.lineTo(d.x*.91,d.y*.91);c.stroke()}
 }
 c.fillStyle='#ffce86'
 for(let p of dust){p.x+=p.u*dt;p.y+=p.v*dt;p.t-=dt;c.fillRect(p.x,p.y,1.5,1.5)}
 dust=dust.filter(p=>p.t>0)
 c.translate(0,-196)
 for(let sign of [-1,1]){
 c.save();c.scale(sign,1)
 for(let [col,pts] of [['#536c89',[0,-15,14,-10,21,-4,39,0,44,8,15,6,0,13]],['#c4d9e7',[0,-15,12,-10,19,-1,37,1,39,4,10,2,0,6]],['#25374a',[0,-10,6,-6,10,1,0,4]]]){
 c.fillStyle=col;c.beginPath();for(let j=0;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1]);c.fill()}
 c.fillStyle='#65efcb';c.fillRect(14,6,10,2);c.fillRect(1,-4,4,3);c.fillRect(35,4,4,1);c.restore()}
 c.restore()
}
let prior
function demo(n){
 if(!real){save();prior={paused,speed};real=s}
 s={...fresh(),stage:18,units:[n*.6,n*.2,n*.1,n*.1],auto:true}
 paused=false;speed=1;$('speed').textContent='1×';$('demo').textContent='Exit demo';tab=3;world()
}
$('demo').onclick=()=>{if(!real)return demo(10000)
 s=real;real=null;paused=prior.paused;speed=prior.speed;$('speed').textContent=speed+'×';$('demo').textContent='Swarm demo';tab=0;world();save()}
document.onclick=e=>{
 let a=e.target.dataset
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
 if(Math.hypot(u,v)<=s.depth[i]*125/R+3){pay(extract(i,0));hud()}}
 drag=null}
paused=!!s.paused
if(s.cargo){s.cash+=s.cargo;s.total+=s.cargo;delete s.cargo}
world()
if(s.time&&!paused&&remaining){
 let seconds=Math.min(28800,(Date.now()-s.time)/1000)
 if(seconds>30){
 let bonus=seconds*s.units.reduce((n,u,i)=>n+u*power[i]*velocity[i],0)*value()/(.72+528/(40+22*s.tech[0]))
 s.cash+=bonus;s.total+=bonus;$('note').textContent='Offline salvage +₡ '+fmt(bonus);setTimeout(()=>$('note').textContent='',7000);save()}}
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
