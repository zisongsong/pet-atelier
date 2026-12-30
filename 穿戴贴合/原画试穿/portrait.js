'use strict'
// The dress makers and the rig both use the 1672 x 941 approved illustration.
// Stage crops have headroom for the highest crown and space for a waving paw.
window.portraitFit=(()=>{
 const box=p=>p===5?{x:196,y:-62,w:1056,h:910}:{x:284,y:-62,w:1016,h:898}
 const cat=p=>p===5, hero=p=>p===0||cat(p), body=p=>cat(p)?portraitCat:portraitDog
 const cache=new Map(),icons=new Map()
 function use(k,make){
   if(cache.has(k))return cache.get(k)
   if(cache.size>=12)cache.delete(cache.keys().next().value)
   const a=make();cache.set(k,a);return a
 }
 function surface(p,draw){
   const {x,y,w,h}=box(p),a=canvas(w,h),g=brush(a)
   g.imageSmoothingQuality='high';g.translate(-x,-y);g.save();draw(g);g.restore()
   g.resetTransform();return a
 }
 const clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>clamp(t)**2*(3-2*clamp(t))
 function oval(g,x,y,w,h,a){
   g.save();g.translate(x,y);g.scale(w,h)
   const t=g.createRadialGradient(0,0,.02,0,0,1)
   t.addColorStop(0,'rgba(22,11,33,'+a+')');t.addColorStop(1,'rgba(19,14,33,0)')
   g.fillStyle=t;g.fillRect(-1,-1,2,2);g.restore()
 }
 function ground(g,p,shoe){
   if(cat(p)){
    oval(g,653,764,417,59,.54)
    oval(g,510,781,239,22,.7)
    oval(g,834,shoe?772:766,175,19,.9)
   }else{
    oval(g,740,734,397,49,.29)
    oval(g,607,shoe?726:720,116,17,.74);oval(g,830,shoe?747:740,106,15,.78)
    oval(g,1005,758,98,14,.33);oval(g,469,719,75,10,.21)
   }
 }
 // Groom the fur contour in a band outside the eyes. Sample the untouched
 // illustration at the inner edge to preserve iris, nose and neckline pixels.
 function fur(g,s,f){
   const C=cat(s.p),v=s.volume??s.hair??0,l=s.length||0
   if(!s.tone&&!v&&!l)return
   const [x0,y0,w,h]=f?f.region:C?[618,17,370,346]:[716,14,487,396]
   const [cx,cy]=f?f.head:C?[831,218]:[963,240]
   const b=f?{x:0,y:0}:box(s.p),raw=g.getImageData(x0-b.x,y0-b.y,w,h),a=raw.data,o=g.createImageData(w,h),out=o.data
   const tint=s.tone?.slice(1).match(/../g).map(x=>parseInt(x,16)),gain=(s.intensity??65)/68
   const grow=[0,.086,-.056][v],len=[0,-.09,.06][l]
   for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4){
    const x=i+x0,y=j+y0,dx=x-cx,dy=y-cy
    const scalp=f?ease((f.chin-y)/46)*ease((x-x0)/30)*ease((x0+w-x)/30):C?ease((341-y-.11*(x-800))/48)*ease((976-x)/65):ease((392-y+.22*(x-928))/54)
    const fringe=ease((Math.hypot(dx,dy*1.13)-(C?65:96))/(C?65:71))*scalp
    const fall=C?ease((y-140)/124):ease((y-173)/110)
    const tx=i-dx*(grow+len*(.38+.71*fall))*fringe,ty=j-dy*(grow*.76+len*(1-.6*fall))*fringe
    const u=Math.min(w-1.001,Math.max(0,tx)),r=Math.min(h-1.001,Math.max(0,ty)),iu=u|0,ir=r|0,z=(ir*w+iu)*4,xx=u-iu,yy=r-ir
    for(let n=0;n<4;n++){
     const m=z+n
     out[k+n]=(a[m]*(1-xx)+a[m+4]*xx)*(1-yy)+(a[m+4*w]*(1-xx)+a[m+4*w+4]*xx)*yy
    }
    if(!tint||!out[k+3]||!scalp)continue
    const ear=f?Math.max(...f.ears.map(([u,v])=>1-Math.hypot((x-u)/(C?60:107),(y-v)/(C?100:122)))):C?Math.max(1-Math.hypot((x-756)/96,(y-173)/109),1-Math.hypot((x-850)/39,(y-116)/71)):
      Math.max(1-Math.hypot((x-824)/104,(y-275)/134),1-Math.hypot((x-1114)/76,(y-194)/95))
    const top=f?ease((cy-y-12-.15*dx)/54):C?ease((186-y-.13*dx)/54):ease((223-y-.34*dx)/79)
    const eyes=f?Math.min(...f.eyes.map(([u,v,r])=>Math.hypot(x-u,y-v)-(r||0))):C?Math.min(Math.hypot(x-870,y-210),Math.hypot(x-924,y-190),Math.hypot(x-946,y-224)):Math.min(Math.hypot(x-940,y-260),Math.hypot(x-1024,y-215),Math.hypot(x-1024,y-295)-20)
    const a1=(s.zone===2?1:s.zone===1?top:ease(ear*1.8))*scalp*ease((eyes-16)/21)*gain
    const lum=(out[k]+2*out[k+1]+out[k+2])/1020
    for(let n=0;n<3;n++)out[k+n]+=a1*(C?(tint[n]-56)*Math.min(.53,lum*2)*(1-lum):(tint[n]-235)*.7*lum)
   }
   g.putImageData(o,x0-b.x,y0-b.y)
 }
 const hats=[
  [[829,236,158,141,-.59],[918,141,155,145,-.405],[923,175,211,152,-.42],[871,175,175,166,-.29]],
  [[766,214,119,110,-.46],[821,170,111,111,-.367],[824,188,141,106,-.36],[790,192,137,138,-.34]]
 ]
 function hatPose(s){
   const i=s.hat,C=cat(s.p),[x,y,w,h,angle]=hats[+C][i]
   const a=[0,1,-.7][s.volume??s.hair??0]+[0,-.98,.62][s.length||0]
   const dx=(x-(C?837:976))*.054*a,dy=(y-(C?218:240))*.08*a
   return [x+dx,y+dy,w,h,angle]
 }
 function accessory(g,s){
   const C=cat(s.p),i=s.hat,[x,y,w,h,angle]=hatPose(s)
   g.save();g.translate(x,y);g.rotate(angle)
   g.save();g.globalCompositeOperation='source-atop'
   oval(g,0,-h*[.5,.08,.28,.21][i],w*.49,h*.111,.42)
   g.restore()
   g.shadowColor='#200d2290';g.shadowBlur=5;g.shadowOffsetY=3
   g.drawImage(pieces['hat'+i],-w/2,-h,w,h)
   g.restore()
   if(C&&i!==0&&i!==3){
    const b=box(s.p)
    g.save();g.clip(new Path2D('M723 127 Q737 108 770 141 L801 167 Q790 203 737 231 Z'))
    g.drawImage(base(s),b.x,b.y);g.restore()
   }
 }
 // Project a photographed chain around the neck. The far end is shorter
 // and passes behind the ruff. The pendant retains its vertical drop.
 const jewels=[
  [[984,432,119,66],[993,446,133,63],[1016,460,155,52],[998,444,137,58],[988,438,132,62],[954,445,122,98]],
  [[920,357,152,45],[912,381,144,49],[931,373,154,43],[924,376,156,47],[910,370,143,57],[928,385,157,45]]
 ]
 // Centre stones are cut along the metal setting. String two chains of
 // independently shaded pearls onto the foreshortened sides of each collar.
 const settings=[
  'M179 84 L228 136 Q254 185 207 224 L191 256 L214 310 L183 354 L146 320 L171 257 L145 222 Q105 166 142 128Z',
  'M181 91 L204 115 Q267 153 219 212 L192 230 L218 311 L195 352 L154 352 L144 301 L170 244 C90 230 96 124 158 116Z',
  'M181 77 L203 130 L253 124 L226 153 L257 193 L204 186 L183 246 L218 313 L179 357 L142 307 L176 248 L151 190 L92 198 L131 156 L98 121 L156 130Z',
  'M181 65 L222 114 Q249 164 204 202 L197 257 L220 316 L181 356 L141 312 L164 249 L148 200 Q110 170 142 115Z'
 ]
 function jewel(g,s,profile){
   const C=cat(s.p),i=s.gem,[x,y,near,far]=profile||jewels[+C][s.cloth+1]
   const c=use('j'+[s.p,s.cloth,i,profile],()=>{
    const a=canvas(286,210),r=brush(a),silver=i===2
    r.translate(168,92);r.imageSmoothingQuality='high'
    const pearl=(x,y,radius,light,mid,dark)=>{
     const grad=r.createRadialGradient(x-radius*.34,y-radius*.48,0,x,y,radius)
     grad.addColorStop(0,light);grad.addColorStop(.3,mid);grad.addColorStop(.89,dark);grad.addColorStop(1,mid)
     r.fillStyle=grad;r.beginPath();r.arc(x,y,radius,0,Math.PI*2);r.fill()
    }
    const stone=['#edb1ab','#2a4584','#c0e7ff','#ad1e3a'][i],metal=silver?'#d7f3ff':'#ffdd94',edge=silver?'#526082':'#844120'
    for (let d of [-1,1]){
      const width=d<0?near:far,up=profile&&near===far?54:C?(d<0?40:47):(d<0?64:43)
      const pt=(t,strand)=>[d*width*(1-Math.pow(1-t,1.32)), -up*Math.pow(t,1.57)-11*(1-t)+Math.sin(t*Math.PI)*(strand?14:-7)]
      for(let n=0;n<2;n++){
       r.beginPath()
       for(let j=0;j<=40;j++)r.lineTo(...pt(j/40,n))
       r.lineWidth=n?2.4:4;r.strokeStyle=edge;r.stroke()
       r.lineWidth=n?.9:1.7;r.strokeStyle=metal;r.stroke()
       const m=Math.round(Math.hypot(width,up)/(n?6:7.5))
       for(let j=1;j<=m;j++){
        const t=j/m,[u,v]=pt(t,n),big=j%3===0&&!n,radius=(n?2.36:(big?6:3.7))*(1-.36*t)
        r.globalAlpha=ease((1.04-t)*7)
        pearl(u,v,radius,'#fff',i===0||i===3&&n?'#fff7e7':metal,edge)
        if(big)pearl(u,v,radius*.72,'#fff',stone,i===0?'#a66255':silver?'#5083ab':'#210d2b')
       }
       r.globalAlpha=1
      }
    }
    const scale=C?.418:.448
    r.scale(scale,scale);r.translate(-180,-[170,175,156,149][i])
    r.clip(new Path2D(settings[i]));r.drawImage(pieces['gem'+i],0,0)
    return a
   })
   g.save();g.shadowColor='rgba(29,10,19,.75)';g.shadowOffsetY=2;g.shadowBlur=3
   g.drawImage(c,x-168,y-92);g.restore()
 }
 function base(s){
   return use('base'+[s.p,s.cloth,s.volume,s.length,s.hair,s.zone,s.tone,s.intensity],()=>surface(s.p,g=>{
     body(s.p).draw(g,s.cloth);fur(g,s)
   }))
 }
 // Rigid accessories are composited before skinning, on the same grid as
 // their bone. This makes shoe and hat positions identical in the saved look.
 function compose(s){
   const b=box(s.p)
   return surface(s.p,g=>{
    g.drawImage(base(s),b.x,b.y)
    if(s.shoe>=0)portraitShoes.draw(g,s.p,s.shoe,false)
    if(s.gem>=0)jewel(g,s)
    if(s.hat>=0)accessory(g,s)
   })
 }
 let latest
 function look(s){
   const key=[s.p,s.cloth,s.hat,s.gem,s.shoe,s.hair,s.volume,s.length,s.zone,s.tone,s.intensity].join()
   if(latest?.key!==key)latest={key,c:compose(s)}
   return latest.c
 }
 function paint(s,out){
   const b=box(s.p),a=out||canvas(b.w,b.h),g=brush(a)
   g.clearRect(0,0,a.width,a.height);g.save()
   const z=Math.min(a.width/b.w,a.height/b.h)
   g.translate((a.width-b.w*z)/2,(a.height-b.h*z)/2);g.scale(z,z)
   g.translate(-b.x,-b.y)
   if(window.groomCoat){
     liveOrbit.ground(g,s.p,s.view||0,b);g.drawImage(groomCoat.still(s),b.x,b.y)
   }else{ground(g,s.p,s.shoe>=0);g.drawImage(look(s),b.x,b.y)}
   g.restore();return a
 }
 function icon(p,tool,i){
   const k=[p,tool,i].join()
   if(!icons.has(k)){
     if(tool==='shoe')icons.set(k,portraitShoes.icon(i).toDataURL())
     else{
       const piece=body(p).icon(i)
       icons.set(k,piece.toDataURL())
     }
   }
   return icons.get(k)
 }
 return {box,hero,look,hatPose,paint,icon,ground,fur,jewel,oval,surface}
})()
