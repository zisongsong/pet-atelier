'use strict'
// Offline, articulated paper puppets. Coordinates never depend on element size.
// The four seated pets have ten local joint matrices. The two illustrated
// pets use the orbital mesh and material renderer in 流光/转身/环视.js.
// Fixed feet belong to the root. A paw inherits its wrist and elbow motion.
// Only one stage exists, so changing garments reuses the renderer and its clock.
window.portraitRig=(()=>{
 const {sin,cos,PI,max,min,exp}=Math,pi=PI,tau=2*pi,clamp=x=>max(0,min(1,x))
 const smooth=x=>clamp(x)**2*(3-2*clamp(x))
 const rise=(x,a,b)=>smooth((x-a)/(b-a))
 // Each vertex has up to four contributing joints. Blend only soft tissue
 // around a pivot. Shoe tips, eyes, whiskers and metal pieces are rigid.
 function choose(a){
  let pairs=a.map((w,k)=>[k,w]).filter(v=>v[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,4)
  const total=pairs.reduce((n,t)=>n+t[1],0)
  while(pairs.length<4)pairs.push([0,0])
  return [...pairs.map(t=>t[0]),...pairs.map(t=>t[1]/total)]
 }
 // The other four seated models are already facing camera. Their chest,
 // jaw, ear tips and cravat articulate above a fixed plane through the shoes.
 const seated={
   1:{jaw:442,ear:[273,319],swing:.053,breath:2.73},
   2:{jaw:424,ear:[323,280],swing:.028,breath:2.07},
   3:{jaw:454,ear:[295,266],swing:.037,breath:1.88},
   4:{jaw:465,ear:[292,277],swing:.049,breath:2.25}
 }
 function sittingWeights(x,y,p){
   const f=seated[p],body=rise(y,777,542),head=body*rise(y,f.jaw+38,f.jaw-53)
   const ear=head*rise(x,f.ear[0]+37,f.ear[0]-42)*rise(y,f.ear[1]+39,f.ear[1]-41)
   const gem=(body-head)*rise(132-Math.abs(x-410),0,96)*rise(y,423,558)
   return choose([1-body,body-head-gem,head-ear,ear,gem])
 }
 function sit(p,t,lift,aim){
   const f=seated[p],u=sin(t*f.breath),v=sin(t*1.32+p),h=sin(t*1.11+.71*p)
   const chest=joint(root,410,647,.009*v,1.4*h,-5*u-4*lift,.046*h)
   const head=joint(chest,410,f.jaw,f.swing*v+.105*lift+.065*aim,3*h+5*aim,-2*h-5*lift,.09*h+.084*aim,.092*u)
   const bounce=t%4.8-1.7
   const ear=joint(head,...f.ear,.08*sin(bounce*23)*exp(-18*bounce*bounce)+.065*lift)
   const charm=joint(chest,410,470,-.017*v-.035*lift,0,2*sin(t*f.breath-.72))
   return [root,chest,head,ear,charm,root,root,root,root,root]
 }
 const grids=new Map()
 function grid(p,b,step=6){
  const id=p+':'+step
  if(grids.has(id))return grids.get(id)
  const nx=Math.ceil(b.w/step),ny=Math.ceil(b.h/step),v=[],ids=[]
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const x=b.x+b.w*i/nx,y=b.y+b.h*j/ny
   v.push(x,y,...sittingWeights(x,y,p))
   if(i&&j){
    const d=j*(nx+1)+i,c=d-1,a=c-nx-1,b=a+1
    ids.push(a,b,c,c,b,d)
   }
  }
  const result={v:new Float32Array(v),ids:new Uint16Array(ids)}
  grids.set(id,result);return result
 }
 const root=[1,0,0,0,1,0,0,0,1]
 function joint(parent,x,y,angle,dx=0,dy=0,turn=0,pitch=0){
  const c=cos(angle),s=sin(angle),q=cos(turn),h=cos(pitch)
  const a=c*q,b=s*q,d=-s*h,e=c*h
  const u=x+dx-a*x-d*y,v=y+dy-b*x-e*y
  const [A,B,,D,E,,U,V]=parent
  return [A*a+D*b,B*a+E*b,0,A*d+D*e,B*d+E*e,0,A*u+D*v+U,B*u+E*v+V,1]
 }
 // A short anticipation, a reach and two damped return swings.
 function reach(t){
  if(t<0||t>1.85)return 0
  if(t<.145)return -.15*smooth(t/.145)
  if(t<.45)return -.15+1.15*smooth((t-.145)/.305)
  if(t<.64)return 1-.05*smooth((t-.45)/.19)
  return .95*cos((t-.64)*6.45)*exp(-3.95*(t-.64))*rise(t,1.85,1.28)
 }
 function skin(el){
   const gl=el.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,preserveDrawingBuffer:true})
   if(!gl)return null
   const program=gl.createProgram()
   function shader(type,src){
    const a=gl.createShader(type);gl.shaderSource(a,src);gl.compileShader(a)
    if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(a))
    gl.attachShader(program,a);gl.deleteShader(a)
   }
   shader(gl.VERTEX_SHADER,`precision highp float;
   uniform vec4 bounds;
   uniform mat3 bone[10];
   attribute vec2 xy;
   attribute vec4 joints,weights;
   varying vec2 uv;
   void main(){
    uv=(xy-bounds.xy)/bounds.zw;
    mat3 skin=weights.x*bone[int(joints.x)]+weights.y*bone[int(joints.y)]+weights.z*bone[int(joints.z)]+weights.w*bone[int(joints.w)];
    vec2 pos=((skin*vec3(xy,1.)).xy-bounds.xy)/bounds.zw;
    gl_Position=vec4(pos*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
   }`)
   shader(gl.FRAGMENT_SHADER,`precision mediump float;
   uniform sampler2D cloth;
   varying vec2 uv;
   void main(){gl_FragColor=texture2D(cloth,uv);}`)
   gl.linkProgram(program)
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
   gl.useProgram(program)
   const skeleton=gl.getUniformLocation(program,'bone[0]'),bounds=gl.getUniformLocation(program,'bounds')
   const attrs=[['xy',2,0],['joints',4,8],['weights',4,24]].map(([name,n,j])=>[gl.getAttribLocation(program,name),n,j])
   const slots=[]
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE)
   let count
   return {
    set(i,b,src){
     const k=Math.floor(i/10)
     if(el.width!==b.w||el.height!==b.h){
      el.width=b.w;el.height=b.h;gl.viewport(0,0,b.w,b.h)
     }
     gl.uniform4f(bounds,b.x,b.y,b.w,b.h)
     const item=slots[k]??={points:gl.createBuffer(),elements:gl.createBuffer(),texture:gl.createTexture()}
     gl.bindBuffer(gl.ARRAY_BUFFER,item.points);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,item.elements)
     gl.bindTexture(gl.TEXTURE_2D,item.texture)
     if(i!==item.id){
      item.id=i
      const {v,ids}=grid(i,b);item.count=ids.length
      gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ids,gl.STATIC_DRAW)
      for(const name of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,name,gl.CLAMP_TO_EDGE)
      for(const name of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,name,gl.LINEAR)
     }
     count=item.count
     for(const [index,n,j] of attrs){gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,n,gl.FLOAT,false,40,j)}
     if(item.src!==src){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);item.src=src}
    },
    draw(bones){
     gl.clear(gl.COLOR_BUFFER_BIT)
     gl.disable(gl.BLEND)
     gl.uniformMatrix3fv(skeleton,false,new Float32Array(bones.flat()))
     gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)
    }
   }
 }
 // Preserve the same joint animation on browsers without WebGL. A coarse
 // mesh is rasterized by rows into one premultiplied image, with no DOM tiles.
 function software(el){
  const g=el.getContext('2d',{willReadFrequently:true})
  let w,h,dst,src,mesh,verts,b
  return {
   set(p,bounds,img){
    if(this.img===img&&this.pid===p)return
    this.img=img;this.pid=p
    b=bounds;w=el.width=b.w;h=el.height=b.h;dst=g.createImageData(w,h)
    const a=canvas(w,h);brush(a).drawImage(img,0,0)
    src=new Uint32Array(brush(a).getImageData(0,0,w,h).data.buffer)
    mesh=grid(p,b,13);verts=new Float32Array(mesh.v.length/5)
   },
   draw(bones){
    const {v,ids}=mesh,out=new Uint32Array(dst.data.buffer)
    out.fill(0)
    for(let j=0;j<v.length;j+=10){
     let x=0,y=0
     for(let k=0;k<4;k++){
      const a=bones[v[j+2+k]],f=v[j+6+k]
      x+=f*(a[0]*v[j]+a[3]*v[j+1]+a[6]);y+=f*(a[1]*v[j]+a[4]*v[j+1]+a[7])
     }
     verts[j/5]=x-b.x;verts[j/5+1]=y-b.y
    }
    for(let k=0;k<ids.length;k+=3){
     const a=ids[k]*2,d=ids[k+1]*2,e=ids[k+2]*2,x=verts[a],y=verts[a+1]
     const u=verts[d]-x,r=verts[d+1]-y,z=verts[e]-x,f=verts[e+1]-y,det=u*f-r*z
     const left=max(0,Math.floor(x+min(0,u,z))),right=min(w,Math.ceil(x+max(0,u,z)))
     const top=max(0,Math.floor(y+min(0,r,f))),bottom=min(h,Math.ceil(y+max(0,r,f)))
     for(let j=top;j<bottom;j++)for(let i=left;i<right;i++){
      const m=((i-x)*f-(j-y)*z)/det,n=((j-y)*u-(i-x)*r)/det
      if(m<-.0001||n<-.0001||m+n>1.0001)continue
      const sx=(1-m-n)*v[a*5]+m*v[d*5]+n*v[e*5]-b.x
      const sy=(1-m-n)*v[a*5+1]+m*v[d*5+1]+n*v[e*5+1]-b.y
      out[j*w+i]=src[Math.round(sx)+Math.round(sy)*w]
     }
    }
    g.putImageData(dst,0,0)
   }
  }
 }
 // The gold butterfly is drawn by the project's original wing painter.
 let ctx
function glow(x,y,r,col,strength=1){
 if(r<.25||strength<.001)return;
 const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(.35,col+'70');g.addColorStop(1,col+'00');
 ctx.globalAlpha=clamp(strength);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.globalAlpha=1;
}
function shadow(x,y,r,b,c,a){ctx.save();ctx.translate(x,y);ctx.scale(1,b);glow(0,0,r,c,a);ctx.restore()}
function star(x,y,r,c='#fff7ca',a=1){
 ctx.save();ctx.fillStyle=c;ctx.globalAlpha=clamp(a);ctx.translate(x,y);ctx.beginPath();ctx.moveTo(0,-r);
 for(let i=0;i<4;i++){ctx.quadraticCurveTo(.1*r,-.1*r,r,0);ctx.rotate(.5*pi)}ctx.closePath();ctx.fill();ctx.restore()
}
function butterfly(x,y,t,r,tilt){
 ctx.save();ctx.translate(x,y);ctx.rotate(tilt);glow(0,0,2.4*r,'#ffb244',.4);
 ctx.scale(r,r);ctx.lineWidth=.033;ctx.strokeStyle='#ffffdd';ctx.shadowColor='#ffad40';ctx.shadowBlur=r*.32;
 for(const i of [-1,1]){
  ctx.save();ctx.scale(i*(.72+.285*sin(t*17+i*.17)),1);
  const g=ctx.createLinearGradient(0,0,1,-1);g.addColorStop(0,'#d27929');g.addColorStop(.56,'#ffda77');g.addColorStop(1,'#fffce9');ctx.fillStyle=g;
  ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(.05,-.57,1.16,-1.38,1.37,-1.2);ctx.bezierCurveTo(1.44,-.67,1.09,-.1,.66,0);
  ctx.bezierCurveTo(1.25,.1,.82,1.02,.54,.88);ctx.quadraticCurveTo(.06,.76,0,0);ctx.fill();ctx.stroke();
  ctx.lineWidth=.016;for(const [u,v] of [[1.3,-1.15],[1.15,-.42],[.71,.72],[.8,.25]]){ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(.56,v*.2,u,v);ctx.stroke()}
  ctx.beginPath();ctx.moveTo(0,-.2);ctx.quadraticCurveTo(.08,-.56,.27,-.63);ctx.stroke();ctx.restore();
 }
 ctx.beginPath();ctx.ellipse(0,0,.073,.47,0,0,tau);ctx.fillStyle='#fffac4';ctx.fill();ctx.restore();
}
 function petal(x,y,t,r){
  ctx.save();ctx.translate(x,y);ctx.rotate(t*.74-.66);ctx.scale(r,r*(.7+.28*cos(t*2)))
  const g=ctx.createLinearGradient(-1,-.5,1,.5);g.addColorStop(0,'#fffefc');g.addColorStop(.47,'#ffe0e4');g.addColorStop(1,'#ef829a')
  ctx.fillStyle=g;ctx.shadowColor='#ffd8d0';ctx.shadowBlur=9
  ctx.beginPath();ctx.moveTo(-1,0);ctx.bezierCurveTo(-.32,-.62,.98,-.99,.96,-.34);ctx.quadraticCurveTo(.93,-.1,.78,-.08);ctx.bezierCurveTo(1.3,.39,.08,.66,-1,0);ctx.fill()
  ctx.restore()
 }
 function effects(b,p,t,age,drag,angle){
   const C=p===5,f=reach(age+.12)+drag
   ctx.clearRect(0,0,b.w,b.h);ctx.save();ctx.translate(-b.x,-b.y)
   if(C){
    const x=1092-66*angle+46*sin(t*1.32)-64*f,y=108+16*angle+29*sin(2.43*t)-45*f
    for(let j=0;j<16;j++){
     const u=((j/16+t*.52)%1),v=sin(j*3.14+t*1.81+20*u)
     star(x+108*u+v*10,y+35*u+v*22,1.6+2.7*absSin(j+t*2),'#ffdfa5',1-u)
    }
    butterfly(x,y,t,32,-.2+.32*sin(t*2.3))
   }else{
    const x=1208+24*sin(2*t),y=156+52*sin(t*1.34)-36*f
    petal(x,y,t*.56,24);petal(451+31*cos(t*1.27),128+35*sin(t*1.83),t,13)
   }
   if(age>.34&&age<1.24){
    const q=(age-.34)/.9
    const u=angle/2
    const x=b.x+b.w/640*(C?546-198*u:487-102*u)
    const y=b.y+b.w/640*(C?172+285*rise(u,0,.66):422+39*u)
    for(let i=0;i<11;i++){
     const a=tau*i/11,r=(36+q*(55+22*sin(i*7)))
     star(x+r*cos(a),y+r*sin(a)+45*q*q,2+sin(i*2)+4*(1-q),C?'#fff3ab':'#ffedf4',sin(pi*q))
    }
   }
   ctx.restore()
 }
 const absSin=x=>Math.abs(sin(x))
 function floor(p,b,g,shoes,v){
  g.clearRect(0,0,b.w,b.h);g.save();g.translate(-b.x,-b.y)
  const x=p===5?704:796,y=p===5?754:722,span=p===5?487:447
  g.save()
  g.shadowColor=p===5?'#ffd189':'#ffc3b7';g.shadowBlur=15
  const grad=g.createLinearGradient(x-span,y,x+span,y)
  for(const [t,a] of [[0,1],[.19,.35],[.39,.1],[.75,.4],[.96,.95],[1,0]])grad.addColorStop(t,'rgba(255,234,197,'+a+')')
  for(const [w,a] of [[11,.12],[5,.21],[2,.93]]){
   g.globalAlpha=a;g.lineWidth=w;g.strokeStyle=grad;g.beginPath();g.ellipse(x,y,span,58,-.015,0,tau);g.stroke()
  }
  g.restore()
  if(!v)portraitFit.ground(g,p,shoes)
  else liveOrbit.ground(g,p,v,b)
  g.restore()
 }
 let liveLayer,orbit
 let layer,renderer,pointer,back,front,stage,bounds,subject,clock=0,age=3,drag=0,aim=0,goal=0,lastTime=0,raf=0,lastKey,low=false
 let sense=1,bearing=0,wanted=0,travel=null,model=null,poster={},floorKey
 function mark(v){
   for(const el of main.querySelectorAll('.facing button')){
    const selected=Math.abs(+el.dataset.view-v)<.001
    el.classList.toggle('on',selected);el.setAttribute('aria-pressed',String(selected))
   }
 }
 function change(v){
   if(!stage||seated[subject])return
   wanted=Math.min(2,Math.max(0,v));mark(wanted)
   model.view=wanted;remember()
   travel={start:bearing,time:0,duration:(still?.08:.19)+Math.abs(bearing-wanted)*(still?.04:.37)}
   request()
 }
 function turnWeights(dt){
   if(pointer?.moved==='turn'){bearing=pointer.angle;return}
   if(!travel)return
   travel.time+=dt
   const t=clamp(travel.time/travel.duration)
   bearing=travel.start+(wanted-travel.start)*smooth(t)
   if(t===1){
    bearing=wanted;travel=null
   }
 }
 function draw(t,age,drag,aim){
   if(seated[subject]){
    const lift=min(1,reach(age)+drag),C=[2,3].includes(subject)
    renderer.set(subject,bounds,poster[0]??=petWear.paint(model))
    renderer.draw(sit(subject,t,lift,aim))
    ctx.clearRect(0,0,bounds.w,bounds.h)
    if(C)butterfly(675+36*sin(t*1.13)-43*lift,250+34*sin(2.37*t),t,26,.32*sin(t*1.5))
    else{petal(678+37*sin(t*1.12),277+56*cos(t*1.53)-29*lift,t,24);petal(143+17*sin(t*1.7),411+66*cos(t*1.25),t+.23,14)}
    return
   }
   orbit.draw(bearing,t,min(1,reach(age)+drag),min(1,reach(age-.106)+drag),aim,still)
   if(floorKey!==bearing){
     const g=brush(back)
     floor(subject,bounds,g,model.shoe>=0,bearing)
     floorKey=bearing
   }
   effects(bounds,subject,t,age,drag,bearing)
   front.dataset.bearing=String(bearing)
 }
 function request(){
  if(!raf&&stage?.isConnected&&!document.hidden)raf=requestAnimationFrame(frame)
 }
 function frame(ms){
  raf=0
  if(!stage?.isConnected||document.hidden)return
  if(ms-lastTime<((seated[subject]?low:orbit.low)&&!pointer&&!travel?40:10)){request();return}
  const dt=min(.06,(ms-lastTime)/1000);lastTime=ms
  clock+=dt;age+=dt;turnWeights(dt)
  drag+=(goal-drag)*(1-exp(-(pointer?17:6.5)*dt))
  if(!pointer)aim*=exp(-4*dt)
  draw(clock,age,drag,aim)
  if(!still||age<1.9||pointer||drag>.003||travel)request()
 }
 function react(){
   age=0;request()
 }
 function setup(){
  back=canvas();front=canvas();layer=canvas()
  function selectRenderer(){
   try{renderer=skin(layer)}catch(err){console.warn('改用本地画布绘制',err);renderer=null}
   if(!renderer){low=true;layer=canvas();renderer=software(layer)}
   layer.className='pet-skin';layer.dataset.renderer=low?'2d':'webgl'
  }
  selectRenderer();ctx=brush(front)
  liveLayer=canvas();orbit=groomCoat.bind(liveLayer)
  liveLayer.className='pet-skin';liveLayer.dataset.renderer=orbit.low?'2d':'webgl'
  back.className='pet-ground';front.className='pet-motion'
  for(let el of [back,layer,liveLayer,front])el.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none'
  front.style.cssText+=';pointer-events:auto;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent;user-select:none;outline-offset:-5px'
  front.tabIndex=0;front.setAttribute('role','button')
  front.onkeydown=e=>{
   if(!seated[subject]&&['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){
    e.preventDefault()
    change(e.key==='Home'?0:e.key==='End'?2:wanted+(e.key==='ArrowRight'?.1:-.1))
    return
   }
   if(e.key==='Enter'||e.key===' '){e.preventDefault();react()}
  }
  front.onpointerdown=e=>{
   if(pointer||e.button!==0||stage?.querySelector('.groom-wash'))return
   pointer={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,start:bearing,angle:bearing,last:0}
   if(travel){travel=null;wanted=model.view=bearing;mark(bearing);remember()}
   if(!seated[subject])front.style.cursor='grabbing'
   front.setPointerCapture(e.pointerId);request()
  }
  front.onpointermove=e=>{
   if(pointer?.id!==e.pointerId)return
   const dx=e.clientX-pointer.x,dy=pointer.y-e.clientY
   if(!pointer.moved&&Math.hypot(dx,dy)>3)pointer.moved=!seated[subject]&&Math.abs(dx)>Math.abs(dy)?'turn':'paw'
   if(pointer.moved==='turn'){
    if(!pointer.sign)pointer.sign=sense=pointer.start<=.001?Math.sign(dx):pointer.start>=1.999?-Math.sign(dx):sense
    pointer.angle=min(2,max(0,pointer.angle+pointer.sign*(dx-pointer.last)/(Math.min(front.clientWidth,front.clientHeight*bounds.w/bounds.h)*.255)))
    pointer.last=dx
    bearing=pointer.angle;mark(bearing);request();return
   }
   goal=clamp(dy/(front.clientHeight*.27));aim=max(-1,min(1,dx/(front.clientWidth*.21)))
  }
  front.onlostpointercapture=front.onpointerup=front.onpointercancel=e=>{
    if(pointer?.id!==e.pointerId)return
    if(pointer.moved==='turn'){
     travel=null
     bearing=wanted=model.view=pointer.angle
     mark(bearing);remember()
    }else if(!pointer.moved&&e.type==='pointerup')react()
    front.style.cursor=seated[subject]?'pointer':'grab'
    pointer=null;goal=0;request()
  }
  front.onclick=e=>{if(e.detail===0)react()}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)request()})
  layer.addEventListener('webglcontextlost',e=>{
    e.preventDefault();if(!seated[subject])return
    if(stage)stage.querySelector('.actor').style.opacity=''
    layer.style.display='none';cancelAnimationFrame(raf);raf=0
  })
  layer.addEventListener('webglcontextrestored',()=>{selectRenderer();layer.style.display='';mount()})
 }
 function mount(){
   const next=main.querySelector('.stage'),s=current()
   cancelAnimationFrame(raf);raf=0;goal=0;pointer=null
   if(!next||next.querySelector('.before')){stage=null;return}
   if(!renderer)setup()
   const key=[s.p,s.cloth,s.shoe,s.hat,s.gem].join()
  if(subject!==s.p){clock=0;age=3;drag=0;aim=0}
   else if(!still&&seated[s.p]&&stage&&lastKey!==key&&age>1.6)age=0
   lastKey=key;subject=s.p;stage=next
   bounds=seated[subject]?{x:0,y:0,w:820,h:900}:portraitFit.box(subject)
   for(const a of [back,front])if(a.width!==bounds.w){a.width=bounds.w;a.height=bounds.h}
   model=s;poster={};floorKey=null;travel=null;bearing=wanted=s.view||0
   mark(wanted)
   for(const button of main.querySelectorAll('.facing button'))button.onclick=()=>change(+button.dataset.view)
   front.className=seated[subject]?'seated-motion':'pet-motion'
   front.setAttribute('aria-label',seated[subject]?'轻点互动，左右拖动歪头':'左右拖动或按方向键转身，侧面上滑抬爪，正面上滑歪头')
   front.style.cursor=seated[subject]?'pointer':'grab'
   if(!seated[subject])orbit.set(s,bounds)
   stage.append(back,seated[subject]?layer:liveLayer,front)
   draw(clock,age,drag,aim)
   stage.querySelector('.actor').style.opacity='0'
   if(!still||age<1.9)request()
 }
 function watch(root){
   const layout=document.createElement('style')
   layout.textContent=`
   @media(min-width:681px){
    .room:not(.v1) .studio.illustrated .stage{height:min(67svh,52vw,max(49svh,100svh - 228px))}
    .illustrated .rack>.row:first-child{gap:5px}
    .illustrated .rack>.row:first-child button{padding-inline:8px}
    .illustrated .rack .choice{width:45%}
    .room.v1 .illustrated .rack .choice{width:20%}
   }
   @media(max-width:680px) and (min-height:770px){
    .room.v0 .studio.illustrated .stage{height:min(41svh,83vw)}
   }
   .illustrated .rack .choice img{margin:0 auto;max-width:100%;padding:2px 1px}
   .illustrated .rack .choice.on{box-shadow:inset 0 0 24px #ffdaa426,0 0 12px #ffdeb121}
   @media (orientation:landscape) and (max-height:560px) and (min-width:540px){
    .room:has(.illustrated){padding:0 2.6vw}
    .room:has(.illustrated) header{min-height:43px;gap:5px}
    .room:has(.illustrated) header strong{font-size:16px}
    .room:has(.illustrated) header button,.room .illustrated button{padding:5px 10px;font-size:12px;line-height:1.5}
    .room .studio.illustrated{display:grid;grid-template-columns:1fr min(43vw,382px);grid-template-rows:1fr;gap:1.5vw;min-height:calc(100svh - 46px);padding-bottom:0}
    .room .illustrated nav{display:none}
    .room .illustrated .center{grid-row:1;grid-column:1;width:100%}
    .room .illustrated .rack{grid-row:1;grid-column:2;width:100%;padding:6px;align-self:center}
    .room .illustrated .row,.room .illustrated .rack>.row:first-child{margin:4px 0;gap:4px}
    .room .illustrated .rack>.row:first-child button{padding:6px 5px;min-width:14%}
    .room .illustrated .rack small{font-size:11px}
    .room .studio.illustrated .rack .choice{width:45%;padding:2px}
    .room .studio.illustrated .rack .choice img{height:min(17svh,88px)}
    .room .studio.illustrated .stage{height:calc(100svh - 122px)}
    .room.v1 .studio.illustrated .rack .choice{width:23%}
    .room.v1 .studio.illustrated .rack .choice img{height:13svh}
   }
   @media (max-width:420px) and (max-height:720px){
    .illustrated .rack .row{gap:3px;margin:4px 0}
    .illustrated .rack button{padding:6px;font-size:12px}
    .room.v0 .illustrated .choice img{height:8svh}
   }
   `
   document.head.append(layout)
   new MutationObserver(mount).observe(root,{childList:true})
 }
 return {watch,change}
})()
