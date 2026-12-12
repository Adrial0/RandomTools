'use strict'
const orePileSectors=24
const legacyOrePile=orePileSectors*3
function orePileAt(b,x,y,sector){
 const radius=Math.hypot(x,y)
 const band=Math.min(2,Math.floor(3*radius/b.size))
 const index=band*orePileSectors+Math.floor(sector*orePileSectors/b.sectors)
 const piles=b.state.orePiles??=[]
 if(!piles[index]){
  const angle=Math.atan2(y,x)-b.spin
  piles[index]={x:radius*Math.cos(angle),y:radius*Math.sin(angle),n:0,cash:0,ores:Array(10).fill(0)}
 }
 return piles[index]
}
function dropSiteOre(b,x,y,sector,n,cash,bag){
 const st=b.state,pile=orePileAt(b,x-b.x,y-b.y,sector)
 st.ores??=Array(10).fill(0)
 for(const [ore,amount] of Object.entries(bag)){
  st.ores[ore]+=amount;pile.ores[ore]+=amount
 }
 pile.n+=n;pile.cash+=cash;st.n+=n;st.cash+=cash
}
function dropMinedOre(b,d,ore,price){
 const st=b.state,pile=orePileAt(b,d.x-b.x,d.y-b.y,d.i)
 st.ores??=Array(10).fill(0)
 st.ores[ore]++;pile.ores[ore]++
 st.n++;pile.n++;st.cash+=price;pile.cash+=price
}
function restoreSiteOrePiles(b){
 const st=b.state
 if(st.orePiles||!st.n)return
 const angle=Math.atan2(-b.y,-b.x)-b.spin,r=b.size+15
 const ores=Array.from({length:10},(_,i)=>st.ores?.[i]||0)
 ores[0]+=Math.max(0,st.n-ores.reduce((sum,n)=>sum+n,0))
 st.ores=ores
 st.orePiles=[]
 st.orePiles[legacyOrePile]={x:Math.cos(angle)*r,y:Math.sin(angle)*r,n:st.n,cash:st.cash,ores:ores.slice()}
}
function orePilePosition(b,index){
 const positions=b.orePilePositions??=[]
 const pile=b.state.orePiles[index]
 let point=positions[index]
 if(!point||point.pile!==pile)positions[index]=point={pile,clock:NaN}
 if(point.clock!==s.clock){
  const cos=Math.cos(b.spin),sin=Math.sin(b.spin)
  point.x=b.x+pile.x*cos-pile.y*sin
  point.y=b.y+pile.x*sin+pile.y*cos
  point.clock=s.clock
 }
 return point
}
function chooseOrePile(b,hauler,capacity){
 let nearest=-1,available=-1,best=Infinity,bestAvailable=Infinity
 const piles=b.state.orePiles||[]
 for(let i=0;i<piles.length;i++){
  const pile=piles[i]
  if(!pile?.n)continue
  const point=orePilePosition(b,i),distance=(point.x-hauler.x)**2+(point.y-hauler.y)**2
  if(distance<best){best=distance;nearest=i}
  if(distance<bestAvailable&&pile.n>(b.orePileClaims?.[i]||0)*capacity){
   bestAvailable=distance;available=i
  }
 }
 return available>=0?available:nearest
}
function takeSiteOre(b,index,n){
 const st=b.state,pile=st.orePiles[index]
 const cash=pile.cash*n/pile.n,bag=loadOre(pile,n)
 for(const [ore,amount] of Object.entries(bag))st.ores[ore]-=amount
 pile.n-=n;pile.cash-=cash;st.n-=n;st.cash-=cash
 if(!pile.n)st.orePiles[index]=null
 if(!st.n)st.cash=0
 return {cash,bag}
}
function pullSiteOre(b,n){
 const piles=b.state.orePiles||[]
 for(let i=0;i<piles.length&&n;i++){
  if(!piles[i]?.n)continue
  const amount=Math.min(n,piles[i].n),{cash,bag}=takeSiteOre(b,i,amount)
  deliver(cash,amount,bag);n-=amount
 }
}
