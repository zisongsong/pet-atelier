'use strict'
const {photos,story,values,hashes,media,art}=data, main=document.querySelector('main'),dialog=document.querySelector('dialog')
const ids=[0,1,2,3,4,5],names=values.map(v=>v[0]), groups=['开场与上传','试衣间与衣橱','性格与人化','对话与收藏']
const variants=[['隔镜触碰','镜子里的它','如果它会说话'],['双侧衣橱','底部衣架','侧边展柜'],['相片手札','人物档案','逐句回忆'],['居中对白','左侧对白','简洁字幕']]
const blank=p=>({p,form:'pet',cloth:p===0||p===5?4:-1,gem:-1,hat:-1,shoe:-1,tone:null,intensity:65,zone:0,hair:0,sex:[0,3,4].includes(p)?'female':'male',traits:values[p].slice(1),scene:0,line:0,result:'',choices:[]})
const defaults=()=>({self:[],looks:ids.map(blank),saved:[],cards:[],design:[0,0,0,0]})
const snowStudy=new URLSearchParams(location.search).get('scene')==='07'
const key=snowStudy?'pet007.atelier.snow-study.1':'pet007.atelier.info.1'
let db=defaults()
let still=matchMedia('(prefers-reduced-motion: reduce)').matches
function settings(){atelierUI.settings()}
try{db=JSON.parse(localStorage.getItem(key))||db}catch{}
if(typeof db.reducedMotion==='boolean')still=db.reducedMotion
let p=db.self[0]??5,page='start',tool='cloth',noteTimer,introTimer,replace=-1,compare=false,tab=0,step=0,review=false
let viewedCard=null,directStory=null
// The cover belongs to the visit. Choosing a cover never changes the pet
// whose pictures, saved clothes, or story are currently in the album.
const openingPet=Math.random()<.5?0:5
// 直达链接使用正式场景和相册，单独保存进度，不覆盖试衣流程中已选的人物和回答。
if(location.search==='?scene=03'){
 p=5;page='human'
 directStory=db.piano??={...blank(5),cloth:2,portraits:{male:3}}
}
if(snowStudy){
 p=5;page='human'
 const look=db.looks[5]
 look.sex='male';(look.portraits??={}).male=7

}
const current=()=>page==='card'&&viewedCard?viewedCard:directStory||db.looks[p],mine=i=>db.self.includes(i),models=()=>ids.filter(i=>!mine(i)),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
const remember=()=>{if(review)return;try{localStorage.setItem(key,JSON.stringify(db))}catch{notice('当前浏览器只保留本次体验')}}
function notice(t){let o=document.querySelector('output');o.textContent=t;clearTimeout(noteTimer);noteTimer=setTimeout(()=>o.textContent='',4100)}
const img=(url,cls='',alt='')=>`<img class="${cls}" src="${url}" alt="${esc(alt)}">`
const btn=(k,t,c='',x='')=>`<button class="${c}" data-act="${k}" ${x}>${t}</button>`
const row=(...a)=>`<div class="row">${a.join('')}</div>`
const portrait=i=>art[i===0?0:2]
const avatar=(i,k='pick',sel=p)=>btn(k+':'+i,img(mine(i)?photos[i]:media+'i'+i+'.webp','',names[i]),'avatar '+(sel===i?'selected':''),`aria-label="${mine(i)?'我的宠物':'试衣模特'} ${names[i]}"`)
const defaultColor=[0,3,1,2,0,1], suit=['蔷薇粉','星夜蓝','冰川蓝','石榴红']
const color=['#dc8a9a','#9185c7','#7cb9ce','#cf9444']
const originalDress=p=>p===0?'樱桃格裙':'金线礼服'
const clothName=s=>s.cloth<0?(s.salon==null?'原本模样':!s.bathed?'洗剪前':['洗后原毛','圆脸','清爽短剪',s.p===5?'狮子鬃':'蓬松大耳'][s.cut||0]):s.cloth===4?originalDress(s.p):suit[s.cloth]
// Every slot, including grooming and album previews, uses the same pose.
function figure(s){return petWear.url(s)}
async function sprites(){
 if(!window.petWear)await new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.onload=resolve;script.onerror=reject
  script.src='wear.js';document.head.append(script)
 })
 await petWear.load()
 if(!db.originalDress){
  for(const i of [0,5]){
   const s=db.looks[i]
   if([s.cloth,s.gem,s.hat,s.shoe].every(v=>v===-1)&&!s.tone&&!s.hair&&!s.length)s.cloth=4
  }
  db.originalDress=true
 }
 const fittingRoom={'#wear-06A':0,'#wear-06B':5}[location.hash]
 if(page==='start'&&fittingRoom!==undefined){p=fittingRoom;page='room'}
}
function renderLook(s){return figure(s)}
const printNames=['樱花秋千','花房来信','月下追蝶','夜曲未央','樱花单车','湖心夕照','星图秘语','初雪之约']
printNames.push('樱桃来客','莓果午后','金蝶之夜','烛影琴声','向阳之约','晴日花房','守灯人','海岸晚风','雪落梅枝','冰晶晨光','湖上夜读','月下书页')
const decks=[[[8,9],[0,1,4,5]],[[12],[13]],[[14],[15]],[[16],[17]],[[18],[19]],[[2,3,6,7],[10,11]]]
function deck(s){return decks[s.p][+(s.sex==='female')]}
function printIndex(s){
 const list=deck(s),chosen=s.portraits?.[s.sex]
 return list.includes(chosen)?chosen:list[+(s.cloth===2)]??list[0]
}
function albumPicture(s){return art[printIndex(s)]}
const voice=new Audio()
voice.volume=1
const actor=s=>data.cast[2*s.p+ +(s.sex==='female')]
// 旧相册的 choices 依次是第二、三幕。初见单存，旧卡不补造玩家的回答。
function picked(s,m=s.scene){
 return story[s.p].scenes[m].replies[m===0?s.greeting:s.choices[m-1]]
}
function migrateStory(s){
 const a=story[s.p].scenes[s.scene]
 if(s.storyVersion!==2&&s.result)s.result=picked(s)?.[1]||''
 s.storyVersion=2
 // 旧档曾把舞台动作单独放在问句之后，恢复时直接进入回答。
 s.line=s.line>1?a.lines.length:1
 s.after=false
}
function readBeat(s){
 const t=story[s.p],a=t.scenes[s.scene]
 if(s.result)return {speaker:t.name,text:s.result}
 if(s.line>=a.lines.length)return {options:a.replies,gesture:a.lines[2]?.replace(/[【】]/g,'')}
 const carry=a.fromPrevious?.[s.scene===1?s.greeting:s.choices[0]]
 return {speaker:t.name,text:a.lines[1].match(/“([^”]+)”/)[1],context:carry}
}
function lineId(s){
 const beat=readBeat(s)
 if(!beat.speaker)return -1
 return actor(s).lines.findIndex(x=>!x.missing&&x.text===beat.text)
}
function say(s){
 const j=lineId(s)
 voice.pause()
 if(j<0||db.mute||page!=='story'){
  if(voice.hasAttribute('src')){voice.removeAttribute('src');voice.load()}
  return
 }
 voice.src='配音/对白/'+actor(s).name+j+'.mp3'
 voice.play().catch(e=>{if(e.name!=='AbortError')notice('这句配音暂时无法播放')})
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)voice.pause()})
function lead(s){
 const i=printIndex(s),wide=data.landscapes?.[i]
 const source=wide?'<source media="(orientation:landscape)" srcset="'+wide+'">':''
 return '<picture class="vista" data-art="'+i+'" aria-hidden="true">'+source+img(art[i],'centerpiece')+'</picture>'+atelierUI.controls()
}
function portraitPicker(s){
 if(deck(s).length<2)return ''
 const i=printIndex(s)
 return '<div class="thumbs" role="group" aria-label="选择剧情画面">'+deck(s).map(k=>
  btn('choose:'+k,img(art[k],'',printNames[k])+'<span>'+printNames[k]+'</span>',k===i?'on':'','aria-pressed="'+(k===i)+'"')
 ).join('')+'</div>'
}
function galleryView(){
 openBox('<h2>人物卡册</h2><div class="prints">'+art.map((x,i)=>btn('print:'+i,img(x,'',printNames[i])+'<span>'+(i>=4?'候选 · ':'')+printNames[i]+'</span>')).join('')+'</div>')
 dialog.className='collection'
}
function inspectPrint(i){
 openBox(`<div class="single">${img(art[i],'',printNames[i])}<h2>${printNames[i]}</h2>${row(btn('print:'+((i+art.length-1)%art.length),'‹','','aria-label="上一张"'),btn('collection','全部卡面'),btn('saveprint:'+i,'保存原图','gold'),btn('print:'+((i+1)%art.length),'›','','aria-label="下一张"'))}</div>`)
 dialog.className='focused';dialog.style.setProperty('--art-bg','url("'+art[i]+'")')
}
function downloadPrint(i){
 const a=document.createElement('a');a.href=art[i];a.download=printNames[i]+'.png';a.click()
}
function openBox(html){
 dialog.className=''
 dialog.innerHTML=btn('close',atelierUI.cross,'close','aria-label="关闭" title="关闭 (Esc)"')+'<div class="panelScroll">'+html+'</div>'
 dialog.setAttribute('aria-label',dialog.querySelector('h2')?.textContent||'宠物原照')
 if(!dialog.open)dialog.showModal()
 dialog.querySelector('.close').focus({preventScroll:true})
}
function shelf(){
 return `<h2>我的宠物</h2>${row(...db.self.map(i=>avatar(i)),btn('upload','＋','avatar','aria-label="添加宠物照片" title="添加宠物照片"'))}${models().length?'<h2>试衣模特</h2>'+row(...models().map(i=>avatar(i))):''}`
}
function menu(){
 const scroll=dialog.querySelector('.panelScroll')?.scrollTop||0
 const width=innerWidth<681?390:1280
 openBox('<h2>画面选样</h2><p>点选画面自由混搭，回到试玩时保留进度。</p>'+groups.map((g,i)=>`<h3>${'ABCD'[i]}　${g}</h3><div class="samples">${variants[i].map((v,j)=>btn('opt:'+i+':'+j,img('预览/'+width+'ABCD'[i]+(j+1)+'.jpg')+(db.design[i]===j?'✓ ':'')+(j+1)+' '+v,db.design[i]===j?'on':'')).join('')}</div>`).join('')+row(btn('preview','逐组预览'),btn('resume','继续体验','gold')))
 dialog.className='board';dialog.querySelector('.panelScroll').scrollTop=scroll
}
let restore
function startPreview(){
 restore={p,page,tool,step,compare,db:structuredClone(db)}
 db.temporary=true;review=true;preview(0)
}
function preview(i){
 p=5;db.self=[5];db.looks[p]={...blank(p),cloth:1};tool='cloth';compare=false;step=0
 if(i===3)current().line=story[p].scenes[0].lines.findIndex(l=>l.startsWith(story[p].name+'：'))
 page=['start','room','form','story'][i];render()
}
function group(){return ['start','photo'].includes(page)?0:['enter','room'].includes(page)?1:['form','profile','human'].includes(page)?2:3}
function header(){
 if(page==='start')return '<header class="mast"><strong>宠物造型间</strong></header>'

 let back={photo:'start',enter:'photo',room:mine(p)?'photo':'start',form:'room',profile:'form',human:'profile',story:'human',card:'room',album:'room'}[page]
 return `<header>${back?btn('go:'+back,'‹','back','aria-label="返回" title="返回"'):''}<strong>${story[p].world}</strong><span></span>${page!=='album'?btn('album','相册'):''}${page==='room'?btn('settings','设置'):''}${btn('collection','人物卡册','galleryBtn')}${btn('menu','选样')}</header>`
}
function start(){
 const night=openingPet===5
 const file='assets/'+(night?'夜离':'绵绵')
 const title=['如果它<br>变成了人','镜子里的它','如果它也能<br>对你说话'][db.design[0]]
 return `<section class="landing opening">
 <picture><source media="(max-aspect-ratio: 9/10)" srcset="${file}竖.webp"><img src="${file}横.webp" fetchpriority="high" alt="${night?'黑猫和夜离':'比熊和绵绵'}隔着镜子，爪尖与指尖相触"></picture>
 <div class="invitation">
 <h1>${title}</h1>
 <p>${db.design[0]===0?'一张宠物照片就能开始':'上传一张照片，看看它变成人的样子'}</p>
 ${btn('upload',`<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="19" height="16" rx="3"/><path d="m3 17 5-5 4 4 2-2 6 5M17 2v6m-3-3h6"/><circle cx="8" cy="9" r="1"/></svg>上传宠物照片`,'openUpload')}
 </div></section>`
}
function photo(){
 return `<section class="duo"><div class="paper">${img(photos[p],'',names[p])}</div><article><small>我的宠物　/　${db.self.length}</small><h1>${names[p]}</h1>
 ${row(...db.self.map(i=>avatar(i,'choose')),btn('upload','＋','avatar','aria-label="继续添加"'))}
 ${row(btn('replace','更换照片'),btn('delete','移除'))}${btn('enter','带它去试衣','gold')}</article></section>`
}
const slots={cloth:'服装',hat:'头饰',gem:'项链',shoe:'鞋子',hair:'修剪',tone:'染色'}
function options(s){
 let tools=Object.keys(slots),sewing=tools.slice(0,4).includes(tool)
 const original=petWear.illustrated(s.p)&&tool==='cloth'?btn('wear:4',originalDress(s.p),s.cloth===4?'on':''):''
 let items=sewing?ids.slice(0,4).map(i=>btn('wear:'+i,img(petWear.icon(s.p,tool,i))+suit[i],s[tool]===i?'choice on':'choice')):
  tool==='hair'?['毛量','长度'].map((title,j)=>row(title,...(j?['原长','短','圆润']:['原样','蓬松','轻薄']).map((n,i)=>btn((j?'length:':'volume:')+i,n,(s[j?'length':'volume']||0)===i?'on':'')))):
 color.map((c,i)=>btn('wear:'+i,`<i style="background:${c}"></i>`+['粉','紫','蓝','金'][i],s.tone===c?'on':''))
 const legacy=`<aside class="rack">${row(...tools.map(k=>btn('tool:'+k,slots[k],tool===k?'on':'')))}
 ${tool==='tone'?row(...['耳侧','头顶','全头'].map((n,i)=>btn('zone:'+i,n,s.zone===i?'on':''))):''}
 ${row(...items)}${row(original,btn('clear',sewing?'取下':'还原'),btn('compare',compare?'结束对比':'前后对比'))}<small>${compare?'拖动分隔线看变化':sewing?petWear.illustrated(s.p)?'左右拖动转身 · 向上滑动抬爪':'试穿预览 · 展示样衣':'效果示意 · 以美容师判断为准'}</small></aside>`
 return groomPanel.html(s,legacy)
}
function room(s){
 groomRoom.open(s)
 const rail=`<nav>${shelf()}</nav>`,old={...blank(p),cloth:-1,view:s.view||0}
 const facing=petWear.illustrated(p)&&!compare?'<div class="facing" role="group" aria-label="展示角度"><button type="button" data-view="0">侧面</button><button type="button" data-view="2">正面</button></div>':''
 if(['hair','tone'].includes(tool)){Object.assign(old,s);old.hair=0;old.volume=0;old.length=0;old.tone=null}
 if(petWear.illustrated(p))Object.assign(old,groomRoom.original(s))
 return `<section class="studio${petWear.illustrated(p)?' illustrated':''}">${rail}<div class="center">
 <div class="modelBar">${compare&&petWear.illustrated(p)&&!s.salon?groomRoom.pair(s):btn('shelf',(mine(p)?'我的宠物':petWear.illustrated(p)?'造型模特':'试衣模特')+'　·　'+names[p]+'　⌄','identity')+facing}</div>
 <div class="stage">${img(compare?figure(s):renderLook(s),'actor',names[p])}${compare?img(figure(old),'before')+'<div class="line"></div><input aria-label="造型前后" type="range" value="50">':''}</div>
 ${row(mine(p)?btn('original','原照'):'',btn('save','保存造型'),petWear.illustrated(p)&&!s.salon?btn(s.bathed?'salon:1':'bathe',s.bathed?'去试衣':'洗澡吹干','gold'):btn('humanize',s.cloth<0?'先挑一件衣服':'看看它变成人','gold',s.cloth<0?'disabled':''))}</div>${options(s)}</section>`
}
function form(s,v){
 let fields=['它平时有点','它有个习惯','它想亲近我时会']
 return `<section class="duo"><div class="paper">${img(photos[p],'',names[p])}</div><article><small>${mine(p)?'我的宠物':'试衣模特'}　/　${names[p]}</small><h1>${mine(p)?'说说你家的它':'说说它的性格'}</h1>
 ${fields.map((f,i)=>v===2&&step!==i?'':`<label>${f}<input maxlength="48" data-field="${i}" value="${esc(s.traits[i])}"></label>`).join('')}
 ${row(...['女主','男主'].map((n,i)=>btn('sex:'+i,n,s.sex===['female','male'][i]?'on':'')))}
 ${row(v===2&&step?btn('prev','上一句'):'',btn('profile',v===2&&step<2?'下一句':'查看人物设定','gold'))}</article></section>`
}
function profile(s,t){
 return `<section class="duo"><div class="sil">${img(renderLook(s))}</div><article><small>人物设定　·　${t.world}</small><h1>${t.name}</h1><p>${esc(s.traits.join('。'))}。</p><p>${t.bio}</p><small>预设故事 · 你的填写会保留在档案里</small>${portraitPicker(s)}${row(btn('go:form','再改改'),btn('transform','和它见面','gold'))}</article></section>`
}
function human(s){
 const continuing=!s.collected&&(s.scene||s.line||s.result)
 return '<section class="cinema storyStart">'+lead(s)+btn('begin',continuing?'继续剧情':'开始剧情','gold begin')+'</section>'
}
function answer(s,i){
 const reply=readBeat(s).options?.[i]
 if(!reply)return
 if(s.scene===0)s.greeting=i
 else s.choices[s.scene-1]=i
 s.result=reply[1];s.after=false
}
function advanceStory(s){
 if(!s.result){
  s.line=story[s.p].scenes[s.scene].lines.length
 }else if(s.scene<2){
  s.scene++;s.line=1;s.result=''
 }else{
  if(!s.collected){s.collected=true;db.cards.unshift(structuredClone(s))}
  return 'card'
 }
 return 'story'
}
function subtitles(s){
 const {options,speaker,text,context,gesture}=readBeat(s)
 const body=options
  ? (gesture?'<em>'+esc(gesture)+'</em>':'')+'<div class="answers" role="group" aria-label="选择你的回应">'+options.map(([x],i)=>btn('reply:'+i,esc(x),'reply','aria-keyshortcuts="'+(i+1)+'"')).join('')+'</div>'
  : btn('next',(context?'<em>'+esc(context)+'</em>':'')+'<span>'+esc(speaker)+'</span>'+esc(text),'caption')
 const replay=(!options&&!db.mute&&lineId(s)>=0)?btn('replay','↻  重听'):''
 const cue=options?'选择你的回应':s.result&&s.scene===2?'点一下收下故事卡':'点一下继续'
 return '<div class="subtitles'+(options?' picking':'')+'">'+body+'<div class="chapterCue">'+replay+cue+'</div></div>'
}
function scene(s){
 migrateStory(s)
 return '<section class="cinema">'+lead(s)+'<div class="dialogue" aria-live="polite" aria-atomic="true">'+subtitles(s)+'</div></section>'
}
function refreshBeat(s){
 // Continue the same rig and soundtrack across choices and spoken lines.
 liveCards.beat()
 main.querySelector('.dialogue').innerHTML=subtitles(s)
 document.querySelector('output').textContent=''
 remember()
 say(s)
}
function leaveStory(){
 if(review){resumePreview();render()}
 else go(page==='human'&&!directStory?'profile':'room')
}
function resumePreview(){
 if(!review)return
 const design=db.design
 ;({p,page,tool,step,compare,db}=restore)
 db.design=design;review=false
}
document.addEventListener('keydown',e=>{
 if(!['human','story'].includes(page)||dialog.open||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
 if(e.key==='Escape'){e.preventDefault();leaveStory()}
 else if(/^[1-4]$/.test(e.key)){
  const option=main.querySelectorAll('.reply')[Number(e.key)-1]
  if(option){e.preventDefault();option.click()}
 }else if(['Enter',' ','ArrowRight'].includes(e.key)&&!e.target.closest('button')){
 e.preventDefault();main.querySelector('.begin,.caption')?.click()
 }
})
function storyTrail(s){
 return [0,1,2].map(i=>picked(s,i)).filter(Boolean)
}
function card(s,t){
 const path=storyTrail(s)
 const end=s.storyVersion===2?t.scenes[2].endings[s.choices[1]]||t.end:t.end
 const recap=path.length?'<details><summary>回看我们的对话</summary><ol class="storyTrail">'+path.map(([choice,words,action])=>'<li><strong>'+esc(choice)+'</strong><span>'+esc(t.name)+'：“'+esc(words)+'”</span><div>'+esc(action)+'</div></li>').join('')+'</ol></details>':''
 const done=review?btn('resume','回到试玩','gold'):btn('go:room','收好故事卡','gold')
 const controls=viewedCard?row(btn('download','保存原图','gold'),btn('album','返回相册')):row(done)
 return '<section class="drama">'+lead(s)+'<article><small>故事卡　/　'+printNames[printIndex(s)]+'</small><h1>'+t.card+'</h1><p>'+esc(end)+'</p>'+recap+controls+'</article></section>'
}
function album(){
 let list=tab===0?db.self.map(i=>db.looks[i]):tab===1?db.saved:db.cards
 return `<section class="book"><h1>相册</h1>${row(...['我的宠物','我的造型','我的故事卡'].map((s,i)=>btn('tab:'+i,s,tab===i?'on':'')))}
 <div class="grid">${list.map((s,i)=>btn('restore:'+i,img(tab===0?photos[s.p]:tab===1?renderLook(s):albumPicture(s))+`<br>${tab===2?story[s.p].card+'<small class="route">'+esc(storyTrail(s).map(x=>x[0]).join(' · '))+'</small>':names[s.p]+' · '+clothName(s)}`)).join('')||'<p>这里还没有收藏</p>'}</div>${row(btn('upload','添加宠物'),btn('go:room','回试衣间'))}</section>`
}
function render(){
 voice.pause();clearTimeout(introTimer);document.querySelector('output').textContent=''
 const s=current(),t=story[p],g=group(),v=db.design[g]
 main.className=`g${g} v${v} ${page} ${review?'review':''}`
 const day=page==='start'?openingPet===0:['human','story','card'].includes(page)?s.sex==='female':[0,1,4].includes(p)
 main.dataset.light=day?'day':'night'
 main.style.setProperty('--world','url("'+media+(day?'06A':'06B')+'.webp")')
 if(['human','story','card'].includes(page))main.classList.add('immersive')
 const html={start,photo,room,form:()=>form(s,v),profile:()=>profile(s,t),human:()=>human(s,t),story:()=>scene(s,t),card:()=>card(s,t),album,enter:()=>`<section class="arrival">${img(photos[p],'echo')}${img(renderLook(s),'arrive')}<h2>${t.world}</h2>${btn('go:room','进入试衣间','gold')}</section>`}[page]
 main.innerHTML=main.classList.contains('immersive')?html(s):header()+html(s)+(review?`<footer>${groups.map((n,i)=>btn('jump:'+i,'ABCD'[i]+(db.design[i]+1),i===g?'on':'')).join('')}${variants[g].map((n,i)=>btn('variant:'+i,n,i===v?'on':'')).join('')}${btn('resume','回到试玩','gold')}</footer>`:'')
 if(page==='enter')introTimer=setTimeout(()=>go('room'),still?450:2000)
 if(!review)remember()
 main.scrollTop=0
}
function go(to){
 if(to==='photo'&&!db.self.length)to='start'
 if(to!=='card')viewedCard=null
 if(!['human','story','card'].includes(to))directStory=null
 page=to;render()
}
function pick(i){p=i;compare=false;step=0;tool='cloth';go('room')}
function chooseFiles(old=-1){
 replace=old;const f=$('file');f.multiple=old<0;f.value='';f.click()
}
$('file').onchange=async e=>{
 if(!ready){await boot;if(!ready)return}
 const batch=[...e.target.files];if(!batch.length)return
 let hits=[],miss=0
 for(let file of batch){
  try{
   const bytes=await crypto.subtle.digest('SHA-256',await file.arrayBuffer())
   const h=Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')
   let i=hashes.indexOf(h)
   if(i<0)miss++;else if(!hits.includes(i))hits.push(i)
  }catch{miss++}
 }
 if(hits.length){
  if(replace>=0&&!hits.includes(replace))db.self=db.self.filter(i=>i!==replace)
  db.self=[...new Set([...db.self,...hits])];p=hits.at(-1);go('photo')
 }
 if(miss)notice('演示支持六张指定原图。未匹配的照片没有导入，请选择原始 PNG。')
}
document.oninput=e=>{
 let el=e.target
 if(el.matches('.musicVolume')){
  atelierMusic.volume(el.value)
  const b=dialog.querySelector('[data-act=music]')
  b.textContent=db.bgmOff?'开启音乐':'关闭音乐';b.classList.toggle('on',!db.bgmOff)
 }else if(el.matches('.stage input[type=range]'))el.parentNode.style.setProperty('--split',el.value+'%')
 if(el.dataset.field!==undefined){current().traits[el.dataset.field]=el.value;if(!review)remember()}
}
document.onclick=async e=>{
 let b=e.target.closest('[data-act]')
 if(!b&&!dialog.open&&e.target.closest('.cinema'))b=main.querySelector('.caption,.begin')
 if(!b)return
 let [k,a,j]=b.dataset.act.split(':'),i=Number(a),s=current(),t=story[p]
 if(!ready && !['upload','close','localfile'].includes(k)){
  if(b.disabled)return
  b.disabled=true
  const panel=dialog.querySelector('h2')
  if(panel)panel.textContent='正在准备造型间…'
  await boot
  b.disabled=false
  if(!ready||!b.isConnected||b.closest('dialog')&&!dialog.open)return
 }
 if(k==='sample')return firstVisit.enter(i,b.querySelector('img'),true)
 if(page==='room'&&petWear.illustrated(p)&&groomRoom.action(k,i,s))return
 if(dialog.open)dialog.close()
 if(['collection','menu','original'].includes(k))voice.pause()
 switch(k){
 case 'close':return
 case 'settings':return settings()
 case 'music':atelierMusic.toggle();return settings()
 case 'tune':return atelierMusic.toggle()
 case 'replay':return say(s)
 case 'leave':return atelierUI.back()
 case 'motion':still=!still;db.reducedMotion=still;remember();document.body.classList.toggle('still',still);render();return settings()
 case 'length':s.length=i;s.hair=s.volume||0;break
 case 'volume':s.volume=i;s.hair=i;break
 case 'menu':return menu()
 case 'opt':db.design[i]=+j;step=0;render();return menu()
 case 'preview':return review?preview(0):startPreview()
 case 'jump':return preview(i)
 case 'variant':db.design[group()]=i;step=0;break
 case 'resume':resumePreview();break
 case 'skip':main.classList.add('skipAnim');b.remove();return
 case 'upload':return page==='start'?firstVisit.choose():chooseFiles()
 case 'localfile':return chooseFiles()
 case 'replace':return chooseFiles(p)
 case 'delete':return openBox(`<h2>移除${names[p]}？</h2><p>它会回到试衣模特中。已保存的搭配和故事卡会保留。</p>`+row(btn('close','取消'),btn('remove','移除','gold')))
 case 'remove':db.self=db.self.filter(x=>x!==p);db.looks[p]=blank(p);p=db.self[0]??5;return go('photo')
 case 'choose':
  if(page==='photo')p=i
  else if(deck(s).includes(i))(s.portraits??={})[s.sex]=i
  break
 case 'enter':return firstVisit.enter(p,main.querySelector('.paper img'),false)
 case 'go':return go(a)
 case 'pick':return pick(i)
 case 'shelf':return openBox(shelf())
 case 'original':return openBox(img(photos[p],'original')+row(btn('go:photo','管理照片')))
 case 'tool':compare=false;tool=a;break
 case 'clear':if(tool==='hair'){s.length=0;s.volume=0}s[tool]=tool==='tone'?null:tool==='hair'?0:-1;break
 case 'zone':s.zone=i;break
 case 'wear':s[tool]=tool==='tone'?color[i]:i;break
 case 'compare':compare=!compare;break
 case 'save':db.saved.unshift(structuredClone(s));if(!review)remember();return notice('造型已保存到相册')
 case 'humanize':step=0;return go('form')
 case 'sex':s.sex=i?'male':'female';break
 case 'prev':step--;break
 case 'profile':
  s.traits=s.traits.map((x,j)=>x.trim()||values[p][j+1])
  if(db.design[2]===2&&step<2){step++;break}return go('profile')
 case 'transform':return go('human')
 case 'mute':db.mute=!db.mute;remember();if(db.mute)voice.pause();if(page==='story')main.querySelector('.dialogue').innerHTML=subtitles(s);return settings()
 case 'begin':
  if(s.collected){
   Object.assign(s,{scene:0,line:1,result:'',choices:[],collected:false})
   delete s.greeting
  }
  go('story');return say(s)
 case 'reply':answer(s,i);return refreshBeat(s)
 case 'next':
  if(advanceStory(s)==='card')return go('card')
  return refreshBeat(s)
 case 'collection':return galleryView()
 case 'print':return inspectPrint(i)
 case 'saveprint':downloadPrint(i);return inspectPrint(i)
 case 'download':return downloadPrint(printIndex(s))
 case 'album':tab=page==='card'?2:page==='room'?1:0;return go('album')
 case 'tab':tab=i;break
 case 'restore':
  if(tab===0){p=db.self[i];return go('photo')}
  let saved=structuredClone((tab===1?db.saved:db.cards)[i]);p=saved.p;compare=false
  if(tab===2){viewedCard=saved;return go('card')}
  if(petWear.illustrated(p)&&saved.salon==null)Object.assign(saved,{salon:1,bathed:true,cut:0})
  db.looks[p]=saved;return go('room')
 }
 render()
}
let ready=false
if(page==='start'&&!location.hash.startsWith('#wear-'))render()
const boot=Promise.all([prepare(),sprites()]).then(()=>{
 ready=true
 if(page!=='start'||!main.querySelector('.landing'))render()
 else atelierMusic.update()
}).catch(e=>{
 console.error(e)
 dialog.close()
 main.innerHTML='<section class="arrival"><h2>造型间还没加载完</h2><button class="gold" type="button">重新加载</button></section>'
 main.querySelector('button').onclick=()=>location.reload()
})

