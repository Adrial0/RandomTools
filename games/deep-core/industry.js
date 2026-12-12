'use strict'
const mills=[
 ['Steelworks','Steel',{2:2},5,{0:25}],
 ['Circuit plant','Electronics',{1:2,0:1},7,{0:30,1:5}],
 ['Crystal refinery','Precision crystals',{6:2},15,{10:25,11:15}],
 ['Alloy forge','Reinforced alloys',{5:2,10:2},12,{10:20,11:10}],
 ['Quantum lab','Quantum components',{7:1,11:2,12:1},24,{11:40,12:5,13:10}],
 ['Processor works','Processors',{11:5,4:2},9,{10:150,11:75,4:20}],
 ['Cryogenic plant','Superconductors',{3:3,8:2},10,{13:100,15:25}],
 ['Fusion reactor','Fusion cells',{16:2,13:3},12,{15:150,16:50}],
 ['Nanofactory','Nanomachines',{14:3,15:5},16,{17:50,14:150}],
 ['Matter stabilizer','Exotic matter',{9:5,17:2},20,{18:100,17:150}]
]
const hulls=[[1,1],[3,1],[3,5,2],[0,8,4,3,5],[2,6,1],[8,3,0,2],[4,10,4,1],[5,12,5,4,1]]
const ranks=['Industrial','Plasma','Fusion','Molecular','Quantum','Antimatter','Void','Singularity']
const specialties=['+20% flight at Mk II · 15% extra strike at III · 2 sectors at IV · 20% instant delivery at V · 3 sectors at VI · double damage at VII · 5 sectors at VIII','Collect partial loads at III · relay 25% of full loads instantly at VI · 50% at VIII','Extra sector at III, VI and VIII','Extra sector at III, VI and VIII','+15% mineral value at III · +30% at VI · +50% at VIII','Three extra sectors at III, VI and VIII','+15% fleet drill speed at III · +30% at VI · +50% at VIII','+40 km pickup limit at III, VI and VIII']
const tierSteps=k=>Number(s.industry.mk[k]>=2)+Number(s.industry.mk[k]>=5)+Number(s.industry.mk[k]>=7)
const evolved=k=>s.industry.mk[k]>=2
const specialtyBoost=k=>s.units[k]?[1,1.15,1.3,1.5][tierSteps(k)]:1
const roles=['drilling speed','cargo capacity','drilling speed','surface extraction speed','survey bonus','blast frequency','support bonus','pickup radius before cap']
const parts=(row,n=1)=>Object.fromEntries(row.flatMap((v,i)=>v&&n?[[10+i,v*n]]:[]))
const materialName=m=>m<10?minerals[m][0]:mills[m-10][1]
const perkLevel=id=>s.perks[id]||0
let offlineFactory=false,autoClock=0
function initIndustry(){
 while(s.stock.length<20)s.stock.push(0)
 while(s.builds.length<7)s.builds.push(0)
 const a=s.industry??={mk:Array(8).fill(0)}
 for(const key of ['levels','progress','off','sell','carry','limits','priority','auto']){
 a[key]??=[]
 while(a[key].length<10)a[key].push(key==='priority'?1:0)
 }
 a.route??=0
 autoClock=0
}
const modelBonus=[1,1.4,2,3,4.5,7,11,18]
const mkBonus=k=>modelBonus[s.industry.mk[k]]
const scales=[[10,1],[50,1.1],[100,1.3],[250,2],[500,3.5],[1000,7],[2500,20],[5000,50],[10000,120],[25000,400],[50000,1000]]
function materialScale(n){
 if(n<=10)return 1
 for(let i=1;i<scales.length;i++){
 const [end,b]=scales[i],[start,a]=scales[i-1]
 if(n<=end)return a+(b-a)*(n-start)/(end-start)
 }
 return 1000
}
function droneParts(k,n){
 const cost={},row=hulls[k],discount=1-.02*perkLevel('assembly')
 for(let j=Math.max(s.units[k],[10,1][k]||0);j<s.units[k]+n;j++){
 const factor=materialScale(j)*discount
 for(let i=0;i<row.length;i++)if(row[i])cost[10+i]=(cost[10+i]||0)+Math.max(1,Math.round(row[i]*factor))
 }
 return cost
}
let materialHistory=[],materialSeconds=0,materialSample
function emptyMaterialSample(){
 return {seconds:0,added:new Float64Array(20),removed:new Float64Array(20)}
}
function resetMaterialFlow(){
 materialHistory=[];materialSeconds=0
 materialSample=emptyMaterialSample()
}
function changeMaterial(id,amount){
 s.stock[id]+=amount
 if(amount>0)materialSample.added[id]+=amount
 else if(amount<0)materialSample.removed[id]-=amount
}
function sampleMaterialFlow(dt){
 materialSample.seconds+=dt
 if(materialSample.seconds<1)return
 materialHistory.push(materialSample)
 materialSeconds+=materialSample.seconds
 materialSample=emptyMaterialSample()
 while(materialHistory.length>1&&materialSeconds-materialHistory[0].seconds>=60){
 materialSeconds-=materialHistory.shift().seconds
 }
}
function materialRates(){
 const additions=materialSample.added.slice(),removals=materialSample.removed.slice()
 let left=Math.max(0,60-materialSample.seconds)
 for(let i=materialHistory.length-1;i>=0&&left>0;i--){
 const sample=materialHistory[i]
 const seconds=Math.min(left,sample.seconds),weight=seconds/sample.seconds
 for(let m=0;m<20;m++){
 additions[m]+=sample.added[m]*weight
 removals[m]+=sample.removed[m]*weight
 }
 left-=seconds
 }
 const perMinute=60/Math.max(1,60-left)
 return [additions.map(n=>n*perMinute),removals.map(n=>n*perMinute)]
}
function materialRateLabel(id,rates){
 const added=rates[0][id],removed=rates[1][id]
 const net=added-removed
 const number=n=>fmt(Math.abs(n),Math.abs(n)<100?1:0).replace(/\.0$/,'')
 const signed=n=>Math.abs(n)<.05?'0':(n<0?'−':'+')+number(n)
 const help='Per game minute · In '+signed(added)+' · Used '+signed(-removed)+' · Net '+signed(net)
 return '<div class="materialRates" title="'+help+'" aria-label="'+help+'"><span class="'+(added>=.05?'flowIn':'flowZero')+'">'+signed(added)+'</span><span class="'+(removed>=.05?'flowOut':'flowZero')+'">'+signed(-removed)+'</span><b class="flowNet '+(net>=.05?'flowIn':net<=-.05?'flowOut':'flowZero')+'">'+signed(net)+'</b></div>'
}
function receive(m,n){
 const a=s.industry
 let split=a.carry[m]+a.sell[m]*n
 let sold=Math.floor(split/100)
 a.carry[m]=split%100
 changeMaterial(m,n)
 if(sold)changeMaterial(m,-sold)
 const extra=sold*minerals[m][3]
 s.cash+=extra;s.total+=extra;income+=extra
}
const millUpgrades=[[],[5,3],[20,10],[75,40],[200,100,0,10],[500,250,0,50],[1200,600,0,150],[3000,1500,0,400,25],[7500,3000,0,1000,100],[15000,7500,0,2500,250],[35000,15000,0,6000,750],[75000,35000,0,15000,2000],[150000,75000,0,35000,5000],[350000,150000,0,75000,12000],[750000,350000,0,150000,30000]]
const retrofitRecipes=[[25,10],[200,100,25],[2000,1000,0,500],[0,0,5000,10000,1000],[0,0,0,0,5000,25000,10000],[0,0,0,0,0,0,0,50000,25000],[0,0,0,0,0,0,0,0,100000,50000]]
function millCost(i){const n=s.industry.levels[i];return n?parts(millUpgrades[n]):mills[i][4]}
function retroCost(k){return parts(retrofitRecipes[s.industry.mk[k]])}
function millRate(i,n=s.industry.levels[i]){
 return n?(known('efficient')?1.2:1)*(known('parallel')?1.25:1)*1.55**(n-1)*(1+.15*s.builds[3]+(built(3)?.5:0))*(1+.1*perkLevel('industry'))/mills[i][3]:0
}
function room(i){
 return limitsEnabled()&&s.industry.limits[i]?Math.max(0,s.industry.limits[i]-s.stock[i+10]):Infinity
}
function produce(dt){
 const a=s.industry
 if(offlineFactory)dt*=1+.1*perkLevel('temporal')
 for(let i=0;i<10;i++){
 if(!a.levels[i]||a.off[i]||!room(i))continue
 const recipe=mills[i][2]
 if(!enough(recipe))continue
 a.progress[i]+=dt*millRate(i)
 if(a.progress[i]<1)continue
 let qty=Math.min(room(i),Math.floor(a.progress[i]))
 for(const m in recipe)qty=Math.min(qty,Math.floor(s.stock[m]/recipe[m]))
 let paid=qty
 const chance=.02*perkLevel('recycle')+(known('reuse')?.1:0)
 if(chance)for(let j=0;j<qty;j++)if(rnd()<chance)paid--
 for(const m in recipe)changeMaterial(m,-paid*recipe[m])
 changeMaterial(10+i,qty)
 a.progress[i]%=1
 }
}
const haulModes=['Balanced','Factory supply','Profit','Clearance','Manual']
const needs=new Float64Array(10),urgency=new Float64Array(10)
function prioritize(){
 const a=s.industry
 needs.fill(0);urgency.fill(0)
 for(let i=0;i<10;i++)if(a.levels[i]&&!a.off[i]&&room(i)){
 const recipe=mills[i][2],rate=millRate(i)
 for(const m in recipe)if(m<10){
 needs[m]+=rate*recipe[m]
 if(s.stock[m]<recipe[m])urgency[m]=12
 }
 }
 for(let m=0;m<10;m++){
 const sec=s.stock[m]/needs[m]
 let p=urgency[m]||(sec<60?6:sec<300?3:needs[m]&&sec>1800?.4:1)
 urgency[m]=[p,needs[m]?p*p:.2,Math.sqrt(minerals[m][3]),1,a.priority[m]][a.route]
 }
}
function autoBuild(dt){
 if(!s.perks.shipyard||(autoClock+=dt)<5)return
 autoClock%=5
 let changed=false
 for(let k=0;k<8;k++)if(s.industry.auto[k]&&available(k)&&count()<cap()){
 const price=cost(k,1),co=droneParts(k,1)
 if(s.cash>=price&&enough(co)){s.cash-=price;spend(co);s.units[k]++;changed=true}
 }
 if(changed){syncFleet();dirty=true}
}
function haulSelect(depot=false){
 return '<label class="haul">Hauling <select id="'+(depot?'haulDepot':'haulMode')+'">'+haulModes.map((name,i)=>'<option value="'+i+'" '+(s.industry.route===i?'selected':'')+'>'+name+'</option>').join('')+'</select></label><p>'+['Prioritize stalled inputs, then supplies under one and five minutes.','Prefer active factory inputs.','Prioritize high-value ore.','Clear large nearby piles first.','Set ore weights in Colony → Depot.'][s.industry.route]+'</p>'
}
function age(){
 const n=s.industry.levels.filter(Boolean).length,b=s.builds.filter(v=>v===10).length
 return b===7?6:b>=3?5:n===10?4:n>=8?3:n>=5?2:n>=2?1:0
}
const eras=['Frontier','Industrial','Manufacturing','Advanced','Fusion','Planetary','Interstellar']
function surfaceLink(){return '<button data-land="1">Visit Terra · Industry ↗</button>'}
let districtTab=0
const isSurfaceHash=()=>location.hash==='#terra'||location.hash==='#earth'
function openSurface(){
 if(!isSurfaceHash())window.history.pushState({earth:true},'','#terra')
 if(!$('surface').open)$('surface').showModal()
 districtTab=0
 showDistrict()
}
function syncSurface(){
 if(isSurfaceHash())openSurface()
 else if($('surface').open)$('surface').close()
}
window.addEventListener('hashchange',syncSurface)
window.addEventListener('DOMContentLoaded',syncSurface)
document.getElementById('surface').onclose=()=>{
 if(isSurfaceHash()){
 if(window.history.state?.earth)window.history.back()
 else window.history.replaceState(null,'',location.pathname+location.search)
 }
}
function showDistrict(){
 const a=s.industry
 $('groundNav').innerHTML=['Factories','Retrofits','Orbitals','Depot','Research'].map((title,i)=>'<button class="'+(i===districtTab?'chosen':'')+'" data-district="'+i+'">'+title+'</button>').join('')
 renderedStudies=s.research.done.length
 $('techMap').hidden=districtTab!==4
 $('centerSite').hidden=districtTab===4
 $('centerSite').classList.toggle('installed',!!s.research.level)
 $('centerLabel').textContent=s.research.level?'Research · '+s.research.level:'+ Research'
 const era=age(),advanced=a.levels.slice(5).some(Boolean)||era>=2
 $('valley').dataset.era=era
 $('valley').classList.toggle('expanded',advanced)
 $('valley').classList.toggle('hasLift',built(1)||era>=5)
 $('valley').classList.toggle('hasMoon',built(6))
 const slots=advanced?[0,1,2,3,4,5,6,7,8,9]:[0,1,2,3,4,10]
 $('plots').innerHTML=slots.map(i=>{
 const level=i===10?1+s.bays:a.levels[i],name=i===10?'Spaceport':mills[i][0]
 const pos=i===10?5:i%5,stage=Math.min(3,Math.floor(level/5))
 return '<button class="plot '+(level?'built':'empty')+'" data-plot="'+i+'" data-phase="'+stage+'">'+(level?'<i style="background-image:url('+(i>=5&&i<10?'advanced':'plants')+'.png);background-position:'+(pos%3*50)+'% '+(pos<3?0:100)+'%;--growth:'+(.87+stage*.065)+'"></i><em></em>':'')+'<span>'+(level?'':'+ ')+name+(level?' · '+level:'')+'</span></button>'
 }).join('')
 const action=(type,i,label)=>'<div id="cost-'+type+i+'"></div><button data-order="'+type+'" data-index="'+i+'">'+label+'</button>'
 let h=''
 if(districtTab===4)h=studyPanel()
 else if(!districtTab){
 h='<small>Production lines · Permanent</small><p>Unlock copper and iron with Drill power in the Colony tab, then mine Nyx and Vesta. Lines use stock automatically, even offline. Keep steel and electronics ahead of demand. Pause processors and alloys when saving for upgrades.</p>'
 h+=mills.map(([name,out,recipe],i)=>{
 const level=a.levels[i]
 return '<article id="mill'+i+'"><b>'+name+'</b><strong class="push">Lv. '+level+'</strong><p>'+Object.entries(recipe).map(([m,n])=>n+' '+materialName(m)).join(' + ')+' → 1 '+out+'</p>'+
 (level?'<progress max="1" id="line'+i+'"></progress><p id="output'+i+'"></p><button data-stop="'+i+'">'+(a.off[i]?'Resume':'Pause')+' line</button>':'')+
 (limitsEnabled()&&level?'<label>Stop at (0 = unlimited) <input type="number" min="0" max="1000000000" data-limit="'+i+'" value="'+a.limits[i]+'"></label>':'')+
 (!canConstruct(i)?'<button data-study="'+facilityTech(i)+'">Research '+projectMap[facilityTech(i)][1]+' ↗</button>':level<15?action('mill',i,(level?'Upgrade':'Construct')+' · '+fmt(millRate(i,level+1)*60,1)+'/min'):'Maximum level')+'</article>'
 }).join('')
 }else if(districtTab===1){
 h='<small>Fleet evolution</small><p>Refit all present and future ships of one class. Retrofits improve class performance and unlock abilities. Retrofits survive prestige.</p>'
 h+=names.map((name,i)=>{
 let n=a.mk[i]
 return '<article><div class="row"><div class="ship" style="background-position:'+i%4*100/3+'% '+(i<4?0:100)+'%"></div><b>'+ranks[n]+' '+name+' · Mk '+(n+1)+'</b></div><p>+'+((mkBonus(i)-1)*100).toFixed(1)+'% '+roles[i]+'</p><p>'+specialties[i]+'</p>'+(s.perks.shipyard?'<label>Auto-build every 5s <input type="checkbox" data-auto="'+i+'" '+(a.auto[i]?'checked':'')+'></label>':'')+(n===7?'Fully evolved':action('mk',i,'Refit to '+ranks[n]+' · Mk '+(n+2)+' · '+modelBonus[n+1]+'×'))+'</article>'
 }).join('')
 }else if(districtTab===2){
 h='<small>Permanent megastructures</small><p>Every stage adds hardware in orbit. Complete all ten for the full benefit.</p>'+projectsInOrbit.map(([name,desc],i)=>'<article><b>'+name+'</b><strong class="push">'+s.builds[i]+'/10</strong><progress max="10" value="'+s.builds[i]+'"></progress><p>'+desc+'</p>'+(built(i)?'Operational':action('stage',i,'Build stage '+(s.builds[i]+1)))+'</article>').join('')
 }else{
 h=haulSelect(true)+'<small>Delivery routing</small><p>All deliveries earn their normal credits. Sell a share for extra base credits, or keep it for industry. Set sales to 0% to keep everything.</p>'+minerals.map(([name,,,price],i)=>'<article><div class="row"><div><b>'+name+'</b><br><strong id="raw'+i+'"></strong></div><div id="rawFlow'+i+'"></div><select aria-label="'+name+' sales" class="push" data-sale="'+i+'">'+[0,25,50,75,100].map(n=>'<option value="'+n+'" '+(a.sell[i]===n?'selected':'')+'>Sell '+n+'%</option>').join('')+'</select></div><p>+₡ '+price+' per unit sold</p>'+(a.route===4?'<label>Pickup weight <select data-weight="'+i+'">'+[1,2,4,8,16].map(w=>'<option '+(a.priority[i]===w?'selected':'')+'>'+w+'</option>').join('')+'</select></label>':'')+'</article>').join('')
 }
 if(districtTab!==4)$('techMap').innerHTML=''
 $('groundPanel').innerHTML=h
 industryHud();scienceHud()
}
function orderCost(type,i){
 if(type==='stage')return !built(i)&&stageCost(i)
 if(type==='mill')return canConstruct(i)&&s.industry.levels[i]<15&&millCost(i)
 if(type==='mk')return s.industry.mk[i]<7&&retroCost(i)
}
function industryHud(){
 if(!$('surface').open)return
 const a=s.industry
 $('district').textContent=(real?'Demo · ':'')+a.levels.filter(Boolean).length+' / 10 · '+eras[age()]
 $('balanceEarth').textContent='₡ '+fmt(s.cash)
 $('valley').classList.toggle('paused',paused)
 $('plantPause').textContent=paused?'Resume':'Pause'
 const rates=materialRates()
 $('groundGoods').innerHTML='<small class="flowUnit" title="Produced · Used · Net per game minute">In · Used · Net / min</small>'+mills.map(([,name],i)=>'<div class="materialCell"><div class="materialAmount">'+name+'<strong>'+fmt(s.stock[10+i])+'</strong></div>'+materialRateLabel(10+i,rates)+'</div>').join('')
 for(const el of $('groundPanel').querySelectorAll('[data-order]')){
 const {order:type,index}=el.dataset,i=+index,cost=orderCost(type,i)
 el.disabled=!cost||!enough(cost)
 $('cost-'+type+i).innerHTML=cost?requirements(cost):''
 }
 for(let i=0;i<10;i++){
 if($('raw'+i))$('raw'+i).textContent=fmt(s.stock[i])
 if($('rawFlow'+i))$('rawFlow'+i).innerHTML=materialRateLabel(i,rates)
 if(!$('line'+i))continue
 $('line'+i).value=a.progress[i]
 const missing=Object.entries(mills[i][2]).filter(([m,n])=>s.stock[m]<n).map(([m])=>materialName(m))
 $('output'+i).textContent=a.off[i]?'Line paused':!room(i)?'Stock limit reached':missing.length?'Waiting for '+missing.join(' + '):fmt(millRate(i)*60,1)+' / min'+(paused?' · Game paused':'')
 }
}
document.getElementById('surface').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 let d=b.dataset
 if(b.id==='depart')return $('surface').close()
 if(b.id==='plantPause')return $('pause').click()
 if(d.district!=null||d.plot!=null){
 districtTab=d.district!=null?+d.district:d.plot==='10'?2:0
 showDistrict();$('groundPanel').scrollTop=0
 if(d.plot!=null&&d.plot!=='10')$('mill'+d.plot).scrollIntoView({block:'nearest'})
 return
 }
 const a=s.industry
 if(d.stop!=null)a.off[d.stop]=!a.off[d.stop]
 else if(d.order){
 const i=+d.index,cost=orderCost(d.order,i)
 if(!cost||!enough(cost))return
 spend(cost)
 if(d.order==='mill')a.levels[i]++
 if(d.order==='mk'){a.mk[i]++;refreshModels()}
 if(d.order==='stage')s.builds[i]++
 }else return
 showDistrict();menu();save()
}
document.getElementById('surface').onchange=e=>{
 const {weight,auto,limit}=e.target.dataset
 if(e.target.id==='haulDepot'){s.industry.route=+e.target.value;showDistrict();menu();save()}
 if(weight!=null){s.industry.priority[weight]=+e.target.value;save()}
 if(auto!=null){s.industry.auto[auto]=e.target.checked;save()}
 if(limit!=null){s.industry.limits[limit]=Math.max(0,Math.min(1e9,Math.floor(+e.target.value||0)));e.target.value=s.industry.limits[limit];save()}
 const m=e.target.dataset.sale
 if(m!=null){s.industry.sell[m]=+e.target.value;save()}
}
document.addEventListener('click',e=>{if(e.target.dataset.land)openSurface()})
let modelAtlas
function refreshModels(){
 modelAtlas=null;icons=null
 if(gpuFleet?.invalidate)gpuFleet.invalidate()
}
function fleetModels(){
 if(modelAtlas)return modelAtlas
 if(!s.industry.mk.some(Boolean))return art.drones
 const img=art.drones,atlas=document.createElement('canvas')
 atlas.width=img.naturalWidth;atlas.height=img.naturalHeight
 const ctx=atlas.getContext('2d'),w=atlas.width/4,h=atlas.height/2
 for(let k=0;k<8;k++){
 const n=s.industry.mk[k]
 ctx.save();ctx.translate((k%4+.5)*w,(Math.floor(k/4)+.5)*h);ctx.scale(w/100,h/100)
 for(let sign of [-1,1]){
 ctx.save();ctx.scale(1,sign)
 for(let j=0;j<Math.min(n,4);j++){
 ctx.fillStyle='#1b344e';ctx.strokeStyle='#b1cadb';ctx.lineWidth=1
 ctx.beginPath();ctx.moveTo(-31+j*14,13);ctx.lineTo(-45+j*14,32+j*2);ctx.lineTo(-26+j*14,29+j*2);ctx.lineTo(-14+j*14,12);ctx.closePath();ctx.fill();ctx.stroke()
 ctx.fillStyle=['','#6affdd','#ffce65','#bf9bff','#90e9ff','#ff7846','#c668ff','#ffffff'][n]
 if(n>4)ctx.fillRect(-39+j*14,29+j*2,3,(n-4)*4)
 ctx.fillRect(-40+j*14,28+j*2,10,2.5)
 }
 ctx.restore()
 }
 ctx.drawImage(img,k%4*w,Math.floor(k/4)*h,w,h,-50,-50,100,100)
 ctx.restore()
 }
 return modelAtlas=atlas
}
function orbitalHull(width,height,light){
 const hull=c.createLinearGradient(0,-height,0,height)
 hull.addColorStop(0,'#d3e1ed');hull.addColorStop(.36,'#607890')
 hull.addColorStop(.61,'#2b4057');hull.addColorStop(1,'#121d30')
 c.fillStyle=hull;c.strokeStyle='#9cb7cb';c.lineWidth=.65
 c.beginPath()
 c.moveTo(-width,-height*.48);c.lineTo(-width*.48,-height)
 c.lineTo(width*.6,-height);c.lineTo(width,-height*.52)
 c.lineTo(width,height*.52);c.lineTo(width*.6,height)
 c.lineTo(-width*.48,height);c.lineTo(-width,height*.48)
 c.closePath();c.fill();c.stroke()
 c.fillStyle='#1c334b';c.fillRect(-width*.62,-height*.35,width*1.24,height*.7)
 c.fillStyle=light
 for(let i=-1;i<=1;i++)c.fillRect(i*width*.35-1,-.65,2,1.3)
}
function orbitalPanel(width,height,color){
 c.fillStyle='#101c31';c.strokeStyle='#7298b0';c.lineWidth=.7
 c.fillRect(-width/2,-height/2,width,height);c.strokeRect(-width/2,-height/2,width,height)
 c.fillStyle=color
 for(let row=0;row<4;row++){
 for(let col=0;col<2;col++)c.fillRect(-width/2+.7+col*width/2,-height/2+.7+row*height/4,width/2-1.3,height/4-1.1)
 }
}
// District positions follow Terra's continents and archipelagos.
const earthDistricts=[[23,-5,-.6],[33,-11,1],[26,0,-.4],[12,13,-.7],
 [27,14,-.8],[-26,-8,.6],[-12,-27,-.6],[-10,-1,.35],[-4,16,-.2],[38,10,-.7]]
let earthLights,earthLightsKey
function drawEarthLights(){
 const levels=s.industry.levels
 const key=levels.join(',')
 if(key!==earthLightsKey){
 earthLightsKey=key
 earthLights=document.createElement('canvas')
 earthLights.width=earthLights.height=432
 const light=earthLights.getContext('2d')
 light.setTransform(4,0,0,4,216,216)
 for(let i=0;i<earthDistricts.length;i++){
 if(!levels[i])continue
 const [x,y,angle]=earthDistricts[i]
 const spread=1+Math.sqrt(levels[i])*.56
 light.save();light.translate(x,y);light.rotate(angle)
 const glow=light.createRadialGradient(0,0,0,0,0,spread*1.65)
 glow.addColorStop(0,'#a4f3ff9c');glow.addColorStop(.32,'#60cafb50');glow.addColorStop(1,'#60cafb00')
 light.fillStyle=glow
 light.fillRect(-spread*2,-spread*2,spread*4,spread*4)
 light.strokeStyle='#b9edffc0';light.lineWidth=.18
 for(let road=-1;road<=1;road++){
 light.beginPath();light.moveTo(-spread,road*spread*.32)
 light.quadraticCurveTo(0,road*spread*.32+.5,spread,road*spread*.25);light.stroke()
 }
 for(let j=0;j<9+levels[i]*5;j++){
 const radius=Math.sqrt((j+.5)/(9+levels[i]*5))*spread
 const a=j*2.39996+i
 light.fillStyle=j%7===0?'#e5fdff':'#ffdbaed4'
 light.beginPath()
 light.arc(Math.cos(a)*radius,Math.sin(a)*radius*.57,j%7===0?.24:.13,0,Math.PI*2)
 light.fill()
 }
 // Cool white hubs distinguish industrial districts from the gold city lights.
 light.strokeStyle='#82e2ffc9';light.lineWidth=.17
 light.beginPath();light.ellipse(0,0,spread*.32,spread*.2,0,0,Math.PI*2);light.stroke()
 light.fillStyle='#e3fbff'
 light.beginPath();light.arc(0,0,.32+levels[i]*.015,0,Math.PI*2);light.fill()
 light.restore()
 }
 }
 const radius=54*earthScale
 c.drawImage(earthLights,-radius,-radius,radius*2,radius*2)
}
function drawIndustry(){
 drawEarthLights()
 for(let i=3;i<7;i++){
 const radius=dockRadius+62+(i-3)*20
 for(let j=0;j<s.builds[i];j++){
 const a=phase*(i%2?1:-1)*.045+j*tau/10
 c.save();c.rotate(a);c.translate(radius,0)
 if(i===3){
 c.save();c.translate(0,-9);orbitalPanel(9,12,'#8b6ec4');c.restore()
 c.save();c.translate(0,9);orbitalPanel(9,12,'#5c92b8');c.restore()
 orbitalHull(6,4,'#ffd277')
 }
 if(i===4){
 orbitalHull(11,6,'#a5f9ff')
 c.save();c.translate(-7,6);orbitalHull(4,3,'#80d9ff');c.restore()
 c.save();c.translate(6,-6);orbitalHull(4,3,'#80d9ff');c.restore()
 }
 if(i===5||i===6){
 const light=i===5?'#d8a6ff':'#80dfb4'
 c.strokeStyle='#45617a';c.lineWidth=3
 c.beginPath();c.ellipse(0,0,7,10,-.35,0,tau);c.stroke()
 c.strokeStyle=light;c.lineWidth=1.25
 c.beginPath();c.ellipse(0,0,7,10,-.35,phase,phase+tau*.73);c.stroke()
 orbitalHull(4,3,light)
 }
 c.restore()
 }
 }
 if(s.builds[6]){
 c.save();c.rotate(artificialOrbitAngle());c.translate(artificialOrbit,0)
 const r=2+s.builds[6]*1.4
 const g=c.createRadialGradient(-r*.4,-r*.4,.2,0,0,r)
 g.addColorStop(0,'#b7f8df');g.addColorStop(.55,'#3689ac');g.addColorStop(1,'#102940')
 c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,tau);c.fill()
 arc(r+2,0,tau,'#74e9ff',.8)
 c.restore()
 }
}
