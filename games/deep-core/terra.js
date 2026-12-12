'use strict'
const terraSurface=new Image()
terraSurface.src='terra-surface.png'
const terraDisk=document.createElement('canvas')
const terraContext=terraDisk.getContext('2d')
let terraColor,terraLight,terraLightKey,terraProjection,terraFrame,terraLastTurn=-1
let terraReadbackUnavailable=false
const terraCities=[
 [.32,.43,-.6],[.40,.39,-.2],[.25,.26,.7],[.45,.17,-.4],[.79,.39,.7],
 [.84,.56,-.6],[.40,.69,.25],[.54,.70,-.3],[.60,.79,.2],[.74,.51,.5],
 [.19,.22,.7],[.30,.20,.4],[.43,.29,1],[.49,.24,-.7],[.56,.16,.3],
 [.79,.31,.2],[.88,.47,.7],[.80,.54,-.7],[.37,.61,-.1],[.66,.80,.5]
]
function terraCityMap(){
 const levels=s.industry.levels,key=levels.join(',')
 if(key===terraLightKey)return
 const map=document.createElement('canvas')
 const width=map.width=terraSurface.naturalWidth,height=map.height=terraSurface.naturalHeight
 const g=map.getContext('2d')
 g.globalCompositeOperation='lighter'
 terraCities.forEach(([u,v,angle],i)=>{
  const level=levels[i]||0,spread=3+Math.min(8,Math.sqrt(level)*1.3)
  g.save();g.translate(u*width,v*height);g.rotate(angle);g.scale(width/900,height/450)
  const glow=g.createRadialGradient(0,0,0,0,0,spread*1.5)
  glow.addColorStop(0,level?'#8be5ff98':'#ffbd593d');glow.addColorStop(1,'#ffbd5900')
  g.fillStyle=glow;g.fillRect(-spread*2,-spread*2,spread*4,spread*4)
  g.strokeStyle=level?'#a5eaff91':'#ffcb6a70';g.lineWidth=.35
  for(const road of [-1,0,1]){
   g.beginPath();g.moveTo(-spread,road*spread*.46)
   g.quadraticCurveTo(0,road*spread*.3+1,spread,road*spread*.2);g.stroke()
  }
  const lamps=22+Math.min(150,level*8)
  for(let j=0;j<lamps;j++){
   const distance=Math.sqrt((j+.5)/lamps)*spread
   const bearing=j*2.39996+i
   g.fillStyle=j%7===0&&level?'#d3faff':'#ffc376d9'
   g.beginPath();g.arc(Math.cos(bearing)*distance,Math.sin(bearing)*distance*.61,j%7===0?.57:.31,0,Math.PI*2);g.fill()
  }
  g.restore()
 })
 terraLight=g.getImageData(0,0,width,height).data
 terraLightKey=key
 terraLastTurn=-1
}
function projectTerra(size){
 terraDisk.width=terraDisk.height=size
 terraFrame=terraContext.createImageData(size,size)
 const width=terraSurface.naturalWidth,height=terraSurface.naturalHeight
 const longitude=new Uint16Array(size*size),row=new Uint32Array(size*size)
 const light=new Uint8Array(size*size),night=new Uint8Array(size*size),rim=new Uint8Array(size*size)
 const pixels=terraFrame.data
 const tilt=.19,cos=Math.cos(tilt),sin=Math.sin(tilt)
 for(let j=0,i=0;j<size;j++)for(let k=0;k<size;k++,i++){
  const x=(2*k+1)/size-1,y=1-(2*j+1)/size
  const distance=x*x+y*y
  if(distance>=1)continue
  const z=Math.sqrt(1-distance)
  const latitude=Math.asin(y*cos+z*sin)
  const bearing=Math.atan2(x,z*cos-y*sin)
  longitude[i]=Math.floor((bearing/(Math.PI*2)+.5)*width)
  row[i]=Math.min(height-1,Math.floor((.5-latitude/Math.PI)*height))*width
  const sun=-.62*x+.48*y+.62*z
  light[i]=Math.round(255*(.16+.84*Math.max(0,sun)))
  night[i]=Math.round(255*Math.max(.3,Math.min(1,1-1.9*sun)))
  rim[i]=Math.round(145*(1-z)**4)
  pixels[i*4+3]=Math.min(255,(1-Math.sqrt(distance))*size*127.5)
 }
 terraProjection={longitude,row,light,night,rim}
 terraLastTurn=-1
}
function renderTerra(turn){
 const width=terraSurface.naturalWidth
 const {longitude,row,light,night,rim}=terraProjection,pixels=terraFrame.data
 for(let i=0,p=0;i<row.length;i++,p+=4){
  if(!pixels[p+3])continue
  const u=longitude[i]+turn
  const source=(row[i]+(u>=width?u-width:u))*4
  const day=light[i]/255
  const emissive=terraLight[source+3]*night[i]/65025
  pixels[p]=terraColor[source]*day+terraLight[source]*emissive+rim[i]*.14
  pixels[p+1]=terraColor[source+1]*day+terraLight[source+1]*emissive+rim[i]*.54
  pixels[p+2]=terraColor[source+2]*day+terraLight[source+2]*emissive+rim[i]
 }
 terraContext.putImageData(terraFrame,0,0)
 terraLastTurn=turn
}
function drawRotatingTerra(radius){
 if(terraReadbackUnavailable||!terraSurface.naturalWidth)return false
 const projected=radius*scale
 if(Math.abs(x*scale)>W/2+projected||Math.abs(y*scale)>H/2+projected)return true
 if(!terraColor){
  const map=document.createElement('canvas')
  map.width=terraSurface.naturalWidth;map.height=terraSurface.naturalHeight
  const g=map.getContext('2d',{willReadFrequently:true})
  try{
   g.drawImage(terraSurface,0,0)
   const pixels=g.getImageData(0,0,map.width,map.height).data
   // A blocked or blank canvas read must never replace the visible globe.
   let valid=false
   for(let i=0;i<32;i++){
    const p=Math.floor((.14+i/44)*map.width*map.height)*4
    if(pixels[p+3]>200&&Math.max(pixels[p],pixels[p+1],pixels[p+2])>30){valid=true;break}
   }
   if(!valid){terraReadbackUnavailable=true;return false}
   terraColor=pixels
  }catch{terraReadbackUnavailable=true;return false}
 }
 try{terraCityMap()}catch{terraReadbackUnavailable=true;return false}
 const size=projected<70?128:projected<140?224:projected<260?384:640
 if(terraDisk.width!==size||!terraProjection)projectTerra(size)
 const turn=Math.floor(((phase/180+.84)%1)*terraSurface.naturalWidth)
 if(turn!==terraLastTurn)renderTerra(turn)
 c.drawImage(terraDisk,-radius,-radius,radius*2,radius*2)
 return true
}
