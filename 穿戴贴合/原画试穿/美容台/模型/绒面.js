'use strict'
window.groomCoat=(()=>{
 const cache=new Map(),icons=new Map()
 function shape(s){
   const key=[s.p,+s.bathed,s.cut,s.zone,s.hat,s.volume,s.length,s.cloth>=0,s.shoe>=0].join()
   if(!cache.has(key)){
     if(cache.size>=3)cache.delete(cache.keys().next().value)
     cache.set(key,salonModel.build(s))
   }
   return cache.get(key)
 }
 const vert=`#version 300 es
 precision highp float;
 layout(location=0) in vec4 point;
 layout(location=1) in vec4 tex;
 layout(location=2) in vec4 surface;
 layout(location=3) in vec4 region;
 uniform vec4 state;
 uniform int exact;
 out vec4 uv;out vec4 mat;out vec4 kind;out vec3 loc;out float dye;
 void main(){
   if(exact>0){
     gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);return;
   }
   uv=tex/vec4(640.,state.x,640.,state.x);
   mat=vec4(point.w,surface.xyz);kind=region;loc=point.xyz;dye=surface.w;
   gl_Position=vec4(loc.x/320.-1.,1.-loc.y*2./state.x,-loc.z/640.,1.);
 }`
 const frag=`#version 300 es
 precision highp float;
 uniform highp sampler2D sideMat,frontMat,armMat,hatMat,originalMat;
 uniform highp int exact;
 in float dye;
 uniform vec4 state;
 uniform vec3 tint;
 uniform vec2 groom;
 uniform vec3 style; // dye zone, dye strength, debugging
 in vec4 uv;in vec4 mat;in vec4 kind;in vec3 loc;
 out vec4 result;
 float hash(vec2 p){
   vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
   q+=dot(q,q.yxz+33.33);return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 p){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 void main(){
   if(exact>0){
     ivec2 p=ivec2(gl_FragCoord.xy);
     p.y=textureSize(frontMat,0).y-1-p.y;
     result=exact==1?texelFetch(originalMat,p,0):texelFetch(frontMat,p,0);
     return;
   }
   if(kind.x>5.9){result=texture(hatMat,uv.xy);if(result.a<.04)discard;return;}
   vec2 p=mix(uv.xy,uv.zw,mat.x)*vec2(640.,state.x);
   float head=1.-smoothstep(224.,313.,p.y);
   float cat=state.y,dirty=state.z;
   float hair=step(.0001,kind.z);
   float safe=1.-kind.w;
   vec2 u=uv.xy;
   if(dirty>.5){
     float flow=noise(p*vec2(.088,.026))-.5;
     u+=vec2(flow,.4*flow+noise(p*.113)-.5)*.008*(1.-safe);
   }
   vec4 a=texture(sideMat,u),b=texture(frontMat,uv.zw+u-uv.xy);
   float k=mat.x;
   vec4 color=mix(a,b,k);
   if(a.a<.05||b.a<.05)color=mix(a,b,smoothstep(.36,.64,k));
   if(kind.x>2.9)color=texture(armMat,u);
   float alpha=kind.y*color.a;
   if(alpha<.002)discard;
   if(style.z==0.&&style.y==0.&&dirty<.5&&hair<.5&&groom.y==0.){result=color*kind.y;return;}
   vec3 base=color.rgb/max(.015,color.a);
   vec3 N=normalize(mat.yzw+vec3(.00001));
   vec3 L=normalize(vec3(-.48,-.56,.68));
   float rim=pow(1.-clamp(abs(N.z),0.,1.),2.4);
   if(style.z>0.){
     vec3 trueN=normalize(cross(dFdx(loc),dFdy(loc)));
     if(trueN.z<0.)trueN=-trueN;
     float diff=dot(trueN,L);
     base=vec3(.81,.84,.90)*(.42+.52*max(0.,diff))+.12*rim;
   }else{
    float coat=1.-safe;
    float rootLight=.965+.048*dot(N,L);
    base*=mix(1.,rootLight,coat);
    // The clippers leave a short, close undercoat around the shoulders.
    if(groom.x>0.&&state.w<.5&&kind.x<5.&&dirty<.5){
     float mask=head>.5?kind.w:1.-smoothstep(405.,475.,p.y);
     vec3 mid=mix(vec3(.934,.871,.826),vec3(.125,.116,.161),cat);
     float pile=noise(p*vec2(.76,.53))-.5;
     base=mix(base,mid+vec3(pile*.113),groom.x*mask*mix(.15,.22,cat));
    }
    if(style.y>0.){
      float m=dye;
      float lum=dot(base,vec3(.2126,.7152,.0722));
      base=mix(base,tint*(.4+.61*lum)+.35*base,m*style.y*coat);
    }
    if(hair>.5){
      base*=.70+.56*kind.z;
      base+=vec3(.32,.30,.32)*pow(kind.z,2.)*mix(.15,.44,cat);
    }
    if(dirty>.5){
      float lump=noise(p*.024)*.64+.36*noise(p*.096);
      float streak=noise(p*vec2(.33,.084)+lump*2.6);
      float muddy=smoothstep(.29,.97,lump+.11*streak-.1);
      float feet=smoothstep(405.,495.,p.y);
      float smudge=clamp(.19+muddy*.65+.42*feet,0.,1.);
      float clump=(.53*streak+.47*noise(p*vec2(.138,.041)));
      float dirt=coat;
      vec3 dust=mix(vec3(.36,.232,.132),vec3(.42,.332,.232),cat);
      vec3 fur=base*(.94-.32*smudge)*(.86+.23*clump);
      fur=mix(fur,dust,smudge*mix(.50,.48,cat)*(.64+clump*.55));
      fur+=smoothstep(.88,1.,noise(p*.33))*smudge*.21;
      base=mix(base,fur,dirt);
    }
   }
   result=vec4(base*alpha,alpha);
 }`
 const empty=document.createElement('canvas')
 const pairs=new WeakMap()
 function split(state){
   const s=state.hat>=0?{...state,hat:-1}:state
   const side=portraitFit.look(s),front=turntable.look(s,2)
   if(s.p===0)return [side,front,empty,side]
   let pair=pairs.get(side)
   if(!pair){
    const coat=canvas(side.width,side.height),arm=canvas(side.width,side.height)
    const mask=new Path2D('M480 250 C472 260 462 274 458 290 Q458 329 438 352 L610 376 L608 104 L518 124 L498 220 Z')
    const base=new Path2D('M434 288 Q444 266 471 255 L486 244 L501 223 L517 131 L607 128 L600 385 L429 378 Z')
    for(const [item,method] of [[coat,'destination-out'],[arm,'destination-in']]){
     const g=brush(item);g.drawImage(side,0,0)
     g.globalCompositeOperation=method;g.scale(side.width/640,side.width/640)
     g.fill(item===coat?mask:base)
    }
    pair=[coat,arm];pairs.set(side,pair)
   }
   return [pair[0],front,pair[1],side]
 }
 
 
 function sources(s,b){
   const clean={...s,volume:0,hair:0,length:0,tone:null,hat:-1}
   const [side,front,arm,original]=split(clean)
   return [side,front,arm,s.hat>=0?pieces['hat'+s.hat]:empty,original]
 }
 function native(s){
   return s.bathed!==false&&!s.cut&&!s.volume&&!s.hair&&!s.length&&!s.tone&&s.hat<0&&!s.sculpt
 }
 function bind(el){
  const gl=el.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true,depth:true})
  if(!gl)return salonRaster(el,shape,sources)
  let pr,loc,model,bound,textures=[],last,pose
  function init(){
    pr=gl.createProgram()
    for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
     const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh)
     if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
     gl.attachShader(pr,sh);gl.deleteShader(sh)
    }
    gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr))
    gl.useProgram(pr);loc=n=>gl.getUniformLocation(pr,n)
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
    for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,64,i*16)}
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
    for(const [i,name] of ['sideMat','frontMat','armMat','hatMat','originalMat'].entries()){
     gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
     gl.uniform1i(loc(name),i)
     for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
     for(const k of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR)
    }
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
    bound=null;textures=[]
  }
  init()
  function set(s,b){
   last=[s,b]
   if(el.width!==b.w||el.height!==b.h){el.width=b.w;el.height=b.h}
   gl.viewport(0,0,b.w,b.h)
   model=shape(s)
   if(bound!==model){
    gl.bufferData(gl.ARRAY_BUFFER,model.v.byteLength,gl.DYNAMIC_DRAW)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,model.idx,gl.STATIC_DRAW);bound=model
   }
   for(const [i,tex] of sources(s,b).entries()){
    if(textures[i]===tex)continue
    gl.activeTexture(gl.TEXTURE0+i)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tex)
    textures[i]=tex
   }
   gl.uniform4f(loc('state'),640*b.h/b.w,+!!s.p,+(s.bathed===false),+(s.cloth>=0))
   gl.uniform2f(loc('groom'),s.cut===2?1:s.length===1?.63:0,+(!!s.cut||!!s.length||!!s.volume))
   const tint=s.tone?s.tone.slice(1).match(/../g).map(x=>parseInt(x,16)/255):[0,0,0]
   gl.uniform3fv(loc('tint'),tint)
   gl.uniform3f(loc('style'),s.zone||0,s.tone?(s.intensity??65)*.011:0,s.sculpt||0)
  }
  function draw(angle,t,raise,follow,aim,still){
    pose=[angle,t,raise,follow,aim,still]
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    const exact=still&&!raise&&!aim&&!follow&&native(last[0])?(angle===0?1:angle===2?2:0):0
    gl.uniform1i(loc('exact'),exact)
    if(exact){gl.drawArrays(gl.TRIANGLES,0,3);return}
    model.pose(angle/2,t,raise,follow,aim,still)
    gl.bufferSubData(gl.ARRAY_BUFFER,0,model.v)
    gl.drawElements(gl.TRIANGLES,last[0].sculpt?model.skinCount:model.idx.length,gl.UNSIGNED_INT,0)
  }
  el.addEventListener('webglcontextlost',e=>e.preventDefault())
  el.addEventListener('webglcontextrestored',()=>{init();if(last)set(...last);if(pose)draw(...pose)})
  return {set,draw,low:false}
 }

 let studio,photo
 function still(s){
   if(native(s)){
     if(!s.view)return portraitFit.look(s)
     if(s.view===2)return turntable.look(s,2)
   }
   if(!studio){photo=canvas();studio=bind(photo)}
   studio.set(s,portraitFit.box(s.p));studio.draw(s.view||0,0,0,0,0,true)
   return photo
 }
 function icon(p,i){
  const key=p+':'+i
  if(window.trimSamples?.[key])return trimSamples[key]
  if(icons.has(key))return icons.get(key)
  const a=still({...blank(p),cloth:-1,salon:0,cut:i,bathed:true,view:2}),b=canvas(170,170),g=brush(b),q=a.width/640
  const w=p?223:328
  g.drawImage(a,(320-w*.5)*q,(p?53:13)*q,w*q,w*q,0,0,170,170)
  const url=b.toDataURL()
  icons.set(key,url);return url
 }
 return {bind,still,icon}
})()

