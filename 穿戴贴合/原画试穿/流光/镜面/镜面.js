'use strict'
window.mirrorIntro = (() => {
 const dir = new URL('.',document.currentScript?.src || new URL('穿戴贴合/原画试穿/流光/镜面/',document.baseURI))
 const textures=new Map(), pending=new Map()
 const plate=(id,src)=>{textures.set(id,src)}
 const load=id=>{
   if(!pending.has(id)) pending.set(id,new Promise((resolve,reject)=>{
     const js=document.createElement('script')
     js.src=new URL(id+'.js',dir)
     js.onload=async()=>{js.remove();try{
       if(!textures.has(id)) throw Error('missing '+id)
       const image=new Image();image.src=textures.get(id);await image.decode()
       textures.delete(id);resolve(image)
     }catch(e){reject(e)}}
     js.onerror=()=>{js.remove();reject(Error('unavailable '+id))}
     document.head.append(js)
   }).catch(e=>{pending.delete(id);throw e}))
   return pending.get(id)
 }
 // Positions refer to the uncropped drawing. Each original has independent bind poses,
 // including the two portrait compositions. Eye apertures use source-texel coordinates.
 const poses={
  夜离横:{
   light:[653,66],touch:[683,334],finger:[704,317],angle:-.68,
   spine:[1040,484],chest:[981,303,175,270],nape:[907,173],face:[833,106,168,139],locks:[738,111,704,196,769,224],
   elbow:[991,373],hand:[881,330,789,288,733,300],armWidth:50,
   rump:[411,590],fur:[476,541,172,145],neck:[496,409],head:[489,345,108,96],
   ear:[459,307,429,252],tail:[363,562,197,504,112,579],leg:[554,472,616,427,660,355],
   eyes:[[1239,241,25,9,-.76],[1207,272,5,3,-.4],[814,479,23,11,.25],[0,0,0,0,0]],
   gems:[[1002,205],[550,437],[518,25],[483,60],[510,139],[1023,457],[744,519],[585,184],[847,506]]},
  夜离竖:{
   light:[164,128],touch:[292.3,384.8],finger:[314,363],angle:-.87,
   spine:[561,595],chest:[556,333,107,221],nape:[478,228],face:[399,162,158,154],locks:[303,153,258,232,345,285],
   elbow:[580,425],hand:[473,373,394,345,337,348],armWidth:43,
   rump:[73,641],fur:[89,544,139,161],neck:[121,441],head:[124,385,102,95],
   ear:[101,354,72,294],tail:[65,675,189,689,316,749],leg:[171,532,234,484,270,410],
   eyes:[[575,338,24,9,-.74],[540,376,7,4,-.56],[249.5,536,21,10,.25],[0,0,0,0,0]],
   gems:[[538,311],[174,461],[94,50],[250,92],[395,649],[523,642],[196,242],[365,559],[558,458]]},
  绵绵横:{
   light:[659,202],touch:[693,366],finger:[716,350],angle:-.63,
   spine:[1035,434],chest:[1001,252,145,168],nape:[923,199],face:[849,116,181,152],locks:[730,83,694,174,800,252],
   elbow:[1048,413],hand:[866,340,789,336,743,337],armWidth:34,
   rump:[351,561],fur:[440,506,183,86],neck:[510,430],head:[508,345,140,110],
   ear:[448,321,397,383],tail:[278,480,300,424,380,427],leg:[554,474,622,447,670,394],
   eyes:[[1241,220,26,11,-.61],[1196,273,13,8,-.45],[819,508,19,14,-.32],[875,471,10,6,.49]],
   gems:[[846,93],[964,291],[539,488],[516,482],[565,128],[705,548],[1032,476],[854,101],[545,235]]},
  绵绵竖:{
   light:[69,251],touch:[287,454],finger:[310,430],angle:-.86,
   spine:[576,589],chest:[564,332,101,170],nape:[491,257],face:[410,181,186,175],locks:[281,135,239,276,374,349],
   elbow:[581,482],hand:[458,418,378,415,321,420],armWidth:39,
   rump:[60,714],fur:[88,650,137,109],neck:[127,547],head:[119,466,125,108],
   ear:[75,443,29,523],tail:null,leg:[177,604,237,550,272,485],
   eyes:[[572,342,30,12,-.73],[522,410,15,9,-.64],[217,684,20,15,-.36],[272,649,9,5,.37]],
   gems:[[436,138],[544,385],[547,427],[165,603],[145,607],[214,80],[392,689],[579,571],[188,298]]}
 }
 const {sin,cos,min,max,abs,hypot,PI}=Math
 function ease(a,b,x){x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)}
 function blink(t,period,phase,duration){
   const u=((t+period-phase)%period)/duration
   return ease(0,.34,u)*(1-ease(.45,1,u))
 }
 // Articulated joints use rest-space pivots. Concatenating local rigid transforms
 // keeps the connected ends of parent and child coincident, including the digits.
 function skeleton(o){
   const list=[]
   function link(parent,[x,y]){
     const j={id:list.length,x,y,parent,move(a=0,dx=0,dy=0,sx=1,sy=1){
       const C=cos(a),S=sin(a),p=parent
       const u=C*sx,v=S*sx,w=-S*sy,z=C*sy
       this.a=p?p.a*u+p.c*v:u; this.b=p?p.b*u+p.d*v:v
       this.c=p?p.a*w+p.c*z:w; this.d=p?p.b*w+p.d*z:z
       this.e=(p?p.a*(x+dx)+p.c*(y+dy)+p.e:x+dx)-this.a*x-this.c*y
       this.f=(p?p.b*(x+dx)+p.d*(y+dy)+p.f:y+dy)-this.b*x-this.d*y
     }}
     list.push(j);return j
   }
   const room=link(null,[0,0]),chest=link(room,o.spine),face=link(chest,o.nape)
   const locks=link(face,o.locks),curl=link(locks,o.locks.slice(2)),ends=link(face,o.locks)
   const sleeve=link(chest,o.elbow),palm=link(sleeve,o.hand),digit=link(palm,o.hand.slice(2)),tip=link(digit,o.hand.slice(4))
   const fur=link(room,o.rump),head=link(fur,o.neck),ear=link(head,o.ear),tail=link(fur,o.tail||o.rump)
   const plume=link(tail,o.tail?.slice(2)||o.rump),leg=link(fur,o.leg),ankle=link(leg,o.leg.slice(2)),paw=link(ankle,o.leg.slice(4))
   function update(t,hit,lift,view){
     const h=sin(1.64*t-.4),b=sin(1.95*t+.72),f=sin(t*.99),g=sin(t*2.4+.34)
     room.move()
     chest.move(-.006*h,1.34*f,-1.25*h,1+.004*h,1+.009*h)
     face.move(-.022*sin(1.19*t)-.014*hit+.012*view[0],1.12*f,1.35*hit+.89*view[1])
     locks.move(.039*sin(1.9*t)+.016*g)
     curl.move(-.078*sin(2.08*t-.63),2.44*g,-1.85*f)
     ends.move(.031*sin(1.73*t-1.3)+.026*g)
     sleeve.move(.011*h+.017*f,.6*f,-.9*h)
     palm.move(-.027*f+.026*lift-.014*hit)
     digit.move(.025*lift-.018*hit)
     tip.move(.037*lift-.02*hit)
     fur.move(.006*sin(1.42*t),-.9*b,-1.44*b,1+.011*b,1+.012*b)
     head.move(.038*sin(1.36*t+.31)+.014*view[0]-.024*hit,.77*hit,1.38*sin(1.66*t+.42))
     ear.move(.052*g+.112*sin(16*t)*blink(t,5.8,2.1,.63))
     tail.move(.079*sin(1.84*t))
     plume.move(.075*sin(1.84*t-.83))
     leg.move(.033*b-.022*f)
     ankle.move(-.03*b+.021*f)
     paw.move(-.035*lift+.023*g)
     // Both tips follow the same moving point on the glass. Curl the hand
     // and flex the lower paw to compensate for different breathing cycles.
     const [x,y]=o.touch,X=x+1.2*sin(t*1.41)+1.3*hit,Y=y+1.64*sin(t*1.22)+1.55*hit
     for(const j of [paw,tip]){j.e+=X-(j.a*x+j.c*y+j.e);j.f+=Y-(j.b*x+j.d*y+j.f)}
     return [X,Y]
   }
   function skin(x,y){
     const weights=[1]
     function add(j,s){
       if(s<=0)return
       for(let i=0;i<weights.length;i++)if(weights[i])weights[i]*=1-s
       weights[j.id]=(weights[j.id]||0)+s
     }
     const oval=([u,v,r,s],fall=.68)=>1-ease(fall,1.14,hypot((x-u)/r,(y-v)/s))
     function line([u,v,U,V],r,soft=.48){
       const X=U-u,Y=V-v,k=max(0,min(1,((x-u)*X+(y-v)*Y)/(X*X+Y*Y)))
       return 1-ease(r*soft,r,hypot(x-u-k*X,y-v-k*Y))
     }
     add(chest,oval(o.chest,.53))
     add(face,oval(o.face))
     add(locks,line(o.locks,62,.31)*ease(o.locks[1],o.locks[3],y))
     add(curl,oval([...o.locks.slice(2,4),41,54],.19))
     add(ends,oval([...o.locks.slice(4),68,43],.22))
     add(fur,oval(o.fur,.41))
     add(head,oval(o.head,.71))
     add(ear,line(o.ear,40,.3)*ease(0,1,((x-ear.x)*(o.ear[2]-ear.x)+(y-ear.y)*(o.ear[3]-ear.y))/2650))
     if(o.tail){add(tail,line(o.tail,64,.36));add(plume,line(o.tail.slice(2),61,.35))}
     add(sleeve,line([...o.elbow,...o.hand],o.armWidth+19,.6))
     add(palm,line(o.hand,60,.51))
     add(digit,line(o.hand.slice(2),31,.47))
     add(leg,line(o.leg,63,.24))
     add(ankle,line(o.leg.slice(2),44,.44))
     add(paw,line([...o.leg.slice(4),...o.touch],37,.57))
     add(tip,line([...o.hand.slice(4),...o.touch],26,.54))
     // Keep the frame and edges of the artwork pinned.
     add(room,1-ease(0,37,min(x,y,o.w-x,o.h-y)))
     const v=[]
     weights.forEach((w,id)=>{if(w>.0001)v.push([w,id])})
     v.sort((a,b)=>b[0]-a[0]);v.length=min(v.length,4)
     const sum=v.reduce((s,[w])=>s+w,0)
     const a=[0,0,0,0,0,0,0,0]
     v.forEach(([w,id],i)=>{a[i]=id;a[4+i]=w/sum})
     return a
   }
   const matrices=new Float32Array(list.length*6)
   function transforms(){
     for(const j of list)matrices.set([j.a,j.c,j.e,j.b,j.d,j.f],6*j.id)
     return matrices
   }
   function follow([x,y]){
     const w=skin(x,y)
     return ()=>{
       let X=0,Y=0
       for(let i=0;i<4;i++){
         const j=list[w[i]],k=w[4+i]
         X+=k*(j.a*x+j.c*y+j.e);Y+=k*(j.b*x+j.d*y+j.f)
       }
       return [X,Y]
     }
   }
   return {update,skin,transforms,follow}
 }

 const vert=`
 attribute vec2 xy;
 attribute vec4 joints,weights;
 uniform vec3 bones[36];
 uniform vec4 view;
 varying vec2 p;
 varying float glass;
 vec2 sk(float i){
   int j=int(i)*2;
   return vec2(dot(bones[j],vec3(xy,1.)),dot(bones[j+1],vec3(xy,1.)));
 }
 void main(){
   p=xy;
   glass=dot(weights,1.-step(vec4(.5),joints));
   vec2 outp=weights.x*sk(joints.x)+weights.y*sk(joints.y)+weights.z*sk(joints.z)+weights.w*sk(joints.w);
   gl_Position=vec4(((outp-view.xy)/view.zw-.5)*vec2(2.,-2.),0.,1.);
 }`
 const frag=`precision highp float;
 varying vec2 p;
 varying float glass;
 uniform sampler2D art;
 uniform vec2 size,light,touch,gaze;
 uniform vec4 eyes[4],angles;
 uniform float day,t,hit,lift,wave,handAngle;
 uniform vec2 blink;
 vec3 ink(vec2 v){return texture2D(art,v/size).rgb;}
 float fade(float a,float b,float x){return 1.-smoothstep(a,b,x);}
 mat2 axis(float x){return mat2(cos(x),sin(x),-sin(x),cos(x));}
 // The lid travels along a curved line. Use the neighbouring skin or fur
 // above and below the aperture and preserve a tapered, dark lash.
 vec3 lid(vec3 c,vec4 e,float a,float k,float pet){
   if(e.z<.5||distance(p,e.xy)>1.48*e.z)return c;
   mat2 ax=axis(a);
   vec2 d=(p-e.xy)*ax/e.zw;
   float x=d.x,y=d.y,x2=x*x;
   float mask=fade(.84,1.19,sqrt(x2*.83+y*y*.66));
   if(mask<.001)return c;
   vec2 offset=gaze*e.w*.18*vec2(1.,.55)*fade(.24,1.1,length(d));
   vec3 iris=ink(p-offset);
   iris+=vec3(1.,.84,.5)*fade(.06,.28,length((d+vec2(.15,.28))*vec2(1.5,1.)))*(.29+.16*sin(t*2.7));
   if(k<.01)return mix(c,iris,mask);
   float close=.31-.46*x2;
   float upper=mix(-1.08+.62*x2,close,k),below=mix(1.04-.67*x2,close,k);
   vec2 src=e.xy+ax*(e.zw*vec2(x*.83,1.49+.15*y));
   vec3 cheek=ink(src);
   vec3 top=ink(e.xy+ax*(e.zw*vec2(x*.78,-1.64+.14*y)));
   vec3 skin=mix(cheek,top,mix(.06,.61,pet));
   skin=skin*(.94+.05*y);
   vec3 outc=mix(iris,skin,max(fade(upper-.16,upper+.08,y),smoothstep(below-.08,below+.16,y))*smoothstep(.05,.38,k));
   float rim=fade(.046,.26,abs(y-upper))*(1.-smoothstep(.68,1.15,abs(x)))*smoothstep(.12,.49,k);
   outc=mix(outc,mix(vec3(.21,.08,.102),vec3(.09,.045,.06),pet),rim*.98);
   return mix(c,outc,mask);
 }
 // Independent edge of the index finger. The opening between paw and nail
 // reveals the mirror. The lifted fingertip blends into its middle phalanx.
 vec3 nail(vec3 c,vec2 at){
   if(lift<.001||abs(at.x)>65.||abs(at.y)>65.)return c;
   mat2 A=axis(handAngle);
   vec2 q=at*A;
   float dist=length(q);
   float gap=lift*10.6*fade(12.,58.,dist);
   vec2 delta=vec2(gap,-.21*gap);
   vec2 v=q-delta;
   float cut=1.75+.18*q.y;
   float mask=smoothstep(cut-1.6,cut+.82,v.x)*fade(9.,23.,abs(v.y));
   vec3 raised=ink(p-A*delta);
   vec3 glass=mix(ink(touch+vec2(-7.,-17.)),ink(touch+vec2(12.,13.)),smoothstep(-12.,12.,q.y));
   float fill=smoothstep(-.68,1.65,q.x)*fade(7.,16.,abs(q.y))*smoothstep(0.,.2,lift);
   return mix(mix(c,glass,fill),raised,mask);
 }
 void main(){
   vec2 v=p-touch;
   vec3 c=nail(ink(p),v);
   c=lid(c,eyes[0],angles.x,blink.x,0.);
   c=lid(c,eyes[1],angles.y,blink.x,0.);
   c=lid(c,eyes[2],angles.z,blink.y,1.);
   c=lid(c,eyes[3],angles.w,blink.y,1.);
   vec2 s=p-light;
   vec3 sky=mix(vec3(.43,.67,1.),vec3(1.,.65,.36),day);
   vec3 gold=mix(vec3(1.,.69,.27),vec3(1.,.56,.36),day);
   float glow=exp(-length(s)*.005)*(.177+.083*sin(t*1.23));
   float shaft=(s.x-.29*s.y)/(194.+max(0.,s.y))+.09*sin(.64*t);
   float ray=sin(shaft*17.+sin(shaft*12.-t*.33)*1.33)+.5*sin(shaft*35.+t*.19)+.24*sin(shaft*71.);
   float rays=pow(max(0.,ray*.48+.39),2.)*exp(-abs(shaft)*1.7)*smoothstep(-36.,60.,s.y);
   float luma=dot(c,vec3(.25,.58,.17));
   float sheet=sin(p.x*.015+p.y*.006-1.05*t);
   vec3 add=sky*(glow+.176*rays+.064*max(0.,sheet)*smoothstep(.27,.86,luma));
   c*=1.+(.036*sin(t*.96)+.021*sheet)*sky;
   float d=length(v);
   float ring=length(v*vec2(1.65,1.));
   float radius=wave*182.;
   float ripple=(fade(.3,2.5,abs(ring-radius))+.43*fade(.65,1.83,abs(ring-radius*.65))+.35*fade(1.,11.,abs(ring-radius)))*sin(3.14159*wave);
   add+=gold*(.52*ripple*smoothstep(.21,.81,glass)+.34*hit*exp(-d*.021));
   vec2 z=v*axis(.63*sin(t*1.37));
   float star=exp(-abs(z.x)*.48-abs(z.y)*.016)+exp(-abs(z.y)*.48-abs(z.x)*.016);
   add+=vec3(1.,.86,.54)*hit*(star*.62+.72*exp(-d*.048));
   c+=add*(1.-c*.75);
   gl_FragColor=vec4(c,1.);
 }`
 const sparkVert=`attribute vec4 point;
 attribute vec2 meta;
 uniform vec4 view;
 uniform float scale;
 varying vec3 particle;
 void main(){
   particle=vec3(meta,point.w);
   gl_Position=vec4(((point.xy-view.xy)/view.zw-.5)*vec2(2.,-2.),0.,1.);
   gl_PointSize=point.z*scale;
 }`
 const sparkFrag=`precision mediump float;
 varying vec3 particle;
 void main(){
   vec2 q=gl_PointCoord*2.-1.;
   float t=particle.x, kind=particle.y;
   float C=cos(t),S=sin(t);
   q=mat2(C,S,-S,C)*q;
   float r=length(q),alpha=0.;
   vec3 col=vec3(1.,.84,.55);
   if(kind<.5){
     float a=exp(-abs(q.x)*32.-abs(q.y)*3.5)+exp(-abs(q.y)*32.-abs(q.x)*3.5);
     alpha=(a+exp(-r*6.8))*(1.-smoothstep(.72,1.,r));
     col=mix(col,vec3(1.,.99,.93),alpha);
   }else if(kind<1.5){
     alpha=exp(-r*r*4.5)+.16*(1.-smoothstep(.01,.18,abs(r-.68)));
   }else{
     q.x/= .31+.27*abs(sin(1.63*t));
     q.y+=.15*q.x*q.x;
     q.x+=.11*sin(3.*q.y+t);
     float petal=length(vec2(q.x*(1.+.33*q.y),q.y+.21*exp(-q.x*q.x*17.)));
     alpha=1.-smoothstep(.69,.94,petal);
     col=mix(vec3(.96,.47,.64),vec3(1.,.947,.855),smoothstep(-.67,.56,q.x+.22*q.y));
     col+=vec3(.12,.07,.05)*exp(-abs(q.x)*14.);
   }
   gl_FragColor=vec4(col,alpha*particle.z);
 }`

 function mount(img,id,photo){
   const cv=document.createElement('canvas'),day=id.startsWith('绵'),tall=id.endsWith('竖')
   const o={...poses[id],w:tall?611:1086,h:tall?1086:612}
   const gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:true})
   if(!gl)return
   cv.className='mirror-film';cv.dataset.plate=id;cv.dataset.engine='webgl'
   cv.setAttribute('aria-hidden','true')
   cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:block;'
   const rig=skeleton(o),jewels=o.gems.map(rig.follow)
   function program(v,f){
     const pr=gl.createProgram()
     for(const [type,code] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
       const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s)
       if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
       gl.attachShader(pr,s);gl.deleteShader(s)
     }
     gl.linkProgram(pr)
     if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr))
     const un={}
     return {pr,u:n=>un[n]??=gl.getUniformLocation(pr,n)}
   }
   const mesh=program(vert,frag),stars=program(sparkVert,sparkFrag),T=gl.TEXTURE_2D
   const texture=gl.createTexture();gl.bindTexture(T,texture)
   gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,photo)
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(T,k,gl.CLAMP_TO_EDGE)
   for(const k of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(T,k,gl.LINEAR)
   const vertices=gl.createBuffer(),indices=gl.createBuffer(),points=gl.createBuffer()
   const nx=Math.ceil(o.w/5),ny=Math.ceil(o.h/5),v=new Float32Array((nx+1)*(ny+1)*10),ix=[]
   for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
     const x=o.w*i/nx,y=o.h*j/ny,a=j*(nx+1)+i,b=a+nx+1
     v.set([x,y,...rig.skin(x,y)],a*10)
     if(i<nx&&j<ny)ix.push(a,b,a+1,b,b+1,a+1)
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,vertices);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW)
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW)
   function attrs(m,buf,stride,fields){
     gl.useProgram(m.pr);gl.bindBuffer(gl.ARRAY_BUFFER,buf)
     let pos=0
     for(const [name,n] of Object.entries(fields)){
       const a=gl.getAttribLocation(m.pr,name)
       gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,n,gl.FLOAT,false,stride*4,pos*4)
       pos+=n
     }
   }
   gl.useProgram(mesh.pr)
   const U=mesh.u
   gl.uniform2f(U('size'),o.w,o.h);gl.uniform2fv(U('touch'),o.touch);gl.uniform2fv(U('light'),o.light)
   gl.uniform1f(U('day'),+day);gl.uniform1f(U('handAngle'),o.angle)
   gl.uniform4fv(U('eyes[0]'),o.eyes.flatMap(([x,y,w,h])=>[x*o.w/photo.width,y*o.h/photo.height,w*.65,h*.65]))
   gl.uniform4fv(U('angles'),o.eyes.map(a=>a[4]))
   const target=[0,0],look=[0,0],view=[0,0,o.w,o.h]
   function resize(){
     const {width:w,height:h}=img.getBoundingClientRect()
     if(!w||!h)return
     const d=min(devicePixelRatio||1,1.9,Math.sqrt(1760000/(w*h)))
     cv.width=Math.round(w*d);cv.height=Math.round(h*d)
     gl.viewport(0,0,cv.width,cv.height)
     const scale=max(w/photo.width,h/photo.height)
     const [x,y]=getComputedStyle(img).objectPosition.split(' ').map(k=>parseFloat(k)/100)
     view[2]=w/scale*o.w/photo.width;view[3]=h/scale*o.h/photo.height
     view[0]=(o.w-view[2])*x;view[1]=(o.h-view[3])*y
   }
   function move(e){
     target[0]=2*e.clientX/innerWidth-1;target[1]=2*e.clientY/innerHeight-1
   }
   const ro=new ResizeObserver(()=>{resize();if(!document.hidden&&!done){cancelAnimationFrame(raf);mirrorFrame(performance.now())}})
   let raf=0,start=null,done=false
   function dust(t,X,Y,hit,wave){
     const list=[]
     jewels.forEach((at,i)=>list.push(...at(),35+i%3*12,.17+.8*Math.pow(.5+.5*sin(t*2.56+i*7),4),.35*sin(t+i),0))
     for(let i=0;i<86;i++){
       const f=(t*(.024+.009*(i%5))+i*.618034)%1,spin=i*21.5+t*(.84+.12*(i%4))
       let kind=day&&i%4===0?2:i%3===1?0:1,x=o.w*((i*.41421356+.17)%1)+29*sin(5*f+i)+f*(kind===2?-93:8),y=o.h*(kind===2?f:1-f)
       const a=sin(PI*f)*(.54+.41*sin(spin))
       const safe= min(1,...[o.face,o.head].map(([a,b,r,s])=>ease(.56,1,hypot((x-a)/r,(y-b)/s))))
       list.push(x,y,kind===2?12+12*(i%5)/4:kind===1?8+(i%6)*4:22,a*safe*(kind===1?.36:.93),spin,kind)
     }
     for(let i=0;i<19;i++){
       const a=i*2.4+wave*.35,r=(34+(i%6)*17)*wave
       list.push(X+cos(a)*r*.81,Y+sin(a)*r,10+i%4*4,sin(wave*PI)*.91,a,i%2)
     }
     list.push(X,Y,132,.68*hit,.2*sin(t*1.3),0)
     attrs(stars,points,6,{point:4,meta:2})
     gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(list),gl.DYNAMIC_DRAW)
     gl.uniform4fv(stars.u('view'),view);gl.uniform1f(stars.u('scale'),cv.width/view[2])
     gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
     gl.drawArrays(gl.POINTS,0,list.length/6);gl.disable(gl.BLEND)
   }
   function mirrorFrame(ms){
     if(done||!img.isConnected||document.hidden)return
     start??=ms
     const t=max(0,(ms-start)/1000),u=t%5.8
     const lift=(1-ease(.15,1.39,u))+ease(3.52,5.24,u),hit=Math.exp(-((u-1.59)**2)/.29)+.23*(1-lift)
     const wave=ease(1.24,3.37,u)
     for(let k=0;k<2;k++)look[k]+=(target[k]-look[k])*.105
     const [x,y]=rig.update(t,hit,lift,look)
     attrs(mesh,vertices,10,{xy:2,joints:4,weights:4})
     gl.uniform3fv(U('bones[0]'),rig.transforms());gl.uniform4fv(U('view'),view)
     gl.uniform1f(U('t'),t);gl.uniform1f(U('hit'),hit);gl.uniform1f(U('lift'),lift);gl.uniform1f(U('wave'),wave)
     gl.uniform2f(U('blink'),blink(t,4.69,2.11,.266),blink(t,5.41,.64,.383))
     gl.uniform2f(U('gaze'),look[0]+.43*sin(t*2.3),look[1]+.41*sin(t*1.96))
     gl.drawElements(gl.TRIANGLES,ix.length,gl.UNSIGNED_SHORT,0)
     dust(t,x,y,hit,wave)
     raf=requestAnimationFrame(mirrorFrame)
   }
   function visible(){cancelAnimationFrame(raf);if(!document.hidden)raf=requestAnimationFrame(mirrorFrame)}
   function stop(){
     if(done)return
     done=true;cancelAnimationFrame(raf);ro.disconnect();cv.remove()
     window.removeEventListener('pointermove',move)
     document.removeEventListener('visibilitychange',visible)
     for(const b of [points,indices,vertices])gl.deleteBuffer(b)
     gl.deleteTexture(texture);gl.deleteProgram(mesh.pr);gl.deleteProgram(stars.pr)
     gl.getExtension('WEBGL_lose_context')?.loseContext()
   }
   resize();ro.observe(img)
   window.addEventListener('pointermove',move,{passive:true})
   document.addEventListener('visibilitychange',visible)
   cv.addEventListener('webglcontextlost',stop,{once:true})
   if(!document.hidden)mirrorFrame(performance.now())
   img.parentNode.append(cv)
   return stop
 }
 let unwatch
 function watch(main){
   unwatch?.()
   let active=null,current='',dispose,rev=0
   function detach(){
     rev++;dispose?.();dispose=null;current=''
   }
   function sync(){
     const img=main.querySelector('.landing.opening picture img')
     if(active!==img){
       active?.removeEventListener('load',sync);detach();active=img
       active?.addEventListener('load',sync)
     }
     if(!img||document.body.classList.contains('still')||(typeof still==='boolean'&&still)){detach();return}
     if(!img.complete||!img.naturalWidth)return
     const id=decodeURIComponent(img.currentSrc||img.src).match(/(夜离|绵绵)(横|竖)\.webp/)?.[0].slice(0,-5)
     if(!poses[id]||current===id)return
     detach();current=id
     const serial=rev
     load(id).then(photo=>{
       if(serial!==rev||!img.isConnected)return
       dispose=mount(img,id,photo)
     }).catch(e=>{if(serial===rev)detach();console.warn('镜面动画不可用',e)})
   }
   const obs=new MutationObserver(sync)
   obs.observe(main,{childList:true})
   obs.observe(document.body,{attributes:true,attributeFilter:['class']})
   window.addEventListener('resize',sync);window.addEventListener('pagehide',detach);window.addEventListener('pageshow',sync)
   unwatch=()=>{obs.disconnect();detach();active?.removeEventListener('load',sync)
     window.removeEventListener('resize',sync);window.removeEventListener('pagehide',detach);window.removeEventListener('pageshow',sync)}
   sync();return unwatch
 }
 return {watch,plate}
})()

