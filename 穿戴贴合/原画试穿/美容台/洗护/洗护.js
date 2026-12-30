'use strict'
// This layer shares the source aspect ratio and object-fit of the pet. It stays
// transparent to pointer and keyboard input, even while the room is rebuilt.
window.groomWash = (() => {
  const { PI, sin, cos, floor, max, min, hypot } = Math, TAU = 2 * PI
  const unit = x => max(0, min(1, x))
  const ramp = (t,a,b) => { const q=unit((t-a)/(b-a)); return q*q*(3-2*q) }
  const mix = (a,b,t) => a+(b-a)*t
  const drawCanvas = (w,h) => Object.assign(document.createElement('canvas'), {width:w,height:h})
  const reduced = () => document.body.classList.contains('still') ||
    (typeof still === 'boolean' ? still : matchMedia('(prefers-reduced-motion: reduce)').matches)

  // Normalized points on the 500-wide render, in order from the nape to feet.
  // Each tuple holds [x, y, radius]. Tufts originate on the actual silhouette.
  const dog = {
    side:[[312,87,29],[269,166,22],[120,147,23],[170,213,36],[283,241,38],[145,282,23],[339,342,22]],
    front:[[251,78,29],[190,151,22],[143,275,22],[246,221,30],[269,275,28],[187,313,21],[282,343,21]],
    mask:[[346,162,63,54],[265,149,63,54]],cheek:[[116,194],[100,176]]
  }
  const cat = {
    side:[[290,124,16],[264,170,21],[185,255,25],[297,223,31],[397,189,15],[115,309,28],[222,333,24]],
    front:[[242,99,11],[208,155,17],[201,255,22],[242,210,27],[282,244,16],[148,323,20],[220,328,24]],
    mask:[[344,130,42,35],[250,130,43,34]],cheek:[[126,186],[119,176]]
  }
  function geometry(skin,stage,p) {
    const h = Math.round(500*skin.height/skin.width)
    const a = drawCanvas(500,h), ctx = a.getContext('2d',{willReadFrequently:true})
    ctx.drawImage(skin,0,0,500,h)
    const px = ctx.getImageData(0,0,500,h).data
    const solid = (x,y) => x>=0 && x<500 && y>=0 && y<h && px[(floor(y)*500+floor(x))*4+3]>112
    const head = p===5 ? cat : dog
    const f = unit(Number(stage.querySelector('.pet-motion')?.dataset.bearing||0)/2)
    const blend = (a,b) => a.map((v,i)=>mix(v,b[i],f))
    const lead = p===0 || p===5
    const face = lead ? blend(...head.mask) : [250,197,83,69]
    const edge = lead ? blend(...head.cheek) : [162,247]
    const spots = lead ? head.side.map((v,i)=>blend(v,head.front[i])) :
      [[246,124,26],[165,205,20],[322,239,22],[206,287,27],[267,337,34],[194,394,22],[289,456,20]]
    const safe = (x,y) => hypot((x-face[0])/face[2],(y-face[1])/face[3])
    // Snap lather to nearby opaque hair. The cropped cat's raised paw and
    // the dog's plume can both move away from the guide point when turning.
    const spotsOnFur = []
    for (const [cx,cy,r] of spots) {
      find: for(let d=0;d<=35;d+=4) for(let i=0;i<12;i++) {
        const x=cx+d*cos(TAU*i/12), y=cy+d*sin(TAU*i/12)
        if(safe(x,y)<1.18 || !solid(x,y)) continue
        spotsOnFur.push([x,y,r]);break find
      }
    }
    // Sample and smooth the cheek silhouette, following the ear toward the
    // ruff. Keep the blades outside the coat, even at the widest cut.
    const line=[]
    for(let j=0;j<=24;j++) {
      const y=mix(edge[0],edge[1],j/24)
      let x=floor(face[0])
      while(x>0&&!solid(x,y)) x--
      while(x>0&&solid(x,y)) x--
      if(x>0 && safe(x,y)>1) line.push([x,y])
    }
    const track=line.map(([x,y],j)=>{
      const group=line.slice(max(0,j-3),j+4)
      return [group.reduce((v,b)=>v+b[0],0)/group.length,y]
    })
    return {a,h,face,spots:spotsOnFur,track}
  }

  function disc(g,x,y,r,fill) {
    g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=fill;g.fill()
  }
  function shades(gradient,list) {
    for(const [at,fill] of list) gradient.addColorStop(at,fill)
    return gradient
  }
  // Paint reusable soap film, loose bubbles and drops once, not per frame.
  function sphere(kind) {
    const a=drawCanvas(92,92),g=a.getContext('2d')
    const foam=kind==='foam',drop=kind==='drop'
    g.translate(46,46)
    const colors=foam ?
      [[0,'#ffffffe8'],[.5,'#f6fffcbb'],[.83,'#b6e8f1ab'],[1,'#6993c396']] : drop ?
      [[0,'#f3feffce'],[.54,'#90d6ee90'],[.86,'#618bb0e6'],[1,'#426f9990']] :
      [[0,'#faeff809'],[.67,'#cbf0ff28'],[.87,'#bbe7fc6a'],[.96,'#eae1fc9f'],[1,'#92eaf295']]
    disc(g,0,0,40,shades(g.createRadialGradient(-8,-12,0,0,0,40),colors))
    const rim=shades(g.createLinearGradient(-26,-30,27,29),[
      [0,'#fff'],[.26,'#a1f6f1'],[.48,'#9bb5e2c0'],[.65,'#ffcfed'],[.88,'#ffedb9'],[1,'#fff']])
    g.strokeStyle=rim;g.lineWidth=2.4;g.stroke()
    g.lineCap='round'
    for(const [r,a,b,w,c] of [[33,3.73,4.46,4.9,'#ffffffed'],[35,4.64,4.76,2.5,'#fff'],[35,.39,1.44,4.2,'#ffffffe0'],[35,2.04,2.56,3.3,'#ffc8f1b4']]){
      g.beginPath();g.arc(0,0,r,a,b);g.lineWidth=w;g.strokeStyle=c;g.stroke()
    }
    disc(g,-27,-12,3.2,'#fffffff9')
    return a
  }
  function sprite(g,a,x,y,r,alpha,h=1) {
    if(alpha<.015||r<.35)return
    const k=r*1.15
    g.globalAlpha=unit(alpha);g.drawImage(a,x-k,y-k*h,k*2,k*2*h)
  }
  function spark(g,x,y,r,alpha) {
    if(alpha<=0||r<.1)return
    g.save();g.translate(x,y);g.globalAlpha=unit(alpha)
    disc(g,0,0,r*1.8,shades(g.createRadialGradient(0,0,0,0,0,r*1.8),[[0,'#fffacaed'],[1,'#fff7d200']]))
    g.scale(.72,1);g.fillStyle='#fffef2';g.beginPath();g.moveTo(0,-r)
    for(let i=0;i<4;i++){g.quadraticCurveTo(.115*r,-.115*r,r,0);g.rotate(PI/2)}
    g.closePath();g.fill();g.restore()
  }
  function shower(b,random) {
    const foam=sphere('foam'),film=sphere('film'),drop=sphere('drop')
    const lather=[],bubbles=[],water=[],shine=[]
    b.spots.forEach(([x,y,r],j)=>{
      // Stagger the clumps, then rinse from crown to paws at the reveal.
      const start=j*.032,rinse=.46+j*.035
      for(let i=0;i<21;i++) {
        const a=TAU*random(),d=Math.sqrt(random()),size=r*(.12+.33*random()**2)
        lather.push({x:x+1.19*r*d*cos(a),y:y+.59*r*d*sin(a),r:size,
          start:start+.096*random(),end:rinse+.084*random(),phase:a})
      }
      for(let i=0;i<5;i++) {
        const dx=(random()-.5)*2.4*r
        bubbles.push({x:x+dx,y:y+.32*r*(random()-.5),dx:dx*.7,r:3+random()**2*14,
          start:start+.22*random(),dy:52+110*random(),phase:random()*TAU})
        water.push({x:x+dx,y:y+random()*r,dx:dx*.35,r:1.8+random()*2.4,start:rinse+.07*random(),dy:55+random()*48})
      }
      shine.push({x:x+(random()-.5)*1.8*r,y:y-r*.6,r:5+random()*7,start:rinse+.045+random()*.065})
    })
    return (g,t)=>{
      const y=(b.h+155)*ramp(t,.35,.96)-68
      g.save()
      // A refracted wash passes only over the pet pixels. No fill is placed
      // over the room; the detached bubbles are painted after the mask.
      g.translate(245,y);g.rotate(-.22)
      const streak=shades(g.createLinearGradient(0,-63,0,63),[
        [0,'#ddfaff00'],[.35,'#7dd9ec32'],[.45,'#ccfafa7c'],[.52,'#fffbebaa'],[.6,'#97d8f491'],[1,'#9be4f900']])
      g.fillStyle=streak;g.fillRect(-370,-63,740,126)
      // Fine ripples break up the reflected light as it streams over fur.
      g.lineCap='round'
      for(let j=0;j<4;j++){
        g.beginPath()
        for(let u=-300;u<=300;u+=5){
          const z=8*j-14+6*sin(u*.038+t*17+j)+2*sin(u*.119-t*21)
          if(u===-300)g.moveTo(u,z)
          else g.lineTo(u,z)
        }
        g.strokeStyle=j===2?'#ffffffe0':'#cffcfd83';g.lineWidth=j===2 ? .95 : .6;g.stroke()
      }
      g.restore()
      g.globalCompositeOperation='destination-in';g.drawImage(b.a,0,0)
      g.globalCompositeOperation='source-over'
      for(const v of lather) {
        const grow=ramp(t,v.start,v.start+.12),wash=ramp(t,v.end,v.end+.146)
        const k=grow*(1-wash)
        const x=v.x+4*sin(t*21+v.phase),y=v.y-4*grow+2*cos(t*16+v.phase)+22*wash
        sprite(g,foam,x,y,v.r*k,.89*k)
        if(v.r>5) {
          sprite(g,foam,x-v.r*.96,y+v.r*.86,v.r*.33*k,.74*k)
          sprite(g,foam,x-v.r*.75,y+v.r*1.23,v.r*.18*k,.85*k)
        }
      }
      for(const v of bubbles){
        const u=unit((t-v.start)/.56),lift=u*(1.6-.6*u)
        const x=v.x+v.dx*lift+6*sin(v.phase+7*u),y=v.y-v.dy*lift
        sprite(g,film,x,y,v.r*ramp(u,0,.18),ramp(u,0,.15)*ramp(u,1,.7))
      }
      for(const v of water) {
        const u=unit((t-v.start)/.185)
        sprite(g,drop,v.x+v.dx*u,v.y+v.dy*u*u,v.r,sin(u*PI),1+u*.93)
      }
      for(const v of shine) {
        const k=sin(PI*unit((t-v.start)/.205))
        spark(g,v.x,v.y-6*k,v.r*k,k)
      }
    }
  }
  function scissors(g,x,y,angle,t,alpha) {
    g.save();g.globalAlpha=alpha;g.translate(x,y);g.rotate(angle)
    const gold=shades(g.createLinearGradient(-7,0,6,0),[[0,'#ae753b'],[.28,'#ffdd94'],[.64,'#fffcec'],[1,'#ce9250']])
    const metal=shades(g.createLinearGradient(0,-2,0,24),[[0,'#a2c9d5'],[.43,'#fffefb'],[.77,'#d1eafa'],[1,'#fff9d9']])
    for(const dir of [-1,1]){
      g.save();g.rotate(dir*(.035+.17*(1+cos(TAU*(t-.085)*4.9))))
      g.fillStyle=metal;g.strokeStyle='#6b6588';g.lineWidth=.77;g.lineJoin='round'
      g.beginPath();g.moveTo(0,-1);g.lineTo(.3,24);g.quadraticCurveTo(4.6*dir,14,2.6*dir,0);g.closePath();g.fill();g.stroke()
      for(const [color,w] of [['#854624',3.3],[gold,2.45]]) {
        g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(0,-6,-4.5*dir,-10)
        g.moveTo(-6*dir+4.7,-15);g.ellipse(-6*dir,-15,4.7,5.9,0,0,TAU)
        g.strokeStyle=color;g.lineWidth=w;g.stroke()
      }
      g.restore()
    }
    disc(g,0,0,4,'#9e682f');disc(g,0,0,3.55,gold);disc(g,0,0,1.85,'#74bfc2')
    disc(g,-.6,-.75,.92,'#fff');g.restore()
  }
  function cut(b,random,p) {
    if(b.track.length<2)return ()=>{}
    function path(u){
      const f=unit(u)*(b.track.length-1),j=min(floor(f),b.track.length-2)
      return b.track[j].map((v,i)=>mix(v,b.track[j+1][i],f-j))
    }
    const tufts=[]
    const fur=[['#b58c75','#fde7d7','#fffdf1'],['#9b5837','#fed596','#fff4c8'],['#1b1b23','#73534a','#ce9577'],
      ['#bc9b8e','#efe3dc','#fff9ee'],['#9292a2','#d6d3d7','#fcf9eb'],['#182034','#4a4965','#c8c2e0']][p]||['#baa4a1','#eee','#fff']
    for(let i=0;i<25;i++){
      const start=.17+.414*(i%3)/2+random()*.045
      const [x,y]=path(ramp(start,.08,.74))
      tufts.push({start,x:x-7,y:y+random()*13,drift:21+random()*58,fall:49+random()*51,spin:random()*TAU,span:.34+random()*.064,
        scale:.35+random()*.7,phase:random()*TAU})
    }
    return (g,t)=>{
      const u=ramp(t,.08,.74),[x,y]=path(u),[x0,y0]=path(u-.13),[x1,y1]=path(u+.13)
      const alpha=ramp(t,0,.15)*ramp(t,.81,.63)
      const angle=-Math.atan2(x1-x0,y1-y0)-.27
      const gap=11+19*(1-alpha)
      scissors(g,x-gap+15*sin(angle),y-15*cos(angle),angle,t,alpha)
      for(const v of tufts) {
        const q=unit((t-v.start)/v.span)
        if(q<=0 || q>=1) continue
        g.save();g.globalAlpha=ramp(q,0,.1)*ramp(q,1,.57)
        g.translate(v.x-v.drift*q*(1.68-.69*q)+4*sin(q*6+v.phase),v.y-11*q+v.fall*q*q)
        g.rotate(v.phase+q*v.spin);g.scale(v.scale,v.scale)
        g.lineCap='round'
        for(let i=0;i<3;i++) {
          g.strokeStyle=fur[i];g.lineWidth=[2.3,1.7,.87][i]
          g.beginPath();g.moveTo(-6,.8*i);g.quadraticCurveTo(-.7,-4+i,5+i,1.6*i);g.stroke()
        }
        g.restore()
      }
      for(const start of [.18,.39,.59]) {
        const q=unit((t-start)/.16),[sx,sy]=path(ramp(start,.08,.74))
        const k=sin(PI*q)
        spark(g,sx-8-12*q,sy+6-10*q,k*9,k)
      }
    }
  }

  let live
  function cancel() { live?.() }
  function play(stage,p,mode,onSwap,onDone) {
    cancel()
    const room=stage?.closest('main')||document
    const skin=stage?.querySelector('canvas.pet-skin')
    const swap=typeof onSwap==='function'?onSwap:()=>{}
    const done=typeof onDone==='function'?onDone:()=>{}
    if(!skin || !skin.width || !skin.height || reduced() || document.hidden) {
      swap();done();return ()=>{}
    }
    const trim=mode==='trim',duration=trim ? 1120 : 2200,mid=trim ? .39 : .475
    let seed=923+p*113
    const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
    let b
    try { b=geometry(skin,stage,p) } catch { swap();done();return ()=>{} }
    const paint=trim?cut(b,random,p):shower(b,random)
    const fx=drawCanvas(skin.width,skin.height),g=fx.getContext('2d')
    const [x,y,rx,ry]=b.face
    const protect=shades(g.createRadialGradient(0,0,.91,0,0,1.21),[[0,'#000'],[1,'#0000']])
    fx.className='groom-wash'
    fx.setAttribute('aria-hidden','true')
    fx.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;z-index:1'
    g.scale(fx.width/500,fx.height/b.h)
    stage.append(fx)
    let raf=0,swapped=false,refreshed=false
    const start=performance.now()
    function stop() {
      if(live!==stop)return
      live=null;cancelAnimationFrame(raf);fx.remove()
      document.removeEventListener('visibilitychange',visibility)
      window.removeEventListener('pagehide',stop)
    }
    function visibility() { if(document.hidden)frame(start+duration) }
    function frame(ms) {
      if(live!==stop)return
      if(!stage.isConnected)return stop()
      const t=reduced()?1:unit((ms-start)/duration)
      if(t>=mid&&!swapped) {
        swapped=true
        try { swap() } catch(err) { stop();throw err }
        if(live!==stop)return
        if(!stage.isConnected)stage=room.querySelector('.stage')
        if(!stage?.isConnected)return stop()
        // The rig's MutationObserver can mount its canvases a moment later.
        stage.append(fx)
      }
      if(t===1){stop();done();return}
      if(fx.parentNode!==stage)stage.append(fx)
      if(swapped&&!trim&&!refreshed){
        const clean=stage.querySelector('canvas.pet-skin')
        if(clean?.width&&clean.height) {
          const mask=b.a.getContext('2d')
          mask.globalCompositeOperation='copy'
          mask.drawImage(clean,0,0,500,b.h)
          refreshed=true
        }
      }
      g.clearRect(0,0,500,b.h)
      g.save();paint(g,t);g.restore()
      g.save();g.translate(x,y);g.scale(rx,ry)
      g.globalCompositeOperation='destination-out';g.fillStyle=protect;g.fillRect(-1.25,-1.25,2.5,2.5);g.restore()
      raf=requestAnimationFrame(frame)
    }
    live=stop
    document.addEventListener('visibilitychange',visibility)
    window.addEventListener('pagehide',stop)
    raf=requestAnimationFrame(frame)
    return stop
  }
  return {play,cancel}
})()
