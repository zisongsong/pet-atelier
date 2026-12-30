'use strict';
const $=id=>document.getElementById(id),imgs={},pieces={};
function canvas(w=820,h=900){let el=document.createElement('canvas');el.width=w;el.height=h;return el}
const brush=el=>el.getContext('2d')
async function prepare(){
 await Promise.all(Object.entries(gallery).map(async([key,src])=>{let a=imgs[key]=new Image();a.src=src;await a.decode()}))
 $('room').src=gallery.hall
 for(let p=0;p<6;p++){
  const x=p%3,y=p<3?0:512
  pieces['p'+p]=cut('pets',[38,514,1024][x],y,[472,500,506][x],512)



 }
 for(let i=0;i<4;i++){
  for(let j=0;j<3;j++)pieces[['cape','hat','gem'][j]+i]=cut('closet',i*362+2,[0,365,721][j],358,[361,350,361][j])
  pieces['dress'+i]=cut('couture',384*i,0,384,487)
  pieces['coat'+i]=cut('couture',384*i,492,384,532)
 }
}
function cut(key,x,y,w,h){
 const el=canvas(w,h),c=brush(el);c.drawImage(imgs[key],x,y,w,h,0,0,w,h)
 const d=c.getImageData(0,0,w,h)
 for(let k=3;k<d.data.length;k+=4){let a=d.data[k];if(a<30)d.data[k]=0;else if(a<84)d.data[k]=(a-30)*1.55}
 c.putImageData(d,0,0);return el
}
const centers=[256,256,224,256,256,228],chin=[271,228,224,215,224,220],iris=[169,104,126,131,135,143]
const pal=['#e898af','#283467','#92cee0','#883242']
function boots(c,x,y,w,i){
 c.save();c.translate(x,y);c.scale(w/68,w/68)
 let g=c.createLinearGradient(-34,0,34,0)
 g.addColorStop(0,'#573548');g.addColorStop(.18,pal[i]);g.addColorStop(.46,'#fffbec');g.addColorStop(.62,pal[i]);g.addColorStop(1,'#573548')
 c.fillStyle=g;c.strokeStyle='#cfa568';c.lineWidth=1.5
 let boot=new Path2D('M-24 -40 Q0 -32 24 -40 L26 -16 Q40 3 21 9 Q0 14 -21 9 Q-40 3 -26 -16Z')
 c.fill(boot);c.stroke(boot);c.lineWidth=4;c.stroke(new Path2D('M-25 -33 Q0 -27 25 -33'))
 c.fillStyle='#fff0c5';c.font='18px serif';c.fillText('✦',-8,-13);c.restore()
}
function tint(el,human,st,yEyes,xc,neck){
 if(!st.tone||!st.intensity)return
 const c=brush(el),d=c.getImageData(0,0,el.width,human?174:neck+20),data=d.data
 let col=st.tone.match(/\w\w/g).map(v=>parseInt(v,16))
 for(let y=0;y<d.height;y++)for(let x=0;x<el.width;x++){
  const q=(y*el.width+x)*4;if(data[q+3]<25)continue
  const ax=Math.abs(x-xc),yy=y-yEyes
  const side=human?33:st.p===2?40:79
  let opacity=st.intensity/100;if(st.zone===0&&ax<=side||st.zone===1&&(yy>=(human?-20:-32)||ax>=side+12))continue
  if(st.zone===0)opacity*=Math.min(1,(ax-side)/16)
  if(st.zone===1)opacity*=Math.min(1,(-yy-(human?20:32))/18)*Math.min(1,(side+12-ax)/14)
  if(human)opacity*=Math.min(1,(side-3<ax?142-y:38-y)/10)
  else if(ax<side+6&&yy>-24)opacity*=Math.min(1,Math.max(0,(-yy-8)/16))
  opacity*=Math.min(1,(neck-y)/20)
  if(opacity<=0||opacity>1||y>=neck)continue
  let l=(data[q]*.3+data[q+1]*.6+data[q+2]*.1)/255
  for(let j=0;j<3;j++)data[q+j]=data[q+j]*(1-opacity)+opacity*(col[j]*(.28+.64*l)+l**4*47)
 }
 c.putImageData(d,0,0)
}
function makeModel(st,mode=st.form,pose=0){
 let out=canvas(),c=brush(out),p=st.p,h=mode!=='pet',f=mode==='female'
 let source=pieces[(h?mode:'p')+p],base=canvas(source.width,source.height),bc=brush(base)
 bc.drawImage(source,0,0);c.imageSmoothingQuality='high'
 let cx=h?[102,98,98,98,98,96][p]:centers[p],eyes=h?(f?66:63):iris[p],neck=h?(f?116:98):chin[p]
 tint(base,h,st,eyes,cx,neck)
 let scale=h?(f?1.16:1.06):1.32
 c.translate(410,824);c.scale(scale,scale);c.translate(-cx,-(h?(f?630:697):504))
 function part(id,x,y,w,height,tilt=0){
  let a=pieces[id];c.save();c.translate(x,y);c.rotate(tilt);c.drawImage(a,-w/2,0,w,height);c.restore()
 }
 const pivot=neck-(h?14:20), joint=()=>{c.translate(cx,pivot);c.rotate(pose);c.translate(-cx,-pivot)}
 let top=canvas(base.width,base.height),tc=brush(top)
 tc.drawImage(base,0,0)
 let feather=h?6:31,g=tc.createLinearGradient(0,pivot-feather,0,pivot+feather)
 g.addColorStop(0,'white');g.addColorStop(1,'transparent');tc.globalCompositeOperation='destination-in';tc.fillStyle=g;tc.fillRect(0,0,base.width,base.height)
 bc.globalCompositeOperation='destination-out'
 const b=bc.createLinearGradient(0,pivot-feather*1.2,0,pivot+feather*.25)
 b.addColorStop(0,'white');b.addColorStop(1,'transparent');bc.fillStyle=b;bc.fillRect(0,0,base.width,base.height)
 if(!h){
  // Use different grooming silhouettes while keeping the muzzle and eyes in place.
  const curve=[1,1.08,.87,.92,1.03][st.hair],sy=[1,1.025,.99,.93,1.075][st.hair]
  const body=st.hair===3?.88:1
  c.save();c.translate(cx,neck);c.scale(body,1);c.drawImage(base,-cx,-neck);c.restore()
  c.save();joint();c.translate(cx,neck);c.scale(curve,sy);c.drawImage(top,-cx,-neck);c.restore()
  if(st.shoe>=0){
   let stride=[39,46,37,31,34,35][p],width=[84,85,64,69,72,68][p]
   for(let s of [-1,1])boots(c,cx+s*stride,493,width,st.shoe)
  }
  let width=[310,360,253,343,317,345][p]
  if(st.cloth>=0)part('cape'+st.cloth,cx,neck-4,width,450-neck)
  if(st.gem>=0)part('gem'+st.gem,cx,neck+4,width*.58,85)
  if(st.hat>=0){
   const w=[140,143,101,111,117,111][p],side=[0,3].includes(st.hat)
   c.save();joint();part('hat'+st.hat,cx+(side?(p===2?10:55):0),[15,8,37,28,24,27][p]-(side?38:57)-(sy-1)*neck,w,side?100:105,side?.16:0);c.restore()
  }
 }else{
  c.drawImage(base,0,0);c.save();joint();c.drawImage(top,0,0);c.restore()
  if(st.cloth>=0){
    if(f)part('dress'+st.cloth,cx,122,373,458)
    else part('coat'+st.cloth,cx,99,248,417)
  }
  if(st.gem>=0)part('gem'+st.gem,cx,neck,65,44)
  if(st.shoe>=0)for(let s of [-1,1])boots(c,cx+s*(f?23:31),f?615:684,f?48:55,st.shoe)
  c.save();joint();if(st.hat>=0)part('hat'+st.hat,cx+([0,3].includes(st.hat)?31:0),-22,73,65);c.restore()
 }
 return out
}
function badge(p){
 let el=canvas(150,150),c=brush(el),w=[351,343,243,321,302,331][p]
 c.drawImage(pieces['p'+p],centers[p]-w/2,0,w,w,0,0,150,150);return el
}
function thumb(src){
 let e=canvas(244,244),c=brush(e),s=Math.min(230/src.width,230/src.height)
 c.drawImage(src,122-src.width*s/2,122-src.height*s/2,src.width*s,src.height*s);return e
}
function shoeIcon(i){let el=canvas(140,115),c=brush(el);boots(c,40,79,71,i);boots(c,101,91,75,i);return el}

