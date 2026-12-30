/* 洗剪与试衣共用 play.js 的状态和事件，不另存一份造型。 */
;(() => {
  'use strict'
  const svg = d => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round">'+d+'</svg>'
  const icons = {
    turning: svg('<path d="M2 12h20M7 7l-5 5 5 5M17 7l5 5-5 5"/>'),
    trim: svg('<circle cx="5.5" cy="6.5" r="3.25"/><circle cx="5.5" cy="17.5" r="3.25"/><path d="M8 8.5 21 19M8 15.5 21 5"/>'),
    tone: svg('<path d="M12 2C10 5 5 10 5 14a7 7 0 1 0 14 0c0-4-5-9-7-12Zm-3 12q.2 2.5 2.5 3"/>'),
    compare: svg('<path d="M12 2v20M9 5H5q-2 0-2 2v10q0 2 2 2h4m6-14h4q2 0 2 2v10q0 2-2 2h-4"/>'),
    lock: svg('<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>'),
    wash: svg('<path d="M3 12h18v1q-.5 6-6 6H9q-5.5 0-6-6Zm3 9 1.5-2m10.5 2-1.5-2"/><circle cx="14.5" cy="5" r="2.5"/><circle cx="8" cy="8" r="1.5"/>'),
    round: svg('<circle cx="12" cy="12" r="9"/><path d="M8 10v1m8-1v1m-6 3q2 2 4 0"/>'),
    fluff: svg('<path d="M8 5a4 4 0 0 1 8 0 4 4 0 0 1 4 6 4 4 0 0 1-1 7 4 4 0 0 1-7 2 4 4 0 0 1-7-2 4 4 0 0 1-1-7 4 4 0 0 1 4-6Z"/>')
  }
  const button = (act, label, selected, disabled=false, hint='') =>
    '<button type="button" data-act="'+act+'"'+
    (selected === undefined ? '' : ' aria-pressed="'+selected+'"'+(selected?' class="on"':''))+
    (disabled?' disabled':'')+(hint?' aria-label="'+hint+'" title="'+hint+'"':'')+'>'+label+'</button>'
  const group = (cls, title, items) => '<div class="'+cls+'" role="group" aria-label="'+title+'">'+items+'</div>'
  function sample(s, i, label) {
    const src = window.groomCoat?.icon?.(s.p,i)
    const art = src ? '<img src="'+src+'" alt="" draggable="false">' : [icons.wash,icons.round,icons.trim,icons.fluff][i]
    return button('cut:'+i,'<span class="gpPicture">'+art+'</span>'+label, !!s.bathed && (s.cut||0)===i,
      false, s.bathed?label:(i?'洗澡后修剪成'+label:'洗澡吹干，保留原毛'))
  }
  function steps(clothes, washed) {
    const title = (index, label) => '<span aria-hidden="true">0'+index+'</span>'+label
    return group('gpSteps','造型步骤',
      button('salon:0',title(1,'洗澡修剪'),!clothes)+
      button('salon:1',title(2,'试穿衣饰')+(washed?'':icons.lock),clothes,!washed,washed?'':'洗澡后可试穿衣饰'))
  }
  function hair(s, original) {
    const labels = ['洗后原毛','圆脸','清爽短剪',s.p===5?'狮子鬃':'蓬松大耳']
    const cards = group('gpGrid gpCuts','修剪造型',labels.map((label,i)=>sample(s,i,label)).join(''))
    if (!s.bathed) return cards
    const setting = (key, name) => group('gpAdjust',name,'<span>'+name+'</span>'+
      [0,1,2].map(i=>original(key+':'+i)).join(''))
    return cards+setting('volume','毛量')+setting('length','长度')
  }
  function dye(original) {
    return group('gpZones','染色部位',[0,1,2].map(i=>original('zone:'+i)).join(''))+
      group('gpGrid gpDyes','选择染色',[0,1,2,3].map(i=>original('wear:'+i)).join(''))
  }
  function html(s, legacy) {
    if (s.p!==0 && s.p!==5) return legacy
    // 整个房间会重画。键盘选中后，焦点仍留在刚刚操作的按钮上。
    const active=document.activeElement
    if(active?.matches('.groomPanel button[data-act]:focus-visible')) {
      const last=active.dataset.act
      queueMicrotask(()=>{
        if(document.activeElement===document.body)
          Array.from(document.querySelectorAll('.groomPanel button:enabled')).find(b=>b.dataset.act===last)?.focus({preventScroll:true})
      })
    }
    // 复用既有衣架的实际素材、选中态和调色盘，模板不会挂到页面上。
    const tpl=document.createElement('template')
    tpl.innerHTML=legacy
    const controls=new Map([...tpl.content.querySelectorAll('button[data-act]')].map(b=>[b.dataset.act,b]))
    const original=act=>{
      const el=controls.get(act)
      if(!el)return ''
      el.type='button'
      el.setAttribute('aria-pressed',el.classList.contains('on')?'true':'false')
      return el.outerHTML
    }
    const washed=!!s.bathed, clothes=washed && s.salon===1
    const coloring=washed && !clothes && !!controls.get('tool:tone')?.classList.contains('on')
    const checking=!!controls.get('compare')?.textContent.includes('结束')
    const actions=(clearText,extra='')=>group('gpActions','造型操作',
      extra+button('clear',clearText)+button('compare',icons.compare+
        (checking?'结束对比':clothes?'试穿前后':'洗剪前后'),checking))
    const hint='<small class="gpHint">'+icons.turning+
      (checking?'拖动分隔线，查看前后变化':washed?'左右拖动转身 · 上滑互动':'先洗澡，再修剪 · 拖动可转身')+'</small>'
    let body
    if(clothes) {
      body=group('gpTools','衣饰类别',['cloth','hat','gem','shoe'].map(name=>original('tool:'+name)).join(''))+
        group('gpGrid gpClothes','试穿款式',[0,1,2,3].map(i=>original('wear:'+i)).join(''))+
        actions('取下',original('wear:4'))+hint
    } else {
      body=group('gpTools','美容项目',button('tool:hair',icons.trim+'修剪',!coloring)+
        button('tool:tone',icons.tone+(washed?'染色':'洗后染色'),coloring,!washed))+
        (coloring?dye(original):hair(s,original))+
        (washed?actions(coloring?'还原毛色':'还原毛型'):'')+hint
    }
    return '<aside class="rack groomPanel" aria-label="宠物造型" data-salon="'+
      (clothes?'dress':!washed?'wash':coloring?'tone':'hair')+'">'+steps(clothes,washed)+body+'</aside>'
  }
  window.groomPanel={html}
})()
