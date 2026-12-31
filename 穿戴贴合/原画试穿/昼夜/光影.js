'use strict'
window.atelierPlates=[]
window.liveCards=(()=>{
 const faces={"10":[851,194,922,164,918,234,1672,941],"11":[946,219,999,246,946,294,1672,941],"12":[906,172,970,203,914,252,1672,941],"13":[820,215,891,177,901,253,1672,941],"14":[768,257,846,218,847,318,1672,941],"15":[817,284,894,251,886,343,1672,941],"16":[887,196,954,227,891,286,1672,941],"17":[796,280,872,243,871,330,1672,941],"18":[872,206,934,235,874,290,1672,941],"19":[870,232,941,201,938,284,1672,941],"00":[791,175,844,146,855,207,1672,941],"p00":[221,126,266,101,276,152,543,724],"01":[839,185,882,156,896,208,1672,941],"p01":[272,135,306,110,317,154,543,724],"02":[893,136,924,122,940,162,1672,941],"p02":[287,83,315,71,328,106,543,724],"03":[948,175,998,208,948,248,1672,941],"p03":[327,126,369,153,327,186,543,724],"04":[813,188,862,160,878,218,1672,941],"p04":[243,129,284,105,296,154,543,724],"05":[869,232,923,202,922,264,1672,941],"p05":[307,167,351,142,346,191,543,724],"06":[850,260,919,246,894,322,1672,941],"p06":[282,196,343,183,320,249,543,724],"07":[858,215,916,199,909,265,1672,941],"p07":[312,156,366,142,359,203,543,724],"08":[886,207,946,176,957,250,1672,941],"p08":[334,152,390,125,399,193,537,718],"09":[824,217,879,177,901,253,1672,941],"p09":[279,175,331,138,350,208,537,718],"p10":[301,139,363,112,361,174,537,718],"p11":[341,164,390,189,339,235,537,718],"p12":[334,136,392,165,342,210,537,718],"p13":[251,172,315,138,324,206,537,718],"p14":[497,378,619,317,620,477,1086,1448],"p15":[263,215,334,184,328,269,537,718],"p16":[323,158,386,187,326,243,537,718],"p17":[229,223,297,189,297,268,537,718],"p18":[290,152,347,180,290,231,537,718],"p19":[303,183,366,155,363,231,537,718]}
 const url=new URL('.',document.currentScript.src)
 const load=relative=>new Promise((resolve,reject)=>{
   const part=document.createElement('script')
   part.src=new URL(relative+'?v=gesture-1231a',url)
   part.onload=()=>{part.remove();resolve()}
   part.onerror=()=>{part.remove();reject(Error('未找到 '+relative))}
   document.head.append(part)
 })
 let library
 function loadRig(){
   if(!library)library=Promise.all([
     load('人物骨架.js'),load('../../../portrait/几何/canonical.js'),
     load('../../../portrait/表演/标定/各卡.js'),
     load('../../../portrait/表演/声形/口型.js')
   ]).catch(e=>{library=null;throw e})
   return library
 }
 const {sin,cos}=Math,clamp=v=>Math.min(1,Math.max(0,v))
 const cache=new Map()
 function sprite(style){
   if(cache.has(style))return cache.get(style)
   const c=canvas(64,64),g=brush(c)
   c.width=c.height=64
   const tint=style==='snow'?'#def5ff':style==='sea'?'#9ad7ff':'#ffe3ad'
   if(style==='petal'){
     g.fillStyle='#ffd8de';g.beginPath();g.moveTo(1,32);g.bezierCurveTo(17,8,60,6,62,25);g.bezierCurveTo(61,51,22,53,1,32);g.fill()
   }else{
     const fill=g.createRadialGradient(32,32,0,32,32,32)
     fill.addColorStop(0,'#fff');fill.addColorStop(.22,tint);fill.addColorStop(1,tint+'00')
     g.fillStyle=fill;g.fillRect(0,0,64,64)
   }
   cache.set(style,c);return c
 }
 const tones=['petal','pollen','fire','candle','petal','sunset','fire','snow','petal','pollen','fire','candle','sun','sun','sea','sea','snow','snow','sea','sea']
 function aura(g,i,t){
   const w=g.canvas.width,h=g.canvas.height,style=tones[i],tile=sprite(style)
   const snow=style==='snow',rose=style==='petal'
   g.clearRect(0,0,w,h)
   const [l,a,r,b,,,W,H]=faces[g.canvas.dataset.card]
   const cx=(l+r)/2/W,cy=(a+b)/2/H,d=Math.hypot(l-r,a-b)
   for(let j=0;j<(snow?48:rose?18:25);j++){
     const depth=((j*31)%47)/47,phase=j*4.683
     const u=((j*.618+t*.005+sin(phase+t*.45)*(.02+.039*depth))%1+1)%1
     const v=(((j*.883+t*(.019+.044*depth)*(snow||rose?1:-.6)+.015*sin(t*.89+j))%1)+1)%1
     const away=clamp((Math.hypot((u-cx)*W,(v-cy)*H)/d-2.12)*1.46)
     if(!away)continue
     const size=(1.6+depth*depth*(rose?11:snow?9:6))*h/900
     g.globalAlpha=(.35+.19*sin(t*1.54+phase))*clamp(Math.min(v,1-v)*9)*away
     if(rose){g.save();g.translate(u*w,v*h);g.rotate(.77*t+j);g.scale(1,.77+.18*cos(2*t+j));g.drawImage(tile,-size,-size,2*size,2*size);g.restore()}
     else g.drawImage(tile,w*u-size,h*v-size,size*2,size*2)
   }
   g.globalAlpha=1
 }
 // On devices without WebGL, leave the painting intact rather than duplicating
 // the entire actor. Only the separate atmospheric particles move.
 function fallback(el){
   return {bind(img){
     el.width=img.width;el.height=img.height
     brush(el).drawImage(img,0,0)
   },draw(){}}
 }
 const sources=new Map()
 const study=true
 function pull(i){
  if(i>=20)return Promise.resolve({src:data.landscapes[i]})
  if(study&&i===7){
    if(!sources.has(i))sources.set(i,Promise.all([
      load('../../../portrait/夜离/雪夜.js'),
      load('../../../portrait/表演/标定/雪夜.js')
    ]).then(()=>{
      faces['07']=faces.p07=window.snowCard.face
      return window.snowCard
    }).catch(e=>{sources.delete(i);throw e}))
    return sources.get(i)
  }
  if(!sources.has(i))sources.set(i,new Promise((ok,no)=>{
    const node=document.createElement('script')
    node.src=new URL('原画/'+String(i).padStart(2,'0')+'.js',url)
    node.onload=()=>{node.remove();ok(atelierPlates[i])}
    node.onerror=()=>{sources.delete(i);no(Error('卡面加载失败'))}
    document.head.append(node)
  }))
  return sources.get(i)
 }
 const decode=async s=>{const img=new Image();img.src=s;await img.decode();return img}
 const media=matchMedia('(orientation: portrait)')
 let el,light,gl,canvas2,stamp=0,raf=0,id=-1,target,clock=0,px=0,py=0,last=null,motor,lastLight=0
 let src='',wave=''
 function speaking(){
   if(voice.paused||voice.ended||voice.readyState<2)return 0
   const track=window.PetViseme?.sample(voice.src,voice.currentTime)
   if(track)return track
   if(src!==voice.src){src=voice.src;wave=atob(window.voiceRhythm?.[decodeURIComponent(src.split('/').pop())]||'')}
   const q=voice.currentTime*25,j=Math.floor(q)
   return ((wave.charCodeAt(j)||0)*(1-(q-j))+(wave.charCodeAt(j+1)||0)*(q-j))/255
 }
 function run(ms){
   raf=0
   if(!target?.isConnected||document.hidden||still||el.hidden)return
   const dt=last===null?0:Math.min(.075,Math.max(0,(ms-last)/1000))
   last=ms;clock+=dt
   if(motor)gl.draw(motor.step(dt,px,py,speaking()))
   if(clock-lastLight>=.031){aura(canvas2,id,clock);lastLight=clock}
   raf=requestAnimationFrame(run)
 }
 function makeRenderer(){
   el=canvas()
   try{gl=window.PET_HEAD&&window.PortraitStage?.renderer(el)}catch(e){console.warn('三维绘制失败',e);gl=null}
   if(!gl){
     el=canvas();gl=fallback(el);el.dataset.engine='canvas'
   }else{
     el.dataset.engine='webgl'
     el.addEventListener('webglcontextlost',e=>{
       e.preventDefault();e.target.hidden=true;cancelAnimationFrame(raf);raf=0
     })
     el.addEventListener('webglcontextrestored',()=>{el=null;gl=null;mount()})
   }
   el.className='centerpiece living'
 }
 async function mount(){
   const host=main.querySelector('.vista'),token=++stamp
   cancelAnimationFrame(raf);raf=0;last=null;target=null
   if(!host||still){id=-1;motor=null;px=py=0;return}
   const i=+host.dataset.art,cloth=host.dataset.cloth??'-1',portrait=i<20&&media.matches&&!host.hasAttribute('data-wide'),key=(portrait?'p':'')+String(i).padStart(2,'0')
   if(i>=20&&window.storyExtras?.[i]){
     faces[key]=window.storyExtras[i].face
     tones[i]=window.storyExtras[i].tone||'fire'
   }
   if(!faces[key])return
   // Moving from the introduction into the scene must not flash a still frame.
   if(id===i&&el?.dataset.card===key&&el.dataset.cloth===cloth&&!el.hidden&&gl){
     host.append(el,light);target=host
     if(main.classList.contains('story'))motor?.wake()
     if(!document.hidden)raf=requestAnimationFrame(run)
     return
   }
   try{
     const [plate]=await Promise.all([pull(i),loadRig().catch(e=>console.warn(e))])
     const parts=plate.face?window.portraitSnow:null
     const [im,mask,expression]=await Promise.all([
       decode(+cloth>=0&&window.DressArt?.url(i,+cloth,portrait)||(plate.face||!portrait?plate.src:art[i])),decode(parts?.matte||plate[key]||window.extraMattes?.[key]),
       parts?.expression?decode(parts.expression):[1,5].includes(i)&&window.awakeEyes?decode(window.awakeEyes):null
     ])
     if(token!==stamp||!host.isConnected)return
     if(!el)makeRenderer()
     if(!light){light=canvas();light.className='centerpiece motes';canvas2=brush(light)}
     if(id!==i){clock=0;px=py=0;motor=null}
     if(el.dataset.engine==='webgl')motor??=PortraitStage.motor(i)
     else motor=null
     if(main.classList.contains('story'))motor?.wake()
     el.dataset.cloth=cloth
     gl.bind(im,mask,faces[key],i,plate.hand,parts?.marks||window.portraitPoints?.[key],expression)
     light.width=Math.min(1060,im.width);light.height=Math.round(light.width*im.height/im.width)
     light.dataset.card=el.dataset.card=key
     if(motor)gl.draw(motor.step(0,px,py,speaking()))
     aura(canvas2,i,clock);lastLight=clock
     host.querySelectorAll('.living,.motes').forEach(node=>node.remove())
     host.append(el,light);target=host;id=i
     if(!document.hidden)raf=requestAnimationFrame(run)
   }catch(e){console.warn('保留原画',e)}
 }
 function watch(){
   new MutationObserver(mount).observe(main,{childList:true})
   media.addEventListener('change',mount)
   document.addEventListener('visibilitychange',()=>{
     cancelAnimationFrame(raf);raf=0;last=null
     if(!document.hidden&&target?.isConnected&&!still)raf=requestAnimationFrame(run)
   })
   function point(e){
     if(!target||dialog.open)return
     px=2*e.clientX/innerWidth-1;py=2*e.clientY/innerHeight-1
   }
   function touchZone(e){
     if(!study||!motor||id!==7||!target||dialog.open||!e.target.closest('.storyStart')||e.target.closest('button,a'))return ''
     const r=el.getBoundingClientRect(),z=Math.max(r.width/el.width,r.height/el.height)
     if(e.clientY<r.top||e.clientY>=r.bottom)return ''
     const [left,top]=getComputedStyle(el).objectPosition.split(' ').map(p=>parseFloat(p)/100)
     const x=(e.clientX-r.x-(r.width-el.width*z)*left)/z
     const y=(e.clientY-r.y-(r.height-el.height*z)*top)/z
     if(Math.hypot((x-368)/298,(y-733)/235)<1)return 'palm'
     if(Math.hypot((x-883)/303,(y-273)/328)<1)return 'face'
     return ''
   }
   // During the new portrait review, touch the cheek or palm as many
   // times as desired before pressing Start. Story choices are unchanged.
   document.addEventListener('click',e=>{
     if(touchZone(e))e.stopPropagation()
   },true)
   document.addEventListener('pointermove',point,{passive:true})
   document.addEventListener('pointerdown',e=>{
     if(!target||dialog.open||e.target.closest('button,input,dialog,a'))return
     const zone=touchZone(e)
     point(e);motor?.cue(zone==='palm'?1.2:1,zone)
   },{passive:true})
   function release(){px=py=0}
   document.addEventListener('pointerout',e=>{if(!e.relatedTarget)release()},{passive:true})
   document.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')release()},{passive:true})
   document.addEventListener('pointercancel',release,{passive:true})
 }
 return {watch,mount,beat(){motor?.wake();motor?.cue(id===7?.88:.26)},preload:i=>Promise.all([pull(i),loadRig()]).catch(()=>{})}
})()
