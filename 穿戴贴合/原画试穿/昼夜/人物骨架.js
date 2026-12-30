'use strict'
// PET-007 · portrait stage. Coordinates are in interocular distances, +Y down.
// Separate stage, torso, head and hand. Units are interocular distances.
window.PortraitStage=(()=>{
 const limit=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
 const ease=(a,b,x)=>{let v=limit((x-a)/(b-a));return v*v*(3-2*v)}
 const fall=(a,b,x)=>1-ease(a,b,x)
 const length=Math.hypot, {sin,cos}=Math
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
   let at=0,it=0
   const rest=[3,11,13,14,15,16,17,18].includes(id)
   const palm=hand||[ -2.18,8.18,2.35 ]
   for(let j=0;j<m;j++)for(let i=0;i<n;i++){
     const k=j*n+i,x=U[i],y=V[j],u=(X+x*d)/w,v=(Y+y*d)/h
     const side=x*c+y*s,down=-x*s+y*c
     const border=ease(0,.68,Math.min(u*w,v*h,(1-u)*w,(1-v)*h)/d)
     const radius=length(side*.82,(down+.14)*.67)
     const head=fall(1.14,1.54,radius)
     const round=.025-.34*Math.min(1.55,radius*radius)
     const raw=flat[k],inside=fall(.69,1.04,length((side-wide*ease(.1,1,down))*.94,down*.59))
     const depth=raw< -1.1?round:round+inside*(raw-round)
     const z=depth*head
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
       pin=ease(.48,1.33,q)
     }
     if(id===7){
       const shaft=hand?.[3]??1.45
       pin*=fall(shaft-.55,shaft-.06,x-y*(hand?.[4]??.245))
     }
     const handD=length((x-palm[0])*.91,y-palm[1])/palm[2]
     const reach=id===7?fall(.64,1.52,handD)*(hand?ease(.49,1.21,y):ease(1.65,3.0,y)):0
     // The near hand protrudes from the plane of the sleeve. The change
     // from palm to fingertips follows the arc of the metacarpal joints.
     const handZ=reach*(.76+.59*Math.max(0,1-handD*handD))
     data.set([x,y,z+handZ,u,v,head,chest,jaw,hair,pin*border,reach*border,inside],at);at+=12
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
   return {data,normal,idx,X,Y,c,s,d,w,h,palm,rest,anchorX,anchorY}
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
   // Head in red, the approaching hand and its cuff in green. The silhouette
   // under the chin is traced separately from the collar and the umbrella.
   let cut
   if(custom){
     g.clearRect(0,0,w,h)
     g.fillStyle='#f00'
     g.fill(new Path2D('M440 -10 H1201 L1201 199 L1180 333 L1118 400 L1078 407 Q1067 452 1053 472 C1035 521 1026 551 1002 562 C982 570 948 573 934 568 Q875 542 815 504 Q778 480 756 427 L748 432 Q714 426 686 403 L624 413 L440 385 Z'))
     g.fillStyle='#0f0'
     g.fill(new Path2D('M70 446 L286 462 L325 566 Q387 587 458 614 C538 637 591 723 607 770 C650 763 667 813 623 833 L526 911 L490 950 H244 L134 873 L76 714 Z'))
     cut=g.getImageData(0,0,w,h).data
   }
   const body=new Uint8Array(art),back=new Uint8Array(art)
   // Extend each cut edge once, before playback. Pixels in the exposed strip
   // come from the nearest uncovered neighbour, never the displaced portrait.
   function extend(dst,inner){
     let a=0,b=0
     for(let j=0;j<n;j++){
       const k=j*4
       const hole=inner?tags[k]+tags[k+1]>6:tags[k+2]>10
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
       tags[k+1]=Math.min(opacity,cut[k+1]*cut[k+3]/255)
     }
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
     // Fill the narrow patch exposed under the thumb from the surrounding
     // unfocused scenery. Smooth the edge at bind time only, never per frame.
     const line=184,stride=line*3,field=new Float32Array(stride*160),holes=[]
     for(let y=485;y<645;y++)for(let x=81;x<265;x++){
       const k=(y*w+x)*4,p=(y-485)*stride+(x-81)*3
       const empty=x>97&&x<252&&y>490&&y<635&&
         (tags[k+1]>0||tags[k+2]>0||art[k]>art[k+2]+8)
       if(empty){holes.push(p);tags[k+3]=0}
       for(let z=0;z<3;z++)field[p+z]=empty?art[(y*w+91)*4+z]:art[k+z]
     }
     for(let iter=0;iter<54;iter++)for(let j=0;j<holes.length;j++){
       const p=holes[j]
       for(let k=p;k<p+3;k++)field[k]+=.423*(field[k-stride]+field[k+stride]+field[k-3]+field[k+3]-4*field[k])
     }
     for(const p of holes){
       const k=(((p/stride|0)+485)*w+(p%stride)/3+81)*4
       for(let z=0;z<3;z++)body[k+z]=back[k+z]=limit(field[p+z],0,255)
     }
   }
   return {body,back,tags}
 }
 const vs=`
 precision highp float;
 attribute vec3 point,normal,contact;
 attribute vec2 uv;
 attribute vec4 skin;
 uniform vec2 frame,mid,axis,lip;
 uniform vec3 headTurn,body,reach;
 uniform float d,jaw,tuft,knuckles,closeUp;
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
   v+=skin.z*lower*(roll(pitch(arm,-.071*jaw)-arm,atan(axis.y,axis.x)));
   vec3 neck=vec3(brace.xy,-.39);
   vec3 spine=vec3(0.,2.48,-.56);
   vec3 transported=pitch(v-spine,headTurn.x*.18)+spine;
   vec3 skull=roll(yaw(pitch(transported-neck,headTurn.x*.82),headTurn.y),headTurn.z+tuft*skin.w)+neck;
   vec3 delta=(skull-point)*face;
   delta+=body*max(face,skin.y);
   delta.z+=body.z*skin.y;
   if(layer==2){
     // The jaw and hair overlap the torso. Pin only at the outer screen edge.
     delta*=smoothstep(0.,.26,min(min(st.x,1.-st.x)*frame.x,min(st.y,1.-st.y)*frame.y)/d);
   }else delta*=contact.x;
   if(layer==3 || (layer==1&&closeUp<.5&&contact.y>.0)){
     vec3 lever=point-vec3(brace.zw,1.55);
     vec3 wrist=roll(pitch(lever,reach.x),reach.y)-lever;
     wrist.xy+=vec2(.012,-.114)*reach.z;
     vec3 phalanx=point-vec3(-3.09,2.81,1.03);
     float distal=smoothstep(-.08,.42,phalanx.y);
     wrist+=closeUp*distal*(pitch(phalanx,.18*knuckles)-phalanx);
     if(layer==3)delta=wrist*smoothstep(0.,.42,(1.-st.y)*frame.y/d);
     else delta+=contact.y*wrist;
   }
   vec2 screen=(point.xy+delta.xy)*(1.+delta.z*.022);
   vec3 N=normalize(normal+vec3(0.,0.,.001));
   vec3 turned=roll(yaw(pitch(N,headTurn.x),headTurn.y),headTurn.z);
   vec3 warm=normalize(vec3(-.82,-.18,.74)),cold=normalize(vec3(.9,-.32,.36));
   float kw=max(0.,dot(turned,warm))-max(0.,dot(N,warm));
   float kc=max(0.,dot(turned,cold))-max(0.,dot(N,cold));
   relight=face*contact.z*(kw*vec3(.29,.17,.11)+kc*vec3(.08,.14,.22));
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
 uniform mediump int layer;
 vec3 ink(vec2 p){return texture2D(photo,p/frame).rgb;}
 float fall(float a,float b,float x){return 1.-smoothstep(a,b,x);}
 mat2 basis(vec4 ends){
   vec2 u=normalize(ends.zw-ends.xy);
   return mat2(u,vec2(-u.y,u.x));
 }
 vec3 lid(vec3 old,vec2 p,vec4 ends,float side){
   vec2 center=(ends.xy+ends.zw)*.5;
   float w=distance(ends.xy,ends.zw)*.5;
   mat2 B=basis(ends);
   vec2 q=((p-center)*B)/w;
   if(abs(q.x)>1.39||abs(q.y)>1.17)return old;
   float b=smoothstep(.0,1.,clamp(blink*1.025+.02*side*blink*(1.-blink),0.,1.));
   float x=q.x,t=max(0.,1.-x*x);
   float arc=pow(t,.80);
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
 vec3 mouth(vec3 old,vec2 p){
   float opening=vowel.x,wide=vowel.y,rounding=vowel.z,teeth=vowel.w;
   if(dot(vowel,vec4(1.))+smile*phrase<.002)return old;
   vec2 center=(lips.xy+lips.zw)*.5;
   float w=distance(lips.xy,lips.zw)*.5;
   mat2 B=basis(lips);
   vec2 q=((p-center)*B)/w;
   if(abs(q.x)>1.55||abs(q.y)>1.15)return old;
   float influence=fall(1.,1.55,abs(q.x))*smoothstep(-.53,-.23,q.y)*fall(.64,1.12,q.y);
   float x=q.x/(1.+(.080*wide-.219*rounding)*influence);
   // The commissures come forward and lose their upturn on rounded vowels.
   q.y-=(.095*rounding+.056*opening)*influence*smoothstep(.14,1.,abs(x));
   float arch=max(0.,1.-x*x);
   float centre=mix(.052,.111,closeUp)*arch;
   centre+=closeUp*(.015*sin(x*8.)-.01*x)*arch;
   float r=abs(x)/(.89-.38*rounding);
   float profile=pow(max(0.,1.-r*r),mix(1.26,.53,rounding));
   float aperture=(opening*(.46+.107*rounding)+teeth*.086)*profile;
   float y=q.y-centre;
   float height=aperture*(1.-smile);
   float upper=-.225*height,lower=.775*height;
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
     float ceiling=top+2.5+max(0.,.31-teeth)*6.+rounding*4.5;
     float at=min(ceiling+(y-upper)*w*1.04,top+20.6*relief);
     float low=top+(.63+.13*opening)*30.*relief;
     float sy=mix(at,low,smoothstep(.58,1.,v)*smoothstep(.18,.35,height));
     vec3 tissue=texture2D(detail,vec2(sourceX,sy)/frame).rgb;
     float falloff=fall(.50,.93,r);
     cavity=mix(throat,mix(tissue,tissue*vec3(1.32,1.31,1.27),incisors),falloff);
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
     for(const [i,key] of ['leftEye','rightEye','lips'].entries())gl.uniform4fv(loc(key),marks.slice(i*4,i*4+4))
     gl.uniform1f(loc('painted'),expression?1:0)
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
     gl.uniform3f(loc('reach'),q.curl,q.wrist,q.offer)
     gl.uniform2f(loc('gaze'),q.gx,q.gy)
     gl.uniform1f(loc('tuft'),q.tuft)
     gl.uniform1f(loc('knuckles'),q.fingers)
     gl.uniform1f(loc('blink'),q.blink)
     gl.uniform1f(loc('jaw'),q.jaw)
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
   const support=[3,11,13,14,15,16,17,18].includes(id)
   const closed=[1,5].includes(id)
   const envelope=(x,start,peak,hold,end)=>ease(start,peak,x)*fall(hold,end,x)
   return {
    cue(force=1,zone=''){if(elapsed<.24&&!zone)return;elapsed=0;intensity=force;gesture=zone},
    step(dt,x,y,audio){
     const step=(last,v,k)=>last+(v-last)*(-Math.expm1(-k*dt))
     t+=dt;elapsed+=dt;sinceBlink+=dt
     const {open,wide,round,seal,teeth}=typeof audio==='object'?audio:{open:audio*.53,wide:0,round:0,seal:0,teeth:0}
     const speech=open*(1.-seal)
     dialogue=step(dialogue,typeof audio==='object'||audio>0?1:0,typeof audio==='object'?28:6)
     jaw=step(jaw,speech,23)
     if(open+teeth>.05){
       silence=0;phrase=phrase<0?0:phrase+dt
     }else{
       silence+=dt
       if(silence>.042&&phrase>.33&&sinceBlink>1.95){sinceBlink=0;phrase=-1}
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
     const offer=touch?envelope(u,.14,.81,1.17,2.09)*intensity:0
     const handLook=touch?envelope(u,.0,.097,.44,.78):0
     const restingBlink=Math.max(envelope(cyc,1.36,1.45,1.55,1.71),envelope(cyc,6.83,6.90,6.98,7.10),
       envelope(cyc,10.48,10.59,10.72,10.91))
     const replyBlink=touch?envelope(u,.45,.52,.61,.76):cheek?envelope(u,.06,.21,1.12,1.43):0
     const comma=envelope(sinceBlink,0,.076,.17,.33)
     const blink=Math.max(restingBlink*idle*ease(.3,.65,silence)*ease(.55,1.65,sinceBlink),replyBlink,comma)
     squint=step(squint,blink,85)
     gx=step(gx,limit(x*.87-.46*glance-.16*look-.65*handLook,-1,1),30)
     gy=step(gy,limit(y*.8+.28*pause+.29*look+.70*handLook,-1,1),24)
     hx=step(hx,gx,5.4);hy=step(hy,gy,5)
     brow=step(brow,.51*tilt+.39*handLook+envelope(phrase,.0,.21,.35,.73)*.86,9)
     const breath=.5-.5*cos(t*1.39+.23*sin(1.39*t))
     const k=support ? .45:1
     tilt=step(tilt,limit(pause*.57+bow,0,1),11)
     glancing=step(glancing,glance,6)
     const roll=k*(.024*hx-.042*tilt+.012*glancing)
     hair=step(hair,roll,9)
     wrist=step(wrist,offer,10)
     fingers=step(fingers,wrist,6)
     return {
       pitch:k*(-.057*hy-.105*tilt),yaw:k*(.086*hx-.034*tilt),roll,fingers,
       shift:0,rise:-.012*breath,inhale:.004*breath,
       offer:wrist,curl:.047*wrist,wrist:.033*wrist,
       gx,gy,brow,dialogue,blink:closed?0:squint,speech,jaw,wide,round,teeth,tuft:limit(.52*(hair-roll),-.009,.009)
     }
    }
   }
 }
 return {renderer,motor}
})()
