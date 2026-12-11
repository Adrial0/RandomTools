'use strict'
let fleetBackend='Dots',gpuFleet
function drawGpuFleet(list,radius){
 if(gpuFleet===null||!art.drones.complete||!art.drones.naturalWidth)return false
 try{
  if(!gpuFleet)gpuFleet=createFleetRenderer()
  return gpuFleet && gpuFleet(list,radius)
 }catch(error){
  console.warn('Using Canvas fleet renderer',error)
  gpuFleet=null
  return false
 }
}

function createFleetRenderer(){
 const layer=document.createElement('canvas')
 const gl=layer.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false})
 if(!gl)return null
 layer.addEventListener('webglcontextlost',event=>event.preventDefault())
 layer.addEventListener('webglcontextrestored',()=>{gpuFleet=undefined})
 const program=gl.createProgram()
 function shader(type,source){
  const sh=gl.createShader(type)
  gl.shaderSource(sh,source)
  gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
  gl.attachShader(program,sh)
  gl.deleteShader(sh)
 }
 shader(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec4 ship;
 layout(location=1) in vec2 corner;
 uniform vec3 view;
 out vec2 local;
 flat out vec2 tile;
 flat out float loaded;
 flat out vec2 center;
 void main(){
  local=corner;
  float cs=cos(ship.z),sn=sin(ship.z);
  vec2 pixel=ship.xy+mat2(cs,sn,-sn,cs)*local*view.z;
  gl_Position=vec4((pixel/view.xy*2.-1.)*vec2(1.,-1.),0.,1.);
  float kind=mod(ship.w,8.);
  tile=vec2(mod(kind,4.),floor(kind/4.));
  loaded=step(8.,ship.w);
  center=vec2(ship.x,view.y-ship.y);
 }`)
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 uniform sampler2D atlas;
 uniform vec3 palette[9];
 uniform vec3 view;
 in vec2 local;
 flat in vec2 tile;
 flat in float loaded;
 flat in vec2 center;
 uniform float detail;
 out vec4 color;
 void main(){
  vec2 uv=(tile+local*.5+.5)/vec2(4.,2.);
  color=texture(atlas,uv);
  // Keep tiny hulls legible through mip filtering, preserving transparent edges.
  int index=loaded>.5?8:int(tile.y*4.+tile.x);
  vec3 paint=palette[index];
  // Lift the artwork's own midtones without replacing its colors.
  float lift=1.-smoothstep(2.,10.,view.z);
  color.rgb+=lift*color.rgb*(1.-color.rgb/max(color.a,.001));
  float dist=length(local+vec2(.83,0.))*view.z;
  float light=loaded*clamp(min(.17*view.z,3.)+.5-dist,0.,1.);
  color=mix(color,vec4(1.,.808,.435,1.),light);
  vec2 delta=abs(gl_FragCoord.xy-center);
  float dotAlpha=clamp(1.5-max(delta.x,delta.y),0.,1.)*(1.-detail);
  color*=detail;
  color+=vec4(paint,1.)*dotAlpha;
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 gl.uniform3fv(gl.getUniformLocation(program,'palette[0]'),
  new Float32Array(dotColors.flatMap(hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255))))
 const view=gl.getUniformLocation(program,'view')
 const detail=gl.getUniformLocation(program,'detail')
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
 function upload(){
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,fleetModels())
 gl.generateMipmap(gl.TEXTURE_2D)
 }
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 upload()
 gl.enable(gl.BLEND)
 gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW)
 gl.enableVertexAttribArray(1)
 gl.vertexAttribPointer(1,2,gl.FLOAT,false,0,0)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.enableVertexAttribArray(0)
 gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0)
 gl.vertexAttribDivisor(0,1)
 let data=new Float32Array(0)
 let stale=false
 render.invalidate=()=>{stale=true}
 return render
 function render(list,radius){
  if(gl.isContextLost())return false
  if(stale){upload();stale=false}
  if(layer.width!==W||layer.height!==H){
   layer.width=W;layer.height=H
   gl.viewport(0,0,W,H)
  }
  if(data.length<list.length*4){
   data=new Float32Array(4*2**Math.ceil(Math.log2(list.length)))
   gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW)
  }
  let j=0
  const followed=tracking?trackedDrone():null
  for(let i=0;i<list.length;i++){
   const d=list[i]
   if(d===followed)continue
   data[j++]=W/2+(d.x+x)*scale
   data[j++]=H/2+(d.y+y)*scale
   data[j++]=heading(d,droneIsDrilling(d))
   data[j++]=d.k+(d.load?8:0)
  }
  if(followed&&j<list.length*4){
   data[j++]=W/2+(followed.x+x)*scale
   data[j++]=H/2+(followed.y+y)*scale
   data[j++]=heading(followed,droneIsDrilling(followed))
   data[j++]=followed.k+(followed.load?8:0)
  }
  gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,j)
  gl.uniform3f(view,W,H,radius)
  gl.uniform1f(detail,fleetDetail)
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,list.length)
  c.save();c.resetTransform();c.drawImage(layer,0,0);c.restore()
  return true
 }
}
