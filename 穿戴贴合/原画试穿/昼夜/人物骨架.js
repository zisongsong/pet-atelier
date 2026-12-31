'use strict'
// PET-007 · portrait stage. Coordinates are in interocular distances, +Y down.
// Separate stage, torso, head and hand. Units are interocular distances.
window.PortraitStage=(()=>{
 const limit=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
 const ease=(a,b,x)=>{let v=limit((x-a)/(b-a));return v*v*(3-2*v)}
 const fall=(a,b,x)=>1-ease(a,b,x)
 const length=Math.hypot, {sin,cos}=Math
 // The outstretched arm in Snow Night points into the camera. The pivots
 // are expressed in the illustration's pixel frame, +Z towards the viewer.
 // Every row below is a chain, from the palm through to the last phalanx.
 const snowDigits=[
   [[336,660,35],[251,590,98],[206,566,138],[145,539,186]],  // CMC, MCP, IP, tip
   [[267,730,93],[230,776,170],[230,799,227],[252,817,259]],
   [[330,793,107],[324,861,185],[379,879,249],[422,891,290]],
   [[408,809,103],[410,837,173],[412,848,214],[417,853,247]],
   [[478,818,85],[504,859,163],[563,827,224],[624,792,261]]
 ]
 // Skinning weights are calculated once in the bind pose. The tips are
 // rigid, including their nails. Only the creases straddle adjacent bones.
 function snowBind(px,py,out,i){
   const relaxed=2
   let f=0,g=0,k=0
   const baseLine=697-147*ease(474,606,px)
   if(py<baseLine){
     k=limit((baseLine-32-py)/47)
   }else{
     const index=291+.08*(765-py)
     const middle=370+66*ease(829,884,py)
     const little=453+23*ease(828,875,py)
     if(px<331){f=1;g=2;k=ease(index-32,index+32,px)}
     else if(px<(middle+little)*.5){f=2;g=3;k=ease(middle-38,Math.min(middle+38,(middle+little)*.5),px)}
     else {f=3;g=4;k=ease(Math.max((middle+little)*.5,little-33),little+45,px)}
   }
   function bind(f,j){
     const chain=snowDigits[f],base=3+f*3
     let reach
     if(f===0)reach=(338-px)*.74+(657-py)*.66
     if(f===1)reach=py-727-.13*(px-272)
     if(f===2)reach=py-790+.27*(px-331)+.43*Math.max(0,px-344)
     if(f===3)reach=py-807
     if(f===4)reach=(px-474)*.80+(py-819)*.52
     if(f>0)reach=-110+ease(baseLine,Math.max(725,baseLine+46),py)*(reach+110)
     const [a,b,c]=[[106,157,211],[55,79,99],[67,119,166],[30,43,53],[44,90,150]][f]
     let seg=reach<a*.5?-1:reach<(a+b)*.5?0:1
     const pivot=seg<0?0:seg===0?a:b
     const pad=seg<0?Math.min(36,.5*a):Math.min(27,.49*(seg===0?b-a:c-b))
     const wa=ease(pivot-pad,pivot+pad,reach)
     const meta=f>0?17+f:relaxed
     out[i+j]=seg<0?meta:base+seg;out[i+j+1]=base+seg+1;out[i+j+2]=wa
     if(f>0&&reach< -36){
       out[i+j]=relaxed;out[i+j+1]=meta;out[i+j+2]=ease(-109,-36,reach)
     }
     // Flatten the projected nail plane once the distal joint is reached.
     return chain[0][2]+(chain[3][2]-chain[0][2])*ease(-38,c*.77,reach)
   }
   const pink=bind(f,0),other=g?bind(g,4):pink
   if(!g){out[i+4]=out[i+5]=relaxed;out[i+6]=0}
   out[i+3]=g?k:1-k
   const baseZ=limit(24+.42*(py-650)-.09*(px-390),0,100)
   const z=g?pink+(other-pink)*k:pink
   const edge=g?ease(baseLine,790-38*ease(510,590,px),py):k
   out[i+7]=baseZ+(z-baseZ)*edge
 }
 // Compose local rotations about the original joints. Child pivots inherit
 // the entire parent transform, so the two sides of every hinge coincide.
 function snowPose(q,rows){
   const {lift=0,bend=0,turn=0,grasp=0,follow=0,rest=0}=q.arm||{}
   const joint=(parent,pivot,x,y,z)=>{
     const a=cos(x),b=sin(x),c=cos(y),s=sin(y),u=cos(z),v=sin(z)
     const r=[u*c,u*s*b-v*a,u*s*a+v*b,0, v*c,v*s*b+u*a,v*s*a-u*b,0, -s,c*b,c*a,0]
     const [px,py,pz]=pivot
     for(let i=0;i<12;i+=4)r[i+3]=pivot[i/4]-r[i]*px-r[i+1]*py-r[i+2]*pz
     if(!parent)return r
     const m=[]
     for(let i=0;i<12;i+=4)for(let j=0;j<4;j++)
       m[i+j]=parent[i]*r[j]+parent[i+1]*r[4+j]+parent[i+2]*r[8+j]+(j===3?parent[i+3]:0)
     return m
   }
   const upper=joint(null,[533,538,-588],.008*lift,-.022*lift,-.017*lift)
   const fore=joint(upper,[414,655,-315],.035*bend,.074*bend+.009*rest,.013*bend)
   const palm=joint(fore,[395,718,0],.019*turn+.006*rest,-.025*turn,.061*turn-.013*rest)
   const save=(n,m)=>{for(let i=0;i<8;i++)rows[n*8+i]=m[i]}
   save(0,upper);save(1,fore);save(2,palm)
   const axes=[[.019,.039,-.094],[.026,.026,-.012],[.016,-.008,-.012],[.016,-.017,-.014],[.042,-.063,-.025]]
   for(let f=0;f<5;f++){
     // The four metacarpals fan from the heel. The little and ring sides
     // cup more than the index side. The thumb already has its own CMC.
     let parent=palm
     if(f!==0){
       const arch=[0,.004,.012,.028,.046][f]*(grasp+.07*rest)
       parent=joint(palm,[318+32*f,689+12*f,16],arch*.2,-arch,-arch*.49)
       save(17+f,parent)
     }
     for(let j=0;j<3;j++){
       const lag=limit((4-f)*.11+j*.24)
       const flex=(grasp+(follow-grasp)*lag+.12*rest)*[1,1.14,.67][j]
       const [x,y,z]=axes[f]
       parent=joint(parent,snowDigits[f][j],x*flex,y*flex,z*flex)
       save(3+3*f+j,parent)
     }
   }
   return rows
 }
 function geometry(face,id,matte,hand){
   const [lx,ly,rx,ry,mx,my,w,h]=face
   const X=(lx+rx)/2,Y=(ly+ry)/2,d=length(rx-lx,ry-ly)
   const c=(rx-lx)/d,s=(ry-ly)/d
   const anchorX=(mx-X)/d,anchorY=(my-Y)/d
   // Project the canonical front face in the local eye frame. Use the mouth
   // landmark to compensate for foreshortening. Store physical relief, not a
   // second face texture. A rounded cranium continues under the groom.
   const {xyz,tri}=window.PET_HEAD
   const wide=limit((anchorX*c+anchorY*s),-.28,.28)
   const tall=limit((-anchorX*s+anchorY*c)/1.1,.78,1.19)
   const verts=[]
   for(let k=0;k<xyz.length;k+=3){
     const q=(2.626909-xyz[k+1])/6.328332
     const u=xyz[k]/6.328332+wide*ease(-.15,1.1,q)
     const v=q*tall
     verts.push([c*u-s*v,s*u+c*v,(xyz[k+2]-3.646001)/6.328332])
   }
   const mask=document.createElement('canvas'),ctx=mask.getContext('2d',{willReadFrequently:true})
   mask.width=192;mask.height=144
   if(matte)ctx.drawImage(matte,0,0,192,144)
   const alpha=matte?ctx.getImageData(0,0,192,144).data:null
   const axis=(lo,hi,span,n,k)=>{
     const a=[lo,hi]
     for(let i=1;i<n;i++)a.push(lo+(hi-lo)*i/n)
     for(let i=-k;i<=k;i++){const t=i*span/k;if(t>lo&&t<hi)a.push(t)}
     return a.sort((a,b)=>a-b).filter((x,j,ar)=>!j||x-ar[j-1]>.002||x===hi)
   }
   const U=axis(-X/d,(w-X)/d,2.65,102,54),V=axis(-Y/d,(h-Y)/d,2.7,85,55)
   if(hand){
     // More vertices at the fingers, without a second full-screen mesh.
     const refine=(axis,origin,a,b)=>{
       for(let i=axis.length-1;i>0;i--){
         const x=axis[i-1],y=axis[i]
         if(origin+y*d<a||origin+x*d>b)continue
         const count=Math.ceil((y-x)*d/8.5)
         for(let j=count-1;j>0;j--)axis.splice(i,0,x+(y-x)*j/count)
       }
     }
     refine(U,X,90,665);refine(V,Y,484,940)
   }
   const n=U.length,m=V.length,flat=new Float32Array(n*m).fill(-2)
   // Triangles rasterized once at bind time, not during animation.
   for(let k=0;k<tri.length;k+=3){
     const [x0,y0,z0]=verts[tri[k]], [x1,y1,z1]=verts[tri[k+1]], [x2,y2,z2]=verts[tri[k+2]]
     const ax=x1-x0,ay=y1-y0,bx=x2-x0,by=y2-y0,det=ax*by-ay*bx
     if(Math.abs(det)<1e-8)continue
     const l=U.findIndex(u=>u>=Math.min(x0,x1,x2)),r=Math.max(x0,x1,x2)
     const top=V.findIndex(u=>u>=Math.min(y0,y1,y2)),bottom=Math.max(y0,y1,y2)
     if(l<0||top<0)continue
     for(let j=top;j<m&&V[j]<=bottom;j++)for(let i=l;i<n&&U[i]<=r;i++){
       const x=U[i]-x0,y=V[j]-y0,a=(x*by-y*bx)/det,b=(y*ax-x*ay)/det
       if(a>=0&&b>=0&&a+b<=1)flat[j*n+i]=Math.max(flat[j*n+i],z0+a*(z1-z0)+b*(z2-z0))
     }
   }
   const data=new Float32Array(n*m*12),idx=new Uint16Array((n-1)*(m-1)*6)
   const weights=hand?new Float32Array(n*m*8):null
   let at=0,it=0
   const rest=[3,11,13,14,15,16,17,18].includes(id)
   const palm=hand||[ -2.18,8.18,2.35 ]
   for(let j=0;j<m;j++)for(let i=0;i<n;i++){
     const k=j*n+i,x=U[i],y=V[j],u=(X+x*d)/w,v=(Y+y*d)/h
     const side=x*c+y*s,down=-x*s+y*c
     const border=ease(0,.68,Math.min(u*w,v*h,(1-u)*w,(1-v)*h)/d)
     const radius=length(side*.82,(down+.14)*.67)
     const head=id===7?fall(1.14,1.54,radius):fall(1.30,1.92,radius)
     const round=.025-.34*Math.min(1.55,radius*radius)
     const raw=flat[k],inside=fall(.69,1.04,length((side-wide*ease(.1,1,down))*.94,down*.59))
     const depth=raw< -1.1?round:round+inside*(raw-round)
     // A coherent skull keeps the bridge, eyes and cranium fixed to one
     // frame. The depth prior must not pinch the nose on a three-quarter pose.
     const z=(id===7?depth:.055-.086*radius*radius)*head
     const prior=alpha?alpha[(Math.min(143,Math.max(0,Math.floor(v*144)))*192+Math.min(191,Math.max(0,Math.floor(u*192))))*4]/255:1
     const torso=fall(1.75,4.2,Math.abs(x)) * ease(.2,2.5,y)*fall(3.2,8,y)
     const chest=torso*(.78+.22*prior)
     const jaw=ease(.78,1.30,down)*fall(1.29,1.88,down)*fall(.17,.83,Math.abs(side-wide))
     const hair=ease(.73,1.42,radius)*fall(1.5,2.1,radius)*fall(.1,1.6,down)
     // The elbow is planted, the hand carries the cheek. Leave a solid
     // contact patch so the cuff and wrist don't breathe with the chest.
     let pin=1
     if(rest){
       const dir=[14,15,17].includes(id)?-1:1
       const q=length((x*dir-(id===3 ? .58:.91))*.93,(y-1.38)*.82)
       pin=1-(1-ease(.46,1.20,q))*ease(.93,1.42,radius)
     }
     if(id===7){
       const shaft=hand?.[3]??1.45
       pin*=fall(shaft-.55,shaft-.06,x-y*(hand?.[4]??.245))
     }
     let sleeve=0
     if(hand){
       const px=u*w,py=v*h
       if(px<701&&py>432)snowBind(px,py,weights,k*8)
       sleeve=fall(247,417,length((px-382)*.96,py-775))*ease(396,489,py)
     }
     data.set([x,y,z,u,v,head,chest,jaw,hair,pin*border,sleeve,inside],at);at+=12
     if(i<n-1&&j<m-1){idx.set([k,k+1,k+n,k+n,k+1,k+n+1],it);it+=6}
   }
   // Estimate the surface normal from neighbouring 3D positions. Preserve
   // the painted illumination at rest; use just its change during rotation.
   const normal=new Float32Array(n*m*3)
   for(let j=1;j<m-1;j++)for(let i=1;i<n-1;i++){
     const k=j*n+i
     normal.set([(data[(k-1)*12+2]-data[(k+1)*12+2])/(U[i+1]-U[i-1]),
       (data[(k-n)*12+2]-data[(k+n)*12+2])/(V[j+1]-V[j-1]),1],k*3)
   }
   return {data,normal,weights,idx,X,Y,c,s,d,w,h,palm,rest,anchorX,anchorY}
 }
 // Separate foreground plates at bind time. Reveal a stationary underpaint
 // whenever the silhouette moves. No copy of the face remains under the jaw.
 function separate(img,mask,G,custom){
   const {w,h}=G,n=w*h
   const plate=document.createElement('canvas'),g=plate.getContext('2d',{willReadFrequently:true})
   plate.width=w;plate.height=h
   const raster=image=>{g.drawImage(image,0,0,w,h);return g.getImageData(0,0,w,h).data}
   const art=raster(img),prior=raster(mask)
   const tags=new Uint8Array(4*n),queue=new Uint32Array(n)
   // Head in red, the bare palm and fingers in green. The silhouette
   // under the chin is traced separately from the collar and the umbrella.
   let cut
   if(custom){
     g.clearRect(0,0,w,h)
     g.fillStyle='#f00'
     g.fill(new Path2D('M440 -10 H1201 L1201 199 L1180 333 L1118 400 L1078 407 Q1067 452 1053 472 C1035 521 1026 551 1002 562 C982 570 948 573 934 568 Q875 542 815 504 Q778 480 756 427 L748 432 Q714 426 686 403 L624 413 L440 385 Z'))
     // The embroidered cuff belongs to the forearm. Trace skin only, including
     // the shadow between the curled fingers. The original matte misses the
     // thumb rim, so use the actual silhouette rather than multiplying by it.
     g.fillStyle='#0f0'
     const palm=new Path2D(`
       M115 543 C112 519 133 505 167 511 C198 515 222 529 245 546
       C258 554 276 552 295 557 C331 568 371 576 399 599
       C430 619 438 652 458 664 C489 680 512 692 521 737
       Q530 777 521 816 Q546 807 574 788
       C593 775 613 763 633 775 Q649 785 642 800
       C620 829 578 858 539 879 Q488 906 449 904
       Q440 918 412 914 Q378 921 348 911
       C318 904 275 910 282 852 L282 825
       Q269 852 238 841 C210 834 187 823 188 791
       C186 768 207 753 223 733 Q240 706 244 689
       Q246 651 241 629 Q234 621 209 617
       C173 605 119 571 115 543 Z`)
     g.fill(palm)
     cut=g.getImageData(0,0,w,h).data
   }
   const body=new Uint8Array(art),back=new Uint8Array(art)
   // Extend each cut edge once, before playback. Pixels in the exposed strip
   // come from the nearest uncovered neighbour, never the displaced portrait.
   function extend(dst,inner){
     let a=0,b=0
     for(let j=0;j<n;j++){
       const k=j*4
       const hole=inner?tags[k]+tags[k+1]>6:tags[k+2]>(custom?10:254)
       if(hole)dst[k+3]=0
       else queue[b++]=j
     }
     function seed(p,k){
       if(dst[p+3])return
       dst[p]=dst[k];dst[p+1]=dst[k+1];dst[p+2]=dst[k+2];dst[p+3]=255
       if(inner)tags[p+3]=tags[k+3]
       queue[b++]=p>>2
     }
     for(let steps=0;steps<48&&a<b;steps++){
       const end=b
       while(a<end){
         const j=queue[a++],x=j%w,k=j*4
         if(x>0)seed(k-4,k)
         if(x<w-1)seed(k+4,k)
         if(j>=w)seed(k-w*4,k)
         if(j<n-w)seed(k+w*4,k)
       }
     }
   }
   for(let j=0;j<n;j++){
     const k=j*4,x=j%w,y=(j/w)|0
     let opacity=prior[k]
     if(custom){
       opacity=Math.round(255*ease(.12,.86,opacity/255))
       if(y<417&&x>1090)opacity*=fall(.28,.67,1-opacity/255)*fall(1163,1197,x)
       if(x>1199&&y<420)opacity=0
       // Isolate the crown, including its fine translucent strands.
       if(y<360&&x<435)opacity=0
       if(y>430&&x>740&&x<1120)opacity=255
       // White rim light on fine hairs is transparent to a person segmenter.
       // Use the contrast against the dark canopy to recover subpixel wisps.
       if((y<250&&x>455&&x<735)||(y<277&&x>1050&&x<1202)){
         opacity=Math.max(opacity,255*ease(44,96,art[k]))
       }
       tags[k]=Math.min(opacity,cut[k]*cut[k+3]/255)
       tags[k+1]=cut[k+1]*cut[k+3]/255
       if(tags[k+1])opacity=255
     }
     if(!custom)opacity=Math.round(255*ease(.12,.79,opacity/255))
     tags[k+2]=tags[k+3]=opacity
   }
   if(custom)extend(body,true)
   extend(back,false)
   if(custom){
     // Continue the umbrella edge behind the hair. Match its tangent at the
     // two visible intersections, so foreground motion cannot move the rim.
     for(let y=0;y<419;y++)for(let x=440;x<=1201;x++){
       const k=(y*w+x)*4
       if(!tags[k]||y>=386)continue
       const left=x<840
       const u=left?443:1207
       const offset=left ? .28*(x-u) : -.134*(x-u)
       const v=limit(Math.round(y-offset),left?0:52,h-1)
       const j=(v*w+u)*4
       for(let z=0;z<3;z++){
         const value=left?art[j+z]:(art[j-4+z]+art[j+z]+art[j+4+z])/3
         back[k+z]=value
         if(tags[k+3]===0)body[k+z]=value
       }
     }
   }
   if(custom){
     // Restore the previously hidden cuff in forearm space. Grow the hole
     // past the coloured fringe before propagation. Shade the inner lining
     // from its real dark edge and continue the weave around it.
     const x0=85,y0=477,sw=602,sh=457,n=sw*sh
     const missing=new Uint8Array(n),field=new Float32Array(3*n),holes=[]
     for(let y=10;y<sh-10;y++)for(let x=10;x<sw-10;x++){
       const i=y*sw+x,k=((y+y0)*w+x+x0)*4
       if(!tags[k+1])continue
       for(let dy=-5;dy<=5;dy++)missing.fill(1,i+dy*sw-5,i+dy*sw+6)
     }
     for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){
       const u=x+x0,v=y+y0,i=y*sw+x,k=(v*w+u)*4,p=3*i
       const d=u-(322-(v-564)*1.025)
       const radius=length((u-389)*1.09,v-782)
       const exterior=d<0&&v<676
       const inside=radius<162&&!exterior
       let j=k
       if(missing[i]){
         if(exterior)j=(v*w+95)*4
         else if(inside)j=((v>820?931:767)*w+(v>820?365:540))*4
         else if(v>740&&u>526)j=(Math.min(v+72,938)*w+u+6)*4
         else j=(Math.max(494,v-107)*w+Math.max(363,u))*4
         if(!inside||radius>132||v>852)holes.push(p)
         tags[k+3]=exterior?0:255
       }
       for(let z=0;z<3;z++)field[p+z]=art[j+z]
     }
     // Distance to visible art. Blend over the seam where a thread
     // continues under the hand, never across the painted skin.
     for(let i=sw;i<n;i++)if(missing[i])missing[i]=1+Math.min(23,missing[i-1],missing[i-sw])
     for(let i=n-1-sw;i>0;i--)if(missing[i])missing[i]=Math.min(missing[i],1+Math.min(missing[i+1],missing[i+sw]))
     // Relax in coarse and fine passes. No convolution runs during drawing.
     for(const [span,steps] of [[6,5],[3,9],[1,15]]){
       const dy=sw*span*3,dx=span*3
       for(let it=0;it<steps;it++)for(let i=0;i<holes.length;i++){
         const p=holes[i]
         if(p<dy||p>=field.length-dy)continue
         for(let j=p;j<p+3;j++)field[j]+=.302*(field[j-dx]+field[j+dx]+field[j-dy]+field[j+dy]-4*field[j])
       }
     }
     for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){
       const i=y*sw+x
       if(!missing[i])continue
       // The left and right folds continue behind the foreshortened fingers.
       // Reproject the visible silk along the opening of the cuff, then
       // feather it into the exposed dark lining and the painted edges.
       const u=x0+x,v=y0+y,k=(v*w+u)*4
       let sample=0,alpha=0
       if(v>698&&v<857&&u<300){
         const srcY=851+(v-698)*.44
         const srcX=u+8+.094*(srcY-v)-.00067*(v-796)*(v-796)
         sample=(Math.floor(srcY)*w+Math.round(srcX))*4
         alpha=ease(698,736,v)*fall(837,856,v)*fall(242,280,u)
       }else if(v>759&&u>475){
         const srcY=920+(v-860)*.27
         const srcX=u-.00093*((srcY-768)**2-(v-768)**2)
         sample=(Math.floor(srcY)*w+Math.round(srcX))*4
         alpha=ease(760,799,v)*fall(871,906,v)*ease(495,555,u)
       }else if(v<664&&u<318&&u<322-(v-564)*1.025){
         const srcX=27+.41*(u-96)
         const srcY=552+.32*(v-540)+9*Math.sin((u-125)*.023)
         sample=(Math.round(srcY)*w+Math.round(srcX))*4
         alpha=fall(197,264,u)*ease(517,546,v)*fall(570,633,v)*.44
       }
       alpha*=ease(0,19,missing[i])
       body[k+3]=back[k+3]=255
       for(let z=0;z<3;z++){
         const value=field[i*3+z]
         body[k+z]=back[k+z]=limit(value+(art[sample+z]-value)*alpha,0,255)
       }
     }
   }
   return {body,back,tags}
 }
 // Two chains share both commissures. Each control has a rest position,
 // a maxilla parent (upper) or mandible parent (lower), and an oral seal.
 function lipRig(marks,id){
   // The close-up uses its own painted palate. Trace its tilted resting line
   // in the local coordinate system of the two corners, like the other cards.
   if(id===7&&marks.length===12){
     const w=.5*length(marks[10]-marks[8],marks[11]-marks[9])
     const seam=Array.from({length:13},(_,j)=>{
       const x=j/6-1
       return w*(.111+.015*sin(x*8)-.01*x)*(1-x*x)
     })
     marks=[...marks,...seam,...seam]
   }
   if(marks.length!==38)return null
   const half=.5*length(marks[10]-marks[8],marks[11]-marks[9])
   const bones=new Float32Array(13*4)
   const big=[0,4,12,13].includes(id),smiling=big||id===8||id===9
   const units=Array.from({length:13},(_,j)=>{
     const x=j/6-1,r=Math.abs(x),arc=Math.pow(Math.max(0,1-x*x),.78)
     const upper=marks[12+j]/half,lower=marks[25+j]/half
     // Visible teeth may already separate the lips. At closure both
     // margins meet along the same curve; never retain the old opening.
     const seam=upper+(lower-upper)*(big?.46:.40)
     const shield=[1,2,16].includes(id)?fall(.43,.97,x):1
     return {x,r,arc,upper,lower,seam,shield}
   })
   return pose=>{
     const {speech,jaw,teeth,round,wide,dialogue}=pose
     const blend=Math.max(dialogue,limit(speech*6))
     const open=limit(speech)
     for(let j=0;j<13;j++){
       const {x,r,arc,upper,lower,seam,shield}=units[j]
       const aperture=fall(.48+.08*wide-.21*round,1-.26*round,r)
       const tension=arc*(.21+.79*aperture)*shield
       const travel=(big?.71:smiling?.515:id===7?.46:.435)*open
       const gap=(travel+.055*teeth+.061*round*open)*tension
       // The jaw follows the vowel. Lips can meet before the jaw settles.
       // Round vowels gather at the centre. Spreading lifts the corners.
       const hinge=(jaw-open)*.088*arc*shield
       const corner=(.074*round-.059*wide)*x*x*arc*(1+.16*x)*shield
       const lift=(.208+.087*teeth+.046*wide-.054*round)*gap
       const a=seam+corner+hinge-lift
       const b=a+gap
       const k=j*4
       bones[k]=upper;bones[k+1]=lower
       bones[k+2]=upper+(a-upper)*blend;bones[k+3]=lower+(b-lower)*blend
     }
     return bones
   }
 }
 const vs=`
 precision highp float;
 attribute vec3 point,normal,contact;
 attribute vec2 uv;
 attribute vec4 skin;
 uniform vec2 frame,mid,axis,lip;
 uniform vec3 headTurn,body;
 attribute vec4 grip,distal;
 uniform vec4 armRows[44];
 vec2 joint(float bone,vec4 p){
   int i=int(bone)*2;
   return vec2(dot(armRows[i],p),dot(armRows[i+1],p));
 }
 uniform float d,jaw,tuft,closeUp;
 uniform mediump int layer;
 uniform vec4 brace;
 varying vec2 st;
 varying vec3 relight;
 vec3 pitch(vec3 v,float a){float s=sin(a),c=cos(a);return vec3(v.x,v.y*c-v.z*s,v.y*s+v.z*c);}
 vec3 yaw(vec3 v,float a){float s=sin(a),c=cos(a);return vec3(v.x*c+v.z*s,v.y,-v.x*s+v.z*c);}
 vec3 roll(vec3 v,float a){float s=sin(a),c=cos(a);return vec3(v.x*c-v.y*s,v.x*s+v.y*c,v.z);}
 void main(){
   st=uv;
   relight=vec3(0.);
   gl_Position=vec4(uv*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
   if(layer==0)return;
   vec3 v=point;
   vec2 down=vec2(-axis.y,axis.x);
   float face=layer==2?1.:(1.-closeUp)*skin.x;
   float lower=smoothstep(.035,.265,dot(point.xy-lip,down));
   vec3 hinge=vec3(down*.38,-.58);
   // Hinge around the local ear-to-ear axis. The upper teeth stay on the skull.
   vec3 arm=roll(v-hinge,-atan(axis.y,axis.x));
   v+=mix(.56,1.,closeUp)*skin.z*lower*(roll(pitch(arm,-.071*jaw)-arm,atan(axis.y,axis.x)));
   vec3 neck=vec3(brace.xy,-.39);
   vec3 spine=vec3(0.,2.48,-.56);
   vec3 transported=pitch(v-spine,headTurn.x*.18)+spine;
   vec3 skull=roll(yaw(pitch(transported-neck,headTurn.x*.82),headTurn.y),headTurn.z+tuft*skin.w)+neck;
   vec3 delta=(skull-point)*face;
   if(closeUp<.5){
     // Project the facial triangle mesh as a unit. Preserve the painting's
     // light across the whole skull and isolate speech to the mandible.
     delta.z=0.;
   }
   delta+=body*max(face,skin.y);
   delta.z+=body.z*skin.y;
   if(layer==2){
     // The jaw and hair overlap the torso. Pin only at the outer screen edge.
     delta*=smoothstep(0.,.26,min(min(st.x,1.-st.x)*frame.x,min(st.y,1.-st.y)*frame.y)/d);
   }else delta*=contact.x;
   if(layer==3){
     vec4 p=vec4(uv*frame,distal.w,1.);
     vec2 a=mix(joint(grip.x,p),joint(grip.y,p),grip.z);
     vec2 b=mix(joint(distal.x,p),joint(distal.y,p),distal.z);
     gl_Position=vec4(mix(a,b,grip.w)/frame*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
     return;
   }
   if(layer==1&&closeUp>.5&&contact.y>.0){
     vec2 p=uv*frame;
     // Interpolate the sleeve from shoulder to elbow to the rigid cuff.
     float forearm=1.-smoothstep(193.,371.,length((p-vec2(389.,793.))*vec2(.91,1.)));
     vec4 b=vec4(p,mix(-350.,0.,forearm),1.);
     vec2 sleeve=mix(joint(0.,b),joint(1.,b),forearm)-p;
     // The bottom edge must stay covered if the arm rises. Distribute
     // that compensation over the fabric, outside the hand silhouette.
     sleeve.y*=smoothstep(0.,118.,frame.y-p.y);
     delta.xy=mix(delta.xy,sleeve/d,contact.y);
     delta.z*=1.-contact.y;
   }
   vec2 screen=(point.xy+delta.xy)*(1.+delta.z*.022);
   vec3 N=normalize(normal+vec3(0.,0.,.001));
   vec3 turned=roll(yaw(pitch(N,headTurn.x),headTurn.y),headTurn.z);
   vec3 warm=normalize(vec3(-.82,-.18,.74)),cold=normalize(vec3(.9,-.32,.36));
   float kw=max(0.,dot(turned,warm))-max(0.,dot(N,warm));
   float kc=max(0.,dot(turned,cold))-max(0.,dot(N,cold));
   relight=closeUp*face*contact.z*(kw*vec3(.29,.17,.11)+kc*vec3(.08,.14,.22));
   gl_Position=vec4((mid+screen*d)/frame*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
 }`
 const fs=`
 precision highp float;
 varying vec2 st;
 varying vec3 relight;
 uniform sampler2D photo,undercoat,environment,mattes,detail;
 uniform vec2 frame,gaze;
 uniform vec4 leftEye,rightEye,lips,vowel;
 uniform float blink,smile,closeUp,painted,brow,phrase,roundEye;
 uniform vec2 lipEdges;
 uniform float rigged,awake;
 uniform vec4 chain[13];
 uniform vec3 orbitL[9],orbitR[9];
 uniform float traced;
 uniform mediump int layer;
 vec3 ink(vec2 p){return texture2D(photo,p/frame).rgb;}
 float fall(float a,float b,float x){return 1.-smoothstep(a,b,x);}
 mat2 basis(vec4 ends){
   vec2 u=normalize(ends.zw-ends.xy);
   return mat2(u,vec2(-u.y,u.x));
 }
 // Hand-traced eye opening, measured perpendicular to the canthi.
 // Each triple is the upper lash root, lower waterline and lash width.
 vec3 eyeBoundary(float x,float side){
   float t=clamp((x+1.)*4.,0.,7.9999);
   float j=floor(t);t-=j;
   vec3 a=vec3(0.),b=a,c=a,e=a;
   for(int k=0;k<9;k++){
     vec3 val=side<0.?orbitL[k]:orbitR[k];
     if(float(k)==max(0.,j-1.))a=val;
     if(float(k)==j)b=val;
     if(float(k)==j+1.)c=val;
     if(float(k)==min(8.,j+2.))e=val;
   }
   return mix(b,c,t)+.5*t*(1.-t)*((1.-t)*(2.*b-a-c)+t*(2.*c-b-e));
 }
 vec3 closeLid(vec3 old,vec2 p,mat2 B,vec2 q,float side,float w,float b){
   if(abs(q.x)>1.04)return old;
   vec3 r=eyeBoundary(q.x,side);
   float top=r.x,under=max(top,r.y);
   float soft=.67/w;
   float rim=max(soft,r.z);
   float across=fall(.90,1.04,abs(q.x));
   float gap=under-top;
   float cornea=across*fall(.54,.86,abs(q.x))*smoothstep(top-soft,top+soft,q.y)*fall(under-soft,under+soft,q.y);
   vec3 still=ink(p-B*(gaze*vec2(.066,.043)*cornea*w));
   if(b<.0001)return still;
   // Both lids converge at the lower edge. Only the segment of the
   // original iris between the two moving lines can be seen.
   float arc=max(0.,1.-q.x*q.x);
   float restArc=eyeBoundary(0.,side).y;
   float shut=mix(under,(max(.092,restArc)+.076)*arc,.73);
   float bottom=mix(under,shut,b);
   float line=mix(top,shut,b);
   float offset=q.y-line;
   if(q.y<top-rim-.24||q.y>under+.21)return still;
   vec3 below=ink(p+B*vec2(0.,(under-bottom)*fall(.02,.20,q.y-under)*w));
   vec3 eye=mix(still,below,smoothstep(bottom-soft,bottom+soft,q.y));
   // Carry the original upper lash band in a single pass. Unroll the
   // hidden eyelid from the strip of skin above the original lash.
   float thickness=mix(1.,.68,b);
   float z=offset/thickness;
   float lidTop=top-rim-.045;
   float upperSkin=lidTop-.135;
   float root=line-rim*thickness;
   float falloff=smoothstep(upperSkin,root,q.y);
   // Once the eyelash has moved, fill the exposed lid from nearby
   // unoccluded skin. A single stretched scan line leaves vertical streaks.
   vec2 origin=p-B*q*w;
   float y=max(restArc+.22,.34);
   float v=q.x*.51;
   vec3 tint=ink(origin+B*vec2(v,y)*w)*.36
            +ink(origin+B*vec2(v-.14,y+.023)*w)*.21
            +ink(origin+B*vec2(v+.13,y+.012)*w)*.21
            +ink(origin+B*vec2(v*.61,y+.108)*w)*.22;
   vec3 skin=tint*vec3(.972,.908,.902);
   float f=clamp((q.y-upperSkin)/(line-upperSkin),0.,1.);
   skin*=.94+.118*sin(f*3.14159)-.19*f*f;
   float clearSkin=smoothstep(upperSkin-.05,lidTop+.035,q.y);
   skin=mix(old,skin,clearSkin);
   vec3 lash=ink(p+B*vec2(0.,(top+min(0.,z)-q.y)*w));
   float edge=smoothstep(root-.039,root+.074,q.y);
   vec3 upper=mix(skin,lash,edge);
   float cover=fall(-soft*.54,soft*.68,offset);
   vec3 result=mix(eye,upper,cover);
   // After the two rims meet, no pinholes from the iris or sclera remain.
   float hide=smoothstep(.76,.98,b)*smoothstep(.0,soft*1.4,offset)*fall(.0,.10,offset);
   result=mix(result,tint*.80,hide);
   float visible=across*smoothstep(upperSkin-.06,upperSkin+.03,q.y)*fall(under+.04,under+.21,q.y);
   return mix(still,result,visible*smoothstep(.0,.16,b));
 }
 vec3 lid(vec3 old,vec2 p,vec4 ends,float side){
   vec2 center=(ends.xy+ends.zw)*.5;
   float w=distance(ends.xy,ends.zw)*.5;
   mat2 B=basis(ends);
   vec2 q=((p-center)*B)/w;
   if(abs(q.x)>1.39||abs(q.y)>1.17)return old;
   float b=smoothstep(.0,1.,clamp(blink*1.025+.02*side*blink*(1.-blink),0.,1.));
   if(traced>.5)return closeLid(old,p,B,q,side,w,b);
   float x=q.x,t=max(0.,1.-x*x);
   float arc=pow(t,.80);
   // The two resting paintings have genuine closed lashes. The second
   // plate gives us the open lid / iris, driven by the same paired eyelids.
   if(awake>.5){
     if(b>.999)return old;
     vec4 corners=awake<1.5?(side<0.?vec4(288.,490.,421.,426.):vec4(518.,368.,582.,306.)):
                              (side<0.?vec4(312.,1333.,456.,1290.):vec4(580.,1229.,667.,1160.));
     float a=fall(.89,1.30,abs(x))*fall(.54,.98,abs(q.y+.055));
     if(a<.001)return old;
     vec2 look=gaze*vec2(.076,.043)*fall(.35,.73,length(q*vec2(.87,1.27)));
     vec2 at=(corners.xy+corners.zw)*.5+basis(corners)*(q-look)*(.5*distance(corners.xy,corners.zw));
     vec3 openEye=texture2D(detail,at/vec2(948.,1659.)).rgb;
     float root=(side<0.?.175:.073)*arc;
     float current=mix(-.65*arc-.06,root,b);
     // Move the original eyelash with the edge, never fade an iris over it.
     float shift=(root-current)*fall(.08,.53,abs(q.y-current));
     vec3 shut=ink(p+B*vec2(0.,w*shift));
     float coverage=max(fall(current-.015,current+.085,q.y),smoothstep(.71,.98,b));
     vec3 moving=mix(openEye,shut,coverage*smoothstep(.0,.22,b));
     return mix(old,moving,a);
   }
   float top=-(.395+.034*closeUp)*arc-.018;
   float floorY=.205*arc+.015;
   float shut=mix(.245,.277,closeUp)*arc;
   float line=mix(top,shut,b),bottom=mix(floorY,shut,b);
   float span=fall(.84,1.15,abs(x));
   float soft=max(.013,.68/w);
   float eye=span*smoothstep(top-.19,top-.04,q.y)*fall(floorY+.06,floorY+.22,q.y);
   float atRest=fall(.94,1.27,abs(x))*smoothstep(-(.76+.23*roundEye)*arc-.24,-(.52+.18*roundEye)*arc-.16,q.y)*fall((.55+.23*roundEye)*arc+.19,(.73+.23*roundEye)*arc+.25,q.y);
   float closedMask=(1.-closeUp)*smoothstep(.27,.91,b)*atRest;
   eye=max(eye,closedMask);
   float paintedMask=fall(.91,1.24,abs(x))*smoothstep(top-.29,top-.099,q.y)*fall(.51*arc+.11,.67*arc+.21,q.y);
   eye=max(eye,paintedMask*painted);
   if(eye<=0.)return old;
   // The cornea looks through the opening. The iris never scales with the lid.
   float orbit=fall(.44,.88,abs(x))*smoothstep(top-.012,top+.10,q.y)*fall(floorY-.09,floorY+.02,q.y);
   vec3 iris=ink(p-B*(gaze*vec2(.119,.070)*orbit*w));
   if(b<.001)return mix(old,iris,eye);
   // Move the existing lash root and upper fold as a continuous strip.
   float dy=q.y-line;
   float creaseY=top-.125+.089*arc*b;
   float depth=clamp((q.y-creaseY)/max(.015,line-creaseY),0.,1.);
   float fold=fall(.002,.038+soft,abs(q.y-creaseY));
   vec3 scleraEdge=ink(center+B*vec2(.91*x,.398+.097*arc)*w);
   vec3 temple=ink(center+B*vec2(.84*x,.54+.075*arc)*w);
   vec3 skin=mix(temple,scleraEdge,.62)*vec3(.93,.864,.845);
   float dome=.79+.16*arc+.068*sin(depth*3.14)-.106*fold-.123*depth*depth;
   skin*=dome;
   vec3 lower=ink(center+B*vec2(x,floorY+max(0.,q.y-bottom))*w);
   vec3 shutPaint=skin;
   if(painted>.5){
     // On this plate the inner and outer corners match the rest painting.
     // Move the lash edge first. Let the lid fold unroll above it, without
     // moving the brow or shrinking the iris below the leading edge.
     float root=(side<0.?(.252-.084*x):(.288+.086*x))*arc+.053;
     float shift=(1.-b)*(root-top)*w;
     float glide=smoothstep(top-.32,line-.026,q.y);
     vec2 paintAt=p+vec2(0.,shift*glide);
     shutPaint=texture2D(detail,paintAt/frame).rgb;
     float lead=fall(.005,.088+.047*b,dy);
     vec3 through=mix(iris,ink(center+B*vec2(x,floorY+max(0.,q.y-bottom))*w),smoothstep(bottom-soft,bottom+soft,q.y)*b);
     float occlusion=max(lead,smoothstep(.68,.97,b));
     vec3 aperture=mix(through,shutPaint,occlusion);
     return mix(iris,aperture,paintedMask*smoothstep(.0,.17,b));
   }
   float outer=side*x;
   float lash=fall(.018+.022*outer,.065+.029*outer+soft,abs(dy));
   float lidPart=fall(-soft,soft,dy);
   float lowerPart=smoothstep(bottom-soft,bottom+soft,q.y);
   vec3 covered=mix(iris,lower,lowerPart);
   vec3 cheek=mix(ink(center+B*vec2(x*.84,.79)*w),temple,.55)*(.72+.28*smoothstep(.0,.44,dy));
   covered=mix(covered,cheek,closedMask);
   covered=mix(covered,skin,lidPart);
   vec3 lashInk=min(ink(center+B*vec2(x,top-.018)*w),vec3(.16,.087,.097));
   float stray=sin(82.*x+3.4*sin(28.*x)-side*8.*dy);
   float lashes=smoothstep(.49,1.,stray)*fall(.02,.17+.044*stray,abs(dy-.02))*smoothstep(-.72,.77,outer);
   covered=mix(covered,lashInk,max(lash*.92,lashes*.81)*span);

   return mix(mix(old,iris,eye),covered,eye*smoothstep(.0,.13,b));
 }
 // Read both adjacent controls. Cubic interpolation follows the painted
 // cupid's bow and never interpolates an opening below the lower edge.
 vec4 margins(float x){
   float t=clamp((x+1.)*6.,0.,11.9999);
   float j=floor(t); t-=j;
   vec4 a=chain[0],b=a,c=a,e=a;
   for(int k=0;k<13;k++){
     if(float(k)==max(0.,j-1.))a=chain[k];
     if(float(k)==j)b=chain[k];
     if(float(k)==j+1.)c=chain[k];
     if(float(k)==min(12.,j+2.))e=chain[k];
   }
   vec4 m=mix(b,c,t)+.5*t*(1.-t)*((1.-t)*(2.*b-a-c)+t*(2.*c-b-e));
   m.y=max(m.x,m.y);m.w=max(m.z,m.w);
   return m;
 }
 vec3 articulate(vec3 old,vec2 q,vec2 center,mat2 B,float w){
   if(abs(q.x)>1.34||abs(q.y)>1.25)return old;
   float support=fall(.58,1.34,abs(q.x))*fall(.34,.81,abs(q.y));
   float x=q.x*(1.+(.21*vowel.z-.091*vowel.y)*support);
   if(abs(x)>=1.)return ink(center+B*vec2(x,q.y)*w);
   vec4 m=margins(x);
   float dy=q.y-m.z;
   float h=m.w-m.z;
   float h0=m.y-m.x;
   float edge=.56/w;
   float y=q.y;
   // Inverse skinning above and below the opening. The painted parting is
   // sampled only once. The lower highlight travels with the lower lip.
   float u=clamp(dy/max(.00001,h),0.,1.);
   float farUp=min(-.73,m.x-.34),farDown=max(1.05,m.y+.39);
   if(dy<0.)y+=min(1.,max(0.,(q.y-farUp)/max(.05,m.z-.15-farUp)))*(m.x-m.z);
   else if(dy>h)y+=min(1.,max(0.,(farDown-q.y)/max(.05,farDown-m.w-.20)))*(m.y-m.w);
   else y=mix(m.x,m.y,u);
   vec3 lip=ink(center+B*vec2(x,y)*w);
   // When a full smile seals, blend out the tiny painted dark pockets
   // at the outer corners. The commissures themselves remain pinned.
   float corner=smoothstep(.77,.944,abs(x))*fall(.947,1.008,abs(x))*phrase*smile;
   if(corner>.0){
     vec3 outer=ink(center+B*vec2(x*1.05,y-.046)*w);
     lip=mix(lip,outer,corner*.39*fall(.01,.10,h));
   }
   float join=fall(.0,1.05/w,abs(q.y-.5*(m.z+m.w)))*fall(.89,1.,abs(x));
   vec3 seam=vec3(.293,.088,.099);
   if(h<.003)return mix(lip,seam,join*.78*phrase);
   float arc=1.-x*x;
   float light=1.-.57*abs(x);
   float depth=smoothstep(.006,.108,h);
   vec3 throat=mix(vec3(.225,.050,.062),vec3(.29,.056,.078),light);
   vec3 tongue=vec3(.69,.228,.243)*light;
   vec3 oral=mix(throat,tongue,smoothstep(.46,1.,u)*smoothstep(.10,.32,h));
   float incisor=(.062+.051*vowel.w)*(1.-.6*vowel.z)*fall(.39,.78,abs(x));
   float enamel=.66*fall(incisor-.042,incisor+.034,dy)*smoothstep(.058,.19,h)*fall(.47,.76,abs(x))*(1.-.65*vowel.z);
   vec3 tooth=vec3(.884,.746,.694)*(.87+.13*light)*(.59+.41*smoothstep(.0,.066,dy));
   oral=mix(oral,tooth,enamel);
   if(h0>.029){
     // Expose the original teeth; avoid enlarging them with the jaw.
     float upper=min(m.y,m.x+dy);
     float source=mix(upper,m.x+u*h0,smoothstep(.38,.92,u));
     float extend=smoothstep(.0,.072,h-h0);
     source=mix(m.x+u*h0,source,extend);
     float visibility=smoothstep(.03,.088,h0)*smoothstep(.065,.161,h);
     vec3 inside=ink(center+B*vec2(x,source)*w);
     float open=fall(h0-.018,h0+.032,dy)+smoothstep(.19,.44,h0);
     oral=mix(oral,inside,visibility*clamp(open,0.,1.));
   }
   float cover=smoothstep(-edge,edge,dy)*fall(h-edge,h+edge,dy);
   vec3 col=mix(lip,oral,cover);
   // Subpixel openings are a shaded seam, not isolated white pixels.
   float thin=fall(.50/w,2.55/w,h)*phrase;
   float stripe=fall(.0,1.12/w,abs(q.y-.5*(m.z+m.w)))*fall(.89,1.,abs(x));
   return mix(col,seam,max(cover,stripe)*.91*thin);
 }
 vec3 mouth(vec3 old,vec2 p){
   float opening=vowel.x,wide=vowel.y,rounding=vowel.z,teeth=vowel.w;
   if(dot(vowel,vec4(1.))+max(rigged,smile)*phrase<.002)return old;
   vec2 center=(lips.xy+lips.zw)*.5;
   float w=distance(lips.xy,lips.zw)*.5;
   mat2 B=basis(lips);
   vec2 q=((p-center)*B)/w;
   if(abs(q.x)>1.55||abs(q.y)>1.15)return old;
   if(rigged>.5&&closeUp<.5)return articulate(old,q,center,B,w);
   float influence=fall(1.,1.55,abs(q.x))*smoothstep(-.53,-.23,q.y)*fall(.64,1.12,q.y);
   float x=q.x/(1.+(.072*wide-.166*rounding)*influence);
   // The commissures come forward and lose their upturn on rounded vowels.
   q.y-=(.052*rounding+.025*opening)*influence*smoothstep(.14,1.,abs(x));
   float arch=max(0.,1.-x*x);
   float centre=mix(.052,.111,closeUp)*arch;
   centre+=closeUp*(.015*sin(x*8.)-.01*x)*arch;
   float r=abs(x)/(.89-.38*rounding);
   float profile=pow(max(0.,1.-r*r),mix(1.26,.53,rounding));
   float aperture=(opening*(.46+.107*rounding)+teeth*.086)*profile;
   float y=q.y-centre;
   float height=aperture*(1.-smile);
   float upper=-.225*height,lower=.775*height;
   if(closeUp>.5&&rigged>.5&&abs(x)<1.){
     vec4 borders=margins(x);
     centre=borders.x;
     y=q.y-centre;
     upper=borders.z-centre;
     lower=borders.w-centre;
     height=lower-upper;
   }
   // Both lips keep their vermilion, highlights and folds. The teeth are fixed
   // to the palate and the tongue travels with the jaw, behind the lips.
   float edge=clamp(y,upper,lower);
   vec2 samplePos=vec2(x,q.y-edge*influence);
   if(smile>.5){
     // Open smiles already have a painted mouth interior. Expose it through a
     // variable aperture, preserving the lip thickness on either side.
     float shape=pow(arch,.68);
     vec2 rest=lipEdges*shape;
     float seam=(.129+.013*x)*arch;
     float spacing=(opening*.72+.046*teeth)*shape;
     vec2 active=mix(rest,vec2(seam-.33*spacing,seam+.67*spacing),phrase);
     float py=q.y;
     // Keep the vermilion's thickness at the travelling edge. Spread any
     // missing area across the skin between the lip and the fixed landmarks.
     if(q.y<active.x){
       float farY=min(-.665,rest.x-.29),band=.21*shape;
       float phase=clamp((q.y-farY)/(active.x-band-farY),0.,1.);
       py+=(rest.x-active.x)*phase;
     }else if(q.y>active.y){
       float band=.218*shape;
       float phase=clamp((1.12-q.y)/(1.12-active.y-band),0.,1.);
       py+=(rest.y-active.y)*phase;
     }
     else py=mix(rest.x,rest.y,(q.y-active.x)/max(.0001,active.y-active.x));
     samplePos.y=py;
     vec3 current=ink(center+B*samplePos*w);
     float join=fall(.006,.054,abs(q.y-seam))*fall(.56,1.,abs(x))*fall(.0,.09,spacing)*phrase;
     return mix(current,vec3(.247,.062,.078),join*.91);
   }
   vec3 surface=ink(center+B*samplePos*w);
   if(height<.001)return surface;
   float v=clamp((y-upper)/max(.001,height),0.,1.);
   float oral=fall(.62,1.,r);
   float light=oral*(.66+.34*(1.-abs(x)));
   vec3 throat=vec3(.148,.031,.050)*(.57+.57*light);
   vec3 tongue=vec3(.55,.172,.209)*light;
   float tongueEdge=smoothstep(.54,.92,v)*smoothstep(.078,.30,height);
   vec3 cavity=mix(throat,tongue,tongueEdge);
   float joints=pow(abs(cos(x*13.)),9.);
   float toothHeight=(.042+.079*teeth)*(1.-.76*rounding)*fall(.35,.81,r);
   float palate=y-upper+.015*arch*sin(8.*x);
   float incisors=fall(toothHeight-.027,toothHeight+.011,palate+.008*joints)*smoothstep(.01,.073,height)*fall(.52,.83,r);
   vec3 enamel=vec3(.90,.795,.742)*(.43+.49*light)*(.53+.45*smoothstep(.0,.067,y-upper))*(1.-.079*joints);
   cavity=mix(cavity,enamel,incisors);
   if(painted>.5){
     // A separate palate and jaw texture. The upper row of teeth is revealed
     // by the moving lip, and the distance to the tongue follows the syllable.
     float sourceX=955.+x*61.;
     float top=465.-x*14.1+5.7*x*x-.83*sin(8.*x);
     float relief=max(0.,1.-x*x);
     // A thin rim of enamel appears first. During open vowels the inner
     // lip occludes part of it and the jaw reveals more of the tongue.
     float ceiling=top+2.3+max(0.,.33-teeth)*6.+rounding*4.5+2.1*smoothstep(.20,.65,opening);
     float at=min(ceiling+(y-upper)*w*1.04,top+20.6*relief);
     float low=top+(.63+.13*opening)*30.*relief;
     float sy=mix(at,low,smoothstep(.58,1.,v)*smoothstep(.18,.35,height));
     vec3 tissue=texture2D(detail,vec2(sourceX,sy)/frame).rgb;
     float falloff=fall(.50,.93,r);
     cavity=mix(throat,mix(tissue,tissue*vec3(1.17,1.16,1.13),incisors),falloff);
   }
   float soft=.71/w;
   float cut=smoothstep(upper-soft,upper+soft,y)*fall(lower-soft,lower+soft,y)*smoothstep(.0,soft*2.,height);
   return mix(surface,cavity,cut);
 }
 void main(){
   if(layer==0){gl_FragColor=vec4(texture2D(environment,st).rgb,1.);return;}
   vec4 m=texture2D(mattes,st);
   float a=layer==1?m.a:(layer==2?m.r:m.g);
   if(a<.002)discard;
   vec3 col=layer==1?texture2D(undercoat,st).rgb:texture2D(photo,st).rgb;
   if(layer==2||(layer==1&&closeUp<.5)){
     vec2 p=st*frame;
     if(closeUp>.5&&brow>.002){
       vec4 ed=p.x<922.?leftEye:rightEye;
       mat2 M=basis(ed);
       vec2 uv=((p-(ed.xy+ed.zw)*.5)*M)/45.;
       float mask=fall(.25,.64,abs(uv.y+.87))*fall(.59,1.46,abs(uv.x));
       col=ink(p+M*vec2(0.,brow*mask*2.12));
     }
     col=lid(col,p,leftEye,-1.);
     col=lid(col,p,rightEye,1.);
     col=mouth(col,p);
   }
   gl_FragColor=vec4(col*(1.+relight),a);
 }`
 function renderer(el){
   const gl=el.getContext('webgl',{antialias:false,alpha:false,depth:false,preserveDrawingBuffer:true})
   if(!gl)return null
   const pr=gl.createProgram()
   for(const [type,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
     const q=gl.createShader(type);gl.shaderSource(q,code);gl.compileShader(q)
     if(!gl.getShaderParameter(q,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(q))
     gl.attachShader(pr,q);gl.deleteShader(q)
   }
   gl.linkProgram(pr)
   if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr))
   const buffer=gl.createBuffer(),normals=gl.createBuffer(),index=gl.createBuffer(),textures=[]
   const names={},loc=k=>names[k]??=gl.getUniformLocation(pr,k)
   const armBuffer=gl.createBuffer(),armRows=new Float32Array(44*4)
   let mesh
   function bind(img,mask,face,id,hand,marks,expression){
     const G=mesh=geometry(face,id,mask,hand)
     const {w,h,X,Y,c,s,d,palm,anchorX,anchorY}=G
     el.width=w;el.height=h;gl.viewport(0,0,w,h)
     gl.useProgram(pr)
     gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,G.data,gl.STATIC_DRAW)
     gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,G.idx,gl.STATIC_DRAW)
     for(const [key,channels,offset] of [['point',3,0],['uv',2,3],['skin',4,5],['contact',3,9]]){
       const n=gl.getAttribLocation(pr,key)
       gl.enableVertexAttribArray(n);gl.vertexAttribPointer(n,channels,gl.FLOAT,false,48,offset*4)
     }
     gl.bindBuffer(gl.ARRAY_BUFFER,normals);gl.bufferData(gl.ARRAY_BUFFER,G.normal,gl.STATIC_DRAW)
     const ni=gl.getAttribLocation(pr,'normal')
     gl.enableVertexAttribArray(ni);gl.vertexAttribPointer(ni,3,gl.FLOAT,false,12,0)
     gl.bindBuffer(gl.ARRAY_BUFFER,armBuffer)
     if(G.weights)gl.bufferData(gl.ARRAY_BUFFER,G.weights,gl.STATIC_DRAW)
     for(const [name,offset] of [['grip',0],['distal',16]]){
       const i=gl.getAttribLocation(pr,name)
       if(G.weights){
         gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,offset)
       }else gl.disableVertexAttribArray(i)
     }
     el.dataset.armBones=G.weights?'22':'0'
     const {body,back,tags}=separate(img,mask,G,!!hand)
     const units={photo:img,environment:back,undercoat:body,mattes:tags,detail:expression||img}
     let unit=0
     for(const [name,source] of Object.entries(units)){
       gl.activeTexture(gl.TEXTURE0+unit)
       gl.bindTexture(gl.TEXTURE_2D,textures[unit]??=gl.createTexture())
       for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE)
       for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR)
       if(source instanceof Uint8Array)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,source)
       else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source)
       gl.uniform1i(loc(name),unit++)
     }
     function span(x,y,k){return [x-d*c*k,y-d*s*k,x+d*c*k,y+d*s*k]}
     marks??=[...span(face[0],face[1],.24),...span(face[2],face[3],.24),...span(face[4],face[5],.35)]
     if(id===4){
       marks=marks.slice()
       marks.splice(4,4,...(w>1000?[852,169,875,157]:[276,114,295,103]))
     }
     if(id===6){
       marks=marks.slice()
       for(let n=1;n<8;n+=2)marks[n]+=1.9
     }
     const frameKey=(id>=20||w===1672?'':'p')+String(id).padStart(2,'0')
     const lids=window.eyelidPoints?.[frameKey]
     gl.uniform1f(loc('traced'),lids?1:0)
     if(lids){
       marks=marks.slice()
       for(const [i,[x,y,u,v,top,low,lash]] of lids.entries()){
         marks.splice(4*i,4,x,y,u,v)
         const scale=2/length(u-x,v-y)
         const vec=top.flatMap((t,k)=>[t*scale,low[k]*scale,lash[k]*scale])
         gl.uniform3fv(loc(i?'orbitR[0]':'orbitL[0]'),new Float32Array(vec))
       }
     }
     for(const [i,key] of ['leftEye','rightEye','lips'].entries())gl.uniform4fv(loc(key),marks.slice(i*4,i*4+4))
     gl.uniform1f(loc('painted'),hand&&expression?1:0)
     gl.uniform1f(loc('awake'),expression&&!hand?(id===1?1:2):0)
     G.rig=lipRig(marks,id)
     el.dataset.lipControls=G.rig?'26':'custom'
     gl.uniform1f(loc('rigged'),G.rig?1:0)
     const shape={0:[-.34,.54],4:[-.24,.757],8:[-.132,.224],9:[.004,.32],12:[-.32,.44],13:[-.24,.50]}
     gl.uniform2fv(loc('lipEdges'),shape[id]||[0,0])
     gl.uniform1f(loc('roundEye'),id===4?1:0)
     mesh.passes=hand?4:2
     gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
     gl.uniform2f(loc('mid'),X,Y);gl.uniform2f(loc('frame'),w,h)
     gl.uniform2f(loc('axis'),c,s);gl.uniform2f(loc('lip'),anchorX,anchorY)
     gl.uniform1f(loc('d'),d)
     gl.uniform1f(loc('closeUp'),hand?1:0)
     gl.uniform1f(loc('smile'),Number([0,4,8,9,12,13].includes(id)))
     gl.uniform4f(loc('brace'),G.rest?(id===14||id===15||id===17?-.75:.55):-s*.87,G.rest?1.23:c*1.03,hand?-2.36:palm[0],hand?1.94:palm[1]-palm[2]*.96)
     el.dataset.triangles=G.idx.length/3
   }
   function draw(q){
     gl.uniform3f(loc('headTurn'),q.pitch,q.yaw,q.roll)
     gl.uniform3f(loc('body'),q.shift,q.rise,q.inhale)
     if(mesh.weights)gl.uniform4fv(loc('armRows[0]'),snowPose(q,armRows))
     gl.uniform2f(loc('gaze'),q.gx,q.gy)
     gl.uniform1f(loc('tuft'),q.tuft)
     gl.uniform1f(loc('blink'),q.blink)
     gl.uniform1f(loc('jaw'),q.jaw)
     if(mesh.rig)gl.uniform4fv(loc('chain[0]'),mesh.rig(q))
     gl.uniform1f(loc('brow'),q.brow)
     gl.uniform1f(loc('phrase'),q.dialogue)
     gl.uniform4f(loc('vowel'),q.speech,q.wide,q.round,q.teeth)
     for(let n=0;n<mesh.passes;n++){
       gl.uniform1i(loc('layer'),n)
       if(n>=2){
         gl.enable(gl.SCISSOR_TEST)
         if(n===2)gl.scissor(365,310,904,mesh.h-310)
         else gl.scissor(0,0,735,570)
       }
       gl.drawElements(gl.TRIANGLES,mesh.idx.length,gl.UNSIGNED_SHORT,0)
     }
     gl.disable(gl.SCISSOR_TEST)
   }
   return {bind,draw}
 }
 function motor(id){
   let t=0,gx=0,gy=0,hx=0,hy=0,elapsed=50,intensity=0,hair=0,wrist=0,fingers=0,jaw=0
   let gesture='',tilt=0,squint=0,glancing=0,silence=10,phrase=-1,sinceBlink=5,brow=0,dialogue=0
   let lift=0,bend=0,follow=0,rest=0
   let part=0,spread=0,purse=0,incisors=0
   const support=[3,11,13,14,15,16,17,18].includes(id)
   const resting=[1,5].includes(id)
   let waking=!resting,awake=resting?0:1,blinkAt=3.4+(id%17)*.092,autoBlink=-1
   function wake(){if(!waking){waking=true;blinkAt=t+3.72;sinceBlink=0}}
   const envelope=(x,start,peak,hold,end)=>ease(start,peak,x)*fall(hold,end,x)
   return {
    wake,
    cue(force=1,zone=''){if(elapsed<.24&&!zone)return;elapsed=0;intensity=force;gesture=zone},
    step(dt,x,y,audio){
     const step=(last,v,k)=>last+(v-last)*(-Math.expm1(-k*dt))
     t+=dt;elapsed+=dt;sinceBlink+=dt
     const {open,wide:w,round:r,seal,teeth:z}=typeof audio==='object'?audio:{open:audio*.53,wide:0,round:0,seal:0,teeth:0}
     if(typeof audio==='object'||audio>0)wake()
     if(waking)awake=Math.min(1,awake+dt/.28)
     // Carry the previous vowel through a transition, except at lip contact.
     // Distinct attack and release speeds keep cheeks and chin out of the seal.
     const contact=1-ease(.16,.84,seal)
     part=step(part,open*(1-seal),open>part?50:36)
     spread=step(spread,w,w>spread?29:19)
     purse=step(purse,r,r>purse?34:22)
     incisors=step(incisors,z,z>incisors?40:30)
     const speech=part*contact,wide=spread*(1-.48*purse),round=purse,teeth=incisors*contact
     dialogue=step(dialogue,typeof audio==='object'||audio>0?1:0,typeof audio==='object'?17:6)
     jaw=step(jaw,open*(1-.75*seal),open>jaw?24:16)
     if(open+teeth>.05){
       silence=0;phrase=phrase<0?0:phrase+dt
     }else{
       silence+=dt
       if(silence>.063&&phrase>.36&&t>=blinkAt-.60&&sinceBlink>2.85){blinkAt=t;phrase=-1}
       if(silence>.28)phrase=-1
     }
     const u=elapsed
     const touch=gesture==='palm',cheek=gesture==='face'
     const idle=ease(1.76,3.23,u)
     const cyc=(t+id*.073)%13.81
     const pause=envelope(cyc,1.52,2.27,2.85,3.8)*idle
     const glance=envelope(cyc,6.81,6.95,7.63,7.82)*idle
     const bow=envelope(u,.115,cheek ? .84:.57,cheek?1.21:.80,cheek?2.12:1.65)*intensity
     const look=envelope(u,.01,.112,.41,.79)*intensity
     const handLook=touch?envelope(u,.0,.097,.44,.78):0
     // Only the blink clock (or explicit touch) closes the eyelids. Audio
     // pauses may bring the next blink forward but cannot retrigger it.
     if(waking&&t>=blinkAt&&sinceBlink>2.6){
       autoBlink=t;sinceBlink=0;blinkAt=t+3.55+1.82*(.5+.5*sin(t*4.771+id))
     }
     const forced=touch?envelope(u,.45,.52,.59,.73):cheek?envelope(u,.06,.17,.32,.54):0
     const blink=Math.max(envelope(t-autoBlink,0,.077,.128,.267),forced)
     squint=step(squint,blink,92)
     gx=step(gx,limit(x*.87-.46*glance-.16*look-.65*handLook,-1,1),30)
     gy=step(gy,limit(y*.8+.28*pause+.29*look+.70*handLook,-1,1),24)
     hx=step(hx,gx,5.4);hy=step(hy,gy,5)
     brow=step(brow,.51*tilt+.39*handLook+envelope(phrase,.0,.21,.35,.73)*.86,9)
     const breath=.5-.5*cos(t*1.39+.23*sin(1.39*t))
     const k=id===7?1:support?.35:.56
     tilt=step(tilt,limit(pause*.57+bow,0,1),11)
     glancing=step(glancing,glance,6)
     const roll=k*(.024*hx-.042*tilt+.012*glancing)
     hair=step(hair,roll,9)
     // Take the weight at the shoulder before flexing the elbow. A small
     // preparatory recoil precedes the offer. The palm turns as the arm
     // slows down, then each finger closes and releases with a short delay.
     const strength=touch?limit(intensity/1.2):0
     const rock=envelope(u,.00,.11,.12,.31)
     const letGo=envelope(u,1.78,2.03,2.09,2.43)
     const move=(from,to,k)=>from+limit(step(from,to,k)-from,-2.6*dt,4.8*dt)
     lift=move(lift,strength*(envelope(u,.07,.43,.93,1.87)-.23*rock),19)
     bend=move(bend,strength*(envelope(u,.10,.61,1.02,1.97)-.19*rock-.058*letGo),16)
     wrist=move(wrist,strength*(envelope(u,.19,.77,1.11,2.10)-.27*rock-.09*letGo),15)
     fingers=move(fingers,strength*(envelope(u,.42,.97,1.09,1.74)-.21*envelope(u,.11,.37,.42,.64)),15)
     follow=step(follow,fingers,8.5)
     rest=step(rest,idle*(.29*breath+.44*pause+.12*glancing),9)
     return {
       pitch:k*(-.057*hy-.105*tilt),yaw:k*(.086*hx-.034*tilt),roll,fingers,
       shift:id===7?.015*lift:0,rise:-.012*breath-(id===7?.011*lift:0),inhale:.004*breath,
       arm:id===7?{lift,bend,turn:wrist,grasp:fingers,follow,rest}:null,
       gx,gy,brow,dialogue,blink:Math.max(1-ease(0,1,awake),squint),speech,jaw,wide,round,teeth,tuft:limit(.52*(hair-roll),-.009,.009)
     }
    }
   }
 }
 return {renderer,motor}
})()
