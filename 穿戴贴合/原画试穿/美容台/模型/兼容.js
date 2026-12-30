'use strict'
// Canvas 2D fallback. Geometry, material coordinates and pose are shared with WebGL.
// Preserve the native canvas for stills. During a gesture use the full UV
// resolution but shade fewer pixels, then scale the entire frame together.
window.salonRaster=(el,shape,sources)=>{
  const {min,max,sqrt,ceil,floor,abs}=Math
  const smooth=(a,b,x)=>{const f=min(1,max(0,(x-a)/(b-a)));return f*f*(3-2*f)}
  const surface=()=>document.createElement('canvas')
  const output=el.getContext('2d'),preview=surface(),ctx=preview.getContext('2d')
  const scratch=surface(),sampler=scratch.getContext('2d',{willReadFrequently:true})
  const loaded=new WeakMap()
  let width,height,scale,H,image,depth,model,tex,views,dirty,cat,debug,original,strength,rD,gD,bD,groom,shaded
  let active,coatMap
  function read(src){
    if(!src)return null
    const w=src.naturalWidth||src.width,h=src.naturalHeight||src.height
    const old=loaded.get(src)
    if(old?.w===w&&old.h===h)return old
    if(scratch.width!==w||scratch.height!==h){scratch.width=w;scratch.height=h}
    sampler.globalCompositeOperation='copy'
    sampler.drawImage(src,0,0)
    // Empty margins account for most of each painting. Record occupied
    // 16-pixel tiles once. No threshold is applied to soft hair or jewels.
    const data=sampler.getImageData(0,0,w,h).data,cols=ceil(w/16)
    const tiles=new Uint8Array(cols*ceil(h/16))
    for(let y=0,i=3;y<h;y++)for(let x=0;x<w;x++,i+=4)if(data[i])tiles[(y>>4)*cols+(x>>4)]=1
    const mat={w,h,data,cols,tiles}
    loaded.set(src,mat)
    return mat
  }
  function visible(mat,v,a,b,c,pad){
    const {w,h,cols,tiles}=mat
    const x0=max(0,(min(v[a],v[b],v[c])-pad)*w/640-1)>>4
    const x1=min(w-1,(max(v[a],v[b],v[c])+pad)*w/640+1)>>4
    const y0=max(0,(min(v[a+1],v[b+1],v[c+1])-pad)*h/H-1)>>4
    const y1=min(h-1,(max(v[a+1],v[b+1],v[c+1])+pad)*h/H+1)>>4
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(tiles[y*cols+x])return true
    return false
  }
  // UVs stay attached to the same vertices across poses. Cull transparent
  // triangles once, keeping a flag for each painting in the low two bits.
  function prepare(){
    tex=views.slice(0,4).map(read)
    const {v,idx,skinCount}=model,count=debug?skinCount:idx.length
    const pad=dirty?4:0,list=new Uint32Array(count/3)
    let n=0
    for(let i=0;i<count;i+=3){
      const a=idx[i]*16,b=idx[i+1]*16,c=idx[i+2]*16,id=v[a+12]
      const left=tex[id===6?3:id===3?2:0]
      const L=left&&visible(left,v,a+4,b+4,c+4,pad)
      const R=id!==6&&id!==3&&visible(tex[1],v,a+6,b+6,c+6,pad)
      if(L||R)list[n++]=i*4+(L?1:0)+(R?2:0)
    }
    active=list.subarray(0,n)
  }
  // Filter in premultiplied alpha to keep dark outlines off the white curls
  // and avoid a pale halo around the cat's separated paw.
  const aColor=new Float32Array(4),bColor=new Float32Array(4)
  function sample(mat,u,v,c){
    const {w,h,data}=mat
    const x=min(w-1,max(0,u*w/640-.5)),y=min(h-1,max(0,v*h/H-.5))
    const ix=x|0,iy=y|0,dx=x-ix,dy=y-iy
    const a=(iy*w+ix)*4,b=ix===w-1?a:a+4
    const e=iy===h-1?a:a+w*4,f=e+(b-a)
    const wa=data[a+3]*(1-dx)*(1-dy),wb=data[b+3]*dx*(1-dy)
    const we=data[e+3]*(1-dx)*dy,wf=data[f+3]*dx*dy
    c[3]=wa+wb+we+wf
    c[0]=data[a]*wa+data[b]*wb+data[e]*we+data[f]*wf
    c[1]=data[a+1]*wa+data[b+1]*wb+data[e+1]*we+data[f+1]*wf
    c[2]=data[a+2]*wa+data[b+2]*wb+data[e+2]*we+data[f+2]*wf
  }
  // Match the GPU's material-space noise at the actual sample location.
  // All coordinates in the two 640-wide paintings fit in a 512-square lattice.
  let grid
  function noise(x,y){
    const i=floor(x),j=floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j)
    const a=i+j*512
    return (grid[a]*(1-u)+grid[a+1]*u)*(1-v)+(grid[a+512]*(1-u)+grid[a+513]*u)*v
  }
  function makeGrid(){
    grid=new Float32Array(512*512)
    const f=Math.fround,frac=x=>x-floor(x)
    for(let y=0,i=0;y<512;y++)for(let x=0;x<512;x++){
      const a=frac(f(f(.1031)*x)),b=frac(f(f(.103)*y)),c=frac(f(f(.0973)*x))
      const dot=f(f(f(a*f(b+f(33.33)))+f(b*f(a+f(33.33))))+f(c*f(c+f(33.33))))
      grid[i++]=frac(f(f(f(a+dot)+f(b+dot))*f(c+dot)))
    }
  }
  // During motion memoize mud in material coordinates. Stills evaluate
  // the same noise at sub-pixel precision to match the GPU.
  const precise=new Float32Array(5)
  function mud(data,at,x,y){
    const lump=noise(x*.024,y*.024)*.64+noise(x*.096,y*.096)*.36
    const streak=noise(x*.33+lump*2.6,y*.084+lump*2.6)
    const smudge=min(1,.19+.65*smooth(.29,.97,lump+.11*streak-.1)+.42*smooth(405,495,y))
    const clump=.53*streak+.47*noise(x*.138,y*.041)
    const k=smudge*(cat?.48:.50)*(.64+clump*.55)
    const flow=noise(x*.088,y*.026)-.5
    data[at]=(.94-.32*smudge)*(.86+.23*clump)*(1-k)
    data[at+1]=k
    data[at+2]=smooth(.88,1,noise(x*.33,y*.33))*smudge*53.55
    data[at+3]=flow*.008*640
    data[at+4]=(.4*flow+noise(x*.113,y*.113)-.5)*.008*H
  }
  function set(s,b){
    model=shape(s);views=sources(s,b);tex=null
    width=b.w;height=b.h;scale=width/640;H=height/scale
    if(el.width!==width||el.height!==height){el.width=width;el.height=height}
    if(cat!==(s.p===5))coatMap=null
    cat=s.p===5;dirty=s.bathed===false;debug=!!s.sculpt
    groom=dirty||s.cloth>=0?0:s.cut===2?1:s.length===1?.63:0
    if(!grid&&!debug&&(dirty||groom))makeGrid()
    strength=s.tone?(s.intensity??65)*.011:0
    shaded=dirty||!!strength||!!s.cut||!!s.length||!!s.volume
    const tint=parseInt(s.tone?.slice(1)||'0',16)
    rD=(tint>>16)&255;gD=(tint>>8)&255;bD=tint&255
    original=!dirty&&!debug&&!s.cut&&!s.volume&&!s.hair&&!s.length&&!s.tone&&s.hat<0?{...s}:null
  }
  const top=(dx,dy)=>dy<0||(dy===0&&dx>0)?-1e-8:1e-8
  function raster(){
    const {v,idx}=model
    if(!tex)prepare()
    if(dirty&&!debug&&width!==el.width&&!coatMap)coatMap=new Float32Array(640*ceil(H)*5)
    if(image?.width!==width||image.height!==height){
      image=output.createImageData(width,height);depth=new Float32Array(width*height)
    }
    const [side,front,paw,hat]=tex,pixels=image.data
    const dustR=cat?107.1:91.8,dustG=cat?84.66:59.16,dustB=cat?59.16:33.66
    const midR=cat?31.875:238.17,midG=cat?29.58:222.105,midB=cat?41.055:210.63
    depth.fill(-Infinity);pixels.fill(0)
    const fast=dirty&&!debug&&width!==el.width
    for(let n=0;n<active.length;n++){
      const code=active[n],i=code>>2
      const a=idx[i]*16,b=idx[i+1]*16,c=idx[i+2]*16
      const id=v[a+12],cap=id===6,single=cap||id===3
      const left=cap?hat:id===3?paw:side
      if(!(v[a+13]||v[b+13]||v[c+13]))continue
      if(!(code&1)&&v[a+3]<=0&&v[b+3]<=0&&v[c+3]<=0)continue
      if(!(code&2)&&!single&&v[a+3]>=1&&v[b+3]>=1&&v[c+3]>=1)continue
      const x=v[a]*scale,y=v[a+1]*scale,dx=v[b]*scale-x,dy=v[b+1]*scale-y
      const ex=v[c]*scale-x,ey=v[c+1]*scale-y
      const det=dx*ey-dy*ex
      if(abs(det)<.00001)continue
      const x0=max(0,ceil(x+min(0,dx,ex)-.5)),x1=min(width-1,x+max(0,dx,ex)-.5)
      const y0=max(0,ceil(y+min(0,dy,ey)-.5)),y1=min(height-1,y+max(0,dy,ey)-.5)
      if(x0>x1||y0>y1)continue
      const iz=v[a+2],dz=v[b+2]-iz,ez=v[c+2]-iz
      const inv=1/det,ds=ey*inv,dt=-dy*inv
      const grit=dirty&&!debug&&!cap
      // Only one triangle owns a shared edge, even on a translucent tuft.
      const sign=det>0?1:-1
      const minR=top((ex-dx)*sign,(ey-dy)*sign)
      const minS=top(-ex*sign,-ey*sign),minT=top(dx*sign,dy*sign)
      let gray=0
      if(debug&&!cap){
        const nx=(dy*ez-dz*ey)*inv*scale,ny=(dz*ex-dx*ez)*inv*scale
        gray=255*(.42+.52*max(0,(-.48*nx-.56*ny+.68)/sqrt(1.0064*(1+nx*nx+ny*ny))))
      }
      for(let py=y0;py<=y1;py++){
        const oy=py+.5-y
        let s=((x0+.5-x)*ey-oy*ex)*inv,t=(oy*dx-(x0+.5-x)*dy)*inv
        for(let px=x0,k=py*width+x0;px<=x1;px++,k++,s+=ds,t+=dt){
          const r=1-s-t
          if(s<minS||t<minT||r<minR)continue
          const z=iz+dz*s+ez*t
          if(z<depth[k])continue
          const mask=min(1,r*v[a+13]+s*v[b+13]+t*v[c+13])
          if(mask<.004)continue
          let blend=single?0:min(1,max(0,r*v[a+3]+s*v[b+3]+t*v[c+3]))
          let u=r*v[a+4]+s*v[b+4]+t*v[c+4],w=r*v[a+5]+s*v[b+5]+t*v[c+5]
          let U=r*v[a+6]+s*v[b+6]+t*v[c+6],V=r*v[a+7]+s*v[b+7]+t*v[c+7]
          const coat=cap?0:r*v[a+15]+s*v[b+15]+t*v[c+15]
          const tx=u+(U-u)*blend,ty=w+(V-w)*blend
          let at=0
          const dirt=fast?coatMap:precise
          if(grit&&coat){
            if(fast){
              const X=min(639,max(0,tx|0)),Y=min(ceil(H)-1,max(0,ty|0))
              at=(Y*640+X)*5
              if(!dirt[at])mud(dirt,at,X+.5,Y+.5)
            }else mud(dirt,0,tx,ty)
            const du=dirt[at+3]*coat,dv=dirt[at+4]*coat
            u+=du;w+=dv;U+=du;V+=dv
          }
          let alpha,red,green,blue
          if(blend<=.00001||blend>=.99999){
            if(blend<.5)sample(left,u,w,aColor)
            else sample(front,U,V,aColor)
            alpha=aColor[3];red=aColor[0];green=aColor[1];blue=aColor[2]
          }else{
            sample(left,u,w,aColor);sample(front,U,V,bColor)
            if(aColor[3]<12.75||bColor[3]<12.75)blend=smooth(.36,.64,blend)
            alpha=aColor[3]*(1-blend)+bColor[3]*blend
            red=aColor[0]*(1-blend)+bColor[0]*blend
            green=aColor[1]*(1-blend)+bColor[1]*blend
            blue=aColor[2]*(1-blend)+bColor[2]*blend
          }
          if(alpha*mask<(cap?10.2:.51))continue
          depth[k]=z
          const tuft=v[a+14]*r+v[b+14]*s+v[c+14]*t
          const light=!cap&&(shaded||debug||tuft>=.0001)
          const coeff=1/(light?max(3.825,alpha):alpha)
          red*=coeff;green*=coeff;blue*=coeff;alpha*=mask
          if(light){
            const nx=r*v[a+8]+s*v[b+8]+t*v[c+8]+.00001
            const ny=r*v[a+9]+s*v[b+9]+t*v[c+9]+.00001
            const nz=r*v[a+10]+s*v[b+10]+t*v[c+10]+.00001
            const norm=1/sqrt(nx*nx+ny*ny+nz*nz)
            if(debug){
              const rim=30.6*(1-min(1,abs(nz)*norm))**2.4
              red=gray*.81+rim;green=gray*.84+rim;blue=gray*.9+rim
            }else{
              const lit=1+coat*(-.035+.048*norm*(-.48*nx-.56*ny+.68*nz)/sqrt(1.0064))
              red*=lit;green*=lit;blue*=lit
              if(groom){
                const mask=ty<268.5?coat:1-smooth(405,475,ty)
                const pile=(noise(tx*.76,ty*.53)-.5)*28.815
                const amount=groom*mask*(cat?.22:.15)
                red+=(midR+pile-red)*amount
                green+=(midG+pile-green)*amount
                blue+=(midB+pile-blue)*amount
              }
              if(strength){
                const dye=strength*coat*(v[a+11]*r+v[b+11]*s+v[c+11]*t)
                const lum=.4+.61*(.2126*red+.7152*green+.0722*blue)/255
                red+=(rD*lum-.65*red)*dye
                green+=(gD*lum-.65*green)*dye
                blue+=(bD*lum-.65*blue)*dye
              }
              if(tuft>=.0001){
                const gain=.70+.56*tuft,sheen=tuft*tuft*(cat?35.904:12.24)
                red=red*gain+sheen;green=green*gain+sheen*.9375;blue=blue*gain+sheen
              }
              if(grit&&coat){
                const tone=1+coat*(dirt[at]-1),dust=dirt[at+1]*coat,grain=dirt[at+2]*coat
                red=red*tone+dustR*dust+grain
                green=green*tone+dustG*dust+grain
                blue=blue*tone+dustB*dust+grain
              }
            }
          }
          const p=k*4
          if(alpha<254.99&&pixels[p+3]){
            const below=pixels[p+3]*(1-alpha/255),retain=below/(below+alpha)
            red+=(pixels[p]-red)*retain;green+=(pixels[p+1]-green)*retain;blue+=(pixels[p+2]-blue)*retain
            alpha+=below
          }
          pixels[p]=red;pixels[p+1]=green;pixels[p+2]=blue;pixels[p+3]=alpha
        }
      }
    }
  }
  function copy(src){
    output.globalCompositeOperation='copy'
    output.drawImage(src,0,0,el.width,el.height)
    output.globalCompositeOperation='source-over'
  }
  function draw(angle=0,time=0,raise=0,follow=0,aim=0,still=false){
    if(!model)return
    if(original&&still&&!raise&&!follow&&!aim){
      if(angle===0)return copy(views[4]||portraitFit.look(original))
      if(angle===2)return copy(views[4]?views[1]:turntable.look(original,2))
    }
    width=still?el.width:min(el.width,dirty?512:640)
    scale=width/640;height=Math.round(H*scale)
    model.pose(angle/2,time,raise,follow,aim,still)
    raster()
    if(width===el.width)output.putImageData(image,0,0)
    else{
      if(preview.width!==width||preview.height!==height){preview.width=width;preview.height=height}
      ctx.putImageData(image,0,0)
      copy(preview)
    }
  }
  return {set,draw,low:true}
}
