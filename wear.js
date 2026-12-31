'use strict'
// The two illustrated leads use their approved 06A/B coordinates. The four
// seated models use the cut cells below. All wardrobe views share this entry.
window.petWear = (() => {
  const baseURL=new URL('穿戴贴合/原画试穿/',document.currentScript.src)
  const illustrated=p=>p===0||p===5
  const loadPart=src=>new Promise((resolve,reject)=>{
    const el=document.createElement('script')
    el.onload=resolve;el.onerror=()=>reject(Error('缺少试穿素材 '+src))
    el.src=new URL(src+(['昼夜/光影.js','美容台/模型/曲面.js'].includes(src)?'?v=gesture-1231a':''),baseURL);document.head.append(el)
  })
  async function originals(){
    await Promise.all(['portrait.js','dog/dog.js','cat/cat.js','shoes/shoes.js','rig.js',
      'dog/front/front.js','cat/front/front.js','dog/front/feet.js','昼夜/转身.js',
      '昼夜/光影.js','昼夜/对白节奏.js','昼夜/乐池.js','流光/入场/入场.js','流光/镜面/镜面.js','流光/校色/校色.js','流光/转身/环视.js',
      '美容台/素材/毛型.js','美容台/模型/曲面.js','美容台/模型/绒面.js','美容台/模型/兼容.js','美容台/面板/面板.js','美容台/洗护/洗护.js','美容台/造型台.js','美容台/光景/舞台.js'].map(loadPart))
    await Promise.all([portraitCat.ready,portraitDog.ready,portraitShoes.ready,frontDog.ready,frontCat.ready])
    window.portraitRig?.watch(main)
    window.studioLight?.watch(main)
    atelierUI.watch();mirrorIntro.watch(main)
  }
  // chin: foreground fur contour (x,y), shoulder: source fabric rows mapped to
  // [y at chest, y at flank, horizontal scale]. paws: [sole x,y,width,height,
  // leg shear, sole angle]. Only exposed rear paws get boots under the forelegs.
  // Head pieces: [centre x, seat y, width, height, tilt]. No eye or ear rescaling
  // when switching a wardrobe slot.
  const fit = [
    { // Bichon, round jaw, short forelegs
      x:253, neck:281, eyes:169, fuzz:4, span:139,
      chin:[[75,205],[119,249],[163,267],[208,279],[250,285],[284,283],[328,273],[374,256],[426,207]],
      shoulder:[[251,225,1.05],[289,265,1.13],[316,301,1.03],[352,369,.89],[373,415,.90],[392,465,.94]],
      fore:[[207,507,96,65,.04,-.028],[298,507,96,65,-.05,.03]],
      back:[[148,498,67,43,-.14,-.04],[358,497,65,42,.13,.04]],
      hats:[[342,111,122,111,.39],[255,58,117,109,.03],[253,98,152,117,0],[319,95,134,120,.24]],
      chain:[198,251,106], slope:-2
    },
    { // Retriever, tilted head, broad shoulders and splayed back paws
      x:259, neck:228, eyes:104, fuzz:5, span:155,
      chin:[[89,161],[128,207],[156,224],[185,218],[213,211],[242,226],[269,234],[296,225],[326,207],[355,207],[379,212],[415,166]],
      shoulder:[[193,177,1.15],[237,217,1.31],[269,264,1.20],[314,340,1.04],[353,404,1.01],[392,478,1.02]],
      fore:[[216,510,88,73,.08,-.038],[301,510,89,72,-.09,.035]],
      back:[[140,502,88,54,-.19,-.06],[375,502,85,54,.19,.063]],
      hats:[[332,76,114,101,.29],[247,43,108,99,-.12],[253,75,138,100,-.135],[322,75,123,110,.16]],
      chain:[221,199,122], slope:-7
    },
    { // Doberman, narrow upright neck, visible gap between the front feet
      x:223, neck:214, eyes:125, fuzz:1.2, span:102,
      chin:[[142,149],[172,169],[184,190],[205,205],[222,213],[240,206],[262,188],[272,165],[300,143]],
      shoulder:[[178,166,.62],[222,209,.65],[255,253,.69],[305,320,.62],[337,380,.64],[364,457,.68]],
      fore:[[190,509,63,66,-.035,-.037],[258,510,63,66,.04,.043]],
      back:[[147,501,53,45,-.11,-.058],[301,501,53,46,.12,.058]],
      hats:[[271,108,75,69,.24],[221,88,70,69,.01],[221,103,84,74,0],[253,101,90,86,.19]],
      chain:[111,192,83], slope:0
    },
    { // Ragdoll, mane over the shoulder seam. Tail hides the left hind foot.
      x:254, neck:235, eyes:130, fuzz:8, span:165,
      chin:[[68,255],[98,265],[125,240],[157,236],[190,225],[224,231],[254,248],[283,237],[321,222],[359,236],[393,255],[430,247]],
      shoulder:[[190,172,1.22],[246,216,1.48],[277,261,1.47],[330,341,1.13],[360,405,1.04],[390,466,1.10]],
      fore:[[224,506,69,57,.08,-.03],[291,506,69,58,-.09,.025]],
      back:[[345,498,55,42,.14,.05]],
      hats:[[339,107,96,85,.30],[253,61,99,91,-.02],[253,93,129,100,-.02],[310,99,111,98,.22]],
      chain:[246,205,137], slope:1
    },
    { // Silver shorthair, low cheeks, wide ribs, short ankles
      x:255, neck:241, eyes:135, fuzz:2.2, span:151,
      chin:[[100,175],[134,203],[156,221],[188,233],[219,239],[254,244],[287,241],[339,230],[364,217],[390,190],[421,170]],
      shoulder:[[203,175,1.22],[249,216,1.38],[279,256,1.25],[328,331,1.04],[364,404,1.00],[392,468,1.06]],
      fore:[[222,506,73,59,.095,-.035],[293,506,73,59,-.092,.034]],
      back:[[165,498,60,46,-.14,-.05],[346,498,58,45,.135,.04]],
      hats:[[334,110,92,83,.25],[253,64,103,94,-.035],[253,94,125,101,-.025],[312,99,108,93,.21]],
      chain:[213,207,115], slope:-2
    },
    { // Black longhair, pronounced ruff and tail curling across the right foot
      x:229, neck:241, eyes:143, fuzz:8, span:151,
      chin:[[38,183],[75,234],[99,259],[130,247],[161,231],[191,235],[215,244],[232,252],[259,238],[292,228],[325,245],[363,254],[397,199]],
      shoulder:[[193,163,1.25],[253,212,1.43],[284,267,1.40],[335,347,1.08],[362,404,.99],[393,465,1.08]],
      fore:[[197,508,68,58,.085,-.025],[262,508,68,59,-.085,.025]],
      back:[[140,501,62,47,-.16,-.055]],
      hats:[[310,115,95,83,.27],[227,73,103,97,.015],[229,100,128,101,.01],[281,105,111,99,.21]],
      chain:[236,213,131], slope:1
    }
  ]
  const soleBoxes=[[60,77,529,505],[663,78,533,502],[57,671,532,531],[655,665,543,538]]
  const boots=[], rearBoots=[], cache=new Map(), looks=new Map()
  const clamp=x=>Math.max(0,Math.min(1,x))
  const smooth=x=>(x=clamp(x),x*x*(3-2*x))
  const mix=(a,b,t)=>a+(b-a)*t
  function memo(map,key,limit,fn) {
    if(map.has(key)){
      const value=map.get(key)
      map.delete(key);map.set(key,value)
      return value
    }
    if(map.size>=limit)map.delete(map.keys().next().value)
    const value=fn()
    map.set(key,value)
    return value
  }
  function layer(key,fn){return memo(cache,key,26,fn)}
  async function load(){
    const start=originals()
    if(!window.petShoeAtlas)await new Promise((resolve,reject)=>{
      const tag=document.createElement('script')
      tag.onload=resolve;tag.onerror=reject
      tag.src='穿戴贴合/鞋面.js';document.head.append(tag)
    })
    const sheet=new Image()
    sheet.src=window.petShoeAtlas
    await sheet.decode()
    soleBoxes.forEach(([x,y,w,h],i)=>{
      const a=boots[i]=canvas(256,Math.round(256*h/w)),c=brush(a)
      const k=sheet.width/1254
      c.imageSmoothingQuality='high'
      c.drawImage(sheet,x*k,y*k,w*k,h*k,0,0,a.width,a.height)
      // Open the dark slit so the original fur comes through the cuff.
      const cuff=c.getImageData(0,0,a.width,44)
      for(let x=0;x<a.width;x++){
        const q=Math.abs(2*x/a.width-1)
        const edge=([24,21,20,25][i]-10*q+1.2*Math.sin(2.1*x)+Math.cos(.47*x))*smooth((.76-q)/.23)
        for(let y=0;y<44;y++)cuff.data[(y*a.width+x)*4+3]*=smooth((y-edge+3)/7)
      }
      c.putImageData(cuff,0,0)
      const rear=rearBoots[i]=canvas(a.width,a.height),r=brush(rear)
      r.drawImage(a,0,0)
      r.globalCompositeOperation='source-atop'
      const light=r.createLinearGradient(0,0,0,a.height)
      light.addColorStop(0,'rgba(33,13,37,.28)');light.addColorStop(1,'rgba(23,9,20,.12)')
      r.fillStyle=light;r.fillRect(0,0,a.width,a.height)
    })
    window.shoeIcon=i=>{
      const icon=canvas(244,244),g=brush(icon)
      g.imageSmoothingQuality='high'
      g.drawImage(boots[i],6,48,113,109);g.drawImage(boots[i],117,78,122,118)
      return icon
    }
    await start
  }
  function shadow(g,r,dy,opacity,dx=0) {
    g.shadowColor='rgba(24,10,24,'+opacity+')'
    g.shadowBlur=r;g.shadowOffsetX=dx;g.shadowOffsetY=dy
  }
  function contact(g,x,y,rx,ry,opacity){
    g.save();g.translate(x,y);g.scale(rx,ry)
    const t=g.createRadialGradient(0,0,.03,0,0,1)
    t.addColorStop(0,'rgba(22,11,24,'+opacity+')');t.addColorStop(1,'rgba(22,11,24,0)')
    g.fillStyle=t;g.fillRect(-1,-1,2,2)
    g.restore()
  }
  // Hermite interpolation on a nonuniform set of knots. Smooth tangents keep
  // pearls and lace continuous at the shoulder, bow and flared lower panels.
  function spline(xs,v,x,j){
    const l=Math.max(0,j-1),r=Math.min(xs.length-1,j+2)
    const length=xs[j+1]-xs[j],t=clamp((x-xs[j])/length)
    const a=(v[j+1]-v[l])/(xs[j+1]-xs[l]),b=(v[r]-v[j])/(xs[r]-xs[j])
    return mix(v[j],v[j+1],smooth(t))+length*t*(1-t)*(a*(1-t)-b*t)
  }
  function segment(xs,x){
    let j=0
    while(j<xs.length-2&&x>xs[j+1])j++
    return j
  }
  function hairScale(s){
    const volume=s.volume||s.hair||0
    const x=([1,1.084,.914,.92,1.04][volume]||1)*([1,.954,.98][s.length||0]||1)
    const y=([1,1.028,.981,.94,1.06][volume]||1)*([1,.962,.985][s.length||0]||1)
    return [x,y]
  }
  function groom(s,f){
    const [sx,sy]=hairScale(s)
    return layer(['fur',s.p,sx,sy,s.tone,s.intensity,s.zone].join(),()=>{
      const src=pieces['p'+s.p], pet=canvas(src.width,src.height),g=brush(pet)
      // The cut tapers out below the jaw. Paws, neck and tail stay fixed.
      if(sx===1&&sy===1)g.drawImage(src,0,0)
      else for(let y=0;y<pet.height;y++){
        const b=smooth((f.neck+23-y)/72),w=mix(1,sx,b)
        const row=mix(y,f.neck+(y-f.neck)/sy,b)
        g.drawImage(src,0,row,src.width,1, f.x*(1-w),y,src.width*w,1)
      }
      if(s.tone&&s.intensity){
        // Retain the existing dye palette but feather its rectangular limits
        // into the hair, protecting pupils and the muzzle on full-head dye.
        const old=g.getImageData(0,0,pet.width,f.neck)
        tint(pet,false,s,f.eyes,f.x,f.neck)
        const next=g.getImageData(0,0,pet.width,f.neck)
        const radius=s.p===2?40:79
        for(let y=0;y<f.neck;y++)for(let x=0;x<pet.width;x++){
          const d=Math.abs(x-f.x)/radius,t=y/f.eyes
          const mask=s.zone===1?smooth((1-d*d-Math.pow(t/.82,2))/.43)
            :s.zone===0?smooth((d-1-Math.abs(t-.75)*.2)/.36)
            :smooth((Math.max(.89-t,(d-.88)*.72))/.3)
          const k=(y*pet.width+x)*4
          for(let a=k;a<k+3;a++)next.data[a]=mix(old.data[a],next.data[a],mask)
        }
        g.putImageData(next,0,0)
      }
      return pet
    })
  }
  function furLine(f,x){
    const xs=f.chin.map(a=>a[0]),ys=f.chin.map(a=>a[1])
    return spline(xs,ys,x,segment(xs,x))
  }
  // Resample in source space, rather than stretching the entire cape to a box.
  // Each column is a new curve over the chest. The middle rises over both legs,
  // the sides roll around the ribs and the hem falls beside the seated haunches.
  const rows=[0,64,116,193,273,360]
  const styles=[
    {width:1,     top: 1,drop:2,  drape: 3},
    {width:1.015, top:-2,drop:0,  drape: 0},
    {width:.995,  top: 0,drop:3,  drape: 2},
    {width:1.005, top:-1,drop:-1, drape:-2}
  ]
  function sample(src,w,h,u,v,out,k,light,alpha){
    if(u<0||u>=w-1||v<0||v>=h-1||alpha<=0)return
    const x=u|0,y=v|0,a=4*(y*w+x),b=a+4*w,i=u-x,j=v-y
    for(let c=0;c<4;c++){
      const t=mix(src[a+c],src[a+c+4],i),z=mix(src[b+c],src[b+c+4],i)
      out[k+c]=mix(t,z,j)*(c===3?alpha:light)
    }
  }
  const resolution=1.5
  function fabric(s,f,gem){
    const type=gem?'gem':'cape',number=gem?s.gem:s.cloth
    const clasp=gem&&s.cloth>=0
    return layer([type,s.p,number,clasp].join(),()=>{
      const src=pieces[type+number],w=src.width,h=src.height,pixels=brush(src).getImageData(0,0,w,h).data
      const [chainW,chainY,chainH]=f.chain,style=styles[number]
      const left=f.x-212,top=f.neck-80,el=canvas(424*resolution,(gem?235:340)*resolution)
      const g=brush(el),dest=g.createImageData(el.width,el.height)
      const widths=f.shoulder.map(r=>r[2]*style.width)
      for(let ix=0;ix<el.width;ix++){
        const x=left+(ix+.5)/resolution,dx=x-f.x,abs=Math.abs(dx),q=abs/f.span
        const flank=smooth((q-.10)/1.06),tilt=dx/f.span*f.slope
        const knots=f.shoulder.map(([chest,side],i)=>mix(chest+[0,0,3,11,14,13][i],side,flank)+tilt*(1-i/6)+
          (i<2?style.top:i===5?style.drop+flank*style.drape:0))
        const lower=furLine(f,x)+f.fuzz*(.24*Math.sin(.27*x)+.1*Math.sin(2.1*x)+.15*Math.cos(.68*x))
        const centre=Math.exp(-Math.pow(dx/(f.span*.38),2))
        const taper=1-.18*smooth((q-.58)/.61)
        const start=gem?chainY-13:knots[0]
        let j=0
        for(let iy=Math.max(0,Math.floor((start-top)*resolution));iy<el.height;iy++){
          const y=top+(iy+.5)/resolution
          // Project small clumps of fur over the neckline, with contact shadow.
          const d=y-lower+f.fuzz*.20*Math.sin(1.58*x-.69*y)
          let alpha=smooth((d+1.5)/(2.3+f.fuzz*.69))
          if(alpha<=0)continue
          let u,v,light=taper*(.74+.26*smooth(d/12))
          if(gem){
            const full=clasp?chainW*.76:chainW*.97
            const curve=(dx/full)**2
            const height=clasp?chainH*.81:chainH*1.04
            u=dx/full*w*(1+centre*(full/height-1)*.74)+w*.5
            const start=clasp?f.neck-2:chainY+6
            v=(y-start+curve*34-tilt)*h/height
            if(v>=h)break
          }else{
            if(y>=knots[5])break
            while(j<4&&y>knots[j+1])j++
            v=spline(knots,rows,y,j)
            const scale=spline(rows,widths,v,j)
            const fall=smooth((v-105)/165)
            // Corrugations fan out from the fastening, leaving its gem round.
            const folds=Math.sin(18*dx/(96+.29*v)+number*.65)
            const centralBow=smooth((212-v)/65)
            const tuck=1+centre*centralBow*Math.max(0,(widths[2]-.69)*1.04)
            u=dx/scale*tuck+178+1.7*folds*fall
            v+=centralBow*(116-v)*centre*(s.p===2?0:.095)
            // Hide the back lining of each open collar behind the neck.
            const gap=Math.abs(u-178)
            if(v<90){
              const edge=[81,89,82,86][number]-Math.sqrt(gap)*5.35-gap*.16
              alpha*=smooth((v-edge+3)/6)
              light*=.78+.22*smooth((v-edge)/13)
            }
            // Tapering panels on either side of the rib cage cast narrow folds.
            const pleat=Math.sin(dx/(.75+v*.002)*.165)
            v+=fall*(2.9*folds+2.6*Math.sin(dx*.086))
            light*=1-fall*flank*(.09+.085*pleat)
            light*=1+fall*(.056*folds-.04*Math.cos(dx*.154))-.06*smooth((v-290)/60)
          }
          sample(pixels,w,h,u,v,dest.data,4*(iy*el.width+ix),light,alpha)
        }
      }
      g.putImageData(dest,0,0)
      return {el,left,top}
    })
  }
  function drape(g,s,f,gem){
    const {el,left,top}=fabric(s,f,gem)
    g.save()
    if(gem)shadow(g,3.5,2.3,.7)
    else shadow(g,10,7,.62,1.6)
    g.drawImage(el,left,top,el.width/resolution,el.height/resolution)
    g.restore()
  }
  function headwear(g,s,f){
    const i=s.hat,[x,y,w,h,a]=f.hats[i],[sx,sy]=hairScale(s)
    const cx=f.x+(x-f.x)*sx,cy=f.neck+(y-f.neck)*sy+(i===1?6:0)
    const compact=i===1||i===2,span=w*(compact?Math.min(1.02,sx):1)
    g.save();g.translate(cx,cy);g.rotate(a)
    g.save();g.globalCompositeOperation='source-atop'
    contact(g,0,-h*(i===2?.22:.116),span*.49,h*.123,.43)
    g.restore()
    shadow(g,4,1.9,.47,1.1)
    g.drawImage(pieces['hat'+i],-span/2,-h,span,h)
    g.restore()
    if(i===1){
      // Fur breaks the lower gold rim, mainly at the two points of contact.
      const fur=groom(s,f)
      g.save();g.beginPath()
      for(let j=-40;j<=40;j++){
        const dx=j*span/100
        const edge=cy-h*(.119-.047*(j/40)**2)+a*dx
        const y=edge+.5+1.4*Math.sin(j*2.65)+Math.cos(j*1.2)
        g.moveTo(cx+dx-1,y+5);g.lineTo(cx+dx,y);g.lineTo(cx+dx+1,y+5)
      }
      g.clip();g.drawImage(fur,0,0);g.restore()
    }
  }
  function footwear(g,s,paw,back){
    const [x,y,w,h,shear,tilt]=paw
    contact(g,x,y-.5,w*.77,6.5,back?.58:.77)
    g.save();g.translate(x,y);g.rotate(tilt);g.transform(1,0,shear,1,0,0)
    shadow(g,back?4:5,1,.52)
    g.drawImage((back?rearBoots:boots)[s.shoe],-w/2,-h,w,h)
    g.restore()
  }
  // The upper inside corner of each rear boot disappears behind the nearer
  // leg. Its overlap depends on the local ankle line and front boot height.
  function hindLayer(g,s,f){
    for(const boot of f.back){
      const [x,y,w,h]=boot, side=x<f.x?-1:1
      const [ankle,base,width,height,lean]=f.fore[side<0?0:1]
      g.save()
      g.beginPath()
      g.moveTo(x+side*w,y-h-16)
      for(let row=y-h-16;row<=y+15;row+=2){
        const contour=.45-.13*smooth((row-(base-height))/17)
        g.lineTo(ankle+(row-base)*lean+side*width*contour,row)
      }
      g.lineTo(x+side*w,y+16);g.closePath();g.clip()
      footwear(g,s,boot,true);g.restore()
    }
  }
  function paint(s,out){
    if(illustrated(s.p))return portraitFit.paint(s,out)
    out=out||canvas()
    const f=fit[s.p],g=brush(out)
    g.clearRect(0,0,out.width,out.height);g.save()
    g.imageSmoothingQuality='high'
    const zoom=1.425
    g.scale(out.width/820,out.height/900)
    g.translate(410,843);g.scale(zoom,zoom);g.translate(-f.x,-505)
    contact(g,f.x,497,f.span*1.38,22,.49)
    const pet=groom(s,f)
    g.drawImage(pet,0,0)
    if(s.shoe>=0){
      hindLayer(g,s,f)
      for(const boot of f.fore)footwear(g,s,boot,false)
    }
    if(s.cloth>=0)drape(g,s,f,false)
    if(s.gem>=0)drape(g,s,f,true)
    if(s.hat>=0)headwear(g,s,f)
    g.restore()
    return out
  }
  function url(s){
    const key=[s.p,s.hair,s.length,s.volume,s.tone,s.intensity,s.zone,s.cloth,s.gem,s.shoe,s.hat,s.view||0,s.bathed,s.cut,s.salon,s.sculpt].join()
    return memo(looks,key,10,()=>paint(s).toDataURL())
  }
  function icon(p,slot,i){
    if(illustrated(p)&&(slot==='cloth'||slot==='shoe'))return portraitFit.icon(p,slot,i)
    return (slot==='shoe'?shoeIcon(i):thumb(pieces[(slot==='cloth'?'cape':slot)+i])).toDataURL()
  }
  return {load,paint,url,icon,illustrated}
})()
