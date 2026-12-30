'use strict'
// Private per-scene buffers let offline previews play and duck music without
// third-party hosts. No sound starts before a user gesture. The voice element
// remains independent so existing recordings, interruption and replay stay intact.
window.atelierMusic=(()=>{
 const root=new URL('曲目/',document.currentScript.src)
 const names={lobby:'星月序曲',atelier:'试衣间',story0:'绵绵',story1:'阿曜',story2:'修',story3:'雪霁',story4:'栖月',story5:'夜离','story0-male':'绵绵','story5-female':'夜离'}
 let ctx,bus,active,activated=false,version=0,ducked=false,requested='',problem=false
 const saved=new Map(),pending=new Map()
 window.atelierAudio={}
 const song=()=>{
   if(['human','story','card'].includes(page)){
    const s=current()
    return 'story'+s.p+((s.p===0&&s.sex==='male')||(s.p===5&&s.sex==='female')?'-'+s.sex:'')
   }
   return ['room','enter'].includes(page)?'atelier':'lobby'
 }
 const gain=()=>db.bgmOff?0:(db.bgmVolume??62)*.009*(ducked?.33:1)
 function update(t=.15){
  if(bus){
   const now=ctx.currentTime
   bus.gain.cancelScheduledValues(now);bus.gain.setValueAtTime(bus.gain.value,now)
   bus.gain.linearRampToValueAtTime(gain(),now+t)
  }
  for(const el of document.querySelectorAll('.tune')){
   const label=db.bgmOff?'开启音乐':!activated||problem?'播放音乐':'暂停音乐'
   el.setAttribute('aria-label',label+' · '+names[song()])
   el.title=label+' · '+names[song()]
   el.classList.toggle('off',!!db.bgmOff||problem||!activated)
  }
 }
 function read(k){
   if(saved.has(k))return Promise.resolve(saved.get(k))
   if(pending.has(k))return pending.get(k)
   const task=new Promise((ok,no)=>{
     const script=document.createElement('script')
     script.src=new URL(k+'.js',root)
     script.onload=()=>{script.remove();ok(atob(atelierAudio[k]));delete atelierAudio[k]}
     script.onerror=()=>{script.remove();no(Error(k))}
     document.head.append(script)
   }).then(async binary=>{
     const a=new Uint8Array(binary.length)
     for(let j=0;j<a.length;j++)a[j]=binary.charCodeAt(j)
     const buffer=await ctx.decodeAudioData(a.buffer)
     if(saved.size>=3)saved.delete(saved.keys().next().value)
     saved.set(k,buffer);return buffer
   }).finally(()=>pending.delete(k))
   pending.set(k,task);return task
 }
 function stop(track,t=.85){
  if(!track)return
  const a=track.out.gain,now=ctx.currentTime
  a.cancelScheduledValues(now);a.setValueAtTime(a.value,now);a.linearRampToValueAtTime(0,now+t)
  track.node.stop(now+t+.025)
 }
 async function sync(){
  update()
  if(!activated||!ctx||document.hidden)return
  if(db.bgmOff){++version;requested='';stop(active,.14);active=null;return}
  const k=song()
  if(k===requested)return
  requested=k
  const v=++version
  try{
   const sound=await read(k)
   if(v!==version||db.bgmOff)return
   const node=ctx.createBufferSource(),out=ctx.createGain(),now=ctx.currentTime
   node.buffer=sound;node.loop=true;node.connect(out);out.connect(bus)
   node.onended=()=>{node.disconnect();out.disconnect()}
   out.gain.setValueAtTime(0,now);out.gain.linearRampToValueAtTime(1,now+(active?1.14:.54))
   stop(active);node.start();active={node,out,key:k}
   problem=false;update()
  }catch(error){
   if(v!==version)return
   stop(active);active=null;requested='';problem=true;update()
   console.warn('配乐未能载入',k,error);notice('音乐未载入，请点音符重试')
  }
 }
 function engage(){
  if(document.hidden)return
  if(!ctx){
   const Engine=window.AudioContext||window.webkitAudioContext
   if(!Engine){problem=true;update();return}
   ctx=new Engine();bus=ctx.createGain();bus.gain.value=gain();bus.connect(ctx.destination)
  }
  activated=true
  if(ctx.state!=='running')ctx.resume().catch(()=>{problem=true;update()})
  queueMicrotask(sync)
 }
 function toggle(){
  db.bgmOff=!!(activated&&!problem&&!db.bgmOff)
  if(!db.bgmOff&&!db.bgmVolume)db.bgmVolume=62
  remember();engage();sync()
 }
 function watch(){
  document.addEventListener('click',e=>{
   if(!e.target.closest('[data-act="music"],[data-act="tune"]')&&(!activated||ctx?.state!=='running'))engage()
  },true)
  document.addEventListener('pointerdown',e=>{
   if(e.target.closest('.pet-motion,.seated-motion,.facing')&&!activated)engage()
  },true)
  document.addEventListener('visibilitychange',()=>{
   if(!ctx)return
   if(document.hidden){ctx.suspend().catch(()=>{})}
   else if(activated){ctx.resume().catch(()=>{});sync()}
  })
  for(const evt of ['playing','pause','ended','error','waiting','emptied','abort'])voice.addEventListener(evt,()=>{
    ducked=evt==='playing'&&!voice.paused;update(ducked?.1:.42)
  })
  new MutationObserver(sync).observe(main,{childList:true})
 }
 function volume(value){
  db.bgmVolume=Number(value);db.bgmOff=!db.bgmVolume
  if(!activated)engage();remember();sync()
 }
 return {watch,sync,toggle,volume,update,info:()=>({name:names[song()],key:active?.key,enabled:!db.bgmOff,desired:song(),running:ctx?.state,volume:bus?.gain.value,duration:active?.node.buffer.duration,ducked})}
})()
