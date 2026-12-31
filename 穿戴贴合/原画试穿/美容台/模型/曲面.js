'use strict'
// Measured landmarks from the two original illustrations in a 640-wide
// camera. Each row traces a strip across the same anatomical landmarks.
// Keep each paw on exactly one skin. The rear feet bend with the pelvis.
window.salonModel=(()=>{
 const {cos,sin,PI,hypot,sqrt,exp,abs,min,max}=Math
 const lerp=(a,b,t)=>a+(b-a)*t,clamp=x=>min(1,max(0,x))
 const ramp=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
 const bell=(x,y,a,b,w,h)=>exp(-((x-a)**2/w**2+(y-b)**2/h**2))
 const rows={
  5:[
  // ears, circlet and brows
  [0,0,[107,239,290,319,352,377,392,439,490,566],[85,169,219,254,294,322,363,394,432,503]],
  [98,81,[121,238,292,319,351,372,393,426,472,570],[80,154,217,254,297,319,367,392,442,508]],
  [117,104,[134,247,301,322,351,382,401,430,476,550],[76,165,222,254,297,322,368,391,441,516]],
  [139,133,[132,251,299,321,351,382,406,431,470,535],[78,160,224,254,286,315,342,376,408,490]],
  // inner and outer canthi, iris centres, muzzle bridge and whisker pads
  [165,162,[132,262,314,353,391,409,422,432,442,446,452,500],[78,171,248,268,284,297,310,329,343,356,383,451],
      [0,0,0,1,2,1,-3,-7,-11,-13,-16,-16]],
  [190,174,[102,251,315,354,390,413,433,449,456,461,465,510],[70,152,246,265,278,292,305,320,333,350,384,448],
      [0,0,0,0,-4,-7,-13,-21,-21,-22,-24,-25]],
  [210,194,[113,260,307,338,393,427,448,453,458,504],[64,159,246,260,280,302,321,343,382,469],
      [0,0,0,0,-4,-15,-25,-26,-24,-22]],
  [231,220,[112,259,310,329,363,400,433,444,452,520],[86,162,253,268,282,305,322,349,373,454],
      [0,0,0,0,0,0,-7,-12,-6,-6]],
  // neck, clasp, mantle, outer hem
  [244,235,[111,210,313,351,382,417,446,465,485,529],[77,168,239,266,283,303,321,348,372,447]],
  [264,251,[91,192,288,346,385,422,447,467,489,532],[74,165,227,260,283,304,322,344,388,440]],
  [284,277,[87,174,264,323,382,420,446,468,494,527],[72,154,219,249,277,303,321,350,404,449]],
  [316,314,[67,147,223,286,352,393,426,440,477,512],[58,140,213,231,265,286,306,321,382,421]],
  [351,346,[63,148,197,253,343,383,411,435,452,473],[49,129,215,235,254,265,284,310,372,421]],
  [386,378,[74,130,195,236,327,382,408,439,452,480],[100,146,192,227,252,262,286,315,372,435]],
  // tail, hind foot, front shins
  [420,414,[66,136,214,257,342,378,408,433,450,471],[112,155,191,211,254,274,293,317,372,440]],
  [449,450,[62,127,244,297,344,377,395,420,442,507],[109,141,191,230,260,273,282,299,316,431]],
  [468,467,[64,147,246,314,345,373,398,426,454,512],[112,168,209,243,259,276,281,296,316,397]],
  [487,484,[70,164,264,314,345,372,397,428,460,517],[123,176,221,247,262,280,286,298,318,394]],
  [506,498,[95,166,269,312,347,375,396,431,463,522],[138,182,224,249,260,279,285,297,320,393]],
  [552,552,[95,166,269,312,347,375,396,431,463,522],[138,182,224,249,260,279,285,297,320,393]]
  ],
  0:[
  // Raised plume gradually folds behind the skirt. The head keeps its tilt.
  [0,0,[60,129,230,275,321,356,406,463,511,555],[64,135,149,188,228,254,302,361,409,452]],
  [89,71,[66,158,231,268,312,356,406,463,511,555],[71,133,157,190,231,257,302,361,408,449],[0,0,0,0,0,0,0,0,0,0],[129,138,72,0,0,0,0,0,0,0]],
  [138,114,[77,174,250,271,313,356,406,463,508,550],[90,146,172,190,229,256,302,361,406,447],null,[162,181,114,0,0,0,0,0,0,0]],
  [169,153,[80,171,233,286,324,356,408,460,515,548],[125,174,190,200,230,257,300,355,410,444],null,[173,170,113,6,0,0,0,0,0,0]],
  [203,185,[76,174,252,299,337,388,414,438,466,489,550],[128,182,196,203,233,283,306,330,361,385,445],
      [0,0,0,0,0,0,0,-13,-28,-29,-16],[184,184,113,0,0,0,0,-12,-25,-25,-16]],
  [224,203,[72,159,249,300,348,407,439,463,487,543],[127,180,207,219,242,302,327,350,375,441],
      [0,0,0,0,0,0,-4,-12,-17,-16],[182,187,125,0,0,0,0,-6,-7,-11]],
  [247,232,[70,152,254,315,363,413,451,472,490,531],[131,178,213,231,260,306,337,358,379,432],
      [0,0,0,0,0,0,-3,-7,-12,-13],[171,175,116,0,0,0,-3,-4,-7,-8]],
  [272,261,[83,157,237,295,356,407,447,473,490,515],[132,176,205,232,269,303,336,357,386,410],null,[166,160,98,85,0,0,0,0,0,0]],
  // ribbon, waistband, pendant, sleeves, cuffs
  [298,279,[101,154,230,290,360,407,449,475,494,530],[139,175,208,233,270,301,337,365,398,431],null,[149,141,82,69,0,0,0,0,0,0]],
  [324,302,[88,129,223,289,343,398,447,471,498,532],[146,178,220,240,249,289,338,369,416,443],null,[139,133,89,61,18,0,0,0,0,0]],
  [355,335,[96,155,227,302,330,385,441,476,491,530],[151,183,232,258,279,301,357,397,424,443],null,[119,116,72,28,3,0,0,0,0,0]],
  [382,357,[105,160,217,271,310,335,365,393,421,459,499],[162,208,252,267,276,290,313,344,368,393,443],null,[86,72,55,32,11,2,0,0,0,0,8]],
  [407,398,[92,146,186,227,286,321,347,376,414,443,489],[173,221,255,277,302,315,328,352,378,404,441],null,[46,39,27,19,6,0,0,0,0,0,2]],
  [432,438,[87,123,156,195,246,307,342,379,412,453,501],[182,215,253,282,311,325,352,382,392,414,451],null,[22,19,14,11,4,0,0,0,2,5,4]],
  [456,461,[82,118,150,196,243,308,343,381,410,454,525],[182,218,252,287,317,332,361,390,398,420,452],null,[16,16,11,9,6,0,0,0,0,0,0]],
  [482,488,[83,117,149,200,247,300,341,380,417,462,512],[179,216,250,288,321,332,363,389,395,421,450],null,[9,9,9,5,4,0,0,0,0,0,0]],
  [509,511,[83,117,149,200,247,300,341,380,417,462,512],[179,216,250,288,321,332,363,389,395,421,450]],
  [566,566,[83,117,149,200,247,300,341,380,417,462,512],[179,216,250,288,321,332,363,389,395,421,450]]
  ]
 }

 const H=p=>640*portraitFit.box(p).h/portraitFit.box(p).w
 function section(row,u){
  const [ya,yb,ax,bx,offa,offb]=row
  let i=0
  while(i<ax.length&&ax[i]+bx[i]<u*2)i++
  const j=i-1
  const x0=j<0?0:ax[j],x1=i===ax.length?640:ax[i],x2=j<0?0:bx[j],x3=i===ax.length?640:bx[i]
  const k=(2*u-x0-x2)/(x1+x3-x0-x2)
  return [lerp(x0,x1,k),ya+lerp(offa?.[j]||0,offa?.[i]||0,k),
          lerp(x2,x3,k),yb+lerp(offb?.[j]||0,offb?.[i]||0,k)]
 }
 
 // Depth in the same units as the photo landmarks. Sum overlapping
 // volumes for the skull, muzzle, ribcage, thighs and pads, measured in
 // both views. This keeps occlusion independent of the spacing of UV rows.
 function relief(c,x,y,front){
  const bulge=(X,Y,w,h,z)=>z*bell(x,y,X,Y,w,h)
  if(c){
   if(front)return bulge(320,174,85,73,78)+bulge(320,183,32,24,28)
       +bulge(275,127,19,36,14)+bulge(360,127,19,36,14)
       +bulge(320,291,99,105,64)+bulge(320,394,158,113,30)
       +bulge(295,390,24,120,27)+bulge(344,390,24,120,27)
       +bulge(245,416,44,51,21)+bulge(395,416,44,51,21)
       +bulge(297,482,21,19,27)+bulge(341,482,21,19,27)
       +bulge(159,444,60,42,24)
   return bulge(379,177,85,77,76)+bulge(442,175,28,22,22)
       +bulge(342,142,21,41,27)+bulge(379,292,112,107,69)
       +bulge(307,400,108,111,76)+bulge(394+(y-372)*.26,391,36,117,38)
       +bulge(428,487,32,21,28)+bulge(159,428,123,88,69)+bulge(240,485,88,29,30)
  }
  if(front)return bulge(322,174,139,110,88)+bulge(349,200,44,34,39)
    +bulge(230,205,33,61,34)+bulge(414,174,32,66,31)
    +bulge(323,328,113,110,79)+bulge(285,425,36,102,48)+bulge(362,425,36,102,48)
    +bulge(222,444,53,72,37)+bulge(417,444,53,72,37)
    +bulge(285,489,39,24,24)+bulge(363,489,39,24,24)+bulge(171,363,61,69,26)
  return bulge(419,192,137,106,83)+bulge(463,215,49,36,35)
    +bulge(334,222,46,57,41)+bulge(512,175,43,66,28)
    +bulge(336,328,169,106,72)+bulge(199,344,99,101,55)
    +bulge(152,230,97,79,40)+bulge(395+(y-398)*.74,397,51,110,51)
    +bulge(340,457,44,90,19)+bulge(189,448,52,73,22)+bulge(140,435,49,74,18)
 }
 const grids=[]
 function calibration(p){
  if(grids[p])return grids[p]
  const table=rows[p],data=[],N=152
  const set=table.map(row=>Array.from({length:N+1},(_,i)=>section(row,i*640/N)))
  for(let k=0;k<set.length-1;k++){
    const count=Math.ceil(max(table[k+1][0]-table[k][0],table[k+1][1]-table[k][1])/4)
    for(let j=k?1:0;j<=count;j++)for(let i=0;i<=N;i++){
     const a=set[k][i],b=set[k+1][i]
     data.push(a.map((v,n)=>lerp(v,b[n],j/count)))
    }
  }
  for(const row of data){
    const [x,y,u,v]=row
    row.push(relief(p===5,x,y,false),relief(p===5,u,v,true))
  }
  return grids[p]={data,N}
 }
 function build(s){
  const p=s.p,c=p===5,H=640*portraitFit.box(p).h/portraitFit.box(p).w
  const dirty=s.bathed===false,cut=dirty?-1:s.cut||0,dressed=s.cloth>=0
  const groom=dirty?0:([0,.114,-.11][s.volume||0]+[0,-.147,.158][s.length||0])
  const headScale=dirty?1.048:min(1.45,max(.69,(c?[1,1.32,.78,1.13]:[1,1.23,.77,1])[cut]+groom))
  const bulk=dirty?.046:dressed?0:[0,.019,-.111,c?-.117:-.042][cut]+groom*.42
  const {data,N}=calibration(p)
  const list=[],verts=[],ids=[],parts=[],roots=[]
  let seed=c?283719:145002
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function begin(name){parts.push({name,start:ids.length})}
  function end(){const a=parts.at(-1);a.count=ids.length-a.start}
  // The side painting shares one skin across the ear and the back. Trace
  // the topline from rump to withers in its 640-wide reference space.
  const overlap=!c&&!dirty&&(cut===3||headScale>1)
  const topline=x=>248+.19*(x-245)
  const fringe=[]
  function quad(n,cols,indices=ids){
    const a=n-cols-1,b=a+1
    indices.push(a,b,n-1,n-1,b,n)
  }
  function sculpt(X,Y,front){
    const hx=front?(c?319:324):(c?386:420),hy=front?(c?165:174):(c?171:190)
    const xx=X-hx,yy=Y-hy
    const neck=ramp(Y,c?290:334,c?211:246)
    const head=neck*(c?1:ramp(X,front?155:258,front?212:310))
    const tail=c?ramp(X,front?263:324,front?182:184)*ramp(Y,312,393):
      ramp(X,front?238:279,front?179:202)*ramp(Y,front?448:329,front?365:229)
    const eyes=c?(front?bell(X,Y,320,165,51,24):bell(X,Y,429,164,53,25)):
      front?bell(X,Y,340,183,72,54):bell(X,Y,446,200,73,52)
    const muzzle=c?(front?bell(X,Y,320,186,30,23):bell(X,Y,448,178,33,22)):
      front?bell(X,Y,353,219,47,40):bell(X,Y,464,226,47,42)
    const wool=clamp(1.13-max(eyes,muzzle)*1.69)
    const cheek=ramp(Y,hy-56,hy+22),temple=ramp(Y,hy-6,hy-58)
    const ear=c?temple:ramp(abs(xx),44,99)*ramp(yy,-95,-21)
    let sx=headScale-1,sy=sx
    if(c){
     sx*=.18+.82*cheek
     sy*=.42
     if(!front&&xx>0)sx*=.35
     if(cut===3){sx+=cheek*.16;sy+=cheek*.16}
     if(cut===1)sy-=.095*cheek
    }else if(cut===3){
     sx+=.15*ear*wool;sy+=.095*ear*wool
    }
    // Let the near ear hang over the back without pulling down the body.
    // Keep a little give at the roots and blend into the cheek at the neck.
    const back=overlap&&!front?ramp(Y,topline(X)-10,topline(X))*ramp(X,397,330):0
    const free=head*(1-.93*back)
    const mass=clamp(wool*.7+.3)*free
    const stomach=ramp(Y,237,334)*ramp(Y,482,385)
    const core=front?320:c?327:300
    const leg=ramp(Y,324,419)
    const feet=ramp(Y,432,475)
    let dx=(X-core)*bulk*stomach*(1-.74*leg)*(1-tail)
    let dy=!c&&!front?bulk*(Y-326)*stomach:0
    if(c&&!dressed&&cut===3){
     const lock=ramp(Y,191,242)*ramp(Y,364,254)*(1-tail)
     dx+=max(-18,min(16,(X-(front?320:376))*.25))*lock
     dy+=8*lock
    }
    dx+=xx*sx*mass
    dy+=yy*sy*mass
    if(!c&&cut===3)dy+=free*(44*ear*wool*wool+12*temple)
    if(dirty)dy+=head*(7*ear+3.5*cheek)
    if(!dressed||c){
     const length=dirty?.05:cut===2?-.14:c&&cut===3?-.20:groom*.53
     dy+=tail*(Y-(c?487:front?424:282))*length
     dx+=tail*(X-(c?200:front?190:176))*length
    }
    const nx=lerp((X-core)/(front?100:155),xx/(c?75:125),head)
    const ny=lerp((Y-334)/167,yy/(c?86:108),head)
    const fur=lerp(1,wool,head)
    const dye=head*wool*(s.zone===2?1:s.zone===1?ramp(yy,1,-62):ramp(abs(xx),c?29:52,c?62:102))
    const len=dirty?17:head*(c?[0,12,2,20]:[0,9,2,12])[cut]+(1-head)*(!dressed?[0,4,1,c?7:3][cut]:0)
    return {x:X+dx,y:Y+dy,nx,ny,head,tail,feet,fur,dye,len:Math.max(0,(len+groom*19)*fur*(1-.87*feet))}
  }
  begin('body')
  const yawHead=(c?50:24)*PI/180
  for(let n=0;n<data.length;n++){
    const [X,Y,U,V,z0,z1]=data[n],A=sculpt(X,Y,false),B=sculpt(U,V,true)
    const head=min(A.head,B.head),tail=max(A.tail,B.tail)*(1-head),toes=A.feet
    const chest=ramp(Y,466,291)
    const shin=c?ramp(U,316,332)*ramp(U,393,361)*ramp(V,321,417):ramp(X,346,414)*ramp(Y,325,450)
    const hip=c?0:ramp(X,278,136)*ramp(Y,298,425)
    const pivot=lerp(c?336:287,c?388:420,chest)
    const yaw=lerp(1.46,yawHead,head)
    const depth=(A.x-pivot-(B.x-320)*cos(yaw))/sin(yaw)
    // Use a shorter moment arm for the skin on the far side and along the
    // trailing tail. Front paws take their own weight before the hips settle.
    const radius=(.28+.50*head)*(1-.79*tail)
    const weight=(c?.51:.47)+.098*tail-(c?.10:-.012)*head
    const nx=B.nx,ny=B.ny,nz=sqrt(max(.14,1-.74*nx*nx-.75*ny*ny))
    const len=(A.len+B.len)*.5
    // Keep translucent tips in front of the coat. Draw them after the
    // torso so their alpha blends over fur, even with depth writes enabled.
    const near=overlap&&X>228&&X<405&&Y>125&&Y<topline(X)
    const lift=near?29*ramp(Y,topline(X),topline(X)-10)*ramp(X,395,343):0
    list.push({X,Y,U,V,z0:z0+lift,z1,A,B,depth,pivot,yaw,radius,head,tail,shin,chest,hip,toes,weight})
    verts.push(0,0,0,0,X,Y,U,V,nx,ny,nz,0,0,1,0,0)
    if(len>1.4&&Y>60&&Y<511&&X>36&&X<573)roots.push([n,len,nx,ny,head,tail])
    if(n>N&&n%(N+1))quad(n,N+1,near?fringe:ids)
  }
  for(const i of fringe)ids.push(i)
  end()
  // The side pose has one forepaw in the air. Its detached patch is driven
  // by shoulder, elbow and carpus. It folds behind the chest as the paw
  // reaches its contact point on the seated skin.
  const armStart=verts.length/16
  if(c){
    begin('reach')
    for(let j=0;j<=53;j++)for(let i=0;i<=38;i++){
      const X=427+i*5,Y=119+j*5
      verts.push(0,0,0,0,X,Y,0,0,.45,-.1,.84,0,3,1,0,1)
      if(i&&j)quad(armStart+j*39+i,39)
    }
    end()
  }
  // Draw the far foreleg before the body so semitransparent shoulder
  // hairs pick up the real fur underneath instead of the sky.
  if(c){
    const reach=parts[1],body=parts[0],indices=ids.splice(reach.start)
    ids.unshift(...indices);reach.start=0;body.start=reach.count
    parts.reverse()
  }
  const capStart=verts.length/16
  let pin
  if(s.hat>=0){
    begin('pin')
    const b=portraitFit.box(p),q=640/b.w
    const [x,y,w,h,a]=portraitFit.hatPose({...s,volume:0,length:0})
    const [X,Y,W,T,d]=turntable.hatPose({...s,volume:0,length:0},2)
    const A=sculpt((x-b.x)*q,(y-b.y)*q,false),B=sculpt(320+(X-500)*H/1000,Y*H/1000,true)
    pin=[A.x,max(h*q+12,A.y),w*q,h*q,a,B.x,max(T*H/1000+12,B.y),W*H/1000,T*H/1000,d]
    for(let j=0;j<=12;j++)for(let i=0;i<=16;i++){
     verts.push(0,0,355,0,640*i/16,H*j/12,0,0,0,0,1,0,6,1,0,0)
     if(i&&j)quad(capStart+j*17+i,17)
    }
    end()
  }
  const skinCount=ids.length
  // Fine strands share their follicle's movement, colour and occlusion.
  const fibres=[]
  begin('coat')
  for(let i=0;i<roots.length;i+=max(1,Math.ceil(roots.length/(dirty?4700:3400)))){
   const [n,L,nx,ny,head,tail]=roots[i],dy=head?ny+.22:tail?.06:.73
   for(let j=0;j<(dirty?3:2);j++){
     const k=n*16,base=verts.length/16,theta=Math.atan2(dy,nx)+(rnd()-.5)*.78
     const dx=cos(theta),vy=sin(theta),len=L*(.6+.60*rnd()),shine=.27+rnd()*.65
     const w=(dirty?.72:.51)*(.7+rnd()*.5),sign=rnd()<.5?-1:1
     for(let m=0;m<=3;m++){
       const t=m/3,bend=sin(PI*t)*sign*len*(c?.09:.17)
       for(let a of [-1,1]){
         const spread=bend+w*(1-t)*a
         fibres.push(k,dx*len*t-vy*spread,vy*len*t+dx*spread)
         verts.push(0,0,0,0,...verts.slice(k+4,k+12),0,.86,shine,1)
       }
       if(m)quad(base+2*m+1,2)
     }
   }
  }
  end()
  const v=new Float32Array(verts),idx=new Uint32Array(ids),hair=new Float32Array(fibres)
  function pose(turn,time,raise,follow,aim,still){
    const t=clamp(turn),arc=sin(PI*t),air=still?0:sin(time*2.04)
    const sway=still?0:sin(1.52*time)
    const nod=(c?.027:.033)*sway+(c?-.105:.095)*follow+.06*aim
    const co=cos(nod),si=sin(nod),wave=(still?0:sin(time*(c?1.85:3.18)))*(c?.044:.066)+.04*follow
    const tx=lerp(c?228:183,c?198:218,t),ty=lerp(c?469:276,c?460:421,t)
    const x0=lerp(c?390:421,320,t),y0=lerp(c?226:263,c?221:253,t)
    for(let n=0,k=0;n<list.length;n++,k+=16){
      const {X,Y,U,V,z0,z1,A,B,pivot,yaw,depth,radius,head,tail,chest,shin,hip,toes,weight}=list[n]
      const f=clamp(t+arc*(.044*head-.035*tail))
      const a=yaw*(1-f),ca=cos(a),sa=sin(a)
      const radial=lerp(pivot,320,f)+(B.x-320)*ca+depth*sa
      let x=lerp(lerp(A.x,B.x,f),radial,radius),y=lerp(A.y,B.y,f)-arc*(head*4+chest*3.1)
      const z=lerp(z0,z1,f)
      x+=arc*.042*(z-53)
      if(!c){
        x+=arc*(hip*13-shin*6);y-=arc*hip*6
      }
      const u=x-x0,w=y-y0
      x+=head*((co-1)*u-si*w+2*aim)+chest*1.32*sway
      y+=head*(si*u+(co-1)*w-1.3*air-6.5*follow)-chest*(3.2*air+3*raise)
      x-=(y-ty)*wave*tail;y+=(x-tx)*wave*tail
      const wavePaw=c?0:shin*raise*ramp(t,.39,0)
      y-=19*wavePaw;x+=6*wavePaw
      const span=lerp(.19,.107,toes)+head*.10
      const centre=lerp(weight,c?.59:.49,toes)
      let coverage=ramp(f,centre-span,centre+span)
      // A newly visible foot comes out from behind the planted leg. At the
      // hand-off the two contours meet; the ankle and toes move together.
      if(c){
        const far=ramp(V,249,359)
        const fold=ramp(t,.20,.44)*ramp(t,.92,.46)
        // The near wrist stays planted. The far one clears the shoulder,
        // then touches down next to it as the paw pad turns away.
        const edge=lerp(456,319,t)+24*arc
        x-=far*fold*max(0,x-edge)*.48
        const lower=ramp(V,213,296)
        // From the shoulder outwards, expose the far flank only after
        // the wrist has reached it. The edge travels with the elbow.
        const latch=lerp(.298,.414,ramp(V,262,451))
                    +lerp(.226,.105,ramp(V,280,439))*ramp(U,286,415)
        coverage=lerp(coverage,ramp(t,latch-.052,latch+.052),lower*ramp(U,257,305))
      }else{
        // The four paw silhouettes correspond in screen order. Move the
        // haunches into the sitting pose as the dog shifts its weight.
        const fold=ramp(t,.024,.447)*ramp(t,.98,.49)
        const body=ramp(Y,257,411)
        const balance=320+37*arc+(U-320)*1.086
        const dip=fold*body
        const tuck=13-25*ramp(U,298,344)
        x=lerp(x,balance+tuck,dip*.92)
        y+=fold*body*(ramp(X,160,103)*12-ramp(X,335,455)*10)
        const edgeShift=ramp(U,223,146)*(-.123)+ramp(U,377,465)*.131
        const settle=.462+edgeShift+.021*ramp(V,350,465)-.074*ramp(abs(U-322),36,3)
        coverage=lerp(coverage,ramp(t,settle-.081,settle+.081),ramp(Y,251,382))
      }
      v[k]=x;v[k+1]=y;v[k+2]=z;v[k+3]=coverage
      v[k+11]=lerp(A.dye,B.dye,f)
      v[k+15]=lerp(A.fur,B.fur,f)
    }
    if(c){
      const bend=ramp(t,.018,.63),a=2.525*bend-.196*raise*(1-bend)+(still?0:.024*sin(time*2.66))
      const wrist=a+.21*arc-.09*follow*(1-bend)
      const c1=cos(a),s1=sin(a),c2=cos(wrist),s2=sin(wrist)
      const ax=lerp(433,372,bend)+1.32*sway,ay=lerp(305,318,bend)-air*3.2-raise*3
      // The trimmed chest recedes under the separate raised-paw patch. Follow
      // it only at the shoulder, tapering to zero before the wrist and front pose.
      const rootInset=!dirty&&!dressed?(133*min(0,bulk)-8*raise)*(1-bend):0
      const ex=ax+57*c1+57*s1,ey=ay+57*s1-57*c1
      for(let k=armStart*16;k<capStart*16;k+=16){
        const X=v[k+4],Y=v[k+5],elbow=ramp(X-Y,190,292)
        v[k]=lerp(ax+(X-433)*c1-(Y-305)*s1,ex+(X-490)*c2-(Y-248)*s2,elbow)
        v[k]+=rootInset*ramp(X-Y,255,104)
        v[k+1]=lerp(ay+(X-433)*s1+(Y-305)*c1,ey+(X-490)*s2+(Y-248)*c2,elbow)-17*ramp(t,.442,.51)*elbow
        v[k+2]=-57+29*bell(X,Y,554,185,36,35)
        v[k+13]=t<.539?1:0
      }
    }
    if(pin){
      const [x,y,w,h,a,X,Y,W,T,d]=pin,ang=lerp(a,d,t)+nod,cc=cos(ang),ss=sin(ang)
      const px=lerp(x,X,t)+arc*5-x0,py=lerp(y,Y,t)-arc*6-y0
      for(let k=capStart*16;k<(capStart+221)*16;k+=16){
       const dx=(v[k+4]/640-.5)*lerp(w,W,t),dy=(v[k+5]/H-1)*lerp(h,T,t)
       v[k]=x0+px*co-py*si+dx*cc-dy*ss+2*aim+1.32*sway
       v[k+1]=y0+px*si+py*co+dy*cc+dx*ss-4.5*air-6.5*follow-3*raise
      }
    }
    for(let j=0,k=(v.length-hair.length/3*16);j<hair.length;j+=3,k+=16){
     const r=hair[j];v[k]=v[r]+hair[j+1];v[k+1]=v[r+1]+hair[j+2];v[k+2]=v[r+2]+2
     v[k+3]=v[r+3];v[k+11]=v[r+11];v[k+15]=v[r+15]
    }
  }
  return {v,idx,skinCount,parts,pose}
 }
 return {build}
})()
