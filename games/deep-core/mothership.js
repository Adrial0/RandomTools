'use strict'
function newMothership(){
 return {x:-464,y:0,heading:Math.PI,site:null,sector:null,mode:'docked',n:0,load:0,bag:{},t:0,returnOnFull:true,levels:[0,0,0]}
}
const shipUpgrades=[
 ['Cargo hold',40,1.85],
 ['Impulse engines',55,1.95],
 ['Drill array',65,2]
]
const cargoCapacityByLevel=[24]
function regularShipCapacity(level){
 while(cargoCapacityByLevel.length<=level){
  const previous=cargoCapacityByLevel.at(-1)
  cargoCapacityByLevel.push(previous+Math.max(12,Math.ceil(previous*.15)))
 }
 return cargoCapacityByLevel[level]
}
const speedUpgradeFactor=level=>1.2**level
const strikeFactor=level=>1.25**level
const shipCapacity=(extra=0)=>regularShipCapacity(s.mothership.levels[0]+extra)+(s.perks.shipBays?24:0)
const shipSpeed=(extra=0)=>28*speedUpgradeFactor(s.mothership.levels[1]+extra)*(during(1)?2:1)
const shipDrill=(extra=0)=>2*strikeFactor(s.mothership.levels[2]+extra)
const shipCycle=(b,extra=0)=>1.25*Math.sqrt(b?drillEffort(b):1)/(speedUpgradeFactor(s.mothership.levels[2]+extra)*techFactor(1))
const shipYield=b=>(b.state.shipScanned?1.25:1)*(s.perks.shipProspect?1.25:1)
const shipUpgradePrice=i=>{
 const [,base,growth]=shipUpgrades[i]
 return Math.ceil(base*growth**s.mothership.levels[i])
}
const shipUpgradeOre=i=>({0:5+5*s.mothership.levels[i]})
const shipNearby=b=>b&&unlocked(b)&&Math.hypot(s.mothership.x-b.x,s.mothership.y-b.y)<=b.size+105
const fractureDepth=()=>s.perks.shipVeins?2:1
const canFracture=b=>b?.left>b?.available&&Number(b.state.shipFracture||0)<fractureDepth()&&s.powerLevel<9
function mothershipBeaconSite(){
 const d=s.mothership,b=bodies[d.site]
 return s.perks.shipBeacon&&d.mode==='site'&&shipNearby(b)?b:null
}
function recoverSurveyOre(b,d){
 const pocket=b.state.shipPocket
 if(!pocket?.left||d.n>=shipCapacity()||++pocket.strikes%4)return
 const m=pocket.mineral
 pocket.left--;d.n++;d.bag[m]=(d.bag[m]||0)+1
 d.load+=minerals[m][3]*value()*shipYield(b)
 mined++;if(++s.ore===1000)dirty=true
 if(m===6)s.diamonds++
}
let piloting=false
function orderMothershipSite(b){
 if(real||!b||!unlocked(b)||b.state.off)return false
 const d=s.mothership
 if(d.site!==b.id){releaseShipPickup();d.sector=null;d.t=0}
 d.site=b.id;d.mode='site';d.mining=false
 return true
}
function orderMothershipHome(){
 const d=s.mothership
 if(d.mode==='docked')return false
 releaseShipPickup()
 d.mode='home';d.mining=false;d.site=null;d.sector=null;d.t=0
 return true
}
function clearShipCargo(d){d.n=0;d.load=0;d.bag={}}
function shipPickup(b){
 const cargo=s.mothership.pickup
 return cargo?.n&&b&&cargo.site===b.id?cargo:null
}
const siteLooseOre=b=>b.state.n+(shipPickup(b)?.n||0)
function queueShipCargo(d,b){
 const cargo=d.pickup??={site:b.id,n:0,cash:0,ores:Array(10).fill(0)}
 for(const [ore,count] of Object.entries(d.bag))cargo.ores[ore]+=count
 cargo.n+=d.n;cargo.cash+=d.load;dropped+=d.n
 clearShipCargo(d)
}
function releaseShipPickup(){
 const d=s.mothership,cargo=d.pickup
 if(!cargo)return
 const b=bodies[cargo.site]
 if(b&&cargo.n){
  const sector=surfaceSector(b,Math.atan2(d.y-b.y,d.x-b.x))
  dropSiteOre(b,d.x,d.y,sector,cargo.n,cargo.cash,cargo.ores)
 }
 d.pickup=null
}
const shipHandoffs=[]
function markShipHandoff(drone,ore){
 if(!graphics.effects||offlineFactory||shipHandoffs.length>=16)return
 shipHandoffs.push({x:drone.x,y:drone.y,start:s.clock,ore})
}
function handleFullShip(d,b){
 if(d.n<shipCapacity())return
 if(s.perks.shipDepot&&d.autoDepot&&s.units[1]&&shipNearby(b)&&!b.state.off&&
  ships.some(ship=>ship.k===1&&(ship.pin<0||ship.pin===b.id))){
  if((shipPickup(b)?.n||0)<=Math.max(hold()*2,d.n))queueShipCargo(d,b)
  return
 }
 if(d.returnOnFull)orderMothershipHome()
}
const soundButton=document.getElementById('gameSound')
const soundKey='deep-core-sound'
let soundMuted=false,dockingAudio
try{soundMuted=localStorage.getItem(soundKey)==='muted'}catch{}
function showSoundSetting(){
 soundButton.textContent='Sound effects · '+(soundMuted?'Off':'On')
}
function enableSound(){
 if(soundMuted)return
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio)return
 try{
  dockingAudio??=new Audio()
  if(dockingAudio.state!=='running')dockingAudio.resume().catch(()=>{})
 }catch{}
}
showSoundSetting()
document.addEventListener('pointerup',enableSound)
document.addEventListener('keydown',enableSound)
soundButton.onclick=()=>{
 soundMuted=!soundMuted
 try{localStorage.setItem(soundKey,soundMuted?'muted':'on')}catch{}
 if(soundMuted&&dockingAudio?.state==='running')dockingAudio.suspend().catch(()=>{})
 else enableSound()
 showSoundSetting()
}
function playDockingChime(){
 const audio=dockingAudio
 if(soundMuted||audio?.state!=='running')return
 const start=audio.currentTime
 for(const [i,frequency] of [440,554.37,659.25].entries()){
  const at=start+i*.115
  const note=audio.createOscillator(),volume=audio.createGain()
  note.type='sine';note.frequency.value=frequency
  volume.gain.setValueAtTime(.001,at)
  volume.gain.exponentialRampToValueAtTime(.115,at+.022)
  volume.gain.exponentialRampToValueAtTime(.001,at+.34)
  note.connect(volume);volume.connect(audio.destination)
  note.start(at);note.stop(at+.35)
 }
}
function moveMothership(d,tx,ty,dt){
 const dx=tx-d.x,dy=ty-d.y,dist=Math.hypot(dx,dy),travel=shipSpeed()*dt
 if(dist>1)d.heading=Math.atan2(dy,dx)
 const part=dist>travel?travel/dist:1
 d.x+=dx*part;d.y+=dy*part
 return part===1
}
function stepMothership(dt){
 if(real)return
 const d=s.mothership
 const wasMining=d.mining
 d.mining=false
 if(d.mode==='docked')return
 if(d.mode==='site')handleFullShip(d,bodies[d.site])
 if(d.mode==='home'){
  const angle=Math.atan2(d.y,d.x)
  if(moveMothership(d,dockRadius*Math.cos(angle),dockRadius*Math.sin(angle),dt)){
   if(d.n){const n=d.n;deliver(d.load,n,d.bag);clearShipCargo(d);notify('Mothership unloaded '+fmt(n)+' ore')}
   d.mode='docked'
   playDockingChime()
  }
  return
 }
 const b=bodies[d.site]
 if(!b||!unlocked(b)||b.state.off){orderMothershipHome();return}
 if(wasMining&&b.spinPeriod&&mineable(b))carryWithSurface(d,b)
 const tauSector=tau/b.sectors
 const bearing=Math.atan2(d.y-b.y,d.x-b.x)
 const bearingSector=surfaceSector(b,bearing)
 const drill=mineable(b)&&d.n<shipCapacity()
 if(drill&&(d.sector==null||!b.openFace[d.sector])){
  const origin=d.sector??bearingSector
  d.sector=b.openFace[origin]?origin:nearestSector(b,origin,1)
 }
 const angle=drill?(d.sector+.5)*tauSector+b.spin:bearing
 const j=drill?b.target[d.sector]:-1
 const radius=j>=0?b.size*(b.kind?b.surfaceProfile[d.sector]:(j+1-b.state.removed[d.sector][j]/b.unitsPerVein)/b.layers)+16:b.size+25
 if(!moveMothership(d,b.x+radius*Math.cos(angle),b.y+radius*Math.sin(angle),dt)||!drill)return
 d.mining=true
 d.heading=angle+Math.PI
 d.t+=dt
 if(d.t>=shipCycle(b)){
  d.i=d.sector
  const cargo=d.n
  extract(b,d,true)
  if(d.n>cargo)recoverSurveyOre(b,d)
 }
 handleFullShip(d,b)
}
function shipAction(action){
 if(real)return
 const d=s.mothership,b=bodies[d.site]
 if(action==='mine')orderMothershipSite(bodies[selected])
 if(action==='home')orderMothershipHome()
 if(action==='pilot')piloting=!piloting
 if(action==='auto')d.returnOnFull=!d.returnOnFull
 if(action==='depot'&&s.perks.shipDepot)d.autoDepot=!d.autoDepot
 if(action==='drop'&&s.units[1])s.drop=true
 if(action==='scan'&&known('shipScan')&&shipNearby(b)&&b.left&&!b.state.shipScanned){
  b.state.shipScanned=true;s.research.data+=15
  const mineral=b.counts.findLastIndex((n,i)=>n>0&&minerals[i][2]<=sitePower(b))
  if(mineral>=0){
   const left=Math.min(1200,Math.max(12,Math.floor(b.available*.005)))*(s.perks.shipProspect?1.5:1)
   b.state.shipPocket={mineral,left:Math.floor(left),strikes:0}
   notify('Hidden pocket · '+fmt(left)+' '+minerals[mineral][0]+' · +15 data')
  }else notify('Survey of '+b.name+' · +15 data')
 }
 if(action==='fracture'&&known('shipFracture')&&shipNearby(b)&&canFracture(b)){
  b.state.shipFracture=fractureDepth();survey(b);rebalance()
  notify('Fracture opened · '+b.name+' now supports '+fmt(sitePower(b))+' drill power')
 }
 if(action==='transfer'&&known('shipTransfer')&&s.units[1]&&shipNearby(b)&&d.n){
  queueShipCargo(d,b);notify('Haulers can collect cargo from the mothership')
 }
 menu();save()
 if(action==='pilot'&&piloting&&matchMedia('(max-width:800px)').matches)sky.scrollIntoView({block:'start'})
}
function buyShipUpgrade(i){
 if(real||!shipUpgrades[i])return
 const price=shipUpgradePrice(i),ore=shipUpgradeOre(i)
 if(s.cash<price||!enough(ore))return
 s.cash-=price;spend(ore);s.mothership.levels[i]++
 menu();save()
}
function shipActualStats(b){
 const number=value=>value.toLocaleString('en',{maximumFractionDigits:3})
 const preview=(stat,unit)=>number(stat(0))+' → <strong class="upgradeNext">'+number(stat(1))+'</strong> '+unit
 const damage=extra=>(b?sitePower(b):power())*shipDrill(extra)
 return [
  'Hold · '+preview(shipCapacity,'ore')+(s.perks.shipBays?' · Includes +24 from Expanded Bays':''),
  'Flight · '+preview(shipSpeed,'km/s')+(during(1)?' · Solar flare':''),
  'Cycle'+(b?' at '+b.name:' at asteroids')+' · '+preview(extra=>shipCycle(b,extra),'s'),
  'Drill damage · '+preview(damage,'per strike')
 ]
}
function mothershipPanel(){
 const d=s.mothership
 return '<article class="shipCockpit"><b>Mothership</b><p id="shipStatus"></p><progress id="shipCargo" aria-label="Mothership cargo"></progress>'+
  '<button id="shipPilot" data-ship="pilot" aria-pressed="'+piloting+'">'+(piloting?'Exit pilot controls':'Pilot from map')+'</button>'+
  '<p>In pilot mode, select a site to mine or click Terra to unload.</p>'+
  '<button data-ship="home">Return to Terra</button>'+
  '<button id="shipFollow" aria-pressed="false">Follow mothership</button>'+
  '<label class="shipCheck"><input type="checkbox" id="shipAuto" '+(d.returnOnFull?'checked':'')+'> Return when full</label>'+
  (s.perks.shipDepot?'<label class="shipCheck"><input type="checkbox" id="shipDepot" '+(d.autoDepot?'checked':'')+'> Auto handoff to haulers</label>':'')+
  '<div id="shipAbilities"></div></article>'+
  '<h2 class="shipHeading">Ship upgrades</h2>'+shipUpgrades.map(([name],i)=>'<article><b>'+name+' · Lv. '+d.levels[i]+'</b><p id="shipActual'+i+'"></p>'+(i===2?'<p id="shipActual3"></p>':'')+requirements(shipUpgradeOre(i))+'<button data-ship-upgrade="'+i+'">Upgrade · ₡ '+fmt(shipUpgradePrice(i))+'</button></article>').join('')+
  '<button data-study="shipScan">Mothership research ↗</button><button class="pathLink" data-path="shipBays">Mothership prestige perks ↗</button>'
}
function mothershipHud(){
 const d=s.mothership,b=bodies[d.site]
 const status=d.mode==='docked'?'Docked at Terra':d.mode==='home'?'Returning to Terra':d.n>=shipCapacity()?'Cargo hold full':d.mining?'Mining '+b?.name:'En route or holding at '+(b?.name||'site')
 const cargo=fmt(d.n)+' / '+fmt(shipCapacity())+' ore'
 $('shipMapStatus').hidden=!!real||(!piloting&&d.mode==='docked')
 $('shipMapStatus').textContent=(piloting?'Pilot · ':'Ship · ')+cargo
 if($('shipStatus')){
  shipActualStats(b).forEach((label,i)=>{
   const stat=$('shipActual'+i)
   if(stat.innerHTML!==label)stat.innerHTML=label
  })
  const follow=$('shipFollow')
  const followLabel=followingMothership?'Stop following mothership':'Follow mothership'
  if(follow.textContent!==followLabel)follow.textContent=followLabel
  follow.setAttribute('aria-pressed',String(!!followingMothership))
  $('shipStatus').textContent=status+' · '+cargo
  const pocket=b?.state.shipPocket
  if(pocket?.left)$('shipStatus').textContent+=' · Hidden pocket '+fmt(pocket.left)+' '+minerals[pocket.mineral][0]
  if(mothershipBeaconSite())$('shipStatus').textContent+=' · Logistics Beacon active'
  if(d.pickup?.n)$('shipStatus').textContent+=' · '+fmt(d.pickup.n)+' ore queued for haulers'
  $('shipCargo').max=shipCapacity();$('shipCargo').value=d.n
  const abilities=[['scan','shipScan','Scan deposits',b?.left&&!b.state.shipScanned],['fracture','shipFracture',s.perks.shipVeins?'Open deep veins':'Fracture the surface',canFracture(b)],['transfer','shipTransfer','Transfer cargo to haulers',s.units[1]&&d.n]]
  const panel=$('shipAbilities')
  for(const [action,tech,label,ready] of abilities){
   let button=panel.querySelector('[data-ship="'+action+'"]')
   if(!known(tech)){button?.remove();continue}
   if(!button){button=document.createElement('button');button.dataset.ship=action;button.textContent=label;panel.appendChild(button)}
   button.disabled=!shipNearby(b)||!ready
  }
 }
 document.querySelectorAll('[data-ship="home"]').forEach(button=>button.disabled=d.mode==='docked')
 document.querySelectorAll('[data-ship-upgrade]').forEach(button=>{
  const i=+button.dataset.shipUpgrade
  button.disabled=s.cash<shipUpgradePrice(i)||!enough(shipUpgradeOre(i))
 })
}
let mothershipArt
function paintMothership(){
 const hull=document.createElement('canvas')
 hull.width=288;hull.height=192
 const g=hull.getContext('2d')
 g.translate(144,96);g.scale(120,120)
 const plate=(points,fill,edge)=>{
  g.beginPath();g.moveTo(...points[0])
  for(const point of points.slice(1))g.lineTo(...point)
  g.closePath();g.fillStyle=fill;g.fill()
  if(edge){g.strokeStyle=edge;g.lineWidth=.018;g.stroke()}
 }
 const armor=g.createLinearGradient(0,-.58,0,.58)
 armor.addColorStop(0,'#b7c8d7');armor.addColorStop(.27,'#667f96')
 armor.addColorStop(.51,'#283b52');armor.addColorStop(.78,'#405972');armor.addColorStop(1,'#283147')
 plate([[1.11,0],[.46,-.3],[.18,-.53],[-.68,-.65],[-.96,-.47],[-.91,.47],[-.68,.65],[.18,.53],[.46,.3]],armor,'#8aa9bd')
 for(const side of [-1,1]){
  g.save();g.scale(1,side)
  plate([[-1.01,.27],[-.91,.57],[-.62,.69],[-.18,.61],[.09,.44],[-.46,.27]],'#253951','#7896ac')
  plate([[-.79,.35],[-.75,.55],[-.57,.61],[-.22,.55],[-.36,.39]],'#526d83')
  g.fillStyle='#142436'
  for(let i=0;i<4;i++)g.fillRect(-.72+i*.08,.43,.038,.095)
  g.fillStyle='#66e9df';g.fillRect(-1,.34,.048,.15)
  g.fillStyle=side<0?'#ffc176':'#8df5ff';g.fillRect(-.56,.627,.16,.032)
  g.restore()
 }
 plate([[.97,0],[.26,-.245],[-.59,-.21],[-.83,0],[-.59,.21],[.26,.245]],'#314d66','#7d9eb2')
 plate([[.81,0],[.29,-.125],[.02,-.095],[-.04,0],[.02,.095],[.29,.125]],'#10465d','#6ce8e5')
 plate([[.72,-.011],[.29,-.084],[.09,-.062],[.29,-.039]],'#c5fff1')
 g.fillStyle='#e0b572'
 for(let i=0;i<3;i++)g.fillRect(-.63+i*.105,-.035,.058,.07)
 return hull
}
function drawMothership(){
 if(real)return
 const d=s.mothership,size=Math.max(1,Math.min(38,16/scale))
 mothershipArt??=paintMothership()
 if(mothershipBeaconSite()){
  const radius=Math.max(22/scale,size*1.65)
  arcAtShip(radius,'#87eacf48',1)
  arcAtShip(radius*(1.12+.16*(.5+.5*Math.sin(phase*1.6))),'#87eacf20',1)
 }
 for(let i=shipHandoffs.length-1;i>=0;i--){
  const event=shipHandoffs[i],elapsed=(s.clock-event.start)/.65
  if(elapsed>=1||elapsed<0){shipHandoffs.splice(i,1);continue}
  c.save();c.globalAlpha=1-elapsed;c.strokeStyle='#ffdda7';c.lineWidth=1/scale
  c.beginPath();c.moveTo(d.x,d.y);c.lineTo(event.x,event.y);c.stroke()
  const width=7/scale
  c.drawImage(oreFragment(event.ore),d.x+(event.x-d.x)*elapsed-width/2,d.y+(event.y-d.y)*elapsed-width/2,width,width)
  c.restore()
 }
 c.save();c.translate(d.x,d.y);c.rotate(d.heading);c.scale(size,size)
 if(d.mode!=='docked'&&!d.mining&&graphics.effects){
  const exhaust=c.createLinearGradient(-1.85,0,-.94,0)
  exhaust.addColorStop(0,'#44dddb00');exhaust.addColorStop(1,'#a1fff1cc')
  c.fillStyle=exhaust
  for(const side of [-1,1]){
   const y=side*.42
   c.beginPath();c.moveTo(-1.85,y);c.lineTo(-.94,y-.1);c.lineTo(-.94,y+.1);c.fill()
  }
 }
 c.drawImage(mothershipArt,-1.2,-.8,2.4,1.6)
 c.restore()
}
function arcAtShip(radius,color,width){
 c.save();c.translate(s.mothership.x,s.mothership.y)
 arc(radius,0,tau,color,width)
 c.restore()
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button')
 if(button?.id==='shipFollow')toggleMothershipFollow()
 if(button?.dataset.ship)shipAction(button.dataset.ship)
 if(button?.dataset.shipUpgrade!=null)buyShipUpgrade(+button.dataset.shipUpgrade)
})
document.addEventListener('change',e=>{
 if(e.target.id==='shipAuto')shipAction('auto')
 if(e.target.id==='shipDepot')shipAction('depot')
})
