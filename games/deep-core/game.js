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
const key='deep-core-1', fresh=()=>({stage:1,stock:Array(10).fill(0),builds:[0,0,0],awards:[],diamonds:0,nextEvent:90,cash:0,ore:0,bays:0,storage:0,piles:[],transit:[],drop:false,units:[0,0,0,0],mothership:newMothership(),tech:[0,0,0],cores:0,perks:{},auto:false,total:0})
let s=fresh(),real=null,tab=0,batch=1,paused=false,speed=1,zoom=1,x=0,y=0,tracking=false,ships=[],dust=[],income=0,rate=0
let backgroundSince=null
try{s=JSON.parse(localStorage.getItem(key))||s}catch{}

const colors=['#65efcb','#ffc165','#ff7798','#b991ff','#64cdff','#ff9045','#9cff71','#cb8cff']
const names=['Miner','Hauler','Laser rig','Nanite','Surveyor','Demolition','Support','Gravity']
const base=[5,35,350,32000,1100,1800,6500,18000],velocity=[1,1.8,1.3,1.65,1.6,1.1,1.4,1.2]
const techFactor=(i,extra=0)=>(i===2?1.15:1.1)**(s.tech[i]+extra)
const cap=()=>Math.min(50000,Math.round(10*2**s.bays*(1+s.builds[0]/10))),hold=()=>Math.floor((12+8*s.storage+(s.perks.bins?8:0))*(1+s.builds[1]/10)*(1+.15*perkLevel("logistics"))*(known("cargo")?1.25:1)*mkBonus(1)*(won(7)?1.1:1)),flight=()=>7*(during(1)?2:1)*(won(5)?1.05:1)*techFactor(0)
function available(i){return i===0||known(droneTech[i])}
function defaults(){
 s.cleared??=s.stage-1
 s.coreFloor??=Math.max(0,Math.floor((s.stage-1)/5))
 s={...fresh(),...s};initIndustry();initResearch();while(s.units.length<8)s.units.push(0)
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
const asteroidCount=sites.length
for(const site of sites)site[2]+=520
// Extended orbits reuse the same mining, cargo and assignment systems.
const outerWorlds=[
 {kind:'Moon',radius:900,layers:48,vein:880,spinPeriod:760,palette:['#f0f6ff','#9baabf','#38455d']},
 {kind:'Moon',radius:1160,layers:56,vein:1280,spinPeriod:-1120,palette:['#ffefcf','#be8f64','#48304b']},
 {kind:'Planet',radius:2040,layers:64,vein:2600,spinPeriod:2150,palette:['#d1fff6','#398da0','#162743']},
 {kind:'Planet',radius:2640,layers:76,vein:3800,spinPeriod:3020,palette:['#ffe3bb','#b476a8','#242245']}
]
sites.push(
 ['Selene','Titanium',4600,2.4,90,6,193],
 ['Umbriel','Iridium',7400,-.37,125,6,266],
 ['Nereid','Platinum',13000,-2.1,180,7,186],
 ['Vesper','Exotic',21500,1,240,8,287]
)
const maxRange=sites.at(-1)[5]
const earthScale=8
const nearEventOrbit=590
const artificialOrbit=3000
const artificialOrbitSpeed=.0007
const naturalOrbitSpeed=.00036
const orbitSpeedMultiplier=5
const orbitTime=()=>s.clock+s.orbitAdvance
const artificialOrbitAngle=()=>artificialOrbitSpeed*(s.clock+.375*s.orbitAdvance)
const dockRadius=58*earthScale
const strategies=['Balanced','Nearest','Most valuable','Most efficient','Least remaining','Manual']
const miningRegions=['All','Asteroids','Moons','Planets']
const drillEffort=b=>b.kind==='Planet'?128:b.kind==='Moon'?32:1
let bodies=[],selected=0,quantity=1,reroute=false
const classBoost=(n,k,p=s.perks)=>mkBonus(k)*.1*Math.log2(1+n)*(k===4?(p.assay?2:p.spectra?1.5:1):(p.amplify?2:p.relay?1.5:1))
const rangeLimit=()=>(s.perks.horizon?160:80)+s.industry.mk[7]*20+40*tierSteps(7)
const pickupRange=n=>Math.min(rangeLimit(),n*mkBonus(7)*(s.perks.field?20:12))
const speedFactor=k=>velocity[k]*(k===1&&known("routing")?1.2:1)*(k===0&&s.industry.mk[0]?1.2:1)*(k===0&&s.perks.shuttle||k===1&&s.perks.freight?1.5:k===3&&s.perks.nanoDrive?2:1)
const strikeCount=k=>Number((k===0||k===2)&&known('multi'))+(k===0?[1,1,1,2,2,3,3,5][s.industry.mk[0]]:k===5?(s.perks.fracture?15:9)+3*tierSteps(5):1+Number(k===2&&!!s.perks.prism)+((k===2||k===3)?tierSteps(k):0))
const intervalFor=k=>drillSeconds[k]/mkBonus(k)/(k===0&&s.perks.auger?1.25:k===5&&s.perks.fuse?1.3:k===2&&s.perks.focus?1.35:k===3&&s.perks.swarm?1.5:1)
const drillSeconds=[8,0,3,1,0,14]
const output=Array(8).fill(0),unitSeconds=Array(8).fill(0)
const count=()=>s.units.reduce((a,b)=>a+b),value=()=> (during(6)?2:1)*(won(1)?1.02:1)*(1+(s.perks.yield||0)*.2)*techFactor(2)*(1+classBoost(s.units[4],4))*specialtyBoost(4)
// Credits pay for deliveries. The minerals themselves go into construction inventory.
const projectsInOrbit=[
 ['Orbital ring','+10% dock capacity per stage, up to 50,000.',{0:100000,10:20000,11:10000}],
 ['Space elevator','+10% cargo per stage. At completion, unload partial holds immediately.',{10:100000,13:25000,12:10000}],
 ['Planetary tractor beam','Pull 10 loose ore per second per stage from every site.',{11:250000,13:50000,14:10000}],
 ['Dyson swarm','+15% factory output per stage and +50% on completion.',{10:500000,11:250000,15:50000}],
 ['Orbital foundry','−3% drone credit prices per stage and −10% on completion.',{13:500000,15:100000,16:25000}],
 ['Wormhole network','+25% loaded return speed per stage. Instant returns when complete.',{14:250000,17:100000,18:50000}],
 ['Artificial planet','Collect 10% of new loose ore per stage. Unlock a second delivery port at completion.',{13:2000000,18:500000,19:100000}]
]
const badges=[
 ['First contact','Mine your first block',1,'+1% drilling speed',()=>s.ore],
 ['Small business','Own 10 drones',10,'+2% ore value',count],
 ['Industrial revolution','Own 1,000 drones',1000,'+5% drilling speed',count],
 ['Diamond hands','Mine 10,000 diamonds',10000,'+10% diamond value',()=>s.diamonds],
 ['Planet eater','Clear 100 asteroids',100,'+5% drilling speed',()=>s.cleared],
 ['The swarm','Own 10,000 drones',10000,'+5% flight speed',count],
 ['Born again','Prestige once',1,'+1 hour offline',()=>s.cores],
 ['First orbit','Finish a megastructure',1,'+10% cargo capacity',()=>s.builds.filter(n=>n===10).length]
]
const won=i=>s.awards.includes(i),built=i=>s.builds[i]===10
let noticeTimer
function notify(text){
 $('toast').textContent=text
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('toast').textContent='',4500)
}
function checkAwards(){
 let titles=[]
 badges.forEach(([title,,goal,,progress],i)=>{
 if(!won(i)&&progress()>=goal){s.awards.push(i);titles.push(title)}
 })
 if(titles.length&&!real)notify('Achievement unlocked · '+titles.join(' · '))
}
function oreCost(i){
 let n=level(i)+1
 if(i<3)return [{11:n*2},{10:n*3},{11:n}][i]
 if(i===6&&n>=4)return {11:n,...(n>=7?{13:n}:{}),...(n>=9?{12:5}:{})}
 if(i===3)return {0:15*n*n,...(n>=2?{10:3*n,11:n}:{})}
 if(i===4)return {1:8*n*n,...(n>=2?{10:n*2}:{})}
 if(i===5)return {2:25*n*n,11:n*2,...(n>=4?{13:n}:{})}
 return {}
}
function stageCost(i){
 return Object.fromEntries(Object.entries(projectsInOrbit[i][2]).map(([m,n])=>[m,Math.round(n/10*(1-.02*perkLevel('engineering')))]))
}
const enough=cost=>Object.entries(cost).every(([m,n])=>s.stock[m]>=n)
function spend(cost){for(let [m,n] of Object.entries(cost))changeMaterial(m,-n)}
function requirements(cost){
 return Object.entries(cost).map(([m,n])=>'<div class="material"><span>'+materialName(m)+'</span><b class="'+(s.stock[m]>=n?'ready':'short')+'">'+s.stock[m].toLocaleString()+' / '+n.toLocaleString()+'</b></div>').join('')
}
function construct(i){
 if(real||built(i)||!enough(stageCost(i)))return
 spend(stageCost(i));s.builds[i]++
 notify(projectsInOrbit[i][0]+' · '+s.builds[i]*10+'% complete')
 menu();save()
}
function worksPanel(){
 return '<small>Megastructures · Permanent</small><p>Build in ten stages. Materials and construction survive prestige.</p>'+projectsInOrbit.map(([name,desc],i)=>
 '<article><b>'+name+'</b><strong class="push">'+s.builds[i]*10+'%</strong><progress max="10" value="'+s.builds[i]+'"></progress><p>'+desc+'</p>'+(built(i)?'<strong>Operational</strong>':'<div id="recipe'+i+'"></div><button data-build="'+i+'">Build stage '+(s.builds[i]+1)+' / 10</button>')+'</article>').join('')
}
function milestones(){
 return '<small>Achievements · '+s.awards.length+' / '+badges.length+'</small><p>Rewards apply automatically and survive prestige.</p>'+badges.map(([title,desc,goal,reward,progress],i)=>{
 let n=won(i)?goal:Math.min(goal,progress())
 return '<article><b>'+(won(i)?'✓ ':'◇ ')+title+'</b><p>'+desc+' · '+n.toLocaleString()+' / '+goal.toLocaleString()+'</p><progress value="'+n+'" max="'+goal+'"></progress><strong>'+reward+'</strong></article>'
 }).join('')
}
function inventory(){
 return '<article><b>Terra stockpile</b><p>Delivered ore earns credits and stays here for construction.</p>'+minerals.map(([name,,,price,hue,sat],i)=>'<div class="material"><span style="color:hsl('+hue+' '+sat+'% 74%)">◆ '+name+'</span><b>'+s.stock[i].toLocaleString()+'</b></div>').join('')+'</article>'
}
function loadOre(st,n){
 const bag={}
 let left=n,total=0
 for(let m=0;m<10;m++)if(st.ores?.[m])total+=urgency[m]
 // Allocate a weighted share, then fill spare room with the highest priorities.
 for(let j=0;j<10&&left&&total;j++){
 const m=((st.cursor||0)+j)%10
 if(!st.ores[m])continue
 const take=Math.min(st.ores[m],left,Math.floor(n*urgency[m]/total))
 if(take){bag[m]=take;st.ores[m]-=take;left-=take}
 }
 while(left){
 let best=-1
 for(let j=0;j<10;j++){
 const m=((st.cursor||0)+j)%10
 if(st.ores?.[m]&&(best<0||urgency[m]>urgency[best]))best=m
 }
 if(best<0){bag[0]=(bag[0]||0)+left;break}
 const take=Math.min(left,st.ores[best])
 bag[best]=(bag[best]||0)+take;st.ores[best]-=take;left-=take
 }
 st.cursor=((st.cursor||0)+1)%10
 return bag
}
function deliver(cash,n,bag){
 s.cash+=cash;s.total+=cash;income+=cash;delivered+=n
 if(!bag)receive(0,n)
 else for(let m in bag)receive(m,bag[m])
}
const events=[
 ['Meteor shower','Collect falling stone and copper','Collect fragments'],
 ['Solar flare','Double flight speed',''],
 ['Crystal comet','Recover diamonds from the tail','Collect crystals'],
 ['Wormhole','Instant return trips',''],
 ['Abandoned vessel','Salvage credits and iron','Salvage'],
 ['Rogue planet','Gold and titanium · Send miners and haulers','Manage fleet'],
 ['Cosmic anomaly','Double the value of newly mined ore','']
]
const during=i=>s.event?.id===i
const rogueId=sites.length, visitSeconds=180
function enterOrbit(old){
 const planet=spawn(rogueId,old)
 if(!old)planet.state.priority=2
 bodies.push(planet)
 s.event.cooldown=0
 dirty=reroute=true
}
function departOrbit(){
 if(s.mothership.site===rogueId)orderMothershipHome()
 const planet=bodies.pop()
 if(s.fleetTarget===rogueId)s.fleetTarget=null
 for(let d of ships){
 if(d.pin===rogueId)d.pin=-1
 // A loaded ship keeps its return trip and mineral manifest.
 if(d.id===rogueId)route(d,-1)
 }
 if(selected===rogueId)selected=0
 dirty=reroute=true
 notify('Rogue planet departed'+(planet.state.n?' · '+fmt(planet.state.n)+' loose ore left behind':''))
}
function advanceEvent(dt){
 s.nextEvent-=dt
 if(s.event){
 s.event.cooldown=Math.max(0,s.event.cooldown-dt)
 if(s.nextEvent<=0){if(during(5))departOrbit();s.event=null;s.nextEvent=240+rnd()*240}
 }else if(s.nextEvent<=0){
 let id=Math.floor(rnd()*events.length)
 if(id===s.lastEvent)id=(id+1)%events.length
 s.event={id,cooldown:0};s.lastEvent=id;s.nextEvent=id===5?visitSeconds:90
 if(id===5)enterOrbit()
 }
}
function claimEvent(){
 let e=s.event
 if(during(6)){investigate();hud();save();return}
 if(during(5)){selected=rogueId;tab=2;fit();menu();$('scroll').scrollTop=0;return}
 if(!e||paused||e.cooldown||!events[e.id][2])return
 let n=Math.ceil(Math.sqrt(count())),reward={0:{0:8*n,1:2*n},2:{6:n},4:{2:12*n}}[e.id]
 for(let m in reward)changeMaterial(m,reward[m])
 if(e.id===4){s.cash+=100*n;s.total+=100*n}
 notify(Object.entries(reward).map(([i,q])=>'+'+q+' '+minerals[i][0]).join(' · ')+(e.id===4?' · +₡'+100*n:''))
 e.cooldown=e.id===4?100:15
 hud();save()
}
function systemsHud(){
 checkAwards()
 if($('stock'))$('stock').innerHTML=inventory()
 if($('awards'))$('awards').innerHTML=milestones()
 document.querySelectorAll('[data-build]').forEach(el=>{
 let i=+el.dataset.build,cost=stageCost(i)
 $('recipe'+i).innerHTML=requirements(cost);el.disabled=real||!enough(cost)
 })
 let e=s.event
 $('event').hidden=!e
 if(e){
 let [name,detail,action]=events[e.id]
 $('phenomenon').textContent=name+' · '+Math.ceil(s.nextEvent)+'s'
 $('effect').textContent=detail
 if(e.id===6&&s.research.level&&!e.scanned)action='Investigate · +30 data'
 $('claim').hidden=!action
 $('claim').disabled=e.id!==5&&(paused||e.cooldown>0)
 $('claim').textContent=e.cooldown?(e.id===4?'Salvaged':'Ready in '+Math.ceil(e.cooldown)+'s'):action
 }
}
const drilling=()=>(1+(won(0)?.01:0)+(won(2)?.05:0)+(won(4)?.05:0))*techFactor(1)*(1+classBoost(s.units[6],6))*specialtyBoost(6)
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
 [7,6,8,8,10,14,12,31,4],[5,4,6,8,10,10,10,14,30,3],[4,3,4,5,6,8,10,12,16,32],
 [5,4,5,6,8,35,16,11,6,4],[3,3,4,5,7,12,15,31,13,7],
 [3,3,4,6,8,10,12,14,27,13],[2,2,3,4,6,8,10,12,20,33]]
const powerPrices=[15,90,450,1800,6500,22000,80000,300000,1200000]
const power=()=>minerals[s.powerLevel][2]
const sitePower=b=>minerals[Math.min(9,s.powerLevel+Number(b.state.shipFracture||0))][2]
const cycles=(m,b)=>Math.ceil(minerals[m][1]/(b?sitePower(b):power()))
function mineralAt(b,i,j){
 // Deterministic patches survive reloads and change on respawn.
 i=Math.floor(i/b.subdivision)
 let h=Math.imul((i>>1)+37,73856093)^Math.imul((j>>1)+13,19349663)^Math.imul(97*b.id+b.state.gen+1,83492791)
 h=Math.imul(h^(h>>>16),0x45d9f3b)
 let roll=((h^(h>>>16))>>>0)%100
 return (b.rogue?[12,8,0,0,45,35]:mixes[b.id]).findIndex(weight=>(roll-=weight)<0)
}
// Keep the compact terrain grid. Each cell contains 50 independently mined units.
const veinSize=50
function refreshSurface(b){
 b.rim=[]
 for(let i=0;i<b.sectors;i++){
 b.openFace[i]=Number(faceCanAdvance(b,i))
 b.rimSlot[i]=b.openFace[i]?b.rim.length:-1
 if(b.openFace[i])b.rim.push(i)
 }
}
// Widen a cut if either shoulder is still appreciably higher.
const shoulderSpan=16
function faceCanAdvance(b,sector){
 if(b.target[sector]<0)return false
 if(!b.kind)return true
 for(let offset=-shoulderSpan;offset<=shoulderSpan;offset++){
 const neighbor=(sector+offset+b.sectors)%b.sectors
 if(b.target[neighbor]>=0&&b.surfaceDepth[neighbor]-b.surfaceDepth[sector]>.065)return false
 }
 return true
}
function refreshNearbyFaces(b,sector){
 if(!b.kind){refreshSurface(b);return}
 for(let offset=-shoulderSpan;offset<=shoulderSpan;offset++){
 const i=(sector+offset+b.sectors)%b.sectors
 const open=faceCanAdvance(b,i)
 if(open===!!b.openFace[i])continue
 b.openFace[i]=Number(open)
 if(open){b.rimSlot[i]=b.rim.length;b.rim.push(i);continue}
 const slot=b.rimSlot[i],last=b.rim.pop()
 if(last!==i){b.rim[slot]=last;b.rimSlot[last]=slot}
 b.rimSlot[i]=-1
 }
}
function nearestSector(b,sector,direction,limit=Infinity,maxDistance=b.sectors/2){
 for(let distance=1;distance<=maxDistance;distance++){
 const preferred=(sector+direction*distance+b.sectors)%b.sectors
 if(b.openFace[preferred]&&(b.sectorFleet?.[preferred]||0)<limit)return preferred
 const alternate=(sector-direction*distance+b.sectors)%b.sectors
 if(b.openFace[alternate]&&(b.sectorFleet?.[alternate]||0)<limit)return alternate
 }
 return sector
}
const isExtractor=k=>k===0||k===2||k===3||k===5
function moveToMiningSector(d,b,sector){
 if(sector===d.i)return
 if(isExtractor(d.k)){
 if(b.sectorFleet[d.i])b.sectorFleet[d.i]--
 b.sectorFleet[sector]++
 }
 d.i=sector;d.t=0
 d.nextSectorSearch=0
}
function scanColumn(b,i){
 const st=b.state
 let j=st.depth[i]-1
 if(b.kind){
 // A deeper seam becomes available after the material above it is removed.
 while(j>=0&&st.removed[i][j]>=b.unitsPerVein)j--
 b.outerLayer[i]=j
 b.surfaceDepth[i]=(j+1)/st.depth[i]
 b.target[i]=j>=0&&minerals[b.grid[i][j]][2]<=sitePower(b)?j:-1
 return
 }
 while(j>=0&&(st.removed[i][j]>=b.unitsPerVein||minerals[b.grid[i][j]][2]>sitePower(b)))j--
 b.target[i]=j
}
function survey(b){
 b.available=0;b.worth=0;b.work=0;b.counts=minerals.map(()=>0)
 b.sectorFleet??=new Uint32Array(b.sectors)
 b.openFace??=new Uint8Array(b.sectors)
 b.rimSlot??=new Int16Array(b.sectors)
 b.surfaceDepth??=new Float64Array(b.sectors)
 b.outerLayer??=new Int16Array(b.sectors)
 for(let i=0;i<b.sectors;i++){
 for(let j=0;j<b.state.depth[i];j++)if(b.state.removed[i][j]<b.unitsPerVein){
 let m=b.grid[i][j],n=b.unitsPerVein-b.state.removed[i][j];b.counts[m]+=n
 if(minerals[m][2]<=sitePower(b)){b.available+=n;b.worth+=minerals[m][3]*n;b.work+=cycles(m,b)*n}
 }
 scanColumn(b,i)
 }
 refreshSurface(b)
 if(b.kind)updateOuterProfile(b)
 b.left=b.counts.reduce((n,v)=>n+v,0);b.dirty=true
}
const mean=b=>b.available?b.worth/b.available:0
const cycle=b=>(1+1/returnSpeed())*(b.r-dockRadius)/(flight()*speedFactor(0))+intervalFor(0)*drillEffort(b)*(b.work/(b.available||1))/drilling()
function label(b){
 const main=minerals.findIndex(m=>m[0]===b.ore)
 return b.counts[main]?b.ore:minerals[b.counts.indexOf(Math.max(...b.counts))][0]
}
function nextPower(b){return minerals.find((m,i)=>b.counts[i]&&m[2]>sitePower(b))?.[2]}
function hit(b,d,mothership=false){
 let i=d.i,j=b.target[i]
 if(!b.openFace[i])return
 let m=b.grid[i][j],st=b.state
 const command=!mothership&&s.perks.shipCommand&&s.mothership.mining&&s.mothership.site===b.id?1.2:1
 let damage=(st.damage[i*128+j]||0)+sitePower(b)*(mothership?shipDrill():command*(m>=6&&known('rare')?2:1)*(!d.k&&s.industry.mk[0]>=6?2:1))
 if(damage<minerals[m][1]){st.damage[i*128+j]=damage;return}
 delete st.damage[i*128+j]
 if(++st.removed[i][j]===b.unitsPerVein){scanColumn(b,i);refreshNearbyFaces(b,i)}
 if(!--b.counts[m])dirty=true;b.available--;b.left--;b.work-=cycles(m,b);b.worth-=minerals[m][3];b.dirty=true
 b.extractedSinceSample=(b.extractedSinceSample||0)+1
 if(b.kind)b.surfaceChanged=true
 if(!mothership)output[d.k]++
 mined++;if(++s.ore===1000)dirty=true
 if(m===6)s.diamonds++
 if(!s.research.seen.includes(m)){s.research.seen.push(m);s.research.data+=5}
 let price=minerals[m][3]*value()*(m===6&&won(3)?1.1:1)
 if(mothership){
 d.bag[m]=(d.bag[m]||0)+1;d.n++;d.load+=price*shipYield(b)
 }else if(!d.k&&s.industry.mk[0]>=4&&rnd()<.2)deliver(price,1,{[m]:1})
 else if(!d.k&&!s.drop){d.bag??={};d.bag[m]=(d.bag[m]||0)+1;d.n++;d.load+=price;d.home=true}
 else if(s.builds[6]&&(st.share=(st.share||0)+s.builds[6])>=10){st.share-=10;deliver(price,1,{[m]:1})}
 else{dropMinedOre(b,d,m,price);dropped++}
 if(dust.length<450)dust.push({x:d.x,y:d.y,u:rnd()*36-18,v:rnd()*36-18,t:.65,ore:m})
}
function extract(b,d,mothership=false){
 d.t=0
 const origin=d.i
 const strikes=mothership?1:strikeCount(d.k)+Number(!d.k&&evolved(0)&&rnd()<.15)
 for(let j=0;j<strikes&&b.available;j++){
 d.i=(origin+b.sectors+Math.ceil(j/2)*(j%2?1:-1))%b.sectors
 hit(b,d,mothership)
 }
 d.i=origin
 if(!mothership&&b.kind&&b.rim.length&&!d.home&&b.openFace[origin]){
 const share=Math.ceil(b.extractors/b.rim.length)
 // Reassign only excess miners and only between cycles.
 if(b.sectorFleet[origin]>Math.max(2,Math.ceil(share*1.5))){
 moveToMiningSector(d,b,nearestSector(b,origin,d.offset<.5?1:-1,share,shoulderSpan))
 }
 }
 if(!b.rim.length)dirty=reroute=true
 if(!b.left){
 if(!b.rogue){s.stage++;s.cleared++;s.research.data+=10}
 for(let unit of ships)if(unit.pin===b.id)unit.pin=-1
 }
}
function position(b){
 let a=b.angle+orbitTime()*naturalOrbitSpeed*(b.kind?1700/b.r:1)
 if(b.rogue){
 const f=1-s.nextEvent/visitSeconds
 a+=1.15+f*1.65
 b.r=nearEventOrbit+15*Math.sin(f*Math.PI)
 }
 b.x=Math.cos(a)*b.r;b.y=Math.sin(a)*b.r
 if(b.spinPeriod){
  const spin=(s.clock-s.spinStart)/b.spinPeriod%1*tau
  const delta=spin-b.spin
  b.spin=spin
  b.spinCos=Math.cos(delta);b.spinSin=Math.sin(delta)
 }
}
function carryWithSurface(d,b){
 const x=d.x-b.x+b.driftX,y=d.y-b.y+b.driftY
 d.x=b.x+x*b.spinCos-y*b.spinSin
 d.y=b.y+x*b.spinSin+y*b.spinCos
}
function surfaceSector(b,angle){
 const turn=(angle-b.spin)/tau
 return Math.floor((turn-Math.floor(turn))*b.sectors)%b.sectors
}
function subdivideTerrain(state,subdivision){
 const previousDepth=state.depth
 const previousRemoved=state.removed
 const previousDamage=state.damage||{}
 state.depth=previousDepth.flatMap(n=>Array(subdivision).fill(n))
 state.removed=state.depth.map((depth,i)=>Array.from({length:depth},(_,j)=>{
 const mined=previousRemoved?.[Math.floor(i/subdivision)]?.[j]||0
 return Math.floor(mined/subdivision)+Number(i%subdivision<mined%subdivision)
 }))
 state.damage={}
 for(const [index,damage] of Object.entries(previousDamage)){
 const j=index%128,oldSector=Math.floor(index/128)
 const first=oldSector*subdivision
 const lane=state.removed.slice(first,first+subdivision).findIndex(row=>row[j]<state.veinSize/subdivision)
 if(lane>=0)state.damage[(first+lane)*128+j]=damage
 }
 state.veinSize/=subdivision
}
function spawn(id,old){
 const rogue=id===rogueId
 let [name,ore,r,angle,mult,tier,hue]=rogue?["Rogue planet","Gold",nearEventOrbit,sites[0][3],1,0,22]:sites[id]
 const world=outerWorlds[id-asteroidCount]
 const size=rogue?48:world?.radius??78+id*3
 const layers=world?.layers??12+id*4
 const subdivision=world?10:1
 const sectors=64*subdivision
 const unitsPerVein=world?world.vein/subdivision:veinSize
 let state=old||{gen:0,priority:1,off:false,n:0,cash:0}
 const migrated=subdivision>1&&state.depth?.length===64
 if(migrated)subdivideTerrain(state,subdivision)
 if(!state.depth){
 state.depth=Array.from({length:sectors},(_,i)=>{
 const column=Math.floor(i/subdivision)
 return rogue?48:Math.round(layers*(1+(world?.kind==='Planet'?.025:.12)*Math.cos(column*.3+id)+(world?.kind==='Planet'?.015:.07)*Math.sin(column*.81+state.gen)))
 })
 state.removed=null;state.damage={};state.total=state.depth.reduce((a,b)=>a+b);state.delay=0}
 if(state.veinSize!==unitsPerVein){
 // Preserve the depleted fraction when resizing a vein or loading a legacy boolean grid.
 if(state.removed){
 const previousVeinSize=state.veinSize
 state.removed=state.removed.map(row=>row.map(removed=>
  previousVeinSize?Math.round(removed*unitsPerVein/previousVeinSize):removed?unitsPerVein:0))
 }
 state.veinSize=unitsPerVein
 }
 state.total=state.depth.reduce((a,n)=>a+n,0)*unitsPerVein
 let b={id,rogue,name,ore,r,angle,mult,tier,hue,size,layers,unitsPerVein,sectors,subdivision,migrated,kind:world?.kind,palette:world?.palette,spinPeriod:world?.spinPeriod??(rogue?480:0),spin:0,state,left:state.depth.reduce((a,v)=>a+v),art:document.createElement('canvas'),dirty:true,assigned:0,hauling:0}
 state.removed??=state.depth.map(n=>Array(n).fill(0));state.damage??={}
 b.grid=state.depth.map((n,i)=>Array.from({length:n},(_,j)=>mineralAt(b,i,j)))
 b.target=[];survey(b)
 b.art.width=b.art.height=b.kind?480:240
 b.orePileClaims=new Uint32Array(legacyOrePile+1)
 position(b);restoreSiteOrePiles(b);return b
}
function paint(b){
 let g=b.art.getContext('2d'),a=b.state.depth
 const resolution=b.art.width/240
 g.setTransform(resolution,0,0,resolution,0,0)
 g.clearRect(0,0,240,240)
 if(b.kind&&!scanning){
 b.dirty=paintOuterMask(g,b)
 paintWorldSurface(g,b)
 return
 }
 for(let i=0;i<a.length;i++){
 // Outer bodies start round. Each sector then recedes by the fraction mined.
 let u=i*tau/b.sectors,v=u+tau/b.sectors,step=92/(b.kind?a[i]:b.layers)
 for(let j=0;j<a[i];j++){
 let remaining=1-b.state.removed[i][j]/b.unitsPerVein
 if(!remaining)continue
 let m=b.grid[i][j],mineral=minerals[m]
 let t=Math.sin(i*.37+j*.71+b.id)+Math.cos(i*.61-j*.34)
 let light=35-15*Math.sin(u+.8)+6*Math.sin(i*47+j*29)
 g.strokeStyle=g.fillStyle='hsl('+mineral[4]+' '+mineral[5]+'% '+(light+(t>1.18?12:0)+[0,8,16,34,14,13,30,12,26,16][m])+'%)'
 g.beginPath()
 for(let [w,h] of [[u,j],[u,j+remaining],[v,j+remaining],[v,j]])g.lineTo(120+Math.cos(w)*h*step,120+Math.sin(w)*h*step)
 g.closePath();g.stroke();g.fill()
 }}
 if(b.rogue&&!scanning){
 g.save();g.globalCompositeOperation='source-atop'
 let f=g.createRadialGradient(65,59,5,102,107,106)
 f.addColorStop(0,'#ffe8a5');f.addColorStop(.48,'#df7549');f.addColorStop(1,'#28142d')
 g.globalAlpha=.88;g.fillStyle=f;g.fillRect(0,0,240,240)
 g.globalAlpha=.18;g.strokeStyle='#ffd888'
 for(let n=0;n<11;n++){g.beginPath();g.ellipse(100,49+n*13,127,12+n%3*3,-.2,0,Math.PI);g.stroke()}
 g.restore()
 }else if(!scanning&&art.worlds.naturalWidth){
 g.save();g.translate(120,120);g.globalCompositeOperation='source-atop'
 g.globalAlpha=.9
 if(b.id>2)g.filter='hue-rotate('+[0,0,0,19,24,-38,67,120,-90][b.id]+'deg)'
 sprite(g,art.worlds,1+b.id%3,2,110)
 g.globalCompositeOperation='destination-in';g.globalAlpha=1
 sprite(g,art.worlds,1+b.id%3,2,110);g.restore()
 }
 b.dirty=false
}
function updateOuterProfile(b){
 const n=b.sectors
 const raw=b.rawSurface??=new Float32Array(n)
 const profile=b.surfaceProfile??=new Float32Array(n)
 const blend=b.surfaceBlend??=new Float32Array(n)
 for(let i=0;i<n;i++){
 const layer=b.outerLayer[i]
 raw[i]=layer<0?0:(layer+1-b.state.removed[i][layer]/b.unitsPerVein)/b.state.depth[i]
 }
 // Two small circular averages create a smooth contour with a narrow blend.
 blurContour(raw,blend)
 blurContour(blend,profile)
 b.surfaceChanged=false
 b.nextProfile=s.clock+.1
 b.dirty=true
}
function blurContour(source,result){
 const n=source.length
 const radius=5,width=radius*2+1
 let sum=0
 for(let i=-radius;i<=radius;i++)sum+=source[(i+n)%n]
 for(let i=0;i<n;i++){
 result[i]=sum/width
 sum+=source[(i+radius+1)%n]-source[(i+n-radius)%n]
 }
}
function paintOuterMask(g,b){
 const profile=b.surfaceProfile
 const outline=b.drawnSurface??=profile.slice()
 let moving=false
 const clip=new Path2D()
 const worldScale=b.size*1.3/120
 g.fillStyle='#647181'
 g.beginPath()
 for(let i=0;i<b.sectors;i++){
 const delta=profile[i]-outline[i]
 if(Math.abs(delta)>.0001){outline[i]+=delta*.45;moving=true}
 else outline[i]=profile[i]
 const angle=(i+.5)*tau/b.sectors,radius=92*outline[i]
 const x=120+Math.cos(angle)*radius,y=120+Math.sin(angle)*radius
 if(i===0)g.moveTo(x,y)
 else g.lineTo(x,y)
 if(i===0)clip.moveTo((x-120)*worldScale,(y-120)*worldScale)
 else clip.lineTo((x-120)*worldScale,(y-120)*worldScale)
 }
 g.closePath();g.fill()
 clip.closePath();b.detailClip=clip
 return moving
}
function surfaceDetailFade(projectedRadius){
 const t=Math.max(0,Math.min(1,(projectedRadius-370)/1100))
 return t*t*(3-2*t)
}
function outerDetailPatch(index){
 if(outerDetailPatches[index])return outerDetailPatches[index]
 const image=art.outerDetail
 if(!image.naturalWidth)return null
 const width=image.naturalWidth/2,height=image.naturalHeight/2
 const tile=document.createElement('canvas')
 const edge=Math.min(768,Math.floor(width),Math.floor(height))
 tile.width=tile.height=edge
 const ctx=tile.getContext('2d')
 ctx.drawImage(image,index%2*width,Math.floor(index/2)*height,width,height,0,0,edge,edge)
 const fade=ctx.createRadialGradient(edge/2,edge/2,edge*.19,edge/2,edge/2,edge/2)
 fade.addColorStop(0,'#fff');fade.addColorStop(.45,'#fffc');fade.addColorStop(1,'#fff0')
 ctx.globalCompositeOperation='destination-in'
 ctx.fillStyle=fade;ctx.fillRect(0,0,edge,edge)
 return outerDetailPatches[index]=tile
}
function detailRandom(seed){
 let mixed=Math.imul(seed^(seed>>>16),0x7feb352d)
 mixed=Math.imul(mixed^(mixed>>>15),0x846ca68b)
 return ((mixed^(mixed>>>16))>>>0)/4294967296
}
function paintDetailPatches(tile,spacing,bounds,seed){
 const [left,top,right,bottom]=bounds
 for(let row=Math.floor(top/spacing)-2;row<=Math.ceil(bottom/spacing)+2;row++){
 for(let col=Math.floor(left/spacing)-2;col<=Math.ceil(right/spacing)+2;col++){
 const hash=Math.imul(col,73856093)^Math.imul(row,19349663)^seed
 const x=(col+(detailRandom(hash)-.5)*.45)*spacing
 const y=(row+(detailRandom(hash+11)-.5)*.45)*spacing
 const radius=spacing*(.91+detailRandom(hash+23)*.26)
 if(x+radius<left||x-radius>right||y+radius<top||y-radius>bottom)continue
 c.save();c.translate(x,y);c.rotate(detailRandom(hash+37)*tau)
 c.drawImage(tile,-radius,-radius,radius*2,radius*2)
 c.restore()
 }
 }
}
function drawOuterDetail(b,r){
 if(scanning||!b.left||!b.detailClip)return
 const projected=r*scale
 const fade=surfaceDetailFade(projected)
 if(!fade)return
 const detail=outerDetailPatch(b.id-asteroidCount)
 if(!detail)return
 // Only shade the part of the globe the camera can see.
 const cos=Math.cos(b.spin),sin=Math.sin(b.spin)
 const cx=-x-b.x,cy=-y-b.y
 const localX=cx*cos+cy*sin,localY=cy*cos-cx*sin
 const halfW=(W*Math.abs(cos)+H*Math.abs(sin))/(2*scale)
 const halfH=(W*Math.abs(sin)+H*Math.abs(cos))/(2*scale)
 const left=Math.max(-r,localX-halfW),right=Math.min(r,localX+halfW)
 const top=Math.max(-r,localY-halfH),bottom=Math.min(r,localY+halfH)
 if(right<=left||bottom<=top)return
 c.save()
 c.clip(b.detailClip)
 const opacity=c.globalAlpha
 const bounds=[left,top,right,bottom]
 c.globalAlpha=opacity*.59*fade
 paintDetailPatches(detail,b.size*.18,bounds,b.id*73517)
 const fineFade=surfaceDetailFade(projected/3)
 if(fineFade){
 c.globalCompositeOperation='soft-light'
 c.globalAlpha=opacity*.48*fineFade
 paintDetailPatches(detail,b.size*.055,bounds,b.id*117011)
 }
 c.restore()
}
const outerMiningSlot=d=>d.i+(d.offset-.5)*6
function outerApproach(d,b){
 // Fan out along the contour while keeping each miner's ore assignment.
 const slot=outerMiningSlot(d)
 const i=Math.floor(slot),fraction=slot-i,n=b.sectors
 const a=b.surfaceProfile[(i+n)%n],c=b.surfaceProfile[(i+n+1)%n]
 const radius=b.size*(a+(c-a)*fraction)+9+d.hover*.8
 const angle=(slot+.5)*tau/n+b.spin
 d.tx=b.x+Math.cos(angle)*radius;d.ty=b.y+Math.sin(angle)*radius
}
function paintWorldSurface(g,b){
 g.save()
 g.globalCompositeOperation='source-atop'
 const disk=outerDisks[b.id-asteroidCount]
 if(disk){
 // Draw the whole globe through the softened excavation outline.
 g.drawImage(art.outerSurface,disk.x,disk.y,disk.width,disk.height,20,20,200,200)
 g.restore()
 return
 }
 const f=g.createRadialGradient(70,58,8,102,103,122)
 b.palette.forEach((color,i)=>f.addColorStop([0,.52,1][i],color))
 g.globalAlpha=.76;g.fillStyle=f;g.fillRect(0,0,240,240)
 if(b.kind==='Planet'){
  for(let i=0;i<14;i++){
   g.globalAlpha=.09+i%3*.035
   g.strokeStyle=i%2?b.palette[0]:b.palette[2]
   g.lineWidth=3+i%4*2
   g.beginPath();g.ellipse(120,49+i*11,110,10+i%3*3,-.19,0,tau);g.stroke()
  }
 }else{
  for(let i=0;i<19;i++){
   const x=120+72*Math.sin(i*15.7),y=120+76*Math.cos(i*8.6),r=3+(i*7%12)
   g.globalAlpha=.19;g.fillStyle=b.palette[2]
   g.beginPath();g.ellipse(x,y,r,r*.77,-.42,0,tau);g.fill()
   g.globalAlpha=.24;g.strokeStyle=b.palette[0];g.lineWidth=1
   g.beginPath();g.ellipse(x,y,r,r*.77,-.42,.1,2.7);g.stroke()
  }
 }
 g.restore()
}
function snapshot(){
 s.fields=bodies.map(b=>b.state)
 s.outerOrbits=true
 s.transit=ships.map(d=>[d.k,Math.round(d.x),Math.round(d.y),d.id,d.pin,d.n,d.load,+d.home,d.i,Math.round(d.t*10),d.bag,d.holdTurn??null])
}
function save(){
 if(real)return
 try{snapshot();localStorage.setItem(key,JSON.stringify({...s,time:backgroundSince??Date.now(),paused}));$('status').title='Saved'}catch{$('status').title='Save unavailable'}
}
function world(){
 resetMaterialFlow()
 shipHandoffs.length=0
 followIndex=0
 refreshModels()
 output.fill(0);unitSeconds.fill(0)
 defaults()
 s.powerLevel??=real?9:0
 s.clock??=0;s.range??=real?maxRange:0;s.strategy??=0
 s.spinStart??=s.clock
 s.orbitAdvance??=0
 s.miningRegion??=0
 if(!s.outerOrbits){
  // The transient rogue planet used the slot now occupied by Selene.
  if(s.fields?.[asteroidCount]){
   s.fields[rogueId]=s.fields[asteroidCount]
   delete s.fields[asteroidCount]
  }
  if(s.transit&&s.fields)for(const drone of s.transit){
   for(const index of [3,4])if(drone[index]===asteroidCount)drone[index]=rogueId
  }
  s.outerOrbits=true
 }
 bodies=sites.map((_,i)=>spawn(i,s.fields?.[i]))
 if(during(5))enterOrbit(s.fields?.[rogueId])
 if(!validFleetTarget(bodies[s.fleetTarget]))s.fleetTarget=null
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
 }else for(let [k,x,y,id,pin,n,load,home,i,t,bag,holdTurn] of s.transit){
 const body=bodies[id]
 if(body?.migrated)i=i*body.subdivision+ships.length%body.subdivision
 ships.push({k,x,y,id,pin,n,load,home,i,bag,holdTurn,t:t/10,tx:x,ty:y,attached:body?.spinPeriod&&k!==1&&!home&&t>0?body:null})
 }
 s.transit=[];reroute=false;syncFleet()
 fit();menu()
}
function syncFleet(){
 for(let k=0;k<8;k++){
 let n=s.units[k]-ships.filter(d=>d.k===k).length
 while(n-->0)ships.push({k,x:0,y:0,id:-1,pin:-1,n:0,load:0,home:false,t:0,i:0,tx:0,ty:0})
 }
 // Stable fractional positions give each ship its own spot within a sector.
 for(let i=0;i<ships.length;i++){
 const d=ships[i]
 if(d.offset!==undefined)continue
 let hash=Math.imul(i+1,0x9e3779b1)
 hash=Math.imul(hash^(hash>>>16),0x45d9f3b)
 d.offset=.02+.96*(hash&65535)/65536
 d.hover=1+22*(hash>>>16)/65536
 }
 rebalance()
 if(real)for(let d of ships)if(d.id>=0&&!d.home){let b=bodies[d.id],f=rnd();d.x=b.x*f;d.y=b.y*f}
}
function route(d,id){
 if(d.id===id)return
 d.id=id;d.t=0
 d.orePile=-1
 d.attached=null
 d.nextSectorSearch=0
 d.retryRoute=0
 d.holding=false
 d.holdTurn=null
 const site=bodies[id]
 const rim=site?.rim
 if(rim?.length&&d.k!==1){
 const cursor=site.nextSector||0
 d.i=rim[cursor%rim.length]
 site.nextSector=cursor+1
 }else d.i=rim?.length?rim[Math.floor(rnd()*rim.length)]:Math.floor(rnd()*(site?.sectors||64))
 if(id>=0&&d.x===0&&d.y===0){let b=bodies[id];d.x=b.x*dockRadius/b.r;d.y=b.y*dockRadius/b.r}
}
function mineable(b){
 return b&&unlocked(b)&&b.rim.length>0&&!b.state.off
}
function inMiningRegion(b){
 const region=b.kind==='Planet'?3:b.kind==='Moon'?2:1
 return !s.miningRegion||!b.rogue&&s.miningRegion===region
}
function validFleetTarget(b){
 return b&&unlocked(b)&&!b.state.off
}
function keepsTarget(d){
 if(s.fleetTarget!=null)return d.id===s.fleetTarget
 const site=bodies[d.id]
 if(mineable(bodies[d.pin]))return d.id===d.pin
 if(s.strategy===5)return false
 return mineable(site)&&inMiningRegion(site)||d.holding&&canStageAt(d,site)
}
function arrivalTime(d,b){
 const distance=d.x||d.y?Math.hypot(d.x-b.x,d.y-b.y):b.r-dockRadius
 return Math.max(0,distance-b.size*.65)/(flight()*speedFactor(d.k))
}
function replenishmentTime(b){
 const remaining=Math.max(0,respawnDelay()-b.state.delay)
 const loose=siteLooseOre(b)
 if(!loose)return remaining
 // Allow time for the last cargo to clear before respawn can begin.
 const collectionRate=(b.cargoRate||0)+10*s.builds[2]
 return built(6)&&!shipPickup(b)?remaining:collectionRate?remaining+loose/collectionRate:Infinity
}
function canStageAt(d,b){
 return b&&!b.rogue&&!b.left&&unlocked(b)&&!b.state.off&&inMiningRegion(b)&&
  Math.hypot(d.x-b.x,d.y-b.y)<b.size*1.4+d.hover+30
}
function choose(d,redirect=false){
 if(s.fleetTarget!=null)return s.fleetTarget
 if(mineable(bodies[d.pin]))return d.pin
 if(s.strategy===5)return -1
 const current=bodies[d.id]
 const staging=canStageAt(d,current)
 let best=-Infinity,id=-1,eta=Infinity
 for(let b of bodies){
 if(!mineable(b)||!inMiningRegion(b))continue
 const arrival=arrivalTime(d,b)
 if(arrival>0&&(b.oreRate||0)*arrival>=b.available)continue
 let score=[1/(1+b.assigned),1/b.r,mean(b),mean(b)/cycle(b),1/b.available][s.strategy]*b.state.priority
 if(score>best){best=score;id=b.id;eta=arrival}
 }
 if(staging&&(id<0||!redirect&&replenishmentTime(current)<=eta))return current.id
 return id
}
function assignMiningRoute(d,redirect=false){
 route(d,choose(d,redirect))
 d.holding=canStageAt(d,bodies[d.id])
 d.retryRoute=s.clock+2+d.offset
}
function stagingStride(slots){
 // A coprime stride interleaves adjacent fleet entries while keeping
 // exactly one drone in each evenly spaced slot.
 if(slots<3)return 1
 for(let stride=Math.max(2,Math.round(slots*.382));stride<slots;stride++){
 let a=slots,b=stride
 while(b){const remainder=a%b;a=b;b=remainder}
 if(a===1)return stride
 }
 return 1
}
function rebalance(redirect=false){
 for(let b of bodies)b.assigned=0
 // Count existing commitments before placing unassigned drones.
 for(let d of ships)if(d.k!==1){
 if(s.fleetTarget==null&&mineable(bodies[d.pin]))bodies[d.pin].assigned++
 else if(!redirect&&keepsTarget(d))bodies[d.id].assigned++
 }
 for(let d of ships){
 if(d.k===1||!redirect&&keepsTarget(d))continue
 assignMiningRoute(d,redirect)
 if(d.id>=0&&(s.fleetTarget!=null||d.id!==d.pin))bodies[d.id].assigned++
 }
 reroute=false
}
function dispatch(capacity){
 let best=0,id=-1
 for(let b of bodies){
 const cargo=shipPickup(b),ore=b.state.n+(cargo?.n||0)
 let pending=ore-b.hauling*capacity
 if(pending<=0)continue
 const valueWeight=s.industry.route===2?(b.state.cash+(cargo?.cash||0))/ore:1
 let score=pending*b.state.priority*b.supply*valueWeight/b.r
 if(score>best){best=score;id=b.id}
 }
 return id
}
function step(dt){
 advanceResearch(dt);s.research.scans=0;produce(dt);autoBuild(dt);prioritize();for(let k=0;k<8;k++)unitSeconds[k]+=s.units[k]*dt
 advanceEvent(dt);s.clock+=dt;s.orbitAdvance+=dt*(orbitSpeedMultiplier-1);active=working=loose=0
 for(let b of bodies){
 // Sample actual extraction and pickup, including bonuses and uneven fleets.
 if(b.kind&&b.surfaceChanged&&(s.clock>=b.nextProfile||!b.left))updateOuterProfile(b)
 if(dt>0){
 const weight=1-Math.exp(-dt/2)
 const extracted=(b.extractedSinceSample||0)/dt
 const collected=(b.collectedSinceSample||0)/dt
 b.oreRate=(b.oreRate||0)*(1-weight)+extracted*weight
 b.cargoRate=(b.cargoRate||0)*(1-weight)+collected*weight
 b.extractedSinceSample=b.collectedSinceSample=0
 }
 let priority=0
 const pickup=shipPickup(b)
 for(let m=0;m<10;m++)if(b.state.ores?.[m]||pickup?.ores[m])priority=Math.max(priority,urgency[m])
 b.supply=priority||1
 if((s.builds[2]||built(6))&&b.state.n){
 let st=b.state;st.pull=built(6)?st.n:(st.pull||0)+dt*10*s.builds[2]
 let n=Math.min(st.n,Math.floor(st.pull))
 if(n){pullSiteOre(b,n);st.pull-=n;if(!st.n)st.pull=0}
 }
 const previousX=b.x,previousY=b.y
 position(b)
 b.driftX=b.x-previousX;b.driftY=b.y-previousY
 b.hauling=b.assigned=b.staged=b.extractors=b.holdSlots=0
 b.orePileClaims.fill(0)
 b.sectorFleet.fill(0)
 if(!b.rogue&&!b.left&&!siteLooseOre(b)){
 b.state.delay+=dt
 if(b.state.delay>=respawnDelay()){
 let state={...b.state,depth:null,gen:b.state.gen+1,shipFracture:false,shipScanned:false,shipPocket:null}
 bodies[b.id]=spawn(b.id,state);reroute=dirty=true
 }}
 }
 if(!offlineFactory)stepMothership(dt)
 const beaconSite=mothershipBeaconSite()
 if(reroute){rebalance();for(let b of bodies)b.assigned=0}
 for(let d of ships)if(d.id>=0){
 const b=bodies[d.id]
 if(d.k===1){
  if(!d.home){
   b.hauling++
   if(b.state.orePiles?.[d.orePile]?.n)b.orePileClaims[d.orePile]++
  }
 }
 else if(!d.home&&!mineable(b)&&(b.id===s.fleetTarget||!b.left&&canStageAt(d,b)))d.holdSlot=b.holdSlots++
 else if(mineable(b)){
 // The staging slot already spreads the fleet around this orbit. Start
 // mining along that bearing, even if the replacement arrived mid-flight.
 if(d.holdTurn!=null){
 const sector=surfaceSector(b,d.holdTurn*tau)
 d.i=b.openFace[sector]?sector:nearestSector(b,sector,d.offset<.5?1:-1)
 d.holdTurn=null;d.t=0
 }
 b.assigned++
 if(isExtractor(d.k)){b.extractors=(b.extractors||0)+1;b.sectorFleet[d.i]++}
 }
 }
 for(const b of bodies)if(b.holdSlots)b.holdStride=stagingStride(b.holdSlots)
 const v=flight(),drill=drilling(),capacity=hold(),reach=pickupRange(s.units[7]),back=returnSpeed()
 const travel=velocity.map((_,i)=>v*speedFactor(i)*dt)
 const timings=drillSeconds.map((_,i)=>intervalFor(i)/drill)
 for(let d of ships){
 let k=d.k,b=bodies[d.id]
 if(!d.home){
 if(k===1){
 if(d.pin>=0){
 let fixed=bodies[d.pin]
 // A reserved hauler may rescue a stranded final load when its own depot is empty.
 let rescue=!siteLooseOre(fixed)&&bodies.find(q=>!q.available&&siteLooseOre(q)&&(!q.hauling||q===b))
 route(d,rescue?rescue.id:d.pin);b=bodies[d.id]
 }
 else if(!b||!siteLooseOre(b)){
 if(b)b.hauling--
 let id=dispatch(capacity);route(d,id);b=bodies[id];if(b)b.hauling++
 }
 if(b&&siteLooseOre(b))active++
 }else{
 if(!keepsTarget(d)&&(!d.retryRoute||s.clock>=d.retryRoute)){
 const previous=b
 const sector=d.i
 assignMiningRoute(d);b=bodies[d.id]
 if(previous!==b&&isExtractor(k)&&previous?.sectorFleet[sector]){
 previous.sectorFleet[sector]--;previous.extractors--
 }
 if(mineable(b)&&previous!==b){
 b.assigned++
 if(isExtractor(k)){b.extractors=(b.extractors||0)+1;b.sectorFleet[d.i]++}
 }
 }
 if(b&&!mineable(b))b.staged=(b.staged||0)+1
 if(mineable(b)){
 if(d.holding){d.holding=false;d.retryRoute=0}
 if(!k)working++
 }
 }}
 let returning=d.home||!b
 if(d.attached){
  if(!returning&&d.attached===b&&mineable(b))carryWithSurface(d,b)
  else d.attached=null
 }
 const shipCargo=k===1&&!returning?shipPickup(b):null
 let surfaceCargo
 if(returning){
 let f=dockRadius/Math.max(dockRadius,Math.sqrt(d.x*d.x+d.y*d.y))
 d.tx=d.x*f;d.ty=d.y*f
 if(built(6)&&d.home){
 const angle=artificialOrbitAngle()
 const px=artificialOrbit*Math.cos(angle),py=artificialOrbit*Math.sin(angle)
 if((d.x-px)**2+(d.y-py)**2<(d.x-d.tx)**2+(d.y-d.ty)**2){d.tx=px;d.ty=py}
 }
 if(d.home&&k===1)active++
 }else if(shipCargo){
 if(d.orePile>=0){d.orePile=-1;d.t=0}
 const angle=d.offset*tau,r=16+d.hover*.4
 d.tx=s.mothership.x+Math.cos(angle)*r;d.ty=s.mothership.y+Math.sin(angle)*r
 }else if(k===1){
 if(!b.state.orePiles?.[d.orePile]?.n){
  d.orePile=chooseOrePile(b,d,capacity);d.t=0
  if(d.orePile>=0)b.orePileClaims[d.orePile]++
 }
 surfaceCargo=b.state.orePiles?.[d.orePile]
 if(!surfaceCargo)continue
 const point=orePilePosition(b,d.orePile)
 d.tx=point.x;d.ty=point.y
 }else if(!mineable(b)){
 // Stage this fleet close to the cleared orbit, outside the replacement body.
 const slots=Math.max(1,b.holdSlots||0)
 const slot=((d.holdSlot??0)*(b.holdStride||1))%slots
 const turn=(slot+.5)/slots
 if(!b.left)d.holdTurn=turn
 const angle=turn*tau
 const r=b.size*1.23+d.hover
 d.tx=b.x+Math.cos(angle)*r;d.ty=b.y+Math.sin(angle)*r
 }else{
 if(!b.openFace[d.i]){
 const direction=d.offset<.5?1:-1
 let sector=d.i
 if(b.kind&&isExtractor(k)){
 const share=Math.max(1,Math.ceil(b.extractors/b.rim.length))
 if(!d.nextSectorSearch||s.clock>=d.nextSectorSearch){
 sector=nearestSector(b,d.i,direction,share,shoulderSpan*2)
 // Send a few miners to understaffed distant deposits. The remainder
 // hold position until their local shoulders open up.
 if(sector===d.i)sector=nearestSector(b,d.i,direction,Math.max(1,Math.ceil(share*.35)))
 d.nextSectorSearch=s.clock+.3+d.offset
 }
 if(sector===d.i){
 if(d.attached!==b){d.x+=b.driftX||0;d.y+=b.driftY||0}
 d.tx=d.x;d.ty=d.y
 continue
 }
 }else sector=nearestSector(b,d.i,direction)
 moveToMiningSector(d,b,sector)
 }
 if(b.kind)outerApproach(d,b)
 else{
 let angle=(d.i+d.offset)*tau/b.sectors+b.spin,r=d.hover+b.size*(b.target[d.i]+1-b.state.removed[d.i][b.target[d.i]]/b.unitsPerVein)/b.layers+(k===2?19:k>=4&&k!==5?14:2)
 d.tx=b.x+Math.cos(angle)*r;d.ty=b.y+Math.sin(angle)*r
 }
 }
 let dx=d.tx-d.x,dy=d.ty-d.y,l=Math.sqrt(dx*dx+dy*dy),move=travel[k]*(d.home?back:1)
 if(l>move+(shipCargo?5:k===1&&!returning?reach+(b===beaconSite?40:0):0)){
 d.x+=dx*move/l;d.y+=dy*move/l;continue}
 if(l<=move){d.x=d.tx;d.y=d.ty}
 if(returning){
 if(d.home){if(k===1)output[1]+=d.n;deliver(d.load,d.n,d.bag);d.bag=null;d.load=d.n=0;d.home=false;if(k===1)route(d,-1)}
 continue}
 if(k!==1&&!mineable(b))continue
 if(k!==1&&b.spinPeriod)d.attached=b
 if(k===1){
 const st=shipCargo||surfaceCargo
 if(!st.n)continue
 d.t+=dt
 if((b.rogue&&s.nextEvent<12)||built(1)||evolved(1)||st.n>=capacity||!b.available||d.t>=(b===beaconSite?3:6)){
 d.n=Math.min(capacity,st.n);d.home=true;d.t=0
 if(shipCargo){
  d.bag=loadOre(st,d.n);d.load=st.cash*d.n/st.n;st.n-=d.n;st.cash-=d.load
  markShipHandoff(d,+Object.keys(d.bag)[0]||0)
  if(!st.n)s.mothership.pickup=null
 }else{
  const {cash,bag}=takeSiteOre(b,d.orePile,d.n)
  d.bag=bag;d.load=cash
  b.orePileClaims[d.orePile]--;d.orePile=-1
 }
 b.collectedSinceSample=(b.collectedSinceSample||0)+d.n
 if((known('remote')&&rnd()<.2)||s.industry.mk[1]>=5&&rnd()<(s.industry.mk[1]===7?.5:.25)){
 output[1]+=d.n;deliver(d.load,d.n,d.bag);d.bag=null;d.load=d.n=0;d.home=false;route(d,-1)
 }
 }
 }else if(k===4){s.research.scans++}else if(k<4||k===5){
 if((d.t+=dt)>=timings[k]*drillEffort(b))extract(b,d)
 }
 }
 for(let b of bodies)loose+=siteLooseOre(b)
 if((elapsed+=dt)>=1){
 history.push([mined,delivered,elapsed,dropped,output.slice(),unitSeconds.slice()])
 output.fill(0);unitSeconds.fill(0)
 let span=history.reduce((n,h)=>n+h[2],0)
 while(history.length>1&&span-history[0][2]>=60)span-=history.shift()[2]
 let duration=history.reduce((n,h)=>n+h[2],0)
 ;[extraction,collection,demand]=[0,1,3].map(i=>history.reduce((n,h)=>n+h[i],0)/duration)
 elapsed=mined=delivered=dropped=0
 }
 sampleMaterialFlow(dt)
 if(dirty){dirty=false;menu()}
}
let followedSite=null
let followingMothership=null
function toggleMothershipFollow(){
 if(followingMothership)followingMothership=null
 else{
  const {x:shipX,y:shipY}=s.mothership
  followingMothership={x:shipX,y:shipY}
  tracking=false;followedSite=null
  x=-shipX;y=-shipY
  if(matchMedia('(max-width:800px)').matches)sky.scrollIntoView({block:'start'})
 }
 hud()
}
let followIndex=0
function trackedDrone(){return ships[followIndex]||ships[0]}
function cycleFollowedDrone(direction){
 if(!tracking||!ships.length)return
 followIndex=(followIndex+direction+ships.length)%ships.length
 hud()
}
let siteLockEnabled=true
function fit(){tracking=followingMothership=false;followedSite=null;x=y=0;zoom=1}
function lockSite(site){
 tracking=followingMothership=false
 followedSite={id:site.id,x:site.x,y:site.y}
}
function focusSite(id){
 const site=bodies[id]
 if(!site)return
 selected=id
 fit()
 x=-site.x;y=-site.y
 if(siteLockEnabled)lockSite(site)
 zoom=Math.max(.12,Math.min(256,Math.min(W,H)/(orbitalScale()*site.size*3.4)))
 menu()
}
function orbitalScale(){
 const reach=Math.max(365,...bodies.filter(unlocked).map(b=>b.r+(b.kind?b.size:0)))
 return Math.min(W/(reach+115)*.53,H/(reach+100)*.55)
}
function setFleetTarget(id){
 if(id!=null&&!validFleetTarget(bodies[id]))return
 s.fleetTarget=id
 rebalance(true)
 menu()
 save()
}
function sitePanel(){
 let b=bodies[selected],st=b.state
 const targeted=s.fleetTarget===selected
 const activeSite=bodies[s.fleetTarget]
 const miningFleet=count()>s.units[1]
 let html='<div class="fleetOrder">'+(targeted?'<small class="fleetTargetBadge">Fleet target</small>':'')+
  (miningFleet||targeted?'<button id="fleetOrder" '+(validFleetTarget(b)?'':'disabled')+'>'+(targeted?'Resume auto routing':'Send miners here')+'</button>':'')+
  (activeSite&&!targeted?'<p>Fleet target · '+activeSite.name+'</p>':'')+
  (!validFleetTarget(b)?'<p>'+(unlocked(b)?'Enable mining at this site first.':'This site is out of range.')+'</p>':'')+'</div>'
 if(!real&&validFleetTarget(b))html+='<div class="shipSite"><button '+(miningFleet?'':'class="shipLaunch" ')+'data-ship="mine">Mine with mothership</button><button data-ship="home">Return to Terra</button></div>'
 html+='<select id="site" aria-label="Mining site">'+bodies.map(q=>'<option value="'+q.id+'" '+(q===b?'selected':'')+'>'+q.name+' · '+(q.kind?q.kind+' · ':'')+(q.left?label(q):'Depleted')+(q.id===s.fleetTarget?' · Fleet target':'')+(unlocked(q)?'':' 🔒')+'</option>').join('')+'</select>'
 if(b.rogue)html+='<p>Use + to reserve drones. Loaded cargo returns safely. Collect loose ore before departure.</p>'
 html+='<article><b>'+(b.kind?b.kind+' · ':'')+Math.round(b.r)+' km · Drill power '+fmt(sitePower(b))+'</b>'
 if(b.kind)html+='<p>'+drillEffort(b)+'× drilling time per cycle at this site</p>'
 html+='<p id="siteInfo"></p>'+(b.rogue?'':'<div id="deposits"></div>')+'</article>'
 if(!unlocked(b))return html+'<p>Upgrade Communications to level '+(b.tier+1)+' in Colony.</p>'
 if(!b.left&&!b.rogue)return html
 html+='<div class="row">Priority<select id="priority" class="push">'+['Low','Normal','High'].map((a,i)=>'<option value="'+[.5,1,2][i]+'" '+(st.priority===[.5,1,2][i]?'selected':'')+'>'+a+'</option>').join('')+'</select></div><article><small>Reserved / routed</small>'
 for(let k=0;k<8;k++)if(s.units[k])html+='<div class="row assign">'+names[k]+'<strong class="push" id="assigned'+k+'"></strong><button data-remove="'+k+'">−</button><button data-add="'+k+'">+</button></div>'
 html+='<select id="quantity">'+[1,10,100,50000].map(n=>'<option value="'+n+'" '+(quantity===n?'selected':'')+'>'+(n===50000?'Max':n)+'</option>').join('')+'</select><button id="recall">Release reservations</button><button id="disable">'+(st.off?'Enable mining':'Stop mining & recall')+'</button></article><p>Reserve drones from the automatic pool. Loaded drones finish delivering first. Automatic haulers recover loose cargo even when mining stops.</p>'
 if(b.rogue)html+='<article><b>Planet deposits</b><div id="deposits"></div></article>'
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
 const loose=siteLooseOre(b)
 $('sector').textContent='Terra orbit · '+bodies.filter(unlocked).length+' in range'
 $('target').textContent=b.name
 $('fleetTargetBadge').hidden=s.fleetTarget!==selected
 const navName=$('siteNavName')
 if(navName.textContent!==b.name)navName.textContent=b.name
 $('bar').value=1-b.left/st.total;$('percent').textContent=(b.left?label(b):'Depleted')+' · '+Math.floor(100*(1-b.left/st.total))+'%'
 $('left').textContent=!unlocked(b)?'Out of range':b.left?(b.available?fmt(b.available)+' mineable · '+fmt(b.left-b.available)+' locked':'Needs '+fmt(nextPower(b))+' power'):loose?'Collecting cargo':(b.staged?'Holding for respawn · ':b.kind?'New '+b.kind.toLowerCase()+' in ':'New rock in ')+Math.ceil(respawnDelay()-st.delay)+'s'
 if(b.rogue)$('left').textContent=Math.ceil(s.nextEvent)+'s left · '+fmt(b.available)+' mineable'
 if(unlocked(b)&&wormholeProgress(b)>0)$('left').textContent='Wormhole arrival · '+Math.ceil(respawnDelay()-st.delay)+'s'
 if(b.kind&&unlocked(b)&&b.left&&!b.rim.length)$('left').textContent='Upgrade drill power to clear the surface'
 if(!$('siteInfo'))return
 let pins=Array(8).fill(0),routed=Array(8).fill(0),free=Array(8).fill(0)
 for(let d of ships){if(d.pin===selected)pins[d.k]++;if(d.id===selected)routed[d.k]++;if(d.pin<0)free[d.k]++}
 $('siteInfo').textContent=b.available+' mineable · '+loose+' awaiting pickup'+(b.available?' · ~'+Math.round(cycle(b))+'s per trip':b.left?' · Upgrade drill power in Colony':'')
 $('deposits').innerHTML=minerals.map(([name,hp,req,price,hue,sat],i)=>!b.counts[i]?'':'<div style="margin-top:10px"><b style="color:hsl('+hue+' '+sat+'% 73%)">◆ '+name+'</b> · '+b.counts[i]+' left<p>₡'+fmt(price*value()*(i===6&&won(3)?1.1:1),1)+' · '+fmt(hp)+' hardness<br>'+(req>sitePower(b)?'🔒 Needs '+fmt(req)+' power':cycles(i,b)+' cycle'+(cycles(i,b)===1?'':'s')+' per ore')+'</p></div>').join('')
 document.querySelectorAll('[data-add]').forEach(el=>{
 let k=+el.dataset.add;$('assigned'+k).textContent=pins[k]+' / '+routed[k];el.disabled=!free[k]||st.off;el.previousElementSibling.disabled=!pins[k]})
}
function cost(i,n){
 let u=s.units[i],sum=0
 const discount=1-.03*s.builds[4]-(built(4)?.1:0)
 // Price each unit separately so bulk orders follow the same per-type curve.
 for(let j=u;j<u+n;j++){
 const regular=base[i]*(1+j/4)**2.75
 // Discount the first miners after the five starter drones.
 const price=i===0&&j<10?[3,5,8,12,18,27,40,60,90,130][j]:regular
 sum+=Math.ceil(price*discount)
 }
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
 if(!available(i)||count()+batch>cap()||s.cash<price||!enough(droneParts(i,batch)))return
 spend(droneParts(i,batch));s.cash-=price;s.units[i]+=batch;syncFleet()
 }else{
 if((i===5&&s.range>=maxRange)||(i<3&&!lab())||s.cash<upgrade(i)||(i===3&&cap()===50000))return
 if(!enough(oreCost(i)))return
 spend(oreCost(i));s.cash-=upgrade(i)
 if(i===6){s.powerLevel++;for(let b of bodies)survey(b);rebalance()}
 else if(i===5){s.range++;rebalance();fit()}else if(i===3)s.bays++;else if(i===4)s.storage++;else s.tech[i]++
 }
 menu()
}
// Lifetime cores gate nanites. Only the unallocated balance is spendable.
const perks=[
 ['offline','Deep sleep',1,'Add one hour to the offline mining limit.',true],
 ['convoy','Launch convoy',1,'Start each run with four miners and a hauler in drop mode. Adds four miners and a hauler now.'],
 ['yield','Ore premium',1,'Add 20% to the base value of newly mined ore.',true],
 ['lab','Research archive',2,'Keep the research lab open from the start of every run.'],
 ['gate','Return gate',3,'Loaded miners and haulers fly back to Terra at four times their normal speed.'],
 ['beacon','Asteroid beacon',2,'Call in another asteroid 15 seconds after the last pickup instead of waiting 90 seconds.']
]
// The same prerequisite graph drives the view and purchase checks.
const branches=[
 ['Extraction','yield',[0,5],'#65efcb'],
 ['Transport','convoy',[1,7],'#ffc165'],
 ['Engineering','lab',[2,3],'#ff8ca4'],
 ['Operations','offline',[4,6],'#b79aff']
]
const paths=[
 [['auger','Deep augers',1,'Miners drill 25% faster.'],['shuttle','Shuttle drives',2,'Miners fly 50% faster on both legs of a trip.']],
 [['bins','Cargo racks',1,'Add 8 ore to each hauler before other capacity bonuses.'],['freight','Express freight',2,'Haulers fly 50% faster in both directions.']],
 [['focus','Focused beam',2,'Laser rigs drill 35% faster.'],['prism','Split beam',3,'Laser rigs strike a second nearby sector every cycle.']],
 [['swarm','Rapid assembly',2,'Nanites drill 50% faster.'],['nanoDrive','Ion swarm',3,'Nanites fly twice as fast.']],
 [['spectra','Spectrometers',1,'Increase the ore value bonus from surveyors by 50%.'],['assay','Deep assay',2,'Double the original surveyor bonus instead of +50%.']],
 [['fuse','Short fuse',1,'Demolition drones blast 30% faster.'],['fracture','Fracture wave',3,'Increase each blast from 9 to 15 sectors.']],
 [['relay','Relay network',1,'Increase the support drilling bonus by 50%.'],['amplify','Amplifiers',3,'Double the original support bonus instead of +50%.']],
 [['field','Wide field',1,'Each gravity drone adds 20 km of pickup range instead of 12 km.'],['horizon','Event horizon',2,'Increase the pickup range cap from 80 to 160 km.']]
]
const parentSkill={}
for(const [,root,classes] of branches)for(const k of classes){
 const [first,second]=paths[k]
 perks.push(first,second)
 parentSkill[first[0]]=root
 parentSkill[second[0]]=first[0]
}
parentSkill.gate='convoy'
parentSkill.beacon='offline'
const shipPrestigePaths=[
 ['Cargo','#ffcf83',[
  ['shipBays','Expanded Bays',1,'Permanently add 24 ore to the mothership hold.',1],
  ['shipDepot','Orbital Depot',3,'Enable Auto handoff in the Ship panel. Haulers fly to the mothership to collect queued loads while it keeps mining.',1]
 ]],
 ['Prospecting','#74efd3',[
  ['shipProspect','Prospector',1,'Mothership cargo earns 25% more credits and new survey pockets contain 50% more ore.',1],
  ['shipVeins','Deep Veins',3,'After Fracture Drill research, expose up to two higher mineral tiers at a nearby site. The fleet can keep mining them after you leave, until the site respawns.',1]
 ]],
 ['Fleet Support','#c6a7ff',[
  ['shipCommand','Fleet Commander',1,'Drones at the site your mothership is mining deal 20% more drill damage.',1],
  ['shipBeacon','Logistics Beacon',3,'While the mothership is near its assigned site, haulers there get +40 km pickup reach and a 3-second partial-load wait instead of 6 seconds.',1]
 ]]
]
const industrialPaths=[
 ['Research',[['archive','Blueprint archive',2,'Keep your first two completed projects per level after prestige, in completion order.',10],['campus','Permanent campus',3,'Retain one Research Center level after prestige per level.',8]]],
 ['Production',[['industry','Industrial expertise',1,'+10% factory production per level.',20],['recycle','Recycling',2,'+2% chance per batch to recover its inputs per level.',15],['temporal','Temporal processing',2,'+10% offline factory throughput per level.',10]]],
 ['Construction',[['assembly','Efficient assembly',1,'−2% drone materials per level, rounded per unit. Minimum one of each input.',20],['engineering','Mega engineering',2,'−2% stage materials per level.',15],['inherit','Industrial inheritance',3,'Keep one additional level of each Colony upgrade after prestige per level.',10]]],
 ['Fleet control',[['logistics','Advanced logistics',1,'+15% hauler capacity per level.',15],['smart','Smart manufacturing',2,'Set output limits in Terra factories.',1],['shipyard','Automated shipyards',3,'Select drone classes in Retrofits. Build one per selected class every five seconds when affordable.',1]]]
]
for(const path of [...shipPrestigePaths.map(([, ,path])=>path),...industrialPaths.map(([,path])=>path)])path.forEach(([id,name,price,info,max],i)=>{
 perks.push([id,name,price,info,max>1,max])
 if(i)parentSkill[id]=path[i-1][0]
})
const maxed=id=>(s.perks[id]||0)>=(skill(id)[5]||(skill(id)[4]?Infinity:1))
const skill=id=>perks.find(p=>p[0]===id)
const readySkill=id=>!parentSkill[id]||!!s.perks[parentSkill[id]]
let inspecting='yield'
function node(id){
 const [,title,cost,,repeat]=skill(id),n=s.perks[id]||0
 const owned=maxed(id),ready=readySkill(id)
 const status=owned?(repeat?'✓ Max':'✓ Owned'):n?'Level '+n:ready?'':'Locked'
 const price=owned?'':'<strong class="nodeCost" aria-label="'+cost+' '+(cost===1?'core':'cores')+'"><span aria-hidden="true">✧ </span>'+cost+'</strong>'
 return '<button class="node '+(n?'learned':ready?'readyNode':'')+'" data-skill="'+id+'" aria-pressed="'+(id===inspecting)+'">'+title+'<span class="nodeMeta">'+price+(status?'<small>'+status+'</small>':'')+'</span></button>'
}
function showTree(){
 const tree=$('skillMap'),y=tree.scrollTop
 tree.innerHTML=branches.map(([name,root,classes,color])=>{
 const extra=root==='convoy'?'gate':root==='offline'?'beacon':null
 return '<div class="branch" style="--path:'+color+'"><h3>'+name+'</h3>'+node(root)+'<div class="fork">'+classes.map(k=>
 '<div class="lane"><div class="emblem" style="background-position:'+((k%4)*100/3)+'% '+(k<4?0:100)+'%"></div><b>'+names[k]+'</b>'+paths[k].map(p=>node(p[0])).join('')+'</div>').join('')+'</div>'+(extra?'<div class="sideSkill"><small>Also from '+skill(root)[1]+'</small>'+node(extra)+'</div>':'')+'</div>'
 }).join('')
 tree.insertAdjacentHTML('afterbegin',industrialPaths.map(([name,path])=>'<div class="branch" style="--path:#f8c679"><h3>'+name+'</h3>'+path.map(([id])=>node(id)).join('')).map(h=>h+'</div>').join(''))
 tree.insertAdjacentHTML('afterbegin','<div class="branch"><h3>Mothership</h3><div class="shipPrestigePaths">'+shipPrestigePaths.map(([name,color,path])=>'<div class="lane" style="--path:'+color+'"><b>'+name+'</b>'+path.map(([id])=>node(id)).join('')+'</div>').join('')+'</div></div>')
 tree.scrollTop=y
 const [id,title,price,info,repeat]=skill(inspecting),owned=maxed(id),need=parentSkill[id]
 const buy=$('learn')
 $('coreCount').textContent=fmt(balance())+' available · '+fmt(s.cores)+' earned'
 $('skillName').textContent=title+(repeat?' · Level '+(s.perks[id]||0)+(skill(id)[5]?' / '+skill(id)[5]:''):'')
 $('skillInfo').textContent=info+(id==='yield'?' Current bonus +'+20*(s.perks.yield||0)+'%.':id==='offline'?' Current limit '+offlineHours()+' hours.':'')
 const k=paths.findIndex(path=>path.some(p=>p[0]===id))
 if((k===4||k===6)&&s.units[k]){
 const bonus=p=>'+'+(100*classBoost(s.units[k],k,p)).toFixed(2)+'%'
 $('skillInfo').textContent+=' '+s.units[k]+' '+names[k].toLowerCase()+' drones · '+bonus(s.perks)+(owned?'':' → '+bonus({...s.perks,[id]:1}))+'.'
 }
 buy.disabled=!!(real||owned||!readySkill(id)||balance()<price)
 buy.dataset.perk=id
 buy.textContent=owned?'✓ Owned':!readySkill(id)?'Requires '+skill(need)[1]:real?'Demo only':(repeat?'Upgrade':'Unlock')+' · '+price+' core'+(price===1?'':'s')
}
const balance=()=>s.cores-perks.reduce((n,[id,,price])=>n+(s.perks[id]||0)*price,0)
const offlineHours=()=>8+(won(6)?1:0)+(s.perks.offline||0)
const returnSpeed=()=>during(3)||built(5)?1e9:(s.perks.gate?4:1)*(1+.25*s.builds[5])
const respawnDelay=()=>s.perks.beacon?15:90
const coreOre=38400
function coreProgress(){
 const extraction=(s.ore||0)*.18/coreOre
 const completion=Math.max(0,s.stage-1)*.02
 // Keep any whole cores already available under the old rules.
 return Math.max(s.coreFloor||0,extraction+completion)
}
const reward=()=>Math.floor(coreProgress()+1e-9)
function prestigeProgressHud(){
 const button=$('reset')
 if(!button)return
 const earned=reward(),progress=coreProgress()
 $('coreMining').textContent=fmt(s.ore)+' ore mined · '+fmt(s.stage-1)+' sites cleared'
 $('coreProgress').value=Math.max(0,progress-earned)
 $('coreNext').textContent=fmt(Math.max(0,progress-earned)*100,1)+'% toward the next core'
 button.disabled=!!(!earned||real)
 button.textContent='Prestige for '+fmt(earned)+' core'+(earned===1?'':'s')
}
function prestigePanel(){
 let html='<article class="core"><small>Available cores</small><h1>✧ '+fmt(balance())+'</h1><p id="coreMining"></p><progress id="coreProgress" max="1" aria-label="Progress toward the next core"></progress><p id="coreNext"></p><p>Mine 38,400 ore for 0.18 cores of progress. Fully clearing a site adds 0.02. Prestige awards whole cores.</p><p>Reset your fleet, credits and sites. Keep up to '+perkLevel('inherit')+' levels per Colony upgrade. Keep cores, stock, factories, structures and achievements. Research resets except for the first '+(2*perkLevel('archive'))+' projects and '+perkLevel('campus')+' center levels. Data and active projects reset.</p><button id="reset"></button></article><button id="openTree">✧ Open skill tree</button><p>'+perks.filter(([id])=>s.perks[id]).length+' / '+perks.length+' skills learned · Permanent across resets</p>'
 html+='<button class="pathLink" data-path="shipBays" style="--path:#74efd3"><b>Mothership</b><span>Cargo · Prospecting · Support ↗</span></button>'
 for(const [name,path] of industrialPaths)html+='<button class="pathLink" data-path="'+path[0][0]+'" style="--path:#f8c679"><b>'+name+'</b><span>Industry ↗</span></button>'
 for(const [name,root,classes,color] of branches){
 html+='<button class="pathLink" data-path="'+root+'" style="--path:'+color+'"><b>'+name+'</b><span>'+classes.map(k=>names[k]).join(' · ')+' ↗</span></button>'
 }
 return html
}
function addConvoy(){
 s.units[0]+=4;s.units[1]++;s.drop=true
 while(count()>cap())s.bays++
}
function unlockPerk(id){
 const perk=perks.find(p=>p[0]===id)
 if(real||!perk||!readySkill(id)||balance()<perk[2]||maxed(id))return
 if(id==='convoy'&&count()>49995){alert('Make room for five drones by prestiging first.');return}
 s.perks[id]=(s.perks[id]||0)+1
 if(id==='convoy'){addConvoy();syncFleet()}
 menu();save()
}
function prestige(){
 let gain=reward()
 if(real||!gain||!confirm('Prestige for '+gain+' core(s)? Reset drones, credits, cargo, asteroids, Colony upgrades, data and active projects. Keep archived blueprints and permanent campus levels. Factory levels, retrofits, stock, structures, inherited levels and unused cores carry over.'))return
 const previous=s
 s={...fresh(),research:retainResearch(previous.research),industry:s.industry,stock:s.stock,builds:s.builds,awards:s.awards,cleared:s.cleared,diamonds:s.diamonds,cores:s.cores+gain,perks:{...s.perks}}
 s.miningRegion=previous.miningRegion
 const keep=perkLevel('inherit')
 for(let key of ['bays','storage','powerLevel','range'])s[key]=Math.min(keep,previous[key]||0)
 s.tech=previous.tech.map(v=>Math.min(keep,v))
 if(s.perks.convoy)addConvoy()
 checkAwards()
 world();save();$('scroll').scrollTop=0
}
function fleetStats(){
 const span=history.reduce((sum,h)=>sum+h[2],0)
 const number=n=>n.toLocaleString('en',{maximumFractionDigits:2})
 const row=(label,text)=>'<div class="material"><span>'+label+'</span><strong>'+text+'</strong></div>'
 for(let i=0;i<8;i++){
 const el=$('work'+i)
 if(!el)continue
 let n=s.units[i],html=''
 if(i===4||i===6||i===7){
 const metric=i===7?pickupRange:v=>v?(1+classBoost(v,i))*[1,1.15,1.3,1.5][tierSteps(i)]-1:0
 const format=v=>i===7?'+'+v+' km':'+'+number(v*100)+'%'
 const title=i===7?'Hauler pickup range':i===6?'Fleet drilling speed':'Ore value'
 html=row(title,format(metric(n)))+row('After buying '+batch,format(metric(n+batch)))
 html+='<p>'+(i===7?(metric(n)===rangeLimit()?'Maximum range reached.':'Range caps at '+rangeLimit()+' km.'):'Fleet-wide · Diminishing returns')+'</p>'
 }else{
 if(i!==1)html=row(i===5?'Blast interval':'Drill cycle',number(intervalFor(i)/drilling())+' s')
 else html=row('Total cargo capacity',fmt(n*hold())+' ore')
 if(n){
 let amount=0,seconds=0
 for(let h of history){amount+=h[4][i];seconds+=h[5][i]}
 html+=row(i===1?'Delivered by haulers':'Mined by '+names[i].toLowerCase()+'s',seconds?number(amount*60/span)+' ore/min':'Measuring…')
 html+=row('Average per drone',seconds?number(amount*60/seconds)+' ore/min':'—')
 }}
 if([0,1,3].includes(i))html+=row('Flight speed',number(flight()*speedFactor(i))+' km/s')
 const learned=paths[i].filter(([id])=>s.perks[id]).map(p=>p[1])
 if(learned.length)html+='<p class="learnedList">✧ '+learned.join(' · ')+'</p>'
 if(el.innerHTML!==html)el.innerHTML=html
 }
}
function menu(){
 const panels=real?[['Fleet',0],['Colony',1],['Sites',2],['Prestige',3]]:[['Ship',7],['Fleet',0],['Colony',1],['Sites',2],['Prestige',3]]
 $('tabs').style.gridTemplateColumns='repeat('+panels.length+',minmax(0,1fr))'
 $('tabs').innerHTML=panels.map(([name,i])=>'<button class="'+(tab===i?'on':'')+'" aria-pressed="'+(tab===i)+'" data-tab="'+i+'">'+name+'</button>').join('')
 $('dispatchControls').hidden=tab!==0&&tab!==2
 let html=''
 if(!tab){
 html='<div class="row"><small>Build quantity</small><select class="push" id="batch">'+[1,10,100,1000].map(n=>'<option '+(n===batch?'selected':'')+' value="'+n+'">×'+n+'</option>').join('')+'</select></div>'
 if(!real&&s.units[1]&&!s.drop)html+='<button class="shipLaunch" data-ship="drop">Let haulers collect ore</button>'
 html+='<button id="scienceLink" data-study="haul"></button><p>Rates use the last minute of game time, including travel and idle time.</p>'
 let info=['Up to '+strikeCount(0)+' sectors per cycle.',hold()+' ore per trip · '+Number(speedFactor(1).toFixed(2))+'× speed','Up to '+strikeCount(2)+' sectors · drops ore','Up to '+strikeCount(3)+' sectors · drops ore','Increases the value of newly mined ore','Hits up to '+strikeCount(5)+' blocks per blast','Boosts fleet drilling speed','Extends hauler pickup range']
 for(let i of [0,1,2,4,5,6,7,3]){
 html+='<article class="unit" style="--accent:'+colors[i]+'"><div class="row"><div class="ship" style="background-position:'+((i%4)*100/3)+'% '+(i<4?0:100)+'%"></div><div><b>'+names[i]+' · Mk '+(1+s.industry.mk[i])+'</b><p>'+info[i]+'</p></div><strong class="push">'+s.units[i]+'</strong></div>'
 if(available(i)||s.units[i])html+='<div id="work'+i+'"></div>'
 if(i===1)html+=haulSelect()
 if(!i)html+='<button id="mode" '+(s.units[1]?'':'disabled')+'>Cargo · '+(s.drop?'Drop for haulers':'Deliver to Terra')+' ⇄</button><p>'+(s.units[1]?'Switch delivery mode for new ore.':'Build a hauler to enable ore drops.')+'</p>'
 html+=available(i)?'<div id="parts'+i+'"></div><button data-buy="'+i+'"></button></article>':'<button data-study="'+droneTech[i]+'">Research · '+projectMap[droneTech[i]][1]+' ↗</button></article>'
 }}
 if(tab===1){
 html=surfaceLink()+'<button data-tab="5">Orbital projects</button><div id="stock"></div>'
 for(let i of [6,5,3,4,0,1,2]){
 if(!i){html+='<small>Research lab · '+(lab()?'Online':s.ore+' / 1,000 ore mined')+'</small>';if(!lab())break}
 if(i===6){
 let next=minerals[s.powerLevel+1]
 html+='<article><b>Drill power · '+fmt(power())+'</b><p>'+(next?'Upgrade to '+fmt(next[2])+' power to mine '+next[0]+'. Each drilling cycle removes your power from block hardness.':'All minerals unlocked.')+'</p>'+(next?'<div id="need6"></div><button data-buy="6"></button>':'')+'</article>'
 continue}
 const bonus=extra=>'+'+((techFactor(i,extra)-1)*100).toLocaleString('en',{maximumFractionDigits:2})+'%'
 const totals=i<3?'<p>Total bonus '+bonus(0)+' → <strong class="upgradeNext">'+bonus(1)+'</strong></p>':''
 html+='<article><b>'+projects[i]+' · Lv. '+(level(i)+(i===5?1:0))+'</b><p>'+details[i]+'</p>'+totals+'<div id="need'+i+'"></div><button data-buy="'+i+'"></button></article>'
 }}
 if(tab===2)html=sitePanel()
 if(tab===3)html=prestigePanel()
 if(tab===4)html='<article id="stats"></article><article><b>Swarm demo</b><p>Try a large fleet in a separate simulation. Your regular game stays frozen.</p>'+[1000,10000,25000,50000].map(n=>'<button data-test="'+n+'">'+fmt(n)+' drones</button>').join('')+'</article>'
 if(tab===5)html=surfaceLink()+worksPanel()+'<div id="stock"></div>'
 if(tab===6)html='<div id="awards"></div>'
 if(tab===7)html=mothershipPanel()
 if($('scroll').dataset.tab!==String(tab)){$('scroll').scrollTop=0;$('scroll').dataset.tab=tab}
 $('panel').innerHTML=html
 $('strategy').value=s.strategy
 $('miningRegion').value=s.miningRegion
 if($('priority'))$('priority').onchange=e=>{bodies[selected].state.priority=+e.target.value;rebalance()}
 if($('quantity'))$('quantity').onchange=e=>quantity=+e.target.value
 if($('site'))$('site').onchange=e=>focusSite(+e.target.value)
 if($('haulMode'))$('haulMode').onchange=e=>{s.industry.route=+e.target.value;menu();save()}
 if($('batch'))$('batch').onchange=e=>{batch=+e.target.value;hud()}
 hud()
}
function hud(){
 systemsHud()
 mothershipHud()
 prestigeProgressHud()
 industryHud();scienceHud();if(!tab)fleetStats()
 $('money').textContent='₡ '+fmt(s.cash);$('fleet').textContent=count()+' / '+cap()+' drones'
 $('rate').textContent='+₡ '+fmt(rate)+'/s'
 siteHud()
 $('status').textContent=paused?'Paused':real?'Demo • save frozen':'● Mining · autosave'
 $('follow').textContent=tracking?'Stop tracking':'Follow drone'
 $('follow').disabled=!ships.length
 $('followSteps').hidden=!tracking
 if(tracking&&trackedDrone())$('followStatus').textContent=names[trackedDrone().k]+' · '+(followIndex+1)+' / '+ships.length
 $('pause').textContent=paused?'Resume':'Pause'
 document.querySelectorAll('[data-buy]').forEach(el=>{
 let i=+el.dataset.buy,p=tab?upgrade(i):cost(i,batch),full=tab?(i===3&&cap()===50000||i===5&&s.range===maxRange):count()+batch>cap()
 if(!tab&&$('parts'+i))$('parts'+i).innerHTML=requirements(droneParts(i,batch))
 if(tab===1&&$('need'+i))$('need'+i).innerHTML=requirements(oreCost(i))
 el.disabled=full||s.cash<p||!enough(tab?oreCost(i):droneParts(i,batch));el.textContent=i===6&&tab===1&&p===0?'Emergency copper research · Free':full&&i===5?'All orbits unlocked':full?(cap()===50000?'Maximum fleet':'Expand docks in Colony'):(tab?'Upgrade':'Build ×'+batch)+' · ₡ '+fmt(p)})
 let capacity=s.units[1]*hold()*flight()*speedFactor(1)/((1+1/returnSpeed())*(bodies.filter(unlocked).reduce((n,b)=>n+b.r,0)/bodies.filter(unlocked).length-dockRadius))
 let deficit=demand-capacity
 $('metrics').innerHTML='<small>Logistics</small>'+[['Extraction',extraction.toFixed(2)+'/s'],['Haul capacity ≈',capacity.toFixed(2)+'/s'],['Delivered',collection.toFixed(2)+'/s'],['Loose ore',fmt(loose)],['Haulers busy',s.units[1]?Math.round(active/s.units[1]*100)+'%':'—'],['Miners active',s.units[0]?Math.round(working/s.units[0]*100)+'%':'—']].map(([a,b])=>'<div>'+a+'<b>'+b+'</b></div>').join('')+(loose&&deficit>0?'<em>Shortfall ≈ '+deficit.toFixed(2)+'/s</em>':'')
 if($('status').title==='Save unavailable')$('status').textContent='Save unavailable'
 if($('stats'))$('stats').innerHTML='<b>Expedition log</b><p>Credits earned · '+fmt(s.total)+'<br>Cleared asteroids · '+(s.stage-1)+'<br>Drill power · '+fmt(power())+'<br>Lifetime cores · '+s.cores+'<br>Offline limit · '+offlineHours()+' h</p>'
 updateTutorial()
}

let W,H,scale,stars=Array.from({length:1300},()=>[rnd(),rnd(),rnd()]),bg
const art={}
art.terra=new Image()
art.terra.src='terra.png'
const outerDisks=[]
const outerDetailPatches=[]
art.outerDetail=new Image()
art.outerDetail.src='outer-surfaces.png'
art.outerSurface=new Image()
art.outerSurface.onload=()=>{
 const image=art.outerSurface,tiles=document.createElement('canvas')
 const width=tiles.width=image.naturalWidth,height=tiles.height=image.naturalHeight
 const ctx=tiles.getContext('2d')
 ctx.drawImage(image,0,0)
 const pixels=ctx.getImageData(0,0,width,height).data
 for(let i=0;i<4;i++){
 const left=Math.floor(i%2*width/2),right=Math.floor((i%2+1)*width/2)
 const top=Math.floor(Math.floor(i/2)*height/2),bottom=Math.floor((Math.floor(i/2)+1)*height/2)
 let x1=right,x2=left,y1=bottom,y2=top
 for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
 if(pixels[(y*width+x)*4+3]<175)continue
 x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y)
 }
 outerDisks[i]=x1<x2&&y1<y2?{x:x1,y:y1,width:x2-x1+1,height:y2-y1+1}:null
 }
 for(const body of bodies)if(body.kind){body.dirty=true;body.nextPaint=0}
}
art.outerSurface.src='outer-globes.png'
for(const name of ['nebula','worlds','drones','dock']){
 const img=art[name]=new Image()
 img.onload=()=>{if(name==='nebula')W=0;if(name==='worlds')for(let b of bodies)b.dirty=true}
 img.src=name+'.png'
}
$('scan').onclick=()=>{
 scanning=!scanning;$('scan').setAttribute('aria-pressed',String(scanning))
 for(let b of bodies)b.dirty=true
}
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let scanning=false,phase=0,delivery=0,pulse=0,previousIncome=0
function sprite(ctx,img,id,cols,r){
 const w=(img.naturalWidth||img.width)/cols,h=(img.naturalHeight||img.height)/2
 if(w)ctx.drawImage(img,id%cols*w,Math.floor(id/cols)*h,w,h,-r,-r,2*r,2*r)
}
function arc(r,a,b,color,width){
 c.beginPath();c.arc(0,0,r,a,b);c.strokeStyle=color;c.lineWidth=width/scale;c.stroke()
}
function glow(r,color){
 let f=c.createRadialGradient(0,0,0,0,0,r)
 f.addColorStop(0,color);f.addColorStop(1,'transparent')
 c.fillStyle=f;c.fillRect(-r,-r,r*2,r*2)
}
const arrivalWindow=4.5
function wormholeProgress(b){
 if(!b.kind||b.left||siteLooseOre(b))return 0
 return Math.max(0,Math.min(1,1-(respawnDelay()-b.state.delay)/arrivalWindow))
}
function drawWormholeArrival(b,r,progress){
 if(!(progress>0))return
 const aperture=r*.88
 const energy=Math.sin(Math.PI*progress)
 const turn=motion.matches?0:progress*tau*.83
 c.save()
 const opacity=c.globalAlpha
 c.globalAlpha=opacity*energy*.8
 c.save();c.rotate(-.22);c.scale(1,.38)
 glow(aperture*1.44,'#785affeb')
 for(let i=0;i<5;i++){
 const size=aperture*(.4+i*.18)
 arc(size,turn+i*.82,turn+i*.82+4.2,i%2?'#8ff2ff':'#b9a2ff',i<2?1.3:2.4)
 }
 for(let i=0;i<34;i++){
 const a=turn*.55+i*tau/34
 const radius=aperture*(.98+.14*Math.sin(i*9))
 c.fillStyle=i%3?'#b3ecff':'#e3a7ff'
 c.beginPath();c.arc(radius*Math.cos(a),radius*Math.sin(a),Math.max(1/scale,r*.004),0,tau);c.fill()
 }
 c.restore()
 const emergence=Math.max(0,(progress-.14)/.86)
 const eased=emergence*emergence*(3-2*emergence)
 const disk=outerDisks[b.id-asteroidCount]
 if(disk&&eased>0){
 const radius=r*92/120*eased
 c.globalAlpha=opacity*Math.min(1,eased*2)
 const y=r*.21*eased*(1-eased)
 c.save();c.translate(0,y);c.rotate(b.spin)
 c.drawImage(art.outerSurface,disk.x,disk.y,disk.width,disk.height,-radius,-radius,2*radius,2*radius)
 c.restore()
 }
 c.globalAlpha=opacity*energy*.7
 c.rotate(-.22);c.scale(1,.38)
 arc(aperture,0,Math.PI,'#95e8ff',2.5)
 arc(aperture*.91,.2,Math.PI-.15,'#c3a1ff',1.25)
 c.restore()
}
const oreFragments=[]
function oreFragment(ore){
 if(oreFragments[ore])return oreFragments[ore]
 const sprite=document.createElement('canvas')
 sprite.width=sprite.height=32
 const g=sprite.getContext('2d'),[,,,,hue,saturation]=minerals[ore]
 function facet(points,light){
  g.beginPath();g.moveTo(...points[0])
  for(const point of points.slice(1))g.lineTo(...point)
  g.closePath()
  g.fillStyle='hsl('+hue+' '+Math.max(saturation,30)+'% '+light+'%)';g.fill()
 }
 facet([[3,16],[11,5],[21,3],[29,13],[25,24],[16,29],[6,24]],30)
 facet([[3,16],[11,5],[21,3],[17,15]],75)
 facet([[21,3],[29,13],[25,24],[17,15]],49)
 facet([[3,16],[17,15],[25,24],[16,29],[6,24]],39)
 facet([[11,5],[21,3],[17,8],[8,12]],91)
 return oreFragments[ore]=sprite
}
function drawLooseOre(b,r){
 const detail=Math.min(1,r*scale/110)
 const closeSize=Math.min(11,Math.max(3.5*scale,5))
 const size=(1.4+(closeSize-1.4)*detail*detail*(3-2*detail))/scale
 const piles=b.state.orePiles||[]
 for(let index=0;index<piles.length;index++){
  const pile=piles[index]
  if(!pile?.n)continue
  const point=orePilePosition(b,index)
  if(Math.abs((point.x+x)*scale)>W/2+32||Math.abs((point.y+y)*scale)>H/2+32)continue
  const count=Math.min(pile.n,detail>.65?5:detail>.25?3:1)
  const spread=Math.min(19,Math.max(5,size*2))
  let ore=0,through=pile.ores[0]
  for(let i=0;i<count;i++){
   const unit=Math.floor((i+.5)*pile.n/count)
   while(ore<9&&unit>=through)through+=pile.ores[++ore]
   const angle=i*2.4+index*.7+b.spin
   const distance=i?spread*Math.sqrt(i/count):0
   const floatX=Math.sin(index+i+phase*.8)*spread*.17
   const floatY=Math.cos(index+i+phase*.7)*spread*.17
   const width=size*(.78+(i%4)*.16)
   c.save();c.translate(point.x-b.x+Math.cos(angle)*distance+floatX,point.y-b.y+Math.sin(angle)*distance+floatY)
   c.rotate(i*1.7+phase*.35)
   c.drawImage(oreFragment(ore),-width/2,-width/2,width,width)
   c.restore()
  }
 }
}
function tag(name,ore,offset,highlight){
 c.save();c.scale(1/scale,1/scale);c.translate(0,offset*scale)
 c.font='600 12px system-ui';c.textAlign='center'
 const w=c.measureText(name+'   '+ore).width+23
 c.fillStyle='#050e1de6';c.strokeStyle=highlight?'#66f5d18c':'#9cbad335';c.lineWidth=1
 c.beginPath();c.roundRect(-w/2,-12,w,25,6);c.fill();c.stroke()
 c.fillStyle='#f2f7ff';c.fillText(name,-c.measureText('   '+ore).width/2,4)
 c.fillStyle=highlight?'#69f5d1':'#aac1d6';c.fillText(ore,c.measureText(name+'   ').width/2,4)
 c.restore()
}
function orbitArt(){
 const [ring,lift,beam]=s.builds
 const ringRadius=dockRadius+48
 for(let i=0;i<ring;i++){
 let a=i*tau/10+phase*.035
 arc(ringRadius,a,a+.55,'#263b53',4)
 arc(ringRadius,a,a+.55,'#9cbbce',1.5)
 arc(ringRadius+4,a+.04,a+.51,'#479fbb',.8)
 for(let j=0;j<5;j++){
 c.save();c.rotate(a+.035+j*.12);c.translate(ringRadius,0)
 orbitalPanel(5,12,'#3387b0');c.restore()
 }
 }
 if(lift){
 c.save();c.rotate(.9)
 const hub=432+lift*8
 c.strokeStyle='#5b7797';c.lineWidth=2
 c.beginPath();c.moveTo(404,-3);c.lineTo(hub,-2);c.moveTo(404,3);c.lineTo(hub,2);c.stroke()
 c.translate(411+(hub-411)*(.5+.45*Math.sin(phase*.8)),0)
 orbitalHull(5,4,'#ffd394');c.restore()
 c.save();c.rotate(.9);c.translate(hub,0);orbitalHull(9,8,'#ffd394');c.restore()
 }
 if(beam){
 for(let i=0;i<beam;i++){
 c.save();c.rotate(i*tau/10-phase*.07);c.translate(dockRadius+27,0)
 orbitalHull(7,5,'#d7a4ff')
 c.strokeStyle='#e4c7ff';c.lineWidth=1.6
 c.beginPath();c.ellipse(7,0,3,7,0,-Math.PI/2,Math.PI/2);c.stroke();c.restore()
 }
 if(s.builds[2])for(let b of bodies)if(b.state.n){
 const tx=b.x,ty=b.y
 c.strokeStyle='#ac88fb73';c.beginPath();c.moveTo(0,0);c.lineTo(tx,ty);c.stroke()
 c.fillStyle='#ffdfad';let f=1-phase%1;c.fillRect(tx*f,ty*f,4,4)}
 }
}
function eventArt(inOrbit){
 if(!s.event||during(5))return
 const spatial=s.event.id>=2&&s.event.id<=5
 if(spatial!==inOrbit)return
 c.save()
 let id=s.event.id,t=phase
 if(id===0){
 for(let i=0;i<60;i++){
 let x=W*((i*.618+t*.12)%1),y=H*((i*.467+t*.21)%1)
 c.strokeStyle='#ffb7688c';c.beginPath();c.moveTo(x-10,y-12);c.lineTo(x,y);c.stroke()
 c.fillStyle='#fff2ac';c.fillRect(x,y,2,2)
 }
 }else if(id===1||id===6){
 c.translate(W*.5,0);glow(W*.64,(id===1?'#ff913b':'#905aff')+'66')
 }else{
 // Travel through the gap inside Kestrel's orbit using simulation time.
 const progress=1-s.nextEvent/90
 const angle=bodies[0].angle+orbitTime()*naturalOrbitSpeed+1.15+progress*1.65
 const radius=nearEventOrbit+15*Math.sin(progress*Math.PI)
 c.translate(Math.cos(angle)*radius,Math.sin(angle)*radius)
 if(id===2){
 let f=c.createLinearGradient(0,0,110,-44);f.addColorStop(0,'#abffff');f.addColorStop(1,'transparent')
 c.fillStyle=f;c.beginPath();c.moveTo(0,7);c.lineTo(110,-44);c.lineTo(-3,-7);c.fill()
 glow(24,'#70faff');c.fillStyle='white';c.rotate(.7);c.fillRect(-4,-4,8,8)
 }else if(id===3){
 glow(61,'#926aff')
 for(let i=0;i<12;i++)arc(8+i*2,t+i,t+i+3,'#cdb4ff',1.5)
 }else if(id===4){c.rotate(t*.08);sprite(c,art.drones,1,4,28)}
 }
 c.restore()
}
function orbitalDocks(){
 const img=art.dock
 if(!img.naturalWidth)return
 const count=s.bays+1,width=Math.min(28,250/count)
 c.save()
 c.imageSmoothingQuality='high'
 for(let n=0;n<count;n++){
 c.save()
 c.rotate(n*tau/count+phase*.15)
 c.translate(dockRadius+12,0);c.rotate(Math.PI/2);c.scale(width/2,width/2)
 c.drawImage(img,-1,-.5,2,1)
 // Sequence the three runway lights from the outer arms toward Earth.
 c.globalCompositeOperation='lighter'
 for(let j=0;j<3;j++){
 c.save();c.translate(0,-.075+j*.08)
 c.globalAlpha=.22+.7*Math.max(0,Math.sin(phase*4+n-j*1.4))
 glow(.1,'#2afcfa');c.restore()
 }
 for(const side of [-1,1]){
 c.save();c.translate(side*.24,-.265)
 c.globalAlpha=.38+.56*Math.max(0,Math.cos(phase*3+n))
 glow(.09,'#ff9224');c.restore()
 }
 c.restore()
 }
 c.restore()
}
function earth(){
 const radius=51*earthScale
 c.save()
 glow(54*earthScale+46,'#1289fdc9')
 arc(dockRadius+12,0,tau,'#7dc8ff55',1)
 for(let n=0;n<3;n++){
 let a=phase*.15+n*tau/3
 arc(dockRadius+16,a,a+.6,'#82deff88',1)
 }
 orbitArt()
 if(!drawRotatingTerra(radius)){
  if(art.terra.naturalWidth)c.drawImage(art.terra,-radius,-radius,radius*2,radius*2)
  else {c.beginPath();c.arc(0,0,48*earthScale,0,tau);c.fillStyle='#1267af';c.fill()}
 }
 drawIndustry();orbitalDocks()
 if(delivery>0)arc(dockRadius+12+26*(1-delivery),0,tau,'rgba(111,255,212,'+delivery+')',1.5)
 c.scale(1/scale,1/scale);c.fillStyle='#d8f0ff';c.font='bold 11px monospace';c.textAlign='center'
 if(scale*54*earthScale>18)c.fillText('T E R R A',0,74*scale*earthScale+16)
 c.restore()
}
const graphicsKey='deep-core-graphics'
const graphics={mode:'auto',effects:!motion.matches,target:50}
try{Object.assign(graphics,JSON.parse(localStorage.getItem(graphicsKey)))}catch{}
let quality=1,goodFrames=0
function graphicsUI(){
 $('detail').value=graphics.mode;$('effects').checked=graphics.effects;$('goal').value=graphics.target
 $('goal').disabled=graphics.mode!=='auto'
}
$('graphics').onclick=()=>{graphicsUI();$('options').showModal()}
$('options').onchange=()=>{
 graphics.mode=$('detail').value;graphics.effects=$('effects').checked;graphics.target=+$('goal').value
 quality=1;goodFrames=0;graphicsUI()
 try{localStorage.setItem(graphicsKey,JSON.stringify(graphics))}catch{notify('Settings apply to this session only')}
}
function tune(fps){
 if(graphics.mode!=='auto'||document.hidden||paused)return
 if(fps<graphics.target*.85){quality=Math.max(.25,quality-.15);goodFrames=0}
 else if(fps>=graphics.target*.98&&++goodFrames>=3){quality=Math.min(1,quality+.1);goodFrames=0}
}
const detailShips=[]
let visibleCount=0
// At map scale many ships land on the same screen pixel. Keep just the
// topmost dot there, then draw occupied pixels in batches by color.
let dotMap=new Uint8Array(0),dotIndices=new Uint32Array(0)
const dotColors=[...colors,'#ffd895']
const dotGroups=dotColors.map(()=>[])
const shipRadius=2
let fleetDetail=1
function renderFleet(){
 const auto=graphics.mode==='auto',full=graphics.mode==='full'
 const q=auto?quality:1
 const proximity=Math.max(zoom,scale)
 const size=shipRadius*scale
 const t=Math.max(0,Math.min(1,(size-1.8)/3.2))
 fleetDetail=full?1:t*t*(3-2*t)
 const drawShips=graphics.mode!=='dots'&&fleetDetail>0
 fleetBackend=drawShips?'Canvas':'Dots'
 const side=Math.max(1,Math.min(3,Math.round(size)))
 const pixel=side/scale
 const margin=3*size+12
 const batchDots=!drawShips&&ships.length>=1500
 let used=0
 if(batchDots){
 if(dotMap.length!==W*H)dotMap=new Uint8Array(W*H)
 if(dotIndices.length<ships.length)dotIndices=new Uint32Array(ships.length)
 }
 visibleCount=0;detailShips.length=0
 for(let d of ships){
 let px=W/2+(d.x+x)*scale,py=H/2+(d.y+y)*scale
 if(px < -margin||px>W+margin||py < -margin||py>H+margin)continue
 visibleCount++
 if(drawShips){
 detailShips.push(d)
 continue
 }
 if(batchDots){
 if(px>=0&&py>=0&&px<W&&py<H){
 const idx=(py|0)*W+(px|0)
 if(!dotMap[idx])dotIndices[used++]=idx
 dotMap[idx]=d.load?9:d.k+1
 }
 continue
 }
 c.fillStyle=d.load?'#ffd895':colors[d.k]
 c.fillRect(d.x-pixel/2,d.y-pixel/2,pixel,pixel)
 }
 if(used){
 for(let j=0;j<used;j++){
 const idx=dotIndices[j]
 dotGroups[dotMap[idx]-1].push(idx)
 dotMap[idx]=0
 }
 c.save();c.resetTransform()
 for(let k=0;k<dotGroups.length;k++){
 const group=dotGroups[k]
 if(!group.length)continue
 c.fillStyle=dotColors[k]
 for(let j=0;j<group.length;j++){
 const idx=group[j]
 c.fillRect(idx%W,(idx/W)|0,side,side)
 }
 group.length=0
 }
 c.restore()
 }
 const effects=graphics.effects&&visibleCount<=1500*q&&(full||ships.length<300||proximity>=1.8)
 if(!effects&&detailShips.length>=256&&drawGpuFleet(detailShips,size)){
 fleetBackend='WebGL2'
 return
 }
 const followed=tracking&&trackedDrone()
 for(let d of detailShips)if(d!==followed)drone(d,shipRadius,effects)
 if(followed&&detailShips.includes(followed))drone(followed,shipRadius,graphics.effects)
}
// Cache a filtered, icon-sized atlas instead of rescaling the full artwork per ship.
let icons
function smallFleetArt(){
 if(!icons){
 const atlas=document.createElement('canvas')
 atlas.width=320;atlas.height=160
 const ctx=atlas.getContext('2d')
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(fleetModels(),0,0,320,160)
 icons=atlas
 }
 return icons
}
function droneIsDrilling(d){
 return d.t>0&&!d.home&&d.k!==1&&d.id>=0&&Math.abs(d.x-d.tx)+Math.abs(d.y-d.ty)<.1
}
function heading(d,drill){
 if(!drill)return Math.atan2(d.ty-d.y,d.tx-d.x)
 const b=bodies[d.id],slot=b.kind?outerMiningSlot(d)+.5:d.i+d.offset
 return slot*tau/b.sectors+b.spin+Math.PI
}
function drone(d,r,effects){
 const tint=d.home&&s.perks.gate?'#ce98ff':colors[d.k]
 const drill=droneIsDrilling(d),a=heading(d,drill)
 c.save();c.translate(d.x,d.y)
 if(fleetDetail<1){
 c.globalAlpha=1-fleetDetail
 c.fillStyle=dotColors[d.load?8:d.k]
 c.fillRect(-1/scale,-1/scale,2/scale,2/scale)
 c.globalAlpha=fleetDetail
 }
 c.rotate(a)
 if(drill&&effects){
 const reach=d.hover+(d.k===2?19:2),beam=Math.min(reach,r*3.5)
 c.strokeStyle=tint
 if(beam<reach){
 let fade=c.createLinearGradient(0,0,beam,0)
 fade.addColorStop(0,tint);fade.addColorStop(1,'transparent');c.strokeStyle=fade
 }
 c.lineWidth=1.5/scale
 c.beginPath();c.moveTo(0,0);c.lineTo(beam,0);c.stroke();c.fillStyle='#fff3a4'
 for(let i=0;i<4;i++){
 let f=(phase*2.8+i*.273)%1
 c.fillRect(reach-f*r*.8,f*Math.sin(i*47)*r,1.7/scale,1.7/scale)
 }
 }else if(effects&&(d.home||d.id>=0)){
 let len=r*(2.5+.23*Math.sin(phase*12+d.i))
 let f=c.createLinearGradient(-len,0,-r*.4,0)
 f.addColorStop(0,'transparent');f.addColorStop(1,tint)
 c.fillStyle=f;c.beginPath();c.moveTo(-len,0);c.lineTo(-r*.45,-r*.26);c.lineTo(-r*.45,r*.26);c.fill()
 }
 if(art.drones.complete&&art.drones.naturalWidth)sprite(c,r*scale>40?fleetModels():smallFleetArt(),d.k,4,r)
 else{c.fillStyle=tint;c.fillRect(-r/2,-r/4,r,r/2)}
 if(d.load){
 const light=Math.min(r*.17,3/scale)
 c.fillStyle='#ffce6f';c.beginPath();c.arc(-r*.83,0,light,0,tau);c.fill()
 }
 c.restore()
}
function draw(dt){
 if(!motion.matches)phase+=Math.min(dt,.05)
 if(income>previousIncome&&!motion.matches&&delivery<.55){delivery=1;$('money').animate([{color:'#64ffdc',transform:'translateY(-2px)'},{}],350)}
 previousIncome=income;delivery=Math.max(0,delivery-dt*1.6)
 pulse=Math.max(0,pulse-dt)
 if(W!==sky.clientWidth||H!==sky.clientHeight){
 W=sky.width=sky.clientWidth;H=sky.height=sky.clientHeight
 bg=document.createElement('canvas');bg.width=W;bg.height=H
 let b=bg.getContext('2d'),f=b.createRadialGradient(W*.46,H*.55,10,W*.46,H*.55,W*.72)
 f.addColorStop(0,'#183449');f.addColorStop(.54,'#0b182a');f.addColorStop(1,'#050914');b.fillStyle=f;b.fillRect(0,0,W,H)
 if(art.nebula.naturalWidth){b.globalAlpha=.88;b.drawImage(art.nebula,0,0,W,H);b.globalAlpha=1}
 for(let [u,v,z] of stars){b.fillStyle='rgba(191,221,255,'+z*.36+')';b.fillRect(u*W,v*H,z*1.8,z*1.8)}
 }
 c.drawImage(bg,0,0)
 for(let i=0;i<45;i++){
 let [u,v,z]=stars[i],f=.5+.5*Math.sin(phase*(1+z)+i)
 c.fillStyle='rgba(177,221,255,'+f*.8+')';c.fillRect(u*W,v*H,1.4,1.4)
 }
 const meteor=phase%17
 if(meteor>10&&meteor<11.3){
 let t=(meteor-10)/1.3
 c.save();c.translate(W*(.87-t*.51),H*(.06+t*.37));c.rotate(-.46)
 let line=c.createLinearGradient(0,0,120,0);line.addColorStop(0,'#d7f7ff');line.addColorStop(1,'transparent')
 c.globalAlpha=Math.sin(t*Math.PI);c.fillStyle=line;c.fillRect(0,0,120,1);c.restore()
 }
 const nowArt=performance.now()
 scale=orbitalScale()*zoom
 if(followingMothership){
 const ship=s.mothership
 x+=followingMothership.x-ship.x;y+=followingMothership.y-ship.y
 followingMothership.x=ship.x;followingMothership.y=ship.y
 }
 else if(tracking&&trackedDrone()){const drone=trackedDrone();x=-drone.x;y=-drone.y}
 else if(followedSite){
 const site=bodies[followedSite.id]
 if(site){
 x+=followedSite.x-site.x;y+=followedSite.y-site.y
 followedSite.x=site.x;followedSite.y=site.y
 }else followedSite=null
 }
 c.save();c.translate(W/2,H/2);c.scale(scale,scale);c.translate(x,y)
 for(let b of bodies){
 c.strokeStyle=unlocked(b)?'#94cee625':'#97acc312';c.lineWidth=1/scale;c.beginPath();c.arc(0,0,b.r,0,tau);c.stroke()
 }
 for(let b of bodies){
 if(Math.abs((b.x+x)*scale)>W/2+b.size*1.4*scale+85||Math.abs((b.y+y)*scale)>H/2+b.size*1.4*scale+45)continue
 c.save();c.translate(b.x,b.y)
 if(!unlocked(b))c.globalAlpha=zoom<.94||b.id===selected?.38:.12
 let r=b.size*1.3
 // Sub-pixel changes to distant rocks need not rebuild all nine textures
 // in one frame. Full detail, scan changes and newly visible art stay immediate.
 if(b.dirty&&((!b.kind&&scale>=.65)||!b.painted||b.scan!==scanning||b.textured!==!!art.worlds.naturalWidth||!b.left||nowArt>=b.nextPaint)){
 paint(b);b.painted=true;b.scan=scanning;b.textured=!!art.worlds.naturalWidth
 const period=b.kind?(scanning?500:70):scale<.2?420:180
 b.nextPaint=nowArt+period+(b.kind?b.id%4*6:b.id*31%71)
 }
 if(b.rogue&&b.left)glow(76,'#ff9656b0')
 if(b.kind==='Planet'&&b.left)glow(r*.95,b.palette[1]+'66')
 if(b.spinPeriod){
  c.save();c.rotate(b.spin)
  c.drawImage(b.art,-r,-r,r*2,r*2)
  if(b.kind)drawOuterDetail(b,r)
  c.restore()
 }else c.drawImage(b.art,-r,-r,r*2,r*2)
 if(b.kind&&!scanning)drawWormholeArrival(b,r,wormholeProgress(b))
 if(b.id===selected){
 for(let i=0;i<4;i++){
 let a=phase*.12+i*tau/4
 arc(r,a-.27,a+.27,'#70ffda',2)
 }
 arc(r,0,tau,'#71ebcf50',1)
 }
 if(b.state.n)drawLooseOre(b,r)
 if(b.left&&b.state.shipFracture)arc(r+4/scale,-2.45,-.72,'#b99aff70',1.5)
 if((scale>.34||b.id===selected||b.rogue)&&(unlocked(b)||b.id===selected||zoom<.94))tag(b.name,unlocked(b)?(b.available?label(b):b.left?'PWR '+fmt(nextPower(b)):'Empty'):'Locked',r+17/scale,b.id===selected)
 c.restore()
 }
 c.lineWidth=1
 earth()
 eventArt(true)
 renderFleet()
 drawMothership()
 for(let p of dust){
  p.x+=p.u*dt;p.y+=p.v*dt;p.t-=dt
  if(!graphics.effects||p.t<=0)continue
  const width=(2+2*p.t/.65)/scale
  c.globalAlpha=p.t/.65
  c.drawImage(oreFragment(p.ore??0),p.x-width/2,p.y-width/2,width,width)
 }
 c.globalAlpha=1
 dust=dust.filter(p=>p.t>0)
 if(pulse>0)arc(60+110*(1-pulse),0,tau,'rgba(119,255,223,'+pulse+')',2)
 c.restore()
 eventArt(false)
}
let prior
function demo(n){
 if(!real){save();prior={paused,speed};real=s}
 s={...fresh(),stage:18,drop:true,tech:[6,1,0],storage:3,units:[n*.6,n*.2,n*.1,n*.1],auto:true}
 paused=false;speed=1;$('speed').textContent='1×';$('exitDemo').hidden=false;$('demo').hidden=true;tab=4;world()
}
$('demo').onclick=()=>demo(10000)
$('exitDemo').onclick=()=>{
 s=real;real=null;paused=prior.paused;speed=prior.speed;$('speed').textContent=speed+'×';$('exitDemo').hidden=true;$('demo').hidden=false;tab=0;world();save()
}
$('strategy').innerHTML=strategies.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('')
$('strategy').onchange=e=>{s.strategy=+e.target.value;rebalance(true);if(s.strategy===5)tab=2;menu()}
$('miningRegion').innerHTML=miningRegions.map((name,i)=>'<option value="'+i+'">'+name+'</option>').join('')
$('miningRegion').onchange=e=>{s.miningRegion=+e.target.value;rebalance();hud();save()}
document.onclick=e=>{
 let a=e.target.dataset
 if(a.build!=null)construct(+a.build)
 if(e.target.id==='claim')claimEvent()
 if(e.target.id==='mode'&&s.units[1]){s.drop=!s.drop;menu()}
 if(a.tab!=null){tab=+a.tab;menu()}
 if(a.buy!=null){buy(+a.buy);if(!motion.matches)pulse=1}
 if(a.test)demo(+a.test)
 if(e.target.id==='fleetOrder'){
  setFleetTarget(s.fleetTarget===selected?null:selected)
  $('fleetOrder').focus({preventScroll:true})
 }
 if(a.add!=null)reserve(+a.add,true)
 if(a.remove!=null)reserve(+a.remove,false)
 if(['recall','disable'].includes(e.target.id)){
 let st=bodies[selected].state
 if(e.target.id==='disable'){
  st.off=!st.off
  if(st.off&&s.fleetTarget===selected)s.fleetTarget=null
 }
 for(let d of ships)if(d.pin===selected)d.pin=-1
 rebalance();menu()}
 if(e.target.id==='openTree'||a.path){
 inspecting=a.path||'yield';$('skills').showModal();showTree()
 $('skillMap').querySelector('[data-skill="'+inspecting+'"]').closest('.branch').scrollIntoView({block:'start'})
 }
 if(a.skill){inspecting=a.skill;showTree();$('skillMap').querySelector('[data-skill="'+inspecting+'"]').focus({preventScroll:true})}
 if(a.perk){unlockPerk(a.perk);if($('skills').open)showTree();if(!motion.matches)pulse=1}
 if(e.target.id==='reset')prestige()
}
$('pause').onclick=()=>{paused=!paused;hud();save()}
$('speed').onclick=()=>{speed=speed===4?1:speed*2;$('speed').textContent=speed+'×'}

$('fit').onclick=fit
$('siteBack').onclick=()=>focusSite((selected+bodies.length-1)%bodies.length)
$('siteForward').onclick=()=>focusSite((selected+1)%bodies.length)
$('siteLock').onchange=e=>{
 siteLockEnabled=e.target.checked
 if(siteLockEnabled&&bodies[selected])lockSite(bodies[selected])
 else followedSite=null
}
$('follow').onclick=()=>{if(tracking)fit();else{followedSite=null;followingMothership=false;tracking=true;zoom=Math.max(zoom,8)}}
$('droneBack').onclick=()=>cycleFollowedDrone(-1)
$('droneForward').onclick=()=>cycleFollowedDrone(1)
function magnify(f,px=W/2,py=H/2){
 const next=Math.max(.12,Math.min(256,zoom*f))
 const ratio=next/zoom
 if(!tracking&&!followingMothership&&!followedSite){
 x+=(px-W/2)*(1/ratio-1)/scale
 y+=(py-H/2)*(1/ratio-1)/scale
 }
 zoom=next;scale*=ratio
}
$('plus').onclick=()=>magnify(1.4);$('minus').onclick=()=>magnify(1/1.4)
sky.onwheel=e=>{e.preventDefault();magnify(Math.exp(-Math.max(-180,Math.min(180,e.deltaY))*.002),e.offsetX,e.offsetY)}
let drag,pinch
const contacts=new Map()
function touchPair(){
 const [a,b]=contacts.values()
 return [Math.hypot(a[0]-b[0],a[1]-b[1])||1,(a[0]+b[0])/2,(a[1]+b[1])/2]
}
sky.onpointerdown=e=>{
 sky.setPointerCapture(e.pointerId);contacts.set(e.pointerId,[e.offsetX,e.offsetY])
 if(contacts.size===1)drag=[e.clientX,e.clientY,false]
 else{drag=null;pinch=touchPair()}
}
sky.onpointermove=e=>{
 if(!contacts.has(e.pointerId))return
 contacts.set(e.pointerId,[e.offsetX,e.offsetY])
 if(contacts.size>=2){
 let next=touchPair()
 if(!tracking&&!followingMothership&&!followedSite){x+=(next[1]-pinch[1])/scale;y+=(next[2]-pinch[2])/scale}
 magnify(next[0]/pinch[0],next[1],next[2]);pinch=next;return
 }
 if(!drag)return
 let dx=e.clientX-drag[0],dy=e.clientY-drag[1]
 if(drag[2]||Math.hypot(dx,dy)>4){
 tracking=false
 x+=dx/scale;y+=dy/scale
 drag=[e.clientX,e.clientY,true]
 }}
sky.onpointercancel=e=>{contacts.delete(e.pointerId);drag=null}
sky.onpointerup=e=>{
 contacts.delete(e.pointerId)
 if(drag&&!drag[2]){
 let u=(e.offsetX-W/2)/scale-x,v=(e.offsetY-H/2)/scale-y
 let b=bodies.find(b=>Math.hypot(u-b.x,v-b.y)<Math.max(b.size*1.4,17/scale))
 if(b){
  selected=b.id;if(followedSite)lockSite(b)
  if(piloting&&!real){
   orderMothershipSite(b);save()
   if(tab===2)menu()
   else hud()
  }else{
   tab=2;menu();$('scroll').scrollTop=0
  }
 }else if(Math.hypot(u,v)<62*earthScale){
  if(piloting&&!real){orderMothershipHome();save();hud()}else openSurface()
 }
 }
 drag=null}
paused=!!s.paused
if(!s.time&&!count())tab=7
initTutorial()
if(s.cargo){s.cash+=s.cargo;s.total+=s.cargo;delete s.cargo}
function catchUpIdle(since){
 if(since==null||paused||real)return
 const seconds=Math.min(offlineHours()*3600,(Date.now()-since)/1000)
 if(seconds<=0)return
 const before=s.total
 // Replay actual trips with a bounded number of simulation updates.
 const steps=Math.min(60000,Math.floor(3000000/Math.max(1,count())),Math.ceil(seconds/.25))
 offlineFactory=true
 try{for(let i=0;i<steps;i++)step(seconds/steps)}
 finally{offlineFactory=false}
 if(seconds>=30){
  $('note').textContent='Idle deliveries +₡ '+fmt(s.total-before)
  setTimeout(()=>$('note').textContent='',7000)
 }
 save()
}
world()
catchUpIdle(s.time)
let last=performance.now(),tick=last,frames=0,update=0
function updateTabVisibility(){
 if(document.hidden){
  if(backgroundSince==null){backgroundSince=Date.now();save()}
 }else if(backgroundSince!=null){
  const since=backgroundSince
  backgroundSince=null
  catchUpIdle(since)
  last=tick=performance.now();frames=0;update=0
  hud()
 }
}
document.addEventListener('visibilitychange',updateTabVisibility)
updateTabVisibility()
function frame(now){
 let dt=Math.min(.1,(now-last)/1000);last=now
 if(!paused&&backgroundSince==null)step(dt*speed)
 if(!$('surface').open)draw(paused?0:dt*speed);frames++
 if(activeHint?.target?.startsWith('@')&&!tutorialGuide.hidden)placeTutorial()
 if(now-tick>=1000){
 tune(frames*1000/(now-tick))
 if($('options').open)$('renderStats').textContent=visibleCount.toLocaleString()+' on screen · '+detailShips.length.toLocaleString()+' detailed · '+fleetBackend+' · '+Math.round(frames*1000/(now-tick))+' FPS'
 $('fps').textContent=Math.round(frames*1000/(now-tick))+' FPS';rate=rate*.7+income*300/(now-tick);income=frames=0;tick=now}
 if(now-update>200){hud();update=now}
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame);setInterval(save,5000);window.addEventListener('pagehide',save)
