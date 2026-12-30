'use strict'
// Two material captures of the same fitted garment, one articulated surface.
// Coordinates are measured on 640-wide proof sheets. Each row is a contour
// running from the distant flank across a named landmark to the near side.
// The two sets of UVs refer to corresponding material, not to screen pixels.
window.liveOrbit=(()=>{
 const clamp=x=>Math.min(1,Math.max(0,x)),lerp=(a,b,q)=>a+(b-a)*q
 const ramp=(x,a,b)=>{const r=clamp((x-a)/(b-a));return r*r*(3-2*r)}
 const {sin,cos,PI}=Math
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
  [324,302,[88,129,223,289,343,398,447,471,498,532],[146,178,208,231,248,288,337,367,416,443],null,[139,133,89,61,18,0,0,0,0,0]],
  [355,335,[96,155,227,302,330,385,441,476,491,530],[151,183,213,232,245,276,333,397,424,443],null,[119,116,75,38,3,0,0,0,0,0]],
  [382,357,[105,160,217,292,335,352,390,427,459,499],[162,187,210,228,238,250,278,306,330,416],null,[108,98,60,37,7,0,0,0,0,12]],
  [407,398,[92,160,227,286,321,347,376,414,443,489],[171,193,236,248,258,292,326,344,380,441],null,[72,69,37,17,7,0,0,0,0,2]],
  [432,438,[87,149,228,281,311,342,374,410,453,501],[179,192,226,249,258,293,324,340,369,406],null,[42,38,21,13,2,0,0,2,9,10]],
  [456,461,[82,148,193,238,298,343,380,410,454,525],[179,194,217,246,258,291,326,342,366,407],null,[19,16,12,10,5,0,0,2,7,7]],
  [482,488,[113,157,201,247,298,341,380,419,462,512,560],[187,198,217,250,255,290,326,343,366,397,453],null,[9,8,5,5,0,0,0,0,0,0,2]],
  [509,511,[118,154,204,245,294,341,382,423,462,512,560],[182,194,216,247,254,290,327,345,366,398,446]],
  [566,566,[118,154,204,245,294,341,382,423,474,517],[182,194,216,247,254,290,327,345,381,448]]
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
 const cache=new Map()
 function mesh(p){
  if(cache.has(p))return cache.get(p)
  const v=[],ids=[],points=[],c=p===5,h=H(p)
  const make=(a,b,r,arm=false)=>{
    const [X,Y,U,V]=a.map((val,k)=>lerp(val,b[k],r))
    const head=ramp(Y,c?272:326,c?208:242)*(c?1:ramp(X,244,302))
    const tail=c?ramp(X,315,176)*ramp(Y,325,386):ramp(X,284,192)*ramp(Y,329,206)
    const chest=ramp(Y,465,295)
    const ear=c?head*ramp(Y,170,118)*ramp(X,390,345):0
    const leg=c?ramp(U,317,333)*ramp(U,398,372)*ramp(V,310,398):
               ramp(X,359,402)*ramp(Y,315,424)
    const lift=leg*ramp(Y,378,471)
    // At the ankle, bind each sole as a rigid piece. The contact between
    // the two slippers is split in texture space when the far paw lifts.
    const shoe=ramp(Y,411,459)
    const gap=(c?318:326),foot=ramp(U,gap-.8,gap+1)*ramp(U,c?401:437,c?385:419)
    const back=ramp(X,197,117)*ramp(Y,371,437)
    const toes=c?ramp(V,398,473):ramp(Y,404,470)
    const hide=c?0:clamp((159-X)/76)*ramp(Y,373,439)
    const fac=lerp(leg,foot,shoe)
    const pivot=c?lerp(338,394,chest):lerp(300,423,chest)
    const near=lerp(c?88:79,c?51:37,head)*PI/180
    const depth=(X-pivot-(U-320)*cos(near))/sin(near)
    points.push({X,Y,U,V,head,tail,chest,ear,leg:fac,lift:lerp(lift,foot,shoe),pivot,near,depth,arm,shoe,foot,back,toes,hide})
    v.push(0,0,X/640,Y/h,U/640,V/h,0,arm?1:0)
  }
  const quad=(at,cols)=>{
    const d=at-1,b=d-cols,a=b-1
    ids.push(a,b,d-1,d-1,b,d)
  }
  const table=rows[p],N=160
  const sets=table.map(row=>Array.from({length:N+1},(_,i)=>section(row,i*640/N)))
  for(let k=0;k<sets.length-1;k++){
    const A=sets[k],B=sets[k+1]
    const steps=Math.ceil(Math.max(table[k+1][0]-table[k][0],table[k+1][1]-table[k][1])/5)
    for(let j=k?1:0;j<=steps;j++)for(let i=0;i<=N;i++){
      make(A[i],B[i],j/steps)
      if((k||j)&&i)quad(points.length,N+1)
    }
  }
  const count=ids.length
  // An independent forearm is necessary because it crosses the silhouette.
  // It rotates at the shoulder and carpus, then disappears behind the coat.
  if(c)for(let j=0;j<=41;j++)for(let i=0;i<=32;i++){
    const X=430+i*5,Y=140+j*5
    make([X,Y,X,Y],[X,Y,X,Y],0,true)
    if(i&&j)quad(points.length,33)
  }
  const hatStart=ids.length
  for(let j=0;j<=24;j++)for(let i=0;i<=24;i++){
    v.push(0,0,i/24,j/24,0,0,1,2)
    if(i&&j)quad(v.length/8,25)
  }
  const result={vertices:new Float32Array(v),ids:new Uint16Array(ids),points,count,hatStart,h}
  cache.set(p,result)
  return result
 }
 // Local rotations on the shared spine. Horizontal depth is reconstructed
 // from both calibrated views using x_side = x_front*cos(yaw)+z*sin(yaw).
 // One rigid headpiece moves with the skull. Keep its metal filigree and
 // jewels in a single texture at every angle, including a partial ear occlusion.
 const hats=new Map()
 function pin(s,b){
  const i=s.hat
  if(!(i>=0))return null
  const c=s.p===5,side=portraitFit.hatPose(s),front=turntable.hatPose(s,2)
  const key=[s.p,i,s.hair,s.length,s.volume].join()
  if(hats.has(key))return hats.get(key)
  const unit=640/b.w,h=H(s.p),k=h/1000
  const A=[(side[0]-b.x)*unit,(side[1]-b.y)*unit,side[2]*unit,side[3]*unit,side[4]]
  const B=[320+(front[0]-500)*k,front[1]*k,front[2]*k,front[3]*k,front[4]]
  const img=canvas(256,256),g=brush(img)
  g.shadowColor='#200d2280';g.shadowBlur=8;g.shadowOffsetY=5
  g.drawImage(pieces['hat'+i],12,12,232,232)
  const mask=new Path2D('M723 127 Q737 108 770 141 L801 167 Q790 203 737 231 Z')
  const ear=[]
  for(let j=0;j<=24;j++)for(let l=0;l<=24;l++){
   const x=(l/24-.5)*side[2]*256/232,y=(j/24-.5)*side[3]*256/232-side[3]*.5
   const X=side[0]+cos(A[4])*x-sin(A[4])*y,Y=side[1]+sin(A[4])*x+cos(A[4])*y
   ear.push(c&&(i===1||i===2)&&g.isPointInPath(mask,X,Y)?1:0)
  }
  const item={A,B,ear,img}
  if(hats.size>=12)hats.delete(hats.keys().next().value)
  hats.set(key,item);return item
 }
 function pose(M,c,u,t,raise,follow,aim,still,pin){
  const {vertices:v,points}=M
  const arc=sin(PI*u),air=still?0:sin(t*2.04),sway=still?0:sin(1.52*t)
  const nod=(c?.034:.048)*sway+(c?-.083:.093)*follow+.06*aim
  const tilt=cos(nod),bank=sin(nod)
  const px=lerp(c?390:420,320,u),py=lerp(c?223:272,c?222:261,u)
  const wave=(c?.046:.096)*(still?0:sin(t*(c?2:4.31)))+.054*follow
  const twitch=t%4.46-1.86,earTurn=still?0:-.081*sin(twitch*25)*Math.exp(-17*twitch*twitch)
  const put=ramp(u,0,.60)
  const armAngle=put*2.5-.238*raise+(still?0:.052*sin(2.66*t))
  const wrist=armAngle+arc*.13-.18*follow
  const l1=cos(armAngle),l2=sin(armAngle),l3=cos(wrist),l4=sin(wrist)
  const armX=lerp(462,337,u)+11*arc-13*sin(2*PI*u)-22*ramp(u,.37,.5),armY=287+53*u-4*air-13*sin(2*PI*u)+21*ramp(u,.36,.53)
  const elbowX=armX+55*l1+55*l2,elbowY=armY+55*l2-55*l1
  for(let j=0,k=0;j<points.length;j++,k+=8){
   const {X,Y,U,V,head,tail,chest,ear,leg,lift,pivot,near,depth,arm}=points[j]
   const {shoe,foot,back,toes,hide}=points[j]
   let x,y,blend
   if(arm){
    const w=ramp(X-Y,224,308)
    x=lerp(armX+(X-462)*l1-(Y-287)*l2,elbowX+(X-517)*l3-(Y-232)*l4,w)
    y=lerp(armY+(X-462)*l2+(Y-287)*l1,elbowY+(X-517)*l4+(Y-232)*l3,w)
    blend=1-ramp(u,.494,.56)
   }else{
    const f=clamp(u+arc*(.046*head-.041*tail))
    const yaw=near*(1-f)
    // Preserve radius in the soft silhouette, letting the muzzle project
    // further than the cheeks and the clasp lead the twisting coat.
    const rigid=lerp(pivot,320,f)+(U-320)*cos(yaw)+depth*sin(yaw)
    x=lerp(lerp(X,U,f),rigid,(.36+.37*head)*(1-.6*tail))
    y=lerp(Y,V,f)-arc*(4.5*chest+3*head)
    if(c){
     // Tuck the far sleeve and hind shoe under the chest, then let them clear it.
     x-=arc*ramp(U,321,391)*ramp(V,246,383)*9
     y-=arc*shoe*2
    }else{
     // The hind paw passes behind the near one as the dog sits.
     x+=arc*ramp(X,267,149)*ramp(Y,311,421)*16+hide*38*ramp(u,.06,.47)*(1-ramp(u,.48,.77))
     y-=arc*back*8
     x-=arc*ramp(X,386,470)*ramp(Y,338,430)*9
     y-=arc*shoe*2
    }
    const bx=x-px,by=y-py
    const stretch=1+head*f*(c?.048:.031)
    x+=head*((tilt*stretch-1)*bx-bank*by+3*aim)
    y+=head*(bank*bx+(tilt*stretch-1)*by-1.55*air-3*follow)
    x+=chest*1.8*sway
    y-=chest*(3.3*air+3.5*raise)
    x-=ear*earTurn*(Y-171);y+=ear*earTurn*(X-345)
    const wag=wave*tail
    x-=(y-(c?468:293))*wag
    y+=(x-(c?248:212))*wag
    const liftAmt=(c?raise*u:raise)*(1-.47*ramp(u,.30,.57))
    y-=leg*liftAmt*(9+8*lift)
    x+=lift*liftAmt*(c?5:8)
    // Material interpolation is continuous, with the visible cheek and
    // shoulder turning into view ahead of the trailing hem.
    const along=clamp((U-185)/270)
    const shin=ramp(Y,320,395)*ramp(U,279,321)
    const rear=ramp(Y,380,425)*ramp(X,289,226)
    const base=lerp(lerp(.54+(.49-along)*.365,c?.485:.47,shin),c?.74:.516,rear)
    const fade=lerp(base,c?.41:.55,head)
    const band=lerp(.089,c?.18:.195,head)-.035*rear
    const footTime=c?.541:.497
    const settled=lerp(fade,footTime,toes)
    const spread=lerp(band,.052,toes)
    blend=ramp(f,settled-spread,settled+spread)
    if(!c){
      // The rear-left shoe is occluded before the far-right one emerges.
      blend=lerp(blend,ramp(u,.39,.48),ramp(hide,.02,.39))
      // In the sitting view the skirt, shoes and cuffs are one unit.
      blend=lerp(blend,ramp(u,.455,.547),ramp(Y,317,394)*ramp(U,257,309))
    }
   }
   v[k]=x;v[k+1]=y;v[k+6]=blend
   if(!arm)v[k+7]=-shoe*blend*clamp(1-Math.abs(U-(c?318:326))/4.4)*(.67+raise*.32)
  }
  if(pin){
   const f=clamp(u+.046*arc),{A,B,ear}=pin,d=lerp(A[4],B[4],f)
   const w=lerp(A[2],B[2],f)*256/232,h=lerp(A[3],B[3],f)*256/232
   const X=lerp(A[0],B[0],f)+4*arc,Y=lerp(A[1],B[1],f)-7.5*arc
   const stretch=1+f*(c?.048:.031),fade=1-ramp(f,.08,.71)
   const co=cos(d),si=sin(d)
   for(let n=0,i=points.length*8;n<625;n++,i+=8){
     const dx=(v[i+2]-.5)*w,dy=(v[i+3]-.5)*h-h*116/256
     const x=X-px+dx*co-dy*si,y=Y-py+dx*si+dy*co
     v[i]=px+stretch*(tilt*x-bank*y)+3*aim+1.8*sway
     v[i+1]=py+stretch*(bank*x+tilt*y)-4.85*air-3*follow-3.5*raise
     v[i+6]=1-ear[n]*fade
   }
  }
 }
 const sources=new WeakMap()
 function split(state){
   const s=state.hat>=0?{...state,hat:-1}:state
   const side=portraitFit.look(s),front=turntable.look(s,2)
   if(s.p===0)return [side,front,null]
   let pair=sources.get(side)
   if(!pair){
    const coat=canvas(side.width,side.height),arm=canvas(side.width,side.height)
    const mask=new Path2D('M465 266 L485 248 L492 217 L504 204 L513 151 L599 138 L596 357 L483 340 L480 313 L474 289 Z')
    for(const [item,method] of [[coat,'destination-out'],[arm,'destination-in']]){
     const g=brush(item);g.drawImage(side,0,0)
     g.globalCompositeOperation=method;g.scale(side.width/640,side.width/640)
     g.fill(mask)
    }
    pair=[coat,arm];sources.set(side,pair)
   }
   return [pair[0],front,pair[1]]
 }
 
 // The two texture sets stay resident during a gesture. All fitted details
 // share the same deformed triangle and its perspective on the body.
 function gpu(gl){
  const shader=(type,code)=>{
    const s=gl.createShader(type)
    gl.shaderSource(s,code);gl.compileShader(s)
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
    return s
  }
  const program=gl.createProgram()
  gl.attachShader(program,shader(gl.VERTEX_SHADER,`
   attribute vec2 pos,fade;
   attribute vec4 uvs;
   uniform float height;
   varying vec4 uv;
   varying vec2 f;
   void main(){
     uv=uvs; f=fade;
     gl_Position=vec4(pos/vec2(320.,-height*.5)+vec2(-1.,1.),0.,1.);
   }`))
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`
   precision highp float;
   uniform sampler2D leftView,faceView,paw,hat;
   varying vec4 uv;
   varying vec2 f;
   void main(){
     float k=f.x;
     if(f.y>1.5){gl_FragColor=texture2D(hat,uv.xy)*k;return;}
     if(f.y>.5){gl_FragColor=texture2D(paw,uv.xy)*k;return;}
     vec4 a=texture2D(leftView,uv.xy), b=texture2D(faceView,uv.zw);
     vec4 col=mix(a,b,k);
     float opacity=mix(col.a,smoothstep(.21,.455,col.a),min(1.,6.8*k*(1.-k)));
     gl_FragColor=col*(opacity/max(.00001,col.a))*(1.+min(0.,f.y));
   }`))
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  for(const [name,n,off] of [['pos',2,0],['uvs',4,8],['fade',2,24]]){
    const loc=gl.getAttribLocation(program,name)
    gl.vertexAttribPointer(loc,n,gl.FLOAT,false,32,off)
    gl.enableVertexAttribArray(loc)
  }
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
  const last=[]
  for(const [i,name] of ['leftView','faceView','paw','hat'].entries()){
    gl.activeTexture(gl.TEXTURE0+i)
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
    gl.uniform1i(gl.getUniformLocation(program,name),i)
    for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE)
    for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR)
  }
  let active
  return {
    set(M,src,b){
     gl.viewport(0,0,b.w,b.h)
     if(active!==M){
      gl.uniform1f(gl.getUniformLocation(program,'height'),M.h)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,M.ids,gl.STATIC_DRAW)
      active=M
     }
     for(let j=0;j<4;j++)if(last[j]!==src[j]){
       gl.activeTexture(gl.TEXTURE0+j)
       gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src[j]||canvas(1,1))
       last[j]=src[j]
     }
    },
    draw(M){
     gl.clear(gl.COLOR_BUFFER_BIT)
     gl.bufferData(gl.ARRAY_BUFFER,M.vertices,gl.DYNAMIC_DRAW)
     if(M.count<M.hatStart)gl.drawElements(gl.TRIANGLES,M.hatStart-M.count,gl.UNSIGNED_SHORT,M.count*2)
     gl.drawElements(gl.TRIANGLES,M.count,gl.UNSIGNED_SHORT,0)
     if(last[3])gl.drawElements(gl.TRIANGLES,M.ids.length-M.hatStart,gl.UNSIGNED_SHORT,M.hatStart*2)
    }
  }
 }

 // A software path uses the same triangle coordinates, UVs and joint weights.
 // Keep a single intermediate surface for browsers with WebGL switched off.
 function cpu(el){
   let target,ctx,data,w=640,h,tex
   const out=brush(el)
   function render(M,first,end,arm){
    const {vertices:v,ids}=M,buf=data.data,A=tex[arm],B=tex[1]
    for(let i=first;i<end;i+=3){
     const a=ids[i]*8,b=ids[i+1]*8,d=ids[i+2]*8
     const x=v[a],y=v[a+1],bx=v[b]-x,by=v[b+1]-y,dx=v[d]-x,dy=v[d+1]-y
     const inv=1/(bx*dy-by*dx)
     if(!Number.isFinite(inv))continue
     const x0=Math.max(0,Math.ceil(x+Math.min(0,bx,dx)-.5)),x1=Math.min(w-1,x+Math.max(0,bx,dx)-.5)
     const y0=Math.max(0,Math.ceil(y+Math.min(0,by,dy)-.5)),y1=Math.min(h-1,y+Math.max(0,by,dy)-.5)
     for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++){
       const s=px+.5-x,t=py+.5-y,j=(s*dy-t*dx)*inv,k=(t*bx-s*by)*inv,r=1-j-k
       if(j<-.00001||k<-.00001||r<-.00001)continue
       const m=r*v[a+6]+j*v[b+6]+k*v[d+6]
       const au=((r*v[a+2]+j*v[b+2]+k*v[d+2])*w)|0,av=((r*v[a+3]+j*v[b+3]+k*v[d+3])*h)|0
       const bu=((r*v[a+4]+j*v[b+4]+k*v[d+4])*w)|0,bv=((r*v[a+5]+j*v[b+5]+k*v[d+5])*h)|0
       const l=(au+av*w)*4,n=(bu+bv*w)*4,z=(py*w+px)*4
       const ca=(A[l+3]||0)*(arm?m:1-m),cb=arm?0:(B[n+3]||0)*m,alpha=ca+cb
       if(alpha<.5)continue
       const opacity=arm?alpha:lerp(alpha,ramp(alpha/255,.21,.455)*255,Math.min(1,6.8*m*(1-m)))*(1+Math.min(0,r*v[a+7]+j*v[b+7]+k*v[d+7]))
       const under=buf[z+3]*(1-opacity/255),alphaOut=opacity+under
       for(let c=0;c<3;c++)buf[z+c]=(((A[l+c]||0)*ca+(B[n+c]||0)*cb)*opacity/alpha+buf[z+c]*under)/alphaOut
       buf[z+3]=alphaOut
     }
    }
   }
   return {
    set(M,src){
     h=Math.round(M.h)
     target=canvas(w,h);ctx=target.getContext('2d',{willReadFrequently:true});data=ctx.createImageData(w,h)
     tex=src.map(c=>{
       if(!c)return null
       ctx.clearRect(0,0,w,h);ctx.drawImage(c,0,0,w,h)
       return ctx.getImageData(0,0,w,h).data
     })
    },
    draw(M){
     data.data.fill(0)
     if(M.count<M.hatStart)render(M,M.count,M.hatStart,2)
     render(M,0,M.count,0)
     if(tex[3])render(M,M.hatStart,M.ids.length,3)
     ctx.putImageData(data,0,0)
     out.clearRect(0,0,el.width,el.height);out.drawImage(target,0,0,el.width,el.height)
    }
   }
 }
 function bind(el){
   let gl=el.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:true,depth:false})
   let renderer=gl?gpu(gl):cpu(el),M,cat,crown,lastSrc,lastBounds,lastPose
   if(gl){
    el.addEventListener('webglcontextlost',e=>e.preventDefault())
    el.addEventListener('webglcontextrestored',()=>{
      renderer=gpu(gl)
      if(M){renderer.set(M,lastSrc,lastBounds);if(lastPose)draw(...lastPose)}
    })
   }
   function set(s,b){
     M=mesh(s.p);cat=s.p===5
     if(el.width!==b.w||el.height!==b.h){el.width=b.w;el.height=b.h}
     crown=pin(s,b);lastSrc=split(s);lastSrc.push(crown?.img||null);lastBounds=b
     renderer.set(M,lastSrc,b)
   }
   function draw(v,t,raise,follow,aim,still){
     lastPose=[v,t,raise,follow,aim,still]
     pose(M,cat,clamp(v/2),t,raise,follow,aim,still,crown)
     renderer.draw(M)
   }
   return {set,draw,low:!gl}
 }
 let print,photo
 function still(s){
   if(!print){photo=canvas();print=bind(photo)}
   print.set(s,portraitFit.box(s.p));print.draw(s.view,0,0,0,0,true)
   return photo
 }
 function ground(g,p,v,b){
   const u=clamp(v/2),c=p===5
   g.save();g.translate(b.x,b.y);g.scale(b.w/640,b.w/640)
   const oval=portraitFit.oval
   oval(g,lerp(c?277:287,307,u),lerp(501,c?491:508,u),lerp(252,183,u),32,c?.51:.32)
   oval(g,lerp(c?191:174,c?201:226,u),lerp(c?511:498,c?489:504,u),lerp(c?147:100,75,u),14,.65)
   oval(g,lerp(c?386:345,320,u),lerp(c?505:511,c?499:513,u),115,12,.82)
   g.restore()
 }
 return {bind,still,ground}
})()

