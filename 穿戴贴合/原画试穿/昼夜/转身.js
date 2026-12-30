'use strict'
window.turntable=(()=>{
 // view 0 is the original illustration, 1 the three-quarter key, 2 the sitting key.
 // Artist measurements in a common square, with eyes, neck, shoulder, wrist and
 // tail authored independently. The camera framing is shared with the side rig.
 const table={
  10:{head:[618,305],region:[361,37,544,450],chin:464,eyes:[[592,338],[688,289],[679,371,27]],ears:[[455,371],[788,306]],neck:[655,541,126,73],
      hats:[[481,310,165,145,-.62],[571,179,148,143,-.42],[578,215,204,149,-.42],[540,220,156,152,-.28]],
      arm:[692,592,784,821],tail:[307,495,197,358],feet:[246,365,531]},
  20:{head:[510,301],region:[239,48,560,434],chin:461,eyes:[[474,325],[574,283],[559,365,27]],ears:[[352,365],[674,307]],neck:[530,530,107,107],
      hats:[[384,294,170,155,-.52],[463,177,145,135,-.37],[481,219,214,157,-.38],[428,208,168,152,-.25]],
      arm:[578,605,580,856],tail:[348,696,214,578],feet:[319,445,578,675]},
  15:{head:[574,286],region:[394,95,371,314],chin:406,eyes:[[603,282],[670,260],[676,288]],ears:[[490,215],[606,188]],neck:[629,448,129,58],
      hats:[[492,260,124,110,-.49],[558,226,111,112,-.35],[570,245,137,101,-.33],[520,240,126,126,-.32]],
      arm:[735,571,751,460],tail:[348,703,228,810],feet:[566,698]},
  25:{head:[501,291],region:[302,82,399,324],chin:400,eyes:[[460,294],[542,294],[504,317]],ears:[[414,216],[575,216]],neck:[501,456,98,98],
      hats:[[414,271,120,109,-.35],[497,238,119,118,.01],[501,259,149,109,0],[465,249,144,134,-.22]],
      arm:[540,610,540,867],tail:[323,809,203,655],feet:[405,460,538,597]}
 }
 const memo=new Map()
 const key=(p,v)=>p+10*v,info=(p,v)=>table[key(p,v)]
 function space(g,b){const z=b.h/1000;g.translate(b.x+(b.w-b.h)/2,b.y);g.scale(z,z)}
 function ground(g,p,v,b){
  const f=info(p,v)
  g.save();space(g,b)
  portraitFit.oval(g,480,895,v===1?410:328,57,.41)
  for(const x of f.feet)portraitFit.oval(g,x,(v===2&&(x<420||x>590)?882:902),p===5?61:87,13,.69)
  g.restore()
 }
 function hatPose(s,v){
   const f=info(s.p,v),[x,y,w,h,r]=f.hats[s.hat]
   const grow=[0,1,-.64][s.volume??s.hair??0]+[0,-.93,.67][s.length||0]
   return [x+(x-f.head[0])*grow*.05,y+(y-f.head[1])*grow*.06,w,h,r]
 }
 function look(s,v){
   if(!v)return portraitFit.look(s)
   const k=[v,s.p,s.cloth,s.hat,s.gem,s.shoe,s.tone,s.zone,s.volume,s.hair,s.length,s.intensity].join()
   if(memo.has(k))return memo.get(k)
   const f=info(s.p,v),b=portraitFit.box(s.p),a=canvas(1000,1000),g=brush(a)
   g.imageSmoothingQuality='high'
   const body=s.p===5?frontCat:frontDog
   body.draw(g,s.cloth,v===2?0:1)
   window.coatLight?.match(a,s.p,v,s)
   portraitFit.fur(g,s,f)
   if(s.gem>=0)portraitFit.jewel(g,s,f.neck)
   if(s.hat>=0){
    const i=s.hat,[x,y,w,h,r]=hatPose(s,v)
    g.save();g.translate(x,y);g.rotate(r)
    g.save();g.globalCompositeOperation='source-atop'
    portraitFit.oval(g,0,-h*[.43,.085,.25,.2][i],w*.52,h*.132,.46)
    g.restore();g.shadowBlur=5;g.shadowColor='#28102988';g.shadowOffsetY=2
    g.drawImage(pieces['hat'+i],-w/2,-h,w,h);g.restore()
   }
   if(s.shoe>=0)turnBoots.draw(g,s,v===2?0:1)
   const out=portraitFit.surface(s.p,ctx=>{space(ctx,b);ctx.drawImage(a,0,0)})
   if(memo.size>=7)memo.delete(memo.keys().next().value)
   memo.set(k,out);return out
 }
 const bound=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
 const ramp=(x,a,b)=>{const q=bound((x-a)/(b-a));return q*q*(3-2*q)}
 function weights(id,xx,yy,b){
   const f=table[id],x=(xx-b.x-(b.w-b.h)/2)*1000/b.h,y=(yy-b.y)*1000/b.h
   const cat=id%10===5,mid=id<20
   let a=[1];const cut=(j,parent,q)=>{a[j]=a[parent]*q;a[parent]-=a[j]}
   cut(1,0,ramp(y,877,557))
   cut(2,1,ramp(y,f.chin+69,f.chin-84)*(mid?ramp(x,317,426):1))
   const [sx,sy,wx,wy]=f.arm
   const center=mid?(cat?700:636):cat?499:510
   const r=mid&&cat?ramp(x,673,740)*ramp(y,335,431)*ramp(y,672,561):ramp(x,center-8,center+30)*ramp(x,wx+(cat?54:81),wx+(cat?28:48))*ramp(y,sy-60,sy+121)
   cut(3,0,r);cut(4,1,r);a[3]+=a[4];a[4]=0
   cut(4,3,cat&&mid?ramp(y,568,488):ramp(y,700,816))
   const tail=mid?(cat?ramp(x,485,258)*ramp(y,903,789):ramp(x,412,263)*ramp(y,655,472)):
     ramp(x,cat?370:364,cat?299:272)*ramp(y,827,653)*ramp(y,420,557)
   cut(5,0,tail);cut(6,1,tail);a[5]+=a[6];a[6]=0
   cut(6,5,ramp(y,f.tail[1]+10,f.tail[3]-13))
   cut(7,2,cat?ramp(y,279,181)*ramp(x,f.head[0],f.head[0]-72):0)
   cut(8,1,ramp(y,555,719)*ramp(x,530,389))
   return a
 }
 const lengths=(b,x,y)=>[b.x+(b.w-b.h)/2+x*b.h/1000,b.y+y*b.h/1000]
 function bones(p,v,b,t,raise,follow,aim,joint,root){
   const f=info(p,v),a=[root],cat=p===5,mid=v===1
   const [sx,sy,wx,wy]=f.arm,[tx,ty,qx,qy]=f.tail
   const lean=Math.sin(1.47*t),air=Math.sin(2.16*t)
   function turn(n,x,y,r,h=0,k=0,z=0,pitch=0){return joint(a[n],...lengths(b,x,y),r,h,k,z,pitch)}
   a[1]=turn(0,514,689,.008*lean-.024*raise,3*lean,-6*air-4*raise,.068*lean)
   a[2]=turn(1,f.head[0],f.chin-20,(cat?.038:.049)*Math.sin(t*1.38)+.083*aim+(cat?-.079:.083)*follow,5*aim,-3*air-5*follow,.13*lean+.09*aim)
   const lift=cat&&mid?1:0
   a[3]=turn(1,sx,sy,(lift?-.14:-.135)*raise+.013*lean,0,-(lift?25:33)*raise,0,.19*raise)
   a[4]=turn(3,wx,wy,.16*follow-.031*lean,0,0,.15*raise)
   const wag=(cat?.059:.112)*Math.sin(t*(cat?2.03:4.5))+.08*follow
   a[5]=turn(0,tx,ty,wag,0,0,.15*lean)
   a[6]=turn(5,qx,qy,.83*wag,1,2*air)
   const phase=t%4.35-2
   a[7]=turn(2,...f.ears[0],-.085*Math.sin(phase*25)*Math.exp(-19*phase*phase))
   a[8]=turn(1,496,559,.013*lean,0,-1.7*air)
   a[9]=a[1]
   return a
 }
 // Correlated cross sections of the four turns, in a 320-wide working
 // projection. Each shared row follows the same anatomy across two poses.
 // Storing the inverse and forward tangents with the mesh avoids dragging
 // a wrist through a sleeve or pulling a skirt along with a hind foot.
 const sections={
  0:[
   [[22,24],[44,50],[125,112],[154,140],[215,204],[274,258]],
   [[66,63],[41,52],[135,123],[154,140],[216,201],[274,259]],
   [[96,91],[44,52],[137,124],[158,141],[210,197],[236,225],[276,259]],
   [[126,121],[39,51],[101,98],[148,140],[211,198],[258,243]],
   [[150,145],[45,55],[106,105],[151,142],[216,197],[250,232]],
   [[183,178],[56,63],[109,117],[151,147],[196,193],[244,232]],
   [[211,207],[47,67],[102,123],[156,151],[187,189],[252,248]],
   [[233,234],[43,67],[61,85],[97,124],[167,169],[226,235],[259,254]],
   [[253,253],[40,65],[63,83],[100,126],[171,167],[225,232],[258,257]]
  ],
  10:[
   [[27,32],[70,58],[122,88],[152,124],[200,171],[260,228]],
   [[62,72],[65,53],[124,91],[153,124],[202,171],[259,228]],
   [[91,93],[59,55],[140,111],[196,162],[224,195],[260,230]],
   [[121,125],[50,57],[109,92],[143,111],[195,173],[249,219]],
   [[143,150],[52,65],[105,90],[140,114],[195,169],[231,212]],
   [[172,175],[68,67],[104,94],[147,119],[181,165],[232,216]],
   [[201,207],[72,69],[125,102],[152,131],[189,163],[249,234]],
   [[229,233],[68,93],[88,106],[129,125],[170,145],[232,190],[254,227]],
   [[254,258],[67,89],[85,100],[125,119],[166,144],[233,188],[254,225]]
  ],
  5:[
   [[31,27],[57,72],[157,144],[183,163],[214,192],[235,218],[280,242]],
   [[61,58],[56,73],[153,140],[177,158],[211,193],[231,213],[280,238]],
   [[82,78],[52,72],[150,136],[203,184],[220,203],[235,213],[279,242]],
   [[102,101],[57,74],[149,134],[200,185],[221,205],[247,218],[279,238],[293,249]],
   [[129,122],[48,63],[146,137],[184,165],[219,201],[248,217],[281,237],[298,254]],
   [[150,148],[55,65],[126,117],[178,160],[207,188],[242,216],[270,237]],
   [[176,172],[60,74],[105,111],[163,157],[184,181],[222,207],[247,233]],
   [[206,199],[32,51],[104,110],[156,152],[184,184],[224,225]],
   [[236,236],[31,53],[111,119],[171,178],[217,216],[237,236]],
   [[255,253],[36,62],[107,116],[175,180],[213,217],[236,237]]
  ],
  15:[
   [[26,24],[57,36],[142,124],[161,157],[187,174],[216,198],[263,237]],
   [[57,54],[55,42],[141,123],[158,135],[191,171],[215,202],[251,227]],
   [[80,82],[55,49],[137,116],[181,149],[202,171],[214,203],[246,226]],
   [[104,106],[64,46],[134,118],[182,152],[203,185],[220,203],[248,225]],
   [[126,130],[62,53],[138,123],[168,142],[199,163],[216,183],[245,208]],
   [[151,151],[65,69],[115,109],[162,140],[187,158],[214,187],[242,207]],
   [[176,174],[68,64],[107,95],[163,140],[185,162],[215,207],[238,222]],
   [[205,201],[54,49],[110,98],[161,133],[187,158],[221,217]],
   [[226,228],[55,51],[109,97],[158,129],[182,149],[218,171],[242,207]],
   [[251,249],[62,56],[117,103],[159,127],[182,149],[218,171],[241,203]]
  ]
 }
 function projection(id,x,y,b,direction){
  const rows=sections[id-(direction<0?10:0)]
  if(!rows)return [0,0]
  let j=1
  const ix=direction<0?1:0,other=1-ix,z=b.w/320,X=(x-b.x)/z,Y=(y-b.y)/z
  while(j<rows.length-1&&rows[j][0][ix]<Y)j++
  const before=rows[j-1],after=rows[j],r=bound((Y-before[0][ix])/(after[0][ix]-before[0][ix]))
  const delta=(t,k)=>t[k][other]-t[k][ix]
  function step(t){
    let k=2;while(k<t.length-1&&X>t[k][ix])k++
    const f=bound((X-t[k-1][ix])/(t[k][ix]-t[k-1][ix]))
    return delta(t,k-1)*(1-f)+delta(t,k)*f
  }
  return [((1-r)*step(before)+r*step(after))*z,((1-r)*delta(before,0)+r*delta(after,0))*z]
 }
 return {ground,weights,bones,look,projection,hatPose}
})()
