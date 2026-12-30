/* PET-007 · 从原照到舞台。只接收本地图片，既不提交图片，也不更改收藏。 */
;window.photoArrival = (() => {
  'use strict'
  const TAU = Math.PI*2, sin=Math.sin, cos=Math.cos
  const clip = x => Math.max(0,Math.min(1,x))
  const mix = (a,b,t) => a+(b-a)*t
  const step = (a,b,x) => {const t=clip((x-a)/(b-a));return t*t*(3-2*t)}
  const names = ['比熊','金毛','杜宾','布偶','银渐层','黑猫']
  // Eye-line landmarks in the six approved uncropped originals. Keep each
  // face legible after the blanket, wall and furniture have turned to light.
  const focus=[[.546,.44],[.483,.439],[.637,.297],[.746,.55],[.678,.335],[.568,.225]]
  const palette = [
    ['#ffabc7','#ffe5aa','#684256','#442440'],
    ['#ffd388','#ffecd0','#704448','#49263b'],
    ['#e6ae71','#fcd395','#342535','#120d20'],
    ['#96dbff','#eee1ff','#263055','#131837'],
    ['#b1cdff','#fff1bf','#3c4a6b','#18223d'],
    ['#a3baff','#ffc77b','#1c2454','#0b0e29']
  ]
  const rand = seed => () => ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const rect = ({left,x,top,y,width:w,height:h})=>({x:(left??x)+w/2,y:(top??y)+h/2,w,h})
  const valid = r => r?.width>0&&r?.height>0
  function fit(box,ratio) {
    const w=Math.min(box.w,box.h*ratio)
    return {x:box.x,y:box.y,w,h:w/ratio}
  }
  function surface(w,h,read=false) {
    const c=document.createElement('canvas')
    c.width=Math.ceil(w);c.height=Math.ceil(h)
    return c.getContext('2d',{willReadFrequently:read})
  }
  function picture(src) {
    return new Promise((resolve,reject)=>{
      if(!src)return reject(new Error('无照片'))
      const im=new Image()
      im.onload=()=>resolve(im); im.onerror=reject; im.src=src
    })
  }
  function glow(g,x,y,w,h,color,opacity) {
    if(opacity<=0||w<=0||h<=0)return
    g.save();g.translate(x,y);g.scale(w,h);g.globalAlpha*=opacity
    const a=g.createRadialGradient(0,0,0,0,0,1)
    a.addColorStop(0,color);a.addColorStop(.31,color+'aa');a.addColorStop(.62,color+'36');a.addColorStop(1,color+'00')
    g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore()
  }
  function sprite(color,star) {
    const g=surface(92,92)
    g.translate(46,46)
    glow(g,0,0,45,45,color,.31)
    glow(g,0,0,18,18,color,.77)
    glow(g,0,0,8,8,'#ffffff',1)
    g.fillStyle='#fffbe4'
    g.beginPath()
    if(star){
      for(let i=0;i<4;i++){
        g.moveTo(0,-41);g.bezierCurveTo(3,-4,3,-4,41,0);g.lineTo(0,0);g.closePath();g.rotate(Math.PI/2)
      }
    }else g.arc(0,0,4.8,0,TAU)
    g.fill()
    return g.canvas
  }
  function stamp(g,im,x,y,w,h=w) {g.drawImage(im,x-w/2,y-h/2,w,h)}
  function line(g,x,y,x1,y1){
    g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.stroke()
  }
  function diamond(g,x,y,r) {
    g.beginPath();g.moveTo(x,y-r);g.lineTo(x+.65*r,y);g.lineTo(x,y+r);g.lineTo(x-.65*r,y);g.closePath();g.fill()
  }
  // A butterfly for the castle, a blossom for the garden, both cut from the gold wire of the frame.
  function crest(g,x,y,size,day,phase){
    g.save();g.translate(x,y);g.scale(size,size)
    const fill=g.createLinearGradient(0,-18,0,12)
    fill.addColorStop(0,'#fff7d4');fill.addColorStop(.5,day?'#ffced1':'#ffe2a6');fill.addColorStop(1,day?'#df928f':'#d6964f')
    g.fillStyle=fill;g.strokeStyle='#fff4cd';g.lineWidth=.85
    g.shadowBlur=9;g.shadowColor=day?'#ffc4a9':'#ffbb65'
    if(day){
      for(let j=0;j<5;j++){
        g.rotate(TAU/5);g.beginPath()
        g.moveTo(0,0);g.bezierCurveTo(-7,-3,-8,-12,-2,-14);g.lineTo(0,-12);g.lineTo(2,-14);g.bezierCurveTo(8,-12,7,-3,0,0)
        g.fill();g.stroke()
      }
    }else{
      for(const side of [-1,1]){
        g.save();g.scale(side*(.9+.1*cos(phase)),1)
        g.beginPath();g.moveTo(0,2);g.bezierCurveTo(4,-8,10,-15,20,-15)
        g.bezierCurveTo(18,-9,19,-1,7,2);g.bezierCurveTo(16,4,10,13,6,12);g.quadraticCurveTo(3,10,0,2)
        g.fill();g.stroke();line(g,0,1,15,-10);line(g,0,2,8,9)
        g.beginPath();g.moveTo(0,2);g.quadraticCurveTo(0,-6,5,-8);g.stroke()
        g.restore()
      }
    }
    g.fillStyle='#fffceb';diamond(g,0,1,3.8);g.restore()
  }
  function frame(g,b,r,alpha,unit,day,t,star) {
    if(!alpha)return
    const x=b.x-b.w/2,y=b.y-b.h/2
    g.save();g.globalAlpha=alpha
    const grad=g.createLinearGradient(x,y,x+b.w,y+b.h)
    for(const [k,c] of [[0,'#ffedac'],[.32,'#fff5d8'],[.5,'#c9945e'],[.84,'#fff8d7'],[1,'#ebb47b']])grad.addColorStop(k,c)
    g.lineWidth=1.45;g.strokeStyle=grad;g.fillStyle=grad
    g.beginPath();g.roundRect(x-1,y-1,b.w+2,b.h+2,r+1);g.stroke()
    const open=step(230,600,t)
    if(open>0){
      g.globalAlpha=.74*alpha*open;g.lineWidth=.84
      const gap=4.7*unit
      g.beginPath();g.roundRect(x-gap,y-gap,b.w+gap*2,b.h+gap*2,r+gap);g.stroke()
      for(const i of [-1,1])for(const j of [-1,1]){
        g.save();g.translate(b.x+b.w*.5*i,b.y+b.h*.5*j);g.scale(-i*unit,-j*unit)
        g.beginPath();g.moveTo(-5,53);g.bezierCurveTo(-10,16,-17,-18,31,-5);g.bezierCurveTo(24,-4,-7,-1,-8,17)
        g.stroke();diamond(g,-7,-7,4);diamond(g,-5,42,2.7);diamond(g,46,-5,2.7)
        g.restore()
      }
      g.globalAlpha=alpha*open
      crest(g,b.x,y-23*unit,unit,day,t*.004)
      for(const i of [-1,1]){
        g.save();g.translate(b.x,y-20*unit);g.scale(i*unit,unit)
        g.beginPath();g.moveTo(19,3);g.bezierCurveTo(49,-7,60,6,102,10);g.quadraticCurveTo(79,9,62,11);g.stroke()
        diamond(g,41,0,3.3);diamond(g,54,2,1.6);g.restore()
      }
      const k=clip((t-600)/2190)
      for(const sign of [-1,1]){
        const d=k*(b.w*.5+b.h),sx=Math.min(b.w*.5,d),sy=Math.max(0,d-b.w*.5)
        g.globalAlpha=alpha*open*sin(Math.PI*k)
        stamp(g,star,b.x+sx*sign,y-1+sy,33*unit)
      }
    }
    g.restore()
  }
  // Read only the transparent local illustration. File URLs of the photographs
  // need no cross-origin pixel access: drawImage copies each patch directly.
  function cloud(im,source,random,[fx,fy],reach) {
    const w=186,h=Math.round(w*im.height/im.width),g=surface(w,h,true)
    g.drawImage(im,0,0,w,h)
    const data=g.getImageData(0,0,w,h).data, edge=[],body=[]
    const inside=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&data[(x+y*w)*4+3]>124
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      if(!inside(i,j))continue
      const point=[(i+.5)/w-.5,(j+.5)/h-.5]
      if(!inside(i-1,j)||!inside(i+1,j)||!inside(i,j-1)||!inside(i,j+1))edge.push(point)
      else body.push(point)
    }
    if(!edge.length)throw Error('立绘无轮廓')
    if(!body.length)body.push(...edge)
    const nx=Math.round(Math.sqrt(2200*source.width/source.height)),ny=Math.round(2200/nx),pts=[]
    const direction=(x,y)=>Math.atan2(y,x)
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const u=(i+.5)/nx-.5,v=(j+.5)/ny-.5
      pts.push({u,v,i,j,angle:direction(u,v),d:Math.hypot(u+.5-fx,v+.5-fy)/reach})
    }
    pts.sort((a,b)=>a.angle-b.angle)
    const targets=pts.map(()=>{
      const rim=random()>.38,deck=rim?edge:body,[x,y]=deck[Math.floor(random()*deck.length)]
      return {x,y,rim,angle:direction(x,y)+random()*.12}
    }).sort((a,b)=>a.angle-b.angle)
    for(let i=0;i<pts.length;i++){
      const pt=pts[i],to=targets[i]
      pt.x=to.x;pt.y=to.y;pt.rim=to.rim
      pt.noise=random();pt.depth=random()
      pt.begin=3250+Math.max(0,1-pt.d)*565+83*pt.noise
      pt.end=4210+pt.depth*378+90*to.y
      pt.spread=(.04+.29*pt.depth)*(pt.noise>.11?1:-1)
      pt.size=.5+random()**3
    }
    // Soft light volume derived from the actual alpha, including ears, raised paws and shoes.
    const silhouette=surface(w,h)
    silhouette.drawImage(im,0,0,w,h);silhouette.globalCompositeOperation='source-in'
    silhouette.fillStyle='#fff0c9';silhouette.fillRect(0,0,w,h)
    const aura=surface(w+56,h+56)
    for(const radius of [12,3.4]){
      aura.filter='blur('+radius+'px)';aura.drawImage(silhouette.canvas,28,28)
    }
    aura.filter='none';aura.globalCompositeOperation='destination-out'
    aura.drawImage(silhouette.canvas,28,28)
    // A soft aperture on each sample lets the photograph lose focus into
    // coloured bokeh. A single masked atlas keeps this out of the frame loop.
    const cell=16,patches=surface(nx*cell,ny*cell),aperture=surface(cell,cell)
    glow(aperture,8,8,7.9,7.9,'#ffffff',1)
    patches.drawImage(source,0,0,nx*cell,ny*cell)
    patches.globalCompositeOperation='destination-in'
    patches.fillStyle=patches.createPattern(aperture.canvas,'repeat')
    patches.fillRect(0,0,nx*cell,ny*cell)
    return {pts,nx,ny,aura:aura.canvas,sil:silhouette.canvas,atlas:patches.canvas,cell}
  }
  function dissolve(g,cloud,from,to,t,unit,lamp) {
    const {pts,nx,ny,atlas,cell}=cloud
    const spread=Math.min(from.w,from.h*1.3,to.h*1.75)
    g.save()
    for(const a of pts){
      if(t<a.begin||t>4920)continue
      const u=clip((t-a.begin)/(a.end-a.begin)),j=u*u*(3-2*u),arc=sin(Math.PI*j)
      const r=spread*arc*a.spread,theta=a.angle+j*2.7+.62*a.depth
      const x=mix(from.x+a.u*from.w,to.x+a.x*to.w,j)+cos(theta)*r
      const y=mix(from.y+a.v*from.h,to.y+a.y*to.h,j)+sin(theta)*r-arc*spread*.08
      if(u<.48){
        const size=(1-step(.04,.48,u))
        const w=from.w/nx*size*(1.45+a.depth),h=from.h/ny*size*(1.45+a.depth)
        g.globalAlpha=.64*size*step(0,.08,u)*(1-step(3670,3930,t))
        g.drawImage(atlas,a.i*cell,a.j*cell,cell,cell,x-w*.5,y-h*.5,w,h)
      }
      const power=step(0,.13,u)*(1-step(a.end+(a.rim?115:15),a.end+(a.rim?430:230),t))
      if(!power)continue
      g.globalAlpha=power*(.57+.43*sin(t*.008+a.noise*50)**2)
      const l=a.size*unit*(6.6+arc*8.4+(a.rim?3.4:0))
      stamp(g,a.noise>.986?lamp.star:a.noise>.33?lamp.gold:lamp.cool,x,y,l,l)
    }
    g.restore()
  }
  function field(g,b,t,tone,unit,dust,lamp,alpha){
    if(!alpha)return
    const a=Math.max(b.w*.61,b.h*.52),h=Math.max(b.h*.78,b.w*.367)
    g.save();g.translate(b.x,b.y)
    g.globalAlpha=alpha
    g.globalCompositeOperation='lighter'
    glow(g,0,-b.h*.21,a*1.45,h*1.28,tone[0],.12)
    for(let i=0;i<3;i++){
      const sign=i===1?-1:1,spin=t*.00016*sign
      g.save();g.rotate([-.21,.31,-.42][i]+.07*sin(spin*2))
      const w=a*(1+.075*i),r=h*(1-i*.065)
      g.lineWidth=.76*unit;g.strokeStyle=tone[i%2]
      g.globalAlpha=alpha*(i===0?.41:.21)
      g.beginPath();g.ellipse(0,0,w,r,0,.25+spin,5.99+spin);g.stroke()
      for(let m=0;m<14;m++){
        const angle=spin+TAU*m/14+i
        g.globalAlpha=alpha*(.38+.42*sin(angle*5+t*.002)**2)
        const x=cos(angle)*w,y=sin(angle)*r
        if(m%5===0)stamp(g,lamp.star,x,y,16*unit)
        else {g.fillStyle=tone[1];diamond(g,x,y,2.3*unit)}
      }
      g.restore()
    }
    for(const v of dust){
      g.globalAlpha=alpha*(.16+.54*sin(t*.0011+v.z*10)**2)
      const x=a*1.7*v.x+unit*17*sin(t*.0008+v.z*5),y=h*1.9*v.y-t*.009*v.z
      const d=(v.z>.92?31:v.z>.75?9:4.2+6*v.z)*unit
      stamp(g,v.z>.92?lamp.cool:v.z>.87?lamp.star:lamp.gold,x,y,d)
    }
    g.restore()
  }
  // Original photo stays sharp throughout the hold. Only the periphery
  // dissolves first, leaving the face in focus for the last part of the sweep.
  function photograph(g,im,b,r,ox,oy,alpha,release,eye,reach) {
    if(alpha<=0)return
    const w=im.width,h=im.height,s=Math.max(b.w/w,b.h/h)
    g.save();g.globalAlpha=alpha
    g.beginPath();g.roundRect(b.x-b.w/2,b.y-b.h/2,b.w,b.h,r);g.clip()
    g.drawImage(im,b.x-b.w/2+(b.w-w*s)*ox,b.y-b.h/2+(b.h-h*s)*oy,w*s,h*s)
    if(release>0) {
      g.globalCompositeOperation='destination-in'
      g.translate(b.x,b.y);g.scale(b.w,b.h);g.globalAlpha=1
      const limit=Math.max(.001,reach*(1-release)),fx=eye[0]-.5,fy=eye[1]-.5
      const ramp=g.createRadialGradient(fx,fy,Math.max(0,limit-.16),fx,fy,limit+.09)
      ramp.addColorStop(0,'white');ramp.addColorStop(1,'transparent')
      g.fillStyle=ramp;g.fillRect(-.51,-.51,1.02,1.02)
      // If the face is high or off centre the radial mask meets the boundary.
      // Feather all four sides before the wire frame loses its light.
      for(const axis of [0,1]){
        const edge=g.createLinearGradient(-.5*axis,-.5*(1-axis),.5*axis,.5*(1-axis))
        const band=.2*step(0,.55,release)
        edge.addColorStop(0,'transparent');edge.addColorStop(band,'white')
        edge.addColorStop(1-band,'white');edge.addColorStop(1,'transparent')
        g.fillStyle=edge;g.fillRect(-.51,-.51,1.02,1.02)
      }
    }
    g.restore()
  }
  function caustics(g,b,t,unit,tone) {
    const strength=step(3410,4140,t)*(1-step(4170,4940,t))
    if(!strength)return
    g.save();g.globalCompositeOperation='lighter'
    g.translate(b.x,b.y)
    g.globalAlpha=strength
    glow(g,0,0,b.w*.92,b.h*.9,tone[0],.29)
    glow(g,0,-b.h*.12,b.w*.52,b.h*.86,tone[1],.31)
    for(let i=0;i<4;i++){
      const u=(t-3800)*.001,angle=(i%2?1:-1)*(.32-.33*u)
      g.save();g.rotate(angle)
      g.translate(0,b.h*(sin(u*3+i*2)*.3-.05))
      const width=b.w*(.69+.2*cos(i))
      glow(g,0,0,width,unit*(4+2*i),tone[i%2],.165)
      glow(g,0,0,width,unit*33,tone[i%2],.09)
      g.restore()
    }
    g.restore()
  }
  function title(g,b,label,k,alpha) {
    if(!alpha)return
    const size=Math.max(15,Math.round(19*k))
    g.save();g.translate(b.x,b.y+b.h/2+35*k+5);g.globalAlpha=alpha
    g.font='500 '+size+'px "Songti SC","STSong",serif'
    g.textAlign='center';g.textBaseline='middle'
    const spacing=size*.105
    g.fillStyle='#fff0ce';g.strokeStyle='#efd09a'
    g.shadowColor='#181229';g.shadowBlur=8
    const chars=[...label],w=g.measureText(label).width+spacing*(chars.length-1)
    let x=-w/2
    for(const c of chars){
      const cw=g.measureText(c).width
      g.fillText(c,x+cw/2,0);x+=cw+spacing
    }
    for(const sign of [-1,1]){
      const d=sign*(w/2+13)
      diamond(g,d,0,3*k);g.globalAlpha=.7*alpha
      line(g,d+6*sign,0,d+40*k*sign,0)
      g.globalAlpha=alpha
    }
    g.restore()
  }
  function scene(canvas,veil,im,pet,opts) {
    const {p=5,demo=false,still=false,originRadius=14,originX=p===5?.60:.5,originY=.5}=opts
    const g=canvas.getContext('2d'),tone=palette[p]||palette[5]
    const random=rand((p+1)*938),day=p===0||p===1||p===4
    const lamp={gold:sprite(tone[1],false),cool:sprite(tone[0],false),star:sprite('#ffe1a0',true)}
    const stars=Array.from({length:234},()=>({x:random()*2-1,y:random()*2-1,z:random()}))
    const eye=focus[p]||[.5,.5]
    const reach=Math.hypot(.5+Math.abs(eye[0]-.5),.5+Math.abs(eye[1]-.5))+.09
    const points=still?null:cloud(pet,im,random,eye,reach)
    const label=(names[p]||'宠物')+'  ·  '+(demo?'照片已导入':'我的宠物')
    const layer=surface(1,1)
    let width,height,unit,src,photo,target,dpr,scale=1
    function layout(initial) {
      width=canvas.clientWidth;height=canvas.clientHeight
      dpr=Math.max(1,Math.min(devicePixelRatio||1,2,Math.sqrt(2950000/(width*height))))
      canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr)
      g.setTransform(dpr,0,0,dpr,0,0)
      g.imageSmoothingQuality='high'
      unit=Math.max(.69,Math.min(1.18,width/800,height/660))
      const portrait=width<height*.92
      const box={x:width*.5,y:height*(portrait?.466:.481),w:width*(portrait?.874:.77),h:Math.min(height*.675,height-96*unit)}
      photo=fit(box,im.width/im.height)
      src=initial&&valid(opts.from)?rect(opts.from):{...photo}
      const current=document.querySelector('main .stage')?.getBoundingClientRect()
      const stage=initial&&valid(opts.stage)?opts.stage:valid(current)?current:opts.stage
      target=fit(valid(stage)?rect(stage):box,pet.width/pet.height)
      scale=Math.min(dpr,1400/photo.w,1400/photo.h)
      layer.canvas.width=Math.round(photo.w*scale);layer.canvas.height=Math.round(photo.h*scale)
      layer.setTransform(scale,0,0,scale,0,0)
    }
    layout(true)
    function draw(now) {
      const t=still?800:now-600*step(900,3540,now)
      const clock=still?800:now
      const enter=still?1:step(0,620,t)
      const leave=still?step(3270,3640,now):step(4260,5290,t)
      const light=still?1-step(3260,3540,now):1-step(3580,4530,t)
      const r0=Math.min(originRadius,src.w/2,src.h/2)
      const radius=still?6:mix(r0,6*unit,enter)
      const b=enter>=1?photo:{
        x:mix(src.x,photo.x,enter),
        y:mix(src.y,photo.y,enter)-sin(enter*Math.PI)*Math.min(height*.064,42),
        w:mix(src.w,photo.w,enter),h:mix(src.h,photo.h,enter)
      }
      // The live stage owns the floor reflection and the butterfly. Let it
      // appear underneath the same aligned poster before removing this layer.
      const handoff=opts.reveal?(still?step(3360,3600,now):step(4540,5180,t)):0
      opts.reveal?.(handoff)
      veil.style.opacity=String(1-leave)
      g.clearRect(0,0,width,height)
      if(light>0){
        field(g,photo,clock,tone,unit,stars,lamp,light*enter)
        const opacity=still?light:1-step(3560,4050,t)
        const release=still?0:(t-3250)/670
        if(opacity>0){
          g.save()
          g.shadowBlur=25*unit;g.shadowColor='#11092090';g.shadowOffsetY=9*unit
          g.globalAlpha=opacity;g.fillStyle=tone[3]
          if(release<=0) {
            g.beginPath();g.roundRect(b.x-b.w/2,b.y-b.h/2,b.w,b.h,radius);g.fill()
            photograph(g,im,b,radius,originX,originY,opacity,0)
          } else {
            const box={x:b.w/2,y:b.h/2,w:b.w,h:b.h}
            layer.clearRect(0,0,b.w+1,b.h+1)
            photograph(layer,im,box,radius,originX,originY,1,release,eye,reach)
            g.drawImage(layer.canvas,b.x-b.w/2,b.y-b.h/2,b.w,b.h)
          }
          g.restore()
        }
        const f=still?light:1-step(3130,3500,t)
        frame(g,b,radius,f,unit,day,clock,lamp.star)
        title(g,b,label,unit,f*step(360,690,t))
      }
      const reveal=still?step(3290,3630,now):step(3910,4680,t)
      if(!still){
        caustics(g,target,t,unit,tone)
        const pulse=step(3620,4320,t)*(1-step(4350,5130,t))
        if(pulse>0){
          g.save();g.globalAlpha=pulse*.84
          stamp(g,points.aura,target.x,target.y,target.w*points.aura.width/points.sil.width,target.h*points.aura.height/points.sil.height)
          g.globalAlpha=step(3850,4170,t)*(1-step(4180,4620,t))*.72
          stamp(g,points.sil,target.x,target.y,target.w,target.h)
          g.restore()
        }
      }
      if(reveal>0){
        g.save();g.globalAlpha=reveal*(1-step(.63,1,handoff))
        g.shadowColor='#14132c66';g.shadowBlur=16*dpr;g.shadowOffsetY=13*dpr
        stamp(g,pet,target.x,target.y,target.w,target.h)
        g.restore()
      }
      if(!still&&t>3250&&t<4950)dissolve(g,points,photo,target,t,unit,lamp)
      if(!still&&t>4100&&t<4950){
        const k=step(4100,4950,t)
        g.save();g.globalAlpha=sin(k*Math.PI)*.46
        glow(g,target.x,target.y+target.h*(k-.5),target.w*.56,unit*33,tone[1],.36)
        glow(g,target.x,target.y+target.h*(k-.5),target.w*.47,unit*4,'#fff3d1',.44)
        g.restore()
      }
    }
    return {draw,layout}
  }
  let active=null
  function start(opts) {
    active?.cancel()
    const {photo,actor,still=false,done}=opts
    const overlay=document.createElement('div')
    overlay.className='photo-arrival'
    overlay.setAttribute('role','dialog')
    overlay.setAttribute('aria-label','照片进入试衣间')
    overlay.setAttribute('aria-modal','true')
    overlay.style.cssText='position:fixed;inset:0;z-index:2147483000;overflow:hidden;isolation:isolate;touch-action:none;overscroll-behavior:none'
    overlay.innerHTML='<div class="arrival-veil"></div><canvas aria-hidden="true"></canvas><button type="button" class="arrival-skip" aria-keyshortcuts="Escape" title="跳过 (Esc)">跳过 <svg width="15" height="14" viewBox="0 0 16 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 2l7 5-7 5z M13 2v10"/></svg></button>'
    const [veil,canvas,skip]=overlay.children
    const tone=palette[opts.p]||palette[5]
    veil.style.cssText='position:absolute;inset:0;backdrop-filter:blur(17px) saturate(1.24);-webkit-backdrop-filter:blur(17px) saturate(1.24);background:radial-gradient(ellipse at 50% 42%,'+tone[2]+'44,'+tone[3]+'9a 65%,'+tone[3]+'ef)'
    canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
    skip.style.cssText='display:inline-flex;align-items:center;gap:8px;position:absolute;top:max(13px,env(safe-area-inset-top));right:max(3vw,14px,env(safe-area-inset-right));height:43px;padding:0 16px;border:1px solid #ffe6b370;color:#ffefcc;background:#151530aa;letter-spacing:.08em;line-height:1;touch-action:manipulation'
    // Paint the selected crop synchronously while the transparent actor decodes.
    let cover=null
    if(!still&&valid(opts.from)&&photo){
      const r=rect(opts.from)
      cover=document.createElement('img')
      cover.alt=''
      cover.style.cssText='position:absolute;object-fit:cover;pointer-events:none;left:'+(r.x-r.w/2)+'px;top:'+(r.y-r.h/2)+'px;width:'+r.w+'px;height:'+r.h+'px;border-radius:'+(opts.originRadius??14)+'px;object-position:'+((opts.originX??(opts.p===5?.6:.5))*100)+'% '+((opts.originY??.5)*100)+'%'
      cover.src=photo;overlay.insertBefore(cover,canvas)
    }
    document.body.append(overlay)
    const duration=still?3650:5950
    let raf=0,time=0,last=null,ended=false,paused=false,view=null
    const previous=document.activeElement
    const state={cancel,seek,resume,duration,get time(){return time}}
    active=state
    const timeout=setTimeout(cancel,7000)
    skip.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();cancel()})
    window.addEventListener('keydown',key,true)
    window.addEventListener('resize',resize)
    window.addEventListener('pagehide',cancel)
    document.addEventListener('visibilitychange',visible)
    overlay.addEventListener('wheel',e=>e.preventDefault(),{passive:false})
    skip.focus({preventScroll:true})
    function key(e) {
      if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();cancel()}
      else if(e.key==='Tab'){e.preventDefault();skip.focus({preventScroll:true})}
    }
    function visible() {last=null}
    function resize() {
      if(view&&!ended){view.layout(false);paint(time)}
    }
    function cancel(){
      if(ended)return
      ended=true;cancelAnimationFrame(raf);clearTimeout(timeout)
      window.removeEventListener('keydown',key,true)
      window.removeEventListener('resize',resize)
      window.removeEventListener('pagehide',cancel)
      document.removeEventListener('visibilitychange',visible)
      overlay.remove()
      if(previous?.isConnected&&previous!==document.body)previous.focus({preventScroll:true})
      if(active===state)active=null
      view=null
      done?.()
    }
    function paint(ms) {
      if(ended||!view)return
      time=Math.min(duration,Math.max(0,ms))
      try {
        if(time>=duration){cancel();return}
        view.draw(time)
        skip.style.opacity=String(1-(still?step(3040,3260,time):step(4700,4910,time)))
      } catch(err){console.warn('入场画面已略过',err);cancel()}
    }
    function arrivalFrame(ts){
      if(ended||paused)return
      const delta=last===null?0:Math.max(0,Math.min(90,ts-last))
      last=ts
      if(still&&time+delta<3250)time+=delta
      else paint(time+delta)
      if(!ended)raf=requestAnimationFrame(arrivalFrame)
    }
    async function seek(ms) {
      paused=true;cancelAnimationFrame(raf)
      await ready
      if(!ended)paint(ms)
      return time
    }
    function resume() {
      if(ended||!paused)return
      paused=false;last=null
      if(view)raf=requestAnimationFrame(arrivalFrame)
    }
    const ready=Promise.all([picture(photo),picture(actor)]).then(([im,pet])=>{
      if(ended)return
      clearTimeout(timeout)
      view=scene(canvas,veil,im,pet,opts);cover?.remove();cover=null;paint(0)
      if(!ended&&!paused)raf=requestAnimationFrame(arrivalFrame)
    }).catch(cancel)
    return cancel
  }
  return {start,seek:ms=>active?.seek(ms),resume:()=>active?.resume(),cancel:()=>active?.cancel(),
    get active(){return !!active},get duration(){return active?.duration??5950},get time(){return active?.time??0}}
})()
