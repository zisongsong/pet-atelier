'use strict'
window.atelierUI=(()=>{
 const sheet=document.createElement('link')
 sheet.href=new URL('舞台.css?v=gesture-1231a',document.currentScript.src)
 sheet.rel='stylesheet';document.head.append(sheet)
 const note='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M9 17V6l11-3v12M9 9l11-3"/><ellipse cx="6" cy="18" rx="3" ry="2.3"/><ellipse cx="17" cy="16" rx="3" ry="2.3"/><path class="mutedSlash" d="M3 3l18 18"/></svg>'
 const cross='<svg viewBox="0 0 24 24" fill="none" width="21" height="21" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>'
 function controls(){
  return '<div class="sceneTools">'+btn('tune',note,'tune','aria-label="音乐"')+
    btn('settings','设置','preferences')+
    btn('leave',cross,'leave','aria-label="关闭并返回" title="关闭并返回 (Esc)"')+'</div>'
 }
 function settings(){
  const {name,enabled}=atelierMusic.info()
  openBox('<section class="preferencesBody"><h2>体验设置</h2><div class="mix"><h3>背景音乐 · '+name+'</h3>'+
   row(btn('music',enabled?'关闭音乐':'开启音乐',enabled?'on':''),'<input aria-label="音乐音量" type="range" min="0" max="100" value="'+(db.bgmVolume??62)+'" class="musicVolume">')+
   '</div>'+row(btn('mute',db.mute?'开启配音':'关闭配音',db.mute?'':'on'),btn('motion',still?'开启动效':'减弱动效',still?'':'on'))+
   '<p>搭配和故事保存在当前浏览器。</p>'+row(btn('go:start','回到开场'),btn('close','继续体验','gold'))+'</section>')
  dialog.className='soundPanel'
 }
 function watch(){
   atelierMusic.watch();liveCards.watch()
   let down=false
   dialog.addEventListener('pointerdown',e=>{down=e.target===dialog})
   dialog.addEventListener('click',e=>{
    if(down&&e.target===dialog){
     const r=dialog.getBoundingClientRect()
     if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
    }
    down=false
   })
   document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||dialog.open||e.repeat||e.key!=='Escape')return
    if(page==='card'){e.preventDefault();back()}
    else if(page==='room'&&compare){e.preventDefault();main.querySelector('[data-act="compare"]')?.click()}
    else if(!['story','human','start','room'].includes(page)){e.preventDefault();main.querySelector('.back')?.click()}
   })
   document.addEventListener('focusin',e=>{
    if(e.target.matches('.reply,.caption')&&e.target.matches(':focus-visible'))e.target.scrollIntoView({block:'nearest'})
   })
   new MutationObserver(()=>{
    if(page==='profile')liveCards.preload(printIndex(current()))
    const head=main.querySelector('header')
    if(head&&!head.querySelector('.tune')){
      head.querySelector('[data-act="settings"],[data-act="collection"]')?.insertAdjacentHTML('beforebegin',btn('tune',note,'tune','aria-label="音乐"'))
      atelierMusic.update()
    }
   }).observe(main,{childList:true})
 }
 function back(){
  if(page==='card'&&!review)return go(viewedCard?'album':'room')
  leaveStory()
 }
 return {controls,cross,settings,watch,back}
})()
