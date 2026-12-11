'use strict'
const mills=[
 ['Steelworks','Steel',{2:2},5,{0:25}],
 ['Circuit plant','Electronics',{1:2,0:1},7,{0:30,1:5}],
 ['Crystal refinery','Precision crystals',{6:2},15,{10:25,11:15}],
 ['Alloy forge','Reinforced alloys',{5:2,10:2},12,{10:20,11:10}],
 ['Quantum lab','Quantum components',{7:1,11:2,12:1},24,{11:40,12:5,13:10}]
]
const hulls=[[1,1],[3,1],[2,3,1],[0,2,1,1,1],[1,4],[5,1,0,1],[1,6,2],[2,4,2,1]]
const ranks=['Industrial','Plasma','Fusion','Molecular','Quantum']
const specialties=['+50% flight speed','Collect partial loads immediately','One extra sector per strike','One extra sector per strike','+15% mineral value','Three extra sectors per blast','+15% fleet drill speed','+40 km maximum pickup range']
const evolved=k=>s.industry.mk[k]>=2
const roles=['drilling speed','cargo capacity','drilling speed','drilling speed','survey bonus','blast frequency','support bonus','pickup radius before cap']
const parts=(row,n=1)=>Object.fromEntries(row.flatMap((v,i)=>v&&n?[[10+i,v*n]]:[]))
const materialName=m=>m<10?minerals[m][0]:mills[m-10][1]
function initIndustry(){
 while(s.stock.length<15)s.stock.push(0)
 while(s.builds.length<7)s.builds.push(0)
 s.industry??={levels:Array(5).fill(0),progress:Array(5).fill(0),off:Array(5).fill(false),mk:Array(8).fill(0),sell:Array(10).fill(0),carry:Array(10).fill(0)}
}
const mkBonus=k=>1.5**(s.industry?.mk[k]||0)
function droneParts(k,n){
 const free=Math.max(0,([10,1][k]||0)-s.units[k])
 return parts(hulls[k],Math.max(0,n-free))
}
function receive(m,n){
 const a=s.industry
 let split=a.carry[m]+a.sell[m]*n
 let sold=Math.floor(split/100)
 a.carry[m]=split%100
 s.stock[m]+=n-sold
 const extra=sold*minerals[m][3]
 s.cash+=extra;s.total+=extra;income+=extra
}
function millRate(i){
 return s.industry.levels[i]**2*(built(3)?3:1)/mills[i][3]
}
function produce(dt){
 const a=s.industry
 for(let i=0;i<5;i++){
 if(!a.levels[i]||a.off[i])continue
 const recipe=mills[i][2]
 if(!enough(recipe))continue
 a.progress[i]+=dt*millRate(i)
 if(a.progress[i]<1)continue
 let qty=Math.floor(a.progress[i])
 for(const m in recipe)qty=Math.min(qty,Math.floor(s.stock[m]/recipe[m]))
 for(const m in recipe)s.stock[m]-=qty*recipe[m]
 s.stock[10+i]+=qty
 a.progress[i]%=1
 }
}
function millCost(i){
 const n=s.industry.levels[i]
 if(!n)return mills[i][4]
 return {10:3*n*n,11:2*n*n,...(n>=4?{13:n*n}:{}),...(n>=7?{14:n*n}:{})}
}
function retroCost(k){
 const n=s.industry.mk[k]
 return parts([[10,5],[50,25,5],[200,100,25,40],[800,400,100,150,50]][n],k+1)
}
function surfaceLink(){return '<button data-land="1">Visit Earth · Industry ↗</button>'}
let districtTab=0
function openSurface(){
 if(location.hash!=='#earth')historyToEarth()
 if(!$('surface').open)$('surface').showModal()
 districtTab=0
 showDistrict()
}
function historyToEarth(){
 window.history.pushState({earth:true},'','#earth')
}
function syncSurface(){
 if(location.hash==='#earth')openSurface()
 else if($('surface').open)$('surface').close()
}
window.addEventListener('hashchange',syncSurface)
window.addEventListener('DOMContentLoaded',syncSurface)
document.getElementById('surface').onclose=()=>{
 if(location.hash==='#earth'){
 if(window.history.state?.earth)window.history.back()
 else window.history.replaceState(null,'',location.pathname+location.search)
 }
}
function showDistrict(){
 const a=s.industry
 $('groundNav').innerHTML=['Factories','Retrofits','Orbitals','Depot'].map((title,i)=>'<button class="'+(i===districtTab?'chosen':'')+'" data-district="'+i+'">'+title+'</button>').join('')
 const plotNames=[...mills.map(m=>m[0]),'Spaceport']
 $('plots').innerHTML=plotNames.map((name,i)=>{
 let level=i===5?1+s.bays:a.levels[i]
 return '<button class="plot '+(level?'built':'empty')+'" data-plot="'+i+'">'+(level?'<i style="background-position:'+(i%3*50)+'% '+(i<3?0:100)+'%;--growth:'+Math.min(1.18,.87+level*.045)+'"></i>':'')+'<span>'+(level?'':'+ ')+name+(level?' · '+level:'')+'</span></button>'
 }).join('')
 const action=(type,i,label)=>'<div id="cost-'+type+i+'"></div><button data-order="'+type+'" data-index="'+i+'">'+label+'</button>'
 let h=''
 if(!districtTab){
 h='<small>Production lines · Permanent</small><p>Unlock copper and iron with Drill power in the Earth tab, then mine Nyx and Vesta. Lines use stock automatically, even offline. Pause a line to save inputs for upgrades.</p>'
 h+=mills.map(([name,out,recipe],i)=>{
 const level=a.levels[i]
 return '<article id="mill'+i+'"><b>'+name+'</b><strong class="push">Lv. '+level+'</strong><p>'+Object.entries(recipe).map(([m,n])=>n+' '+materialName(m)).join(' + ')+' → 1 '+out+'</p>'+
 (level?'<progress max="1" id="line'+i+'"></progress><p id="output'+i+'"></p><button data-stop="'+i+'">'+(a.off[i]?'Resume':'Pause')+' line</button>':'')+
 (level<12?action('mill',i,(level?'Upgrade':'Construct')+' · '+fmt((level+1)**2*(built(3)?3:1)*60/mills[i][3],1)+'/min'):'Maximum level')+'</article>'
 }).join('')
 }else if(districtTab===1){
 h='<small>Fleet evolution</small><p>Refit all present and future ships of one class. Each generation adds 50% to its current specialty. Retrofits survive prestige.</p>'
 h+=names.map((name,i)=>{
 let n=a.mk[i]
 return '<article><div class="row"><div class="ship" style="background-position:'+i%4*100/3+'% '+(i<4?0:100)+'%"></div><b>'+ranks[n]+' '+name+' · Mk '+(n+1)+'</b></div><p>+'+((mkBonus(i)-1)*100).toFixed(1)+'% '+roles[i]+'</p><p>'+(n>=2?'<strong>Active</strong>':'Mk 3')+' · '+specialties[i]+'</p>'+(n===4?'Fully evolved':action('mk',i,'Refit to '+ranks[n]+' · Mk '+(n+2)))+'</article>'
 }).join('')
 }else if(districtTab===2){
 h='<small>Permanent megastructures</small><p>Every stage adds hardware in orbit. Complete all ten for the full benefit.</p>'+projectsInOrbit.map(([name,desc],i)=>'<article><b>'+name+'</b><strong class="push">'+s.builds[i]+'/10</strong><progress max="10" value="'+s.builds[i]+'"></progress><p>'+desc+'</p>'+(built(i)?'Operational':action('stage',i,'Build stage '+(s.builds[i]+1)))+'</article>').join('')
 }else{
 h='<small>Delivery routing</small><p>All deliveries earn their normal credits. Sell a share for extra base credits, or keep it for industry. Set sales to 0% to keep everything.</p>'+minerals.map(([name,,,price],i)=>'<article><div class="row"><b>'+name+'</b><strong id="raw'+i+'"></strong><select aria-label="'+name+' sales" class="push" data-sale="'+i+'">'+[0,25,50,75,100].map(n=>'<option value="'+n+'" '+(a.sell[i]===n?'selected':'')+'>Sell '+n+'%</option>').join('')+'</select></div><p>+₡ '+price+' per unit sold</p></article>').join('')
 }
 $('groundPanel').innerHTML=h
 industryHud()
}
function orderCost(type,i){
 if(type==='stage')return !built(i)&&stageCost(i)
 if(type==='mill')return s.industry.levels[i]<12&&millCost(i)
 if(type==='mk')return s.industry.mk[i]<4&&retroCost(i)
}
function industryHud(){
 if(!$('surface').open)return
 const a=s.industry
 $('district').textContent=(real?'Demo · ':'')+a.levels.filter(Boolean).length+' / 5 facilities'
 $('balanceEarth').textContent='₡ '+fmt(s.cash)
 $('plantPause').textContent=paused?'Resume':'Pause'
 $('groundGoods').innerHTML=mills.map(([,name],i)=>'<div>'+name+'<strong>'+fmt(s.stock[10+i])+'</strong></div>').join('')
 for(const el of $('groundPanel').querySelectorAll('[data-order]')){
 const {order:type,index}=el.dataset,i=+index,cost=orderCost(type,i)
 el.disabled=!cost||!enough(cost)
 $('cost-'+type+i).innerHTML=cost?requirements(cost):''
 }
 for(let i=0;i<10;i++){
 if($('raw'+i))$('raw'+i).textContent=fmt(s.stock[i])
 if(!$('line'+i))continue
 $('line'+i).value=a.progress[i]
 const missing=Object.entries(mills[i][2]).filter(([m,n])=>s.stock[m]<n).map(([m])=>materialName(m))
 $('output'+i).textContent=a.off[i]?'Line paused':missing.length?'Waiting for '+missing.join(' + '):fmt(millRate(i)*60,1)+' / min'+(paused?' · Game paused':'')
 }
}
document.getElementById('surface').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 let d=b.dataset
 if(b.id==='depart')return $('surface').close()
 if(b.id==='plantPause')return $('pause').click()
 if(d.district!=null||d.plot!=null){
 districtTab=d.district!=null?+d.district:d.plot==='5'?2:0
 showDistrict();$('groundPanel').scrollTop=0
 if(d.plot!=null&&d.plot!=='5')$('mill'+d.plot).scrollIntoView({block:'nearest'})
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
 for(let j=0;j<n;j++){
 ctx.fillStyle='#1b344e';ctx.strokeStyle='#b1cadb';ctx.lineWidth=1
 ctx.beginPath();ctx.moveTo(-31+j*14,13);ctx.lineTo(-45+j*14,32+j*2);ctx.lineTo(-26+j*14,29+j*2);ctx.lineTo(-14+j*14,12);ctx.closePath();ctx.fill();ctx.stroke()
 ctx.fillStyle=['','#6affdd','#ffce65','#bf9bff','#90e9ff'][n]
 ctx.fillRect(-40+j*14,28+j*2,10,2.5)
 }
 ctx.restore()
 }
 ctx.drawImage(img,k%4*w,Math.floor(k/4)*h,w,h,-50,-50,100,100)
 ctx.restore()
 }
 return modelAtlas=atlas
}
function drawIndustry(){
 const levels=s.industry.levels
 c.save()
 for(let i=0;i<5;i++){
 if(!levels[i])continue
 const a=i*2.4+.3
 c.fillStyle=['#ffc987','#60f9ff','#e391ff','#ff9851','#95bbff'][i]
 for(let j=0;j<6+levels[i]*4;j++){
 const radius=22+i*4+7*Math.sin(j*5)
 c.fillRect(Math.cos(a+Math.sin(j)*.27)*radius,Math.sin(a+Math.sin(j)*.27)*radius,1.2,1.2)
 }
 }
 for(let i=3;i<7;i++){
 const radius=83+(i-3)*9
 for(let j=0;j<s.builds[i];j++){
 const a=phase*(i%2?1:-1)*.045+j*tau/10
 c.save();c.rotate(a);c.translate(radius,0)
 c.fillStyle=['#ffd277','#a5f9ff','#d799ff','#80dfb4'][i-3]
 if(i===3){c.fillRect(-2,-6,4,12);c.fillStyle='#7c531a';c.fillRect(-2,-.5,4,1)}
 if(i===4){c.fillRect(-4,-5,8,10);c.fillStyle='#507893';c.fillRect(-2,-8,4,16)}
 if(i===5)arc(4,0,tau,'#cb99ff',1.4)
 if(i===6)arc(5,0,tau,'#7bffd7',2)
 c.restore()
 }
 }
 if(s.builds[6]){
 c.rotate(phase*.04);c.translate(136,0)
 const r=2+s.builds[6]*1.4
 const g=c.createRadialGradient(-r*.4,-r*.4,.2,0,0,r)
 g.addColorStop(0,'#b7f8df');g.addColorStop(.55,'#3689ac');g.addColorStop(1,'#102940')
 c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,tau);c.fill()
 arc(r+2,0,tau,'#74e9ff',.8)
 }
 c.restore()
}
