'use strict'
// The video and its WebGL lighting live underneath the isolated room.
// They survive a wardrobe render without touching the character canvases.
window.studioLight=(()=>{
 const base=new URL('.',document.currentScript.src)
 const css=`
 .studio-film{position:fixed;inset:0;background:#11132b;isolation:isolate;pointer-events:none;overflow:hidden;opacity:0;transition:opacity .42s ease;user-select:none}
 .studio-film video,.studio-film canvas{display:block;position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
 .studio-film video{object-fit:cover;object-position:27% center}
 .studio-film[data-sky="day"] video{object-position:47% center}
 .studio-film.playing{opacity:1}
 .studio-film.playing+main.room::before{opacity:0;transition:opacity .42s ease}
 `
 const plane=`#version 300 es
 void main(){
   gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
 }`
 const common=`
 precision highp float;
 uniform vec4 screen;  // width, height, render pixels per CSS pixel, daylight
 uniform vec4 clock;   // scene time, film phase, last choice age, mirror enabled
 uniform vec4 box;     // fitted pet canvas, excluding letterbox
 uniform vec4 dais;    // ellipse center and radii, CSS pixels
 float sq(float x){return x*x;}
 float rand(float k){return fract(sin(k*32.713+2.437)*13758.61);}
 `
 const glass=`#version 300 es
 ${common}
 uniform sampler2D pet;
 uniform float contact;
 out vec4 frag;
 vec4 mirror(vec2 q){
   if(q.x<.0||q.x>1.||q.y<.0||q.y>1.)return vec4(0);
   return texture(pet,q);
 }
 void main(){
   vec2 p=vec2(gl_FragCoord.x/screen.z,screen.y-gl_FragCoord.y/screen.z);
   vec2 f=(p-box.xy)/box.zw;
   if(f.y<.64||f.y>1.27||abs(f.x-.5)>.72){frag=vec4(0);return;}
   float t=clock.x,a=clock.y,day=screen.w;
   vec2 q=p-dais.xy;q.y+=.015*q.x;
   vec2 uv=q/dais.zw;
   float radius=length(uv);
   float distanceDown=f.y-contact;
   float wave=sin(.074*q.x+1.19*t+sin(q.y*.31-t))*.37+
       sin(.027*q.x-.51*q.y-2.25*t)*.35+sin(.073*q.x+.71*q.y+3.1*t)*.28;
   // The normals used for the floor highlights also displace the mirrored
   // paw and shoe samples. No pixels are drawn over the animal itself.
   vec3 N=normalize(vec3(.12*wave,1.,.08*cos(.28*q.y-.082*q.x+2.19*t)));
   vec3 eye=normalize(vec3(.36*uv.x,.29,1.));
   vec3 scatter=refract(-eye,N,.7502);
   vec3 ray=reflect(-eye,N);
   float fresnel=.045+.955*pow(1.-clamp(dot(eye,N),0.,1.),5.);
   float shift=(scatter.x+.7502*eye.x)*.18;
   vec4 shade=vec4(0);
   if(clock.w>.5&&distanceDown>0.&&distanceDown<.21){
     vec2 st=vec2(f.x+shift*smoothstep(.0,.12,distanceDown),contact-1.46*distanceDown+.009*wave);
     vec2 blur=vec2(.002+.071*distanceDown,.006+.066*distanceDown);
     vec4 mirrored=mirror(st)*.32+mirror(st+blur)*.17+mirror(st-blur)*.17+
               mirror(st+blur*vec2(-1.85,0.))*.17+mirror(st+blur*vec2(1.85,0.))*.17;
     float fade=(1.-smoothstep(.0,.175,distanceDown))*(.325+.34*fresnel);
     shade=mirrored*fade;
   }
   vec3 gold=mix(vec3(.87,.77,.56),vec3(1.,.74,.53),day);
   vec3 ice=mix(vec3(.31,.63,1.),vec3(.98,.68,.86),day);
   float theta=atan(uv.y,uv.x);
   float run=cos(theta-1.7*t+.4*sin(a*3.));
   float flash=pow(max(run,0.),21.)+.52*pow(max(0.,-run),36.);
   float edge=abs(radius-1.)*dais.w;
   vec3 gain=gold*(exp(-edge*.37)*.46+exp(-edge*.116)*.17)*flash;
   vec2 hot=vec2(cos(1.7*t-.4*sin(3.*a)),sin(1.7*t-.4*sin(3.*a)));
   vec2 delta=abs(q-dais.zw*hot);
   gain+=gold*(.48*exp(-delta.x*.061-delta.y*.91)+.33*exp(-delta.x*.8-delta.y*.29));
   float grain=sin(.106*q.x-.11*q.y+ray.z*7.+1.8*t+wave*2.5);
   float glints=pow(max(0.,grain),5.)*pow(.58+.42*sin(.131*q.x+.47*q.y+wave*3.2+t),3.);
   float v=exp(-sq((f.y-contact-.031)/.039))*exp(-sq(uv.x*.975));
   gain+=ice*v*(.123+.36*fresnel)*glints;
   float travel=clock.z;
   if(travel<2.){
     float shell=(radius-(.63+.77*travel));
     gain+=mix(gold,ice,.5)*exp(-sq(shell*9.))*.255*(1.-smoothstep(.1,1.56,travel));
   }
   // Premultiplied glow and translucent reflected silhouettes.
   gain*=smoothstep(.64,.76,f.y)*(1.-smoothstep(1.08,1.22,f.y));
   frag=shade+vec4(gain,.28*max(gain.r,max(gain.g,gain.b)));
 }`
 const floaters=`#version 300 es
 ${common}
 out vec4 scatter;
 out vec3 warmth;
 void main(){
   float id=float(gl_VertexID),h=rand(id+3.78),k=rand(id+5.19);
   float t=clock.x,day=screen.w;
   float z=rand(id+44.);
   float fraction=fract(rand(id+11.)+t*(.024+.057*k));
   float pause=smoothstep(.0,.16,fraction)*(1.-smoothstep(.79,1.,fraction));
   float waver=t*(.38+.4*h)+38.21*k;
   float size=.73+2.55*z*z;
   size*=1.+.22*day;
   float lens=smoothstep(.72,.995,z);
   vec2 p=vec2(h*screen.x,screen.y*(1.08-fraction*1.22));
   p.x+=(sin(waver)+.46*sin(t*.57+6.28*h))*screen.x*(.014+.029*z);
   p.y+=sin(.77*waver)*11.;
   float star=step(.832,rand(id+9.5))*(1.-lens);
   float energy=.31+.69*pow(.5+.5*sin(t*(1.22+1.4*h)+k*36.),2.);
   // A few motes lift off the rim only when a new look is chosen.
   if(id<19.){
      float age=clock.z*(.4+k*.29);
      pause=smoothstep(0.,.09,age)*(1.-smoothstep(.18,1.,age));
      float theta=6.28318*h+.63*age;
      p=dais.xy+dais.zw*vec2(cos(theta),sin(theta))*(.92+.14*age);
      p.y-=age*(.13+.26*k)*box.w;
      energy=1.-age*.52;size=1.+1.38*k;lens=0.;
      if(pause<.001)energy=0.;
   }else{
      float inCenter=length((p-box.xy)/box.zw-vec2(.5,.42));
      pause*=.31+.69*smoothstep(.13,.47,inCenter);
   }
   // The daylight motes catch a warm edge against the bright sky.
   warmth=mix(vec3(.58,.8,1.),vec3(1.,.74,.33),step(.44,k));
   warmth=mix(warmth,mix(vec3(1.,.63,.14),vec3(1.,.34,.265),step(.8,h)),day);
   scatter=vec4(energy*pause,star,lens,day);
   gl_PointSize=screen.z*min(60.,10.6*size+20.*lens+star*10.);
   gl_Position=vec4(2.*p.x/screen.x-1.,1.-2.*p.y/screen.y,0.,1.);
 }`
 const dust=`#version 300 es
 precision highp float;
 in vec4 scatter;in vec3 warmth;
 out vec4 frag;
 void main(){
   vec2 p=abs(gl_PointCoord*2.-1.);
   float r=dot(p,p);
   float b=scatter.z;
   float shine=exp(-min(p.x,p.y)*48.-max(p.x,p.y)*4.3)*scatter.y;
   float core=exp(-r*63.)*(1.-b)+shine*.78;
   // A soft, uneven rim on out-of-focus motes, brighter on the lit side.
   float soft=exp(-r*5.3)*(.25+.12*b)+.122*b*exp(-abs(r-.28)*17.)*(1.27-gl_PointCoord.y);
   float e=scatter.x*(1.09+.25*scatter.w);
   float alpha=(core+soft*.68)*e;
   vec3 light=(warmth*soft+mix(warmth,vec3(1.),.69)*core)*e;
   frag=vec4(light,alpha*(.58+.22*scatter.w));
 }`
 function optics(canvas){
   const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,preserveDrawingBuffer:true,powerPreference:'low-power'})
   if(!gl)return null
   let programs,skin,needsUpload=true,lastUpload=-1,blocked=false
   function link(v,f){
     const program=gl.createProgram()
     for(const [type,text] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
       const sh=gl.createShader(type)
       gl.shaderSource(sh,text);gl.compileShader(sh)
       if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
       gl.attachShader(program,sh);gl.deleteShader(sh)
     }
     gl.linkProgram(program)
     if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
     const uniforms={}
     for(const k of ['screen','clock','box','dais','contact'])uniforms[k]=gl.getUniformLocation(program,k)
     return {program,...uniforms}
   }
   function init(){
     programs=[link(plane,glass),link(floaters,dust)]
     skin=gl.createTexture()
     gl.bindTexture(gl.TEXTURE_2D,skin)
     for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
     for(const k of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR)
     gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
     gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
     needsUpload=true
   }
   init()
   canvas.addEventListener('webglcontextlost',e=>e.preventDefault())
   canvas.addEventListener('webglcontextrestored',init)
   const resize=(w,h,d)=>{
     canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
     gl.viewport(0,0,canvas.width,canvas.height)
   }
   function draw(layout,now,phase,age){
     if(gl.isContextLost())return
     const {w,h,d,day,box,dais,actor,cat}=layout
     if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d))resize(w,h,d)
     const reflect=!!actor&&!blocked
     if(reflect&&(needsUpload||now-lastUpload>.049)){
       lastUpload=now;needsUpload=false
       try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,actor)}
       catch{blocked=true}
     }
     gl.clear(gl.COLOR_BUFFER_BIT)
     for(const u of programs){
       gl.useProgram(u.program)
       gl.uniform4f(u.screen,w,h,d,+day)
       gl.uniform4f(u.clock,now,phase,age,+reflect)
       gl.uniform4fv(u.box,box);gl.uniform4fv(u.dais,dais)
       if(u===programs[0]){
         const turn=Number(actor?.parentElement?.querySelector('.pet-motion')?.dataset.bearing)||0
         gl.uniform1f(u.contact,cat?.911-.0068*turn:.900)
         gl.drawArrays(gl.TRIANGLES,0,3)
       }else gl.drawArrays(gl.POINTS,0,19+Math.round(Math.max(86,Math.min(232,w*h/6170))))
     }
   }
   return {draw,refresh(){needsUpload=true}}
 }

 function watch(root){
   const style=document.createElement('style')
   style.textContent=css;document.head.append(style)
   const wall=document.createElement('div'),film=document.createElement('video'),shine=document.createElement('canvas')
   wall.className='studio-film';wall.setAttribute('aria-hidden','true')
   film.defaultMuted=film.muted=true;film.playsInline=true
   film.loop=true;film.preload='auto';film.autoplay=true
   film.disablePictureInPicture=true;film.disableRemotePlayback=true
   film.setAttribute('muted','');film.setAttribute('playsinline','')
   wall.append(film,shine)
   let fx,layout,dirty=true,active=false,mode='',last=0,frame=0,elapsed=0,changed=-3,key=''
   let stage,actor,day,cat,hero,playRequested=false
   const resize=new ResizeObserver(()=>{dirty=true})
   function measure(){
     const w=wall.clientWidth,h=wall.clientHeight
     if(!stage?.isConnected||!w||!h)return false
     const d=Math.min(devicePixelRatio||1,2,Math.sqrt(1550000/(w*h)))
     const rect=(actor||stage).getBoundingClientRect()
     const b=hero?portraitFit.box(cat?5:0):{w:rect.width,h:rect.height}
     const z=Math.min(rect.width/b.w,rect.height/b.h)
     const box=[rect.x+(rect.width-z*b.w)*.5,rect.y+(rect.height-z*b.h)*.5,b.w*z,b.h*z]
     const dais=hero?[box[0]+((cat?704:796)-b.x)*z,box[1]+((cat?754:722)-b.y)*z,(cat?487:447)*z,58*z]:
       [box[0]+box[2]*.5,box[1]+box[3]*.899,box[2]*.406,box[3]*.057]
     layout={w,h,d,day,box,dais,cat,actor:hero?actor:null}
     dirty=false
     return true
   }
   function tick(ms){
     frame=0
     if(!active||document.hidden||!fx)return
     if(ms-last>=30){
       elapsed+=last?Math.min(.096,(ms-last)/1000):0;last=ms
       if(!dirty||measure())fx.draw(layout,elapsed,film.currentTime*Math.PI/8,elapsed-changed)
     }
     frame=requestAnimationFrame(tick)
   }
   function pause(){
     if(frame)cancelAnimationFrame(frame)
     frame=0;last=0;playRequested=false
     film.pause()
   }
   function resume(){
     if(!active||document.hidden)return
     if(film.paused&&!playRequested){
        playRequested=true
        film.play().catch(()=>{}).finally(()=>{playRequested=false})
     }
     if(fx&&!frame)frame=requestAnimationFrame(tick)
   }
   function ready(){
     if(!active||film.readyState<2||film.paused)return
     wall.classList.add('playing')
   }
   film.addEventListener('playing',ready)
   film.addEventListener('timeupdate',ready)
   film.addEventListener('error',()=>{wall.classList.remove('playing')})
   function stop(){
     if(!active)return
     active=false;pause();resize.disconnect()
     wall.classList.remove('playing');wall.remove()
     stage=actor=layout=null;key=''
   }
   function sync(){
     const next=root.querySelector('.studio .stage')
     if(!next||!root.classList.contains('room')||still){stop();return}
     const state=current()
     day=root.dataset.light==='day';cat=state.p===5;hero=cat||state.p===0
     if(!active){
       active=true
       root.before(wall)
       if(fx===undefined){
         try{fx=optics(shine)}catch(e){fx=null;console.warn('保留视频背景',e.message)}
         wall.dataset.render=fx?'webgl2':'video'
       }
     }
     const nextMode=day?'day':'night'
     if(mode!==nextMode){
       pause();wall.classList.remove('playing')
       wall.dataset.sky=mode=nextMode
       film.src=new URL(day?'樱庭.mp4':'月海.mp4',base).href
     }
     const stamp=[state.p,state.bathed,state.cut,state.tone,state.volume,state.length,state.cloth,state.gem,state.hat,state.shoe].join('/')
     if(key&&key!==stamp)changed=elapsed
     key=stamp;stage=next;actor=stage.querySelector('.pet-skin')
     dirty=true;fx?.refresh()
     resize.disconnect();resize.observe(wall);resize.observe(stage)
     resume()
   }
   new MutationObserver(sync).observe(root,{childList:true})
   root.addEventListener('scroll',()=>{dirty=true},{passive:true})
   root.addEventListener('pointerdown',resume,{passive:true})
   document.addEventListener('visibilitychange',()=>document.hidden?pause():resume())
   window.addEventListener('pagehide',pause)
   window.addEventListener('pageshow',resume)
   sync()
 }
 return {watch}
})()
