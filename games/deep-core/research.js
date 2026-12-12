'use strict'
// Project rows: key, label, data, seconds, materials, dependencies, effect.
const disciplines=[
 ['Extraction','#ffae72',[
 ['laser','Laser mining',50,300,{11:10},['haul'],'Unlock laser rigs. Their beams leave ore for haulers.'],
 ['blast','Demolition',400,600,{10:50,13:10},['laser'],'Unlock demolition drones.'],
 ['multi','Multi-sector drilling',750,720,{10:100,13:25},['blast'],'One additional sector per miner and laser cycle.'],
 ['rare','Rare mineral extraction',1600,900,{12:30},['multi','survey'],'Double damage against unlocked diamond and harder deposits.'],
 ['nano','Nanite assembly',10000,1800,{14:250,15:100},['rare','exotic'],'Unlock nanites.']
 ]],
 ['Logistics','#69e3fe',[
 ['haul','Cargo transport',5,35,{},[],'Unlock haulers. Requires six miners.'],
 ['cargo','Expanded racks',120,240,{10:15},['haul'],'Increase cargo capacity by 25%.'],
 ['routing','Advanced routing',350,420,{11:40},['cargo'],'Increase hauler flight speed by 20%.'],
 ['gravity','Gravity control',3000,1200,{13:100,14:50},['routing','support'],'Unlock gravity drones.'],
 ['remote','Remote unloading',4500,1500,{16:80},['gravity'],'Relay 20% of collected loads directly to Terra.']
 ]],
 ['Industry','#ffcf7e',[
 ['recipes','Advanced recipes',100,300,{11:10},[],'Enable construction of processor works and cryogenic plants.'],
 ['efficient','Process optimization',280,420,{10:40},['recipes'],'All production lines run 20% faster.'],
 ['parallel','Parallel production',600,600,{11:60},['efficient'],'Two simultaneous research projects and +25% factory output.'],
 ['reuse','Material recovery',1250,720,{15:30},['parallel'],'Recover inputs on 10% of factory batches. Stacks with prestige recycling.'],
 ['control','Automated manufacturing',2200,900,{16:20},['reuse'],'Enable automatic stock limits and unlock a third research slot.']
 ]],
 ['Science','#caa2ff',[
 ['survey','Asteroid surveys',150,360,{11:25},[],'Unlock surveyors. Each active scanner increases data generation.'],
 ['analysis','Anomaly analysis',250,360,{11:20},['survey'],'Automatically investigate anomalies for double data.'],
 ['support','Fleet support',1000,720,{11:100,12:25},['survey'],'Unlock support drones.'],
 ['accelerate','Research acceleration',800,480,{12:15},['analysis'],'Generate 35% more data and complete projects 35% faster.'],
 ['exotic','Exotic technology',2000,900,{14:35},['accelerate','recipes'],'Unlock the fusion reactor, nanofactory and matter stabilizer.']
 ]],
 ['Mothership','#65efcb',[
 ['shipScan','Deep Scanner',20,60,{0:20},[],'Survey a nearby site for hidden ore pockets, 15 data and 25% more mothership cargo value until it respawns.'],
 ['shipFracture','Fracture Drill',90,180,{11:8},['shipScan'],'Expose the next mineral tier at a nearby site for the entire fleet until the site respawns.'],
 ['shipTransfer','Orbital Transfer',120,240,{10:10,11:10},['shipScan','haul'],'Queue cargo for haulers to collect directly from the mothership without returning to Terra.']
 ]]
]
const projectMap=Object.fromEntries(disciplines.flatMap(b=>b[2].map(p=>[p[0],p])))
const droneTech=[null,'haul','laser','nano','survey','blast','support','gravity']
const labPrices=[{0:20},{0:100,1:10},{10:25,11:10},{11:75,12:10},{13:150,14:25},{15:300,16:50},{17:500,18:100},{19:1000}]
const labRates=[0,1,1.6,2.5,4,6,9,13,18]
function newResearch(){return {level:0,data:0,done:[],running:[],seen:[],scans:0}}
function initResearch(){
 if(s.research)return
 const legacy=!!s.time||!!s.fields
 const r=s.research=newResearch()
 if(real)r.done=Object.keys(projectMap)
 else if(legacy){
 const old=[true,s.units[0]>=5,s.stage>=2&&s.units[1],s.cores&&s.units[1],s.stage>=4,s.stage>=4&&s.units[1],s.stage>=7,s.stage>=8]
 r.done=droneTech.filter((id,k)=>id&&(old[k]||s.units[k]))
 if(s.industry.levels.slice(5).some(Boolean))r.done.push('recipes')
 if(s.industry.levels.slice(7).some(Boolean))r.done.push('exotic')
 }
}
const known=id=>s.research.done.includes(id)
const studySlots=()=>1+Number(known('parallel'))+Number(known('control'))
const facilityTech=i=>i<5?null:i<7?'recipes':'exotic'
const canConstruct=i=>s.industry.levels[i]>0||!facilityTech(i)||known(facilityTech(i))
const limitsEnabled=()=>s.perks.smart||known('control')
function buildLab(){
 const r=s.research,cost=labPrices[r.level]
 if(!cost||!enough(cost))return false
 spend(cost);r.level++;return true
}
function missingProject(id){
 const p=projectMap[id],r=s.research
 if(!p)return 'Unknown project'
 if(known(id))return 'Completed'
 if(r.running.some(j=>j.id===id))return 'In progress'
 if(!r.level)return 'Build the Research Center'
 if(id==='haul'&&s.units[0]<6)return 'Build six miners'
 const missing=p[5].filter(k=>!known(k))
 if(missing.length)return 'Requires '+missing.map(k=>projectMap[k][1]).join(' + ')
 if(r.running.length>=studySlots())return 'All slots busy'
 if(r.data<p[2])return 'Need '+Math.ceil(p[2]-r.data)+' more data'
 if(!enough(p[4]))return 'Need materials'
 return ''
}
function beginStudy(id){
 if(missingProject(id))return false
 const p=projectMap[id]
 spend(p[4]);s.research.data-=p[2];s.research.running.push({id,left:p[3]})
 return true
}
function investigate(){
 if(!s.research.level||!during(6)||s.event.scanned||paused)return
 s.event.scanned=true
 const amount=known('analysis')?60:30
 s.research.data+=amount;notify('Anomaly scan · +'+amount+' data')
}
const researchSpeed=()=>known('accelerate')?1.35:1
function dataRate(){
 const r=s.research
 return r.level?(labRates[r.level]+1.5*Math.log2(1+r.scans))*researchSpeed():0
}
function advanceResearch(dt){
 const r=s.research
 if(!r.level)return
 if(known('analysis')&&during(6))investigate()
 r.data+=dataRate()*dt/60
 const speed=researchSpeed()
 for(let i=r.running.length-1;i>=0;i--){
 const job=r.running[i]
 job.left-=dt*speed
 if(job.left>1e-8)continue
 r.running.splice(i,1);r.done.push(job.id)
 notify('Research complete · '+projectMap[job.id][1]);dirty=true
 }
}
function retainResearch(previous){
 const r=newResearch()
 r.done=previous.done.slice(0,perkLevel('archive')*2)
 r.level=Math.min(previous.level,perkLevel('campus'))
 return r
}
// Research interface
let focusTech='haul',renderedStudies=-1
function studyTime(seconds){
 const v=Math.ceil(seconds/researchSpeed())
 return Math.floor(v/60)+'m '+String(v%60).padStart(2,'0')+'s'
}
function selectStudy(id){
 focusTech=id
 if(!$('surface').open)openSurface()
 districtTab=4;showDistrict()
 $('groundPanel').scrollTop=0
 const el=$('techMap').querySelector('[data-study="'+id+'"]')
 el?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function studyPanel(){
 const r=s.research,p=projectMap[focusTech],i=droneTech.indexOf(focusTech)
 const centerCost=labPrices[r.level]
 $('techMap').innerHTML='<div class="treeIntro"><div><small>TERRA &nbsp; / &nbsp; SCIENCE</small><h2>Research Center</h2></div><strong>'+r.done.length+' / '+Object.keys(projectMap).length+' complete</strong></div><div class="lanes">'+disciplines.map(([name,color,projects])=>
 '<div style="--branch:'+color+'"><h3>'+name+'</h3>'+projects.map(([id,title,price,,,parents],index)=>{
 const k=droneTech.indexOf(id)
 const cross=parents.filter(t=>projects[index-1]?.[0]!==t)
 const linked=projects[index+1]?.[5].includes(id)
 return '<button data-linked="'+!!linked+'" data-study="'+id+'" aria-pressed="'+(focusTech===id)+'">'+(k>0?'<i style="background-position:'+k%4*100/3+'% '+(k<4?0:100)+'%"></i>':'')+'<b>'+title+'</b><span id="state-'+id+'"></span>'+(cross.length?'<em>+ '+cross.map(t=>projectMap[t][1]).join(', ')+'</em>':'')+'</button>'
 }).join('')+'</div>').join('')+'</div>'
 const header='<div class="dataBar"><small>Research data</small><div class="row"><strong id="dataTotal"></strong><span class="push" id="scienceRate"></span></div><div id="runningStudies"></div></div>'
 const center='<article><b>Research Center · Lv. '+r.level+'</b><p>+5 data per new mineral, +10 per cleared asteroid. Scan cosmic anomalies and deploy surveyors for more.</p><p id="scanRate"></p>'+(centerCost?'<div id="centerCost"></div><button id="expandLab">'+(r.level?'Upgrade':'Construct')+' · '+labRates[r.level+1]+' base data/min</button>':'Maximum level')+'</article>'
 const card='<article class="project"><small>Selected project</small><h2>'+p[1]+'</h2><p>'+p[6]+'</p>'+
 (p[5].length?'<div class="needs">'+p[5].map(id=>'<button data-study="'+id+'">'+(known(id)?'✓ ':'↖ ')+projectMap[id][1]+'</button>').join('')+'</div>':'')+
 '<p>'+fmt(p[2])+' data · '+studyTime(p[3])+'</p><div id="studyCost"></div><button id="beginStudy"></button>'+
 (i>0?'<p><b>'+names[i]+' assembly</b> · after research</p><p>'+[cost(i,1).toLocaleString()+' credits',...Object.entries(droneParts(i,1)).map(([m,n])=>n+' '+materialName(m))].join(' · ')+'</p>':'')+'</article>'
 return header+(r.level?card+center:center+card)+'<p>Projects spend data and materials when started and continue offline. Prestige resets projects and data. The Blueprint archive and Permanent campus skills preserve completed research and center levels.</p>'
}
function scienceHud(){
 const r=s.research
 if($('scienceLink'))$('scienceLink').textContent=r.level?'Research · '+fmt(r.data)+' data · '+r.running.length+'/'+studySlots()+' active ↗':'Build Research Center · 20 Stone ↗'
 if(!$('surface').open)return
 if(r.done.length!==renderedStudies){showDistrict();return}
 if(districtTab!==4)return
 $('dataTotal').textContent=fmt(r.data,1)
 $('scienceRate').textContent='+'+fmt(dataRate(),2)+' / min'
 $('scanRate').textContent=r.scans+' surveyors scanning · '+labRates[r.level]+' base data/min'
 $('runningStudies').innerHTML='<p>'+r.running.length+' of '+studySlots()+' slots active</p>'+r.running.map(j=>'<div class="row">'+projectMap[j.id][1]+'<strong class="push">'+studyTime(j.left)+'</strong></div><progress value="'+(1-j.left/projectMap[j.id][3])+'" max="1"></progress>').join('')
 for(const [id,p] of Object.entries(projectMap)){
 const el=$('state-'+id),job=r.running.find(j=>j.id===id)
 el.textContent=known(id)?'✓ Complete':job?studyTime(job.left):fmt(p[2])+' data'
 el.parentElement.className=known(id)?'learned':job?'active':missingProject(id)?'':'ready'
 }
 if($('expandLab')){
 const co=labPrices[r.level]
 $('centerCost').innerHTML=requirements(co)
 $('expandLab').disabled=!enough(co)
 }
 $('studyCost').innerHTML=known(focusTech)||r.running.some(j=>j.id===focusTech)?'':requirements(projectMap[focusTech][4])
 const reason=missingProject(focusTech)
 $('beginStudy').disabled=!!reason
 $('beginStudy').textContent=reason||'Start project'
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.study)return selectStudy(b.id==='scienceLink'||b.id==='centerSite'?(s.research.running[0]?.id||droneTech.slice(1).find(id=>!known(id))||focusTech):b.dataset.study)
 if((b.id==='expandLab'&&buildLab())||(b.id==='beginStudy'&&beginStudy(focusTech))){
 showDistrict();menu();save()
 }
})
