'use strict'
window.groomRoom=(()=>{
 const style=document.createElement('link')
 style.rel='stylesheet';style.href=new URL('面板/面板.css',document.currentScript.src)
 document.head.append(style)
 let reference=-1,split=50
 const css=document.createElement('style')
 css.textContent=`
 .room .modelBar .gpPair{display:inline-flex;height:43px;align-items:center;gap:9px;font-size:clamp(12px,1.16vw,16px);line-height:1.1}
 .room .modelBar .gpPair select,.room .modelBar .gpPair button{appearance:none;margin:0;box-sizing:border-box;background:#1c1b35de;color:#fff8ef;padding:0 12px;height:min(100%,42px);border-radius:50px;font:inherit;font-weight:560;border:1px solid #eaca9382;cursor:pointer}
 .room .modelBar .gpPair select{padding-right:23px}
 .room .gpPair label{position:relative;display:inline-flex;height:100%;margin:0;padding:0}
 .room .gpPair label:after{content:"⌄";position:absolute;right:9px;top:46%;transform:translateY(-55%);color:#ffda97;pointer-events:none}
 .room .gpPair label:last-of-type select{color:#3d2640;background:#ffe2ac}
 .room .gpPair label:last-of-type:after{color:#492839}
 .room .modelBar .gpPair button{padding:0;aspect-ratio:1;font-size:19px}
 .room .gpPair>span{font-size:16px;text-shadow:0 1px 4px #2c1935;color:#fff5df}
 @media(max-width:680px){.room .modelBar .gpPair{height:39px}}
 @media(max-height:450px){.room .modelBar .gpPair{height:32px}}
 @media(max-width:370px),(max-height:450px){.room .modelBar .gpPair{gap:5px;font-size:12px}}
 `
 document.head.append(css)
 const bare={cloth:-1,shoe:-1,hat:-1,gem:-1}
 const natural={...bare,cut:0,salon:0,bathed:false,tone:null,hair:0,length:0,volume:0}
 function start(s){
   groomWash.cancel()
   Object.assign(s,natural,{view:0,zone:0,intensity:65,lastDress:null})
 }
 function open(s){
   if(!petWear.illustrated(s.p))return
   if(!compare){reference=-1;split=50}
   if(s.salon==null)start(s)
   if(s.salon===1){if(['hair','tone'].includes(tool))tool='cloth'}
   else if(tool!=='tone'||!s.bathed)tool='hair'
 }
 function original(s){
   if(s.salon)return {...s,...bare}
   return reference<0?{...s,...natural}:{...s,...natural,bathed:true,cut:reference}
 }
 function pair(s){
   const names=['洗剪前','洗后原毛','圆脸','清爽短剪',s.p===5?'狮子鬃':'蓬松大耳']
   function menu(left,value){
     return '<label><select aria-label="'+(left?'左边的对照毛型':'右边的当前毛型')+'" class="compareCut" data-side="'+(left?'left':'right')+'">'+
       names.map((name,i)=>!left&&!i?'':'<option value="'+(i-1)+'"'+(value===i-1?' selected':'')+'>'+name+'</option>').join('')+'</select></label>'
   }
   queueMicrotask(()=>{
     const range=main.querySelector('.stage input[type=range]')
     if(range){
       range.value=split
       range.parentNode.style.setProperty('--split',split+'%')
       range.addEventListener('input',()=>{split=+range.value})
     }
   })
   return '<div class="gpPair">'+menu(true,reference)+'<span aria-hidden="true">↔</span>'+menu(false,s.cut||0)+
     btn('endSalon','×','','aria-label="结束对比"')+'</div>'
 }
 document.addEventListener('change',e=>{
   if(page!=='room'||!compare||!e.target.matches('.gpPair .compareCut'))return
   const side=e.target.dataset.side,value=+e.target.value
   if(side==='left'){reference=value;render()}
   else action('cut',value,current())
   main.querySelector('.gpPair select[data-side="'+side+'"]')?.focus({preventScroll:true})
 })
 function action(k,i,s){
   const stage=main.querySelector('.stage')
   if(!stage)return false
   if(k==='endSalon'){compare=false;render();return true}
   if(stage.querySelector('.groom-wash')&&['cut','bathe','salon','compare','humanize','wear','clear','volume','length','tool'].includes(k)){
     if(!s.bathed)return true
     groomWash.cancel()
   }
   if(k==='clear'&&tool==='hair'){s.cut=0;s.tone=null}
   if(k==='salon'){
     compare=false
     if(i===1){
       if(!s.bathed)return true
       if(!s.salon)Object.assign(s,s.lastDress||bare)
       tool='cloth'
     }else{
       if(s.salon)s.lastDress={cloth:s.cloth,shoe:s.shoe,gem:s.gem,hat:s.hat}
       Object.assign(s,bare)
       tool='hair'
     }
     s.salon=i
     render();return true
   }
   if(k!=='cut'&&k!=='bathe')return false
   const cut=k==='bathe'?0:i
   if(s.bathed&&s.cut===cut&&!s.volume&&!s.length&&!s.hair&&(cut||!s.tone)&&!compare)return true
   tool='hair'
   const apply=()=>{
     if(page!=='room'||current()!==s)return
     Object.assign(s,bare,{salon:0,bathed:true,cut,volume:0,hair:0,length:0,tone:cut?s.tone:null})
     render()
   }
   if(stage.querySelector('.before')||still)apply()
   else groomWash.play(stage,s.p,s.bathed?'trim':'wash',apply)
   return true
 }
 return {start,open,action,original,pair}
})()
