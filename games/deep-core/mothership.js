'use strict'
function newMothership(){
 return {x:-464,y:0,heading:Math.PI,site:null,sector:null,mode:'docked',n:0,load:0,bag:{},t:0,returnOnFull:true,levels:[0,0,0]}
}
const shipUpgrades=[
 ['Cargo hold','Add 12 ore per level.',40,1.85],
 ['Impulse engines','Fly 20% faster per level.',55,1.95],
 ['Drill array','Drill 20% faster and increase strike strength per level.',65,2]
]
const shipCapacity=()=>24+12*s.mothership.levels[0]
const shipSpeed=()=>28*1.2**s.mothership.levels[1]*(during(1)?2:1)
const shipDrill=()=>2*1.25**s.mothership.levels[2]
const shipCycle=()=>1.25/(1.2**s.mothership.levels[2]*techFactor(1))
const shipYield=b=>(b.state.shipScanned?1.25:1)*(s.perks.shipProspect?1.25:1)
const shipUpgradePrice=i=>Math.ceil(shipUpgrades[i][2]*shipUpgrades[i][3]**s.mothership.levels[i])
const shipUpgradeOre=i=>({0:5+5*s.mothership.levels[i]})
const shipNearby=b=>b&&unlocked(b)&&Math.hypot(s.mothership.x-b.x,s.mothership.y-b.y)<=b.size+105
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
 if(d.site!==b.id){d.sector=null;d.t=0}
 d.site=b.id;d.mode='site';d.mining=false
 return true
}
function orderMothershipHome(){
 const d=s.mothership
 if(d.mode==='docked')return false
 d.mode='home';d.mining=false;d.site=null;d.sector=null;d.t=0
 return true
}
function clearShipCargo(d){d.n=0;d.load=0;d.bag={}}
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
 d.mining=false
 if(d.mode==='docked')return
 if(d.mode==='site'&&d.returnOnFull&&d.n>=shipCapacity())orderMothershipHome()
 if(d.mode==='home'){
  const angle=Math.atan2(d.y,d.x)
  if(moveMothership(d,dockRadius*Math.cos(angle),dockRadius*Math.sin(angle),dt)){
   if(d.n){const n=d.n;deliver(d.load,n,d.bag);clearShipCargo(d);notify('Mothership unloaded '+fmt(n)+' ore')}
   d.mode='docked'
  }
  return
 }
 const b=bodies[d.site]
 if(!b||!unlocked(b)||b.state.off){orderMothershipHome();return}
 const tauSector=tau/b.sectors
 const bearing=(Math.atan2(d.y-b.y,d.x-b.x)+tau)%tau
 const bearingSector=Math.floor(bearing/tauSector)
 const drill=mineable(b)&&d.n<shipCapacity()
 if(drill&&(d.sector==null||!b.openFace[d.sector])){
  const origin=d.sector??bearingSector
  d.sector=b.openFace[origin]?origin:nearestSector(b,origin,1)
 }
 const angle=drill?(d.sector+.5)*tauSector:bearing
 const j=drill?b.target[d.sector]:-1
 const radius=j>=0?b.size*(b.kind?b.surfaceProfile[d.sector]:(j+1-b.state.removed[d.sector][j]/b.unitsPerVein)/b.layers)+16:b.size+25
 if(!moveMothership(d,b.x+radius*Math.cos(angle),b.y+radius*Math.sin(angle),dt)||!drill)return
 d.mining=true
 d.heading=angle+Math.PI
 d.t+=dt
 if(d.t>=shipCycle()*Math.sqrt(drillEffort(b))){
  d.i=d.sector
  const cargo=d.n
  extract(b,d,true)
  if(d.n>cargo)recoverSurveyOre(b,d)
 }
 if(d.n>=shipCapacity()&&d.returnOnFull)orderMothershipHome()
}
function shipAction(action){
 if(real)return
 const d=s.mothership,b=bodies[d.site]
 if(action==='mine')orderMothershipSite(bodies[selected])
 if(action==='home')orderMothershipHome()
 if(action==='pilot')piloting=!piloting
 if(action==='auto')d.returnOnFull=!d.returnOnFull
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
 if(action==='fracture'&&known('shipFracture')&&shipNearby(b)&&b.left&&b.left>b.available&&!b.state.shipFracture&&s.powerLevel<9){
  b.state.shipFracture=true;survey(b);rebalance()
  notify('Fracture opened · '+b.name+' now supports '+fmt(sitePower(b))+' drill power')
 }
 if(action==='transfer'&&known('shipTransfer')&&s.units[1]&&shipNearby(b)&&d.n){
  const st=b.state
  st.ores??=Array(10).fill(0)
  for(const [ore,count] of Object.entries(d.bag))st.ores[ore]+=count
  st.n+=d.n;st.cash+=d.load;dropped+=d.n
  clearShipCargo(d);notify('Cargo awaiting haulers at '+b.name)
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
function mothershipPanel(){
 const d=s.mothership
 return '<article class="shipCockpit"><b>Mothership</b><p id="shipStatus"></p><progress id="shipCargo" aria-label="Mothership cargo"></progress>'+
  '<button id="shipPilot" data-ship="pilot" aria-pressed="'+piloting+'">'+(piloting?'Exit pilot controls':'Pilot from map')+'</button>'+
  '<p>In pilot mode, select a site to mine or click Earth to unload.</p>'+
  '<button data-ship="home">Return to Earth</button>'+
  '<label class="shipCheck"><input type="checkbox" id="shipAuto" '+(d.returnOnFull?'checked':'')+'> Return when full</label>'+
  '<div id="shipAbilities"></div></article>'+
  '<h2 class="shipHeading">Ship upgrades</h2>'+shipUpgrades.map(([name,detail],i)=>'<article><b>'+name+' · Lv. '+d.levels[i]+'</b><p>'+detail+'</p>'+requirements(shipUpgradeOre(i))+'<button data-ship-upgrade="'+i+'">Upgrade · ₡ '+fmt(shipUpgradePrice(i))+'</button></article>').join('')+
  '<button data-study="shipScan">Mothership research ↗</button><button class="pathLink" data-path="shipProspect">Mothership prestige perks ↗</button>'
}
function mothershipHud(){
 const d=s.mothership,b=bodies[d.site]
 const status=d.mode==='docked'?'Docked at Earth':d.mode==='home'?'Returning to Earth':d.n>=shipCapacity()?'Cargo hold full':d.mining?'Mining '+b?.name:'En route or holding at '+(b?.name||'site')
 const cargo=fmt(d.n)+' / '+fmt(shipCapacity())+' ore'
 $('shipMapStatus').hidden=!!real||(!piloting&&d.mode==='docked')
 $('shipMapStatus').textContent=(piloting?'Pilot · ':'Ship · ')+cargo
 if($('shipStatus')){
  $('shipStatus').textContent=status+' · '+cargo
  const pocket=b?.state.shipPocket
  if(pocket?.left)$('shipStatus').textContent+=' · Hidden pocket '+fmt(pocket.left)+' '+minerals[pocket.mineral][0]
  $('shipCargo').max=shipCapacity();$('shipCargo').value=d.n
  const abilities=[['scan','shipScan','Scan deposits',b?.left&&!b.state.shipScanned],['fracture','shipFracture','Fracture the surface',b?.left>b?.available&&!b.state.shipFracture&&s.powerLevel<9],['transfer','shipTransfer','Transfer cargo to haulers',s.units[1]&&d.n]]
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
function drawMothership(){
 if(real)return
 const d=s.mothership,size=Math.max(1,Math.min(32,13/scale))
 c.save();c.translate(d.x,d.y);c.rotate(d.heading);c.scale(size,size)
 if(d.mode!=='docked'){
  c.fillStyle='#6affdc88';c.beginPath();c.moveTo(-.8,-.25);c.lineTo(-1.6,0);c.lineTo(-.8,.25);c.fill()
 }
 c.fillStyle='#17364c';c.strokeStyle='#8ed9dd';c.lineWidth=.075
 c.beginPath();c.moveTo(1.14,0);c.lineTo(.36,-.52);c.lineTo(-.74,-.67);c.lineTo(-.58,-.3);c.lineTo(-.94,-.24);c.lineTo(-.94,.24);c.lineTo(-.58,.3);c.lineTo(-.74,.67);c.lineTo(.36,.52);c.closePath();c.fill();c.stroke()
 c.fillStyle='#c6f1ef';c.beginPath();c.moveTo(.86,0);c.lineTo(.15,-.2);c.lineTo(-.55,-.13);c.lineTo(-.55,.13);c.lineTo(.15,.2);c.closePath();c.fill()
 c.fillStyle='#f4c878';c.fillRect(-.76,-.48,.3,.1);c.fillRect(-.76,.38,.3,.1)
 c.restore()
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button')
 if(button?.dataset.ship)shipAction(button.dataset.ship)
 if(button?.dataset.shipUpgrade!=null)buyShipUpgrade(+button.dataset.shipUpgrade)
})
document.addEventListener('change',e=>{if(e.target.id==='shipAuto')shipAction('auto')})
