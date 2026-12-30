'use strict'
// Light for the two additional poses. The approved profile stays untouched.
// Work in the original 1000px still before grooming, accessories or rigging.
window.coatLight=(()=>{
 const refs=new Map()
 let overlay
 // Crops enclose the complete bare coat of each figure, including loose hairs.
 const poses={
  15:{rect:[112,124,730,804],eyes:[[603,281,27,21],[670,258,18,21]]},
  25:{rect:[104,130,598,780],eyes:[[460,294,25,21],[541,294,25,21]]},
  10:{rect:[100,110,754,804],eyes:[[592,338,25,23],[688,289,24,22]]},
  20:{rect:[142,100,610,814],eyes:[[474,325,26,24],[574,283,25,22]]}
 }
 // The profile has cool off-black shadows, blue reflected light in the
 // guard hairs and a low amber band in the iris. Leave catchlights white.
 function ramp(v){return v<=0?0:v>=1?1:v*v*(3-2*v)}
 function lut(points){
  const c=new Float32Array(256)
  let j=1
  for(let i=0;i<256;i++){
   while(i>points[j][0])j++
   const [x,a]=points[j-1],[y,b]=points[j]
   c[i]=a+(i-x)*(b-a)/(y-x)-i
  }
  return c
 }
 const night=lut([[0,0],[10,9],[20,14],[30,20],[40,28],[56,39],[80,58],[106,88],[132,124],[157,163],[207,222],[238,247],[255,255]])
 const cool=lut([[0,0],[20,22],[40,43.6],[74,79],[118,126],[170,181],[223,230],[255,255]])
 const ivory=lut([[0,0],[94,94],[136,133],[179,173],[206,200],[225,220],[236,234],[246,247],[255,255]])
 function eyeMask(x,y,eyes){
  let a=0
  for(let k=0;k<2;k++){
   const e=eyes[k],u=(x-e[0])/e[2],w=(y-e[1])/e[3]
   a=Math.max(a,ramp((1.6-u*u-w*w)*1.35))
  }
  return a
 }
 function calibrate(src,p,v,pose){
  const {rect:[left,top,W,H],eyes}=pose,cat=p===5,mid=v===1
  const dst=src.slice(),wide=4*W,far=wide*3
  // Three-quarter black fur is optically softer than the profile. Reinforce
  // local luminance contrast only. No displacement, blur or alpha edits.
  for(let y=top,j=0;y<top+H;y++)for(let x=left;x<left+W;x++,j+=4){
   if(src[j+3]<4)continue
   const r=src[j],g=src[j+1],b=src[j+2],l=(r+2*g+b+2)>>2
   const eye=y<380&&y>214&&x>412&&x<726?eyeMask(x,y,eyes):0
   if(cat){
    const warm=ramp((r-g-5)/20)
    const edge=mid&&x>692&&y<370&&y>233?ramp((x-695)/50)*(1-ramp(src[j+3]/218)):0
    let local=0
    if(mid&&src[j+3]>215&&src[j-9]>180&&src[j+15]>180&&src[j-far+3]>180&&src[j+far+3]>180){
     const small=(src[j-7]+src[j+9]+src[j-wide*2+1]+src[j+wide*2+1])*.25
     const large=(src[j-11]+src[j+13]+src[j-far+1]+src[j+far+1])*.25
     local=Math.max(-.18*g,Math.min(17,((g-small)*.74+(g-large)*.33)*(1-eye*.55)))
    }
    const tint=cool[l]*(1-warm*.7)*(mid?.9:.77),face=mid?ramp((355-y)/100):0
    const shift=night[l]*(1-.15*warm+.05*face+.2*ramp((y-660)/105)*ramp((536-x)/100))+local
    const glint=ramp((l-39)/86)*(1-ramp((l-224)/31))
    const gold=ramp((r-b-8)/44),white=ramp((l-132)/94)*(1-gold)
    const amber=eye*gold,shine=eye*white
    const m=1-eye
    dst[j]=r+(shift-tint*.62)*m+eye*local+amber*(mid?2+8*glint:2+6*glint)+shine*9+edge*128
    dst[j+1]=g+(shift+.18*tint)*m+eye*local+amber*(mid?2+4*glint:1+3*glint)+shine*11+edge*138
    dst[j+2]=b+(shift+tint)*m+eye*local-amber*(mid?15:2)*glint+shine*36+edge*158
   }else{
    // Match the softer rose shadow on the cheek, keeping the curls in the
    // sun near porcelain white and retaining the tongue and nose colours.
    const cheek=ramp((y-218)/133),side=ramp(((mid?602:490)-x)/115)
    const fur=ramp((l-101)/71)*(1-ramp((r-g-32)/27))
    const shade=ivory[l]*fur*(1-.33*ramp((y-610)/145))*(.42+.42*cheek+.49*side+.24*(mid?0:1)*side)
    const sky=ramp((320-y)/124)*fur*(1-ramp((l-240)/15))
    const u=(x-(mid?500:402))/94,w=(y-(mid?314:300))/87
    const bounce=fur*ramp(1-u*u-w*w)
    const ir=eye*(1-ramp((l-94)/66)),catchlight=eye*ramp((l-56)/75)
    dst[j]=r+shade+bounce*2.7-.85*sky+2*ir+4*catchlight
    dst[j+1]=g+shade+bounce*3.6+1.8*sky+4*ir+4*catchlight
    dst[j+2]=b+shade+bounce*4.7+3.1*sky+6*ir+9*catchlight
   }
  }
  return new Uint32Array(dst.buffer)
 }
 // Store both sides of the colour transfer once per pose. Only complete
 // RGBA matches are eligible on a dressed canvas, including at the neckline.
 function build(p,v,pose,g){
  const source=document.createElement('canvas')
  source.width=source.height=1000
  const ctx=source.getContext('2d', {willReadFrequently:g.getContextAttributes?.().willReadFrequently===true})
  ctx.imageSmoothingQuality=g.imageSmoothingQuality
  const model=p===5?window.frontCat:window.frontDog
  model.draw(ctx,-1,v===2?0:1)
  const raw=ctx.getImageData(...pose.rect).data
  const from=new Uint32Array(raw.buffer),to=calibrate(raw,p,v,pose)
  return {from,to}
 }
 function match(canvas,p,v,s){
  if((p!==5&&p!==0)||(v!==1&&v!==2)||canvas.width!==1000||canvas.height!==1000)return canvas
  const id=v*10+p,pose=poses[id],g=canvas.getContext('2d')
  let map=refs.get(id)
  if(!map){map=build(p,v,pose,g);refs.set(id,map)}
  const {from,to}=map,im=g.getImageData(...pose.rect),d=new Uint32Array(im.data.buffer)
  // Compositing only the changed colours keeps the original alpha exactly.
  // A full get/put cycle would round some translucent embroidery edges.
  if(!overlay){
   const tmp=document.createElement('canvas')
   tmp.width=760;tmp.height=820;overlay=tmp.getContext('2d')
  }
  for(let i=0;i<from.length;i++)d[i]=d[i]===from[i]&&from[i]!==to[i]?(to[i]|0xff000000):0
  overlay.putImageData(im,0,0)
  const [x,y,w,h]=pose.rect
  g.save();g.resetTransform();g.globalCompositeOperation='source-atop'
  g.drawImage(overlay.canvas,0,0,w,h,x,y,w,h)
  g.restore()
  return canvas
 }
 return {match}
})()
