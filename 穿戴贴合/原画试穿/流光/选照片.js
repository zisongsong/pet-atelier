'use strict'
window.firstVisit=(()=>{
 const style=document.createElement('link')
 style.href=new URL('选照片.css',document.currentScript.src);style.rel='stylesheet'
 document.head.append(style)
 function choose(){
  const card=i=>btn('sample:'+i,
   img(photos[i],'',names[i])+'<span>'+names[i]+'<svg aria-hidden="true" viewBox="0 0 22 22"><path d="M3 11h15m-6-6 6 6-6 6"/></svg></span>',
   'samplePicture','aria-label="导入'+names[i]+'照片并试衣"')
  const ids=openingPet===5?[5,0]:[0,5]
  openBox('<h2>选择宠物照片</h2><p>点一张照片，带它去试衣</p>'+
   '<div class="samplePair">'+ids.map(card).join('')+'</div>'+
   '<div class="localChoice">'+btn('localfile','从本机选择照片')+'<small>演示版仅支持六张指定原照</small></div>')
  dialog.className='choosePhoto'
  if(!still)dialog.animate([{transform:'translateY(16px) scale(.96)',opacity:0},{transform:'none',opacity:1}],{duration:340,easing:'cubic-bezier(.2,.91,.2,1)'})
 }
 function enter(i,origin,demo){
  if(window.photoArrival?.active)return
  const from=origin?.getBoundingClientRect()
  if(dialog.open)dialog.close()
  const s=db.looks[i]
  if(petWear.illustrated(i)){
    groomRoom.start(s)
  }
  pick(i)
  const stage=main.querySelector('.stage'),actor=stage.querySelector('.actor').src
  if(!window.photoArrival)return
  main.inert=true
  stage.style.opacity=0
  const finish=()=>{
   main.inert=false
   stage.style.removeProperty('opacity')
   stage.style.removeProperty('visibility')
   if(stage.isConnected)stage.querySelector('canvas[role=button]')?.focus({preventScroll:true})
  }
  try{
   photoArrival.start({from,photo:photos[i],actor,stage:stage.getBoundingClientRect(),p:i,demo,still,
     originX:demo&&i===5?.60:.5,originY:.5,originRadius:demo?15:12,
     reveal:a=>{stage.style.opacity=String(a)},done:finish})
  }catch(e){finish();console.warn(e)}
 }
 return {choose,enter}
})()
