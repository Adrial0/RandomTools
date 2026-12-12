'use strict'
const tutorialKey='deep-core-tutorial-v1'
let tutorialState,activeHint,tutorialSummary=false
const tutorialGuide=document.getElementById('tutorialGuide')
const hintDone=id=>!!tutorialState.done[id]
function storeTutorial(){
 try{localStorage.setItem(tutorialKey,JSON.stringify(tutorialState))}catch{}
}
function completeHint(id){
 if(!tutorialState||hintDone(id))return
 tutorialState.done[id]=true
 storeTutorial()
}
function openTutorial(){
 tutorialState.mode='guided'
 storeTutorial()
 updateTutorial()
}
function initTutorial(){
 try{tutorialState=JSON.parse(localStorage.getItem(tutorialKey))}catch{}
 tutorialState??={mode:s.time?'off':'offer',done:{}}
}
function tutorialHints(){
 const earth=$('surface').open
 const tabButton=i=>'#tabs [data-tab="'+i+'"]'
 const earthControl=earth?'#depart':tab===1?'[data-land]':tabButton(1)
 const scienceControl=earth?(districtTab===4?'[data-study="haul"]':'#groundNav [data-district="4"]'):
  tab===0?'#scienceLink':tabButton(0)
 const hints=[]
 const hint=(id,title,body,target,informational=false)=>hints.push({id,title,body,target,informational})
 if(!hintDone('ship')&&!earth){
  if(s.mothership.mode!=='docked'||s.total>0)completeHint('ship')
  else hint('ship','Launch your mothership','Choose Pilot from map, then click Kestrel to fly there and start drilling.',piloting?'@asteroid':tab===7?'#shipPilot':tabButton(7))
 }
 if(!hintDone('shipUnload')&&!earth){
  if(s.total>0)completeHint('shipUnload')
  else if(s.mothership.n>=3&&s.mothership.mode==='site')hint('shipUnload','Unload at Terra','Return with at least three ore to afford a miner, or wait for the hold to fill.',tab===7||tab===2?'[data-ship="home"]':tabButton(7))
 }
 if(!hintDone('site')){
  if(tab===2)completeHint('site')
  else if(!earth&&s.units[0]&&!piloting)hint('site','Watch your first miners','Select an asteroid to inspect its deposits.','@asteroid')
 }
 if(!earth&&!hintDone('delivery')&&s.total>0)
  hint('delivery','Your first delivery','Unloading ore at Terra adds credits and construction materials.','#money',true)
 if(!hintDone('miner')){
  if(s.units[0])completeHint('miner')
  else if(!earth&&s.cash>=cost(0,1)&&count()<cap())
   hint('miner','Build your first miner','Use your delivery credits to launch a drone that mines automatically.',tab===0?'[data-buy="0"]':tabButton(0))
 }
 if(!hintDone('followShip')){
  if(followingMothership)completeHint('followShip')
  else if(!earth&&tab===7&&s.mothership.mode==='site')
   hint('followShip','Follow your mothership','Lock the camera to the ship. Zoom in or drag ahead to watch where it’s going while staying locked on.','#shipFollow')
 }
 if(!hintDone('fleetOrder')){
  if(s.fleetTarget!=null)completeHint('fleetOrder')
  else if(!earth&&tab===2&&s.units[0]&&$('fleetOrder')&&!$('fleetOrder').disabled)
   hint('fleetOrder','Send your fleet to this site','Miners stay here through respawns. Use Resume auto routing to give control back to the dispatcher.','#fleetOrder')
 }
 if(!hintDone('earth')){
  if(earth||s.research.level)completeHint('earth')
  else if(s.stock[0]>=20||hintDone('miner'))
   hint('earth','Visit Terra','Terra is home to factories and the Research Center. '+(piloting?'Open the Colony tab to land while pilot controls are active.':'Click Terra or open its panel.'),tab===1?'[data-land]':piloting?tabButton(1):'@earth')
 }
 if(!hintDone('center')){
  if(s.research.level)completeHint('center')
  else if(s.stock[0]>=20&&hintDone('earth'))
   hint('center','Construct the Research Center','Build it with 20 Stone. It earns Research Data while your fleet works.',earth?(districtTab===4?'#expandLab':'#centerSite'):earthControl)
 }
 if(!hintDone('docks')){
  if(s.bays>0)completeHint('docks')
  else if(s.units[0]>=9&&s.cash>=upgrade(3)&&enough(oreCost(3)))
   hint('docks','Expand the orbital docks','Make room for more drones.',earth?'#depart':tab===1?'[data-buy="3"]':tabButton(1))
 }
 if(!hintDone('haul')){
  if(known('haul'))completeHint('haul')
  else if(!missingProject('haul'))
   hint('haul','Research cargo transport','With six miners and a Research Center, spend 5 data to unlock haulers in 35 seconds.',earth&&districtTab===4&&focusTech==='haul'?'#beginStudy':scienceControl)
 }
 if(!hintDone('buildHauler')){
  if(s.units[1])completeHint('buildHauler')
  else if(known('haul')&&count()<cap()&&s.cash>=cost(1,1)&&enough(droneParts(1,1)))
   hint('buildHauler','Build your first hauler','Haulers pick up loose ore and deliver several units per trip.',earth?'#depart':tab===0?'[data-buy="1"]':tabButton(0))
 }
 if(!hintDone('drop')){
  if(s.drop)completeHint('drop')
  else if(s.units[1])hint('drop','Let your hauler collect','Choose Let haulers collect ore to keep miners at their deposits.',earth?'#depart':tab===0?'[data-ship="drop"]':tabButton(0))
 }
 if(!hintDone('shipUpgrade')){
  if(s.mothership.levels.some(Boolean))completeHint('shipUpgrade')
  else if(!earth&&tab===7&&s.units[0]){
   const availableUpgrade=shipUpgrades.findIndex((_,i)=>s.cash>=shipUpgradePrice(i)&&enough(shipUpgradeOre(i)))
   if(availableUpgrade>=0)hint('shipUpgrade','Upgrade your mothership','Spend credits and Stone on cargo capacity, flight speed, or drilling.','[data-ship-upgrade="'+availableUpgrade+'"]')
  }
 }
 if(!hintDone('shipScan')){
  const b=bodies[s.mothership.site]
  if(b?.state.shipScanned)completeHint('shipScan')
  else if(!earth&&tab===7&&known('shipScan')&&shipNearby(b)&&b.left)
   hint('shipScan','Scan for hidden ore','Scan this nearby site to reveal an ore pocket and earn Research Data.','[data-ship="scan"]')
 }
 if(!hintDone('drill')){
  if(s.powerLevel>=2)completeHint('drill')
  else if(s.units[1]&&s.cash>=upgrade(6)&&enough(oreCost(6)))
   hint('drill','Unlock copper and iron','Upgrade Drill power twice to reach the materials for electronics and steel.',earth?'#depart':tab===1?'[data-buy="6"]':tabButton(1))
 }
 for(const [index,ore,title,body] of [
  [0,2,'Build the Steelworks','The Steelworks turns Iron into Steel.'],
  [1,1,'Build the Circuit plant','The Circuit plant turns Copper and Stone into Electronics.']
 ]){
  const id='factory'+index
  if(hintDone(id))continue
  if(s.industry.levels[index])completeHint(id)
  else if(s.stock[ore]>0&&enough(millCost(index)))
   hint(id,title,body,earth?(districtTab===0?'[data-order="mill"][data-index="'+index+'"]':'#groundNav [data-district="0"]'):earthControl)
 }
 if(!hintDone('flow')&&earth&&s.stock.slice(10).some(n=>n>0)&&districtTab!==4)
  hint('flow','Read the stockpile','+12 · −8 · +4 means 12 produced, 8 used, and 4 gained per minute.','#groundGoods',true)
 if(!hintDone('prestige')&&!earth&&reward()>0)
  hint('prestige','Your first prestige core','Open Prestige to see your payout and what carries over.',tab===3?'#coreMining':tabButton(3),tab===3)
 return hints
}
function updateTutorial(){
 if(!tutorialState)return
 if(tutorialState.mode==='off'||real||$('options').open||$('skills').open){
  activeHint=null;tutorialGuide.hidden=true;return
 }
 const relevant=tutorialState.mode==='guided'?tutorialHints()[0]:null
 if(relevant)tutorialSummary=false
 activeHint=tutorialState.mode==='offer'?
  {id:'offer',title:'New to Deep Core?',body:'Follow a few optional hints to get your mining fleet and factories running.'}:
  relevant||(tutorialSummary?{id:'summary',title:'Tutorial',body:'You’re caught up. New hints will appear as your fleet, factories, and prestige progress unlock them.',informational:true}:null)
 if(!activeHint){tutorialGuide.hidden=true;return}
 const root=$('surface').open?$('surface'):document.body
 if(tutorialGuide.parentElement!==root)root.appendChild(tutorialGuide)
 tutorialGuide.hidden=false
 $('tutorialTitle').textContent=activeHint.title
 $('tutorialText').textContent=activeHint.body
 $('tutorialNext').textContent=activeHint.id==='offer'?'Show me around':activeHint.informational?'Got it':'Skip hint'
 $('tutorialDismiss').textContent=activeHint.id==='offer'?'Skip':'Hide tutorial'
 placeTutorial()
}
function guideTarget(){
 const target=activeHint?.target
 if(!target)return null
 if(target[0]!=='@'){
  const control=document.querySelector(target)
  if(!control)return null
  const rect=control.getBoundingClientRect()
  const panel=control.closest('#scroll,#groundPanel,#techMap')
  const clip=panel?.getBoundingClientRect()
  if(clip&&(rect.bottom<=clip.top||rect.top>=clip.bottom||rect.right<=clip.left||rect.left>=clip.right))return null
  return rect
 }
 const body=target==='@asteroid'?bodies[0]:{x:0,y:0}
 const map=sky.getBoundingClientRect()
 const px=map.left+map.width/2+(body.x+x)*scale
 const py=map.top+map.height/2+(body.y+y)*scale
 if(!Number.isFinite(px)||px<map.left||px>map.right||py<map.top||py>map.bottom)
  return document.querySelector('#tabs [data-tab="'+(target==='@asteroid'?2:1)+'"]')?.getBoundingClientRect()
 return {left:px-12,right:px+12,top:py-12,bottom:py+12,width:24,height:24}
}
function placeTutorial(){
 if(tutorialGuide.hidden||!activeHint)return
 const box=$('tutorialCard'),arrow=$('tutorialArrow')
 const target=guideTarget()
 const visible=target?.width>0&&target.bottom>0&&target.top<innerHeight&&target.left<innerWidth&&target.right>0
 const control=activeHint.target?.startsWith('#')||activeHint.target?.startsWith('[')?document.querySelector(activeHint.target):null
 const reveal=!visible&&control?.getClientRects().length>0
 const next=$('tutorialNext')
 const label=reveal?'Show control':activeHint.id==='offer'?'Show me around':activeHint.informational?'Got it':'Skip hint'
 if(next.textContent!==label)next.textContent=label
 const w=box.offsetWidth,h=box.offsetHeight
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
 arrow.hidden=!visible
 if(!visible){box.style.left=Math.max(12,innerWidth-w-16)+'px';box.style.top=Math.max(12,innerHeight-h-48)+'px';return}
 const tx=(target.left+target.right)/2,ty=(target.top+target.bottom)/2
 let left,top,ax,ay,turn
 if(target.left>w+48){
  left=target.left-w-42;top=clamp(ty-h/2,8,innerHeight-h-8);ax=target.left-33;ay=ty-15;turn=0
 }else if(innerWidth-target.right>w+48){
  left=target.right+42;top=clamp(ty-h/2,8,innerHeight-h-8);ax=target.right+4;ay=ty-15;turn=180
 }else{
  const above=target.top>=h+40||target.top>innerHeight-target.bottom
  left=clamp(tx-w/2,8,innerWidth-w-8)
  top=clamp(above?target.top-h-37:target.bottom+37,8,innerHeight-h-8)
  ax=tx-15;ay=above?target.top-32:target.bottom+2;turn=above?90:-90
 }
 box.style.left=left+'px';box.style.top=top+'px'
 arrow.style.left=ax+'px';arrow.style.top=ay+'px';arrow.style.transform='rotate('+turn+'deg)'
}
document.getElementById('tutorialNext').onclick=()=>{
 if(activeHint?.id==='offer')openTutorial()
 else if($('tutorialNext').textContent==='Show control')document.querySelector(activeHint.target)?.scrollIntoView({block:'nearest',inline:'nearest'})
 else if(activeHint){
  if(activeHint.id==='summary')tutorialSummary=false
  else completeHint(activeHint.id)
  updateTutorial()
 }
}
document.getElementById('tutorialDismiss').onclick=()=>{
 tutorialSummary=false;tutorialState.mode='off';storeTutorial();updateTutorial()
}
document.getElementById('tutorialOpen').onclick=()=>{
 tutorialSummary=true
 openTutorial()
}
document.getElementById('gameMenu').addEventListener('click',e=>{
 if(e.target.closest('button'))$('gameMenu').open=false
})
document.addEventListener('click',e=>{
 if(!e.target.closest('#gameMenu'))$('gameMenu').open=false
})
window.addEventListener('resize',placeTutorial)
window.addEventListener('scroll',placeTutorial,true)
