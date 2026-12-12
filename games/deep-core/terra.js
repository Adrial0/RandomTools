'use strict'
const terraSurface=new Image()
terraSurface.src='terra-surface.png'
const terraDisk=document.createElement('canvas')
const terraContext=terraDisk.getContext('2d')
let terraColor,terraLight,terraLightMap,terraLightKey,terraProjection,terraFrame,terraLastTurn=-1
let terraReadbackUnavailable=false
let terraGpu,terraGpuUnavailable=false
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
 terraLightMap=map
 terraLight=null
 terraLightKey=key
 terraLastTurn=-1
}
function createTerraGpu(){
 const canvas=document.createElement('canvas')
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true})
 if(!gl)return null
 const program=gl.createProgram()
 const shader=(type,source)=>{
  const handle=gl.createShader(type)
  gl.shaderSource(handle,source);gl.compileShader(handle)
  if(!gl.getShaderParameter(handle,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(handle))
  gl.attachShader(program,handle);gl.deleteShader(handle)
 }
 shader(gl.VERTEX_SHADER,`
  attribute vec2 position;
  varying vec2 point;
  void main(){point=position;gl_Position=vec4(position,0.0,1.0);}
 `)
 shader(gl.FRAGMENT_SHADER,`
  precision mediump float;
  varying vec2 point;
  uniform sampler2D surface;
  uniform sampler2D cities;
  uniform float rotation;
  uniform float edge;
  void main(){
   float r=length(point);
   if(r>=1.0)discard;
   float z=sqrt(1.0-r*r);
   float latitude=asin(clamp(point.y*.982+z*.189,-1.0,1.0));
   float longitude=atan(point.x,z*.982-point.y*.189);
   vec2 uv=vec2(fract(longitude/6.2831853+.5+rotation),.5-latitude/3.14159265);
   float sun=dot(vec3(point,z),vec3(-.62,.48,.62));
   vec3 land=texture2D(surface,uv).rgb*(.16+.84*max(0.0,sun));
   vec4 city=texture2D(cities,uv);
   vec3 lights=city.rgb*city.a*clamp(1.0-1.9*sun,.3,1.0);
   vec3 rim=vec3(.08,.31,.57)*pow(1.0-z,4.0);
   gl_FragColor=vec4(land+lights+rim,clamp((1.0-r)*edge,0.0,1.0));
  }
 `)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null
 gl.useProgram(program)
 const position=gl.getAttribLocation(program,'position'),buffer=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW)
 gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0)
 function texture(unit,name,source){
  gl.activeTexture(gl.TEXTURE0+unit)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.uniform1i(gl.getUniformLocation(program,name),unit)
  upload(source)
 }
 function upload(source){
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source)
 }
 texture(0,'surface',terraSurface);texture(1,'cities',terraLightMap)
 if(gl.getError()!==gl.NO_ERROR)return null
 return {canvas,gl,upload,lights:terraLightMap,lastTurn:-1,
  rotation:gl.getUniformLocation(program,'rotation'),edge:gl.getUniformLocation(program,'edge')}
}
function drawTerraGpu(radius,size,turn){
 if(terraGpuUnavailable)return false
 try{
  terraGpu??=createTerraGpu()
  if(!terraGpu||terraGpu.gl.isContextLost()){terraGpuUnavailable=true;return false}
  const {canvas,gl}=terraGpu
  if(canvas.width!==size||canvas.height!==size){
   canvas.width=canvas.height=size;gl.viewport(0,0,size,size)
   gl.uniform1f(terraGpu.edge,size/2);terraGpu.lastTurn=-1
  }
  if(terraGpu.lights!==terraLightMap){
   gl.activeTexture(gl.TEXTURE1);terraGpu.upload(terraLightMap)
   terraGpu.lights=terraLightMap;terraGpu.lastTurn=-1
  }
  if(terraGpu.lastTurn!==turn){
   gl.clear(gl.COLOR_BUFFER_BIT)
   gl.uniform1f(terraGpu.rotation,turn/terraSurface.naturalWidth)
   gl.drawArrays(gl.TRIANGLE_STRIP,0,4);terraGpu.lastTurn=turn
  }
  c.drawImage(canvas,-radius,-radius,2*radius,2*radius)
  return true
 }catch{terraGpuUnavailable=true;return false}
}
const terraStripTexture=document.createElement('canvas')
let terraStripLights
function drawTerraStrips(radius,size,turn){
 const width=terraSurface.naturalWidth,height=terraSurface.naturalHeight
 const g=terraContext
 if(terraDisk.width!==size){terraDisk.width=terraDisk.height=size;terraLastTurn=-1}
 if(terraStripLights!==terraLightMap){
  terraStripTexture.width=width;terraStripTexture.height=height
  const map=terraStripTexture.getContext('2d')
  map.drawImage(terraSurface,0,0);map.globalCompositeOperation='screen'
  map.drawImage(terraLightMap,0,0)
  terraStripLights=terraLightMap;terraLastTurn=-1
 }
 if(turn!==terraLastTurn){
  const half=size/2,bands=64,columns=20
  g.clearRect(0,0,size,size)
  g.save();g.beginPath();g.arc(half,half,half,0,Math.PI*2);g.clip()
  g.fillStyle='#102b52';g.fillRect(0,0,size,size)
  for(let band=0;band<bands;band++){
   const top=band/bands,bottom=(band+1)/bands,center=top+bottom-1
   const span=Math.sqrt(1-center*center)*half
   const sy=(Math.asin(2*top-1)/Math.PI+.5)*height
   const sh=(Math.asin(2*bottom-1)-Math.asin(2*top-1))/Math.PI*height
   for(let column=0;column<columns;column++){
    const left=2*column/columns-1,right=2*(column+1)/columns-1
    const sx=((.5+Math.asin(left)/(2*Math.PI))*width+turn)%width
    const sw=(Math.asin(right)-Math.asin(left))/(2*Math.PI)*width
    const dx=half+left*span,dw=(right-left)*span
    const first=Math.min(sw,width-sx),portion=first/sw
    const dy=Math.floor(top*size),dh=Math.ceil(bottom*size)-dy
    g.drawImage(terraStripTexture,sx,sy,first,sh,dx,dy,dw*portion,dh)
    if(first<sw)g.drawImage(terraStripTexture,0,sy,sw-first,sh,dx+dw*portion,dy,dw*(1-portion),dh)
   }
  }
  const shade=g.createRadialGradient(size*.36,size*.34,size*.2,half,half,half)
  shade.addColorStop(0,'#0000');shade.addColorStop(1,'#02091685')
  g.fillStyle=shade;g.globalCompositeOperation='source-atop';g.fillRect(0,0,size,size)
  g.restore()
  terraLastTurn=turn
 }
 c.drawImage(terraDisk,-radius,-radius,2*radius,2*radius)
 return true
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
 if(!terraSurface.complete||!terraSurface.naturalWidth)return false
 const projected=radius*scale
 if(Math.abs(x*scale)>W/2+projected||Math.abs(y*scale)>H/2+projected)return true
 const size=projected<70?128:projected<140?224:projected<260?384:640
 const turn=Math.floor(((phase/180+.84)%1)*terraSurface.naturalWidth)
 terraCityMap()
 if(!terraColor&&!terraReadbackUnavailable){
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
   if(valid)terraColor=pixels
   else terraReadbackUnavailable=true
  }catch{terraReadbackUnavailable=true}
 }
 if(!terraLight&&!terraReadbackUnavailable){
  try{
   terraLight=terraLightMap.getContext('2d').getImageData(0,0,terraLightMap.width,terraLightMap.height).data
  }catch{terraReadbackUnavailable=true}
 }
 if(terraReadbackUnavailable)
  return drawTerraGpu(radius,size,turn)||drawTerraStrips(radius,Math.min(384,size),turn-turn%5)
 if(terraDisk.width!==size||!terraProjection)projectTerra(size)
 if(turn!==terraLastTurn)renderTerra(turn)
 c.drawImage(terraDisk,-radius,-radius,radius*2,radius*2)
 return true
}
